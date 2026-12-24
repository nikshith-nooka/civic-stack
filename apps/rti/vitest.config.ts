// Unit tests run in plain Node, without the Cloudflare and React Router plugins of vite.config.ts.
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // @civic/push's Durable Object base class; see packages/push/vitest.config.ts.
      "cloudflare:workers": `${import.meta.dirname}/../../packages/push/test-durable-object.ts`,
    },
  },
});
