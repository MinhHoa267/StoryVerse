// Controller layer for /api/notifications/* routes (feature #10).
import { sendJson } from "@/lib/http";
import * as notifications from "@/lib/repositories/notifications";
import type { RouteArgs } from "@/lib/guard";

// GET /api/notifications
export async function listNotificationsController(_req: Request, { auth }: RouteArgs) {
  const [rows, unread] = await Promise.all([
    notifications.listNotifications(auth.user.id),
    notifications.countUnread(auth.user.id),
  ]);
  return sendJson({
    notifications: rows.map((n) => ({
      id: n.id,
      type: n.type,
      message: n.message,
      link: n.link,
      isRead: n.is_read,
      createdAt: n.created_at,
    })),
    unreadCount: unread,
  });
}

// DELETE /api/notifications/:id
export async function deleteNotificationController(_req: Request, { auth, params }: RouteArgs<{ id: string }>) {
  await notifications.deleteNotification(params.id, auth.user.id);
  return sendJson({ ok: true });
}

// POST /api/notifications/read-all
export async function markAllNotificationsReadController(_req: Request, { auth }: RouteArgs) {
  await notifications.markAllRead(auth.user.id);
  return sendJson({ ok: true });
}
