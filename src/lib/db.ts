// ===== Kết nối cơ sở dữ liệu PostgreSQL và tạo bảng =====
// Dùng thư viện "pg" cho Postgres thật (dev/production).
// Khi chạy test, DATABASE_URL = "pglite://memory" -> dùng PGlite (Postgres chạy trong bộ nhớ, không cần cài đặt).
import { Pool, type PoolClient } from "pg"; // Thư viện kết nối PostgreSQL
import { getConfig } from "./config"; // Lấy chuỗi kết nối

// Giao diện chung mà mọi repository dùng, không phụ thuộc đang chạy Postgres thật hay PGlite
export interface Database {
  // Chạy 1 câu SQL có tham số ($1, $2...) và trả về mảng các dòng kết quả
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  // Chạy nhiều câu SQL liền nhau (không tham số), dùng để tạo bảng
  execMany(sql: string): Promise<void>;
  // Chạy một nhóm thao tác trong 1 transaction: hoặc tất cả thành công, hoặc tất cả bị hủy
  transaction<T>(fn: (tx: Database) => Promise<T>): Promise<T>;
  // Đóng kết nối
  close(): Promise<void>;
}

// Câu lệnh SQL tạo các bảng (IF NOT EXISTS: đã có thì bỏ qua)
const SCHEMA = `
-- Bảng người dùng
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY,                                  -- ID dạng UUID
  email         TEXT NOT NULL,                                     -- Email (luôn lưu chữ thường)
  username      TEXT NOT NULL,                                     -- Tên đăng nhập
  display_name  TEXT NOT NULL,                                     -- Tên hiển thị
  password_hash TEXT NOT NULL,                                     -- Mật khẩu đã băm (không lưu mật khẩu gốc)
  role          TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER','ADMIN')), -- Vai trò, chỉ USER/ADMIN
  is_locked     BOOLEAN NOT NULL DEFAULT FALSE,                    -- TRUE = tài khoản đang bị khóa
  locked_reason TEXT,                                              -- Lý do khóa
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),                -- Thời điểm tạo
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()                 -- Thời điểm cập nhật gần nhất
);
-- Email và username duy nhất, KHÔNG phân biệt hoa thường (so sánh qua lower())
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users (lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username ON users (lower(username));

-- Bảng phiên đăng nhập (mỗi lần đăng nhập = 1 phiên)
CREATE TABLE IF NOT EXISTS sessions (
  id                 UUID PRIMARY KEY,
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- Phiên của ai (xóa user thì xóa phiên)
  refresh_token_hash TEXT UNIQUE,                                  -- Hash refresh token (chỉ có khi chọn Ghi nhớ đăng nhập)
  refresh_expires_at TIMESTAMPTZ,                                  -- Hạn của refresh token
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at         TIMESTAMPTZ                                   -- Có giá trị = phiên đã bị thu hồi
);
-- Index giúp tìm nhanh các phiên theo user
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- Bảng token đặt lại mật khẩu
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,                                 -- Hash của token (không lưu token gốc)
  expires_at TIMESTAMPTZ NOT NULL,                                 -- Hạn dùng
  used_at    TIMESTAMPTZ,                                          -- Có giá trị = token đã dùng rồi
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bảng nhật ký thao tác của Admin
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  stt         BIGINT GENERATED ALWAYS AS IDENTITY,                 -- Số thứ tự tăng dần, dùng để sắp xếp đúng thứ tự ghi
  id          UUID PRIMARY KEY,
  admin_id    UUID NOT NULL REFERENCES users(id),                  -- Admin nào thực hiện
  action      TEXT NOT NULL,                                       -- Hành động (vd USER_LOCKED)
  target_type TEXT NOT NULL,                                       -- Loại đối tượng bị tác động (vd user)
  target_id   TEXT NOT NULL,                                       -- ID đối tượng bị tác động
  reason      TEXT,                                                -- Lý do
  metadata    JSONB,                                               -- Thông tin thêm dạng JSON
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bảng metadata audio do AI đọc (audio-service NestJS ghi vào đây).
-- CHỈ lưu đường dẫn/metadata ở đây — file âm thanh thật nằm trên Cloudflare R2 (object storage),
-- không lưu dữ liệu nhị phân (BLOB) trong Postgres (lý do: xem phần giải thích gửi kèm).
CREATE TABLE IF NOT EXISTS audio_chapters (
  id                UUID PRIMARY KEY,
  text_hash         TEXT NOT NULL,                                   -- SHA-256("voice::text"), dùng làm khóa cache
  voice             TEXT NOT NULL,                                   -- Mã giọng đọc (vd "banmai" của FPT.AI)
  provider          TEXT NOT NULL DEFAULT 'fpt.ai',                  -- Nhà cung cấp AI đã tạo ra audio này
  storage_key       TEXT NOT NULL,                                   -- Đường dẫn (object key) trong bucket R2
  public_url        TEXT NOT NULL,                                   -- URL công khai để phát/tải trực tiếp
  duration_seconds  INTEGER,                                         -- Thời lượng audio (giây), ước tính hoặc đo thật
  size_bytes        INTEGER,                                         -- Dung lượng file (byte)
  status            TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('ready','failed')), -- Trạng thái tạo audio
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Một cặp (văn bản, giọng đọc) chỉ cần tạo audio 1 lần -> tra theo cặp này để tái sử dụng (cache)
CREATE UNIQUE INDEX IF NOT EXISTS uq_audio_chapters_hash_voice ON audio_chapters (text_hash, voice);

-- ===================================================================
-- Tables below were added for the "15 feature requests" batch. Story
-- content itself still lives in src/lib/mockStories.ts (not a DB table),
-- so these reference a story by its slug (TEXT) rather than a foreign key.
-- ===================================================================

-- Feature #10 (library/favorites): which stories a user has bookmarked
CREATE TABLE IF NOT EXISTS favorites (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  story_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- One user can only favorite a given story once
CREATE UNIQUE INDEX IF NOT EXISTS uq_favorites_user_story ON favorites (user_id, story_slug);

-- Feature #3 + #6: remembers exactly where a user left off, per story and per
-- kind (reading vs listening), so it survives reload / re-login / another device.
-- kind='listen' also stores which voice + the audio playback position so
-- switching voices (feature #6) can resume at the same spot.
CREATE TABLE IF NOT EXISTS reading_progress (
  id               UUID PRIMARY KEY,
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  story_slug       TEXT NOT NULL,
  kind             TEXT NOT NULL CHECK (kind IN ('read','listen')),
  chapter_no       INTEGER NOT NULL DEFAULT 1,
  position_seconds NUMERIC NOT NULL DEFAULT 0,     -- Only meaningful for kind='listen'
  voice            TEXT,                           -- Last voice used, for kind='listen'
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- One progress row per (user, story, kind) — upserted on every update
CREATE UNIQUE INDEX IF NOT EXISTS uq_reading_progress_user_story_kind ON reading_progress (user_id, story_slug, kind);
-- User-requested: giữ vị trí đọc NGAY TẠI CHỖ (không chỉ số chương) để F5/mở
-- lại trang không bị nhảy về đầu (header). Lưu theo TỶ LỆ đã cuộn (0.0–1.0)
-- thay vì số pixel tuyệt đối — không bị lệch khi đổi cỡ chữ hoặc kích thước
-- màn hình giữa các lần đọc. Chỉ dùng cho kind='read'.
ALTER TABLE reading_progress ADD COLUMN IF NOT EXISTS scroll_fraction DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Feature #4: likes on a story's detail page (not to be confused with post_likes below)
CREATE TABLE IF NOT EXISTS story_likes (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  story_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_story_likes_user_story ON story_likes (user_id, story_slug);

-- Feature #4: comments on a story's detail page.
-- "rating" (feature #new: star rating alongside a comment) is optional —
-- NULL means the commenter left a comment without rating the story.
-- A story's displayed average ★ is computed live from these ratings
-- (see storyComments.getStoryRatingSummary) instead of a static number.
CREATE TABLE IF NOT EXISTS story_comments (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  story_slug TEXT NOT NULL,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_story_comments_story ON story_comments (story_slug, created_at);
-- "rating" was added after story_comments already existed on running databases.
-- "CREATE TABLE IF NOT EXISTS" above is a no-op on those — it never adds new
-- columns to an existing table — so the column is added here explicitly with
-- its own "IF NOT EXISTS", which Postgres does support on ADD COLUMN. Without
-- this, inserting a comment on an older database fails with "column rating
-- does not exist" (500), which the comment form showed as an endless spinner.
ALTER TABLE story_comments ADD COLUMN IF NOT EXISTS rating SMALLINT CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5));

-- Feature #12: community feed posts, now backed by a real shared table instead
-- of per-browser mock state, so every user and the admin see the same feed.
-- image_url is only populated after the user uploads an image; the whole post
-- (text + image) stays hidden from the public feed until an admin approves it.
CREATE TABLE IF NOT EXISTS posts (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  image_url  TEXT,
  status     TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_posts_status_created ON posts (status, created_at DESC);
-- User-requested: cho người đăng bài gắn thẻ truyện/tác giả/thể loại đang nói
-- tới (dropdown ở form đăng bài), để trang Cộng đồng lọc được theo đúng các
-- tiêu chí này. Đều có thể để trống (bài không nhất thiết phải gắn truyện).
ALTER TABLE posts ADD COLUMN IF NOT EXISTS story_slug TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS story_title TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS story_author TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS genre TEXT;
CREATE INDEX IF NOT EXISTS idx_posts_genre ON posts (genre);
CREATE INDEX IF NOT EXISTS idx_posts_story_author ON posts (story_author);

-- Feature #12: comments on a community post
CREATE TABLE IF NOT EXISTS post_comments (
  id         UUID PRIMARY KEY,
  post_id    UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_post_comments_post ON post_comments (post_id, created_at);

-- Feature #12: likes on a community post
CREATE TABLE IF NOT EXISTS post_likes (
  id         UUID PRIMARY KEY,
  post_id    UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_post_likes_post_user ON post_likes (post_id, user_id);

-- Feature #10: in-app notifications (e.g. "your post was approved", "X liked
-- your story"), with per-item delete support
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,            -- e.g. 'post_approved' | 'post_rejected' | 'story_comment' | 'story_like'
  message    TEXT NOT NULL,
  link       TEXT,                     -- Optional in-app link to navigate to
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications (user_id, created_at DESC);

-- Truyện do Admin thêm qua trang "Quản lý truyện" (khác với truyện mẫu tĩnh
-- trong src/lib/mockStories.ts). Có bảng thật từ đây để Admin có thể thêm
-- truyện mới (kèm ảnh bìa + nhiều chương) và dữ liệu được lưu lại lâu dài.
CREATE TABLE IF NOT EXISTS stories (
  id                UUID PRIMARY KEY,
  slug              TEXT NOT NULL,
  title             TEXT NOT NULL,
  author            TEXT NOT NULL,
  genres            TEXT[] NOT NULL DEFAULT '{}',          -- Danh sách thể loại
  status            TEXT NOT NULL DEFAULT 'Đang ra' CHECK (status IN ('Đang ra','Hoàn thành','Tạm ngưng')),
  short_description TEXT NOT NULL DEFAULT '',
  description       TEXT NOT NULL DEFAULT '',
  cover_url         TEXT,                                   -- URL ảnh bìa (null = dùng màu nền giả lập)
  cover_color       TEXT NOT NULL DEFAULT '#a5b4fc',         -- Màu nền dự phòng khi chưa có ảnh bìa
  created_by        UUID REFERENCES users(id) ON DELETE SET NULL, -- Admin nào đã thêm truyện này
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_stories_slug ON stories (slug);
-- Admin "Ẩn" 1 truyện: vẫn còn trong bảng (giữ nguyên chương/bình luận/lượt
-- thích...) nhưng biến mất khỏi mọi API công khai (GET /api/stories,
-- GET /api/stories/:slug) — chỉ Admin còn thấy được ở trang Quản lý truyện.
ALTER TABLE stories ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN NOT NULL DEFAULT FALSE;
-- User-requested: lượt xem phải THỰC SỰ tăng theo lượt người dùng xem truyện
-- (trước đây "views" chỉ là chuỗi tĩnh trong mockStories.ts, không bao giờ
-- đổi — và tệ hơn, 1 khi truyện được đồng bộ vào DB thì bị hard-code hiển thị
-- "0" vĩnh viễn). Giờ lưu số đếm thật ở đây, tăng dần qua
-- POST /api/stories/:slug/view mỗi lần người đọc mở trang chi tiết truyện.
ALTER TABLE stories ADD COLUMN IF NOT EXISTS view_count BIGINT NOT NULL DEFAULT 0;

-- Các chương của 1 truyện trong bảng "stories" ở trên (sắp theo chapter_no)
CREATE TABLE IF NOT EXISTS story_chapters (
  id          UUID PRIMARY KEY,
  story_id    UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  chapter_no  INTEGER NOT NULL,       -- Thứ tự chương: 1, 2, 3...
  title       TEXT NOT NULL,
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_story_chapters_story_no ON story_chapters (story_id, chapter_no);
`;

