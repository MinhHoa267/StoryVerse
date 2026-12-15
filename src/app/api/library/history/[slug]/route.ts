// DELETE /api/library/history/:slug?kind=read|listen → remove one history row (feature #10)
import { withAuth } from "@/lib/guard";
import { deleteHistoryItemController } from "@/controllers/historyController";

export const DELETE = withAuth<{ slug: string }>(deleteHistoryItemController);
