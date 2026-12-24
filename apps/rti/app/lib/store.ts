// Drafts and filed cases, kept in IndexedDB on the device. Nothing here talks
// to the server; export/import moves the data between phones as a JSON file.
import type { AppealInput } from "./appeal";
import type { FiledVia } from "./deadlines";
import type { DraftInput } from "./draft";

export interface Case {
  id: string;
  createdAt: string; // ISO time
  updatedAt: string;
  input: DraftInput;
  /** India date ("YYYY-MM-DD") the application was sent; unset while a draft. */
  filedOn?: string;
  filedVia?: FiledVia;
  /** India date the reply came. */
  replyOn?: string;
  /** Ids of reminders set on the server, to cancel them later. */
  reminders?: string[];
  /** The first appeal being written for this case. */
  appeal?: AppealInput;
  authority: DraftInput["authority"];
}

const DB = "rti";
const STORE = "cases";

let opening: Promise<IDBDatabase> | undefined;
function db(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opening;
}

async function run<T>(
  mode: IDBTransactionMode,
  op: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const tx = (await db()).transaction(STORE, mode);
  const req = op(tx.objectStore(STORE));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error ?? req.error);
  });
}

/** Newest first. */
export const list = async () =>
  (await run<Case[]>("readonly", (s) => s.getAll())).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );

export const get = (id: string) =>
  run<Case | undefined>("readonly", (s) => s.get(id));

export const put = async (c: Case) => {
  await run("readwrite", (s) => s.put(c));
};

/** Only when the person asks for it in the UI. */
export const remove = async (id: string) => {
  await run("readwrite", (s) => s.delete(id));
};

/** A new draft record; not saved until `put`. */
export function newCase(input: DraftInput): Case {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    input,
    authority: input.authority,
  };
}

export interface Backup {
  app: "rti";
  version: 1;
  exportedAt: string;
  cases: Case[];
}

export const exportAll = async (): Promise<string> =>
  JSON.stringify(
    {
      app: "rti",
      version: 1,
      exportedAt: new Date().toISOString(),
      cases: await list(),
    } satisfies Backup,
    null,
    1,
  );

const isCase = (c: unknown): c is Case => {
  const x = c as Case;
  return (
    typeof x?.id === "string" &&
    typeof x.createdAt === "string" &&
    typeof x.updatedAt === "string" &&
    typeof x.input === "object" &&
    x.input !== null &&
    typeof x.authority === "object"
  );
};

/**
 * Adds the cases in a backup file. A case already on this device is kept
 * when it is newer than the one in the file. Returns how many were written.
 */
export async function importAll(json: string): Promise<number> {
  const data = JSON.parse(json) as Partial<Backup>;
  if (data.app !== "rti" || data.version !== 1 || !Array.isArray(data.cases))
    throw new Error("Not an RTI Saathi backup file.");
  if (!data.cases.every(isCase)) throw new Error("The backup file is damaged.");
  let n = 0;
  for (const c of data.cases) {
    const mine = await get(c.id);
    if (mine && mine.updatedAt >= c.updatedAt) continue;
    await put(c);
    n++;
  }
  return n;
}
