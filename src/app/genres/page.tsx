"use client";

// Trang Thể loại — nhóm truyện mẫu theo thể loại, bấm vào 1 thể loại sẽ lọc ở trang Danh sách truyện.
import Link from "next/link";
import { useMemo } from "react";
import { useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";
import { STORY_LIST } from "@/lib/mockStories";

const GENRE_COLORS: Record<string, string> = {
  "Kiếm hiệp": "#a5b4fc",
  "Ngôn tình": "#fca5a5",
  "Viễn tưởng": "#86efac",
  "Huyền huyễn": "#fde047",
  "Trinh thám": "#93c5fd",
  "Học đường": "#f9a8d4",
  "Kinh dị": "#5eead4",
};

export default function GenresPage() {
  const { loading, user, logout, ready } = useRequireAuth();

  const genreList = useMemo(() => {
    const counts = new Map<string, number>();
    STORY_LIST.forEach((t) => t.genres.forEach((g) => counts.set(g, (counts.get(g) ?? 0) + 1)));
    return Array.from(counts.entries());
  }, []);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  return (
    <div className="page">
      <SiteNavbar user={user!} active="genres" onLogout={logout} />
      <main className="container">
        <h1 className="section-title">Thể loại</h1>
        <div className="story-grid">
          {genreList.map(([g, count]) => (
            <Link
              key={g}
              href={`/stories?genres=${encodeURIComponent(g)}`}
              className="story-card"
              style={{ textDecoration: "none" }}
            >
              <div
                className="story-card__cover"
                style={{ background: GENRE_COLORS[g] ?? "var(--primary-light)", fontSize: 22 }}
              >
                {g}
              </div>
              <div className="story-card__body">
                <p className="story-card__author" style={{ margin: 0 }}>
                  {count} truyện
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
