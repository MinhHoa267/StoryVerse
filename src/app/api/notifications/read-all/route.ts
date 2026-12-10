// POST /api/notifications/read-all -> mark every notification as read (used when the bell dropdown opens)
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import * as notifications from "@/lib/repositories/notifications";

export const POST = baoVeBangXacThuc(async (_req, { auth }) => {
  await notifications.markAllRead(auth.user.id);
  return traJson({ ok: true });
});
