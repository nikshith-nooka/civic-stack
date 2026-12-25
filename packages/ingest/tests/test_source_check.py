"""The weekly source check's comparisons, on fixtures (no network)."""

import hashlib
import json
import urllib.error
from pathlib import Path

import pytest

from civic_ingest.rti_authorities import build
from civic_ingest.source_check import (
    RTI_ACT_PDF_SHA256,
    Unreadable,
    check,
    compare_authorities,
    compare_rti_act,
)

HTML = (Path(__file__).parent / "fixtures/rti_allpa.html").read_bytes()
META = build(HTML, "https://example.test/allpa.php", "2026-12-24", expected=5)["meta"]
FEWER = HTML.replace(b"Total - 5", b"Total - 4")


def test_authorities_same_page_is_unchanged():
    assert compare_authorities(HTML, META) == []


def test_authorities_reports_each_changed_field():
    assert compare_authorities(FEWER, META) == [
        f"public authorities sha256: {META['sha256']} → {hashlib.sha256(FEWER).hexdigest()}",
        "public authorities stated_total: 5 → 4",
    ]


def test_authorities_block_page_is_unreadable():
    with pytest.raises(Unreadable, match="not the list page"):
        compare_authorities(b"<html><h1>Access Denied</h1></html>", META)


def test_rti_act_pdf():
    with pytest.raises(Unreadable, match="not a PDF"):
        compare_rti_act(b"<html>Request blocked</html>")
    [diff] = compare_rti_act(b"%PDF-1.7 something else")
    assert diff.startswith(f"RTI Act PDF SHA-256: {RTI_ACT_PDF_SHA256} → ")


def _data(tmp_path: Path) -> Path:
    (tmp_path / "rti-act.json").write_text(json.dumps({"meta": {"source_url": "act"}}))
    (tmp_path / "public-authorities.json").write_text(
        json.dumps({"meta": META | {"source_url": "pa"}})
    )
    return tmp_path


def test_check_exit_codes_and_report(tmp_path, monkeypatch):
    import civic_ingest.source_check as sc

    data = _data(tmp_path)
    monkeypatch.setattr(sc, "RTI_ACT_PDF_SHA256", sc.sha256(b"%PDF-same"))
    pages = {"act": b"%PDF-same", "pa": HTML}
    code, report = check(data, pages.__getitem__)
    assert code == sc.UNCHANGED and "Nothing changed." in report

    pages["pa"] = FEWER
    code, report = check(data, pages.__getitem__)
    assert code == sc.CHANGED and "stated_total: 5 → 4" in report

    def blocked(url):
        if url == "act":
            raise urllib.error.HTTPError(url, 403, "Forbidden", {}, None)
        return pages[url]

    code, report = check(data, blocked)
    assert code == sc.UNREADABLE
    assert "RTI Act 2005 PDF (DoPT): could not be read.** HTTPError: HTTP Error 403" in report
    assert "Another source changed." in report  # the list still changed
