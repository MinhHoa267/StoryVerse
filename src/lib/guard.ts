// ===== Bảo vệ API: xác thực (bạn là ai?) và phân quyền (bạn được làm gì?) =====
import { forbiddenError, unauthorizedError } from "./errors"; // Lỗi 403 và 401
import { sendErrorResponse } from "./http"; // Đổi lỗi thành response
import { hasRole, type Role } from "./rbac"; // Kiểm tra vai trò
import { findSession } from "./repositories/sessions"; // Tìm phiên đăng nhập
import { findById, toPublicUser, type PublicUser } from "./repositories/users"; // Tìm user
import { verifyAccessToken } from "./tokens"; // Xác minh JWT

// "Ngữ cảnh xác thực": thông tin người đang gọi API, sau khi qua kiểm tra
export interface AuthContext {
  user: PublicUser; // Người dùng hiện tại (không có mật khẩu)
  sessionId: string; // Phiên đăng nhập hiện tại
}

/**
 * AD-14 bước 2: xác thực token. Kiểm tra chữ ký/hạn, phiên chưa bị thu hồi,
 * user còn tồn tại và không bị khóa. Vai trò lấy từ DB (không tin claim) nên
 * đổi quyền / khóa tài khoản có hiệu lực ngay lập tức.
 */
export async function authenticate(req: Request): Promise<AuthContext> {
  // Lấy header Authorization (không có thì dùng chuỗi rỗng)
  const header = req.headers.get("authorization") ?? "";
  // Tách token từ dạng "Bearer <token>"
  const m = /^Bearer\s+(.+)$/i.exec(header);
  // Không có token -> 401
  if (!m) throw unauthorizedError("TOKEN_MISSING", "Thiếu access token (Authorization: Bearer <token>)");
  // Kiểm tra chữ ký + hạn của JWT, lấy thông tin bên trong
  const claims = await verifyAccessToken(m[1].trim());
  // Tìm phiên đăng nhập tương ứng trong DB
  const session = await findSession(claims.sid);
  // Phiên không tồn tại / đã bị thu hồi / không thuộc user này -> 401
  if (!session || session.revoked_at || session.user_id !== claims.sub) {
    throw unauthorizedError("SESSION_REVOKED", "Phiên đăng nhập đã bị hủy");
  }
  // Tìm user trong DB (để lấy vai trò và trạng thái MỚI NHẤT)
  const row = await findById(claims.sub);
  // User đã bị xóa -> 401
  if (!row) throw unauthorizedError("TOKEN_INVALID", "Người dùng không tồn tại");
  // Tài khoản đang bị khóa -> 403
  if (row.is_locked) throw forbiddenError("ACCOUNT_LOCKED", "Tài khoản đã bị khóa");
  // Mọi thứ hợp lệ: trả về thông tin người gọi
  return { user: toPublicUser(row), sessionId: session.id };
}

/** AD-14 bước 3: kiểm tra vai trò. */
export function requireRole(ctx: AuthContext, ...roles: Role[]) {
  // Vai trò của người gọi không nằm trong danh sách cho phép -> 403
  if (!hasRole(ctx.user.role, roles)) throw forbiddenError("FORBIDDEN", "Bạn không có quyền thực hiện thao tác này");
}

/** AD-14 bước 3: kiểm tra quyền sở hữu tài nguyên (chủ sở hữu hoặc Admin). */
export function requireOwnerOrAdmin(ctx: AuthContext, ownerId: string) {
  // Không phải chủ sở hữu và cũng không phải Admin -> 403
  if (ctx.user.id !== ownerId && ctx.user.role !== "ADMIN") {
    throw forbiddenError("NOT_OWNER", "Bạn không phải chủ sở hữu tài nguyên này");
  }
}

// Tham số truyền vào hàm xử lý của route sau khi đã xác thực
export interface RouteArgs<P = Record<string, never>> {
  auth: AuthContext; // Người đang gọi API
  params: P; // Tham số trên URL (vd { id } của /users/[id])
}

/**
 * Bọc route handler: xác thực + (tuỳ chọn) kiểm tra vai trò + gom xử lý lỗi.
 * Không đủ quyền -> 401 / 403 (AD-14 bước 4).
 */
// "Bảo vệ bằng xác thực": nhận hàm xử lý và danh sách vai trò được phép, trả về hàm đã có "ổ khóa"
export function withAuth<P = Record<string, never>>(
  handler: (req: Request, args: RouteArgs<P>) => Promise<Response> | Response,
  opts: { roles?: Role[] } = {},
) {
  // Hàm trả về chính là hàm Next.js sẽ gọi khi có request
  return async (req: Request, routeCtx?: { params: Promise<P> }): Promise<Response> => {
    try {
      // Bước 1: xác thực token -> biết người gọi là ai (sai thì ném lỗi 401/403)
      const auth = await authenticate(req);
      // Bước 2: nếu route yêu cầu vai trò cụ thể thì kiểm tra (sai thì ném 403)
      if (opts.roles) requireRole(auth, ...opts.roles);
      // Lấy tham số URL (Next.js truyền dưới dạng Promise)
      const params = (routeCtx ? await routeCtx.params : {}) as P;
      // Bước 3: qua hết kiểm tra -> chạy logic thật của route
      return await handler(req, { auth, params });
    } catch (e) {
      // Bất kỳ lỗi nào cũng đổi thành response JSON chuẩn
      return sendErrorResponse(e);
    }
  };
}
