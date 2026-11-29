// From MZauron/playdate src/lib/db/accounts.ts @ eeb9dd8
// Delete my account (T22). Removing the auth user removes the profile, and the database removes everything that hangs off it:
// foods, meals and their items, check-ins (real and example) and scans rows.
import "server-only";
import { adminClient } from "./admin";

/** Only ever called with the signed-in person's own id (from `auth.getUser()`). True when the account is gone. */
export async function deleteAccount(userId: string): Promise<boolean> {
  const { error } = await adminClient().auth.admin.deleteUser(userId);
  return !error;
}
