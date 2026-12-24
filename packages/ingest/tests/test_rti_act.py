"""RTI Act parser on data/raw/rti-act-2005.txt.

fixtures/rti_act_golden.txt holds lines copied from that file (the page-number
line inside s. 20(1) left out)."""

import re
from pathlib import Path

import pytest

from civic_ingest.rti_act import parse
from civic_ingest.rti_act_corrections import CORRECTIONS

RAW = (Path(__file__).parents[3] / "data/raw/rti-act-2005.txt").read_bytes()
DATA = parse(RAW, "https://example.invalid/act.pdf", "2025-11-18")
UNITS = {u["id"]: u for u in DATA["units"]}
GOLDEN = {
    head: body
    for head, body in re.findall(r"^== (\S+)\n(.*?)(?=^== |\Z)", (Path(__file__).parent / "fixtures/rti_act_golden.txt").read_text(), re.S | re.M)
}


def nospace(s: str) -> str:
    return re.sub(r"\s", "", s)


def test_counts():
    assert DATA["meta"]["sections"] == 31
    assert DATA["meta"]["schedules"] == 2
    assert [u["section"] for u in DATA["units"] if u["section"]][-1] == "31"
    assert [u["id"] for u in DATA["units"] if u["section"] is None] == ["sch1", "sch2"]


@pytest.mark.parametrize("uid", ["s6(1)", "s7(1)", "s8(1)(j)", "s19(1)", "s20(1)"])
def test_golden_wording(uid):
    source = GOLDEN[uid].split(".—", 1)[-1]  # drop "N. Heading .—"
    source = re.sub(r"^1\[|\]\s*$", "", source.strip())  # amendment marker on s. 8(1)(j)
    text = UNITS[uid]["text"]
    assert nospace(text) == nospace(source)  # every character, in order
    assert text == " ".join(text.split())  # single spaces only


def test_whitespace_and_hyphenation_examples():
    assert "the proviso to sub-section (2) of section 5" in UNITS["s7(1)"]["text"]  # "sub -section"
    assert "clause (a) of sub-section (3) of section 7" in UNITS["s19(1)"]["text"]  # "( a)"
    assert "each sub-divisional level or other sub-district level" in UNITS["s5(2)"]["text"]  # "sub -\ndistrict"
    assert "self-government" in UNITS["s2(h)"]["text"]  # "self - government"


def test_markers_become_notes():
    assert UNITS["s8(1)(j)"]["text"] == "(j) information which relates to personal information;"
    assert UNITS["s8(1)(j)"]["notes"] == ["Subs. by Act 22 of 2023, s. 44 for clause (j) (w.e.f. 13-11-2025)."]
    assert UNITS["s1(2)"]["text"] == "(2) It extends to the whole of India."
    assert all(not re.search(r"\d\[|\d\*|\ue000", u["text"]) for u in DATA["units"])


def test_citation_and_clauses():
    assert UNITS["s7(1)"]["citation"] == "Right to Information Act, 2005, s. 7(1)"
    assert UNITS["s8(1)(j)"]["citation"] == "Right to Information Act, 2005, s. 8(1)(j)"
    assert [u["clause"] for u in DATA["units"] if u["id"].startswith("s8(1)(")] == list("abcdefghij")
    assert [u["clause"] for u in DATA["units"] if u["id"].startswith("s27(2)(")] == ["a", "b", "c", "ca", "cb", "d", "e", "f"]


def test_missing_section_fails_loudly():
    broken = RAW.replace("31. Repeal.—".encode(), b"Repeal.\xe2\x80\x94")
    with pytest.raises(ValueError, match="sections in the text"):
        parse(broken, "u", "2025-11-18")


def test_each_correction_matches_the_raw_parse_once():
    raw = {u["id"]: u["text"] for u in parse(RAW, "u", "2025-11-18", corrections=[])["units"]}
    for c in CORRECTIONS:
        assert raw[c["unit_id"]].count(c["before"]) == 1, c
        assert c["pdf_page"] in range(1, 26) and c["reason"], c


# Fragments pypdf left in the text (issue #35), headings included.
SPLIT = ["pur poses", "th at ", "not ice", "applic ant", "general ity", "Commissioner /State",
         "Offic ers", "Ce ntral", "Info rmation", "reject ion", "the solemnly affirm", "7. ."]


def test_no_known_split_fragments_left():
    left = [(u["id"], f) for u in DATA["units"] for f in SPLIT if f in u["text"] or f in u["heading"]]
    assert left == []


def test_corrected_wording():
    assert "swear in the name of God/solemnly affirm that I will bear true faith and allegiance to the Constitution of India" in UNITS["sch1"]["text"]
    assert "6. Narcotics Control Bureau. 8. Special Frontier Force" in UNITS["sch2"]["text"]
    assert "Serial Number 7 omitted by notification No. G.S.R. 319(E), dated 4-5-2021." in UNITS["sch2"]["notes"]


def test_correction_that_no_longer_matches_fails_loudly():
    with pytest.raises(ValueError, match="found 0 times"):
        parse(RAW, "u", "2025-11-18", corrections=[{"unit_id": "s1(2)", "before": "nowhere", "after": "x"}])
