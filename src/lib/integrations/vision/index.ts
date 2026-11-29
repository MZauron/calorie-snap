// Chooses the photo estimate by env (VISION_MODE). Server only: the photo never leaves the server except to the model (T12).
// src/env.ts refuses to start in live mode without the key and the model.
import "server-only";
import { env } from "@/env";
import { fakeVision } from "./fake";
import { liveVision } from "./live";
import type { Vision } from "./types";

export type { Photo, Vision, VisionResult } from "./types";

export const vision = (): Vision => (env.VISION_MODE === "live" ? liveVision(env.ANTHROPIC_API_KEY!, env.ANTHROPIC_MODEL!) : fakeVision);
