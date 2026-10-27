/** Master-name normalization: the grain both the unique indexes (lower(btrim))
 * and the matcher agree on. */
export function normalizeText(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}
