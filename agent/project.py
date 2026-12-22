"""Everything the agent knows about the website project on disk.

The website is organised so an agent can locate code deterministically:
  src/sections/index.js      <- registry: one line per section, in page order
  src/sections/<Name>/<Name>.jsx + <Name>.css
  src/styles/global.css      <- theme variables (colours, fonts)
"""
import hashlib
import re
import shutil
import time
from pathlib import Path

import config

ENTRY_RE = re.compile(
    r"^(?P<indent>\s*)\{\s*id:\s*'(?P<id>[\w-]+)'\s*,\s*(?:label:\s*'(?P<label>[^']*)'\s*,\s*)?"
    r"Component:\s*(?P<comp>\w+)\s*\},?\s*$"
)
IMPORT_RE = re.compile(r"^import\s+(\w+)\s+from\s+'(\./[^']+)';?\s*$")
IMPORT_MARK = "// AGENT:IMPORTS"
SECTION_MARK = "// AGENT:SECTIONS"
GLOBAL_CSS = "styles/global.css"


class ProjectError(Exception):
    pass


def slug_to_component(slug: str) -> str:
    return "".join(p.capitalize() for p in re.split(r"[-_]", slug) if p)


class Project:
    def __init__(self, site_dir: Path = config.SITE_DIR, backup_dir: Path = config.BACKUP_DIR):
        self.site = Path(site_dir)
        self.src = self.site / "src"
        self.sections_dir = self.src / "sections"
        self.registry = self.sections_dir / "index.js"
        self.backup_dir = Path(backup_dir)

    # ---------- reading ----------
    def list_sections(self) -> list[dict]:
        text = self.registry.read_text(encoding="utf-8")
        imports = {}
        for line in text.splitlines():
            m = IMPORT_RE.match(line)
            if m:
                imports[m.group(1)] = m.group(2)
        out = []
        for line in text.splitlines():
            m = ENTRY_RE.match(line)
            if m:
                comp = m.group("comp")
                jsx_rel = imports.get(comp)
                out.append({"id": m.group("id"), "label": m.group("label") or "", "component": comp,
                            "jsx": f"sections/{jsx_rel[2:]}" if jsx_rel else None})
        return out

    def get_section(self, section_id: str) -> dict | None:
        return next((s for s in self.list_sections() if s["id"] == section_id), None)

    def section_files(self, section_id: str) -> list[str]:
        """Paths (relative to src/) of the files that make up a section."""
        sec = self.get_section(section_id)
        if not sec or not sec["jsx"]:
            raise ProjectError(f"Unknown section '{section_id}'")
        jsx = sec["jsx"]
        css = jsx.rsplit(".", 1)[0] + ".css"
        files = [jsx]
        if (self.src / css).exists():
            files.append(css)
        return files

    def read(self, rel: str) -> str:
        return (self.src / rel).read_text(encoding="utf-8")

    # ---------- snapshots / backups ----------
    def snapshot(self) -> dict[str, str]:
        return {
            p.relative_to(self.src).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(self.src.rglob("*")) if p.is_file()
        }

    @staticmethod
    def changed_between(before: dict, after: dict) -> list[str]:
        return sorted(k for k in set(before) | set(after) if before.get(k) != after.get(k))

    def backup(self, label: str) -> Path:
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        safe = re.sub(r"[^\w-]+", "_", label)[:40]
        dest = self.backup_dir / f"{time.strftime('%Y%m%d-%H%M%S')}-{time.time_ns() % 10**6:06d}-{safe}"
        shutil.copytree(self.src, dest / "src")
        return dest

    def restore(self, backup: Path) -> None:
        shutil.rmtree(self.src)
        shutil.copytree(Path(backup) / "src", self.src)

    def latest_backup(self) -> Path | None:
        if not self.backup_dir.exists():
            return None
        dirs = sorted(d for d in self.backup_dir.iterdir() if d.is_dir())
        return dirs[-1] if dirs else None

    def undo(self) -> str | None:
        b = self.latest_backup()
        if not b:
            return None
        self.restore(b)
        shutil.rmtree(b)
        return b.name

    # ---------- writing ----------
    def write(self, rel: str, content: str) -> None:
        target = (self.src / rel).resolve()
        if self.src.resolve() not in target.parents:
            raise ProjectError(f"Refusing to write outside src/: {rel}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content.rstrip() + "\n", encoding="utf-8", newline="\n")

    def register_section(self, section_id: str, label: str, component: str, jsx_rel: str, after: str | None) -> None:
        """Insert import + registry entry (after `after`, default: before the last section)."""
        text = self.registry.read_text(encoding="utf-8")
        if IMPORT_MARK not in text or SECTION_MARK not in text:
            raise ProjectError("sections/index.js is missing its AGENT markers")
        lines = text.splitlines()
        imp = f"import {component} from './{jsx_rel.removeprefix('sections/')}';"
        lines.insert(lines.index(next(l for l in lines if l.strip() == IMPORT_MARK)), imp)
        entry_lbl = f" label: '{label}'," if label else ""
        entry = f"  {{ id: '{section_id}',{entry_lbl} Component: {component} }},"
        entries = [(i, ENTRY_RE.match(l)) for i, l in enumerate(lines)]
        entries = [(i, m) for i, m in entries if m]
        idx = None
        if after:
            idx = next((i + 1 for i, m in entries if m.group("id") == after), None)
        if idx is None:  # default: just before the final section (keeps Contact last)
            idx = entries[-1][0] if len(entries) > 1 else entries[-1][0] + 1
        lines.insert(idx, entry)
        self.registry.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
