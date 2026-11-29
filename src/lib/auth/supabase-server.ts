// From MZauron/playdate src/lib/auth/supabase-server.ts @ eeb9dd8 (email instead of phone).
// The signed-in user's session, read and written through httpOnly cookies (@supabase/ssr). Server only.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { env } from "@/env";
import type { Database } from "@/lib/db/types";
import { secureRequest, sessionCookieOptions } from "./session-cookie-options";

/** A Supabase client acting as the signed-in user (anon key + their session). Used for sign-in only: data goes through src/lib/db. */
export async function sessionClient() {
  const store = await cookies();
  const secure = secureRequest(await headers());
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        // Server Components cannot set cookies; the proxy renews the session before they run, so this only matters in actions.
        try {
          for (const { name, value, options } of list) store.set(name, value, sessionCookieOptions(options, secure));
        } catch {}
      },
    },
  });
}

export type CurrentUser = { id: string };

/** The signed-in user, verified with the identity service (never trusted from a cookie alone); null when signed out. One call per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id };
});
