// Built-in meal ideas (T18; CS-17): the fallback when the AI has none, and what the fake AI uses. Each names the liked foods it
// is built from (`uses`, in the words of the quick chips) so "You like chicken & rice" can say which. Values are typical
// estimates per serving; meals.test.ts checks kcal against the macros (4 / 4 / 9) like the food list. Pure data.

export type MealTemplate = {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** The liked foods it combines (lower case). */
  uses: readonly string[];
};

const rows: [id: string, name: string, kcal: number, protein: number, carbs: number, fat: number, uses: string[]][] = [
  // The prototype's suggestion.
  ["chicken-fried-rice", "Light chicken fried rice", 520, 35, 60, 14, ["chicken", "rice", "eggs"]],
  ["chicken-rice-bowl", "Chicken & rice bowl with greens", 480, 42, 52, 10, ["chicken", "rice"]],
  ["chicken-wrap", "Grilled chicken wrap", 450, 35, 42, 15, ["chicken", "bread"]],
  ["chicken-potatoes", "Roast chicken with potatoes", 560, 45, 45, 20, ["chicken", "potatoes"]],
  ["chicken-pasta", "Chicken pasta with tomato sauce", 600, 42, 70, 14, ["chicken", "pasta"]],
  ["chicken-salad", "Chicken salad with avocado", 420, 38, 12, 24, ["chicken", "avocado"]],
  ["salmon-rice", "Salmon, rice & broccoli", 560, 38, 50, 21, ["salmon", "rice"]],
  ["salmon-potatoes", "Baked salmon with potatoes", 540, 36, 40, 25, ["salmon", "potatoes"]],
  ["salmon-avocado-toast", "Smoked salmon & avocado toast", 380, 20, 30, 20, ["salmon", "avocado", "bread"]],
  ["tuna-sandwich", "Tuna sandwich", 400, 30, 38, 13, ["tuna", "bread"]],
  ["tuna-pasta", "Tuna pasta salad", 450, 30, 55, 11, ["tuna", "pasta"]],
  ["tuna-rice", "Tuna rice bowl", 430, 32, 55, 8, ["tuna", "rice"]],
  ["shrimp-stir-fry", "Shrimp stir-fry with rice", 480, 32, 62, 10, ["shrimp", "rice"]],
  ["shrimp-pasta", "Garlic shrimp pasta", 560, 34, 70, 15, ["shrimp", "pasta"]],
  ["shrimp-tacos", "Shrimp tacos", 420, 28, 44, 14, ["shrimp", "avocado"]],
  ["beef-rice", "Beef & broccoli with rice", 580, 38, 60, 20, ["beef", "rice"]],
  ["beef-chili", "Beef chili", 400, 32, 30, 16, ["beef"]],
  ["beef-pasta", "Spaghetti with meat sauce", 520, 28, 68, 15, ["beef", "pasta"]],
  ["burger-salad", "Lean burger with a side salad", 500, 32, 35, 24, ["beef", "bread"]],
  ["turkey-sandwich", "Turkey & cheese sandwich", 420, 32, 38, 15, ["turkey", "bread", "cheese"]],
  ["turkey-bowl", "Turkey taco bowl", 520, 36, 50, 18, ["turkey", "rice"]],
  ["turkey-meatballs", "Turkey meatballs with pasta", 560, 38, 62, 16, ["turkey", "pasta"]],
  ["omelette", "Cheese & spinach omelette", 320, 22, 4, 24, ["eggs", "cheese"]],
  ["eggs-toast", "Scrambled eggs on toast", 350, 20, 28, 17, ["eggs", "bread"]],
  ["egg-avocado-toast", "Egg & avocado toast", 330, 15, 28, 18, ["eggs", "avocado", "bread"]],
  ["breakfast-potatoes", "Eggs with roasted potatoes", 420, 20, 38, 20, ["eggs", "potatoes"]],
  ["yogurt-berries", "Greek yogurt with berries", 200, 18, 26, 2, ["greek yogurt", "berries"]],
  ["yogurt-banana-pb", "Greek yogurt, banana & peanut butter", 330, 22, 35, 11, ["greek yogurt", "banana", "peanut butter"]],
  ["oats-berries", "Oatmeal with berries", 280, 9, 50, 5, ["oats", "berries"]],
  ["oats-banana-pb", "Oatmeal with banana & peanut butter", 400, 13, 58, 13, ["oats", "banana", "peanut butter"]],
  ["protein-oats", "Protein oats with Greek yogurt", 380, 28, 50, 7, ["oats", "greek yogurt"]],
  ["pb-banana-toast", "Peanut butter & banana toast", 350, 11, 45, 14, ["peanut butter", "banana", "bread"]],
  ["pb-jam", "Peanut butter & jam sandwich", 380, 12, 50, 15, ["peanut butter", "jam", "bread"]],
  ["apple-pb", "Apple with peanut butter", 280, 7, 32, 16, ["apple", "peanut butter"]],
  ["apple-cheese", "Apple & cheddar", 210, 8, 25, 10, ["apple", "cheese"]],
  ["banana-smoothie", "Banana & berry smoothie", 260, 12, 48, 3, ["banana", "berries", "greek yogurt"]],
  ["cheese-toast", "Cheese on toast", 300, 14, 28, 15, ["cheese", "bread"]],
  ["mac-cheese", "Lighter mac & cheese", 450, 20, 58, 15, ["pasta", "cheese"]],
  ["pasta-tomato", "Pasta with tomato & basil", 400, 13, 72, 6, ["pasta"]],
  ["baked-potato", "Baked potato with cottage cheese", 330, 20, 45, 7, ["potatoes", "cheese"]],
  ["rice-beans", "Rice & black beans", 420, 16, 78, 5, ["rice"]],
  ["fruit-plate", "Fruit plate", 150, 2, 38, 0.5, ["apple", "banana", "berries"]],
  ["tofu-stir-fry", "Tofu stir-fry with rice", 480, 24, 60, 15, ["tofu", "rice"]],
  ["lentil-soup", "Lentil soup with bread", 400, 22, 62, 6, ["lentils", "bread"]],
  ["quinoa-bowl", "Quinoa & roasted vegetable bowl", 430, 14, 62, 14, ["quinoa"]],
];

export const MEAL_TEMPLATES: readonly MealTemplate[] = rows.map(([id, name, kcal, protein, carbs, fat, uses]) => ({ id, name, kcal, protein, carbs, fat, uses }));

const byId = new Map(MEAL_TEMPLATES.map((t) => [t.id, t]));
export const findMealTemplate = (id: string): MealTemplate | undefined => byId.get(id);
