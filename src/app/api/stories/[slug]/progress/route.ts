// GET /api/stories/:slug/progress?kind=read|listen -> saved progress, if any (features #3, #6)
// PUT /api/stories/:slug/progress                   -> save/update progress { kind, chapterNo, positionSeconds?, voice? }
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson, docJson } from "@/lib/http";
import { loiYeuCauSai } from "@/lib/errors";
import { kiemTraDuLieu, saveProgressSchema } from "@/lib/validation";
import * as progress from "@/lib/repositories/readingProgress";

export const GET = baoVeBangXacThuc<{ slug: string }>(async (req, { auth, params }) => {
  const kind = new URL(req.url).searchParams.get("kind");
  if (kind !== "read" && kind !== "listen") {
    throw loiYeuCauSai("INVALID_KIND", "Query param ?kind=read|listen is required");
  }
  const row = await progress.getProgress(auth.user.id, decodeURIComponent(params.slug), kind);
  if (!row) return traJson({ progress: null });
  return traJson({
    progress: {
      chapterNo: row.chapter_no,
      positionSeconds: Number(row.position_seconds),
      voice: row.voice,
      updatedAt: row.updated_at,
    },
  });
});

export const PUT = baoVeBangXacThuc<{ slug: string }>(async (req, { auth, params }) => {
  const input = kiemTraDuLieu(saveProgressSchema, await docJson(req));
  const row = await progress.upsertProgress(auth.user.id, decodeURIComponent(params.slug), input.kind, {
    chapterNo: input.chapterNo,
    positionSeconds: input.positionSeconds,
    voice: input.voice ?? null,
  });
  return traJson({
    progress: {
      chapterNo: row.chapter_no,
      positionSeconds: Number(row.position_seconds),
      voice: row.voice,
      updatedAt: row.updated_at,
    },
  });
});
