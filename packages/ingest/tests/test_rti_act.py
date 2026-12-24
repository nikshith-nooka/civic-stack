"""RTI Act parser on data/raw/rti-act-2005.txt.

fixtures/rti_act_golden.txt holds lines copied from that file (the page-number
line inside s. 20(1) left out)."""

import re
from pathlib import Path

import pytest

from civic_ingest.rti_act import parse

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
