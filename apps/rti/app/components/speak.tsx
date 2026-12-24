// "Speak": records up to a minute with MediaRecorder and sends it once to
// /api/transcribe (workers/transcribe.ts); the words come back into the field
// for the person to check. Rendered on the server, so nothing moves when the
// page hydrates (a click aimed at the button below must not land on it);
// hidden without JavaScript (root.tsx) and removed where the browser cannot
// record.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLang, useT } from "../i18n/lang";

export const MAX_SECONDS = 60;
/** Chrome and Android record webm, iOS Safari mp4, Firefox ogg. */
const TYPES = ["audio/webm", "audio/mp4", "audio/ogg"];

const canRecord = () =>
  typeof MediaRecorder !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia;
const never = () => () => {};

/** The field's words with what was said added after them. */
export const appendText = (field: string, said: string) =>
  field.trim() ? `${field.trimEnd()} ${said}` : said;

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Speak({
  field,
  onText,
}: {
  /** The field's label, so each Speak button has its own name. */
  field: string;
  onText: (text: string) => void;
}) {
  const t = useT();
  const lang = useLang();
  const supported = useSyncExternalStore(never, canRecord, () => true);
  // Disabled until hydrated: a click before then would do nothing.
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [secs, setSecs] = useState(0);
  const [message, setMessage] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const tick = useRef<ReturnType<typeof setInterval>>(undefined);

  // Leaving the page mid-recording releases the microphone.
  useEffect(
    () => () => {
      clearInterval(tick.current);
      const r = recorder.current;
      if (r && r.state !== "inactive") {
        r.onstop = null;
        r.stop();
        r.stream.getTracks().forEach((track) => track.stop());
      }
    },
    [],
  );

  if (!supported) return null;

  async function send(audio: Blob) {
    setState("working");
    setMessage(t("voice.working"));
    try {
      const res = await fetch(`/api/transcribe?lang=${lang}`, {
        method: "POST",
        headers: { "Content-Type": audio.type },
        body: audio,
      });
      const body = (await res.json().catch(() => ({}))) as { text?: string };
      if (res.ok && body.text) {
        onText(body.text);
        setMessage(t("voice.done"));
      } else if (res.ok) setMessage(t("voice.nothing"));
      else
        setMessage(
          t(
            res.status === 503
              ? "voice.resting"
              : res.status === 429
                ? "voice.busy"
                : "voice.failed",
          ),
        );
    } catch {
      setMessage(t("voice.failed"));
    } finally {
      setState("idle");
    }
  }

  async function start() {
    setMessage("");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMessage(t("voice.denied"));
      return;
    }
    const type = TYPES.find((x) => MediaRecorder.isTypeSupported(x));
    const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = () => {
      clearInterval(tick.current);
      stream.getTracks().forEach((track) => track.stop());
      send(new Blob(chunks, { type: r.mimeType || type || "audio/webm" }));
    };
    recorder.current = r;
    r.start();
    setSecs(0);
    setState("recording");
    const began = Date.now();
    tick.current = setInterval(() => {
      const s = Math.min(MAX_SECONDS, Math.floor((Date.now() - began) / 1000));
      setSecs(s);
      if (s >= MAX_SECONDS && r.state === "recording") r.stop();
    }, 250);
  }

  const recording = state === "recording";
  const label = t(recording ? "voice.stop" : "voice.speak");
  return (
    <div className="speak" data-recording={recording}>
      <button
        type="button"
        className="ui-button ui-button--secondary speak__button"
        disabled={!hydrated || state === "working"}
        onClick={() => (recording ? recorder.current?.stop() : start())}
      >
        {label}
        {/* Each Speak button names its field (not aria-label: that would
            make it a second match for the field's own label). */}
        <span className="ui-visually-hidden"> ({field})</span>
      </button>
      {recording && (
        <p className="speak__time">
          <span>{t("voice.listening", { time: clock(secs) })}</span>{" "}
          <span className="ui-field__hint">{t("voice.privacy")}</span>
        </p>
      )}
      <p className="speak__status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
