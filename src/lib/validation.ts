// ===== Kiểm tra dữ liệu đầu vào bằng thư viện zod =====
import { z } from "zod"; // zod: khai báo "khuôn" dữ liệu rồi tự kiểm tra
import { AppError } from "./errors"; // Lỗi 400 khi dữ liệu sai

// Đếm số byte của chuỗi UTF-8 (bcrypt chỉ xử lý tối đa 72 byte)
const byteLength = (s: string) => Buffer.byteLength(s, "utf8");

// Khuôn mật khẩu: >= 8 ký tự, <= 72 byte, có cả chữ và số
export const passwordSchema = z
  .string()
  // Tối thiểu 8 ký tự
  .min(8, "Mật khẩu tối thiểu 8 ký tự")
  // Tối đa 72 byte
  .refine((s) => byteLength(s) <= 72, "Mật khẩu tối đa 72 byte")
  // Phải có ít nhất một chữ cái và một chữ số
  .refine((s) => /[A-Za-z]/.test(s) && /\d/.test(s), "Mật khẩu phải có cả chữ và số");

// Khuôn dữ liệu đăng ký (U-01)
export const registerSchema = z.object({
  // Email: cắt khoảng trắng, đổi chữ thường, tối đa 254 ký tự, đúng định dạng email
  email: z.string().trim().toLowerCase().max(254).email("Email không hợp lệ"),
  username: z
    .string()
    .trim()
    // Username từ 3 đến 30 ký tự
    .min(3, "Username tối thiểu 3 ký tự")
    .max(30, "Username tối đa 30 ký tự")
    // Chỉ gồm chữ, số, dấu gạch dưới và dấu chấm
    .regex(/^[A-Za-z0-9_.]+$/, "Username chỉ gồm chữ, số, dấu _ và ."),
  // Tên hiển thị 1-50 ký tự
  displayName: z.string().trim().min(1, "Tên hiển thị bắt buộc").max(50),
  // Mật khẩu theo khuôn ở trên
  password: passwordSchema,
});

// Khuôn dữ liệu đăng nhập (U-02)
export const loginSchema = z.object({
  // identifier = email hoặc username
  identifier: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(200),
  // Ghi nhớ đăng nhập: không gửi thì mặc định false
  rememberMe: z.boolean().optional().default(false),
});

// Khuôn dữ liệu làm mới token
export const refreshSchema = z.object({ refreshToken: z.string().min(10).max(200) });
// Khuôn dữ liệu đổi mật khẩu (U-04)
export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1).max(200),
  // Mật khẩu mới phải đủ mạnh
  newPassword: passwordSchema,
});
// Khuôn dữ liệu yêu cầu quên mật khẩu (U-05, bước 1)
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).email("Email không hợp lệ"),
});
// Khuôn dữ liệu đặt lại mật khẩu (U-05, bước 2)
export const resetPasswordSchema = z.object({
  token: z.string().min(10).max(200),
  newPassword: passwordSchema,
});

// Khuôn dữ liệu Admin đổi vai trò (chỉ nhận USER hoặc ADMIN)
export const changeRoleSchema = z.object({
  role: z.enum(["USER", "ADMIN"]),
  // Lý do không bắt buộc, tối đa 500 ký tự
  reason: z.string().trim().max(500).optional(),
});
// Khuôn dữ liệu Admin khóa/mở khóa tài khoản
export const changeStatusSchema = z
  .object({ locked: z.boolean(), reason: z.string().trim().max(500).optional() })
  // Quy tắc thêm: khi khóa (locked = true) thì bắt buộc có lý do
  .refine((v) => !v.locked || !!v.reason, { message: "Phải ghi lý do khi khóa tài khoản", path: ["reason"] });

// ===== Schemas added for the "15 feature requests" batch (English: new code) =====

// Reading/listening progress upsert (features #3 and #6)
export const saveProgressSchema = z.object({
  kind: z.enum(["read", "listen"]),
  chapterNo: z.coerce.number().int().min(1),
  positionSeconds: z.coerce.number().min(0).optional(),
  scrollFraction: z.coerce.number().min(0).max(1).optional(),
  voice: z.string().trim().max(50).optional(),
});

