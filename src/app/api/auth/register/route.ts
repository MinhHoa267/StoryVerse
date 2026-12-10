// POST /api/auth/register  →  U-01 Đăng ký (người dùng mới, chưa cần đăng nhập)
import { tuyenCongKhai, traJson, docJson } from "@/lib/http"; // tuyenCongKhai: bọc route công khai; traJson/docJson: trả/đọc JSON
import { dangKy } from "@/lib/services/authService"; // Logic đăng ký
import { kiemTraDuLieu, registerSchema } from "@/lib/validation"; // Kiểm tra dữ liệu đầu vào

// Next.js gọi hàm "POST" khi có request POST tới đường dẫn này
export const POST = tuyenCongKhai(async (req) => {
  // Đọc body JSON rồi kiểm tra theo khuôn đăng ký (sai -> tự trả lỗi 400)
  const input = kiemTraDuLieu(registerSchema, await docJson(req));
  // Đăng ký thành công -> trả 201 (Created) kèm token để tự động đăng nhập
  return traJson(await dangKy(input), 201);
});
