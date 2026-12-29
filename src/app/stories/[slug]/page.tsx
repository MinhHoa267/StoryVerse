"use client";

// Story detail page — story metadata is still static sample data (no
// /api/stories/:slug endpoint yet), but likes/comments/favorites below are
// now wired to the real DB-backed endpoints added for feature #4 and #10.
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FaHeart, FaRegHeart, FaRegStar, FaStar } from "react-icons/fa";
import { FiPlay } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../../_components/SiteNavbar";
import { Spinner } from "../../_components/Spinner";
import { StoryCover } from "../../_components/StoryCover";
import { findBySlug, type Story } from "@/lib/mockStories";

interface StoryComment {
  id: string;
  content: string;
  rating: number | null;
  displayName: string;
  createdAt: string;
}

interface RatingSummary {
  average: number;
  count: number;
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function StoryDetailPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const params = useParams<{ slug: string }>();
  const staticStory = findBySlug(params.slug);
  // Ưu tiên bản THẬT trong DB (bảng "stories", GET /api/stories/:slug —
  // public) nếu có — truyện mẫu tĩnh ban đầu có thể đã được Admin "đồng bộ"
  // vào DB (xem ensureMockStoriesSeeded) rồi sửa/thêm chương/ẩn ở đó, nên bản
  // DB mới là bản mới nhất. Chỉ dùng bản tĩnh khi DB chưa có (chưa đồng bộ).
  const [dbStory, setDbStory] = useState<Story | null>(null);
  const [dbStoryChecked, setDbStoryChecked] = useState(false);
  // Truyện đã đồng bộ vào DB nhưng đang bị Admin "Ẩn" (API trả lỗi
  // STORY_HIDDEN) -> KHÔNG được rơi về bản mẫu tĩnh (nếu không, truyện bị ẩn
  // sẽ "sống lại" nhờ STORY_LIST cũ) — coi như không tồn tại thật sự.
  const [forceHidden, setForceHidden] = useState(false);
  const story = dbStory ?? (forceHidden ? undefined : staticStory) ?? undefined;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/stories/${params.slug}`);
        if (cancelled) return;
        if (res.ok) {
          const data: { story: Story } = await res.json();
          setDbStory(data.story);
        } else {
          const data = await res.json().catch(() => null);
          if (data?.error?.code === "STORY_HIDDEN") setForceHidden(true);
        }
      } finally {
        if (!cancelled) setDbStoryChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.slug, staticStory]);

  // Feature #4: lượt thích công khai + bình luận (kèm sao đánh giá)
  const [likeCount, setLikeCount] = useState(0);
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [ratingSummary, setRatingSummary] = useState<RatingSummary | null>(null);
  const [newComment, setNewComment] = useState("");
  const [newRating, setNewRating] = useState(0); // 0 = chưa chọn sao, 1-5 = đã chọn
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [loadingSocial, setLoadingSocial] = useState(true);

  // Feature #10: nút "Yêu thích" — bấm là vừa lưu vào thư viện vừa tính 1
  // lượt thích công khai (2 tính năng cũ đã gộp làm một, xem storySocialService).
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);

  // Bug fix: "Đọc tiếp" previously always linked to chapter 1 — now it resumes
  // from the reader's last saved reading progress for this story, if any.
  const [resumeChapter, setResumeChapter] = useState(1);

  // User-requested: lượt xem phải TĂNG THẬT mỗi khi có người mở trang chi
  // tiết truyện (trước đây "views" là số liệu mẫu cố định, không bao giờ đổi).
  // Gọi 1 lần cho mỗi lượt xem thật (viewedSlugRef chặn gọi trùng do React
  // Strict Mode ở dev chạy effect 2 lần) và hiển thị ngay số mới server trả về
  // mà không cần tải lại cả trang.
  const [liveViews, setLiveViews] = useState<string | null>(null);
  const viewedSlugRef = useRef<string | null>(null);
  useEffect(() => {
    if (!story || viewedSlugRef.current === story.slug) return;
    viewedSlugRef.current = story.slug;
    (async () => {
      try {
        const res = await fetch(`/api/stories/${story.slug}/view`, { method: "POST" });
        if (res.ok) {
          const d: { views: string } = await res.json();
          setLiveViews(d.views);
        }
      } catch {
        // Lượt xem chỉ là số liệu hiển thị — lỗi mạng ở đây không cần chặn trang
      }
    })();
  }, [story]);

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
        }
        if (commentsRes.ok) {
          const d: { comments: StoryComment[]; ratingSummary: RatingSummary } = await commentsRes.json();
          setComments(d.comments);
          setRatingSummary(d.ratingSummary);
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

  if (loading || !ready || !dbStoryChecked) return <div className="loading-screen">Đang tải…</div>;
  if (!story) return notFound();

  // Gộp "Yêu thích" + "Thích": bấm 1 nút này vừa lưu/bỏ thư viện vừa
  // cộng/trừ lượt thích công khai — server xử lý cả 2 trong 1 transaction,
  // ở đây chỉ cần đọc likeCount server trả về để cập nhật ngay, không cần
  // gọi thêm API đọc lượt thích.
  const toggleFavorite = async () => {
    setFavoriteBusy(true);
    try {
      if (isFavorited) {
        const res = await fetch(`/api/library/favorites/${encodeURIComponent(story.slug)}`, {
          method: "DELETE",
          headers: authHeaders(),
        });
        if (res.ok) {
          const d: { likeCount: number } = await res.json();
          setIsFavorited(false);
          setLikeCount(d.likeCount);
        }
      } else {
        const res = await fetch(`/api/library/favorites`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ storySlug: story.slug }),
        });
        if (res.ok) {
          const d: { likeCount: number } = await res.json();
          setIsFavorited(true);
          setLikeCount(d.likeCount);
        }
      }
    } finally {
      setFavoriteBusy(false);
    }
  };

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommentBusy(true);
    setCommentError(null);
    try {
      const res = await fetch(`/api/stories/${story.slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ content: newComment.trim(), rating: newRating > 0 ? newRating : undefined }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        // Trước đây lỗi ở đây bị bỏ qua hoàn toàn — người dùng chỉ thấy nút
        // xoay rồi không có gì xảy ra, không biết bình luận có gửi được hay
        // không. Giờ luôn hiện thông báo lỗi rõ ràng.
        setCommentError(data?.error?.message ?? "Gửi bình luận thất bại, vui lòng thử lại.");
        return;
      }
      const created: { id: string; content: string; rating: number | null; createdAt: string; ratingSummary: RatingSummary } = data;
      setComments((prev) => [
        {
          id: created.id,
          content: created.content,
          rating: created.rating,
          displayName: user?.displayName ?? "Bạn",
          createdAt: created.createdAt,
        },
        ...prev,
      ]);
      setRatingSummary(created.ratingSummary);
      setNewComment("");
      setNewRating(0);
    } catch {
      setCommentError("Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối và thử lại.");
    } finally {
      setCommentBusy(false);
    }
  };

  // Danh sách chương: dùng tiêu đề chương thật (chapters) nếu có, còn lại dùng nhãn "Chương N" giả lập
  const chapterLabels = Array.from({ length: Math.min(10, story.chapterCount) }, (_, i) => {
    const realTitle = story.chapters?.[i]?.title;
    return realTitle ? `Chương ${i + 1}: ${realTitle}` : `Chương ${i + 1}`;
  });

  // ★ hiển thị: nếu đã có ai chấm sao thật (qua bình luận) thì dùng điểm
  // trung bình thật đó; chưa có đánh giá nào thì tạm hiện số mẫu như cũ.
  const hasRealRatings = !!ratingSummary && ratingSummary.count > 0;
  const displayRating = hasRealRatings ? ratingSummary!.average : story.rating;
  const displayRatingCount = hasRealRatings ? ratingSummary!.count : story.ratingCount;

  return (
    <div className="page">
      <SiteNavbar user={user!} active="stories" onLogout={logout} />
      <main className="container">
        <div className="detail-head">
          <StoryCover slug={story.slug} title={story.title} coverColor={story.coverColor} coverUrl={story.coverUrl} className="detail-cover" />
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
              <FaStar aria-hidden="true" /> {displayRating.toFixed(1)} ({displayRatingCount.toLocaleString("vi-VN")} đánh giá) · {liveViews ?? story.views}{" "}
              lượt xem · {story.chapterCount} chương
              {!loadingSocial && (
                <>
                  {" "}
                  · <FaHeart aria-hidden="true" /> {likeCount} lượt thích
                </>
              )}
            </p>
            <div className="detail-actions">
              <Link href={`/read/${story.slug}?chapter=${resumeChapter}`} className="btn btn--primary">
                <FiPlay aria-hidden="true" /> {resumeChapter > 1 ? `Đọc tiếp · Chương ${resumeChapter}` : "Đọc tiếp · Chương 1"}
              </Link>
              <Link href={`/listen/${story.slug}`} className="btn btn--outline">
                Nghe AI
              </Link>
              {/* Nút "Yêu thích" và "Thích" trước đây tách riêng, cùng icon tim
                  nên trông dư thừa — nay gộp làm 1: bấm là vừa lưu thư viện
                  vừa tính 1 lượt thích công khai. */}
              <button className="btn" onClick={toggleFavorite} disabled={favoriteBusy}>
                {favoriteBusy ? (
                  <Spinner />
                ) : isFavorited ? (
                  <><FaHeart aria-hidden="true" /> Đã yêu thích</>
                ) : (
                  <><FaRegHeart aria-hidden="true" /> Yêu thích</>
                )}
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
          {commentError && <div className="error-banner" style={{ marginBottom: 10 }}>{commentError}</div>}
          <div style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: "var(--text-muted)", marginRight: 8 }}>Chấm sao (không bắt buộc):</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setNewRating(n === newRating ? 0 : n)}
                aria-label={`${n} sao`}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, padding: 2, color: n <= newRating ? "#f5a623" : "var(--text-faint)" }}
              >
                {n <= newRating ? <FaStar aria-hidden="true" /> : <FaRegStar aria-hidden="true" />}
              </button>
            ))}
          </div>
          <textarea
            className="field"
            style={{ width: "100%", minHeight: 70, padding: 10, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}
            placeholder="Viết bình luận của bạn… (mọi người sẽ thấy cả bình luận lẫn số sao bạn chấm)"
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
              {!!c.rating && (
                <span style={{ marginLeft: "auto", color: "#f5a623", fontSize: 14, whiteSpace: "nowrap", display: "inline-flex", gap: 1 }}>
                  {Array.from({ length: 5 }, (_, i) =>
                    i < (c.rating ?? 0) ? <FaStar key={i} aria-hidden="true" /> : <FaRegStar key={i} aria-hidden="true" />,
                  )}
                </span>
              )}
            </div>
            <p className="post-card__body">{c.content}</p>
          </div>
        ))}
      </main>
    </div>
  );
}
