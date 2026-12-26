// ===== Seed dữ liệu mẫu cho mục 6 của yêu cầu: 1500 tài khoản người dùng +
// 1000 bài đăng cộng đồng (mỗi bài 1 ảnh minh hoạ GỐC do máy tự vẽ — xem
// scripts/gen_community_images.py, KHÔNG lấy ảnh thật/không rõ nguồn gốc từ
// internet) + 1-2 bình luận mỗi bài.
//
// Chạy: npx tsx --env-file=.env.local scripts/seed-community.ts
// (hoặc không cần --env-file nếu dùng DATABASE_URL mặc định của dev)
import { randomUUID } from "node:crypto";
import { closeDatabase, getDatabase } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";

const USER_COUNT = 1500;
const POST_COUNT = 1000;
const IMAGE_COUNT = 1000; // khớp số ảnh do gen_community_images.py tạo ra

// ----- Nguồn để ghép tên hiển thị tiếng Việt nghe tự nhiên (không phải người thật) -----
const HO = [
  "Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng",
  "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Đinh", "Trương", "Mai", "Lương",
];
const DEM = ["Văn", "Thị", "Minh", "Thanh", "Ngọc", "Gia", "Hữu", "Thu", "Quang", "Bảo", "Kim", "Xuân"];
const TEN = [
  "An", "Bình", "Chi", "Dung", "Giang", "Hà", "Hải", "Hạnh", "Huy", "Khánh",
  "Lan", "Linh", "Long", "Mai", "Minh", "Nam", "Ngân", "Nhi", "Phong", "Phúc",
  "Quân", "Quỳnh", "Sơn", "Tâm", "Thảo", "Thắng", "Thư", "Trang", "Trúc", "Tuấn",
  "Uyên", "Vy", "Yến", "Đạt", "Đức",
];

// ----- Chủ đề / nội dung bài đăng: xoay quanh việc đọc truyện, nghe AI, các
// truyện thật có trong dự án và cảm nhận cá nhân — nội dung tự viết, không
// sao chép từ đâu, chỉ đóng vai "bài đăng cộng đồng" mẫu để demo tính năng. -----
const STORIES = [
  "Khi Linh Khí Sống Lại: Nhật Ký Tu Tiên Ở Thời Hiện Đại",
  "Mắt Biếc",
  "Tam Thể",
  "Xuyên Nhanh: Bản Năng Tồn Sinh Của Bug",
  "Sherlock Holmes Toàn Tập",
  "Cho Tôi Xin Một Vé Đi Tuổi Thơ",
  "Tôi Làm BOSS Trong Thế Giới Game Kinh Dị",
  "Thiên Long Bát Bộ",
  "Tam Sinh Tam Thế Thập Lý Đào Hoa",
  "Thám Tử Lừng Danh Conan",
  "Cả Nhà Lén Nghe Tiếng Lòng, Cái Nhà Này Chưa Chết Tất Cả Đều Nhờ Tôi",
];

const OPENERS = [
  (s: string) => `Hôm nay vừa đọc xong mấy chương mới của "${s}", cảm xúc dâng trào thật sự!`,
  (s: string) => `Ai đang theo dõi "${s}" chưa? Mình mới bắt đầu mà đã bị cuốn không dứt ra được.`,
  (s: string) => `Thử dùng tính năng Nghe AI cho "${s}" lúc đi làm, giọng đọc nghe tự nhiên hơn mình tưởng.`,
  (s: string) => `Mọi người có recommend truyện nào hay như "${s}" không, đọc xong rồi mà vẫn thấy thiếu thiếu.`,
  (s: string) => `Chương mới nhất của "${s}" twist thật sự không ai đoán được, đọc lại lần 2 vẫn thấy hay.`,
  (s: string) => `Tối nay rảnh nên ngồi nghe lại "${s}" bằng giọng AI trước khi ngủ, cảm giác khác hẳn so với đọc chữ.`,
  (s: string) => `Thấy "${s}" được add vào StoryVerse mà mừng quá, đợi bản này lâu lắm rồi.`,
  (s: string) => `Review nhanh "${s}": mạch truyện ổn, nhân vật có chiều sâu, đáng để dành vài buổi tối đọc liền mạch.`,
];

const CLOSERS = [
  "Mọi người đã đọc tới đâu rồi, vào bình luận chia sẻ cảm nhận với mình nhé!",
  "Có ai cùng gu không, để còn bàn luận cho vui.",
  "Cảm ơn team StoryVerse đã làm giao diện đọc dễ chịu, đọc lâu không bị mỏi mắt.",
  "Giờ có thêm chế độ nền tối nữa thì đọc đêm khuya thoải mái hẳn luôn.",
  "Để link review chi tiết hơn ở bình luận cho ai cần tham khảo trước khi đọc.",
  "Lưu lại bài này để tối rảnh đọc tiếp, sợ quên mất đang đến đoạn nào.",
  "Góc cộng đồng mình lập để mọi người cùng thảo luận, đừng ngại để lại ý kiến nhé.",
  "Chấm 8/10, trừ điểm vì ra chương hơi chậm thôi chứ nội dung vẫn cuốn.",
];

