import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // No remote bindings in dev: the AI binding (voice input) would otherwise
    // open a session on the Cloudflare account, which CI does not have. In
    // dev /api/transcribe answers 502; e2e mocks it.
    cloudflare({ viteEnvironment: { name: "ssr" }, remoteBindings: false }),
    tailwindcss(),
    reactRouter(),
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
