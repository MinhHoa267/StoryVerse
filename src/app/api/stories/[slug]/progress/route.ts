// GET /api/stories/:slug/progress?kind=read|listen → saved progress, if any (features #3, #6)
// PUT /api/stories/:slug/progress → save/update progress { kind, chapterNo, positionSeconds?, voice? }
import { withAuth } from "@/lib/guard";
import { getProgressController, saveProgressController } from "@/controllers/historyController";

export const GET = withAuth<{ slug: string }>(getProgressController);
export const PUT = withAuth<{ slug: string }>(saveProgressController);
