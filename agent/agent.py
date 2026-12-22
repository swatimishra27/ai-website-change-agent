"""The website change agent.

Pipeline for every request:
  1. PLAN      LLM classifies the request -> add / modify, target section (heuristic fallback if JSON is bad)
  2. LOCATE    deterministic: the section registry maps id -> files (the LLM never guesses paths)
  3. GENERATE  LLM returns complete replacement files for ONLY those files
  4. VALIDATE  allow-listed imports, root id kept, not truncated, JSX compiles (esbuild), braces balanced
  5. APPLY     backup src/ -> write files -> register new section -> `vite build` must pass
  6. VERIFY    hash every file in src/: anything changed outside the expected set => automatic rollback
"""
import difflib
import json
import re
import shutil
import subprocess
from dataclasses import dataclass, field

import config
import prompts
from llm import LLM, LLMError
from project import GLOBAL_CSS, Project, ProjectError, slug_to_component

FENCE_RE = re.compile(r"```[\w+-]*\n(.*?)```", re.S)
FILE_HDR_RE = re.compile(r"^#{1,4}\s*(?:FILE:)\s*(.+?)\s*$", re.M | re.I)
IMPORT_LINE_RE = re.compile(r"^\s*import\b[^;\n]*?(?:from\s+)?['\"]([^'\"]+)['\"]", re.M)
STOPWORDS = {"a", "an", "the", "new", "section", "add", "create", "make", "modify", "change", "update", "to",
              "for", "our", "my", "in", "on", "of", "and", "with", "please", "i", "want", "need", "page", "site",
              "website", "landing", "build", "insert", "put", "include", "show", "can", "you"}


class AgentError(Exception):
    """A request could not be applied; the project has been left untouched."""


@dataclass
class Plan:
    action: str
    section: str
    label: str = ""
    after: str | None = None
    summary: str = ""


@dataclass
class Result:
    plan: Plan
    changed: list[str] = field(default_factory=list)
    diff: str = ""
    warnings: list[str] = field(default_factory=list)


# ---------------------------------------------------------------- parsing helpers
def extract_json(text: str) -> dict:
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", text, re.S)
        if not m:
            raise
        return json.loads(m.group(0))


def parse_file_blocks(text: str) -> dict[str, str]:
    """Parse `### FILE: path` + fenced code into {path: content}."""
    blocks: dict[str, str] = {}
    hdrs = list(FILE_HDR_RE.finditer(text))
    for i, h in enumerate(hdrs):
        end = hdrs[i + 1].start() if i + 1 < len(hdrs) else len(text)
        body = text[h.end():end]
        fence = FENCE_RE.search(body)
        code = fence.group(1) if fence else body.strip("\n")
        blocks[h.group(1).strip().strip("`'\"")] = code.rstrip() + "\n"
    return blocks


def match_outputs(blocks: dict[str, str], expected: list[str], raw: str) -> dict[str, str]:
    """Map whatever paths the model returned onto the expected paths (basename, then extension)."""
    out: dict[str, str] = {}
    fences = FENCE_RE.findall(raw)
    for exp in expected:
        base, ext = exp.rsplit("/", 1)[-1], exp.rsplit(".", 1)[-1]
        hit = next((c for p, c in blocks.items() if p == exp or p.rsplit("/", 1)[-1] == base), None)
        if hit is None:
            same_ext = [c for p, c in blocks.items() if p.endswith("." + ext)]
            if len(same_ext) == 1 and sum(e.endswith("." + ext) for e in expected) == 1:
                hit = same_ext[0]
        if hit is None and not blocks:  # no headers at all: fall back to bare fences by content type
            want_css = ext == "css"
            cands = [f for f in fences if (("{" in f and "export default" not in f and "<" not in f.split("{")[0]) == want_css)]
            if len(cands) >= 1:
                hit = cands[0] + ("" if cands[0].endswith("\n") else "\n")
        if hit is not None:
            out[exp] = hit
    return out


def balanced(css: str) -> bool:
    return css.count("{") == css.count("}") and css.count("{") > 0 or css.strip() == ""