// A story-detail comment (feature #4) or a community-post comment (feature #12)
export const commentSchema = z.object({
  content: z.string().trim().min(1, "Bình luận không được để trống").max(2000, "Bình luận quá dài"),
  // Sao đánh giá đi kèm bình luận (1-5), không bắt buộc — bỏ trống nghĩa là
  // chỉ bình luận, không chấm điểm cho truyện.
  rating: z.number().int().min(1).max(5).optional(),
});

// Admin "Thêm truyện" form: 1 truyện mới kèm (ít nhất) 1 chương. Chương là
// mảng động (admin có thể bấm "+ Thêm chương" để mở rộng tuỳ ý trên form).
export const chapterInputSchema = z.object({
  title: z.string().trim().min(1, "Tên chương không được để trống").max(200, "Tên chương quá dài"),
  content: z.string().trim().min(1, "Nội dung chương không được để trống").max(200000, "Nội dung chương quá dài"),
});

export const createStorySchema = z.object({
  title: z.string().trim().min(1, "Tên truyện không được để trống").max(200, "Tên truyện quá dài"),
  author: z.string().trim().min(1, "Tên tác giả không được để trống").max(120, "Tên tác giả quá dài"),
  // Thể loại: gửi lên dạng chuỗi "A, B, C" từ form, tách ra thành mảng ở controller
  genres: z.array(z.string().trim().min(1)).max(10, "Tối đa 10 thể loại").default([]),
  status: z.enum(["Đang ra", "Hoàn thành", "Tạm ngưng"]).default("Đang ra"),
  shortDescription: z.string().trim().max(400, "Mô tả ngắn quá dài").default(""),
  description: z.string().trim().max(5000, "Mô tả quá dài").default(""),
  coverUrl: z.string().trim().max(500).optional(),
  chapters: z.array(chapterInputSchema).min(1, "Phải có ít nhất 1 chương").max(500, "Quá nhiều chương"),
});

// Creating a community post (feature #12)
export const createPostSchema = z.object({
  content: z.string().trim().min(1, "Bài viết không được để trống").max(5000, "Bài viết quá dài"),
  imageUrl: z.string().trim().max(500).optional(),
  // User-requested: gắn thẻ truyện/tác giả/thể loại khi đăng bài (dropdown) —
  // đều tùy chọn, bài viết không nhất thiết phải nói về 1 truyện cụ thể.
  storySlug: z.string().trim().max(200).optional(),
  storyTitle: z.string().trim().max(200).optional(),
  storyAuthor: z.string().trim().max(120).optional(),
  genre: z.string().trim().max(60).optional(),
});

// Admin approve/reject decision on a pending community post (feature #12)
export const moderatePostSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

// Kicking off background audio pre-generation for upcoming chapters (feature #8)
export const pregenerateAudioSchema = z.object({
  voiceId: z.string().trim().min(1).max(50),
  afterChapter: z.coerce.number().int().min(1),
  phase: z.enum(["first", "second"]),
});

// Trình duyệt (trang /listen) tự phát hiện 1 chương vừa tạo audio ngầm xong,
// báo cho server tạo thông báo chuông cho người dùng hiện tại.
export const audioReadyNotifySchema = z.object({
  chapterNo: z.coerce.number().int().min(1),
  voiceId: z.string().trim().min(1).max(50),
});

// Khuôn tham số truy vấn danh sách người dùng (?q=&role=&status=&page=&pageSize=)
export const listUsersQuerySchema = z.object({
  // Từ khóa tìm kiếm
  q: z.string().trim().max(100).optional(),
  // Lọc theo vai trò
  role: z.enum(["USER", "ADMIN"]).optional(),
  // Lọc theo trạng thái: đang hoạt động hoặc bị khóa
  status: z.enum(["active", "locked"]).optional(),
  // Số trang (query string luôn là chuỗi nên dùng coerce để đổi sang số), mặc định 1
  page: z.coerce.number().int().min(1).default(1),
  // Số dòng mỗi trang, tối đa 100, mặc định 20
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// Kiểm tra dữ liệu theo một khuôn; đúng thì trả dữ liệu đã làm sạch, sai thì ném lỗi 400
export function validateData<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  // safeParse không ném lỗi mà trả kết quả thành công/thất bại
  const r = schema.safeParse(data);
  // Dữ liệu sai
  if (!r.success) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Dữ liệu không hợp lệ",
      // Danh sách lỗi theo từng field: { field, message }
      r.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    );
  }
  // Dữ liệu đúng: trả bản đã chuẩn hóa (vd email đã chữ thường)
  return r.data;
}
