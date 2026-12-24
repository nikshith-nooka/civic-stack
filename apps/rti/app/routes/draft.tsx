// A plain draft form (the final design comes with #14). Everything stays on
// the device: inputs have no `name`, so even a form submit sends nothing; the
// draft is saved to IndexedDB and the PDF is made in the browser.
import { Button, Field, SkipLink, Toast } from "@civic/ui";
import { useEffect, useMemo, useState } from "react";
import { buildDraft, type DraftInput, toPlainText } from "../lib/draft";
import * as store from "../lib/store";
import type { Route } from "./+types/draft";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Draft an RTI application · RTI Saathi" }];
}

const today = () =>
  new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const empty = (): DraftInput => ({
  applicant: { name: "", address: "", phone: "", email: "", bpl: false },
  authority: { name: "", ministry: "" },
  subject: "",
  questions: [""],
  format: "copy",
  feeMode: "ipo",
  date: today(),
});

/** The form keeps blanks while typing; the draft leaves them out. */
function forDraft(i: DraftInput): DraftInput {
  const p = i.period;
  return {
    ...i,
    questions: i.questions.filter((q) => q.trim()),
    period: p?.from && p.to ? p : undefined,
  };
}

function save(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}) {
  return (
    <label className="ui-field">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

/** The latest unfiled draft on this device, or a new one. */
const latestDraft = async () =>
  (await store.list()).find((c) => !c.filedOn) ?? store.newCase(empty());

export default function DraftPage() {
  const [record, setRecord] = useState<store.Case | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    latestDraft().then(setRecord, () =>
      setStatus("This browser cannot save drafts."),
    );
  }, []);

  // Save as you type.
  useEffect(() => {
    if (record) store.put(record).catch(() => setStatus("Could not save."));
  }, [record]);

  const input = record?.input ?? empty();
  const set = (f: (i: DraftInput) => DraftInput) =>
    setRecord((r) => {
      if (!r) return r;
      const next = f(r.input);
      return {
        ...r,
        input: next,
        authority: next.authority,
        updatedAt: new Date().toISOString(),
      };
    });
  const applicant = (p: Partial<DraftInput["applicant"]>) =>
    set((i) => ({ ...i, applicant: { ...i.applicant, ...p } }));

  const draft = useMemo(() => buildDraft(forDraft(input)), [input]);
  const state = "state" in input.authority;
  const a = input.applicant;

  async function downloadPdf() {
    setStatus("Making the PDF…");
    try {
      const { draftToPdf } = await import("../lib/pdf");
      const bytes = await draftToPdf(draft);
      save(
        "rti-application.pdf",
        new Blob([bytes as BlobPart], { type: "application/pdf" }),
      );
      setStatus("PDF downloaded.");
    } catch {
      setStatus("Could not make the PDF. Check your connection and try again.");
    }
  }

  async function exportData() {
    save(
      "rti-saathi-backup.json",
      new Blob([await store.exportAll()], { type: "application/json" }),
    );
    setStatus("Backup file downloaded.");
  }

  async function importData(file: File) {
    try {
      const n = await store.importAll(await file.text());
      setRecord(await latestDraft());
      setStatus(`Restored ${n} saved ${n === 1 ? "draft" : "drafts"}.`);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Could not read that file.");
    }
  }

  return (
    <>
      <SkipLink />
      <main id="main" className="mx-auto grid max-w-3xl gap-8 p-6">
        <header>
          <h1 className="text-3xl font-bold">Draft an RTI application</h1>
          <p className="mt-2">
            Your draft is saved on this device only. Nothing you type is sent to
            our server.
          </p>
        </header>

        <form
          className="grid gap-6"
          aria-label="RTI application"
          onSubmit={(e) => e.preventDefault()}
        >
          <fieldset className="grid gap-4">
            <legend className="text-xl font-semibold">Your details</legend>
            <Field
              label="Full name"
              autoComplete="name"
              value={a.name}
              onChange={(e) => applicant({ name: e.target.value })}
            />
            <TextArea
              label="Postal address"
              value={a.address}
              onChange={(address) => applicant({ address })}
            />
            <Field
              label="Phone (optional)"
              type="tel"
              autoComplete="tel"
              value={a.phone ?? ""}
              onChange={(e) => applicant({ phone: e.target.value })}
            />
            <Field
              label="Email (optional)"
              type="email"
              autoComplete="email"
              value={a.email ?? ""}
              onChange={(e) => applicant({ email: e.target.value })}
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={a.bpl}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    applicant: { ...i.applicant, bpl: e.target.checked },
                    feeMode: e.target.checked
                      ? "bpl"
                      : i.feeMode === "bpl"
                        ? "ipo"
                        : i.feeMode,
                  }))
                }
              />
              I am below the poverty line
            </label>
            {a.bpl && (
              <Field
                label="Certificate reference"
                value={a.bplCertificateRef ?? ""}
                onChange={(e) =>
                  applicant({ bplCertificateRef: e.target.value })
                }
              />
            )}
          </fieldset>

          <fieldset className="grid gap-4">
            <legend className="text-xl font-semibold">Public authority</legend>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={state}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    authority: e.target.checked
                      ? { state: true }
                      : { name: "", ministry: "" },
                  }))
                }
              />
              It is a State Government office
            </label>
            {!("state" in input.authority) && (
              <>
                <Field
                  label="Office"
                  value={input.authority.name}
                  onChange={(e) =>
                    set((i) => ({
                      ...i,
                      authority: {
                        ...(i.authority as { name: string; ministry: string }),
                        name: e.target.value,
                      },
                    }))
                  }
                />
                <Field
                  label="Ministry or department"
                  value={input.authority.ministry}
                  onChange={(e) =>
                    set((i) => ({
                      ...i,
                      authority: {
                        ...(i.authority as { name: string; ministry: string }),
                        ministry: e.target.value,
                      },
                    }))
                  }
                />
              </>
            )}
          </fieldset>

          <fieldset className="grid gap-4">
            <legend className="text-xl font-semibold">Your request</legend>
            <Field
              label="Subject"
              value={input.subject}
              onChange={(e) => set((i) => ({ ...i, subject: e.target.value }))}
            />
            {input.questions.map((q, n) => (
              <div key={n} className="grid gap-2">
                <TextArea
                  label={`Question ${n + 1}`}
                  value={q}
                  onChange={(v) =>
                    set((i) => ({
                      ...i,
                      questions: i.questions.map((x, k) => (k === n ? v : x)),
                    }))
                  }
                />
                {input.questions.length > 1 && (
                  <Button
                    onClick={() =>
                      set((i) => ({
                        ...i,
                        questions: i.questions.filter((_, k) => k !== n),
                      }))
                    }
                  >
                    Remove question {n + 1}
                  </Button>
                )}
              </div>
            ))}
            <Button
              onClick={() =>
                set((i) => ({ ...i, questions: [...i.questions, ""] }))
              }
            >
              Add a question
            </Button>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Period from (optional)"
                hint="For example, 1 April 2025"
                value={input.period?.from ?? ""}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    period: { from: e.target.value, to: i.period?.to ?? "" },
                  }))
                }
              />
              <Field
                label="Period to (optional)"
                hint="For example, 31 March 2026"
                value={input.period?.to ?? ""}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    period: { from: i.period?.from ?? "", to: e.target.value },
                  }))
                }
              />
            </div>
            <label className="ui-field">
              <span>How you want the information</span>
              <select
                value={input.format}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    format: e.target.value as DraftInput["format"],
                  }))
                }
              >
                <option value="copy">Copies</option>
                <option value="inspection">Inspection</option>
                <option value="electronic">Electronic form</option>
              </select>
            </label>
            {!a.bpl && !state && (
              <label className="ui-field">
                <span>How you pay the fee</span>
                <select
                  value={input.feeMode}
                  onChange={(e) =>
                    set((i) => ({
                      ...i,
                      feeMode: e.target.value as DraftInput["feeMode"],
                    }))
                  }
                >
                  <option value="ipo">Indian Postal Order</option>
                  <option value="dd">Demand draft</option>
                  <option value="online">Paid online</option>
                </select>
              </label>
            )}
            <Field
              label="Date"
              value={input.date}
              onChange={(e) => set((i) => ({ ...i, date: e.target.value }))}
            />
          </fieldset>
        </form>

        <section aria-labelledby="preview" className="grid gap-4">
          <h2 id="preview" className="text-2xl font-semibold">
            Preview
          </h2>
          {draft.warnings.length > 0 && (
            <ul className="list-disc pl-6">
              {draft.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <pre className="whitespace-pre-wrap rounded border p-4 font-[inherit]">
            {toPlainText(draft)}
          </pre>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={downloadPdf} disabled={!record}>
              Download PDF
            </Button>
          </div>
        </section>

        <section aria-labelledby="move" className="grid gap-3">
          <h2 id="move" className="text-xl font-semibold">
            Move to another phone
          </h2>
          <p>
            Save a backup file of all your drafts, then open it on the other
            phone.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={exportData} disabled={!record}>
              Save backup file
            </Button>
            <label className="ui-field">
              <span>Restore from a backup file</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importData(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </section>
        <Toast>{status}</Toast>
      </main>
    </>
  );
}
