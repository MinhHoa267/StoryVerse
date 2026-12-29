"use client";

// Trang Danh sách truyện — lọc/tìm kiếm chạy thật trên dữ liệu mẫu (chưa có API /api/stories thật).
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { FaStar } from "react-icons/fa";
import { useRequireAuth } from "@/lib/clientAuth";
import MarqueeTitle from "../_components/MarqueeTitle";
import { SiteNavbar } from "../_components/SiteNavbar";
import { StoryCover } from "../_components/StoryCover";
import { useAllStories } from "../_components/useAllStories";
import { parseViewCountString } from "@/lib/mockStories";

const SORT_OPTIONS = ["Mới nhất", "Phổ biến", "Đánh giá"] as const;

// useSearchParams() bắt buộc phải nằm trong <Suspense> khi build production (Next.js 16)
export default function StoriesPageWrapper() {
  return (
    <Suspense fallback={<div className="loading-screen">Đang tải…</div>}>
      <StoriesPage />
    </Suspense>
  );
}

function StoriesPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const searchParams = useSearchParams();
  const [keyword, setKeyword] = useState("");
  const [genres, setGenres] = useState(searchParams.get("genres") ?? "Tất cả");
  const [sortBy, setSortBy] = useState<(typeof SORT_OPTIONS)[number]>("Mới nhất");
  const { stories } = useAllStories(); // Truyện mẫu + truyện thật Admin vừa thêm

  const genreOptions = useMemo(() => {
    const s = new Set<string>();
    stories.forEach((t) => t.genres.forEach((g) => s.add(g)));
    return ["Tất cả", ...Array.from(s)];
  }, [stories]);

  const filtered = useMemo(() => {
    let result = stories.filter((t) => {
      const matchesKeyword =
        !keyword.trim() ||
        t.title.toLowerCase().includes(keyword.toLowerCase()) ||
        t.author.toLowerCase().includes(keyword.toLowerCase());
      const matchesGenre = genres === "Tất cả" || t.genres.includes(genres);
      return matchesKeyword && matchesGenre;
    });
    // Bug fix: "views" là chuỗi kiểu "12,4k" — parseFloat() hiểu sai dấu phẩy
    // (dừng lại ở "12", bỏ qua "4k"), khiến "12,4k" bị coi là nhỏ hơn "950".
    // Dùng parseViewCountString() để so đúng số lượt xem thật.
    if (sortBy === "Phổ biến")
      result = [...result].sort((a, b) => parseViewCountString(b.views) - parseViewCountString(a.views));
    if (sortBy === "Đánh giá") result = [...result].sort((a, b) => b.rating - a.rating);
    return result;
  }, [stories, keyword, genres, sortBy]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  return (
    <div className="page">
      <SiteNavbar user={user!} active="stories" onLogout={logout} />
      <main className="container">
        <div className="filter-bar">
          <input
            placeholder="🔍 Tìm theo tên truyện, tác giả…"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <select value={genres} onChange={(e) => setGenres(e.target.value)}>
            {genreOptions.map((g) => (
              <option key={g} value={g}>
                Thể loại: {g}
              </option>
            ))}
          </select>
          <select disabled title="Chưa có dữ liệu trạng thái thật">
            <option>Trạng thái: Tất cả</option>
          </select>
          <select disabled title="Chưa có module upload nên chưa phân biệt được">
            <option>Hình thức: Đọc / Nghe</option>
          </select>
        </div>

        <div className="chip-tabs">
          {SORT_OPTIONS.map((s) => (
            <button key={s} className={`chip-tab ${sortBy === s ? "active" : ""}`} onClick={() => setSortBy(s)}>
              {s}
            </button>
          ))}
          <span style={{ marginLeft: "auto", alignSelf: "center", fontSize: 13, color: "var(--text-muted)" }}>
            Hiển thị {filtered.length} / {stories.length} truyện
          </span>
        </div>

        <div className="story-grid">
          {filtered.map((story) => (
            <article className="story-card" key={story.slug}>
              <StoryCover slug={story.slug} title={story.title} coverColor={story.coverColor} coverUrl={story.coverUrl} className="story-card__cover">
                {story.firstChapterContent && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
              </StoryCover>
              <div className="story-card__body">
                <h3 className="story-card__title">
                  <MarqueeTitle text={story.title} />
                </h3>
                {/* User-requested: dòng tác giả/thể loại cũng chạy marquee khi
                    quá dài, để các thẻ truyện luôn cao bằng nhau. */}
                <p className="story-card__author">
                  <MarqueeTitle text={`${story.author} · ${story.genres.join(", ")}`} />
                </p>
                <p className="story-card__rating">
                  <FaStar aria-hidden="true" /> {story.rating.toFixed(1)} · {story.chapterCount} chương
                </p>
                <div className="story-card__actions">
                  <Link href={`/stories/${story.slug}`} className="btn btn--sm btn--primary">
                    Xem truyện
                  </Link>
                </div>
              </div>
            </article>
          ))}
          {filtered.length === 0 && <p style={{ color: "var(--text-muted)" }}>Không tìm thấy truyện phù hợp.</p>}
        </div>
      </main>
    </div>
  );
}