# ---------------------------------------------------------------- the agent
class WebsiteAgent:
    def __init__(self, project: Project, llm: LLM, build_check: bool = True, log=print):
        self.project, self.llm, self.build_check, self.log = project, llm, build_check, log

    # 1. PLAN ---------------------------------------------------------
    def plan(self, request: str) -> Plan:
        sections = self.project.list_sections()
        ids = [s["id"] for s in sections]
        listing = "\n".join(f"- {s['id']} (nav: {s['label'] or '-'})" for s in sections)
        try:
            raw = self.llm.chat(prompts.INTENT_SYSTEM,
                                f"Existing sections:\n{listing}\n- global (theme: colours/fonts)\n\nRequest: {request}",
                                json_mode=True)
            data = extract_json(raw)
            plan = Plan(str(data.get("action", "")).lower(), str(data.get("section", "")).strip().lower(),
                        str(data.get("label") or ""), data.get("after") if data.get("after") in ids else None,
                        str(data.get("summary") or ""))
        except (json.JSONDecodeError, LLMError, KeyError, AttributeError) as e:
            if isinstance(e, LLMError):
                raise AgentError(f"LLM unavailable: {e}") from e
            self.log("  (intent JSON unreadable, using keyword fallback)")
            plan = self.heuristic_plan(request)
        return self.normalise_plan(plan, request)

    def heuristic_plan(self, request: str) -> Plan:
        hit = self.find_existing(request)
        if hit:
            return Plan("modify", hit)
        words = [w for w in re.findall(r"[a-z]+", request.lower()) if w not in STOPWORDS]
        m = re.search(r"(?:add|create|insert|include)\s+(?:an?\s+|the\s+)?([\w\s-]+?)\s+section", request.lower())
        name = (m.group(1).split()[-1] if m else (words[0] if words else "new"))
        return Plan("add", name)

    def find_existing(self, request: str) -> str | None:
        req = request.lower()
        if re.search(r"\b(colou?r scheme|theme|brand colou?r|font|whole site|entire site|entire website)\b", req):
            return "global"
        for s in self.project.list_sections():
            keys = {s["id"], s["label"].lower(), s["component"].lower()} - {""}
            if any(re.search(rf"\b{re.escape(k)}\b", req) for k in keys):
                return s["id"]
        alias = {"header": "hero", "banner": "hero", "headline": "hero", "landing": "hero", "story": "about",
                 "menu": "services", "offerings": "services", "products": "services", "form": "contact"}
        for w, sid in alias.items():
            if re.search(rf"\b{w}\b", req) and self.project.get_section(sid):
                return sid
        return None

    def normalise_plan(self, plan: Plan, request: str) -> Plan:
        ids = [s["id"] for s in self.project.list_sections()]
        sid = re.sub(r"[^a-z0-9-]+", "-", plan.section.lower()).strip("-")
        if plan.action not in ("add", "modify"):
            plan.action = "modify" if self.find_existing(request) else "add"
        if plan.action == "add" and (sid in ids or sid == "global"):
            plan.action = "modify"  # asked to "add" something that exists -> edit it
        if plan.action == "modify" and sid not in ids + ["global"]:
            sid = self.find_existing(request) or ""
            if not sid:
                raise AgentError("I couldn't tell which section you want to change. "
                                 f"Existing sections: {', '.join(ids)}. Try naming one.")
        if plan.action == "add":
            if not re.match(r"^[a-z][a-z0-9-]{1,30}$", sid):
                raise AgentError(f"'{plan.section}' is not a usable section name.")
            plan.label = plan.label or sid.replace("-", " ").title()
            if plan.after and plan.after not in ids:
                plan.after = None
        plan.section = sid
        return plan

    # 2-3. LOCATE + GENERATE -------------------------------------------
    def generate(self, request: str, plan: Plan) -> dict[str, str]:
        if plan.action == "modify" and plan.section == "global":
            expected = [GLOBAL_CSS]
            system = prompts.GLOBAL_SYSTEM
            user = prompts.modify_user(request, {GLOBAL_CSS: self.project.read(GLOBAL_CSS)})
        elif plan.action == "modify":
            expected = self.project.section_files(plan.section)
            system = prompts.MODIFY_SYSTEM.replace("{id}", plan.section)
            user = prompts.modify_user(request, {p: self.project.read(p) for p in expected})
        else:
            comp = slug_to_component(plan.section)
            expected = [f"sections/{comp}/{comp}.jsx", f"sections/{comp}/{comp}.css"]
            example = {p: self.project.read(p) for p in self.project.section_files("services")}
            system = prompts.ADD_SYSTEM.replace("{id}", plan.section)
            user = prompts.add_user(request, plan.section, comp, expected, example)
        try:
            raw = self.llm.chat(system, user)
        except LLMError as e:
            raise AgentError(f"LLM call failed: {e}") from e
        files = match_outputs(parse_file_blocks(raw), expected, raw)
        missing = [p for p in expected if p not in files]
        if plan.action == "modify" and set(missing) == {e for e in expected if e.endswith(".css")} and len(expected) == 2:
            missing = []  # JSX-only change is fine; CSS stays as-is
        if missing:
            raise AgentError(f"The model did not return usable code for: {', '.join(missing)}")
        return files

    # 4. VALIDATE ------------------------------------------------------
    def validate(self, plan: Plan, files: dict[str, str]) -> list[str]:
        warnings: list[str] = []
        for rel, code in files.items():
            if rel.endswith(".jsx"):
                self._validate_jsx(plan, rel, code, warnings)
            elif rel.endswith(".css"):
                if not code.strip() or not balanced(code):
                    raise AgentError(f"{rel}: CSS has unbalanced braces or is empty")
                if rel == GLOBAL_CSS and ":root" not in code:
                    raise AgentError("global.css lost its :root theme variables")
                if plan.action == "modify":
                    self._check_not_truncated(rel, code)
        return warnings

    def _validate_jsx(self, plan: Plan, rel: str, code: str, warnings: list[str]) -> None:
        if "export default" not in code:
            raise AgentError(f"{rel}: missing `export default`")
        css_name = rel.rsplit("/", 1)[-1].rsplit(".", 1)[0] + ".css"
        for mod in IMPORT_LINE_RE.findall(code):
            if mod not in ("react", f"./{css_name}", "../../components/scroll.js"):
                raise AgentError(f"{rel}: disallowed import '{mod}' (only react, scroll helper and ./{css_name})")
        if not re.search(rf"""id=["'{{]\s*[`"']?{re.escape(plan.section)}""", code):
            raise AgentError(f"{rel}: root element must keep id=\"{plan.section}\" (needed for navigation)")
        if plan.action == "modify":
            self._check_not_truncated(rel, code)
        err = self._jsx_syntax_error(code)
        if err:
            raise AgentError(f"{rel}: JSX does not compile: {err}")
        if re.search(r"https?://", code):
            warnings.append(f"{rel}: contains an external URL — review it")

    def _check_not_truncated(self, rel: str, new: str) -> None:
        old = self.project.read(rel)
        if len(new) < 0.5 * len(old):
            raise AgentError(f"{rel}: new version is {len(new)} chars vs {len(old)} before — "
                             "looks like content was dropped, refusing to apply")

    def _jsx_syntax_error(self, code: str) -> str | None:
        node = shutil.which("node")
        script = self.project.site / "scripts" / "check-jsx.mjs"
        if not node or not (self.project.site / "node_modules").exists():
            return None  # cannot check; the vite build step is the backstop
        import tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".jsx", delete=False, encoding="utf-8", dir=self.project.site) as f:
            f.write(code)
            tmp = f.name
        try:
            r = subprocess.run([node, str(script), tmp], capture_output=True, text=True, cwd=self.project.site)
            return None if r.returncode == 0 else r.stderr.strip()[:300]
        finally:
            import os
            os.unlink(tmp)

    # 5-6. APPLY + VERIFY ----------------------------------------------
    def run_build(self) -> str | None:
        npm = shutil.which("npm")
        if not npm:
            return None
        r = subprocess.run([npm, "run", "build"], capture_output=True, text=True, cwd=self.project.site)
        return None if r.returncode == 0 else (r.stdout + r.stderr)[-600:]

    def apply(self, request: str, plan: Plan, files: dict[str, str], warnings: list[str]) -> Result:
        before = self.project.snapshot()
        old_text = {p: self.project.read(p) for p in files if (self.project.src / p).exists()}
        backup = self.project.backup(f"{plan.action}-{plan.section}")
        expected = set(files)
        try:
            for rel, code in files.items():
                self.project.write(rel, code)
            if plan.action == "add":
                jsx = next(p for p in files if p.endswith(".jsx"))
                self.project.register_section(plan.section, plan.label, slug_to_component(plan.section), jsx, plan.after)
                expected.add("sections/index.js")
            if self.build_check:
                self.log("  running build check…")
                err = self.run_build()
                if err:
                    raise AgentError(f"The project no longer builds, so I rolled the change back:\n{err}")
            after = self.project.snapshot()
            changed = self.project.changed_between(before, after)
            unexpected = [c for c in changed if c not in expected]
            if unexpected:
                raise AgentError(f"Unintended files were modified ({', '.join(unexpected)}); rolled back.")
        except Exception:
            self.project.restore(backup)
            shutil.rmtree(backup, ignore_errors=True)
            raise
        diff = "".join(
            line for p in changed
            for line in difflib.unified_diff(old_text.get(p, "").splitlines(True),
                                            self.project.read(p).splitlines(True),
                                            f"a/{p}", f"b/{p}", n=1)
        )
        if not diff.strip() and plan.action == "modify":
            warnings.append("The model returned the files unchanged — nothing was modified.")
        return Result(plan, changed, diff, warnings)

    # ---------------------------------------------------------------
    def handle(self, request: str) -> Result:
        self.log("  planning…")
        plan = self.plan(request)
        self.log(f"  plan: {plan.action} '{plan.section}'" + (f" — {plan.summary}" if plan.summary else ""))
        self.log("  generating code with " + self.llm.name + "…")
        files = self.generate(request, plan)
        warnings = self.validate(plan, files)
        return self.apply(request, plan, files, warnings)
