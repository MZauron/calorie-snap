// Chooses the photo estimate by env (VISION_MODE). Server only: the photo never leaves the server except to the model (T12).
import "server-only";
import { env } from "@/env";
import { fakeVision } from "./fake";
import { liveVision } from "./live";
import type { Vision } from "./types";

export type { Photo, Vision, VisionResult } from "./types";

export const vision = (): Vision => (env.VISION_MODE === "live" ? liveVision : fakeVision);
