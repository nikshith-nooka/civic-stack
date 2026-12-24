"""The RTI Act text (pypdf extraction of the DoPT PDF) → sections, sub-sections and clauses.

Only whitespace and line-break hyphenation are normalised, plus the reviewed
fixes in rti_act_corrections.py. Footnote and
amendment markers ("1[", its closing "]", "1***") are taken out of the text
and their footnotes are kept in each unit's `notes`.
"""

import hashlib
import re

from .rti_act_corrections import CORRECTIONS

ACT = "Right to Information Act, 2005"
PAGE_NO = re.compile(r"\d+\s*")
FOOTNOTE = re.compile(r"(\d+)\.\s+(.*)")
# "1[" opens an amendment, "]" closes it, "1***" / "7* * * * *" marks an omission.
MARKER = re.compile(r"(?<![\w(])(\d{1,2})\[|(\d{1,2}) ?\*(?: ?\*)+|\[|\]")
NOTE = re.compile("\ue000(\\d+)\ue001")
SECTION = re.compile(r"(\d+[A-Z]?)\.\s+(.+?)\s*\.—(.*)")
LISTED = re.compile(r"(\d+[A-Z]?)\.\s+(.+?)\.\s*")
SUB = re.compile(r"(?:\ue000\d+\ue001)?\((\d+[A-Z]?)\)")
CLAUSE = re.compile(r"(?:\ue000\d+\ue001)?\(([a-z]+)\)")
SCHEDULE = re.compile(r"THE (\w+) SCHEDULE")
ROMAN_II = "ii"


def clean(text: str) -> str:
    """Collapse whitespace and close the gaps the PDF puts around hyphens, brackets and quotes."""
    text = " ".join(text.split())
    text = re.sub(r"(\w) *- *(\w)", r"\1-\2", text)  # "sub -section", "self - government"
    text = re.sub(r"\( +", "(", text)  # "( 1)"
    text = re.sub(r" +\)", ")", text)  # "(24 of 2019 )"
    text = re.sub(r"“ +", "“", text)
    return re.sub(r" +”", "”", text)  # "“appropriate Government ”"


def join_lines(lines: list[str]) -> str:
    """Join PDF lines; a line ending in "-" continues the word on the next line."""
    out = ""
    for line in lines:
        line = line.strip()
        if out.endswith("-"):
            out += line
        elif line:
            out += (" " if out else "") + line
    return out


def pages(raw: str) -> list[list[str]]:
    """Split at the page-number lines (a number, then a blank line)."""
    lines = raw.splitlines()
    out, cur, i = [], [], 0
    while i < len(lines):
        if PAGE_NO.fullmatch(lines[i]) and (i + 1 == len(lines) or not lines[i + 1].strip()):
            out.append(cur)
            cur, i = [], i + 2
            continue
        cur.append(lines[i])
        i += 1
    out.append(cur)
    return [p for p in out if any(l.strip() for l in p)]


def split_footnotes(page: list[str]) -> tuple[list[str], dict[str, str]]:
    """Body lines and {marker number: footnote text}. Footnotes follow the page's last blank line."""
    blanks = [i for i, l in enumerate(page) if not l.strip()]
    if not blanks or blanks[-1] + 1 >= len(page) or not FOOTNOTE.fullmatch(page[blanks[-1] + 1].strip()):
        return page, {}
    notes: dict[str, list[str]] = {}
    for line in page[blanks[-1] + 1 :]:
        m = FOOTNOTE.fullmatch(line.strip())
        if m:
            notes[m[1]] = [m[2]]
        elif line.strip():
            notes[list(notes)[-1]].append(line)
    return page[: blanks[-1]], {n: clean(join_lines(ls)) for n, ls in notes.items()}


def strip_markers(page_lines: list[list[str]], page_notes: list[dict[str, str]]) -> tuple[list[str], list[str]]:
    """Replace markers with sentinels that point into the returned footnote list."""
    footnotes: list[str] = []
    stack: list[int | None] = []  # open "[" : footnote index, or None for a plain bracket
    out = []

    def sentinel(k: int) -> str:
        return f"\ue000{k}\ue001"

    for lines, notes in zip(page_lines, page_notes):
        for line in lines:
            def repl(m: re.Match) -> str:
                n = m[1] or m[2]
                if n:
                    if n not in notes:
                        raise ValueError(f"marker {m[0]!r} has no footnote on its page: {line!r}")
                    footnotes.append(notes[n])
                    if m[1]:
                        stack.append(len(footnotes) - 1)
                    return sentinel(len(footnotes) - 1)
                if m[0] == "[":
                    stack.append(None)
                    return "["
                k = stack.pop()
                return "]" if k is None else sentinel(k)

            out.append(MARKER.sub(repl, line))
    if stack:
        raise ValueError(f"unclosed amendment brackets: {stack}")
    return out, footnotes


