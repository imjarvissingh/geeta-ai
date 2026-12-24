#!/usr/bin/env python3
"""Documentation checks. Standard library only. Exit code 1 on any problem."""
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
PRESERVED = {
    "G0_APPROVAL.md": "fed21f2df67a8ea53c76dcd79b72935d48667f976a472e7e4575c7a291d43746",
    "RESEARCH_REPORT.md": "cc96c5541883fa2d2e4e11f0d2cdd02ab102312880ac09fd4e3c29be734fa72c",
}
REQ = r"(?:PRD|TRD|UXR|LIC|SAF|PRV|SEC|CST|EVL|OPS)-\d{2}"
DISPOSITIONS = {
    "RESOLVED_IN_SPEC", "PENDING_FEASIBILITY", "PENDING_LICENSE_CLEARANCE",
    "PENDING_OWNER_DECISION", "PENDING_LEGAL_REVIEW", "REJECTED_WITH_RATIONALE",
}
CASE_FIELDS = {"id", "category", "language", "input", "expected", "evidence",
               "forbidden", "severity", "scoring", "requirements", "execution"}
PRIVATE = re.compile(r"drive\.google\.com|docs\.google\.com|/Users/\w|/home/\w|CloudStorage")

errors = []


def slug(heading):
    text = re.sub(r"[`*]", "", heading.strip().lower())
    return re.sub(r"\s", "-", re.sub(r"[^\w\s-]", "", text))


def prose(text):
    return re.sub(r"(?ms)^```.*?^```", "", text)


files = sorted(ROOT.glob("*.md")) + sorted(DOCS.glob("*.md"))
texts = {f: f.read_text(encoding="utf-8") for f in files}
anchors = {f: {slug(h) for h in re.findall(r"(?m)^#{1,6} (.+)$", prose(t))} for f, t in texts.items()}

for f, text in texts.items():
    name = f.relative_to(ROOT)
    if len(re.findall(r"(?m)^```", text)) % 2:
        errors.append(f"{name}: unbalanced code fence")
    if PRIVATE.search(text):
        errors.append(f"{name}: private link or local path")
    body = prose(text)
    if f.name not in PRESERVED and len(re.findall(r"(?m)^# ", body)) != 1:
        errors.append(f"{name}: needs exactly one H1")
    for target in re.findall(r"\]\(([^)\s]+)\)", body):
        if re.match(r"[a-z]+:", target):
            continue
        path, _, anchor = target.partition("#")
        dest = (f.parent / path).resolve() if path else f
        if not dest.exists():
            errors.append(f"{name}: broken link {target}")
        elif anchor and anchor not in anchors.get(dest, set()):
            errors.append(f"{name}: broken anchor {target}")
    width = None
    for n, line in enumerate(body.splitlines(), 1):
        cells = len(re.findall(r"(?<!\\)\|", line)) if line.startswith("|") else None
        if cells and width and cells != width and f.name not in PRESERVED:
            errors.append(f"{name}: uneven table row: {line[:60]}")
        width = cells

for doc, want in PRESERVED.items():
    if hashlib.sha256((DOCS / doc).read_bytes()).hexdigest() != want:
        errors.append(f"docs/{doc}: preserved file was changed")

defined = Counter()
for f, text in texts.items():
    if f.name not in PRESERVED:
        defined.update(re.findall(rf"\*\*({REQ})\*\*", text))
errors += [f"{r}: defined {n} times" for r, n in defined.items() if n != 1]
for f, text in texts.items():
    for r in set(re.findall(rf"\b{REQ}\b", text)) - set(defined):
        errors.append(f"{f.name}: unknown requirement {r}")

trace = texts[DOCS / "REQUIREMENTS_TRACEABILITY.md"]
rows = Counter(re.findall(rf"(?m)^\| ({REQ}) \|", trace))
errors += [f"{r}: {rows[r]} traceability rows" for r in defined if rows[r] != 1]
findings = re.findall(r"(?m)^\| (RES-\d{3}) \| `(\w+)` \|", trace)
if [i for i, _ in findings] != [f"RES-{n:03}" for n in range(1, 19)]:
    errors.append("findings RES-001 to RES-018 are not each listed once")
errors += [f"{i}: bad disposition {d}" for i, d in findings if d not in DISPOSITIONS]

tasks = set(re.findall(r"(?m)^\| ((?:ENG|COR|SFT|LEG|ACC)-\d{2}) \|", texts[DOCS / "BACKLOG.md"]))
tasks |= set(re.findall(r"(?m)^### (FEA-\d{2}) ", texts[DOCS / "FEASIBILITY_PLAN.md"]))
adrs = Counter(re.findall(r"(?m)^## (ADR-\d{3}):", texts[DOCS / "ADR_LOG.md"]))
errors += [f"{a}: used {n} times" for a, n in adrs.items() if n > 1]
risks = texts[DOCS / "RISKS_AND_OPEN_QUESTIONS.md"]
known = tasks | set(adrs) | set(re.findall(r"\*\*((?:OD|LR)-\d{2})\*\*", risks))
for f, text in texts.items():
    if f.name in PRESERVED:
        continue
    for ref in set(re.findall(r"\b(?:ENG|COR|SFT|LEG|ACC|FEA|OD|LR)-\d{2}\b|\bADR-\d{3}\b", text)) - known:
        errors.append(f"{f.name}: unknown reference {ref}")

ids = []
for n, line in enumerate((DOCS / "evaluation/cases.jsonl").read_text(encoding="utf-8").splitlines(), 1):
    case = json.loads(line)
    ids.append(case["id"])
    if set(case) != CASE_FIELDS:
        errors.append(f"cases.jsonl:{n}: wrong fields")
    if set(case["requirements"]) - set(defined):
        errors.append(f"cases.jsonl:{n}: unknown requirement")
if ids != [f"EVAL-{n:03}" for n in range(1, len(ids) + 1)] or len(ids) < 150:
    errors.append("cases.jsonl: IDs are not sequential or fewer than 150 cases")

if errors:
    print("\n".join(sorted(errors)))
    print(f"FAILED: {len(errors)} problem(s)")
    sys.exit(1)
print(f"OK: {len(files)} documents, {len(defined)} requirements, {len(findings)} findings, "
      f"{len(adrs)} ADRs, {len(ids)} evaluation cases")
