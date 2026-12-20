import type { Category } from "./types";

/** Keeps the catch-all category available, but never ahead of named categories. */
export function sortCategories<T extends Pick<Category, "name">>(categories: readonly T[]) {
  return [...categories].sort((a, b) => {
    const aOther = a.name.trim().toLocaleLowerCase("id-ID") === "lainnya";
    const bOther = b.name.trim().toLocaleLowerCase("id-ID") === "lainnya";

    if (aOther !== bOther) return aOther ? 1 : -1;
    return a.name.localeCompare(b.name, "id-ID");
  });
}
