// GET /api/notifications -> list the current user's notifications (feature #10)
import { withAuth } from "@/lib/guard";
import { sendJson } from "@/lib/http";
import * as notifications from "@/lib/repositories/notifications";

export const GET = withAuth(async (_req, { auth }) => {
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
});
