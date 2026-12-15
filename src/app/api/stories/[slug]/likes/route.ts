// GET  /api/stories/:slug/likes → { count, likedByMe } (feature #4)
// POST /api/stories/:slug/likes → toggle the current user's like
import { withAuth } from "@/lib/guard";
import { getStoryLikesController, toggleStoryLikeController } from "@/controllers/storySocialController";

export const GET = withAuth<{ slug: string }>(getStoryLikesController);
export const POST = withAuth<{ slug: string }>(toggleStoryLikeController);