const COMMENTS = [
  "Đồng ý luôn, mình cũng đang mê truyện này!",
  "Cảm ơn bạn chia sẻ, để mình vào đọc thử xem sao.",
  "Giọng đọc AI nghe hay thật, không ngờ công nghệ giờ xịn vậy.",
  "Chương đó đúng là twist cực mạnh, mình đọc lại 2 lần luôn.",
  "Bạn đọc tới chương bao nhiêu rồi, spoil nhẹ được không :))",
  "Truyện này mình theo dõi từ đầu, càng về sau càng cuốn.",
  "StoryVerse ra tính năng nghe AI đúng là tiện cho dân văn phòng như mình.",
  "Hóng bạn review thêm mấy bộ khác nữa, bài viết dễ đọc lắm.",
  "Nền tối dùng đọc ban đêm đỡ chói mắt hẳn, cảm ơn bạn gợi ý.",
  "Mình thấy đoạn giữa hơi dài dòng nhưng về sau bù lại rất xứng đáng.",
];

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

// RNG có seed để script chạy lại cho kết quả ổn định, dễ kiểm tra lại khi cần
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function randomDisplayName(rng: () => number): string {
  return `${pick(HO, rng)} ${pick(DEM, rng)} ${pick(TEN, rng)}`;
}

function slugifyUsername(i: number, rng: () => number): string {
  const base = pick(TEN, rng).toLowerCase();
  return `${base}_${i.toString().padStart(4, "0")}`;
}

async function main() {
  const db = await getDatabase();
  const rng = makeRng(20261226);

  console.log("Đang băm mật khẩu mẫu dùng chung cho các tài khoản demo...");
  // Đây đều là tài khoản DEMO/SEED (không phải người dùng thật), nên dùng
  // chung một mật khẩu đã băm sẵn cho cả 1500 tài khoản là hợp lý — tránh
  // phải chạy bcrypt (vốn cố tình chậm) riêng 1500 lần, tiết kiệm nhiều phút.
  const sharedPasswordHash = await hashPassword("Demo@12345");

  console.log(`Đang tạo ${USER_COUNT} tài khoản người dùng mẫu...`);
  const userIds: string[] = [];
  const BATCH = 100;
  for (let batchStart = 0; batchStart < USER_COUNT; batchStart += BATCH) {
    const rows: string[] = [];
    const params: unknown[] = [];
    let p = 1;
    for (let j = batchStart; j < Math.min(batchStart + BATCH, USER_COUNT); j++) {
      const i = j + 1;
      const id = randomUUID();
      userIds.push(id);
      const displayName = randomDisplayName(rng);
      const username = slugifyUsername(i, rng);
      const email = `${username}@storyverse-demo.local`;
      rows.push(`($${p++}, $${p++}, $${p++}, $${p++}, $${p++}, 'USER')`);
      params.push(id, email, username, displayName, sharedPasswordHash);
    }
    await db.query(
      `INSERT INTO users (id, email, username, display_name, password_hash, role) VALUES ${rows.join(", ")}`,
      params,
    );
    console.log(`  ...${Math.min(batchStart + BATCH, USER_COUNT)}/${USER_COUNT} user`);
  }

  console.log(`Đang tạo ${POST_COUNT} bài đăng cộng đồng...`);
  const postIds: string[] = [];
  for (let batchStart = 0; batchStart < POST_COUNT; batchStart += BATCH) {
    const rows: string[] = [];
    const params: unknown[] = [];
    let p = 1;
    for (let j = batchStart; j < Math.min(batchStart + BATCH, POST_COUNT); j++) {
      const i = j + 1;
      const id = randomUUID();
      postIds.push(id);
      const authorId = pick(userIds, rng);
      const story = pick(STORIES, rng);
      const content = `${pick(OPENERS, rng)(story)} ${pick(CLOSERS, rng)}`;
      const imageNo = ((j % IMAGE_COUNT) + 1).toString().padStart(4, "0");
      const imageUrl = `/community/post-${imageNo}.jpg`;
      rows.push(`($${p++}, $${p++}, $${p++}, $${p++}, 'approved')`);
      params.push(id, authorId, content, imageUrl);
    }
    await db.query(
      `INSERT INTO posts (id, user_id, content, image_url, status) VALUES ${rows.join(", ")}`,
      params,
    );
    console.log(`  ...${Math.min(batchStart + BATCH, POST_COUNT)}/${POST_COUNT} bài`);
  }

  console.log("Đang tạo 1-2 bình luận cho mỗi bài...");
  for (let batchStart = 0; batchStart < postIds.length; batchStart += BATCH) {
    const rows: string[] = [];
    const params: unknown[] = [];
    let p = 1;
    for (let j = batchStart; j < Math.min(batchStart + BATCH, postIds.length); j++) {
      const postId = postIds[j];
      const commentCount = rng() < 0.5 ? 1 : 2;
      for (let c = 0; c < commentCount; c++) {
        const commenterId = pick(userIds, rng);
        const content = pick(COMMENTS, rng);
        rows.push(`($${p++}, $${p++}, $${p++}, $${p++})`);
        params.push(randomUUID(), postId, commenterId, content);
      }
    }
    await db.query(
      `INSERT INTO post_comments (id, post_id, user_id, content) VALUES ${rows.join(", ")}`,
      params,
    );
    console.log(`  ...${Math.min(batchStart + BATCH, postIds.length)}/${postIds.length} bài đã có bình luận`);
  }

  console.log("Hoàn tất seed dữ liệu cộng đồng.");
  console.log(`- ${USER_COUNT} tài khoản (mật khẩu chung: Demo@12345, email dạng ...@storyverse-demo.local)`);
  console.log(`- ${POST_COUNT} bài đăng, mỗi bài 1 ảnh minh hoạ gốc trong public/community/`);
  console.log("- Mỗi bài có 1-2 bình luận");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => closeDatabase());
