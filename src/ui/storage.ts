// The best score for each course, kept in the browser. Storage may be missing or blocked.

export type Store = Pick<Storage, "getItem" | "setItem">;

export type Best = Readonly<Record<string, number>>;

const PREFIX = "buggy-racer-2027:best";
/** The single-course game kept one score under the bare prefix. */
const LEGACY_COURSE = "saltpan";

const read = (store: Store | undefined, key: string): number => {
  try {
    const n = Number(store?.getItem(key) ?? 0);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
};

export const loadBest = (store: Store | undefined, ids: readonly string[]): Best =>
  Object.fromEntries(
    ids.map((id) => [
      id,
      Math.max(read(store, `${PREFIX}:${id}`), id === LEGACY_COURSE ? read(store, PREFIX) : 0),
    ])
  );

export const saveBest = (store: Store | undefined, id: string, score: number): void => {
  try {
    store?.setItem(`${PREFIX}:${id}`, String(score));
  } catch {
    // Full or blocked storage only loses the record.
  }
};
