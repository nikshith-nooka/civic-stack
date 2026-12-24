import { DurableObject } from "cloudflare:workers";

const SENTENCES = [
  ["en", "You can ask a government office for information under the RTI Act."],
  ["hi", "आप आरटीआई अधिनियम के तहत किसी सरकारी कार्यालय से जानकारी मांग सकते हैं।"],
  ["te", "ఆర్టీఐ చట్టం కింద మీరు ప్రభుత్వ కార్యాలయం నుండి సమాచారం అడగవచ్చు."],
  ["unrelated", "The cricket match was stopped because of heavy rain."],
];

export class AlarmSpike extends DurableObject {
  async fetch(req) {
    const s = this.ctx.storage;
    if (new URL(req.url).pathname.endsWith("/set")) {
      const at = Date.now() + 10_000;
      await s.put({ setAt: Date.now(), alarmAt: at, firedAt: null });
      await s.setAlarm(at);
    }
    return Response.json({
      backend: s.sql ? "sqlite" : "kv",
      ...Object.fromEntries(await s.get(["setAt", "alarmAt", "firedAt"])),
      pendingAlarm: await s.getAlarm(),
    });
  }
  async alarm() {
    await this.ctx.storage.put("firedAt", Date.now());
  }
}

const embed = (env, text) => env.AI.run("@cf/baai/bge-m3", { text });

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    try {
      switch (pathname) {
        case "/d1": {
          await env.DB.exec(
            "CREATE VIRTUAL TABLE IF NOT EXISTS docs USING fts5(title, body);",
          );
          await env.DB.exec("DELETE FROM docs;");
          await env.DB.batch(
            [
              [
                "Section 6",
                "A person who wants information shall make a request in writing.",
              ],
              [
                "Section 7",
                "The information officer shall reply within thirty days of the request.",
              ],
              ["Section 19", "An appeal can be filed within thirty days."],
            ].map(([t, b]) =>
              env.DB.prepare(
                "INSERT INTO docs (title, body) VALUES (?, ?)",
              ).bind(t, b),
            ),
          );
          const { results, meta } = await env.DB.prepare(
            "SELECT title, bm25(docs) AS score FROM docs WHERE docs MATCH ? ORDER BY bm25(docs)",
          )
            .bind("thirty OR request")
            .all();
          return Response.json({ results, meta });
        }
        case "/vectorize/insert": {
          const out = await embed(
            env,
            SENTENCES.map(([, t]) => t),
          );
          const vectors = out.data.map((values, i) => ({
            id: SENTENCES[i][0],
            values,
          }));
          const res = await env.VEC.upsert(vectors);
          return Response.json({
            dims: out.data[0].length,
            shape: out.shape,
            meta: out.meta,
            res,
          });
        }
        case "/vectorize/query": {
          const q =
            "How do I request information from a government office under RTI?";
          const out = await embed(env, [q]);
          const res = await env.VEC.query(out.data[0], { topK: 4 });
          return Response.json({
            query: q,
            embedMeta: out.meta,
            matches: res.matches.map(({ id, score }) => ({ id, score })),
          });
        }
        case "/vectorize/info":
          return Response.json(await env.VEC.describe());
        case "/rerank": {
          const query = "How many days does the officer have to reply?";
          const contexts = [
            {
              text: "The information officer shall reply within thirty days of the request.",
            },
            {
              text: "A person who wants information shall make a request in writing.",
            },
            { text: "The cricket match was stopped because of heavy rain." },
          ];
          const res = await env.AI.run("@cf/baai/bge-reranker-base", {
            query,
            contexts,
          });
          return Response.json({ query, contexts, res });
        }
        case "/whisper": {
          const buf = new Uint8Array(await req.arrayBuffer());
          let bin = "";
          for (let i = 0; i < buf.length; i += 0x8000)
            bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
          const res = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
            audio: btoa(bin),
          });
          return Response.json({
            bytes: buf.length,
            text: res.text,
            info: res.transcription_info,
            meta: res.meta,
          });
        }
        case "/do/set":
        case "/do/status":
          return env.ALARM.get(env.ALARM.idFromName("spike")).fetch(req);
      }
      return new Response("not found", { status: 404 });
    } catch (e) {
      return Response.json({ error: String(e?.stack ?? e) }, { status: 500 });
    }
  },
};
