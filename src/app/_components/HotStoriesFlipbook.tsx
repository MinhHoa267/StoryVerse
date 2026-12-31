"use client";

// User-requested: thay phần nền trang trí tĩnh (sách + sao lấp lánh) ở panel
// đăng nhập/đăng ký bằng 1 "cuốn sách" sống động hiển thị TOP 5 truyện hot
// nhất — xếp hạng theo lượt yêu thích + thời gian tạo (xem GET /api/stories/hot,
// stories.listHotStories). Hiệu ứng "lật trang" dùng GSAP timeline (tham khảo
// cách dựng animation của gsap.com/docs/v3/GSAP/Timeline) thay vì chỉ CSS
// @keyframes thuần, và lặp vô hạn (repeat: -1) để không bao giờ dừng.
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { FaHeart } from "react-icons/fa";
import { StoryCover } from "./StoryCover";

interface HotStory {
  slug: string;
  title: string;
  author: string;
  coverColor: string;
  coverUrl?: string;
  likeCount: number;
}

const FLIP_DURATION = 0.6; // giây mỗi nửa lượt lật (tổng 1 lượt lật ~1.2s)
const HOLD_SECONDS = 2.8; // thời gian đứng yên giữa 2 lượt lật, để đọc được tên truyện

export default function HotStoriesFlipbook({ full = false }: { full?: boolean }) {
  const [items, setItems] = useState<HotStory[] | null>(null);
  const [index, setIndex] = useState(0);
  const pageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Public — không cần token, vì panel này hiện ngay cả TRƯỚC khi đăng nhập.
        const res = await fetch("/api/stories/hot");
        if (res.ok && !cancelled) {
          const data: { items: HotStory[] } = await res.json();
          setItems(data.items);
        }
      } catch {
        // Best-effort: không tải được thì thôi, panel vẫn có gradient nền bình thường
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Vòng lặp lật trang vô hạn bằng GSAP timeline: lật nửa đầu (0 -> -90deg, úp
  // xuống cạnh, "biến mất" vì nhìn nghiêng), đúng lúc đó đổi sang truyện tiếp
  // theo (không ai nhìn thấy vì trang đang úp cạnh), rồi lật tiếp nửa sau
  // (90deg -> 0deg) để "mở ra" đúng mặt truyện mới — y hệt cảm giác lật 1
  // trang sách thật, thay vì chỉ fade/translate đơn thuần.
  useEffect(() => {
    if (!items || items.length === 0) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      // Vẫn đổi truyện theo vòng lặp, chỉ bỏ hiệu ứng xoay 3D cho người dùng
      // yêu cầu giảm chuyển động.
      const id = setInterval(() => setIndex((i) => (i + 1) % items.length), (HOLD_SECONDS + FLIP_DURATION * 2) * 1000);
      return () => clearInterval(id);
    }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: HOLD_SECONDS });
      tl.to(pageRef.current, { rotateY: -92, duration: FLIP_DURATION, ease: "power1.in", transformPerspective: 1000 })
        .call(() => setIndex((i) => (i + 1) % items.length))
        .set(pageRef.current, { rotateY: 92 })
        .to(pageRef.current, { rotateY: 0, duration: FLIP_DURATION, ease: "power1.out" });
    });
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ cần khởi tạo lại khi ĐỔI DANH SÁCH (số lượng), không phải mỗi lần đổi "index"
  }, [items?.length]);

  if (!items || items.length === 0) return null;
  const story = items[index];

  return (
    <div className={`hot-flipbook ${full ? "hot-flipbook--full" : ""}`} aria-hidden="true">
      <div className="hot-flipbook__spine" />
      <div className="hot-flipbook__stage">
        <div className="hot-flipbook__page" ref={pageRef}>
          <StoryCover
            slug={story.slug}
            title={story.title}
            coverColor={story.coverColor}
            coverUrl={story.coverUrl}
            className="hot-flipbook__cover"
          />
          <div className="hot-flipbook__info">
            <strong>{story.title}</strong>
            <span>{story.author}</span>
            <span className="hot-flipbook__likes">
              <FaHeart aria-hidden="true" /> {story.likeCount}
            </span>
          </div>
        </div>
      </div>
      <div className="hot-flipbook__caption">🔥 Top truyện hot nhất</div>
    </div>
  );
}
