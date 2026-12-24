// The application as a sheet of paper on the file board. Used by the draft
// and the first appeal. On a phone it sits at the bottom and slides up.
import { Button, prefersReducedMotion } from "@civic/ui";
import {
  Fragment,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Block, Draft } from "../lib/draft";
import { type T, useT } from "../i18n/lang";

const NARROW = "(max-width: 63.99rem)";
const narrowNow = () => matchMedia(NARROW).matches;
const onNarrow = (cb: () => void) => {
  const mq = matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export function saveFile(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Makes the PDF on the device; pdf.ts is large, so it loads only now. */
export async function downloadPdf(
  draft: Draft,
  name: string,
  say: (s: string) => void,
  t: T,
) {
  say(t("draft.pdfMaking"));
  try {
    const { draftToPdf } = await import("../lib/pdf");
    const bytes = await draftToPdf(draft);
    saveFile(name, new Blob([bytes as BlobPart], { type: "application/pdf" }));
    say(t("draft.pdfDone"));
  } catch {
    say(t("draft.pdfFailed"));
  }
}

/** The person's own words in a line, set in royal ink. */
function inked(line: string, own: string[]): ReactNode {
  const v = own.find((x) => line.includes(x));
  if (!v) return line;
  const at = line.indexOf(v);
  return (
    <>
      {line.slice(0, at)}
      <span className="sheet__own">{v}</span>
      {inked(line.slice(at + v.length), own)}
    </>
  );
}

function Lines({ text, own }: { text: string; own: string[] }) {
  return text.split("\n").map((l, i) => (
    <span key={i} className="sheet__line">
      {inked(l, own)}
    </span>
  ));
}

function BlockView({ b, own }: { b: Block; own: string[] }) {
  switch (b.kind) {
    case "heading":
      return <h2 className="sheet__title">{b.text}</h2>;
    case "list":
      return (
        <ol className="sheet__list">
          {b.items!.map((q, i) => (
            <li key={i}>
              <Lines text={q} own={own} />
            </li>
          ))}
        </ol>
      );
    default:
      return (
        <p className={`sheet__${b.kind}`}>
          <Lines text={b.text} own={own} />
        </p>
      );
  }
}

export function Sheet({
  draft,
  partOf,
  active,
  own,
  ready,
  complete,
  pdfName,
  onStatus,
  children,
}: {
  draft: Draft;
  /** Which question group built block i, if any. */
  partOf: (b: Block, i: number) => string | undefined;
  active?: string;
  /** The person's own words, to set in ink. */
  own: string[];
  /** The saved record has loaded: from now on completion can be stamped. */
  ready: boolean;
  complete: boolean;
  pdfName: string;
  onStatus: (s: string) => void;
  children?: ReactNode;
}) {
  const t = useT();
  const id = useId();
  const narrow = useSyncExternalStore(onNarrow, narrowNow, () => false);
  const [open, setOpen] = useState(false);
  // Stamp with a press only when the draft becomes complete here, never on
  // load (nothing else animates on load). On a phone the press waits until
  // the sheet is open, so it is seen.
  const stampRef = useRef<HTMLParagraphElement>(null);
  const [sawIncomplete, setSawIncomplete] = useState(false);
  const [pressed, setPressed] = useState(false);
  const visible = !narrow || open;
  // Adjusting state while rendering (react.dev "you might not need an effect").
  if (ready && !complete) {
    if (!sawIncomplete) setSawIncomplete(true);
    if (pressed) setPressed(false);
  }
  if (ready && complete && sawIncomplete && visible && !pressed)
    setPressed(true);
  useEffect(() => {
    if (pressed)
      stampRef.current?.scrollIntoView({
        block: "nearest",
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
  }, [pressed]);

  const words = [...new Set(own.flatMap((v) => v.split("\n")))]
    .map((v) => v.trim())
    .filter((v) => v.length > 1)
    .sort((a, b) => b.length - a.length);

  return (
    <section
      className="desk"
      data-open={open}
      aria-label={t("draft.sheetLabel")}
    >
      <button
        type="button"
        className="desk__handle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? t("draft.hideSheet") : t("draft.showSheet")}
        {complete && <span className="desk__ready">{t("draft.stamp")}</span>}
      </button>
      <div id={id} className="desk__body" inert={narrow && !open}>
        <div className="desk__scroll" tabIndex={0}>
          <article className="sheet" lang="en">
            {draft.blocks.map((b, i) => {
              const part = partOf(b, i);
              return (
                <Fragment key={i}>
                  <div
                    className="sheet__part"
                    data-active={part !== undefined && part === active}
                  >
                    <BlockView b={b} own={words} />
                  </div>
                  {complete && b.kind === "signature" && (
                    <p ref={stampRef} className="stamp" data-press={pressed}>
                      {t("draft.stamp")}
                    </p>
                  )}
                </Fragment>
              );
            })}
          </article>
        </div>
        <div className="desk__actions">
          <Button
            variant="primary"
            disabled={!ready}
            onClick={() => downloadPdf(draft, pdfName, onStatus, t)}
          >
            {t("draft.pdf")}
          </Button>
          {children}
        </div>
      </div>
    </section>
  );
}

/** A plain note next to the question it is about. */
export function Note({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="note">
      {children}
    </p>
  );
}

export function TextArea({
  label,
  hint,
  value,
  onChange,
  note,
  rows = 3,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  note?: string;
  rows?: number;
}) {
  const id = useId();
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <p id={`${id}-h`} className="ui-field__hint">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        rows={rows}
        value={value}
        aria-describedby={
          [hint && `${id}-h`, note && `${id}-n`].filter(Boolean).join(" ") ||
          undefined
        }
        onChange={(e) => onChange(e.target.value)}
      />
      {note && <Note id={`${id}-n`}>{note}</Note>}
    </div>
  );
}
