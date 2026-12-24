// Stand-in for `cloudflare:workers` in tests; see vitest.config.ts.
export class DurableObject<Env> {
  constructor(
    protected ctx: DurableObjectState,
    protected env: Env,
  ) {}
}
