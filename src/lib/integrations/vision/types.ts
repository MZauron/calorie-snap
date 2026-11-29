// The photo estimate (CS-14). The reply is untrusted: src/lib/rules/estimate.ts validates and clamps it.
export type Photo = { bytes: Uint8Array; mediaType: string };
export type VisionResult =
  | { ok: true; reply: unknown; model: string; inputTokens: number | null; outputTokens: number | null }
  | { ok: false; model: string | null };
export interface Vision {
  estimate(photo: Photo): Promise<VisionResult>;
}