// ----- Cài đặt cho Postgres thật (thư viện pg) -----
class PgDatabase implements Database {
  // connection là cả Pool (dùng chung nhiều kết nối) hoặc 1 PoolClient (kết nối riêng trong transaction)
  constructor(private connection: Pool | PoolClient, private inTransaction = false) {}

  async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    // Gửi câu SQL kèm tham số lên Postgres (tham số truyền riêng nên không bị SQL injection)
    const r = await this.connection.query(sql, params);
    // Chỉ lấy phần các dòng kết quả
    return r.rows as T[];
  }

  async execMany(sql: string): Promise<void> {
    // Không truyền tham số nên Postgres cho phép chạy nhiều câu một lúc
    await this.connection.query(sql);
  }

  async transaction<T>(fn: (tx: Database) => Promise<T>): Promise<T> {
    // Không hỗ trợ transaction lồng nhau để code đơn giản
    if (this.inTransaction) throw new Error("Không hỗ trợ transaction lồng nhau");
    // Mượn riêng 1 kết nối từ pool (mọi lệnh trong transaction phải đi cùng 1 kết nối)
    const client = await (this.connection as Pool).connect();
    try {
      // Bắt đầu transaction
      await client.query("BEGIN");
      // Chạy các thao tác, truyền vào đối tượng dùng kết nối riêng này
      const txResult = await fn(new PgDatabase(client, true));
      // Thành công hết -> lưu lại
      await client.query("COMMIT");
      return txResult;
    } catch (e) {
      // Có lỗi -> hủy toàn bộ thay đổi của transaction
      await client.query("ROLLBACK");
      throw e;
    } finally {
      // Dù thành công hay lỗi đều trả kết nối về pool
      client.release();
    }
  }

  async close(): Promise<void> {
    // Đóng cả pool (chỉ đóng được khi đang giữ Pool, không phải client của transaction)
    if (!this.inTransaction) await (this.connection as Pool).end();
  }
}

