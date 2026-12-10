// DELETE /api/notifications/:id -> delete one notification (feature #10)
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import * as notifications from "@/lib/repositories/notifications";

export const DELETE = baoVeBangXacThuc<{ id: string }>(async (_req, { auth, params }) => {
  await notifications.deleteNotification(params.id, auth.user.id);
  return traJson({ ok: true });
});
