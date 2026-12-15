// POST /api/notifications/read-all → mark every notification as read (used when the bell dropdown opens)
import { withAuth } from "@/lib/guard";
import { markAllNotificationsReadController } from "@/controllers/notificationController";

export const POST = withAuth(markAllNotificationsReadController);
