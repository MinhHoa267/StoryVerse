// GET /api/stories/:slug/progress?kind=read|listen -> saved progress, if any (features #3, #6)
// PUT /api/stories/:slug/progress                   -> save/update progress { kind, chapterNo, positionSeconds?, voice? }
import { withAuth } from "@/lib/guard";
import { sendJson, readJson } from "@/lib/http";
import { badRequestError } from "@/lib/errors";
import { validateData, saveProgressSchema } from "@/lib/validation";
import * as progress from "@/lib/repositories/readingProgress";

export const GET = withAuth<{ slug: string }>(async (req, { auth, params }) => {
  const kind = new URL(req.url).searchParams.get("kind");
  if (kind !== "read" && kind !== "listen") {
    throw badRequestError("INVALID_KIND", "Query param ?kind=read|listen is required");
  }
  const row = await progress.getProgress(auth.user.id, decodeURIComponent(params.slug), kind);
  if (!row) return sendJson({ progress: null });
  return sendJson({
    progress: {
      chapterNo: row.chapter_no,
      positionSeconds: Number(row.position_seconds),
      voice: row.voice,
      updatedAt: row.updated_at,
    },
  });
});

export const PUT = withAuth<{ slug: string }>(async (req, { auth, params }) => {
  const input = validateData(saveProgressSchema, await readJson(req));
  const row = await progress.upsertProgress(auth.user.id, decodeURIComponent(params.slug), input.kind, {
    chapterNo: input.chapterNo,
    positionSeconds: input.positionSeconds,
    voice: input.voice ?? null,
  });
  return sendJson({
    progress: {
      chapterNo: row.chapter_no,
      positionSeconds: Number(row.position_seconds),
      voice: row.voice,
      updatedAt: row.updated_at,
    },
  });
});
