// Repository for the "posts" table (feature #12: community feed, now backed
// by a real shared table instead of per-browser mock state).
import { randomUUID } from "node:crypto";
import { pickConnection, isUuid, type Database } from "../db";

export type PostStatus = "pending" | "approved" | "rejected";

export interface PostRow {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  status: PostStatus;
  story_slug: string | null;
  story_title: string | null;
  story_author: string | null;
  genre: string | null;
  created_at: Date;
}

export interface NewPostInput {
  storySlug?: string | null;
  storyTitle?: string | null;
  storyAuthor?: string | null;
  genre?: string | null;
}

export async function createPost(
  userId: string,
  content: string,
  imageUrl: string | null,
  // A post with an image starts "pending" until an admin approves it; a
  // text-only post is auto-approved and shows up immediately.
  status: PostStatus,
  tags: NewPostInput = {},
  tx?: Database,
): Promise<PostRow> {
  const db = await pickConnection(tx);
  const rows = await db.query<PostRow>(
    `INSERT INTO posts (id, user_id, content, image_url, status, story_slug, story_title, story_author, genre)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [
      randomUUID(),
      userId,
      content,
      imageUrl,
      status,
      tags.storySlug ?? null,
      tags.storyTitle ?? null,
      tags.storyAuthor ?? null,
      tags.genre ?? null,
    ],
  );
  return rows[0];
}

export type ApprovedPostRow = PostRow & { display_name: string; like_count: number; comment_count: number };

export interface PostFeedFilters {
  genre?: string;
  storyTitle?: string; // so khớp gần đúng (ILIKE), không cần gõ chính xác 100%
  author?: string; // so khớp gần đúng (ILIKE) trên story_author
}

// Public feed: only approved posts, newest first, with the author's display
// name + like/comment counts — hỗ trợ lọc theo thể loại/tên truyện/tác giả và
// phân trang kiểu "Xem thêm" (limit/offset). Lấy dư 1 dòng để biết còn trang
// sau hay không mà không cần 1 câu COUNT(*) riêng.
export async function listApprovedPosts(
  opts: { limit: number; offset: number } & PostFeedFilters,
  tx?: Database,
): Promise<{ rows: ApprovedPostRow[]; hasMore: boolean }> {
  const db = await pickConnection(tx);
  const conditions: string[] = [`p.status = 'approved'`];
  const params: unknown[] = [];
  if (opts.genre && opts.genre !== "Tất cả") {
    params.push(opts.genre);
    conditions.push(`p.genre = $${params.length}`);
  }
  if (opts.storyTitle && opts.storyTitle !== "Tất cả") {
    params.push(`%${opts.storyTitle}%`);
    conditions.push(`p.story_title ILIKE $${params.length}`);
  }
  if (opts.author && opts.author !== "Tất cả") {
    params.push(`%${opts.author}%`);
    conditions.push(`p.story_author ILIKE $${params.length}`);
  }
  const limitPlusOne = opts.limit + 1;
  params.push(limitPlusOne, opts.offset);
  const rows = await db.query<ApprovedPostRow>(
    `SELECT p.*, u.display_name,
            (SELECT COUNT(*)::int FROM post_likes pl WHERE pl.post_id = p.id) AS like_count,
            (SELECT COUNT(*)::int FROM post_comments pc WHERE pc.post_id = p.id) AS comment_count
     FROM posts p
     JOIN users u ON u.id = p.user_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY p.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  const hasMore = rows.length > opts.limit;
  return { rows: hasMore ? rows.slice(0, opts.limit) : rows, hasMore };
}

// User-requested: Top 5 bài viết được yêu thích nhất — đánh giá dựa trên
// (số lượt thích + số bình luận), ưu tiên hiện trước (hiển thị ở 1 khu riêng
// phía trên bảng tin thường, xem community/page.tsx).
export async function listTopApprovedPosts(
  limit = 5,
  tx?: Database,
): Promise<ApprovedPostRow[]> {
  const db = await pickConnection(tx);
  // BUG ĐÃ SỬA: không thể ORDER BY 1 BIỂU THỨC chứa alias của SELECT (ví dụ
  // `(like_count + comment_count)`) trực tiếp — Postgres chỉ tự nhận alias ở
  // ORDER BY khi đó là 1 tên cột ĐƠN LẺ, còn trong 1 biểu thức nó lại tìm
  // "like_count" như 1 cột THẬT của bảng posts/users (không có) nên báo lỗi
  // "column like_count does not exist". Cách sửa: bọc lại trong 1 subquery để
  // like_count/comment_count trở thành cột thật của bảng kết quả, rồi mới
  // ORDER BY ở câu truy vấn NGOÀI.
  return db.query<ApprovedPostRow>(
    `SELECT * FROM (
       SELECT p.*, u.display_name,
              (SELECT COUNT(*)::int FROM post_likes pl WHERE pl.post_id = p.id) AS like_count,
              (SELECT COUNT(*)::int FROM post_comments pc WHERE pc.post_id = p.id) AS comment_count
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.status = 'approved'
     ) t
     ORDER BY (t.like_count + t.comment_count) DESC, t.created_at DESC
     LIMIT $1`,
    [limit],
  );
}

// A single user's own posts, every status included (so they can see "chờ duyệt / bị từ chối")
// — User-requested: tab "Bài đăng của tôi" cũng chỉ tải 5 bài/lần + nút "Xem
// thêm", giống hệt bảng tin chính, nên hàm này cũng nhận limit/offset và báo
// còn trang sau hay không (lấy dư 1 dòng, như listApprovedPosts).
export async function listPostsByUser(
  userId: string,
  opts: { limit: number; offset: number },
  tx?: Database,
): Promise<{ rows: PostRow[]; hasMore: boolean }> {
  const db = await pickConnection(tx);
  const rows = await db.query<PostRow>(
    `SELECT * FROM posts WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [userId, opts.limit + 1, opts.offset],
  );
  const hasMore = rows.length > opts.limit;
  return { rows: hasMore ? rows.slice(0, opts.limit) : rows, hasMore };
}

// Admin moderation queue: posts awaiting a decision (mainly ones with an image)
export async function listPendingPosts(
  tx?: Database,
): Promise<(PostRow & { display_name: string })[]> {
  const db = await pickConnection(tx);
  return db.query(
    `SELECT p.*, u.display_name FROM posts p JOIN users u ON u.id = p.user_id
     WHERE p.status = 'pending' ORDER BY p.created_at ASC`,
  );
}

export async function findPostById(id: string, tx?: Database): Promise<PostRow | undefined> {
  if (!isUuid(id)) return undefined;
  const db = await pickConnection(tx);
  return (await db.query<PostRow>(`SELECT * FROM posts WHERE id = $1`, [id]))[0];
}

export async function setPostStatus(id: string, status: PostStatus, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`UPDATE posts SET status = $1 WHERE id = $2`, [status, id]);
}

export async function deletePost(id: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM posts WHERE id = $1`, [id]);
}
