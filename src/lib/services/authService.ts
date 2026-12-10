// ===== Dịch vụ xác thực: chứa luật nghiệp vụ đăng ký / đăng nhập / đăng xuất / mật khẩu =====
import { layCauHinh } from "../config"; // Cấu hình (thời hạn token...)
import { layCoSoDuLieu } from "../db"; // Lấy kết nối để mở transaction (giaoDich)
import { AppError, loiXungDot, loiKhongDuQuyen, loiChuaXacThuc } from "../errors"; // Các lỗi nghiệp vụ
import { guiEmailDatLaiMatKhau } from "../mailer"; // Gửi email
import { gaTonThoiGianKiemTra, bamMatKhau, kiemTraMatKhau } from "../password"; // Băm / kiểm tra mật khẩu
import * as resetRepo from "../repositories/resetTokens"; // Bảng token đặt lại mật khẩu
import * as sessions from "../repositories/sessions"; // Bảng phiên đăng nhập
import * as users from "../repositories/users"; // Bảng người dùng
import { taoTokenNgauNhien, bamSha256, kyTokenTruyCap } from "../tokens"; // Tạo / băm token

// Kết quả trả về sau khi đăng ký / đăng nhập / làm mới token
export interface AuthResult {
  user: users.PublicUser; // Thông tin người dùng (không có mật khẩu)
  accessToken: string; // Token dùng để gọi API
  tokenType: "Bearer"; // Kiểu token (gửi trong header Authorization: Bearer ...)
  expiresIn: number; // Access token sống bao nhiêu giây
  refreshToken?: string; // Chỉ có khi chọn Ghi nhớ đăng nhập
  /** Gợi ý điều hướng cho client: Admin -> Dashboard, còn lại -> trang chủ. */
  redirectTo: string;
}

// Hàm nội bộ: tạo phiên mới + access token (+ refresh token nếu remember = true)
async function capPhienDangNhap(user: users.UserRow, remember: boolean): Promise<AuthResult> {
  const cfg = layCauHinh();
  // Refresh token gốc (chỉ gửi cho client, không lưu vào DB)
  let refreshToken: string | undefined;
  // Thông tin refresh để lưu DB: chỉ lưu hash + hạn dùng
  let refreshInfo: { hash: string; expiresAt: Date } | undefined;
  if (remember) {
    // Sinh refresh token ngẫu nhiên
    refreshToken = taoTokenNgauNhien();
    // Lưu hash của nó và thời điểm hết hạn
    refreshInfo = { hash: bamSha256(refreshToken), expiresAt: new Date(Date.now() + cfg.refreshTtlSeconds * 1000) };
  }
  // Tạo phiên đăng nhập trong DB
  const session = await sessions.taoPhienDangNhap(user.id, refreshInfo);
  // Ký access token chứa ID user, ID phiên và vai trò
  const accessToken = await kyTokenTruyCap({ sub: user.id, sid: session.id, role: user.role });
  return {
    user: users.chuyenSangNguoiDungCongKhai(user),
    accessToken,
    tokenType: "Bearer",
    expiresIn: cfg.accessTtlSeconds,
    // Chỉ thêm field refreshToken khi có
    ...(refreshToken ? { refreshToken } : {}),
    // Admin -> trang Dashboard, User -> trang chủ
    redirectTo: user.role === "ADMIN" ? "/admin/dashboard" : "/",
  };
}

