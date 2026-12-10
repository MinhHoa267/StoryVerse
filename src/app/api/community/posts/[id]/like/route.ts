// POST /api/community/posts/:id/like -> toggle like on a community post (feature #12)
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import { loiKhongTimThay } from "@/lib/errors";
import * as posts from "@/lib/repositories/posts";
import * as postLikes from "@/lib/repositories/postLikes";

export const POST = baoVeBangXacThuc<{ id: string }>(async (_req, { auth, params }) => {
  const post = await posts.findPostById(params.id);
  if (!post) throw loiKhongTimThay("Post does not exist");
  const likedByMe = await postLikes.togglePostLike(params.id, auth.user.id);
  return traJson({ likedByMe });
});
