import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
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
