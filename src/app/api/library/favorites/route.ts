// GET  /api/library/favorites       -> list the current user's favorited stories (feature #10)
// POST /api/library/favorites       -> favorite a story { storySlug }
import { withAuth } from "@/lib/guard";
import { sendJson, readJson } from "@/lib/http";
import { badRequestError } from "@/lib/errors";
import * as favorites from "@/lib/repositories/favorites";

export const GET = withAuth(async (_req, { auth }) => {
  const rows = await favorites.listFavorites(auth.user.id);
  return sendJson({ favorites: rows.map((r) => ({ storySlug: r.story_slug, createdAt: r.created_at })) });
});

export const POST = withAuth(async (req, { auth }) => {
  const body = (await readJson(req)) as { storySlug?: string };
  if (!body.storySlug) throw badRequestError("MISSING_SLUG", "storySlug is required");
  await favorites.addFavorite(auth.user.id, body.storySlug);
  return sendJson({ ok: true }, 201);
});

export const DELETE = withAuth(async (_req, { auth }) => {
  // "Xóa tất cả" — clears every favorite for this user
  await favorites.clearFavorites(auth.user.id);
  return sendJson({ ok: true });
});
