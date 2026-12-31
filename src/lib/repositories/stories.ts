// Repository cho truyện do ADMIN thêm qua trang "Quản lý truyện" (bảng
// "stories" + "story_chapters" thật trong Postgres — khác với truyện mẫu tĩnh
// nằm trong src/lib/mockStories.ts). Xem src/lib/db.ts để biết cấu trúc bảng.
import { randomUUID } from "node:crypto";
import { pickConnection, isUuid, type Database } from "../db";
import { parseViewCountString, formatViewCount } from "../mockStories";

export { formatViewCount };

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
  view_count: number;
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

// Tăng lượt xem 1 truyện lên 1 (gọi mỗi khi người đọc mở trang chi tiết
// truyện). Trả về view_count mới, hoặc null nếu không tìm thấy slug.
export async function incrementStoryViews(slug: string, tx?: Database): Promise<number | null> {
  const db = await pickConnection(tx);
  const rows = await db.query<{ view_count: number }>(
    `UPDATE stories SET view_count = view_count + 1 WHERE slug = $1 RETURNING view_count`,
    [slug],
  );
  return rows[0]?.view_count ?? null;
}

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

// Dùng ở trang Admin "Quản lý truyện" — thấy TẤT CẢ, kể cả truyện đã "Ẩn".
// Sắp theo "updated_at" (không phải "created_at"): user-requested — truyện
// nào vừa được Admin Thêm/Sửa (kể cả chỉ sửa chương) phải nhảy lên ĐẦU danh
// sách, chứ không chỉ cố định theo thời điểm tạo lần đầu.
export async function listStories(tx?: Database): Promise<StoryRow[]> {
  const db = await pickConnection(tx);
  return db.query<StoryRow>(`SELECT * FROM stories ORDER BY updated_at DESC`);
}

// Dùng ở API công khai (GET /api/stories) — chỉ truyện CHƯA bị Admin ẩn
export async function listVisibleStories(tx?: Database): Promise<StoryRow[]> {
  const db = await pickConnection(tx);
  return db.query<StoryRow>(`SELECT * FROM stories WHERE NOT is_hidden ORDER BY updated_at DESC`);
}

export type HotStoryRow = StoryRow & { like_count: number };

