// ===== Băm và kiểm tra mật khẩu bằng bcrypt (không bao giờ lưu mật khẩu gốc) =====
import bcrypt from "bcryptjs"; // Thư viện bcrypt thuần JavaScript
import { getConfig } from "./config"; // Để lấy số vòng băm

// Băm mật khẩu: mỗi lần băm cho kết quả khác nhau vì bcrypt tự thêm "muối" (salt)
export const hashPassword = (plain: string) => bcrypt.hash(plain, getConfig().bcryptRounds);
// So sánh mật khẩu người dùng nhập với chuỗi đã băm trong DB; trả về true/false
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

// Lưu hash giả (tạo một lần, dùng lại) cho hàm bên dưới
let dummy: Promise<string> | undefined;
/** So sánh với hash giả khi không tìm thấy user để thời gian phản hồi không lộ việc tài khoản tồn tại. */
export async function preventTimingLeak(plain: string) {
  // Lần đầu: tạo hash giả; các lần sau dùng lại (toán tử ??= chỉ gán khi chưa có)
  dummy ??= hashPassword("dummy-password-for-timing");
  // Vẫn chạy một phép so sánh bcrypt để tốn thời gian giống trường hợp user thật
  await bcrypt.compare(plain, await dummy);
}
