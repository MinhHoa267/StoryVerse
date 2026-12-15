// Controller layer for /api/admin/users/* routes (AD-06).
import { sendJson, readJson } from "@/lib/http";
import { listUsers, getUserDetail, changeRole, lockOrUnlock } from "@/lib/services/adminUserService";
import { listUsersQuerySchema, changeRoleSchema, changeStatusSchema, validateData } from "@/lib/validation";
import type { RouteArgs } from "@/lib/guard";

// GET /api/admin/users
export async function listUsersController(req: Request) {
  const query = validateData(listUsersQuerySchema, Object.fromEntries(new URL(req.url).searchParams));
  return sendJson(await listUsers(query));
}

// GET /api/admin/users/:id
export async function getUserDetailController(_req: Request, { params }: RouteArgs<{ id: string }>) {
  return sendJson({ user: await getUserDetail(params.id) });
}

// PATCH /api/admin/users/:id/role
export async function changeRoleController(req: Request, { auth, params }: RouteArgs<{ id: string }>) {
  const { role, reason } = validateData(changeRoleSchema, await readJson(req));
  return sendJson({ user: await changeRole(auth.user.id, params.id, role, reason) });
}

// PATCH /api/admin/users/:id/status
export async function setLockStatusController(req: Request, { auth, params }: RouteArgs<{ id: string }>) {
  const { locked, reason } = validateData(changeStatusSchema, await readJson(req));
  return sendJson({ user: await lockOrUnlock(auth.user.id, params.id, locked, reason) });
}
