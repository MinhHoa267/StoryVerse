// ===== Script tạo tài khoản Admin đầu tiên (chạy bằng: npm run seed:admin) =====
import { bamMatKhau } from "../src/lib/password"; // Băm mật khẩu
import { dongCoSoDuLieu } from "../src/lib/db"; // Đóng kết nối khi xong để script thoát được
import * as users from "../src/lib/repositories/users"; // Thao tác bảng users

// Tạo (hoặc nâng quyền) tài khoản Admin đầu tiên: npm run seed:admin
async function chayChinh() {
  // Đọc thông tin Admin từ biến môi trường, không có thì dùng giá trị mặc định (chỉ để dev)
  const email = (process.env.ADMIN_EMAIL ?? "admin@truyenai.local").toLowerCase();
  const username = process.env.ADMIN_USERNAME ?? "admin";
  const password = process.env.ADMIN_PASSWORD ?? "Admin12345";
  // Kiểm tra email này đã có tài khoản chưa
  const existing = await users.timTheoEmail(email);
  if (existing) {
    // Đã có -> chỉ nâng lên ADMIN
    await users.datVaiTro(existing.id, "ADMIN");
    console.log(`Đã nâng quyền ADMIN cho ${email}`);
  } else {
    // Chưa có -> tạo mới với vai trò ADMIN
    await users.taoNguoiDung({
      email, username, displayName: "Administrator",
      passwordHash: await bamMatKhau(password), role: "ADMIN",
    });
    console.log(`Đã tạo Admin: ${email} / ${username}`);
  }
}
// Chạy hàm chính; nếu lỗi thì in ra và thoát với mã lỗi 1
chayChinh()
  .catch((e) => { console.error(e); process.exit(1); })
  // Dù thành công hay lỗi đều đóng kết nối DB (nếu không, tiến trình Node sẽ treo vì pool còn mở)
  .finally(() => dongCoSoDuLieu());