// ----- Cài đặt cho PGlite (Postgres trong bộ nhớ, chỉ dùng khi test) -----
// Giao diện tối thiểu của PGlite mà ta cần (tránh phụ thuộc kiểu của thư viện)
interface PgliteCompatible {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
  exec(sql: string): Promise<unknown>;
}
class PgliteDatabase implements Database {
  constructor(
    private pg: PgliteCompatible, // Đối tượng PGlite (hoặc transaction của nó)
    private closeFn: () => Promise<void>, // Hàm đóng DB
    private inTransaction = false,
  ) {}

  async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    // Chạy câu SQL và lấy các dòng
    const r = await this.pg.query(sql, params);
    return r.rows as T[];
  }

  async execMany(sql: string): Promise<void> {
    // exec cho phép nhiều câu SQL
    await this.pg.exec(sql);
  }

  async transaction<T>(fn: (tx: Database) => Promise<T>): Promise<T> {
    if (this.inTransaction) throw new Error("Không hỗ trợ transaction lồng nhau");
    // PGlite có sẵn hàm transaction: tự COMMIT khi xong, tự ROLLBACK khi lỗi
    const goc = this.pg as unknown as { transaction<R>(cb: (tx: PgliteCompatible) => Promise<R>): Promise<R> };
    return goc.transaction((tx) => fn(new PgliteDatabase(tx, this.closeFn, true)));
  }

  async close(): Promise<void> {
    await this.closeFn();
  }
}

