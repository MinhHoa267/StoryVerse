// GET    /api/library/history → list reading/listening history (feature #3 + #10)
// DELETE /api/library/history → clear all history
import { withAuth } from "@/lib/guard";
import { listHistoryController, clearAllHistoryController } from "@/controllers/historyController";

export const GET = withAuth(listHistoryController);
export const DELETE = withAuth(clearAllHistoryController);
