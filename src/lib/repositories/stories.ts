// Repository cho truyện do ADMIN thêm qua trang "Quản lý truyện" (bảng
// "stories" + "story_chapters" thật trong Postgres — khác với truyện mẫu tĩnh
// nằm trong src/lib/mockStories.ts). Xem src/lib/db.ts để biết cấu trúc bảng.
import { randomUUID } from "node:crypto";
import { pickConnection, isUuid, type Database } from "../db";

export interface StoryRow {
  id: string;
  slug: string;
  title: string;
  author: string;
  genres: string[];
  status: "Đang ra" | "Hoàn thành" | "Tạm ngưng";
  short_description: string;
  description: string;
  cover_url: string | null;
  cover_color: string;
  is_hidden: boolean;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface StoryChapterRow {
  id: string;
  story_id: string;
  chapter_no: number;
  title: string;
  content: string;
  created_at: Date;
}

export interface NewChapterInput {
  title: string;
  content: string;
}

// Chuyển "Tên Truyện Hay" -> "ten-truyen-hay" (bỏ dấu tiếng Việt, khoảng trắng -> "-")
function slugify(title: string): string {
  const noDiacritics = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d");
  return (
    noDiacritics
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "truyen"
  );
}

// Một vài màu nền giả lập xoay vòng, dùng khi admin không tải ảnh bìa lên
const FALLBACK_COVER_COLORS = ["#a5b4fc", "#f9a8d4", "#86efac", "#fcd34d", "#93c5fd", "#fca5a5", "#c4b5fd"];

export async function generateUniqueSlug(title: string, tx?: Database): Promise<string> {
  const db = await pickConnection(tx);
  const base = slugify(title);
  let candidate = base;
  let n = 1;
  // Thử dần "slug", "slug-2", "slug-3"... tới khi không trùng (kiểm tra cả 2 nguồn:
  // bảng stories thật VÀ danh sách truyện mẫu tĩnh, để tránh trùng URL với nhau)
  for (;;) {
    const rows = await db.query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM stories WHERE slug = $1) AS exists`,
      [candidate],
    );
    const { findBySlug } = await import("../mockStories");
    if (!rows[0]?.exists && !findBySlug(candidate)) return candidate;
    n += 1;
    candidate = `${base}-${n}`;
  }
}

export async function createStory(
  input: {
    title: string;
    author: string;
    genres: string[];
    status: StoryRow["status"];
    shortDescription: string;
    description: string;
    coverUrl: string | null;
    createdBy: string;
  },
  chapters: NewChapterInput[],
  tx?: Database,
): Promise<{ story: StoryRow; chapters: StoryChapterRow[] }> {
  const db = await pickConnection(tx);
  return db.transaction(async (t) => {
    const slug = await generateUniqueSlug(input.title, t);
    const coverColor = FALLBACK_COVER_COLORS[Math.floor(Math.random() * FALLBACK_COVER_COLORS.length)];
    const storyRows = await t.query<StoryRow>(
      `INSERT INTO stories (id, slug, title, author, genres, status, short_description, description, cover_url, cover_color, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        randomUUID(),
        slug,
        input.title,
        input.author,
        input.genres,
        input.status,
        input.shortDescription,
        input.description,
        input.coverUrl,
        coverColor,
        input.createdBy,
      ],
    );
    const story = storyRows[0];

