// POST /api/stories/:slug/audio/pregenerate (Admin only) → feature #8:
// pre-generates upcoming chapters' AI audio in the background via
// audio-service's POST /audio/generate-batch.
import { withAuth } from "@/lib/guard";
import { pregenerateAudioController } from "@/controllers/audioController";

export const POST = withAuth<{ slug: string }>(pregenerateAudioController, { roles: ["ADMIN"] });
