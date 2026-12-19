# Truyện AI – Backend Authentication & Authorization (Next.js)

Chỉ gồm các chức năng: **U-01 Register, U-02 Login, U-03 Logout, U-04 Change Password, U-05 Reset Password, AD-14 Role-based Authorization** và phần **phân quyền vai trò / khóa tài khoản của AD-06**.

**Mô hình actor:** chỉ có 2 vai trò trong hệ thống là `USER` (người dùng đã đăng ký) và `ADMIN`. Người chưa đăng nhập không phải actor, chỉ gọi được API công khai (đăng ký, đăng nhập, quên/đặt lại mật khẩu).

**Quy ước đặt tên (đã cập nhật sau đợt refactor MVC):** toàn bộ tên file, biến, hàm, type, URL route đều bằng **tiếng Anh**, camelCase/PascalCase chuẩn (vd `register`, `login`, `withAuth`, `AccountPage`). Chỉ nội dung hiển thị cho người dùng cuối (label, placeholder, thông báo trong JSX) vẫn giữ **tiếng Việt** vì người dùng của app là người Việt. Riêng `GET/POST/PATCH` của Next.js Route Handler bắt buộc giữ nguyên theo chuẩn Next.js.

Stack: Next.js (App Router, Route Handlers) · TypeScript · PostgreSQL (pg) · JWT (jose, HS256) · bcryptjs · zod · Vitest · Postman/newman.

## Chạy nhanh
```bash
npm install
docker compose up -d           # bật PostgreSQL local (port 5432, DB truyenai) - hoặc dùng Neon/Supabase
cp .env.example .env.local     # đổi JWT_SECRET, kiểm tra DATABASE_URL
npm run seed:admin             # tạo tài khoản Admin đầu tiên (admin@truyenai.local / Admin12345)
npm run dev                    # http://localhost:3000
```
> Next.js tự đọc `.env.local`; script `seed:admin` đọc biến từ môi trường, nên nếu dùng file env hãy chạy `set -a; source .env.local; set +a` trước, hoặc truyền biến trực tiếp.

## Cơ sở dữ liệu (PostgreSQL)
- Cấu hình bằng biến `DATABASE_URL` (vd `postgres://postgres:postgres@localhost:5432/truyenai`). Bảng được **tự tạo** ở lần kết nối đầu tiên (`src/lib/db.ts`).
- Dùng DB đám mây (Neon, Supabase, RDS...): dán chuỗi kết nối của nhà cung cấp, thường kèm `?sslmode=require`.
- Xem dữ liệu: `docker exec -it truyenai-postgres psql -U postgres -d truyenai -c "select username,role,is_locked from users;"` hoặc dùng pgAdmin / DBeaver / TablePlus với cùng chuỗi kết nối.
- Các bảng: `users`, `sessions`, `password_reset_tokens`, `admin_audit_logs` (kiểu UUID / TIMESTAMPTZ / BOOLEAN / JSONB; email và username unique không phân biệt hoa thường qua index `lower()`).

## Test
```bash
npm test                       # 75 unit/integration test (Vitest, gọi trực tiếp route handler) - mặc định chạy trên PGlite (Postgres trong bộ nhớ, không cần cài gì)
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/truyenai_test npm test   # chạy test trên Postgres thật (DB test sẽ bị xóa sạch dữ liệu!)
npm run typecheck && npm run build
```
Postman: import `postman/truyen-ai-auth.postman_collection.json` + `postman/local.postman_environment.json`, chạy **Collection Runner theo thứ tự** (42 request, 71 assertion).
Cần chạy server bằng `npm run dev` (hoặc đặt `EXPOSE_DEV_TOKENS=true` khi `NODE_ENV` ≠ production) để API forgot-password trả `devResetToken` thay cho email thật. CLI: `npm run test:postman`.

## Thiết kế xác thực
| Thành phần | Chi tiết |
|---|---|
| Access token | JWT HS256, 15 phút, claims `sub`, `sid`, `role`; gửi qua `Authorization: Bearer` |
| Phiên (session) | Bảng `sessions`; logout / khóa tài khoản / đổi–reset mật khẩu thu hồi phiên → token bị vô hiệu ngay |
| Remember me | Refresh token ngẫu nhiên 30 ngày, chỉ lưu SHA-256, xoay vòng mỗi lần dùng |
| Mật khẩu | bcrypt; tối thiểu 8 ký tự, có chữ + số, tối đa 72 byte |
| Reset password | Token 30 phút, dùng 1 lần, chỉ lưu hash; không lộ email có tồn tại hay không |
| Phân quyền | Vai trò **lấy từ DB mỗi request** (không tin claim) → đổi quyền / khóa có hiệu lực tức thì |

