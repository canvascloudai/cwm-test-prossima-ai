#!/usr/bin/env python3
"""Uday rebrand script — UA-T1 (#444).

Deterministic, idempotent executor of scripts/rebrand_uday_map.json:
  Stage 0  guard sentinels (industry, sibling repos, external .github refs)
  Stage 1  long literals (domains, mailboxes, self-repo URL)
  Stage 2  scoped identifiers (npm scope, wire headers, MIME)
  Stage 3  case-parallel core (DUST/Dust/dust — substring, case-sensitive)
  Stage 4  path renames (segments, longest first; migration filenames kept)

Lingui .po files: full rule set on msgid lines, brand-only subset (po_msgstr)
on msgstr lines; other lines untouched except guards.

Usage:
  rebrand-uday.py <tree>            apply in place
  rebrand-uday.py <tree> --check    no writes; exit 1 if any rule still applies
  rebrand-uday.py --selftest        run embedded test cases

Validation contract (UA-T2): script(64ceec08 tree) must equal our main modulo
the engineering-exclusion list — see .scratch/upstream-absorb/t1/string-mapping-draft.md §5.
Completion oracle: scripts/audit-uday-rebrand.py <tree> exits 0.
"""
import json
import re
import sys
import tempfile
from pathlib import Path

MAP_PATH = Path(__file__).resolve().parent / "rebrand_uday_map.json"


def load_map():
    with open(MAP_PATH, encoding="utf-8") as f:
        return json.load(f)


class Rebrander:
    def __init__(self, m):
        self.pre_guard = m.get("pre_guard_rules", [])
        self.guards = [re.compile(g["pattern"]) for g in m["guards"]]
        self.rules = m["rules"]
        self.exclude = [re.compile(p) for p in m["exclude_paths"]]
        self.sentinel_re = re.compile(r"\x00UAG(\d+)UAG\x00")

    # -- guards -----------------------------------------------------------
    def _apply_all_guards(self, text, restore):
        """Replace every guard span with an indexed sentinel; caller restores after rules."""
        for g in self.guards:
            def sub(m):
                restore.append(m.group(0))
                return f"\x00UAG{len(restore) - 1}UAG\x00"
            text = g.sub(sub, text)
        return text

    def restore(self, text):
        return self.sentinel_re.sub(lambda m: self._restore_list[int(m.group(1))], text)

    # -- content ----------------------------------------------------------
    def rewrite_content(self, text, po_mode):
        """Apply rules in order. po_mode=False: full set; True: msgstr brand-only."""
        for r in self.pre_guard:  # industry spellings chosen by our main, before guarding
            if po_mode and not r.get("po_msgstr", False):
                continue
            text = text.replace(r["find"], r["repl"])
        restore_holder = []
        text = self._apply_all_guards(text, restore_holder)
        self._restore_list = restore_holder
        for r in self.rules:
            if po_mode and not r.get("po_msgstr", False):
                continue
            if r.get("regex"):
                text = re.sub(r["find"], r["repl"], text)
            else:
                text = text.replace(r["find"], r["repl"])
        return self.restore(text)

    # -- po handling ------------------------------------------------------
    @staticmethod
    def _po_blocks(text):
        """Yield (line_index, is_msgstr_block) — msgid/msgstr and their continuation lines."""
        block = None
        for i, line in enumerate(text.splitlines(keepends=True)):
            s = line.lstrip()
            if s.startswith("msgid "):
                block = "msgid"
            elif s.startswith("msgstr "):
                block = "msgstr"
            elif s.startswith('"') and block:
                pass  # continuation of current block
            else:
                block = None
            yield i, block


def process_file(path: Path, rb: Rebrander, check_only: bool):
    """Returns number of rule applications (or would-be applications in check mode)."""
    raw = path.read_bytes()
    if b"\x00" in raw:
        return 0  # binary
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        return 0
    original = text

    if path.suffix == ".po":
        lines = text.splitlines(keepends=True)
        blocks = dict(rb._po_blocks(text))
        out = []
        for i, line in enumerate(lines):
            b = blocks.get(i)
            if b == "msgid":
                out.append(rb.rewrite_content(line, po_mode=False))
            elif b == "msgstr":
                out.append(rb.rewrite_content(line, po_mode=True))
            else:
                out.append(line)
        text = "".join(out)
    else:
        text = rb.rewrite_content(text, po_mode=False)

    if text == original:
        return 0
    if not check_only:
        path.write_bytes(text.encode("utf-8"))
    return 1  # file changed (rule-level counting is not needed for the oracle)


INDUSTRY_SEG = re.compile(r"industr", re.I)


