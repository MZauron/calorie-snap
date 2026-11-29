import { describe, expect, it } from "vitest";
import { MEAL_TEMPLATES } from "@/lib/catalog/meals";
import { ideaTag, mealIdeas, nextIdea, type Idea } from "./ideas";

const ideas = (liked: string[], kcalLeft: number, proteinLeft = 0) => mealIdeas({ templates: MEAL_TEMPLATES, liked, kcalLeft, proteinLeft });

describe("CS-17 meal ideas", () => {
  it("CS-17a only ideas from liked foods that fit what's left", () => {
    const r = ideas(["Chicken", "Rice"], 1030);
    if (r.kind !== "ideas") throw new Error(r.kind);
    expect(r.ideas.length).toBeGreaterThan(3);
    for (const i of r.ideas) {
      expect(i.kcal).toBeLessThanOrEqual(1030);
      expect(i.kcal).toBeGreaterThanOrEqual(150);
      expect(i.uses.some((u) => u === "chicken" || u === "rice")).toBe(true);
    }
    const small = ideas(["Chicken", "Rice"], 460);
    expect(small.kind === "ideas" && small.ideas.every((i) => i.kcal <= 460)).toBe(true);
  });
  it("CS-17b under 150 kcal left: nothing big left today", () => {
    expect(ideas(["Chicken"], 140)).toEqual({ kind: "too_little" });
    expect(ideas(["Chicken"], -200)).toEqual({ kind: "too_little" });
  });
  it("CS-17c no foods on the list", () => {
    expect(ideas([], 1030)).toEqual({ kind: "no_foods" });
  });
  it("CS-17d a protein gap puts the most protein per kcal first; without one, the most liked foods", () => {
    const gap = ideas(["Chicken", "Rice", "Pasta"], 1030, 64);
    const noGap = ideas(["Chicken", "Rice", "Pasta"], 1030, 10);
    if (gap.kind !== "ideas" || noGap.kind !== "ideas") throw new Error("fixture");
    const density = (i: Idea) => (i.protein * 4) / i.kcal;
    expect(gap.ideas.map(density)).toEqual([...gap.ideas.map(density)].sort((a, b) => b - a));
    expect(noGap.ideas[0]!.liked.length).toBe(Math.max(...noGap.ideas.map((i) => i.liked.length)));
  });
  it("CS-17e tags", () => {
    expect([ideaTag({ kcal: 520, protein: 35 }), ideaTag({ kcal: 450, protein: 42 }), ideaTag({ kcal: 300, protein: 10 })]).toEqual(["balanced", "high_protein", "light"]);
  });
  it("CS-17f the liked foods it uses, in the person's own words", () => {
    const r = ideas(["Chicken breast", "Rice"], 1030, 0);
    const fried = r.kind === "ideas" ? r.ideas.find((i) => i.id === "chicken-fried-rice") : undefined;
    expect(fried).toMatchObject({ name: "Light chicken fried rice", kcal: 520, tag: "balanced", liked: ["Chicken breast", "Rice"] });
  });
  it("CS-17g not repeated within the day until all are shown", () => {
    const three = ideas(["Salmon"], 1030, 0);
    if (three.kind !== "ideas") throw new Error("fixture");
    expect(three.ideas).toHaveLength(3);
    let shown: string[] = [];
    const seen: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      const next = nextIdea(three.ideas, shown);
      shown = next.shown;
      seen.push(next.idea.id);
    }
    expect(seen.slice(0, 3).sort()).toEqual(three.ideas.map((i) => i.id).sort());
    expect(seen[3]).toBe(seen[0]);
  });
  it("none of the liked foods fit what's left", () => {
    expect(ideas(["Unicorn"], 1030)).toEqual({ kind: "none_fit" });
  });
});
