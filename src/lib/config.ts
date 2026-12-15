// ===== Cấu hình ứng dụng: đọc từ biến môi trường (.env) một lần rồi dùng lại =====

// Kiểu dữ liệu mô tả toàn bộ cấu hình mà ứng dụng cần
export interface Config {
  jwtSecret: string; // Khóa bí mật dùng để ký/xác minh JWT
  accessTtlSeconds: number; // Thời gian sống của access token (giây)
  refreshTtlSeconds: number; // Thời gian sống của refresh token (giây)
  resetTtlSeconds: number; // Thời gian sống của token đặt lại mật khẩu (giây)
  bcryptRounds: number; // Độ nặng của thuật toán băm bcrypt (càng cao càng chậm, càng an toàn)
  databaseUrl: string; // Chuỗi kết nối PostgreSQL (vd postgres://user:pass@host:5432/db); khi test dùng "pglite://memory"
  appUrl: string; // Địa chỉ website, dùng tạo link trong email
  exposeDevTokens: boolean; // Có trả token đặt lại mật khẩu trong response không (chỉ dùng khi dev/test)
}

// Biến lưu cấu hình đã đọc (cache) để không phải đọc lại mỗi lần gọi
let cached: Config | undefined;

// Hàm đọc một số nguyên dương từ chuỗi môi trường; nếu sai/thiếu thì dùng giá trị mặc định d
const parsePositiveInt = (v: string | undefined, d: number) => {
  // Đổi chuỗi sang số
  const n = Number(v);
  // Hợp lệ (là số hữu hạn và > 0) thì làm tròn xuống, ngược lại trả về mặc định
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : d;
};

// Lấy cấu hình ứng dụng (đọc lần đầu, các lần sau trả từ cache)
export function getConfig(): Config {
  // Đã đọc rồi thì trả luôn
  if (cached) return cached;
  // Lấy tất cả biến môi trường
  const env = process.env;
  // Đang chạy production hay không
  const isProd = env.NODE_ENV === "production";
  // Lấy JWT_SECRET; production bắt buộc phải tự đặt, dev thì có khóa mặc định
  const secret =
    env.JWT_SECRET ?? (isProd ? "" : "dev-only-secret-dev-only-secret-dev-only");
  // Production mà quên đặt DATABASE_URL thì dừng ngay, tránh vô tình nối vào DB mặc định của dev
  if (isProd && !env.DATABASE_URL) throw new Error("Production bắt buộc phải đặt DATABASE_URL");
  // Khóa quá ngắn thì không an toàn -> dừng ứng dụng với lỗi rõ ràng
  if (secret.length < 32) {
    throw new Error("JWT_SECRET phải có ít nhất 32 ký tự");
  }
  // Tạo object cấu hình và lưu vào cache
  cached = {
    jwtSecret: secret,
    // Access token mặc định sống 15 phút
    accessTtlSeconds: parsePositiveInt(env.ACCESS_TOKEN_TTL_SECONDS, 15 * 60),
    // Refresh token mặc định sống 30 ngày
    refreshTtlSeconds: parsePositiveInt(env.REFRESH_TOKEN_TTL_SECONDS, 30 * 24 * 3600),
    // Token đặt lại mật khẩu mặc định sống 30 phút
    resetTtlSeconds: parsePositiveInt(env.RESET_TOKEN_TTL_SECONDS, 30 * 60),
    // bcrypt mặc định 10 vòng
    bcryptRounds: parsePositiveInt(env.BCRYPT_ROUNDS, 10),
    // Chuỗi kết nối PostgreSQL; dev có giá trị mặc định khớp docker-compose.yml, production bắt buộc tự đặt
    databaseUrl: env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/truyenai",
    // Mặc định website chạy ở localhost:3000
    appUrl: env.APP_URL ?? "http://localhost:3000",
    // Chỉ bật khi KHÔNG phải production và biến EXPOSE_DEV_TOKENS = "true"
    exposeDevTokens: !isProd && env.EXPOSE_DEV_TOKENS === "true",
  };
  // Trả về cấu hình vừa tạo
  return cached;
}

// Xóa cache cấu hình (dùng trong test để đọc lại biến môi trường)
export function resetConfigCache() {
  cached = undefined;
}
