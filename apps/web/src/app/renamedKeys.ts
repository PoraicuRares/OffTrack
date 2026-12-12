/**
 * The app was called Busola: what it saved under the old names (friend account, name, Dev data) moves to the new
 * ones once, before anything reads them. Imported first in main.tsx.
 */
export function moveOldKeys(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): void {
  for (const key of ["dev", "name", "auth"]) {
    const old = storage.getItem(`busola.${key}`);
    if (old === null) continue;
    if (storage.getItem(`offtrack.${key}`) === null) storage.setItem(`offtrack.${key}`, old);
    storage.removeItem(`busola.${key}`);
  }
}

try {
  moveOldKeys(localStorage);
} catch {
  /* storage off: nothing to move */
}
