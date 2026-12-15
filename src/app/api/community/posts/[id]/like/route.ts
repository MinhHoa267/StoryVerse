// POST /api/community/posts/:id/like → toggle like on a community post (feature #12)
import { withAuth } from "@/lib/guard";
import { togglePostLikeController } from "@/controllers/communityController";

export const POST = withAuth<{ id: string }>(togglePostLikeController);
