// DELETE /api/library/favorites/:slug → remove one story from favorites (feature #10)
import { withAuth } from "@/lib/guard";
import { removeFavoriteController } from "@/controllers/favoritesController";

export const DELETE = withAuth<{ slug: string }>(removeFavoriteController);
