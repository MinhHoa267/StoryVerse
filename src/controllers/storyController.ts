// Controller layer for Admin's "Thêm truyện" (add story) feature + public read
// access to those real (DB-backed) stories — khác với truyện mẫu tĩnh trong
// src/lib/mockStories.ts.
import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { sendJson, readJson } from "@/lib/http";
import { AppError, badRequestError, notFoundError } from "@/lib/errors";
import { validateData, createStorySchema } from "@/lib/validation";
import * as stories from "@/lib/repositories/stories";
import type { RouteArgs } from "@/lib/guard";
import type { Story } from "@/lib/mockStories";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// POST /api/admin/stories/upload-cover (multipart/form-data, field "file") — admin only
export async function uploadStoryCoverController(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequestError("MISSING_FILE", "Chưa chọn ảnh bìa để tải lên");

  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) throw badRequestError("UNSUPPORTED_TYPE", "Chỉ chấp nhận ảnh PNG, JPEG, WEBP hoặc GIF");
  if (file.size > MAX_IMAGE_SIZE_BYTES) throw badRequestError("FILE_TOO_LARGE", "Ảnh phải nhỏ hơn hoặc bằng 5MB");

  const fileName = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", "stories");
  await fs.mkdir(dir, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(dir, fileName), bytes);

  return sendJson({ imageUrl: `/uploads/stories/${fileName}` }, 201);
}

// POST /api/admin/stories — admin only. Body: { title, author, genres[], status,
// shortDescription, description, coverUrl?, chapters: [{ title, content }, ...] }
export async function createStoryController(req: Request, { auth }: RouteArgs) {
  const body = validateData(createStorySchema, await readJson(req));
  const { story, chapters } = await stories.createStory(
    {
      title: body.title,
      author: body.author,
      genres: body.genres,
      status: body.status,
      shortDescription: body.shortDescription,
      description: body.description,
      coverUrl: body.coverUrl ?? null,
      createdBy: auth.user.id,
    },
    body.chapters,
  );
  return sendJson(
    {
      slug: story.slug,
      title: story.title,
      chapterCount: chapters.length,
    },
    201,
  );
}

function toStoryShape(row: stories.StoryRow, chapterCount: number): Story {
  return {
    slug: row.slug,
    title: row.title,
    author: row.author,
    genres: row.genres,
    status: row.status,
    shortDescription: row.short_description,
    description: row.description,
    coverColor: row.cover_color,
    coverUrl: row.cover_url ?? undefined,
    rating: 0,
    ratingCount: 0,
    // Bug fix (báo bởi người dùng): trước đây hard-code "0" cho MỌI truyện đã
    // đồng bộ vào DB, nên lượt xem không bao giờ đổi dù người đọc có xem bao
    // nhiêu lần — giờ lấy đúng số đếm thật từ cột view_count (tăng dần qua
    // POST /api/stories/:slug/view, xem incrementStoryViewController bên dưới).
    views: stories.formatViewCount(row.view_count),
    chapterCount,
  };
}

// POST /api/stories/:slug/view — public: +1 lượt xem mỗi khi người đọc mở
// trang chi tiết truyện (xem src/app/stories/[slug]/page.tsx). Đồng bộ trước
// để chắc chắn truyện mẫu nào cũng có 1 dòng thật trong DB để tăng lên được,
// kể cả truyện chưa từng được Admin mở trang Quản lý truyện lần nào.
export async function incrementStoryViewController(slug: string) {
  await stories.ensureMockStoriesSeeded();
  const viewCount = await stories.incrementStoryViews(slug);
  if (viewCount === null) throw notFoundError("Không tìm thấy truyện");
  return sendJson({ views: stories.formatViewCount(viewCount) });
}

// GET /api/admin/stories — admin only: list of real (DB) stories for the admin table
// (bao gồm cả truyện đã "Ẩn" — chỉ API công khai mới lọc bỏ)
export async function adminListStoriesController() {
  // User-requested: Sửa/Ẩn/Xóa phải hoạt động cho TẤT CẢ truyện, kể cả 10
  // truyện mẫu tĩnh có sẵn từ đầu — đồng bộ chúng vào bảng thật ngay khi Admin
  // mở trang Quản lý truyện (idempotent: lần sau mở lại không làm gì thêm).
  await stories.ensureMockStoriesSeeded();
  const rows = await stories.listStories();
  const counts = await stories.countChaptersByStoryIds(rows.map((r) => r.id));
  return sendJson({
    items: rows.map((r) => ({ ...toStoryShape(r, counts[r.id] ?? 0), id: r.id, isHidden: r.is_hidden })),
  });
}

// GET /api/admin/stories/[id] — admin only: 1 truyện kèm chương, dùng để đổ vào form Sửa
export async function getAdminStoryController(_req: Request, { params }: RouteArgs<{ id: string }>) {
  const row = await stories.findStoryById(params.id);
  if (!row) throw notFoundError("Không tìm thấy truyện");
  const chapterRows = await stories.listChaptersByStoryId(row.id);
  return sendJson({
    story: {
      ...toStoryShape(row, chapterRows.length),
      id: row.id,
      isHidden: row.is_hidden,
      chapters: chapterRows.map((c) => ({ title: c.title, content: c.content })),
    },
  });
}

