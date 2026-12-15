// GET /api/admin/users → AD-06 User list + search + filter + pagination (Admin only)
import { withAuth } from "@/lib/guard";
import { listUsersController } from "@/controllers/adminUserController";

export const GET = withAuth(listUsersController, { roles: ["ADMIN"] });
