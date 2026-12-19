"use client";

// Story detail page — story metadata is still static sample data (no
// /api/stories/:slug endpoint yet), but likes/comments/favorites below are
// now wired to the real DB-backed endpoints added for feature #4 and #10.
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../../_components/SiteNavbar";
import { Spinner } from "../../_components/Spinner";
import { StoryCover } from "../../_components/StoryCover";
import { findBySlug } from "@/lib/mockStories";

interface StoryComment {
  id: string;
  content: string;
  displayName: string;
  createdAt: string;
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function StoryDetailPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const params = useParams<{ slug: string }>();
  const story = findBySlug(params.slug);

  // Feature #4: like + comments
  const [likeCount, setLikeCount] = useState(0);
  const [likedByMe, setLikedByMe] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [loadingSocial, setLoadingSocial] = useState(true);

  // Feature #10: favorite button on this page too (library already lists favorites)
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);

  // Bug fix: "Đọc tiếp" previously always linked to chapter 1 — now it resumes
  // from the reader's last saved reading progress for this story, if any.
  const [resumeChapter, setResumeChapter] = useState(1);

  useEffect(() => {
    if (!story || !ready) return;
    let cancelled = false;
    const slug = story.slug;
    (async () => {
      try {
        const [likesRes, commentsRes, favoritesRes, progressRes] = await Promise.all([
          fetch(`/api/stories/${slug}/likes`, { headers: authHeaders() }),
          fetch(`/api/stories/${slug}/comments`, { headers: authHeaders() }),
          fetch(`/api/library/favorites`, { headers: authHeaders() }),
          fetch(`/api/stories/${slug}/progress?kind=read`, { headers: authHeaders() }),
        ]);
        if (cancelled) return;
        if (likesRes.ok) {
          const d = await likesRes.json();
          setLikeCount(d.count);
          setLikedByMe(d.likedByMe);
        }
        if (commentsRes.ok) {
          const d = await commentsRes.json();
          setComments(d.comments);
        }
        if (favoritesRes.ok) {
          const d = await favoritesRes.json();
          setIsFavorited(d.favorites.some((f: { storySlug: string }) => f.storySlug === slug));
        }
        if (progressRes.ok) {
          const d: { progress: { chapterNo: number } | null } = await progressRes.json();
          if (d.progress) setResumeChapter(d.progress.chapterNo);
        }
      } finally {
        if (!cancelled) setLoadingSocial(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [story, ready]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  if (!story) return notFound();

  const toggleLike = async () => {
    setLikeBusy(true);
    try {
      const res = await fetch(`/api/stories/${story.slug}/likes`, {
        method: "POST",
        headers: authHeaders(),
      });
      if (res.ok) {
        const d = await res.json();
        setLikedByMe(d.likedByMe);
        setLikeCount(d.count);
      }
    } finally {
      setLikeBusy(false);
    }
  };

  const toggleFavorite = async () => {
    setFavoriteBusy(true);
    try {
      if (isFavorited) {
        await fetch(`/api/library/favorites/${encodeURIComponent(story.slug)}`, {
          method: "DELETE",
          headers: authHeaders(),
        });
        setIsFavorited(false);
      } else {
        await fetch(`/api/library/favorites`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ storySlug: story.slug }),
        });
        setIsFavorited(true);
      }
    } finally {
      setFavoriteBusy(false);
    }
  };

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommentBusy(true);
    try {
      const res = await fetch(`/api/stories/${story.slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      if (res.ok) {
        const created = await res.json();
        setComments((prev) => [
          { id: created.id, content: created.content, displayName: user?.displayName ?? "Bạn", createdAt: created.createdAt },
          ...prev,
        ]);
        setNewComment("");
      }
    } finally {
      setCommentBusy(false);
    }
  };

  // Danh sách chương: dùng tiêu đề chương thật (chapters) nếu có, còn lại dùng nhãn "Chương N" giả lập
  const chapterLabels = Array.from({ length: Math.min(10, story.chapterCount) }, (_, i) => {
    const realTitle = story.chapters?.[i]?.title;
    return realTitle ? `Chương ${i + 1}: ${realTitle}` : `Chương ${i + 1}`;
  });

  return (
    <div className="page">
      <SiteNavbar user={user!} active="stories" onLogout={logout} />
      <main className="container">
        <div className="detail-head">
          <StoryCover slug={story.slug} title={story.title} coverColor={story.coverColor} className="detail-cover" />
          <div className="detail-info">
            <h1>{story.title}</h1>
            <p className="meta">
              Tác giả: {story.author} · Trạng thái: {story.status}
            </p>
            <div className="detail-tags">
              {story.genres.map((g) => (
                <span className="tag-chip" key={g}>
                  {g}
                </span>
              ))}
            </div>
            <p className="meta">
              ★ {story.rating.toFixed(1)} ({story.ratingCount.toLocaleString("vi-VN")} đánh giá) · {story.views}{" "}
              lượt xem · {story.chapterCount} chương
              {!loadingSocial && <> · ♥ {likeCount} lượt thích</>}
            </p>
            <div className="detail-actions">
              <Link href={`/read/${story.slug}?chapter=${resumeChapter}`} className="btn btn--primary">
                ▶ {resumeChapter > 1 ? `Đọc tiếp · Chương ${resumeChapter}` : "Đọc tiếp · Chương 1"}
              </Link>
              <Link href={`/listen/${story.slug}`} className="btn btn--outline">
                Nghe AI
              </Link>
              <button className="btn" onClick={toggleFavorite} disabled={favoriteBusy}>
                {favoriteBusy ? <Spinner /> : isFavorited ? "♥ Đã yêu thích" : "♡ Yêu thích"}
              </button>
              <button className="btn" onClick={toggleLike} disabled={likeBusy}>
                {likeBusy ? <Spinner /> : likedByMe ? "♥ Đã thích" : "♡ Thích"}
              </button>
            </div>
            <p className="detail-summary-title">Giới thiệu</p>
            <p className="detail-summary">{story.description}</p>
          </div>
        </div>

        <h2 className="section-title">Danh sách chương ({story.chapterCount})</h2>
        <div className="chapter-list">
          {chapterLabels.map((c, i) => (
            <div className="chapter-row" key={c}>
              <Link href={`/read/${story.slug}?chapter=${i + 1}`} className="link" style={{ color: "var(--text)" }}>
                {c}
              </Link>
              <Link href={`/listen/${story.slug}`} className="badge badge--purple">
                Nghe
              </Link>
            </div>
          ))}
        </div>

        <h2 className="section-title">Bình luận ({comments.length})</h2>
        <form className="post-card" onSubmit={submitComment} style={{ marginBottom: 14 }}>
          <textarea
            className="field"
            style={{ width: "100%", minHeight: 70, padding: 10, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}
            placeholder="Viết bình luận của bạn…"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <div style={{ marginTop: 8, textAlign: "right" }}>
            <button type="submit" className="btn btn--primary" disabled={commentBusy || !newComment.trim()}>
              {commentBusy ? <Spinner /> : "Gửi bình luận"}
            </button>
          </div>
        </form>

        {loadingSocial && <p style={{ color: "var(--text-muted)" }}>Đang tải bình luận…</p>}
        {!loadingSocial && comments.length === 0 && (
          <p style={{ color: "var(--text-muted)" }}>Chưa có bình luận nào. Hãy là người đầu tiên!</p>
        )}
        {comments.map((c) => (
          <div className="post-card" key={c.id}>
            <div className="post-card__head">
              <div className="avatar">{c.displayName.charAt(0).toUpperCase()}</div>
              <div>
                <strong>{c.displayName}</strong>
                <div style={{ fontSize: 12, color: "var(--text-faint)" }}>
                  {new Date(c.createdAt).toLocaleString("vi-VN")}
                </div>
              </div>
            </div>
            <p className="post-card__body">{c.content}</p>
          </div>
        ))}
      </main>
    </div>
  );
}
