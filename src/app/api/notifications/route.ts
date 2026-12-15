// GET /api/notifications → list the current user's notifications (feature #10)
import { withAuth } from "@/lib/guard";
import { listNotificationsController } from "@/controllers/notificationController";

export const GET = withAuth(listNotificationsController);
