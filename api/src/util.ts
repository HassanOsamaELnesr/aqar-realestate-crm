import { randomBytes } from 'node:crypto';

/** Short random public id, e.g. `ld_3f9a1c0b7e2d`. */
export const newId = (prefix: string) => `${prefix}_${randomBytes(6).toString('hex')}`;

export const nowIso = () => new Date().toISOString();

/** Case-insensitive substring match over several fields. */
export function matchesQuery(q: string | undefined, ...fields: (string | null | undefined)[]): boolean {
  const needle = q?.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((f) => f?.toLowerCase().includes(needle));
}

/** Reads a single string query parameter (ignores arrays / objects). */
export function qs(query: Record<string, unknown>, key: string): string | undefined {
  const v = query[key];
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
}