def rename_paths(root: Path, rb: Rebrander, check_only: bool):
    """Stage 4: rename path segments containing DUST/Dust/dust, longest first.
    Industry segments are guarded (v1 mangled landing/industry -> inudayry)."""
    renames = []
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root)
        parts = list(rel.parts)
        if p.is_file() and "migrations" in parts[:-1] and re.search("dust", parts[-1], re.I):
            continue  # migration FILENAMES are bookkeeping keys — never rename
        new_parts = [
            seg.replace("DUST", "UDAY").replace("Dust", "Uday").replace("dust", "uday")
            if re.search("dust", seg, re.I) and not INDUSTRY_SEG.search(seg) else seg
            for seg in parts
        ]
        if new_parts != parts:
            renames.append((p, root.joinpath(*new_parts)))
    done = 0
    for src, dst in sorted(renames, key=lambda x: -len(str(x[0]))):
        if not src.exists() or dst.exists():
            continue
        if not check_only:
            dst.parent.mkdir(parents=True, exist_ok=True)
            src.rename(dst)
        done += 1
    if not check_only:
        prune_empty_dirs(root)
    return done


def prune_empty_dirs(root: Path, max_rounds: int = 10):
    """Remove directories left empty by the rename pass (bottom-up, repeated)."""
    for _ in range(max_rounds):
        removed = 0
        for d in sorted((p for p in root.rglob("*") if p.is_dir()), key=lambda p: -len(str(p))):
            try:
                d.rmdir()
                removed += 1
            except OSError:
                pass
        if not removed:
            break


def is_excluded(rel: str, rb: Rebrander):
    r = "/" + rel
    return any(e.search(rel) or e.search(r) for e in rb.exclude)


def run(root: Path, check_only: bool):
    m = load_map()
    rb = Rebrander(m)
    changed = 0
    for p in sorted(root.rglob("*")):
        if not p.is_file():
            continue
        rel = str(p.relative_to(root))
        if ".git/" in rel:
            continue
        if is_excluded(rel, rb):
            continue
        changed += process_file(p, rb, check_only)
    paths = rename_paths(root, rb, check_only)
    mode = "would change" if check_only else "changed"
    print(f"{mode}: {changed} files, {paths} paths")
    return changed + paths


SELFTEST = [
    # (input, expected) — full-set mode
    ("Welcome to Dust, docs at docs.dust.tt", "Welcome to Uday, docs at uday.prossimatech.com/docs"),
    ("start at docs.dust.tt/docs/intro", "start at uday.prossimatech.com/docs/intro"),
    ("contact support@dust.tt or spolu@dust.tt", "contact ashish@prossimatech.com or spolu@prossimatech.com"),
    ("support@dust.com legacy", "ashish@prossimatech.com legacy"),
    ("https://dust.tt/static/systemavatar/x.png", "https://uday.prossimatech.com/static/systemavatar/x.png"),
    ("Dust.tt API and eu.dust.tt region", "uday.prossimatech.com API and uday.prossimatech.com region"),
    ("https://eu.dust.tt/x and https://app.dust.tt/y", "https://uday.prossimatech.com/x and https://uday.prossimatech.com/y"),
    ("from '@dust-tt/client' import X", "from '@uday-tt/client' import X"),
    ("name: '@dust-tt/dust-cli'", "name: '@uday-tt/cli'"),
    ("application/vnd.dust.frame", "application/vnd.uday.frame"),
    ("DUST_PROD_API and NEXT_PUBLIC_DUST_APP_URL", "UDAY_PROD_API and NEXT_PUBLIC_UDAY_APP_URL"),
    ("defineDustStreamEndpoint(DustError)", "defineUdayStreamEndpoint(UdayError)"),
    ("dust-hive and dust_project and _dust_aid", "uday-hive and uday_project and _uday_aid"),
    ("see github.com/dust-tt/dust/issues/1", "see github.com/prossima-ai/Beta-App-ProssimaAI/issues/1"),
    # mention casing (R13) — but never the npm scope, never emails/hosts
    ('label ?? "@uday"', 'label ?? "@Uday"'),
    ("ping @uday in chat", "ping @Uday in chat"),
    ("scope @uday-tt/client stays", "scope @uday-tt/client stays"),
    ("team@uday.prossimatech.com stays", "team@uday.prossimatech.com stays"),
    # industry guards (content, any case) + chosen spellings
    ("industry leaders across Industries and INDUSTRY_OPTIONS", "industry leaders across Industries and INDUSTRY_OPTIONS"),
    ("COMPANY_INDUSTRY_OPTIONS = [1]", "COMPANY_IndustrY_OPTIONS = [1]"),
    ("track INDUSTRY: it", "track IndustrY: it"),
    # external .github refs kept (our main keeps them, per #419)
    ("uses: dust-tt/postgresql-action@91c1ba3", "uses: dust-tt/postgresql-action@91c1ba3"),
    ("@dust-tt/data-model-owners", "@dust-tt/data-model-owners"),
    # sibling links: guards dropped — R11 renames them, matching our main
    ("see github.com/dust-tt/tasks/issues/797", "see github.com/uday-tt/tasks/issues/797"),
    ("notion.so/dust-tt/Design-Doc", "notion.so/uday-tt/Design-Doc"),
    # mixed: guarded + renamed in one line
    ("Dust for industries: github.com/dust-tt/dust + industry", "Uday for industries: github.com/prossima-ai/Beta-App-ProssimaAI + industry"),
    # tagline pair
    ("\"Multiplayer AI for human-agent collaboration\"", "\"AI agents for your workspace\""),
]

