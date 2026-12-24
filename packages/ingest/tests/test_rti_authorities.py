"""Parser test on a trimmed copy of rtionline.gov.in's public authority list."""

from pathlib import Path

import pytest

from civic_ingest.rti_authorities import build

HTML = (Path(__file__).parent / "fixtures/rti_allpa.html").read_bytes()


def test_distinct_authorities_with_top_ancestor_as_ministry():
    data = build(HTML, "https://example.test/allpa.php", "2026-12-24", expected=5)
    assert data["meta"]["stated_total"] == 5
    assert data["meta"]["table_rows"] == 6  # Department of Higher Education is listed twice
    assert {(a["name"], a["ministry"]) for a in data["authorities"]} == {
        ("Cabinet Secretariat", "Cabinet Secretariat"),
        ("Office of the Principal Scientific Adviser", "Cabinet Secretariat"),
        ("Ministry of Education", "Ministry of Education"),
        ("Department of Higher Education", "Ministry of Education"),
        ("Aligarh Muslim University", "Ministry of Education"),
    }


def test_count_must_match_stated_total():
    with pytest.raises(ValueError, match="expected 4 authorities, parsed 5"):
        build(HTML, "u", "2026-12-24", expected=4)
    build(HTML, "u", "2026-12-24", expected=None)  # default: the stated total (5)
