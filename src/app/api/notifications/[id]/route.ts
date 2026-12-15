// DELETE /api/notifications/:id -> delete one notification (feature #10)
import { withAuth } from "@/lib/guard";
import { sendJson } from "@/lib/http";
import * as notifications from "@/lib/repositories/notifications";

export const DELETE = withAuth<{ id: string }>(async (_req, { auth, params }) => {
  await notifications.deleteNotification(params.id, auth.user.id);
  return sendJson({ ok: true });
});
