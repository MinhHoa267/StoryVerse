// POST /api/notifications/read-all -> mark every notification as read (used when the bell dropdown opens)
import { withAuth } from "@/lib/guard";
import { sendJson } from "@/lib/http";
import * as notifications from "@/lib/repositories/notifications";

export const POST = withAuth(async (_req, { auth }) => {
  await notifications.markAllRead(auth.user.id);
  return sendJson({ ok: true });
});
