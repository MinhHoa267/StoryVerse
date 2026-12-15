// POST /api/auth/register  →  U-01 Đăng ký (người dùng mới, chưa cần đăng nhập)
import { publicRoute, sendJson, readJson } from "@/lib/http"; // publicRoute: bọc route công khai; sendJson/readJson: trả/đọc JSON
import { register } from "@/lib/services/authService"; // Logic đăng ký
import { validateData, registerSchema } from "@/lib/validation"; // Kiểm tra dữ liệu đầu vào

// Next.js gọi hàm "POST" khi có request POST tới đường dẫn này
export const POST = publicRoute(async (req) => {
  // Đọc body JSON rồi kiểm tra theo khuôn đăng ký (sai -> tự trả lỗi 400)
  const input = validateData(registerSchema, await readJson(req));
  // Đăng ký thành công -> trả 201 (Created) kèm token để tự động đăng nhập
  return sendJson(await register(input), 201);
});
