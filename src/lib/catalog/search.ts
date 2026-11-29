// Search over the built-in food list (T10). Pure: the page runs it as the person types.
import type { CatalogFood } from "./foods";

/** Lower case, no accents, "&" as "and", only letters and digits between single spaces. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * The foods matching a query, best first: the name starts with it, then a word in the name starts with it, then the name
 * contains it anywhere. With several words, each must start a word of the name. Ties: shorter names first, then A to Z.
 */
export function searchFoods(foods: readonly CatalogFood[], query: string, limit = 20): CatalogFood[] {
  const q = normalize(query);
  if (!q) return [];
  const terms = q.split(" ");
  const scored: { food: CatalogFood; rank: number; name: string }[] = [];
  for (const food of foods) {
    const name = normalize(food.name);
    const words = name.split(" ");
    let rank: number;
    if (name.startsWith(q)) rank = 0;
    else if (terms.every((t) => words.some((w) => w.startsWith(t)))) rank = 1;
    else if (name.includes(q)) rank = 2;
    else continue;
    scored.push({ food, rank, name });
  }
  scored.sort((a, b) => a.rank - b.rank || a.name.length - b.name.length || a.name.localeCompare(b.name));
  return scored.slice(0, limit).map((s) => s.food);
}
