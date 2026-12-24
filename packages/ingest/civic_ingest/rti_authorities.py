"""Parse the public list of public authorities on rtionline.gov.in (request/allpa.php).

Each authority is a <tr data-level data-id data-parent> whose first <td> holds the name.
Some authorities are listed twice (once as a heading and once under their ministry),
so authorities are counted by distinct data-id. `ministry` is the name of the top
ancestor shown on the page: some departments' parent ministry has no row of its own,
so for those it is the department.
"""

import datetime
import hashlib
import re
from html.parser import HTMLParser

ACKNOWLEDGEMENT = (
    "Source: RTI Online, Department of Personnel and Training, "
    "Government of India (rtionline.gov.in)"
)


class _Rows(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.rows: list[dict] = []
        self.total: int | None = None
        self._row: dict | None = None
        self._in_td = False
        self._in_h1 = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "tr" and "data-id" in a:
            self._row = {"id": a["data-id"], "parent": a.get("data-parent") or "", "text": ""}
        elif tag == "td" and self._row is not None:
            self._in_td = True
        elif tag == "h1":
            self._in_h1 = True

    def handle_endtag(self, tag):
        if tag == "td":
            self._in_td = False
        elif tag == "tr" and self._row is not None:
            self._row["name"] = " ".join(self._row.pop("text").split())
            self.rows.append(self._row)
            self._row = None
        elif tag == "h1":
            self._in_h1 = False

    def handle_data(self, data):
        if self._in_td and self._row is not None:
            self._row["text"] += data
        elif self._in_h1 and (m := re.search(r"Total\s*-\s*(\d+)", data)):
            self.total = int(m.group(1))


def parse(html: str) -> tuple[int | None, int, list[dict]]:
    """Return (stated total from the heading, table rows, [{id, name, ministry}] by distinct id)."""
    p = _Rows()
    p.feed(html)
    p.close()
    by_id: dict[str, dict] = {}
    for r in p.rows:
        seen = by_id.setdefault(r["id"], r)
        if (seen["name"], seen["parent"]) != (r["name"], r["parent"]):
            raise ValueError(f"id {r['id']} listed with different name or parent")

    def root(i: str) -> str:
        path = set()
        while (parent := by_id[i]["parent"]) and parent in by_id:
            if i in path:
                raise ValueError(f"cycle at id {i}")
            path.add(i)
            i = parent
        return by_id[i]["name"]

    out = [{"id": int(i), "name": r["name"], "ministry": root(i)} for i, r in by_id.items()]
    return p.total, len(p.rows), sorted(out, key=lambda r: (r["ministry"], r["name"], r["id"]))


def build(html_bytes: bytes, url: str, date: str, expected: int | None) -> dict:
    """Parse and check: distinct authorities must equal `expected` (default: the stated total)."""
    datetime.date.fromisoformat(date)  # raises unless YYYY-MM-DD
    stated, table_rows, rows = parse(html_bytes.decode("utf-8"))
    if stated is None:
        raise ValueError("heading 'Total - N' not found")
    want = stated if expected is None else expected
    if len(rows) != want:
        raise ValueError(f"expected {want} authorities, parsed {len(rows)} (stated total {stated})")
    return {
        "meta": {
            "source_url": url,
            "fetched_on": date,
            "sha256": hashlib.sha256(html_bytes).hexdigest(),
            "stated_total": stated,
            "table_rows": table_rows,
            "parsed_total": len(rows),  # distinct data-id; the rest of table_rows are repeats
            "acknowledgement": ACKNOWLEDGEMENT,
        },
        "authorities": rows,
    }


def main() -> None:
    import argparse
    import json

    ap = argparse.ArgumentParser(prog="python -m civic_ingest.rti_authorities")
    ap.add_argument("html", help="local copy of request/allpa.php")
    ap.add_argument("--url", required=True)
    ap.add_argument("--date", required=True, help="fetch date, YYYY-MM-DD")
    ap.add_argument("--expected", type=int, help="distinct authorities; default: the stated total")
    ap.add_argument("--out", default="data/public-authorities.json")
    a = ap.parse_args()
    with open(a.html, "rb") as f:
        data = build(f.read(), a.url, a.date, a.expected)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    m = data["meta"]
    print(f"{a.out}: {m['parsed_total']} authorities parsed, stated total {m['stated_total']}")


if __name__ == "__main__":
    main()
