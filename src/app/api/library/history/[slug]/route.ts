// DELETE /api/library/history/:slug?kind=read|listen -> remove one history row (feature #10)
import { withAuth } from "@/lib/guard";
import { sendJson } from "@/lib/http";
import { badRequestError } from "@/lib/errors";
import * as progress from "@/lib/repositories/readingProgress";

export const DELETE = withAuth<{ slug: string }>(async (req, { auth, params }) => {
  const kind = new URL(req.url).searchParams.get("kind");
  if (kind !== "read" && kind !== "listen") {
    throw badRequestError("INVALID_KIND", "Query param ?kind=read|listen is required");
  }
  await progress.deleteProgress(auth.user.id, decodeURIComponent(params.slug), kind);
  return sendJson({ ok: true });
});
