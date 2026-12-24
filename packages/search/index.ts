/** Trims, lowercases and collapses whitespace in a search query. */
export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}
