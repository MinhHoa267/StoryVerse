// ===== Gửi email (hiện là bản giả lập để học/test) =====

// Cấu trúc một email
export interface OutboxMessage {
  to: string; // Người nhận
  subject: string; // Tiêu đề
  body: string; // Nội dung
}

// "Hộp thư đi" lưu trong bộ nhớ: test dùng nó để kiểm tra email đã được gửi chưa
const outbox: OutboxMessage[] = [];
// Lấy danh sách email đã "gửi"
export const layHopThuDi = () => outbox;
// Xóa sạch hộp thư đi (dùng giữa các test)
export const xoaHopThuDi = () => {
  // Gán độ dài = 0 để làm rỗng mảng nhưng vẫn giữ nguyên tham chiếu
  outbox.length = 0;
};

/**
 * Mailer giả lập: ghi log + lưu outbox trong bộ nhớ (dùng cho test).
 * Khi triển khai thật, thay phần thân bằng SMTP / Resend / SES.
 */
// Gửi email chứa liên kết đặt lại mật khẩu
export async function guiEmailDatLaiMatKhau(to: string, link: string) {
  // Soạn nội dung email
  const msg = {
    to,
    subject: "Đặt lại mật khẩu - Truyện AI",
    body: `Nhấn vào liên kết để đặt lại mật khẩu (hết hạn sau 30 phút): ${link}`,
  };
  // "Gửi": đưa vào hộp thư đi
  outbox.push(msg);
  // Khi không phải môi trường test thì in link ra console để dev bấm thử
  if (process.env.NODE_ENV !== "test") console.log(`[mailer] -> ${to}: ${link}`);
}