/** U-01 Register */
// Đăng ký tài khoản mới (vai trò luôn là USER) rồi tự động đăng nhập
export async function dangKy(i: { email: string; username: string; displayName: string; password: string }) {
  // Email đã có người dùng -> 409
  if (await users.timTheoEmail(i.email)) throw loiXungDot("EMAIL_TAKEN", "Email đã được sử dụng");
  // Username đã có người dùng -> 409
  if (await users.timTheoTenDangNhap(i.username)) throw loiXungDot("USERNAME_TAKEN", "Username đã được sử dụng");
  // Băm mật khẩu trước khi lưu
  const passwordHash = await bamMatKhau(i.password);
  let user: users.UserRow;
  try {
    // role luôn là USER, không bao giờ nhận từ client
    user = await users.taoNguoiDung({ ...i, passwordHash, role: "USER" });
  } catch (e) {
    // Hai người đăng ký cùng lúc: Postgres báo vi phạm UNIQUE (mã lỗi 23505) dù bước kiểm tra ở trên đã qua -> trả 409
    if ((e as { code?: string }).code === "23505") throw loiXungDot("ALREADY_EXISTS", "Email hoặc username đã tồn tại");
    // Lỗi khác thì ném tiếp
    throw e;
  }
  return capPhienDangNhap(user, false); // tự động đăng nhập
}

/** U-02 Login */
// Đăng nhập bằng email hoặc username + mật khẩu
export async function dangNhap(i: { identifier: string; password: string; rememberMe: boolean }) {
  // Tìm user theo email/username (đổi chữ thường vì email lưu chữ thường)
  const user = await users.timTheoDinhDanh(i.identifier.toLowerCase());
  if (!user) {
    // Không có user: vẫn chạy một phép băm giả để thời gian phản hồi giống khi sai mật khẩu
    await gaTonThoiGianKiemTra(i.password);
    // Thông báo chung chung, không cho biết tài khoản có tồn tại hay không
    throw loiChuaXacThuc("INVALID_CREDENTIALS", "Email/username hoặc mật khẩu không đúng");
  }
  // Sai mật khẩu -> cùng thông báo như trên
  if (!(await kiemTraMatKhau(i.password, user.password_hash))) {
    throw loiChuaXacThuc("INVALID_CREDENTIALS", "Email/username hoặc mật khẩu không đúng");
  }
  // Kiểm tra khóa sau khi mật khẩu đúng để không lộ trạng thái tài khoản cho người lạ
  if (user.is_locked) throw loiKhongDuQuyen("ACCOUNT_LOCKED", "Tài khoản đã bị khóa");
  // Mọi thứ đúng -> tạo phiên và token
  return capPhienDangNhap(user, i.rememberMe);
}

/** U-03 Logout (idempotent) */
// Đăng xuất: thu hồi phiên hiện tại (gọi nhiều lần cũng không sao)
export async function dangXuat(sessionId: string) {
  await sessions.thuHoiPhien(sessionId);
}

/** Cấp access token mới từ refresh token (Remember me), có xoay vòng refresh token. */
export async function lamMoiToken(refreshToken: string): Promise<AuthResult> {
  const cfg = layCauHinh();
  // Tìm phiên theo hash của refresh token client gửi lên
  const session = await sessions.timTheoMaBamRefresh(bamSha256(refreshToken));
  if (
    !session || // Không tìm thấy
    session.revoked_at || // Đã bị thu hồi
    !session.refresh_expires_at || // Không có hạn
    new Date(session.refresh_expires_at).getTime() < Date.now() // Đã hết hạn
  ) {
    throw loiChuaXacThuc("REFRESH_TOKEN_INVALID", "Refresh token không hợp lệ hoặc đã hết hạn");
  }
  // Tìm chủ của phiên
  const user = await users.timTheoId(session.user_id);
  if (!user) throw loiChuaXacThuc("REFRESH_TOKEN_INVALID", "Refresh token không hợp lệ");
  // Tài khoản bị khóa thì không cấp token mới
  if (user.is_locked) throw loiKhongDuQuyen("ACCOUNT_LOCKED", "Tài khoản đã bị khóa");

  // Sinh refresh token mới và thay thế token cũ trong DB (token cũ hết tác dụng)
  const newRefresh = taoTokenNgauNhien();
  await sessions.xoayVongRefresh(session.id, bamSha256(newRefresh), new Date(Date.now() + cfg.refreshTtlSeconds * 1000));
  // Ký access token mới cho cùng phiên
  const accessToken = await kyTokenTruyCap({ sub: user.id, sid: session.id, role: user.role });
  return {
    user: users.chuyenSangNguoiDungCongKhai(user),
    accessToken,
    tokenType: "Bearer",
    expiresIn: cfg.accessTtlSeconds,
    refreshToken: newRefresh,
    redirectTo: user.role === "ADMIN" ? "/admin/dashboard" : "/",
  };
}

