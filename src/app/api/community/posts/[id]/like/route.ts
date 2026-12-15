// POST /api/community/posts/:id/like -> toggle like on a community post (feature #12)
import { withAuth } from "@/lib/guard";
import { sendJson } from "@/lib/http";
import { notFoundError } from "@/lib/errors";
import * as posts from "@/lib/repositories/posts";
import * as postLikes from "@/lib/repositories/postLikes";

export const POST = withAuth<{ id: string }>(async (_req, { auth, params }) => {
  const post = await posts.findPostById(params.id);
  if (!post) throw notFoundError("Post does not exist");
  const likedByMe = await postLikes.togglePostLike(params.id, auth.user.id);
  return sendJson({ likedByMe });
});