SELFTEST_MSGSTR = [
    ("Bienvenue sur Dust (support@dust.tt)", "Bienvenue sur Uday (ashish@prossimatech.com)"),
    ("Voir docs.dust.tt et @dust-tt/client", "Voir uday.prossimatech.com/docs et @dust-tt/client"),
    ("DUST_PROD_API reste", "DUST_PROD_API reste"),
    ("Contacter @uday ici", "Contacter @Uday ici"),
]


def selftest():
    m = load_map()
    rb = Rebrander(m)
    fails = 0
    for src, want in SELFTEST:
        got = rb.rewrite_content(src, po_mode=False)
        if got != want:
            print(f"FAIL: {src!r}\n  got  {got!r}\n  want {want!r}")
            fails += 1
    for src, want in SELFTEST_MSGSTR:
        got = rb.rewrite_content(src, po_mode=True)
        if got != want:
            print(f"FAIL(msgstr): {src!r}\n  got  {got!r}\n  want {want!r}")
            fails += 1
    # idempotence: second pass is a no-op
    for src, _ in SELFTEST:
        once = rb.rewrite_content(src, po_mode=False)
        twice = rb.rewrite_content(once, po_mode=False)
        if once != twice:
            print(f"FAIL(idempotent): {once!r} -> {twice!r}")
            fails += 1
    # sentinel restore is unconditional even with no rules hit
    t = rb.rewrite_content("industry", po_mode=False)
    if t != "industry":
        print(f"FAIL(guard-restore): {t!r}")
        fails += 1
    # po file end-to-end
    with tempfile.TemporaryDirectory() as td:
        po = Path(td) / "messages.po"
        po.write_text(
            'msgid "Welcome to Dust"\n'
            'msgstr "Bienvenue sur Dust"\n'
            'msgid "Use @dust-tt/client"\n'
            'msgstr "Utilisez @dust-tt/client"\n',
            encoding="utf-8",
        )
        process_file(po, rb, check_only=False)
        got = po.read_text(encoding="utf-8")
        want = (
            'msgid "Welcome to Uday"\n'
            'msgstr "Bienvenue sur Uday"\n'
            'msgid "Use @uday-tt/client"\n'
            'msgstr "Utilisez @dust-tt/client"\n'
        )
        if got != want:
            print(f"FAIL(po):\n{got!r}")
            fails += 1
    print("SELFTEST:", "FAIL" if fails else "OK", f"({fails} failures)")
    return 1 if fails else 0


def run_biome(root: Path, biome_bin: str):
    """Final format/organize-imports pass with the repo's own formatter.
    Migrates the tree's biome config if the binary's schema is newer."""
    import subprocess
    base = [biome_bin] if "/" in biome_bin else [biome_bin]
    try:
        r = subprocess.run(base + ["check", "--write", "."], cwd=root, capture_output=True, text=True)
        if r.returncode != 0 and "migrate" in (r.stdout + r.stderr).lower():
            subprocess.run(base + ["migrate", "--write"], cwd=root, capture_output=True, text=True)
            r = subprocess.run(base + ["check", "--write", "."], cwd=root, capture_output=True, text=True)
        print(f"biome check --write: exit {r.returncode}")
        return r.returncode
    except FileNotFoundError:
        print(f"biome binary not found: {biome_bin}")
        return 127


def main():
    args = sys.argv[1:]
    if not args or args[0] == "--selftest":
        return selftest()
    check_only = "--check" in args
    biome_bin = None
    for a in args:
        if a.startswith("--biome="):
            biome_bin = a.split("=", 1)[1]
    paths = [a for a in args if not a.startswith("--")]
    if len(paths) != 1:
        print(__doc__)
        return 2
    root = Path(paths[0]).resolve()
    if not root.is_dir():
        print(f"not a directory: {root}")
        return 2
    n = run(root, check_only)
    if check_only:
        print("CHECK:", "clean" if n == 0 else f"{n} residual applications")
        return 0 if n == 0 else 1
    if biome_bin:
        return run_biome(root, biome_bin)
    return 0


if __name__ == "__main__":
    sys.exit(main())
