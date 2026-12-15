// GET  /api/community/posts/:id/comments → list comments on a community post (feature #12)
// POST /api/community/posts/:id/comments → add a comment { content }
import { withAuth } from "@/lib/guard";
import { listPostCommentsController, addPostCommentController } from "@/controllers/communityController";

export const GET = withAuth<{ id: string }>(listPostCommentsController);
export const POST = withAuth<{ id: string }>(addPostCommentController);