// PUT /api/admin/stories/[id] — admin only: sửa thông tin truyện + THAY TOÀN BỘ
// danh sách chương (cho phép thêm/sửa/xóa chương ngay trong form Sửa)
export async function updateStoryController(req: Request, { params }: RouteArgs<{ id: string }>) {
  const existing = await stories.findStoryById(params.id);
  if (!existing) throw notFoundError("Không tìm thấy truyện");
  const body = validateData(createStorySchema, await readJson(req));
  const result = await stories.updateStoryWithChapters(
    params.id,
    {
      title: body.title,
      author: body.author,
      genres: body.genres,
      status: body.status,
      shortDescription: body.shortDescription,
      description: body.description,
      coverUrl: body.coverUrl ?? null,
    },
    body.chapters,
  );
  if (!result) throw notFoundError("Không tìm thấy truyện");
  return sendJson({ slug: result.story.slug, title: result.story.title, chapterCount: result.chapters.length });
}

// PATCH /api/admin/stories/[id]/visibility — admin only: Ẩn / Hiện lại truyện
export async function setStoryHiddenController(req: Request, { params }: RouteArgs<{ id: string }>) {
  const body = (await readJson(req)) as { hidden?: boolean };
  if (typeof body.hidden !== "boolean") throw badRequestError("INVALID_BODY", "Thiếu trường hidden (boolean)");
  const row = await stories.setStoryHidden(params.id, body.hidden);
  if (!row) throw notFoundError("Không tìm thấy truyện");
  return sendJson({ id: row.id, isHidden: row.is_hidden });
}

// DELETE /api/admin/stories/[id] — admin only
export async function deleteStoryController(_req: Request, { params }: RouteArgs<{ id: string }>) {
  const story = await stories.findStoryById(params.id);
  if (!story) throw notFoundError("Không tìm thấy truyện");
  await stories.deleteStory(story.id);
  return sendJson({ ok: true });
}

// GET /api/stories — public: list of real (DB) stories, merged client-side with
// the static mock list so newly-added stories show up on every public page.
// Truyện đã bị Admin "Ẩn" KHÔNG xuất hiện trong "items", nhưng slug của nó
// vẫn có mặt trong "migratedSlugs" — client dùng mảng này để biết truyện nào
// đã được "đồng bộ" vào DB (kể cả đang ẩn) nhằm KHÔNG rơi về bản mẫu tĩnh cũ
// cho những truyện đó (nếu không, 1 truyện đã ẩn sẽ "sống lại" nhờ bản mẫu).
export async function listPublicStoriesController() {
  // Đảm bảo truyện mẫu luôn có dòng thật trong DB để lượt xem hoạt động được
  // ngay cả khi Admin chưa từng mở trang Quản lý truyện lần nào.
  await stories.ensureMockStoriesSeeded();
  const allRows = await stories.listStories();
  const visibleRows = allRows.filter((r) => !r.is_hidden);
  const counts = await stories.countChaptersByStoryIds(visibleRows.map((r) => r.id));
  return sendJson({
    items: visibleRows.map((r) => toStoryShape(r, counts[r.id] ?? 0)),
    migratedSlugs: allRows.map((r) => r.slug),
  });
}

// GET /api/stories/hot — public (dùng cả ở màn hình đăng nhập, TRƯỚC khi có
// token): top 5 truyện "hot" nhất, xếp theo lượt yêu thích + độ mới (xem công
// thức ở stories.listHotStories). Trả về gọn, chỉ đủ dữ liệu để vẽ hiệu ứng
// lật trang trên panel đăng nhập.
export async function listHotStoriesController() {
  await stories.ensureMockStoriesSeeded();
  const rows = await stories.listHotStories(5);
  return sendJson({
    items: rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      author: r.author,
      coverColor: r.cover_color,
      coverUrl: r.cover_url ?? undefined,
      likeCount: r.like_count,
    })),
  });
}

// GET /api/stories/[slug] — public: a single real (DB) story WITH its chapters'
// content, used as a fallback when the slug isn't found in the static mock list.
// - Chưa từng đồng bộ vào DB -> 404 NOT_FOUND (client rơi về bản mẫu tĩnh).
// - Đã đồng bộ nhưng đang bị Admin "Ẩn" -> 404 STORY_HIDDEN (client KHÔNG
//   được rơi về bản mẫu tĩnh — truyện phải coi như không tồn tại thật sự).
export async function getPublicStoryController(slug: string) {
  await stories.ensureMockStoriesSeeded();
  const row = await stories.findStoryBySlug(slug);
  if (!row) throw notFoundError("Không tìm thấy truyện");
  if (row.is_hidden) throw new AppError(404, "STORY_HIDDEN", "Truyện đã bị ẩn");
  const chapterRows = await stories.listChaptersByStoryId(row.id);
  const story: Story = {
    ...toStoryShape(row, chapterRows.length),
    firstChapterContent: chapterRows[0]?.content,
    chapters: chapterRows.map((c) => ({ title: c.title, content: c.content })),
  };
  return sendJson({ story });
}
