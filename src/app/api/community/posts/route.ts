// GET  /api/community/posts → the public feed (approved posts) + the
//      current user's own posts of any status (feature #12)
// POST /api/community/posts → create a post { content, imageUrl? }
import { withAuth } from "@/lib/guard";
import { listCommunityFeedController, createPostController } from "@/controllers/communityController";

export const GET = withAuth(listCommunityFeedController);
export const POST = withAuth(createPostController);