/** U-04 Change Password */
// Đổi mật khẩu cho người đang đăng nhập; đăng xuất các thiết bị khác
export async function doiMatKhau(userId: string, sessionId: string, oldPassword: string, newPassword: string) {
  // Lấy user hiện tại
  const user = await users.timTheoId(userId);
  if (!user) throw loiChuaXacThuc();
  // Mật khẩu cũ sai -> 400
  if (!(await kiemTraMatKhau(oldPassword, user.password_hash))) {
    throw new AppError(400, "OLD_PASSWORD_INCORRECT", "Mật khẩu cũ không đúng");
  }
  // Mật khẩu mới trùng mật khẩu cũ -> 400
  if (oldPassword === newPassword) {
    throw new AppError(400, "PASSWORD_UNCHANGED", "Mật khẩu mới phải khác mật khẩu cũ");
  }
  // Băm mật khẩu mới
  const hash = await bamMatKhau(newPassword);
  // Transaction: cập nhật mật khẩu và thu hồi phiên phải cùng thành công
  const db = await layCoSoDuLieu();
  await db.giaoDich(async (tx) => {
    await users.capNhatMatKhau(userId, hash, tx);
    await sessions.thuHoiTatCaPhienCuaNguoiDung(userId, sessionId, tx); // đăng xuất các thiết bị khác
  });
}

/** U-05 bước 1-3: luôn trả kết quả giống nhau dù email có tồn tại hay không. */
// Quên mật khẩu: tạo token đặt lại và gửi email
export async function quenMatKhau(email: string): Promise<{ devResetToken?: string }> {
  const cfg = layCauHinh();
  // Tìm user theo email
  const user = await users.timTheoEmail(email);
  // Không có user hoặc đang bị khóa: không làm gì nhưng vẫn trả kết quả bình thường (chống dò email)
  if (!user || user.is_locked) return {};
  // Sinh token đặt lại mật khẩu
  const token = taoTokenNgauNhien();
  // Lưu hash của token (kèm hạn dùng) vào DB
  await resetRepo.taoTokenDatLai(user.id, bamSha256(token), new Date(Date.now() + cfg.resetTtlSeconds * 1000));
  // Gửi email chứa link đặt lại mật khẩu
  await guiEmailDatLaiMatKhau(user.email, `${cfg.appUrl}/reset-password?token=${token}`);
  // Chỉ khi dev/test mới trả token trong response (để test bằng Postman)
  return cfg.exposeDevTokens ? { devResetToken: token } : {};
}

/** U-05 bước 4-6 */
// Đặt lại mật khẩu bằng token nhận qua email
export async function datLaiMatKhau(token: string, newPassword: string) {
  // Tìm token theo hash
  const row = await resetRepo.timTokenDatLai(bamSha256(token));
  // Không có / đã dùng / đã hết hạn -> 400
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    throw new AppError(400, "RESET_TOKEN_INVALID", "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn");
  }
  // Băm mật khẩu mới
  const hash = await bamMatKhau(newPassword);
  // Transaction gồm 3 việc phải cùng thành công
  const db = await layCoSoDuLieu();
  await db.giaoDich(async (tx) => {
    // 1) Cập nhật mật khẩu
    await users.capNhatMatKhau(row.user_id, hash, tx);
    // 2) Đánh dấu token đã dùng
    await resetRepo.danhDauTokenDaDung(row.id, tx);
    // 3) Đăng xuất mọi thiết bị
    await sessions.thuHoiTatCaPhienCuaNguoiDung(row.user_id, undefined, tx);
  });
}