// Lưu "lời hứa" kết nối vào biến toàn cục để Next.js tải lại code (hot reload) không mở thêm kết nối mới
const g = globalThis as unknown as { __truyenAiDb?: Promise<Database> };

// Tạo kết nối mới theo DATABASE_URL, rồi tạo bảng nếu chưa có
async function initialize(): Promise<Database> {
  const url = getConfig().databaseUrl;
  let db: Database;
  if (url.startsWith("pglite://")) {
    // Chế độ test: nạp PGlite khi cần (import động nên production không phải cài thư viện này)
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    // Chờ PGlite khởi động xong
    await pg.waitReady;
    db = new PgliteDatabase(pg as unknown as PgliteCompatible, () => pg.close());
  } else {
    // Chế độ thật: tạo pool kết nối tới PostgreSQL
    db = new PgDatabase(new Pool({ connectionString: url }));
  }
  // Tạo bảng (đã có thì bỏ qua)
  await db.execMany(SCHEMA);
  return db;
}

// Lấy kết nối DB (tạo ở lần gọi đầu tiên, sau đó dùng lại)
export function getDatabase(): Promise<Database> {
  // Chưa có thì tạo; nếu khởi tạo lỗi thì bỏ cache để lần sau thử lại
  g.__truyenAiDb ??= initialize().catch((e) => {
    g.__truyenAiDb = undefined;
    throw e;
  });
  return g.__truyenAiDb;
}

