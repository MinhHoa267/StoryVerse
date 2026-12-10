// DELETE /api/library/favorites/:slug -> remove one story from favorites (feature #10)
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import * as favorites from "@/lib/repositories/favorites";

export const DELETE = baoVeBangXacThuc<{ slug: string }>(async (_req, { auth, params }) => {
  await favorites.removeFavorite(auth.user.id, decodeURIComponent(params.slug));
  return traJson({ ok: true });
});
