import { z } from "zod";

// The variables the app needs. Later tasks add theirs here and in .env.example.
// Browser-visible: NEXT_PUBLIC_* only. Everything else is read on the server and never reaches a client bundle.
const optional = z.string().optional().transform((v) => v || undefined);
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  /** Optional curtain for staging and demos (src/lib/gate). Unset or empty = no curtain. */
  SITE_PASSWORD: optional.pipe(z.string().min(8).optional()),
  /** The photo estimate: `fake` (tests, phone sessions, no key) or `live` (Anthropic, T12). */
  VISION_MODE: z.enum(["fake", "live"]).default("fake"),
  /** Note re-estimates and meal ideas: `fake` or `live` (Anthropic). */
  AI_MODE: z.enum(["fake", "live"]).default("fake"),
  ANTHROPIC_API_KEY: optional,
  /** Q8: the model that reads the photos (the owner chose Sonnet, claude-sonnet-5-5). */
  ANTHROPIC_MODEL: optional,
  /** Q8 default: photo estimates per person per day. */
  SCANS_PER_DAY: z.coerce.number().int().min(1).max(500).default(30),
}).superRefine((e, ctx) => {
  // Live mode without its key or model would fail every photo: refuse to start instead.
  if (e.VISION_MODE !== "live" && e.AI_MODE !== "live") return;
  for (const name of ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"] as const) if (!e[name]) ctx.addIssue({ code: "custom", path: [name], message: "needed in live mode" });
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    // Names of the bad variables only, never their values.
    const names = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment: ${names}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);
