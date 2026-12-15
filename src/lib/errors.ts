// ===== Các loại lỗi nghiệp vụ của API =====

// Lớp lỗi riêng của ứng dụng: mang theo mã HTTP, mã lỗi máy đọc được và thông báo
export class AppError extends Error {
  constructor(
    // Mã trạng thái HTTP (400, 401, 403, 404, 409...)
    public status: number,
    // Mã lỗi ngắn gọn để client xử lý (vd EMAIL_TAKEN)
    public code: string,
    // Thông báo cho người đọc
    message: string,
    // Chi tiết thêm (vd danh sách field sai), không bắt buộc
    public details?: unknown,
  ) {
    // Gọi constructor của Error để lưu message
    super(message);
  }
}

// Tạo lỗi 401: chưa đăng nhập / token không hợp lệ
export const unauthorizedError = (code = "UNAUTHORIZED", msg = "Chưa xác thực") =>
  new AppError(401, code, msg);
// Tạo lỗi 403: đã đăng nhập nhưng không đủ quyền
export const forbiddenError = (code = "FORBIDDEN", msg = "Không đủ quyền truy cập") =>
  new AppError(403, code, msg);
// Tạo lỗi 404: không tìm thấy dữ liệu
export const notFoundError = (msg = "Không tìm thấy tài nguyên") =>
  new AppError(404, "NOT_FOUND", msg);
// Tạo lỗi 409: dữ liệu bị trùng (vd email đã tồn tại)
export const conflictError = (code: string, msg: string) => new AppError(409, code, msg);
// Tạo lỗi 400: yêu cầu sai (dữ liệu gửi lên không hợp lệ)
export const badRequestError = (code: string, msg: string, details?: unknown) =>
  new AppError(400, code, msg, details);
