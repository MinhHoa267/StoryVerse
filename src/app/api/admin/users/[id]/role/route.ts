// PATCH /api/admin/users/:id/role → AD-06 Change User/Admin role (Admin only)
import { withAuth } from "@/lib/guard";
import { changeRoleController } from "@/controllers/adminUserController";

export const PATCH = withAuth<{ id: string }>(changeRoleController, { roles: ["ADMIN"] });
