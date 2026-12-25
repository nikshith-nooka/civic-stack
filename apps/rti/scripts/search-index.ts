// Builds what the civic-rti D1 database and Vectorize index hold (#53).
// Writes only to apps/rti/build/search/ (gitignored). Needs Node >= 22.18.
//
//   node apps/rti/scripts/search-index.ts          → civic-rti.sql, embed.jsonl
//   node apps/rti/scripts/search-index.ts --embed  → vectors.ndjson
//
// --embed calls Workers AI (@cf/baai/bge-m3) over the REST API with
// CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN; see apps/rti/README.md.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sqlDump } from "@civic/search";
// Plain Node cannot import the app's modules (extensionless imports), so the
// rows are built here from the data files; search.server.test.ts checks they
// match the app's table names and act.ts unitText().
import act from "../../../data/rti-act.json" with { type: "json" };
import pa from "../../../data/public-authorities.json" with { type: "json" };

const out = fileURLToPath(new URL("../build/search/", import.meta.url));

/**
 * Every row of the D1 tables and the Vectorize index. `text` goes into FTS5
 * (and is what the reranker reads); `embed` is what bge-m3 embeds: for an
 * office the ministry is added, which helps meaning-based matches.
 */
export function corpus() {
  return [
    ...act.units.map((u) => ({
      table: "act",
      id: u.id,
      text: `${u.heading}\n${u.text}`,
      embed: `${u.heading}\n${u.text}`,
    })),
    ...pa.authorities.map((a) => ({
      table: "authorities",
      id: String(a.id),
      text: a.name,
      embed:
        a.ministry && a.ministry !== a.name
          ? `${a.name} (${a.ministry})`
          : a.name,
    })),
  ];
}

export interface EmbedLine {
  id: string;
  namespace: string;
  text: string;
}

/** Embeds lines in batches; `run` posts one batch and returns its vectors. */
export async function embedAll(
  lines: EmbedLine[],
  run: (texts: string[]) => Promise<number[][]>,
  batch = 50,
): Promise<{ id: string; namespace: string; values: number[] }[]> {
  const vectors = [];
  for (let i = 0; i < lines.length; i += batch) {
    const part = lines.slice(i, i + batch);
    const values = await run(part.map((l) => l.text));
    if (values.length !== part.length)
      throw new Error(
        `batch ${i}: ${values.length} vectors for ${part.length}`,
      );
    vectors.push(
      ...part.map((l, j) => ({
        id: l.id,
        namespace: l.namespace,
        values: values[j]!,
      })),
    );
  }
  return vectors;
}

async function workersAi(texts: string[]): Promise<number[][]> {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } =
    process.env;
  if (!account || !token)
    throw new Error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN");
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/@cf/baai/bge-m3`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: texts }),
    },
  );
  const body = (await res.json()) as { result?: { data?: number[][] } };
  if (!res.ok || !body.result?.data)
    throw new Error(
      `Workers AI ${res.status}: ${JSON.stringify(body).slice(0, 300)}`,
    );
  return body.result.data;
}

async function main() {
  mkdirSync(out, { recursive: true });
  if (process.argv.includes("--embed")) {
    const lines = readFileSync(`${out}embed.jsonl`, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as EmbedLine);
    const vectors = await embedAll(lines, workersAi);
    writeFileSync(
      `${out}vectors.ndjson`,
      vectors.map((v) => JSON.stringify(v)).join("\n") + "\n",
    );
    console.log(`${vectors.length} vectors → ${out}vectors.ndjson`);
    return;
  }
  const rows = corpus();
  writeFileSync(
    `${out}civic-rti.sql`,
    [...new Set(rows.map((r) => r.table))]
      .map((t) =>
        sqlDump(
          t,
          rows.filter((r) => r.table === t),
        ),
      )
      .join(""),
  );
  writeFileSync(
    `${out}embed.jsonl`,
    rows
      .map((r) =>
        JSON.stringify({ id: r.id, namespace: r.table, text: r.embed }),
      )
      .join("\n") + "\n",
  );
  console.log(`${rows.length} rows → ${out}civic-rti.sql, ${out}embed.jsonl`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
