// DELETE /api/notifications/:id → delete one notification (feature #10)
import { withAuth } from "@/lib/guard";
import { deleteNotificationController } from "@/controllers/notificationController";

export const DELETE = withAuth<{ id: string }>(deleteNotificationController);