## API
| Method | Endpoint | Vai trò |
|---|---|---|
| POST | `/api/auth/register` | Công khai |
| POST | `/api/auth/login` | Công khai |
| POST | `/api/auth/refresh` | Công khai (cần refresh token) |
| POST | `/api/auth/logout` | User, Admin |
| GET | `/api/auth/me` | User, Admin |
| POST | `/api/auth/change-password` | User, Admin |
| POST | `/api/auth/forgot-password` | Công khai |
| POST | `/api/auth/reset-password` | Công khai |
| GET | `/api/admin/users?q=&role=&status=&page=&pageSize=` | Admin |
| GET | `/api/admin/users/:id` | Admin |
| PATCH | `/api/admin/users/:id/role` `{role, reason?}` | Admin |
| PATCH | `/api/admin/users/:id/status` `{locked, reason}` | Admin |

Lỗi trả dạng `{ "error": { "code", "message", "details?" } }` với mã 400/401/403/404/409.

## Kiến trúc MVC (sau đợt refactor)

Dự án được tổ chức lại theo mô hình MVC để dễ đọc/kiểm soát:

| Lớp | Thư mục | Vai trò |
|---|---|---|
| **Model** | `src/lib/` | `db.ts` (kết nối Postgres), `repositories/*` (truy vấn SQL), `services/*` (logic nghiệp vụ), `guard.ts`/`rbac.ts` (xác thực & phân quyền), `tokens.ts`, `password.ts`, `mailer.ts`, `validation.ts` (zod schema), `clientAuth.ts` (hook phía client), `mockStories.ts` (dữ liệu mẫu) |
| **Controller** | `src/controllers/` | Mỗi file (`authController.ts`, `adminUserController.ts`, `favoritesController.ts`, `historyController.ts`, `storySocialController.ts`, `communityController.ts`, `adminCommunityController.ts`, `notificationController.ts`, `audioController.ts`) nhận request, gọi Model, trả Response. Mỗi `route.ts` trong `src/app/api/**` chỉ còn 1-2 dòng gọi hàm controller tương ứng qua `withAuth(...)` (route cần đăng nhập) hoặc `publicRoute(...)` (route công khai) |
| **View** | `src/app/**/page.tsx` + `src/app/_components/*` | Giao diện React (Client Components), chỉ gọi fetch tới API, không chứa logic nghiệp vụ |

Dùng bảo vệ cho API mới (các chức năng sau này):
```ts
import { withAuth } from "@/lib/guard";
import { requireOwnerOrAdmin } from "@/lib/guard";
export const DELETE = withAuth<{ id: string }>(async (req, { auth, params }) => {
  // requireOwnerOrAdmin(auth, post.authorId);
  ...
}, { roles: ["USER", "ADMIN"] });
```

## Danh sách route (đã đổi sang tiếng Anh)

| Route cũ | Route mới |
|---|---|
| `/dang-ky` | `/register` |
| `/doc/:slug` | `/read/:slug` |
| `/nghe/:slug` | `/listen/:slug` |
| `/truyen`, `/truyen/:slug` | `/stories`, `/stories/:slug` |
| `/cong-dong` | `/community` |
| `/thu-vien` | `/library` |
| `/tai-khoan` | `/account` |
| `/the-loai` | `/genres` |
| `/admin/*` (users, logs, chapters, genres, stories, community, audio) | giữ nguyên dưới `/admin/*`, chỉ các tham số/identifier con bên trong đã dịch |

Query param cũng đã đổi: `?chuong=` → `?chapter=`, `?the-loai=` → `?genres=`.

## Ghi chú / giới hạn
- Test trên Postgres thật sẽ `TRUNCATE` mọi bảng: tuyệt đối dùng một DB riêng (vd `truyenai_test`), không dùng DB dev/production.
- `src/lib/mailer.ts` là mailer giả lập (log + outbox); gắn SMTP/Resend khi triển khai thật.
- Chưa có rate-limit / chống brute-force đăng nhập; nên bổ sung trước khi public.
- Admin không thể tự đổi vai trò / tự khóa chính mình (tránh mất quyền quản trị).
