import { defineConfig } from "@playwright/test";

// The production builds, served by `vite preview`, which runs the built Worker
// in workerd, so these are the real response headers (#54). The RTI vite
// config sets remoteBindings: false, so the AI binding needs no Cloudflare
// account and is never called.
const apps = [
  { name: "rti", port: 4174 },
  { name: "home", port: 4176 },
];

export default defineConfig({
  testDir: "e2e",
  projects: apps.map(({ name, port }) => ({
    name,
    use: { baseURL: `http://localhost:${port}` },
    // The service worker caches only in a build, so the offline check is here.
    testMatch: [
      "prod-headers.spec.ts",
      ...(name === "rti" ? ["rti-offline.spec.ts"] : []),
    ],
  })),
  webServer: apps.map(({ name, port }) => ({
    command: `npm run build -w @civic/${name} && npm exec -w @civic/${name} -- vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}${name === "home" ? "/" : "/_ui"}`,
    timeout: 180_000,
    reuseExistingServer: false,
  })),
});
