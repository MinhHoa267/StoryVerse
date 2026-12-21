// Controller layer for /api/library/favorites/* routes (feature #10).
//
// "Yêu thích" và "Thích" (lượt thích công khai) đã được gộp thành một hành
// động duy nhất: thêm/bớt khỏi thư viện cũng đồng thời cộng/trừ 1 lượt thích
// công khai của truyện (xem storySocialService). Trang chi tiết truyện vẫn
// đọc số lượt thích qua GET /api/stories/:slug/likes như trước.
import { sendJson, readJson } from "@/lib/http";
import { badRequestError } from "@/lib/errors";
import * as favorites from "@/lib/repositories/favorites";
import * as storySocialService from "@/lib/services/storySocialService";
import type { RouteArgs } from "@/lib/guard";

// GET /api/library/favorites
export async function listFavoritesController(_req: Request, { auth }: RouteArgs) {
  const rows = await favorites.listFavorites(auth.user.id);
  return sendJson({ favorites: rows.map((r) => ({ storySlug: r.story_slug, createdAt: r.created_at })) });
}

// POST /api/library/favorites
export async function addFavoriteController(req: Request, { auth }: RouteArgs) {
  const body = (await readJson(req)) as { storySlug?: string };
  if (!body.storySlug) throw badRequestError("MISSING_SLUG", "storySlug is required");
  const { likeCount } = await storySocialService.addFavoriteAndLike(auth.user.id, body.storySlug);
  return sendJson({ ok: true, likeCount }, 201);
}

// DELETE /api/library/favorites (clear all)
export async function clearFavoritesController(_req: Request, { auth }: RouteArgs) {
  await storySocialService.clearFavoritesAndLikes(auth.user.id);
  return sendJson({ ok: true });
}

// DELETE /api/library/favorites/:slug
export async function removeFavoriteController(_req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const { likeCount } = await storySocialService.removeFavoriteAndLike(auth.user.id, decodeURIComponent(params.slug));
  return sendJson({ ok: true, likeCount });
}
