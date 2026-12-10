// ===== Băm và kiểm tra mật khẩu bằng bcrypt (không bao giờ lưu mật khẩu gốc) =====
import bcrypt from "bcryptjs"; // Thư viện bcrypt thuần JavaScript
import { layCauHinh } from "./config"; // Để lấy số vòng băm

// Băm mật khẩu: mỗi lần băm cho kết quả khác nhau vì bcrypt tự thêm "muối" (salt)
export const bamMatKhau = (plain: string) => bcrypt.hash(plain, layCauHinh().bcryptRounds);
// So sánh mật khẩu người dùng nhập với chuỗi đã băm trong DB; trả về true/false
export const kiemTraMatKhau = (plain: string, hash: string) => bcrypt.compare(plain, hash);

// Lưu hash giả (tạo một lần, dùng lại) cho hàm bên dưới
let dummy: Promise<string> | undefined;
/** So sánh với hash giả khi không tìm thấy user để thời gian phản hồi không lộ việc tài khoản tồn tại. */
export async function gaTonThoiGianKiemTra(plain: string) {
  // Lần đầu: tạo hash giả; các lần sau dùng lại (toán tử ??= chỉ gán khi chưa có)
  dummy ??= bamMatKhau("dummy-password-for-timing");
  // Vẫn chạy một phép so sánh bcrypt để tốn thời gian giống trường hợp user thật
  await bcrypt.compare(plain, await dummy);
}
