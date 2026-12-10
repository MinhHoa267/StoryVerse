// GET    /api/library/history            -> list reading/listening history (feature #3 + #10)
// DELETE /api/library/history             -> clear all history ("Xóa tất cả ›")
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import * as progress from "@/lib/repositories/readingProgress";

export const GET = baoVeBangXacThuc(async (_req, { auth }) => {
  const rows = await progress.listProgress(auth.user.id);
  return traJson({
    history: rows.map((r) => ({
      storySlug: r.story_slug,
      kind: r.kind,
      chapterNo: r.chapter_no,
      positionSeconds: Number(r.position_seconds),
      voice: r.voice,
      updatedAt: r.updated_at,
    })),
  });
});

export const DELETE = baoVeBangXacThuc(async (_req, { auth }) => {
  await progress.clearAllProgress(auth.user.id);
  return traJson({ ok: true });
});