    const chapterRows: StoryChapterRow[] = [];
    for (const [index, ch] of chapters.entries()) {
      const rows = await t.query<StoryChapterRow>(
        `INSERT INTO story_chapters (id, story_id, chapter_no, title, content) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [randomUUID(), story.id, index + 1, ch.title, ch.content],
      );
      chapterRows.push(rows[0]);
    }
    return { story, chapters: chapterRows };
  });
}

// Dùng ở trang Admin "Quản lý truyện" — thấy TẤT CẢ, kể cả truyện đã "Ẩn"
export async function listStories(tx?: Database): Promise<StoryRow[]> {
  const db = await pickConnection(tx);
  return db.query<StoryRow>(`SELECT * FROM stories ORDER BY created_at DESC`);
}

// Dùng ở API công khai (GET /api/stories) — chỉ truyện CHƯA bị Admin ẩn
export async function listVisibleStories(tx?: Database): Promise<StoryRow[]> {
  const db = await pickConnection(tx);
  return db.query<StoryRow>(`SELECT * FROM stories WHERE NOT is_hidden ORDER BY created_at DESC`);
}

export async function countChaptersByStoryIds(storyIds: string[], tx?: Database): Promise<Record<string, number>> {
  if (storyIds.length === 0) return {};
  const db = await pickConnection(tx);
  const rows = await db.query<{ story_id: string; count: number }>(
    `SELECT story_id, COUNT(*)::int AS count FROM story_chapters WHERE story_id = ANY($1) GROUP BY story_id`,
    [storyIds],
  );
  const map: Record<string, number> = {};
  for (const r of rows) map[r.story_id] = r.count;
  return map;
}

export async function findStoryBySlug(slug: string, tx?: Database): Promise<StoryRow | undefined> {
  const db = await pickConnection(tx);
  return (await db.query<StoryRow>(`SELECT * FROM stories WHERE slug = $1`, [slug]))[0];
}

// Dùng ở API công khai: truyện đã bị Admin "Ẩn" coi như không tồn tại (404)
export async function findVisibleStoryBySlug(slug: string, tx?: Database): Promise<StoryRow | undefined> {
  const db = await pickConnection(tx);
  return (await db.query<StoryRow>(`SELECT * FROM stories WHERE slug = $1 AND NOT is_hidden`, [slug]))[0];
}

export async function findStoryById(id: string, tx?: Database): Promise<StoryRow | undefined> {
  if (!isUuid(id)) return undefined;
  const db = await pickConnection(tx);
  return (await db.query<StoryRow>(`SELECT * FROM stories WHERE id = $1`, [id]))[0];
}

export async function listChaptersByStoryId(storyId: string, tx?: Database): Promise<StoryChapterRow[]> {
  const db = await pickConnection(tx);
  return db.query<StoryChapterRow>(
    `SELECT * FROM story_chapters WHERE story_id = $1 ORDER BY chapter_no ASC`,
    [storyId],
  );
}

export async function deleteStory(id: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM stories WHERE id = $1`, [id]);
}

export async function setStoryHidden(id: string, hidden: boolean, tx?: Database): Promise<StoryRow | undefined> {
  const db = await pickConnection(tx);
  const rows = await db.query<StoryRow>(
    `UPDATE stories SET is_hidden = $1, updated_at = now() WHERE id = $2 RETURNING *`,
    [hidden, id],
  );
  return rows[0];
}

// Sửa truyện (Admin): cập nhật thông tin chung + THAY TOÀN BỘ danh sách chương
// bằng danh sách mới gửi lên từ form (đơn giản hơn nhiều so với "vá" từng
// chương riêng lẻ, và đúng với cách form Sửa hoạt động: hiển thị toàn bộ
// chương hiện có để Admin sửa/thêm/xóa rồi lưu lại 1 lượt). Giữ nguyên slug
// cũ (không đổi URL truyện dù đổi tên) để không làm hỏng link đã chia sẻ.
export async function updateStoryWithChapters(
  id: string,
  input: {
    title: string;
    author: string;
    genres: string[];
    status: StoryRow["status"];
    shortDescription: string;
    description: string;
    coverUrl: string | null;
  },
  chapters: NewChapterInput[],
  tx?: Database,
): Promise<{ story: StoryRow; chapters: StoryChapterRow[] } | undefined> {
  const db = await pickConnection(tx);
  return db.transaction(async (t) => {
    const storyRows = await t.query<StoryRow>(
      `UPDATE stories SET title=$1, author=$2, genres=$3, status=$4, short_description=$5,
         description=$6, cover_url=$7, updated_at=now()
       WHERE id=$8 RETURNING *`,
      [
        input.title,
        input.author,
        input.genres,
        input.status,
        input.shortDescription,
        input.description,
        input.coverUrl,
        id,
      ],
    );
    const story = storyRows[0];
    if (!story) return undefined;

    await t.query(`DELETE FROM story_chapters WHERE story_id = $1`, [id]);
    const chapterRows: StoryChapterRow[] = [];
    for (const [index, ch] of chapters.entries()) {
      const rows = await t.query<StoryChapterRow>(
        `INSERT INTO story_chapters (id, story_id, chapter_no, title, content) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [randomUUID(), id, index + 1, ch.title, ch.content],
      );
      chapterRows.push(rows[0]);
    }
    return { story, chapters: chapterRows };
  });
}

// User-requested: Sửa/Ẩn/Xóa phải hoạt động cho TẤT CẢ truyện ở trang Quản lý
// (kể cả 10 truyện mẫu tĩnh có sẵn từ đầu), không chỉ truyện Admin mới tự
// thêm. Hàm này "đồng bộ" 1 lần: với mỗi truyện trong STORY_LIST mà bảng
// "stories" CHƯA có (so theo slug), chèn thêm 1 bản ghi thật — kèm ĐỦ số
// chương bằng đúng chapterCount đã khai báo (chương nào mockStories chưa viết
// nội dung thật thì dùng cùng văn bản mẫu/fallback mà trang Đọc + Nghe truyện
// vẫn đang hiển thị, để sau khi đồng bộ, số chương và nội dung hiển thị y hệt
// như trước — chỉ khác là giờ Admin sửa/thêm/xóa chương thật được). Idempotent:
// gọi lại nhiều lần không tạo trùng (đã có slug thì bỏ qua).
export async function ensureMockStoriesSeeded(tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  const { STORY_LIST } = await import("../mockStories");

  for (const mock of STORY_LIST) {
    const existing = (await db.query<{ id: string }>(`SELECT id FROM stories WHERE slug = $1`, [mock.slug]))[0];
    if (existing) continue; // Đã đồng bộ từ trước -> bỏ qua

    await db.transaction(async (t) => {
      const storyId = randomUUID();
      await t.query(
        `INSERT INTO stories (id, slug, title, author, genres, status, short_description, description, cover_url, cover_color, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NULL)
         ON CONFLICT (slug) DO NOTHING`,
        [
          storyId,
          mock.slug,
          mock.title,
          mock.author,
          mock.genres,
          mock.status,
          mock.shortDescription,
          mock.description,
          null, // cover_url: để trống -> StoryCover tự rơi về /covers/<slug>.png như trước giờ
          mock.coverColor,
        ],
      );
      // Phòng trường hợp bị chèn trùng bởi 1 lượt gọi khác chạy song song đúng
      // lúc này (hiếm) — luôn lấy lại ID THẬT theo slug, không giả định
      // storyId ở trên chắc chắn đã được chèn.
      const row = (await t.query<{ id: string }>(`SELECT id FROM stories WHERE slug = $1`, [mock.slug]))[0];
      if (!row) return;

      const already = (
        await t.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM story_chapters WHERE story_id = $1`, [row.id])
      )[0];
      if (already?.count) return; // Đã có chương (do lượt chạy song song khác vừa chèn xong) -> không chèn trùng

      for (let i = 0; i < mock.chapterCount; i++) {
        const real = mock.chapters?.[i];
        const title = real?.title ?? mock.title;
        const content =
          real?.content ?? mock.firstChapterContent ?? `Đây là đoạn văn mẫu của truyện ${mock.title}, chương ${i + 1}.`;
        await t.query(
          `INSERT INTO story_chapters (id, story_id, chapter_no, title, content) VALUES ($1,$2,$3,$4,$5)`,
          [randomUUID(), row.id, i + 1, title, content],
        );
      }
    });
  }
}