def finish(text: str, footnotes: list[str]) -> tuple[str, list[str]]:
    """Clean text and move its sentinels into notes."""
    notes = list(dict.fromkeys(footnotes[int(k)] for k in NOTE.findall(text)))
    text = re.sub(r"(?<=\w) +(?=\ue000\d+\ue001[.,;:])", "", text)  # "India 1***." → "India."
    return clean(NOTE.sub("", text)), notes


def next_letter(cur: str, label: str, after: str | None) -> bool:
    """Is `label` the next top-level clause after `cur`? Handles inserted (ca), (cb).

    "(i)" followed by "(ii)" is a roman sub-clause, not the letter i."""
    if label == "i" and after == ROMAN_II:
        return False
    succ = lambda s: s[:-1] + chr(ord(s[-1]) + 1)  # noqa: E731
    return label in {succ(cur), cur + "a", succ(cur[:1])}


def split_clauses(lines: list[str]) -> list[tuple[str, list[str]]]:
    """[(clause label, lines)] for top-level (a), (b)… clauses; [] if the unit has none.

    The last clause ends before a "Provided"/"Explanation" line."""
    labels = [(i, m[1]) for i, l in enumerate(lines) if (m := CLAUSE.match(l.strip()))]
    if not labels or labels[0][1] != "a":
        return []
    starts, cur = [], None
    for n, (i, label) in enumerate(labels):
        after = labels[n + 1][1] if n + 1 < len(labels) else None
        if cur is None or next_letter(cur, label, after):
            starts.append((i, label))
            cur = label
    out = []
    for n, (i, label) in enumerate(starts):
        end = starts[n + 1][0] if n + 1 < len(starts) else len(lines)
        if n + 1 == len(starts):
            end = next((j for j in range(i + 1, end) if lines[j].strip().startswith(("Provided", "Explanation"))), end)
        out.append((label, lines[i:end]))
    return out


def correct(units: list[dict], corrections: list[dict]) -> None:
    """Apply the reviewed fixes for extraction errors; each `before` must occur exactly once in its unit."""
    by_id = {u["id"]: u for u in units}
    for c in corrections:
        text = by_id[c["unit_id"]]["text"]
        if text.count(c["before"]) != 1:
            raise ValueError(f"{c['unit_id']}: correction text {c['before']!r} found {text.count(c['before'])} times")
        by_id[c["unit_id"]]["text"] = text.replace(c["before"], c["after"])


