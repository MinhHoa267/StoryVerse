// GET /api/notifications -> list the current user's notifications (feature #10)
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import * as notifications from "@/lib/repositories/notifications";

export const GET = baoVeBangXacThuc(async (_req, { auth }) => {
  const [rows, unread] = await Promise.all([
    notifications.listNotifications(auth.user.id),
    notifications.countUnread(auth.user.id),
  ]);
  return traJson({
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
