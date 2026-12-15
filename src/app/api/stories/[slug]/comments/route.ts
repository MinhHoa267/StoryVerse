// GET  /api/stories/:slug/comments → list comments on a story's detail page (feature #4)
// POST /api/stories/:slug/comments → add a comment { content }
import { withAuth } from "@/lib/guard";
import { listStoryCommentsController, addStoryCommentController } from "@/controllers/storySocialController";

export const GET = withAuth<{ slug: string }>(listStoryCommentsController);
export const POST = withAuth<{ slug: string }>(addStoryCommentController);
