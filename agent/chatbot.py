#!/usr/bin/env python
"""Terminal chatbot: describe a website change in plain English and the AI agent applies it.

    python chatbot.py                         interactive chat
    python chatbot.py -r "add a FAQ section"  run one request and exit
"""
import argparse
import sys
import urllib.request

import config
from agent import AgentError, WebsiteAgent
from llm import LLMError, get_llm
from project import Project

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

C = {"b": "\033[1m", "d": "\033[2m", "g": "\033[32m", "r": "\033[31m", "y": "\033[33m", "c": "\033[36m", "x": "\033[0m"}
if not sys.stdout.isatty():
    C = dict.fromkeys(C, "")

EXAMPLES = [
    "add a testimonials section with three customer quotes after the coffee section",
    "add a FAQ section with four common questions about coffee subscriptions",
    "change the hero background to deep navy blue with a gold headline",
    "make the contact section background light gray",
    "change the colour scheme of the whole site to deep green and cream",
]

COMMANDS = [
    ("<your request>", "describe a change in plain English and press Enter"),
    ("1-5", "run one of the example requests (type `examples` to see them)"),
    ("sections", "list the sections currently on the page"),
    ("diff", "show exactly what the last change modified"),
    ("undo", "revert the last change"),
    ("status", "check the model and whether the website is running"),
    ("help", "show this guide again"),
    ("quit", "exit the chatbot"),
]


def say(kind: str, text: str) -> None:
    icon = {"ok": f"{C['g']}✔", "err": f"{C['r']}✘", "warn": f"{C['y']}!", "info": f"{C['c']}›"}[kind]
    print(f"{icon} {text}{C['x']}")


def site_running() -> bool:
    try:
        urllib.request.urlopen(config.SITE_URL, timeout=2).read(1)
        return True
    except Exception:
        return False


def print_examples() -> None:
    print(f"\n{C['b']}Example requests{C['x']}  (type the number to run one, or write your own)")
    for i, e in enumerate(EXAMPLES, 1):
        print(f"  {C['c']}{i}{C['x']}  {e}")
    print()


def print_help() -> None:
    print(f"\n{C['b']}How to use{C['x']}")
    print("  Type what you want changed on the website, in plain English. The AI edits the real")
    print(f"  code and the browser at {C['c']}{config.SITE_URL}{C['x']} updates by itself.\n")
    print(f"{C['b']}Commands{C['x']}")
    for cmd, desc in COMMANDS:
        print(f"  {C['c']}{cmd:<16}{C['x']} {desc}")
    print_examples()


def print_status(project: Project, llm) -> None:
    say("info", f"Model: {llm.name}")
    if site_running():
        say("ok", f"Website is running at {config.SITE_URL}")
    else:
        say("warn", f"Website not reachable at {config.SITE_URL}. Start it in another terminal:")
        print(f"    cd website/server && npm run dev     {C['d']}(terminal 1){C['x']}")
        print(f"    cd website/client && npm run dev     {C['d']}(terminal 2){C['x']}")
    say("info", "Sections: " + ", ".join(s["id"] for s in project.list_sections()))


def banner(project: Project, llm) -> None:
    line = "─" * 62
    print(f"\n{C['b']}{line}\n  Ember & Oak · AI Website Change Agent\n{line}{C['x']}")
    print_status(project, llm)
    print_help()
    print(f"{C['d']}Tip: be specific about the section, e.g. “hero”, “contact”, or “add … after coffee”.{C['x']}\n")


def show_result(res) -> None:
    p = res.plan
    verb = "Added new section" if p.action == "add" else "Updated section"
    print()
    say("ok", f"{C['b']}{verb} “{p.section}”")
    print(f"  Files changed: {', '.join(res.changed)}")
    for w in res.warnings:
        say("warn", w)
    print(f"  {C['d']}Look at {config.SITE_URL} — it reloads automatically. "
          f"Type `diff` to inspect or `undo` to revert.{C['x']}\n")


def run_once(agent: WebsiteAgent, text: str):
    try:
        res = agent.handle(text)
        show_result(res)
        return res
    except AgentError as e:
        print()
        say("err", str(e))
        print(f"  {C['d']}Nothing was changed. Try rephrasing, or type `sections` / `examples` for ideas.{C['x']}\n")
    except KeyboardInterrupt:
        say("warn", "Cancelled. Nothing was changed.")
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("-r", "--request", help="run a single request and exit")
    ap.add_argument("--provider", default=config.LLM_PROVIDER, help="auto | ollama | gemini | claude | openrouter")
    ap.add_argument("--no-build-check", action="store_true", help="skip the post-change build check (faster)")
    args = ap.parse_args()

    project = Project()
    try:
        llm = get_llm(args.provider)
    except LLMError as e:
        say("err", str(e))
        print(f"\n  {C['b']}How to fix:{C['x']} either start Ollama with the model:  ollama pull qwen2.5-coder:7b")
        print("  or put a key in agent/.env  (copy agent/.env.example), e.g. GEMINI_API_KEY=...\n")
        return 2
    agent = WebsiteAgent(project, llm, build_check=not args.no_build_check,
                         log=lambda m: print(f"{C['d']}{m}{C['x']}"))

    if args.request:
        return 0 if run_once(agent, args.request) else 1

    banner(project, llm)
    last = None
    while True:
        try:
            text = input(f"{C['b']}You ›{C['x']} ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nBye!")
            return 0
        low = text.lower()
        if not text:
            continue
        if low in ("quit", "exit", "q"):
            print("Bye!")
            return 0
        if low in ("help", "?", "hi", "hello"):
            print_help()
        elif low == "examples":
            print_examples()
        elif low == "status":
            print_status(project, llm)
        elif low == "sections":
            for s in project.list_sections():
                nav = s["label"] or "-"
                print(f"  {C['c']}{s['id']:<14}{C['x']} nav: {nav:<10} {C['d']}{s['jsx']}{C['x']}")
        elif low == "diff":
            if last and last.diff:
                print(last.diff)
            else:
                say("info", "No change made yet in this session.")
        elif low == "undo":
            name = project.undo()
            say("ok", f"Reverted the last change ({name}).") if name else say("info", "Nothing to undo.")
            last = None
        else:
            if low.isdigit() and 1 <= int(low) <= len(EXAMPLES):
                text = EXAMPLES[int(low) - 1]
                print(f"{C['d']}  → {text}{C['x']}")
            last = run_once(agent, text) or last


if __name__ == "__main__":
    sys.exit(main())
