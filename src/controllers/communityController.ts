// Controller layer for /api/community/* routes (feature #12 — community feed).
import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { sendJson, readJson } from "@/lib/http";
import { badRequestError, notFoundError } from "@/lib/errors";
import { validateData, createPostSchema, commentSchema } from "@/lib/validation";
import * as posts from "@/lib/repositories/posts";
import * as postLikes from "@/lib/repositories/postLikes";
import * as postComments from "@/lib/repositories/postComments";
import type { RouteArgs } from "@/lib/guard";

// GET /api/community/posts
export async function listCommunityFeedController(_req: Request, { auth }: RouteArgs) {
  const [feed, mine] = await Promise.all([posts.listApprovedPosts(), posts.listPostsByUser(auth.user.id)]);
  return sendJson({
    feed: feed.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.image_url,
      displayName: p.display_name,
      likeCount: p.like_count,
      commentCount: p.comment_count,
      createdAt: p.created_at,
    })),
    myPosts: mine.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.image_url,
      status: p.status,
      createdAt: p.created_at,
    })),
  });
}

// POST /api/community/posts
export async function createPostController(req: Request, { auth }: RouteArgs) {
  const input = validateData(createPostSchema, await readJson(req));
  // Only an image needs moderation; plain text goes live immediately
  const status = input.imageUrl ? "pending" : "approved";
  const row = await posts.createPost(auth.user.id, input.content, input.imageUrl ?? null, status);
  return sendJson(
    { id: row.id, content: row.content, imageUrl: row.image_url, status: row.status, createdAt: row.created_at },
    201,
  );
}

// POST /api/community/posts/:id/like (toggle)
export async function togglePostLikeController(_req: Request, { auth, params }: RouteArgs<{ id: string }>) {
  const post = await posts.findPostById(params.id);
  if (!post) throw notFoundError("Bài viết không tồn tại");
  const likedByMe = await postLikes.togglePostLike(params.id, auth.user.id);
  return sendJson({ likedByMe });
}

// GET /api/community/posts/:id/comments
export async function listPostCommentsController(_req: Request, { params }: RouteArgs<{ id: string }>) {
  const rows = await postComments.listPostComments(params.id);
  return sendJson({
    comments: rows.map((r) => ({ id: r.id, content: r.content, displayName: r.display_name, createdAt: r.created_at })),
  });
}

// POST /api/community/posts/:id/comments
export async function addPostCommentController(req: Request, { auth, params }: RouteArgs<{ id: string }>) {
  const post = await posts.findPostById(params.id);
  if (!post) throw notFoundError("Bài viết không tồn tại");
  const input = validateData(commentSchema, await readJson(req));
  const row = await postComments.addPostComment(params.id, auth.user.id, input.content);
  return sendJson({ id: row.id, content: row.content, createdAt: row.created_at }, 201);
}

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// POST /api/community/upload-image (multipart/form-data, field "file")
export async function uploadPostImageController(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequestError("MISSING_FILE", "Chưa chọn file để tải lên");

  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) throw badRequestError("UNSUPPORTED_TYPE", "Chỉ chấp nhận ảnh PNG, JPEG, WEBP hoặc GIF");
  if (file.size > MAX_IMAGE_SIZE_BYTES) throw badRequestError("FILE_TOO_LARGE", "Ảnh phải nhỏ hơn hoặc bằng 5MB");

  const fileName = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", "posts");
  await fs.mkdir(dir, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(dir, fileName), bytes);

  return sendJson({ imageUrl: `/uploads/posts/${fileName}` }, 201);
}
