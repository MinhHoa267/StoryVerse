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

export async function listStories(tx?: Database): Promise<StoryRow[]> {
  const db = await pickConnection(tx);
  return db.query<StoryRow>(`SELECT * FROM stories ORDER BY created_at DESC`);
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
