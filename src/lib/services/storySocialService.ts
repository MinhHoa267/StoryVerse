// ===== Dịch vụ cho phần "xã hội" của trang chi tiết truyện: yêu thích,
// lượt thích công khai, bình luận + đánh giá sao =====
//
// "Yêu thích" (lưu vào thư viện) và "Thích" (tym công khai, hiện số lượt
// thích) trước đây là 2 nút/tính năng tách biệt, trông dư thừa vì cùng icon
// trái tim. Nay gộp làm một: bấm "Yêu thích" sẽ vừa lưu vào thư viện (bảng
// favorites) vừa tính là 1 lượt thích công khai (bảng story_likes), cùng
// trong 1 transaction để 2 bảng luôn đồng bộ.
import { getDatabase } from "../db";
import * as favorites from "../repositories/favorites";
import * as storyLikes from "../repositories/storyLikes";
import * as storyComments from "../repositories/storyComments";

// Dùng khi thêm 1 truyện vào thư viện (nút "Yêu thích") — giữ cùng quy tắc:
// yêu thích thì luôn kèm 1 lượt thích công khai. Trả về số lượt thích mới
// nhất để phía giao diện cập nhật ngay, không cần gọi thêm API đọc.
export async function addFavoriteAndLike(userId: string, storySlug: string): Promise<{ likeCount: number }> {
  const db = await getDatabase();
  await db.transaction(async (tx) => {
    await favorites.addFavorite(userId, storySlug, tx);
    await storyLikes.setStoryLike(userId, storySlug, true, tx);
  });
  const info = await storyLikes.getStoryLikeInfo(storySlug, userId);
  return { likeCount: info.count };
}

export async function removeFavoriteAndLike(userId: string, storySlug: string): Promise<{ likeCount: number }> {
  const db = await getDatabase();
  await db.transaction(async (tx) => {
    await favorites.removeFavorite(userId, storySlug, tx);
    await storyLikes.setStoryLike(userId, storySlug, false, tx);
  });
  const info = await storyLikes.getStoryLikeInfo(storySlug, userId);
  return { likeCount: info.count };
}

// "Xóa tất cả" trong thư viện: bỏ yêu thích mọi truyện thì cũng mất hết lượt
// thích công khai tương ứng của người này.
export async function clearFavoritesAndLikes(userId: string): Promise<void> {
  const db = await getDatabase();
  await db.transaction(async (tx) => {
    await favorites.clearFavorites(userId, tx);
    await storyLikes.clearStoryLikesForUser(userId, tx);
  });
}

// ★ trung bình thật + số lượt đánh giá, tính từ các bình luận có kèm sao.
export async function getStoryRating(storySlug: string): Promise<{ average: number; count: number }> {
  return storyComments.getStoryRatingSummary(storySlug);
}
