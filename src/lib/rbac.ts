// ===== RBAC: phân quyền theo vai trò (Role-Based Access Control) =====
/**
 * Hệ thống chỉ có 2 actor: USER (người dùng đã đăng ký) và ADMIN.
 * Người chưa đăng nhập không phải actor: chỉ gọi được các API công khai
 * (đăng ký, đăng nhập, quên/đặt lại mật khẩu).
 */
// Danh sách vai trò hợp lệ ("as const" để TypeScript hiểu đây là các giá trị cố định)
export const ROLES = ["USER", "ADMIN"] as const;
// Kiểu Role = "USER" | "ADMIN"
export type Role = (typeof ROLES)[number];

// Kiểm tra vai trò của người dùng có nằm trong danh sách vai trò được phép không
export function coQuyen(role: Role, allowed: readonly Role[]): boolean {
  return allowed.includes(role);
}
