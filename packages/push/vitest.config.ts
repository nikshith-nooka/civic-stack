import { defineConfig } from "vitest/config";

// @cloudflare/vitest-pool-workers needs vitest 4; this repo is on vitest 5.
// So the Durable Object runs in Node against a stand-in for its storage
// (node:sqlite for ctx.storage.sql), with fetch mocked.
export default defineConfig({
  resolve: {
    alias: {
      "cloudflare:workers": `${import.meta.dirname}/test-durable-object.ts`,
    },
  },
});
