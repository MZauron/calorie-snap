// The liked_foods table (CS-18). Server only. Every function takes the signed-in user's id from `auth.getUser()`, never from a form:
// the service role bypasses RLS, so `user_id = userId` on every query is what keeps one person out of another's list.
import "server-only";
import { adminClient } from "./admin";

export type LikedFood = { id: string; name: string };

/** The list in the order the foods were added. */
export async function listFoods(userId: string): Promise<LikedFood[]> {
  const { data, error } = await adminClient()
    .from("liked_foods")
    .select("id, name")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error(`liked_foods read failed: ${error.code}`);
  return data;
}

/** Adds a food; "duplicate" when the database already has it in any case (two taps or two tabs at once). */
export async function insertFood(userId: string, name: string): Promise<"added" | "duplicate"> {
  const { error } = await adminClient().from("liked_foods").insert({ user_id: userId, name });
  if (error?.code === "23505") return "duplicate";
  if (error) throw new Error(`liked_foods insert failed: ${error.code}`);
  return "added";
}

/** Removes one of THIS user's foods. An id that is not theirs (or not there) removes nothing. */
export async function deleteFood(userId: string, foodId: string): Promise<void> {
  const { error } = await adminClient().from("liked_foods").delete().eq("user_id", userId).eq("id", foodId);
  if (error) throw new Error(`liked_foods delete failed: ${error.code}`);
}
