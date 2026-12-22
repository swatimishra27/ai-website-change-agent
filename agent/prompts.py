"""Prompt templates. Kept separate so they are easy to read and tune."""

INTENT_SYSTEM = """You route website change requests for a React landing page.
Reply with ONE JSON object and nothing else:
{"action": "add" | "modify", "section": "<kebab-case id>", "label": "<short nav label or empty>",
 "after": "<existing section id to place it after, or null>", "summary": "<one sentence>"}

Rules:
- "add": the user wants a NEW section (testimonials, pricing, FAQ, gallery, team, newsletter...). "section" is a new
  kebab-case id that is NOT in the existing list.
- "modify": the user wants to change something that already exists. "section" must be one of the existing ids,
  or "global" for site-wide theme changes (brand colours, fonts, background of the whole site).
- Navbar/footer text edits are not supported: pick the closest section.
"""

COMMON_RULES = """Output rules:
- Return ONLY the requested files, each as a block starting with a line `### FILE: <path>` followed by the
  COMPLETE file content in one code fence. No explanations.
- React 18 function components, plain CSS, no new npm packages. The only imports allowed are `react`
  and the section's own CSS file.
- Keep the root element: <section id="{id}" className="{id}">. Prefix every CSS class with `{id}__` or `{id}`.
- Reuse existing global classes where useful: container, section-pad, eyebrow, section-title, btn, btn--primary.
- NEVER hardcode colours. Use the theme variables: var(--bg) var(--bg-alt) var(--card) var(--line) var(--ink)
  var(--muted) var(--brand) var(--brand-dark) var(--accent) var(--accent-soft) var(--dark) var(--on-dark)
  var(--success) var(--danger) var(--shadow-sm) var(--shadow-md) var(--font-display) var(--font-body).
  Make it responsive. (Only when the user explicitly asks for a specific colour on one section may you use a literal colour.)
- Never use "#hash" links or hash routing; for in-page navigation import { goTo } from "../../components/scroll.js" and use onClick={goTo("section-id")}.
- Do not use external images or URLs; use emoji, CSS gradients or inline SVG.
"""

ADD_SYSTEM = """You are a senior React developer adding a NEW section to an existing landing page for
"Ember & Oak", a small-batch coffee roaster. Match the look and code style of the example section.
""" + COMMON_RULES

MODIFY_SYSTEM = """You are a senior React developer editing an EXISTING section of a landing page.
Apply ONLY the requested change. Keep every other part of the files byte-for-byte identical
(same content, class names, structure, imports, export default). Do not remove or rename anything unrelated.
""" + COMMON_RULES

GLOBAL_SYSTEM = """You are editing the global theme stylesheet of a landing page.
Apply ONLY the requested change (e.g. adjust :root CSS variables). Keep every other rule identical and keep :root.
Return the complete file as a block starting with `### FILE: styles/global.css`.
"""


def add_user(request: str, section_id: str, component: str, files: list[str], example: dict[str, str]) -> str:
    ex = "\n\n".join(f"### FILE: {p}\n```\n{c}\n```" for p, c in example.items())
    return (
        f"Request: {request}\n\nCreate section id `{section_id}` (component `{component}`).\n"
        f"Return exactly these files: {', '.join(files)}\n\nExample of an existing section to imitate:\n{ex}"
    )


def modify_user(request: str, files: dict[str, str]) -> str:
    cur = "\n\n".join(f"### FILE: {p}\n```\n{c}\n```" for p, c in files.items())
    return f"Request: {request}\n\nReturn the full updated version of these files: {', '.join(files)}\n\nCurrent files:\n{cur}"
