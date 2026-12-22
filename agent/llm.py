"""Thin LLM client layer (stdlib only). Providers: Ollama (default), Gemini, Claude, OpenRouter."""
import json
import time
import urllib.error
import urllib.request

import config


class LLMError(RuntimeError):
    pass


RETRY_CODES = {429, 500, 502, 503, 504}
MAX_ATTEMPTS = 5


def _post(url: str, payload: dict, headers: dict | None = None, timeout: int | None = None) -> dict:
    """POST JSON. Temporary provider errors (overload / rate limit) are retried with backoff."""
    last: Exception | None = None
    for attempt in range(MAX_ATTEMPTS):
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", **(headers or {})},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout or config.LLM_TIMEOUT) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            last = LLMError(f"{url} -> HTTP {e.code}: {e.read().decode('utf-8', 'replace')[:300]}")
            if e.code not in RETRY_CODES:
                raise last from e
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last = LLMError(f"Cannot reach {url}: {e}")
        if attempt < MAX_ATTEMPTS - 1:
            wait = 2 ** (attempt + 1)  # 2, 4, 8, 16 s
            print(f"  model busy, retrying in {wait}s ({attempt + 2}/{MAX_ATTEMPTS})…")
            time.sleep(wait)
    raise last


class LLM:
    name = "base"

    def chat(self, system: str, user: str, json_mode: bool = False) -> str:  # pragma: no cover
        raise NotImplementedError


class OllamaLLM(LLM):
    def __init__(self, host: str = config.OLLAMA_HOST, model: str = config.OLLAMA_MODEL):
        self.host, self.model = host.rstrip("/"), model
        self.name = f"ollama:{model}"

    def chat(self, system, user, json_mode=False):
        payload = {
            "model": self.model,
            "stream": False,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "options": {"temperature": 0.2, "num_ctx": 8192},
        }
        if json_mode:
            payload["format"] = "json"
        return _post(f"{self.host}/api/chat", payload)["message"]["content"]

    @staticmethod
    def available(host: str = config.OLLAMA_HOST) -> bool:
        try:
            urllib.request.urlopen(f"{host.rstrip('/')}/api/tags", timeout=2).read()
            return True
        except Exception:
            return False


class GeminiLLM(LLM):
    def __init__(self, key: str = config.GEMINI_API_KEY, model: str = config.GEMINI_MODEL):
        self.key, self.model = key, model
        self.name = f"gemini:{model}"

    def chat(self, system, user, json_mode=False):
        gen = {"temperature": 0.2}
        if json_mode:
            gen["responseMimeType"] = "application/json"
        data = _post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent",
            {"systemInstruction": {"parts": [{"text": system}]},
             "contents": [{"role": "user", "parts": [{"text": user}]}],
             "generationConfig": gen},
            headers={"x-goog-api-key": self.key},
        )
        try:
            return "".join(p["text"] for p in data["candidates"][0]["content"]["parts"])
        except (KeyError, IndexError) as e:
            raise LLMError(f"Unexpected Gemini response: {str(data)[:300]}") from e


class ClaudeLLM(LLM):
    """Anthropic Messages API."""

    def __init__(self, key: str = config.ANTHROPIC_API_KEY, model: str = config.CLAUDE_MODEL):
        self.key, self.model = key, model
        self.name = f"claude:{model}"

    def chat(self, system, user, json_mode=False):
        if json_mode:
            system += "\nRespond with a single valid JSON object only, no prose."
        data = _post(
            "https://api.anthropic.com/v1/messages",
            {"model": self.model, "max_tokens": 8192, "temperature": 0.2, "system": system,
             "messages": [{"role": "user", "content": user}]},
            headers={"x-api-key": self.key, "anthropic-version": "2023-06-01"},
        )
        try:
            return "".join(b["text"] for b in data["content"] if b.get("type") == "text")
        except (KeyError, TypeError) as e:
            raise LLMError(f"Unexpected Claude response: {str(data)[:300]}") from e


class OpenRouterLLM(LLM):
    def __init__(self, key: str = config.OPENROUTER_API_KEY, model: str = config.OPENROUTER_MODEL):
        self.key, self.model = key, model
        self.name = f"openrouter:{model}"

    def chat(self, system, user, json_mode=False):
        payload = {"model": self.model, "temperature": 0.2,
                   "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
        if json_mode:
            payload["response_format"] = {"type": "json_object"}
        data = _post("https://openrouter.ai/api/v1/chat/completions", payload,
                     headers={"Authorization": f"Bearer {self.key}"})
        try:
            return data["choices"][0]["message"]["content"]
        except (KeyError, IndexError) as e:
            raise LLMError(f"Unexpected OpenRouter response: {str(data)[:300]}") from e


def get_llm(provider: str = config.LLM_PROVIDER) -> LLM:
    provider = provider.lower()
    if provider == "auto":
        if OllamaLLM.available():
            provider = "ollama"
        elif config.GEMINI_API_KEY:
            provider = "gemini"
        elif config.ANTHROPIC_API_KEY:
            provider = "claude"
        elif config.OPENROUTER_API_KEY:
            provider = "openrouter"
        else:
            raise LLMError("No LLM available: start Ollama (qwen2.5-coder:7b) or set GEMINI_API_KEY / "
                           "OPENROUTER_API_KEY (see agent/.env.example).")
    if provider == "ollama":
        return OllamaLLM()
    if provider == "gemini":
        if not config.GEMINI_API_KEY:
            raise LLMError("GEMINI_API_KEY is not set.")
        return GeminiLLM()
    if provider == "claude":
        if not config.ANTHROPIC_API_KEY:
            raise LLMError("ANTHROPIC_API_KEY is not set.")
        return ClaudeLLM()
    if provider == "openrouter":
        if not config.OPENROUTER_API_KEY:
            raise LLMError("OPENROUTER_API_KEY is not set.")
        return OpenRouterLLM()
    raise LLMError(f"Unknown provider '{provider}'")
