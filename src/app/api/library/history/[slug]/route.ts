// DELETE /api/library/history/:slug?kind=read|listen -> remove one history row (feature #10)
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import { loiYeuCauSai } from "@/lib/errors";
import * as progress from "@/lib/repositories/readingProgress";

export const DELETE = baoVeBangXacThuc<{ slug: string }>(async (req, { auth, params }) => {
  const kind = new URL(req.url).searchParams.get("kind");
  if (kind !== "read" && kind !== "listen") {
    throw loiYeuCauSai("INVALID_KIND", "Query param ?kind=read|listen is required");
  }
  await progress.deleteProgress(auth.user.id, decodeURIComponent(params.slug), kind);
  return traJson({ ok: true });
});
