import { useState } from "react";
import {
  Button,
  Dialog,
  Field,
  SkipLink,
  startViewTransition,
  Toast,
  VisuallyHidden,
} from "@civic/ui";
import type { Route } from "./+types/ui-demo";

export function meta(): Route.MetaDescriptors {
  return [
    { title: "UI primitives · RTI Saathi" },
    { name: "robots", content: "noindex" },
  ];
}

export default function UiDemo() {
  const [subject, setSubject] = useState("");
  const [tried, setTried] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [stamped, setStamped] = useState(false);

  return (
    <>
      <SkipLink />
      <main id="main" className="mx-auto grid max-w-3xl gap-10 p-6">
        <header className="grid gap-2">
          <h1 className="text-4xl">RTI Saathi primitives</h1>
          <p lang="hi">सूचना का अधिकार</p>
          <p lang="te">సమాచార హక్కు</p>
          <p className="text-(--muted)">
            Not an official government site. <a href="/">Back to home</a>
          </p>
        </header>

        <section aria-labelledby="buttons" className="grid gap-3">
          <h2 id="buttons" className="text-2xl">
            Buttons
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">File application</Button>
            <Button>Save draft</Button>
            <Button disabled>Disabled</Button>
          </div>
        </section>

        <section aria-labelledby="field" className="grid gap-3">
          <h2 id="field" className="text-2xl">
            Field
          </h2>
          <form
            noValidate
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
            }}
          >
            <Field
              label="What information do you want?"
              hint="One subject per application, in plain words."
              error={
                tried && !subject.trim() ? "Write what you want to know." : ""
              }
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <div>
              <Button type="submit" variant="primary">
                Check
              </Button>
            </div>
          </form>
        </section>

        <section aria-labelledby="act" className="grid gap-3">
          <h2 id="act" className="text-2xl">
            Quoting the Act
          </h2>
          <blockquote className="border-l-4 border-(--surface) pl-4 font-serif">
            A person, who desires to obtain any information under this Act,
            shall make a request in writing or through electronic means in
            English or Hindi or in the official language of the area in which
            the application is being made…
          </blockquote>
          <p className="text-(--muted)">RTI Act 2005, section 6(1)</p>
        </section>

        <section
          aria-labelledby="case"
          className="grid gap-2 rounded bg-(--surface) p-4"
        >
          <h2 id="case" className="text-2xl">
            Case file
          </h2>
          <p>Filed on 1 December 2026.</p>
          <p className="font-semibold text-(--danger)">
            Reply overdue by 3 days
          </p>
          <a href="#case">See the first appeal</a>
        </section>

        <section aria-labelledby="dialog-toast" className="grid gap-3">
          <h2 id="dialog-toast" className="text-2xl">
            Dialog, toast and transitions
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
            <Button onClick={() => setToast("Draft saved on this phone.")}>
              Show toast
            </Button>
            <Button
              onClick={() => startViewTransition(() => setStamped((s) => !s))}
            >
              {stamped ? "Remove stamp" : "Stamp"}
              <VisuallyHidden> the draft</VisuallyHidden>
            </Button>
          </div>
          {stamped && (
            <p className="w-fit -rotate-6 rounded border-4 border-(--accent) px-3 py-1 font-display text-2xl text-(--accent) [view-transition-name:stamp]">
              Ready to file
            </p>
          )}
        </section>

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Before you file"
        >
          <p>Keep a copy of the application and the fee receipt.</p>
        </Dialog>
        <Toast>{toast}</Toast>
      </main>
    </>
  );
}