def parse(raw_bytes: bytes, source_url: str, as_on: str, corrections: list[dict] = CORRECTIONS) -> dict:
    raw = raw_bytes.decode("utf-8")
    split = [split_footnotes(p) for p in pages(raw)]
    lines, footnotes = strip_markers([b for b, _ in split], [n for _, n in split])
    stripped = [l.strip() for l in lines]

    # Arrangement of sections: the official headings and the counts to check against.
    a0 = stripped.index("ARRANGEMENT OF SECTIONS")
    body0 = stripped.index("CHAPTER I", a0 + 1)
    body0 = stripped.index("CHAPTER I", body0 + 1)  # the first is in the arrangement
    listed = {m[1]: m[2] for l in stripped[a0:body0] if (m := LISTED.fullmatch(l))}
    listed_schedules = [l for l in stripped[a0:body0] if SCHEDULE.fullmatch(l.rstrip("."))]
    sch0 = stripped.index("THE FIRST SCHEDULE", body0)
    end = stripped.index("STATEMENT OF OBJECTS AND REASONS", sch0)

    # Sections: drop chapter headings, then cut at each "N. Heading.—" line.
    body, skip = [], False
    for l in lines[body0:sch0]:
        if skip:
            skip = False
        elif re.fullmatch(r"CHAPTER [IVX]+", l.strip()):
            skip = True  # the next line is the chapter title
        else:
            body.append(l)
    sections: list[tuple[str, str, list[str]]] = []
    for l in body:
        m = SECTION.fullmatch(l.strip())
        if m and m[1] in listed and m[1] not in {s for s, _, _ in sections}:
            sections.append((m[1], m[2], [m[3]]))
        elif not sections:
            raise ValueError(f"text before the first section: {l!r}")
        else:
            sections[-1][2].append(l)

    units, warnings = [], []
    for num, body_heading, sec_lines in sections:
        official = listed[num]
        if re.sub(r"\s", "", body_heading) == re.sub(r"\s", "", official):
            heading = official  # same words; the arrangement has no stray spaces
        else:
            heading = clean(body_heading)
            warnings.append(f"s{num}: heading in the text {heading!r} differs from the arrangement {official!r}")

        def unit(uid: str, sub: str | None, clause: str | None, ls: list[str]) -> None:
            text, notes = finish(join_lines(ls), footnotes)
            if not text:
                raise ValueError(f"{uid}: empty text")
            ref = num + (f"({sub})" if sub else "") + (f"({clause})" if clause else "")
            u = {"id": uid, "section": num, "sub": sub, "clause": clause, "heading": heading, "text": text,
                 "citation": f"{ACT}, s. {ref}"}
            if notes:
                u["notes"] = notes
            units.append(u)

        first = next((l.strip() for l in sec_lines if l.strip()), "")
        if (m := SUB.match(first)) and m[1] == "1":
            subs: list[tuple[str | None, list[str]]] = []
            for l in sec_lines:
                m = SUB.match(l.strip())
                if m and m[1] == str(len(subs) + 1):  # (1), (2)… in order; anything else is running text
                    subs.append((m[1], [l]))
                elif subs:
                    subs[-1][1].append(l)
        else:  # no sub-sections, e.g. s. 2, 3, 9
            subs = [(None, sec_lines)]
        for sub, ls in subs:
            uid = f"s{num}" + (f"({sub})" if sub else "")
            unit(uid, sub, None, ls)
            for label, cls in split_clauses(ls):
                unit(f"{uid}({label})", sub, label, cls)

    schedules = []
    starts = [i for i in range(sch0, end) if SCHEDULE.fullmatch(stripped[i])]
    for n, i in enumerate(starts):
        text, notes = finish(join_lines(lines[i + 1 : starts[n + 1] if n + 1 < len(starts) else end]), footnotes)
        name = SCHEDULE.fullmatch(stripped[i])[1].title()
        u = {"id": f"sch{n + 1}", "section": None, "sub": None, "clause": None, "heading": stripped[i],
             "text": text, "citation": f"{ACT}, {name} Schedule"}
        if notes:
            u["notes"] = notes
        schedules.append(u)

    correct(units + schedules, corrections)
    check(units, schedules, list(listed), len(listed_schedules))
    meta = {
        "source_url": source_url,
        "as_on": as_on,
        "sha256": hashlib.sha256(raw_bytes).hexdigest(),
        "sections": len({u["section"] for u in units}),
        "schedules": len(schedules),
    }
    return {"meta": meta, "units": units + schedules, "warnings": warnings}


def check(units: list[dict], schedules: list[dict], listed: list[str], listed_schedules: int) -> None:
    """Fail unless the text has exactly the 31 sections and 2 schedules the arrangement lists."""
    problems = []
    if [str(n) for n in range(1, 32)] != [s for s in listed if s.isdigit()]:
        problems.append(f"arrangement lists sections {listed}, not 1..31")
    if len(listed) != 31:
        problems.append(f"arrangement lists {len(listed)} sections, not 31")
    found = list(dict.fromkeys(u["section"] for u in units))
    if found != listed:
        problems.append(f"sections in the text {found} differ from the arrangement {listed}")
    if listed_schedules != 2 or len(schedules) != 2:
        problems.append(f"expected 2 schedules, arrangement lists {listed_schedules}, text has {len(schedules)}")
    if empty := [u["id"] for u in units + schedules if not u["text"].strip()]:
        problems.append(f"empty text: {empty}")
    if dupes := sorted({u["id"] for u in units if [v["id"] for v in units].count(u["id"]) > 1}):
        problems.append(f"duplicate ids: {dupes}")
    if problems:
        raise ValueError("; ".join(problems))
