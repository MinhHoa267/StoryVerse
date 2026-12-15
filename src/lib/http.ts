// ===== Tiện ích HTTP: trả JSON, đọc JSON, xử lý lỗi cho các route =====
import { AppError, badRequestError } from "./errors"; // Lỗi nghiệp vụ

// Trả về response JSON với mã trạng thái (mặc định 200)
export const sendJson = (data: unknown, status = 200) => Response.json(data, { status });

// Đọc body của request dưới dạng JSON; body hỏng thì báo lỗi 400 thay vì làm sập server
export async function readJson(req: Request): Promise<unknown> {
  try {
    // Phân tích body thành object
    return await req.json();
  } catch {
    // Body không phải JSON hợp lệ -> lỗi 400 INVALID_JSON
    throw badRequestError("INVALID_JSON", "Body phải là JSON hợp lệ");
  }
}

// Biến một lỗi bất kỳ thành response JSON thống nhất dạng { error: { code, message } }
export function sendErrorResponse(e: unknown): Response {
  // Lỗi do mình chủ động ném (có mã HTTP rõ ràng)
  if (e instanceof AppError) {
    return Response.json(
      // Body lỗi; chỉ thêm "details" khi có
      { error: { code: e.code, message: e.message, ...(e.details ? { details: e.details } : {}) } },
      // Mã HTTP tương ứng
      { status: e.status },
    );
  }
  // Lỗi bất ngờ (bug...): ghi log để lập trình viên xem, KHÔNG lộ chi tiết cho client
  console.error("[unhandled]", e);
  return Response.json(
    { error: { code: "INTERNAL_ERROR", message: "Lỗi hệ thống" } },
    { status: 500 },
  );
}

/** Bọc handler công khai (không cần đăng nhập) để gom xử lý lỗi. */
// publicRoute nhận một hàm xử lý và trả về hàm mới đã có sẵn try/catch.
// "Tuyến công khai" = API ai cũng gọi được (đăng ký, đăng nhập...) nên KHÔNG kiểm tra token,
// nhưng vẫn cần bắt lỗi để luôn trả JSON lỗi đúng định dạng.
export function publicRoute<A extends unknown[]>(fn: (req: Request, ...a: A) => Promise<Response> | Response) {
  // Trả về hàm mới có cùng tham số với hàm gốc
  return async (req: Request, ...a: A): Promise<Response> => {
    try {
      // Chạy logic thật của route
      return await fn(req, ...a);
    } catch (e) {
      // Có lỗi bất kỳ -> đổi thành response lỗi chuẩn
      return sendErrorResponse(e);
    }
  };
}
