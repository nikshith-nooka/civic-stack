"""Reviewed fixes for errors pypdf put into the RTI Act text (issue #35).

Each entry was checked against the page image of the DoPT PDF (docs/sources.md,
row 1a; `pdf_page` is the page number printed on that page). Only extraction
errors are fixed, never the Act's wording. "there under" in s. 16(5) is printed
with a space on page 16, so it is left as it is.
"""

CORRECTIONS = [
    {"unit_id": "s4(3)", "before": "For the pur poses of", "after": "For the purposes of", "pdf_page": 8,
     "reason": "word split by extraction"},
    {"unit_id": "s10(1)", "before": "any part th at contains", "after": "any part that contains", "pdf_page": 11,
     "reason": "word split by extraction"},
    {"unit_id": "s10(2)", "before": "give a not ice to", "after": "give a notice to", "pdf_page": 11,
     "reason": "word split by extraction"},
    {"unit_id": "s10(2)", "before": "which the applic ant is", "after": "which the applicant is", "pdf_page": 11,
     "reason": "word split by extraction (clause (d) inside the sub-section's text)"},
    {"unit_id": "s10(2)(d)", "before": "which the applic ant is", "after": "which the applicant is", "pdf_page": 11,
     "reason": "word split by extraction"},
    {"unit_id": "s26(3)", "before": "the general ity of", "after": "the generality of", "pdf_page": 21,
     "reason": "word split by extraction"},
    {"unit_id": "sch1", "before": "Commissioner /State Information", "after": "Commissioner/State Information",
     "pdf_page": 23, "reason": "space before the slash added by extraction"},
    {"unit_id": "sch1",
     "before": "swear in the name of God that I will bear true faith and allegiance to the solemnly affirm Constitution",
     "after": "swear in the name of God/solemnly affirm that I will bear true faith and allegiance to the Constitution",
     "pdf_page": 23,
     "reason": "the page prints the alternatives 'swear in the name of God' and 'solemnly affirm' one above the "
               "other; extraction put 'solemnly affirm' into the next line. Written as 'God/solemnly affirm'"},
    {"unit_id": "sch2", "before": "6. Narcotics Control Bureau. 7. . 8.", "after": "6. Narcotics Control Bureau. 8.",
     "pdf_page": 24,
     "reason": "the page shows '7. ***.' (item omitted, footnote 2); the omission mark was removed with the "
               "markers, leaving '7. .'. Item 7 is left out; the unit's notes keep 'Serial Number 7 omitted by "
               "notification No. G.S.R. 319(E), dated 4-5-2021.'"},
]
