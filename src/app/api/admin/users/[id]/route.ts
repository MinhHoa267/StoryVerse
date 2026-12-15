// GET /api/admin/users/:id → AD-06 Account detail (no password) — Admin only
import { withAuth } from "@/lib/guard";
import { getUserDetailController } from "@/controllers/adminUserController";

export const GET = withAuth<{ id: string }>(getUserDetailController, { roles: ["ADMIN"] });
