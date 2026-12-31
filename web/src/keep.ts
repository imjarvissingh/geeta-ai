// Geeta AI — what a reader keeps on this phone: the verses they saved and the verse where they stopped (ADR-034).
// Only verse numbers. Nothing here is sent anywhere, counted or used to remind anyone.
const SAVED_KEY = "geeta_ai_saved_v1";
const PLACE_KEY = "geeta_ai_place_v1";
const MOST = 200;
/** A number the book can have. Anything else in the store is dropped. */
const isRef = (ref: unknown): ref is string => typeof ref === "string" && /^(1[0-8]|[1-9])\.([1-9]|[1-7]\d)$/.test(ref);

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** The newest first. */
export function savedRefs(): string[] {
  const kept = read(SAVED_KEY);
  return Array.isArray(kept) ? [...new Set(kept.filter(isRef))].slice(0, MOST) : [];
}

export const isSaved = (ref: string): boolean => savedRefs().includes(ref);

/** Saves a verse, or takes it out again. Gives how it stands now: a phone that keeps nothing says so by not changing. */
export function toggleSaved(ref: string): boolean {
  const kept = savedRefs();
  const had = kept.includes(ref);
  const done = write(SAVED_KEY, had ? kept.filter((r) => r !== ref) : [ref, ...kept].slice(0, MOST));
  return done ? !had : had;
}

export function keepPlace(ref: string): void {
  if (isRef(ref)) write(PLACE_KEY, ref);
}

export function keptPlace(): string | null {
  const place = read(PLACE_KEY);
  return isRef(place) ? place : null;
}

export function forgetKept(): void {
  try {
    localStorage.removeItem(SAVED_KEY);
    localStorage.removeItem(PLACE_KEY);
  } catch {
    // Storage is off, so nothing was kept.
  }
}
