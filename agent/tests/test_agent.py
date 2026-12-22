import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import config  # noqa: E402
from agent import AgentError, WebsiteAgent, match_outputs, parse_file_blocks  # noqa: E402
from llm import LLM  # noqa: E402
from project import Project  # noqa: E402


class FakeLLM(LLM):
    name = "fake"

    def __init__(self, intent: dict, code: str = ""):
        self.intent, self.code = intent, code

    def chat(self, system, user, json_mode=False):
        return json.dumps(self.intent) if json_mode else self.code


TESTIMONIALS = """### FILE: sections/Gallery/Gallery.jsx
```jsx
import './Gallery.css';
export default function Gallery() {
  return <section id="gallery" className="gallery section-pad"><div className="container">
    <h2 className="section-title">Loved by locals</h2></div></section>;
}
```
### FILE: sections/Gallery/Gallery.css
```css
.gallery { background: var(--bg); }
```
"""


class AgentTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        site = self.tmp / "website"
        shutil.copytree(config.SITE_DIR / "src", site / "src")
        self.project = Project(site, self.tmp / "backups")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def agent(self, intent, code=""):
        return WebsiteAgent(self.project, FakeLLM(intent, code), build_check=False, log=lambda *_: None)

    def test_add_section_registers_and_positions(self):
        a = self.agent({"action": "add", "section": "gallery", "label": "Reviews", "after": "services"}, TESTIMONIALS)
        res = a.handle("add a gallery section")
        ids = [s["id"] for s in self.project.list_sections()]
        self.assertEqual(ids.index("gallery"), ids.index("services") + 1)  # placed right after `services`
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(set(res.changed), {"sections/index.js", "sections/Gallery/Gallery.jsx",
                                            "sections/Gallery/Gallery.css"})

    def test_modify_only_touches_target_files(self):
        css = self.project.read("sections/Hero/Hero.css").replace("var(--dark)", "#0a1a3f")
        jsx = self.project.read("sections/Hero/Hero.jsx")
        code = f"### FILE: sections/Hero/Hero.jsx\n```jsx\n{jsx}```\n### FILE: sections/Hero/Hero.css\n```css\n{css}```"
        res = self.agent({"action": "modify", "section": "hero"}, code).handle("make hero navy")
        self.assertEqual(res.changed, ["sections/Hero/Hero.css"])
        self.assertIn("#0a1a3f", res.diff)

    def test_truncated_output_is_rejected_and_nothing_changes(self):
        before = self.project.snapshot()
        code = "### FILE: sections/Hero/Hero.jsx\n```jsx\nexport default function Hero(){return <section id=\"hero\"/>}\n```"
        with self.assertRaises(AgentError):
            self.agent({"action": "modify", "section": "hero"}, code).handle("tweak hero")
        self.assertEqual(before, self.project.snapshot())

    def test_disallowed_import_rejected(self):
        bad = TESTIMONIALS.replace("import './Gallery.css';", "import _ from 'lodash';\nimport './Gallery.css';")
        with self.assertRaises(AgentError):
            self.agent({"action": "add", "section": "gallery"}, bad).handle("add gallery")

    def test_undo_restores_exact_state(self):
        before = self.project.snapshot()
        self.agent({"action": "add", "section": "gallery"}, TESTIMONIALS).handle("add gallery")
        self.assertNotEqual(before, self.project.snapshot())
        self.project.undo()
        self.assertEqual(before, self.project.snapshot())

    def test_unknown_modify_target_falls_back_to_keywords(self):
        plan = self.agent({"action": "modify", "section": "nonsense"}).plan("make the contact form bigger")
        self.assertEqual(plan.section, "contact")

    def test_add_existing_becomes_modify(self):
        plan = self.agent({"action": "add", "section": "about"}).plan("add an about section")
        self.assertEqual((plan.action, plan.section), ("modify", "about"))


class ParsingTests(unittest.TestCase):
    def test_parse_and_match_by_extension(self):
        raw = "### FILE: Foo.jsx\n```jsx\nA\n```\n### FILE: Foo.css\n```css\nB\n```"
        out = match_outputs(parse_file_blocks(raw), ["sections/X/X.jsx", "sections/X/X.css"], raw)
        self.assertEqual(out, {"sections/X/X.jsx": "A\n", "sections/X/X.css": "B\n"})

    def test_bare_fences_fallback(self):
        raw = "```jsx\nexport default function X(){return <div/>}\n```\n```css\n.x { color: red; }\n```"
        out = match_outputs(parse_file_blocks(raw), ["a/X.jsx", "a/X.css"], raw)
        self.assertEqual(set(out), {"a/X.jsx", "a/X.css"})


if __name__ == "__main__":
    unittest.main()
