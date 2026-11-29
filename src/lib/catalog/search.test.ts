import { describe, expect, it } from "vitest";
import { FOODS, type CatalogFood } from "./foods";
import { normalize, searchFoods } from "./search";

const food = (name: string): CatalogFood => ({ id: name, name, portion: "1", kcal: 1, protein: 0, carbs: 0, fat: 0 });
const names = (list: CatalogFood[]) => list.map((f) => f.name);

describe("searchFoods", () => {
  const list = ["Pineapple", "An apple", "Apple pie", "Applesauce, unsweetened", "Apple juice", "Crabapple jelly"].map(food);
  it("puts names that start with the query first, then a word that starts with it, then anything containing it", () => {
    expect(names(searchFoods(list, "apple"))).toEqual(["Apple pie", "Apple juice", "Applesauce, unsweetened", "An apple", "Pineapple", "Crabapple jelly"]);
  });
  it("ignores case, accents, punctuation and spaces around the query", () => {
    expect(names(searchFoods([food("Tourtière")], "  TOURTIERE "))).toEqual(["Tourtière"]);
    expect(normalize("Mac & Cheese!")).toBe("mac and cheese");
  });
  it("with several words, each must start a word of the name, in any order", () => {
    const meals = ["Chicken Caesar salad", "Caesar salad, side", "Chicken wrap"].map(food);
    expect(names(searchFoods(meals, "salad chick"))).toEqual(["Chicken Caesar salad"]);
  });
  it("finds nothing for an empty query, and keeps to the limit", () => {
    expect(searchFoods(list, "   ")).toEqual([]);
    expect(searchFoods(FOODS, "c", 5)).toHaveLength(5);
  });
  it("in the real list: 'pizza' finds the slices first", () => {
    const pizza = names(searchFoods(FOODS, "pizza"));
    expect(pizza.slice(0, 2)).toEqual(["Pizza slice, cheese", "Pizza slice, pepperoni"]);
    expect(pizza).toContain("A slice of thin-crust pizza");
  });
});
