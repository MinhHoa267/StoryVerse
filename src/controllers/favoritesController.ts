// Controller layer for /api/library/favorites/* routes (feature #10).
import { sendJson, readJson } from "@/lib/http";
import { badRequestError } from "@/lib/errors";
import * as favorites from "@/lib/repositories/favorites";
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
  await favorites.addFavorite(auth.user.id, body.storySlug);
  return sendJson({ ok: true }, 201);
}

// DELETE /api/library/favorites (clear all)
export async function clearFavoritesController(_req: Request, { auth }: RouteArgs) {
  await favorites.clearFavorites(auth.user.id);
  return sendJson({ ok: true });
}

// DELETE /api/library/favorites/:slug
export async function removeFavoriteController(_req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  await favorites.removeFavorite(auth.user.id, decodeURIComponent(params.slug));
  return sendJson({ ok: true });
}
