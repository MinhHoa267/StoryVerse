// Controller layer for /api/auth/* routes. Each function here is the request
// handler itself (same signature `withAuth`/`publicRoute` expect); the
// matching route.ts file only wires the HTTP method to the function below.
import { sendJson, readJson } from "@/lib/http";
import {
  login,
  register,
  logout,
  refreshAccessToken,
  changePassword,
  forgotPassword,
  resetPassword,
} from "@/lib/services/authService";
import {
  loginSchema,
  registerSchema,
  refreshSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  validateData,
} from "@/lib/validation";
import type { RouteArgs } from "@/lib/guard";

// POST /api/auth/login  (U-02)
export async function loginController(req: Request) {
  const input = validateData(loginSchema, await readJson(req));
  return sendJson(await login(input));
}

// POST /api/auth/register  (U-01)
export async function registerController(req: Request) {
  const input = validateData(registerSchema, await readJson(req));
  return sendJson(await register(input), 201);
}

// POST /api/auth/logout  (U-03)
export async function logoutController(_req: Request, { auth }: RouteArgs) {
  await logout(auth.sessionId);
  return sendJson({ message: "Đăng xuất thành công" });
}

// GET /api/auth/me
export async function meController(_req: Request, { auth }: RouteArgs) {
  return sendJson({ user: auth.user });
}

// POST /api/auth/refresh
export async function refreshController(req: Request) {
  const { refreshToken } = validateData(refreshSchema, await readJson(req));
  return sendJson(await refreshAccessToken(refreshToken));
}

// POST /api/auth/change-password  (U-04)
export async function changePasswordController(req: Request, { auth }: RouteArgs) {
  const { oldPassword, newPassword } = validateData(changePasswordSchema, await readJson(req));
  await changePassword(auth.user.id, auth.sessionId, oldPassword, newPassword);
  return sendJson({ message: "Đổi mật khẩu thành công" });
}

// POST /api/auth/forgot-password  (U-05 step 1)
export async function forgotPasswordController(req: Request) {
  const { email } = validateData(forgotPasswordSchema, await readJson(req));
  const r = await forgotPassword(email);
  return sendJson({ message: "Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi", ...r });
}

// POST /api/auth/reset-password  (U-05 step 2)
export async function resetPasswordController(req: Request) {
  const { token, newPassword } = validateData(resetPasswordSchema, await readJson(req));
  await resetPassword(token, newPassword);
  return sendJson({ message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại." });
}
