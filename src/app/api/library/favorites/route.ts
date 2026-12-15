// GET  /api/library/favorites → list the current user's favorited stories (feature #10)
// POST /api/library/favorites → favorite a story { storySlug }
import { withAuth } from "@/lib/guard";
import { listFavoritesController, addFavoriteController, clearFavoritesController } from "@/controllers/favoritesController";

export const GET = withAuth(listFavoritesController);
export const POST = withAuth(addFavoriteController);
export const DELETE = withAuth(clearFavoritesController);
