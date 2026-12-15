// ===== Tạo và kiểm tra token: JWT (access token) và token ngẫu nhiên (refresh / reset) =====
import { SignJWT, jwtVerify, errors } from "jose"; // Thư viện JWT
import { createHash, randomBytes } from "node:crypto"; // Hàm băm và sinh số ngẫu nhiên của Node
import { getConfig } from "./config"; // Lấy khóa bí mật và thời hạn
import { unauthorizedError } from "./errors"; // Lỗi 401
import type { Role } from "./rbac"; // Kiểu vai trò

// Tên bên phát hành token (kiểm tra khi xác minh để tránh token của hệ thống khác)
const ISSUER = "truyen-ai";
// Đối tượng sử dụng token
const AUDIENCE = "truyen-ai-web";
// Đổi chuỗi JWT_SECRET sang dạng byte để thư viện jose dùng làm khóa ký
const getSigningKey = () => new TextEncoder().encode(getConfig().jwtSecret);

// Thông tin chứa trong access token
export interface AccessClaims {
  sub: string; // ID người dùng (subject)
  sid: string; // ID phiên đăng nhập (session id)
  role: Role; // Vai trò (chỉ để client hiển thị; server luôn đọc lại từ DB)
}

// Ký (tạo) access token JWT từ thông tin người dùng
export async function signAccessToken(c: AccessClaims): Promise<string> {
  // Tạo JWT với payload gồm sid và role
  return new SignJWT({ sid: c.sid, role: c.role })
    // Thuật toán ký HS256
    .setProtectedHeader({ alg: "HS256" })
    // Đặt "sub" = ID người dùng
    .setSubject(c.sub)
    // Đặt bên phát hành
    .setIssuer(ISSUER)
    // Đặt đối tượng sử dụng
    .setAudience(AUDIENCE)
    // Ghi thời điểm phát hành
    .setIssuedAt()
    // Đặt thời hạn hết hiệu lực (vd "900s")
    .setExpirationTime(`${getConfig().accessTtlSeconds}s`)
    // Ký bằng khóa bí mật và trả về chuỗi token
    .sign(getSigningKey());
}

// Xác minh access token; hợp lệ thì trả về thông tin bên trong, sai thì ném lỗi 401
export async function verifyAccessToken(token: string): Promise<AccessClaims> {
  try {
    // Kiểm tra chữ ký, thời hạn, issuer, audience và chỉ chấp nhận thuật toán HS256
    const { payload } = await jwtVerify(token, getSigningKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    // Token thiếu sub hoặc sid thì coi là không hợp lệ
    if (!payload.sub || typeof payload.sid !== "string") throw unauthorizedError("TOKEN_INVALID", "Token không hợp lệ");
    // Trả về thông tin cần dùng
    return { sub: payload.sub, sid: payload.sid, role: payload.role as Role };
  } catch (e) {
    // Token hết hạn -> báo riêng để client biết cần làm mới token
    if (e instanceof errors.JWTExpired) throw unauthorizedError("TOKEN_EXPIRED", "Token đã hết hạn");
    // Nếu đã là lỗi của ứng dụng (có status) thì ném lại nguyên vẹn
    if (e instanceof Error && "status" in e) throw e;
    // Mọi lỗi khác (sai chữ ký, token rác...) -> token không hợp lệ
    throw unauthorizedError("TOKEN_INVALID", "Token không hợp lệ");
  }
}

/** Token ngẫu nhiên không đoán được (refresh / reset). Chỉ lưu hash trong DB. */
// Sinh 32 byte ngẫu nhiên rồi mã hóa base64url thành chuỗi an toàn khi đưa vào URL
export const generateRandomToken = () => randomBytes(32).toString("base64url");
// Băm SHA-256 một chuỗi (dùng để lưu token trong DB thay vì lưu token gốc)
export const sha256Hash = (v: string) => createHash("sha256").update(v).digest("hex");
