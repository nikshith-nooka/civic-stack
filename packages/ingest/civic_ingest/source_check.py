"""Have the sources behind data/*.json changed? Run weekly by .github/workflows/source-check.yml.

python -m civic_ingest.source_check [--data DIR] [--report PATH]

Downloads the RTI Act PDF and the rtionline.gov.in public authority list again
(docs/sources.md rows 1a and 3b, at the source_url in each file's meta) and
compares them with what the data was built from. Writes a Markdown report.
Exit 0: nothing changed. 3: something changed. 4: a source could not be read
(blocked, down or not the expected page), so nothing can be said about it.
(Not 1 or 2: those are what Python and argparse exit with when they fail.)
"""

import argparse
import datetime
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

from .rti_authorities import parse

# docs/sources.md row 1a: the PDF that data/raw/rti-act-2005.txt was extracted
# from. data/rti-act.json keeps the text's hash, and the text depends on the
# pypdf version, so the PDF's own hash is the stable thing to compare.
RTI_ACT_PDF_SHA256 = "8956eaba5db4079674bc16e50c14b210e8872c28e8a18f458f01a8fbcdde1479"
UNCHANGED, CHANGED, UNREADABLE = 0, 3, 4
AUTHORITY_FIELDS = ("sha256", "stated_total", "table_rows", "parsed_total")


class Unreadable(Exception):
    """The source answered with something other than the expected document."""


def sha256(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def compare_rti_act(pdf: bytes) -> list[str]:
    if not pdf.startswith(b"%PDF-"):
        raise Unreadable(f"not a PDF ({len(pdf)} bytes starting {pdf[:40]!r})")
    now = sha256(pdf)
    if now == RTI_ACT_PDF_SHA256:
        return []
    return [f"RTI Act PDF SHA-256: {RTI_ACT_PDF_SHA256} → {now}"]


def compare_authorities(html: bytes, meta: dict) -> list[str]:
    stated, table_rows, rows = parse(html.decode("utf-8", errors="replace"))
    if stated is None:
        raise Unreadable(f"no 'Total - N' heading in {len(html)} bytes: not the list page")
    now = {"sha256": sha256(html), "stated_total": stated,
           "table_rows": table_rows, "parsed_total": len(rows)}
    return [f"public authorities {k}: {meta[k]} → {now[k]}"
            for k in AUTHORITY_FIELDS if meta[k] != now[k]]


def fetch(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def check(data_dir: Path, get=fetch) -> tuple[int, str]:
    """Return (exit code, Markdown report)."""
    act = json.loads((data_dir / "rti-act.json").read_text("utf-8"))["meta"]
    pa = json.loads((data_dir / "public-authorities.json").read_text("utf-8"))["meta"]
    sources = [
        ("RTI Act 2005 PDF (DoPT)", act["source_url"], compare_rti_act),
        ("Public authority list (rtionline.gov.in)", pa["source_url"],
         lambda b: compare_authorities(b, pa)),
    ]
    lines, changed, unreadable = [], False, False
    for name, url, compare in sources:
        try:
            diffs = compare(get(url))
        # OSError: DNS, refused, timeout, HTTP 403/5xx. ValueError: the page parses
        # but not as before (rti_authorities.parse). Each is reported, not raised.
        except (OSError, ValueError, Unreadable) as e:
            unreadable = True
            lines.append(f"- **{name}: could not be read.** {type(e).__name__}: {e}  \n  {url}")
            continue
        changed |= bool(diffs)
        lines.append(f"- **{name}: {'changed' if diffs else 'unchanged'}.**  \n  {url}")
        lines += [f"  - {d}" for d in diffs]
    code = UNREADABLE if unreadable else CHANGED if changed else UNCHANGED
    head = {UNCHANGED: "Nothing changed.",
            CHANGED: "A source changed: re-run the ingest and review the data.",
            UNREADABLE: "A source could not be read, so it was not checked. "
               "Government sites sometimes block cloud runners; try from another network."}[code]
    if code == UNREADABLE and changed:
        head += " Another source changed."
    report = f"## Weekly source check, {datetime.date.today().isoformat()}\n\n{head}\n\n" + "\n".join(lines) + "\n"
    return code, report


def main() -> None:
    ap = argparse.ArgumentParser(prog="python -m civic_ingest.source_check")
    ap.add_argument("--data", default="data", type=Path)
    ap.add_argument("--report", type=Path, help="also write the report here")
    a = ap.parse_args()
    code, report = check(a.data)
    print(report)
    if a.report:
        a.report.write_text(report, "utf-8")
    sys.exit(code)


if __name__ == "__main__":
    main()
