import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

const PAGES = ["/", "/draft", "/cases", "/act", "/about"];
// React Router's route data for a page: "/" → "/_root.data", "/act" → "/act.data".
const data = (page: string) => (page === "/" ? "/_root.data" : `${page}.data`);

/**
 * Fills in public/sw.js's VERSION, SHELL and ACT in the client build: the
 * pages, every built file the browser may ask for, and every page of the Act,
 * so drafting and reading the Act work offline. VERSION is a hash of all of
 * it, so a new build gets a new cache and the old one is deleted.
 */
function precacheSw(): Plugin {
  return {
    name: "precache-sw",
    apply: "build",
    applyToEnvironment: (env) => env.name === "client",
    writeBundle({ dir }) {
      const out = dir!;
      const skip = /^(sw\.js|_headers|\.assetsignore|\.vite\/.*|.*\.txt)$/;
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name).slice(out.length + 1))
        .filter((f) => !skip.test(f))
        .sort();
      const act = readFileSync(
        join(import.meta.dirname, "../../data/rti-act.json"),
      );
      const units: { id: string }[] = JSON.parse(String(act)).units;
      const pages = units.map((u) => `/act/${encodeURIComponent(u.id)}`);
      const hash = createHash("sha256").update(act);
      for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
      const fill: [string, unknown][] = [
        ["VERSION", hash.digest("hex").slice(0, 12)],
        ["SHELL", [...PAGES, ...PAGES.map(data), ...files.map((f) => `/${f}`)]],
        ["ACT", [...pages, ...pages.map(data)]],
      ];
      const sw = join(out, "sw.js");
      let src = readFileSync(sw, "utf8");
      for (const [name, value] of fill) {
        const re = new RegExp(`^const ${name} = .*;$`, "m");
        if (!re.test(src)) throw new Error(`sw.js: no "const ${name} = …;"`);
        src = src.replace(
          re,
          () => `const ${name} = ${JSON.stringify(value)};`,
        );
      }
      writeFileSync(sw, src);
    },
  };
}

export default defineConfig({
  plugins: [
    // No remote bindings in dev: the AI binding (voice input) would otherwise
    // open a session on the Cloudflare account, which CI does not have. In
    // dev /api/transcribe answers 502; e2e mocks it.
    cloudflare({ viteEnvironment: { name: "ssr" }, remoteBindings: false }),
    tailwindcss(),
    reactRouter(),
    precacheSw(),
  ],
  // pdf.ts is imported lazily, so the dev server would only find these on the
  // first "Download PDF", re-bundle them and reload the page mid-click (#44).
  optimizeDeps: {
    include: [
      "pdf-lib",
      "fontkit/core",
      "fontkit/formats/WOFFFont",
      "fontkit/shapers/IndicShaper",
    ],
  },
});