// Đóng kết nối (dùng khi script chạy xong, nếu không tiến trình sẽ không thoát)
export async function closeDatabase() {
  // Không có kết nối thì thôi
  if (!g.__truyenAiDb) return;
  const db = await g.__truyenAiDb;
  g.__truyenAiDb = undefined;
  await db.close();
}

/** Dùng trong test: đưa DB về trạng thái trống để mỗi test độc lập. */
export async function resetDatabase() {
  // Chặn dùng nhầm ngoài môi trường test (lệnh này xóa sạch dữ liệu!)
  if (process.env.NODE_ENV !== "test") throw new Error("resetDatabase chỉ được dùng khi test");
  // Giữ nguyên kết nối (tạo lại PGlite mỗi test rất chậm), chỉ xóa sạch dữ liệu các bảng (CASCADE xử lý khóa ngoại)
  const db = await getDatabase();
  await db.execMany(
    `TRUNCATE users, sessions, password_reset_tokens, admin_audit_logs, audio_chapters,
              favorites, reading_progress, story_likes, story_comments,
              posts, post_comments, post_likes, notifications
     RESTART IDENTITY CASCADE`,
  );
}

// Chọn kết nối để chạy lệnh: nếu đang trong transaction thì dùng kết nối của transaction, không thì dùng kết nối chung
export async function pickConnection(db?: Database): Promise<Database> {
  return db ?? (await getDatabase());
}

// Kiểm tra chuỗi có đúng định dạng UUID không (cột kiểu UUID mà truyền chuỗi sai định dạng thì Postgres báo lỗi, nên kiểm tra trước)
export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
