import { schema } from "@civic/search";
import data from "../../../../data/rti-act.json";

/** One sub-section, clause or schedule of the RTI Act, in the Act's own words. */
export interface Unit {
  id: string; // "s7(1)", "s8(1)(j)", "s3", "sch1"
  section: string | null; // null for a schedule
  sub: string | null;
  clause: string | null;
  heading: string;
  text: string;
  citation: string; // "Right to Information Act, 2005, s. 7(1)"
  notes?: string[]; // amendment footnotes from the official text
}

export interface Act {
  meta: {
    source_url: string;
    as_on: string;
    sha256: string;
    sections: number;
    schedules: number;
  };
  units: Unit[];
}

export const act: Act = data;
const byId = new Map(act.units.map((u) => [u.id, u]));

export function getUnit(id: string): Unit | undefined {
  return byId.get(id);
}

/**
 * Statements that create the FTS5 table and add every unit (heading + text),
 * each insert with bound parameters. On D1:
 * `db.batch(actStatements(t).map((s) => db.prepare(s.sql).bind(...s.params)))`.
 */
export function actStatements(
  table: string,
): { sql: string; params: string[] }[] {
  const create = schema(table); // throws on an unsafe table name
  const insert = `INSERT INTO ${table} (id, text) VALUES (?1, ?2)`;
  return [
    { sql: create, params: [] },
    ...act.units.map((u) => ({
      sql: insert,
      params: [u.id, `${u.heading}\n${u.text}`],
    })),
  ];
}
