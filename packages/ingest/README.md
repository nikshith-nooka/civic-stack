# civic-ingest

Government PDFs and pages to versioned JSON in `data/`, with row-count checks.

## Weekly source check

GitHub's runners cannot reach rti.dopt.gov.in or rtionline.gov.in, so run this once a week from a machine in India, at the repository root:

```sh
pip install -e packages/ingest && python -m civic_ingest.source_check
```

It downloads the RTI Act PDF and the public authority list again and compares them with `data/rti-act.json` and `data/public-authorities.json`. Exit 0: nothing changed. 3: a source changed, so re-run the ingest and review the data. 4: a source could not be read. The report is printed; `--report FILE` also writes it to a file.
