// GET  /api/library/favorites       -> list the current user's favorited stories (feature #10)
// POST /api/library/favorites       -> favorite a story { storySlug }
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson, docJson } from "@/lib/http";
import { loiYeuCauSai } from "@/lib/errors";
import * as favorites from "@/lib/repositories/favorites";

export const GET = baoVeBangXacThuc(async (_req, { auth }) => {
  const rows = await favorites.listFavorites(auth.user.id);
  return traJson({ favorites: rows.map((r) => ({ storySlug: r.story_slug, createdAt: r.created_at })) });
});

export const POST = baoVeBangXacThuc(async (req, { auth }) => {
  const body = (await docJson(req)) as { storySlug?: string };
  if (!body.storySlug) throw loiYeuCauSai("MISSING_SLUG", "storySlug is required");
  await favorites.addFavorite(auth.user.id, body.storySlug);
  return traJson({ ok: true }, 201);
});

export const DELETE = baoVeBangXacThuc(async (_req, { auth }) => {
  // "Xóa tất cả" — clears every favorite for this user
  await favorites.clearFavorites(auth.user.id);
  return traJson({ ok: true });
});
