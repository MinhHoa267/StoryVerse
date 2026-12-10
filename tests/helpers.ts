import { datLaiCoSoDuLieu } from "@/lib/db";
import { xoaHopThuDi } from "@/lib/mailer";
import { bamMatKhau } from "@/lib/password";
import * as users from "@/lib/repositories/users";

import * as register from "@/app/api/auth/register/route";
import * as login from "@/app/api/auth/login/route";
import * as logout from "@/app/api/auth/logout/route";
import * as refresh from "@/app/api/auth/refresh/route";
import * as me from "@/app/api/auth/me/route";
import * as changePw from "@/app/api/auth/change-password/route";
import * as forgot from "@/app/api/auth/forgot-password/route";
import * as reset from "@/app/api/auth/reset-password/route";
import * as adminUsers from "@/app/api/admin/users/route";
import * as adminUser from "@/app/api/admin/users/[id]/route";
import * as adminRole from "@/app/api/admin/users/[id]/role/route";
import * as adminStatus from "@/app/api/admin/users/[id]/status/route";

export const routes = { register, login, logout, refresh, me, changePw, forgot, reset, adminUsers, adminUser, adminRole, adminStatus };

export async function khoiTaoLaiDb() {
  await datLaiCoSoDuLieu();
  xoaHopThuDi();
}

type Handler = (req: Request, ctx?: { params: Promise<never> }) => Promise<Response>;

export async function goiApi(
  handler: unknown,
  o: { method?: string; path?: string; body?: unknown; token?: string; params?: Record<string, string>; rawBody?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (o.token) headers.authorization = `Bearer ${o.token}`;
  let body: string | undefined;
  if (o.rawBody !== undefined) body = o.rawBody;
  else if (o.body !== undefined) body = JSON.stringify(o.body);
  if (body !== undefined) headers["content-type"] = "application/json";
  const req = new Request(`http://localhost${o.path ?? "/api/test"}`, { method: o.method ?? "GET", headers, body });
  const res = await (handler as Handler)(req, o.params ? ({ params: Promise.resolve(o.params) } as never) : undefined);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

export const validUser = {
  email: "member@example.com",
  username: "member1",
  displayName: "User One",
  password: "Passw0rdOK",
};

export async function dangKyNguoiDung(over: Partial<typeof validUser> = {}) {
  const r = await goiApi(routes.register.POST, { method: "POST", body: { ...validUser, ...over } });
  return r;
}

export async function taoQuanTri(email = "admin@example.com", username = "admin1", password = "Admin12345") {
  const row = await users.taoNguoiDung({
    email, username, displayName: "Admin", passwordHash: await bamMatKhau(password), role: "ADMIN",
  });
  const r = await goiApi(routes.login.POST, { method: "POST", body: { identifier: email, password } });
  return { row, token: r.body.accessToken as string, password };
}
