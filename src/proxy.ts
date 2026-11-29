// From MZauron/playdate src/proxy.ts @ eeb9dd8
// Runs before every page and server action (not the API routes, /demo, Next's own files or anything with a file extension: see
// `config`). It holds the staging curtain and renews the session: Server Components cannot write cookies, so a session that is
// about to run out is renewed HERE. Who may see which page is decided by the pages and actions (src/lib/auth).
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/env";
import { secureRequest, sessionCookieOptions } from "@/lib/auth/session-cookie-options";
import { GATE_COOKIE, gateOpen } from "@/lib/gate/gate";

export async function proxy(request: NextRequest) {
  // Staging curtain (SITE_PASSWORD): every page and action waits behind /gate until the password was given. The API routes (the
  // health check) and /demo (CS-21, "Just looking?") are outside this matcher.
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/gate" && !gateOpen(env.SITE_PASSWORD, request.cookies.get(GATE_COOKIE)?.value)) {
    const gate = new URL("/gate", request.url);
    gate.searchParams.set("next", pathname + search);
    return NextResponse.redirect(gate);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        const secure = secureRequest(request.headers);
        for (const { name, value, options } of list) response.cookies.set(name, value, sessionCookieOptions(options, secure));
      },
    },
  });
  // Validates the session with the identity service and renews it when needed.
  await supabase.auth.getUser();
  return response;
}

export const config = { matcher: ["/((?!api/|demo(?:/|$)|_next/|.*\\..*).*)"] };
