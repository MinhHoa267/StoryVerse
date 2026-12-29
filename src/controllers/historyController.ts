// Controller layer for /api/library/history/* and /api/stories/:slug/progress
// routes (features #3, #6, #10) — both built on the readingProgress repository.
import { sendJson, readJson } from "@/lib/http";
import { badRequestError } from "@/lib/errors";
import { validateData, saveProgressSchema } from "@/lib/validation";
import * as progress from "@/lib/repositories/readingProgress";
import type { RouteArgs } from "@/lib/guard";

// GET /api/library/history
export async function listHistoryController(_req: Request, { auth }: RouteArgs) {
  const rows = await progress.listProgress(auth.user.id);
  return sendJson({
    history: rows.map((r) => ({
      storySlug: r.story_slug,
      kind: r.kind,
      chapterNo: r.chapter_no,
      positionSeconds: Number(r.position_seconds),
      scrollFraction: r.scroll_fraction,
      voice: r.voice,
      updatedAt: r.updated_at,
    })),
  });
}

// DELETE /api/library/history (clear all)
export async function clearAllHistoryController(_req: Request, { auth }: RouteArgs) {
  await progress.clearAllProgress(auth.user.id);
  return sendJson({ ok: true });
}

function readKindParam(req: Request) {
  const kind = new URL(req.url).searchParams.get("kind");
  if (kind !== "read" && kind !== "listen") {
    throw badRequestError("INVALID_KIND", "Thiếu tham số ?kind=read hoặc ?kind=listen");
  }
  return kind;
}

// DELETE /api/library/history/:slug?kind=read|listen
export async function deleteHistoryItemController(req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const kind = readKindParam(req);
  await progress.deleteProgress(auth.user.id, decodeURIComponent(params.slug), kind);
  return sendJson({ ok: true });
}

// GET /api/stories/:slug/progress?kind=read|listen
export async function getProgressController(req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const kind = readKindParam(req);
  const row = await progress.getProgress(auth.user.id, decodeURIComponent(params.slug), kind);
  if (!row) return sendJson({ progress: null });
  return sendJson({
    progress: {
      chapterNo: row.chapter_no,
      positionSeconds: Number(row.position_seconds),
      scrollFraction: row.scroll_fraction,
      voice: row.voice,
      updatedAt: row.updated_at,
    },
  });
}

// PUT /api/stories/:slug/progress
export async function saveProgressController(req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const input = validateData(saveProgressSchema, await readJson(req));
  const row = await progress.upsertProgress(auth.user.id, decodeURIComponent(params.slug), input.kind, {
    chapterNo: input.chapterNo,
    positionSeconds: input.positionSeconds,
    scrollFraction: input.scrollFraction,
    voice: input.voice ?? null,
  });
  return sendJson({
    progress: {
      chapterNo: row.chapter_no,
      positionSeconds: Number(row.position_seconds),
      scrollFraction: row.scroll_fraction,
      voice: row.voice,
      updatedAt: row.updated_at,
    },
  });
}
