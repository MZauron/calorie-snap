// The dashed add chips on the estimate card (CS-15: "add chips add a catalogue item"). Q16-style defaults: the prototype names
// the chips but not their numbers. Cooking oil matches the "Cooked in oil" note chip.
import type { AdjustmentItem } from "./adjustments";

export const ADD_CHIPS: readonly { id: string; label: string; item: AdjustmentItem }[] = [
  { id: "sauce", label: "Sauce or dressing", item: { name: "Sauce or dressing", amount: "2 tbsp", kcal: 80, protein: 0, carbs: 4, fat: 7 } },
  { id: "oil", label: "Cooking oil", item: { name: "Cooking oil", amount: "1 tbsp", kcal: 120, protein: 0, carbs: 0, fat: 14 } },
  { id: "bread", label: "Side of bread", item: { name: "Side of bread", amount: "1 slice", kcal: 110, protein: 3.5, carbs: 19, fat: 2 } },
];