// User-requested: Top truyện "hot" nhất cho nền trang đăng nhập — xếp hạng
// dựa trên CẢ 2 yếu tố: lượt yêu thích (story_likes) VÀ độ mới (created_at),
// không chỉ riêng 1 trong 2. Công thức: mỗi lượt thích +3 điểm, truyện càng
// mới thì được cộng thêm tối đa 10 điểm "độ mới" giảm dần tuyến tính trong 30
// ngày đầu (truyện quá 30 ngày tuổi thì phần này về 0, chỉ còn tính theo thích).
export async function listHotStories(limit = 5, tx?: Database): Promise<HotStoryRow[]> {
  const db = await pickConnection(tx);
  return db.query<HotStoryRow>(
    `SELECT s.*, COALESCE(l.like_count, 0)::int AS like_count
     FROM stories s
     LEFT JOIN (
       SELECT story_slug, COUNT(*)::int AS like_count FROM story_likes GROUP BY story_slug
     ) l ON l.story_slug = s.slug
     WHERE NOT s.is_hidden
     ORDER BY (
       COALESCE(l.like_count, 0) * 3
       + GREATEST(0, 10 - (EXTRACT(EPOCH FROM (now() - s.created_at)) / 86400.0) / 3)
     ) DESC, s.created_at DESC
     LIMIT $1`,
    [limit],
  );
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
//
// Bug fix (báo bởi người dùng): bản trước chạy 1 SELECT + 1 transaction RIÊNG
// cho MỖI truyện mẫu, và bên trong lại INSERT story_chapters TỪNG CHƯƠNG MỘT
// (truyện nhiều chương như "Sherlock Holmes Toàn Tập" 168 chương, "Tam Sinh
// Tam Thế..." 136 chương... cộng dồn lại NGHÌN round-trip SQL tuần tự). Trên
// Postgres thật qua mạng (Neon…), mỗi round-trip tốn hàng chục/hàng trăm ms
// => lần đồng bộ ĐẦU TIÊN có thể mất rất lâu, khiến trang "Quản lý truyện"
// trông như treo mãi ở "Đang tải danh sách truyện…" — và vì bảng luôn hiển thị
// NGAY state hiện có (dbStories rỗng lúc đang tải), người dùng tưởng nhầm là
// "mất truyện Đế Bá" / "không bấm Sửa/Ẩn/Xóa được", trong khi thực chất dữ
// liệu thật vẫn còn nguyên, chỉ là lần tải đó CHƯA xong. Viết lại để chỉ còn
// TỐI ĐA 2 câu lệnh SQL cho mỗi truyện cần đồng bộ (1 insert dòng truyện + 1
// insert GỘP toàn bộ chương bằng nhiều VALUES trong CÙNG 1 câu lệnh), cùng 1
// câu SELECT gộp ban đầu để biết truyện nào đã đồng bộ — nhanh hơn rất nhiều.
export async function ensureMockStoriesSeeded(tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  const { STORY_LIST } = await import("../mockStories");
  if (STORY_LIST.length === 0) return;

  // 1 câu SELECT gộp duy nhất thay vì 1 câu/truyện
  const existingRows = await db.query<{ slug: string }>(
    `SELECT slug FROM stories WHERE slug = ANY($1)`,
    [STORY_LIST.map((m) => m.slug)],
  );
  const existingSlugs = new Set(existingRows.map((r) => r.slug));
  const pending = STORY_LIST.filter((m) => !existingSlugs.has(m.slug));

  // Sửa lại mốc thời gian cho các truyện mẫu ĐÃ được đồng bộ từ một lượt chạy
  // trước (trước khi có fix backdate bên dưới) — lúc đó chúng bị chèn với
  // created_at/updated_at = now(), nên có thể đang đứng sai vị trí (trên cả
  // truyện Admin tạo/sửa thật). Chỉ sửa truyện nào CHƯA từng được Admin sửa
  // kể từ lúc đồng bộ (updated_at vẫn còn bằng created_at) để không bao giờ
  // đụng vào mốc thời gian của một lần Sửa thật.
  //
  // BUG MỚI PHÁT HIỆN (người dùng báo "mỗi lần vô dashboard xong quay lại là
  // mất Đế Bá" — ĐÚNG Y HỆT bug "mất Đế Bá" đã từng sửa trước đây, nhưng lần
  // này do CHÍNH 2 vòng lặp bên dưới gây ra): mỗi vòng lặp "for (const slug of
  // existingSlugs)" chạy 1 câu UPDATE RIÊNG cho TỪNG truyện mẫu, nghĩa là MỖI
  // request gọi API đều phải chờ (STORY_LIST.length) lượt round-trip SQL tuần
  // tự tới DB — với DB ở xa (Neon) mỗi round-trip tốn hàng chục–hàng trăm ms,
  // cộng dồn khiến /api/stories mất tới 6-7 GIÂY (xem log lỗi người dùng gửi).
  // GIỐNG HỆT bug gốc: request quá chậm khiến trang render dở dang, admin sốt
  // ruột điều hướng sang trang khác rồi quay lại — request cũ bị huỷ ngang
  // (hoặc tới quá trễ), nên lần hiển thị đó chỉ còn truyện MẪU (fetch fail/bị
  // huỷ → migratedSlugs rỗng) mà KHÔNG CÓ Đế Bá (vốn là truyện thật, không có
  // bản mẫu để "cứu lại"). Sửa triệt để bằng cách GỘP CẢ 2 vòng lặp thành
  // ĐÚNG 2 câu UPDATE DUY NHẤT (dùng unnest trên mảng), bất kể STORY_LIST có
  // bao nhiêu truyện — quay lại đúng tinh thần "tối đa vài câu lệnh" như khi
  // sửa bug gốc.
  const backdateSlugs: string[] = [];
  const backdateTimes: Date[] = [];
  const viewSlugs: string[] = [];
  const viewCounts: number[] = [];
  for (const slug of existingSlugs) {
    const mockIndex = STORY_LIST.findIndex((m) => m.slug === slug);
    if (mockIndex === -1) continue;
    const backdatedAt = new Date(Date.UTC(2024, 0, 1) - mockIndex * 1000);
    backdateSlugs.push(slug);
    backdateTimes.push(backdatedAt);
    // Bug fix (báo bởi người dùng): "lượt xem" từng bị hard-code hiển thị "0"
    // cho MỌI truyện đã đồng bộ vào DB (xem toStoryShape trước đây), nên các
    // truyện mẫu đã đồng bộ ở lượt chạy trước đang có view_count=0 thật trong
    // DB dù mockStories.ts có số liệu mẫu (vd "12,4k"). Backfill lại — nhưng
    // CHỈ khi còn đúng 0 (chưa có lượt xem thật nào cộng vào), để không bao
    // giờ đè lên lượt xem thật đã tích lũy từ khi hiển thị đúng trở lại.
    const seedViews = parseViewCountString(STORY_LIST[mockIndex].views);
    if (seedViews > 0) {
      viewSlugs.push(slug);
      viewCounts.push(seedViews);
    }
  }
  if (backdateSlugs.length > 0) {
    await db.query(
      `UPDATE stories s SET created_at = v.backdated_at, updated_at = v.backdated_at
       FROM unnest($1::text[], $2::timestamptz[]) AS v(slug, backdated_at)
       WHERE s.slug = v.slug AND s.updated_at = s.created_at AND s.created_at > v.backdated_at`,
      [backdateSlugs, backdateTimes],
    );
  }
  if (viewSlugs.length > 0) {
    await db.query(
      `UPDATE stories s SET view_count = v.seed_views
       FROM unnest($1::text[], $2::int[]) AS v(slug, seed_views)
       WHERE s.slug = v.slug AND s.view_count = 0`,
      [viewSlugs, viewCounts],
    );
  }

  if (pending.length === 0) return; // Không còn truyện mẫu nào cần chèn mới

  for (const mock of pending) {
    // Bug fix (báo bởi người dùng): mặc định "created_at/updated_at" của bảng
    // là now() — nên lần đồng bộ nào cũng khiến TOÀN BỘ truyện mẫu trông như
    // "vừa mới sửa/tạo", nhảy lên ĐẦU danh sách (sắp theo updated_at DESC) và
    // đẩy truyện Admin tự tạo/sửa thật (vd "Đế Bá") xuống dưới dù nó mới hơn
    // thật sự. Truyện mẫu vốn đã "có từ đầu" chứ không phải vừa tạo, nên gán
    // cho nó 1 mốc thời gian CŨ cố định (lùi dần theo thứ tự khai báo trong
    // STORY_LIST, để vẫn giữ đúng thứ tự tương đối giữa các truyện mẫu với
    // nhau) — nhờ vậy bất kỳ hành động Thêm/Sửa truyện thật nào của Admin
    // (luôn dùng now()) cũng chắc chắn mới hơn, lên đầu danh sách.
    const mockIndex = STORY_LIST.indexOf(mock);
    const backdatedAt = new Date(Date.UTC(2024, 0, 1) - mockIndex * 1000);

    await db.transaction(async (t) => {
      const storyId = randomUUID();
      const inserted = await t.query<{ id: string }>(
        `INSERT INTO stories (id, slug, title, author, genres, status, short_description, description, cover_url, cover_color, created_by, created_at, updated_at, view_count)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NULL,$11,$11,$12)
         ON CONFLICT (slug) DO NOTHING
         RETURNING id`,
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
          backdatedAt,
          parseViewCountString(mock.views), // Seed lượt xem ban đầu từ số liệu mẫu, thay vì bắt đầu lại từ 0
        ],
      );
      // ON CONFLICT DO NOTHING -> không RETURNING gì nếu 1 lượt gọi song song
      // khác vừa chèn xong đúng slug này trước ta -> bỏ qua, không chèn trùng chương.
      const rowId = inserted[0]?.id;
      if (!rowId) return;

      if (mock.chapterCount <= 0) return;
      // Gộp TOÀN BỘ chương của truyện này vào 1 câu INSERT duy nhất (nhiều
      // VALUES), thay vì 1 câu lệnh riêng cho từng chương.
      const values: string[] = [];
      const params: unknown[] = [];
      for (let i = 0; i < mock.chapterCount; i++) {
        const real = mock.chapters?.[i];
        const title = real?.title ?? mock.title;
        const content =
          real?.content ?? mock.firstChapterContent ?? `Đây là đoạn văn mẫu của truyện ${mock.title}, chương ${i + 1}.`;
        const base = params.length;
        values.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5})`);
        params.push(randomUUID(), rowId, i + 1, title, content);
      }
      await t.query(
        `INSERT INTO story_chapters (id, story_id, chapter_no, title, content) VALUES ${values.join(",")}`,
        params,
      );
    });
  }
}
