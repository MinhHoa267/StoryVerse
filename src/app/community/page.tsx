"use client";

// Community page — feature #12: posts/comments/likes are now backed by a
// real shared table (posts/post_comments/post_likes), so a post made by one
// user shows up for every other user and for Admin — not just in the
// poster's own browser tab like before. The feed polls periodically so
// everyone stays roughly in sync without needing a websocket server.
//
// Image uploads: selecting a file uploads it immediately to
// /api/community/upload-image (saved under public/uploads/posts/); the post
// itself is created with that image URL and starts "pending" until an Admin
// approves it in /admin/cong-close (feature #12's moderation requirement).
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { FiFlag, FiMessageCircle, FiPaperclip, FiTrendingUp } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { GENRE_OPTIONS } from "@/lib/mockStories";
import { SiteNavbar } from "../_components/SiteNavbar";
import { Spinner } from "../_components/Spinner";
import { useAllStories } from "../_components/useAllStories";

const PAGE_SIZE = 5;
const ALL = "Tất cả";

// useSearchParams() bắt buộc phải nằm trong <Suspense> khi build production (Next.js 16)
export default function CommunityPageWrapper() {
  return (
    <Suspense fallback={<div className="loading-screen">Đang tải…</div>}>
      <CommunityPage />
    </Suspense>
  );
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface FeedPost {
  id: string;
  content: string;
  imageUrl: string | null;
  displayName: string;
  likeCount: number;
  commentCount: number;
  storySlug: string | null;
  storyTitle: string | null;
  storyAuthor: string | null;
  genre: string | null;
  createdAt: string;
}

interface MyPost {
  id: string;
  content: string;
  imageUrl: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

interface PostComment {
  id: string;
  content: string;
  displayName: string;
  createdAt: string;
}

const STATUS_LABEL: Record<MyPost["status"], string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Bị từ chối",
};
const STATUS_BADGE: Record<MyPost["status"], string> = {
  pending: "badge--warning",
  approved: "badge--success",
  rejected: "badge--danger",
};

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
}

function CommunityPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const { stories: allStories } = useAllStories();
  const searchParams = useSearchParams();
  // User-requested: menu dropdown ở navbar ("Bài đăng của tôi") đi tới đây kèm
  // ?tab=mine để mở sẵn đúng tab.
  const [tab, setTab] = useState<"feed" | "mine">(searchParams.get("tab") === "mine" ? "mine" : "feed");

  const [feed, setFeed] = useState<FeedPost[] | null>(null);
  const [topPosts, setTopPosts] = useState<FeedPost[] | null>(null);
  const [myPosts, setMyPosts] = useState<MyPost[] | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set()); // optimistic, this session only
  const [likeBusy, setLikeBusy] = useState<string | null>(null);

  // User-requested: bộ lọc theo thể loại / tên truyện / tác giả cho bảng tin
  const [filterGenre, setFilterGenre] = useState(ALL);
  const [filterStoryTitle, setFilterStoryTitle] = useState(ALL);
  const [filterAuthor, setFilterAuthor] = useState(ALL);
  // User-requested: phân trang "Xem thêm" — mỗi lần hiện thêm 5 bài. Dùng thêm
  // 1 ref vì vòng polling nền (interval) được tạo 1 lần cho mỗi lần đổi bộ lọc
  // — nếu đọc thẳng state "visibleCount" trong closure cũ, mỗi lần polling sẽ
  // vô tình thu nhỏ lại danh sách về đúng lúc interval được tạo (ghi đè mất
  // phần vừa "Xem thêm"). Đọc qua ref để luôn lấy đúng số lượng mới nhất.
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visibleCountRef = useRef(PAGE_SIZE);
  useEffect(() => {
    visibleCountRef.current = visibleCount;
  }, [visibleCount]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // User-requested: tab "Bài đăng của tôi" cũng chỉ tải 5 bài/lần + nút "Xem
  // thêm" riêng, y hệt bảng tin chính (phân trang độc lập với bảng tin).
  const [mineVisibleCount, setMineVisibleCount] = useState(PAGE_SIZE);
  const mineVisibleCountRef = useRef(PAGE_SIZE);
  useEffect(() => {
    mineVisibleCountRef.current = mineVisibleCount;
  }, [mineVisibleCount]);
  const [mineHasMore, setMineHasMore] = useState(false);
  const [loadingMoreMine, setLoadingMoreMine] = useState(false);

  const storyTitleOptions = Array.from(new Set(allStories.map((s) => s.title))).sort();
  const authorOptions = Array.from(new Set(allStories.map((s) => s.author))).sort();

  // Composer
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // User-requested: dropdown chọn tên tác phẩm / tác giả / thể loại khi đăng bài
  const [postStorySlug, setPostStorySlug] = useState("");
  const [postStoryAuthor, setPostStoryAuthor] = useState("");
  const [postGenre, setPostGenre] = useState("");

  // Comments (expanded per post)
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Record<string, PostComment[]>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [commentBusy, setCommentBusy] = useState<string | null>(null);

// Xây query string lọc theo thể loại/tên truyện/tác giả cho GET /api/community/posts
  // — "mineLimit" là số bài tải cho tab "Bài đăng của tôi", hoàn toàn tách
  // biệt với "limit" (bảng tin), vì 2 danh sách phân trang độc lập nhau.
  const buildQuery = (limit: number, mineLimit: number) => {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: "0",
      mineLimit: String(mineLimit),
      mineOffset: "0",
    });
    if (filterGenre !== ALL) params.set("genre", filterGenre);
    if (filterStoryTitle !== ALL) params.set("storyTitle", filterStoryTitle);
    if (filterAuthor !== ALL) params.set("author", filterAuthor);
    return params.toString();
  };

  // reset=true: bộ lọc vừa đổi hoặc tải lần đầu → quay về trang 1 (5 bài) CHO
  // BẢNG TIN (tab "Bài đăng của tôi" không có bộ lọc nên giữ nguyên số đang hiện).
  // reset=false (polling nền): giữ nguyên số bài đang hiển thị, chỉ làm mới nội dung.
  const loadPosts = async (reset: boolean) => {
    const limit = reset ? PAGE_SIZE : visibleCountRef.current;
    const res = await fetch(`/api/community/posts?${buildQuery(limit, mineVisibleCountRef.current)}`, { headers: authHeaders() });
    if (res.ok) {
      const data = await res.json();
      setFeed(data.feed);
      setTopPosts(data.top);
      setMyPosts(data.myPosts);
      setHasMore(data.hasMore);
      setMineHasMore(data.mineHasMore);
      if (reset) setVisibleCount(PAGE_SIZE);
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const nextLimit = visibleCount + PAGE_SIZE;
      const res = await fetch(`/api/community/posts?${buildQuery(nextLimit, mineVisibleCountRef.current)}`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setFeed(data.feed);
        setHasMore(data.hasMore);
        setVisibleCount(nextLimit);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const loadMoreMine = async () => {
    setLoadingMoreMine(true);
    try {
      const nextMineLimit = mineVisibleCount + PAGE_SIZE;
      const res = await fetch(`/api/community/posts?${buildQuery(visibleCountRef.current, nextMineLimit)}`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setMyPosts(data.myPosts);
        setMineHasMore(data.mineHasMore);
        setMineVisibleCount(nextMineLimit);
      }
    } finally {
      setLoadingMoreMine(false);
    }
  };

  // Feature #12 "đồng bộ": poll the feed periodically so new posts/comments
  // from other users (or admin moderation decisions) show up without a reload.
  // Đổi bộ lọc (thể loại/tên truyện/tác giả) cũng chạy lại từ đây — tải lại từ
  // trang 1 với bộ lọc mới và lập lịch polling theo đúng bộ lọc đó.
  useEffect(() => {
    if (!ready) return;
    loadPosts(true);
    const id = setInterval(() => loadPosts(false), 8000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, filterGenre, filterStoryTitle, filterAuthor]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  const initial = user!.displayName.trim()[0]?.toUpperCase() ?? "?";

  const handlePickImage = () => fileInputRef.current?.click();

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/community/upload-image", { method: "POST", headers: authHeaders(), body: form });
      if (res.ok) {
        const data = await res.json();
        setImageUrl(data.imageUrl);
      }
    } finally {
      setUploading(false);
    }
  };

  const selectedPostStory = allStories.find((s) => s.slug === postStorySlug);
  // User-requested: đã chọn "Tên tác phẩm" thì TÁC GIẢ BẮT BUỘC phải đúng tác
  // giả của tác phẩm đó — không cho chọn lệch. Vì vậy khi có postStorySlug,
  // tác giả hiển thị luôn được LẤY TỪ chính truyện đó (effectiveAuthor) và ô
  // chọn tác giả bị khoá (disabled) để không ai bấm đổi được; chỉ khi KHÔNG
  // chọn tác phẩm nào (để trống) thì mới được tự do chọn riêng tác giả.
  const authorLocked = !!selectedPostStory;
  const effectiveAuthor = selectedPostStory ? selectedPostStory.author : postStoryAuthor;

  const handlePickPostStory = (slug: string) => {
    setPostStorySlug(slug);
    // Bỏ chọn tác phẩm (về "tuỳ chọn") thì tác giả cũng về trống, để chọn lại tự do
    if (!slug) setPostStoryAuthor("");
  };

  const submitPost = async () => {
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          content: content.trim(),
          imageUrl: imageUrl ?? undefined,
          storySlug: postStorySlug || undefined,
          storyTitle: selectedPostStory?.title || undefined,
          storyAuthor: effectiveAuthor || undefined,
          genre: postGenre || undefined,
        }),
      });
      if (res.ok) {
        setContent("");
        setImageUrl(null);
        setPostStorySlug("");
        setPostStoryAuthor("");
        setPostGenre("");
        await loadPosts(true);
      }
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async (postId: string) => {
    setLikeBusy(postId);
    try {
      const res = await fetch(`/api/community/posts/${postId}/like`, { method: "POST", headers: authHeaders() });
      if (res.ok) {
        const data: { likedByMe: boolean } = await res.json();
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (data.likedByMe) next.add(postId);
          else next.delete(postId);
          return next;
        });
        setFeed((prev) =>
          prev?.map((p) => (p.id === postId ? { ...p, likeCount: p.likeCount + (data.likedByMe ? 1 : -1) } : p)) ?? null,
        );
      }
    } finally {
      setLikeBusy(null);
    }
  };

  const toggleComments = async (postId: string) => {
    const nowOpen = !openComments[postId];
    setOpenComments((prev) => ({ ...prev, [postId]: nowOpen }));
    if (nowOpen && !comments[postId]) {
      const res = await fetch(`/api/community/posts/${postId}/comments`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => ({ ...prev, [postId]: data.comments }));
      }
    }
  };

  const submitComment = async (postId: string) => {
    const text = (newComment[postId] ?? "").trim();
    if (!text) return;
    setCommentBusy(postId);
    try {
      const res = await fetch(`/api/community/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ content: text }),
      });
      if (res.ok) {
        const created = await res.json();
        setComments((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] ?? []), { id: created.id, content: created.content, displayName: user!.displayName, createdAt: created.createdAt }],
        }));
        setNewComment((prev) => ({ ...prev, [postId]: "" }));
        setFeed((prev) => prev?.map((p) => (p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p)) ?? null);
      }
    } finally {
      setCommentBusy(null);
    }
  };

  const renderPostTags = (b: FeedPost) =>
    (b.storyTitle || b.genre) && (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "4px 0 8px" }}>
        {b.storyTitle && <span className="badge badge--success">📖 {b.storyTitle}</span>}
        {b.storyAuthor && <span className="badge badge--success">✍️ {b.storyAuthor}</span>}
        {b.genre && <span className="badge badge--warning">{b.genre}</span>}
      </div>
    );

  const renderPostCard = (b: FeedPost) => (
    <div className="post-card" key={b.id}>
      <div className="post-card__head">
        <div className="avatar">{b.displayName[0]?.toUpperCase()}</div>
        <div>
          <strong>{b.displayName}</strong>
          <div>
            <span>{formatRelativeTime(b.createdAt)}</span>
          </div>
        </div>
      </div>
      {renderPostTags(b)}
      <p className="post-card__body">{b.content}</p>
      {b.imageUrl && (
        <img src={b.imageUrl} alt="" style={{ maxWidth: "100%", borderRadius: "var(--radius-sm)", marginBottom: 10 }} />
      )}
      <div className="post-card__footer">
        <button className="link" onClick={() => toggleLike(b.id)} disabled={likeBusy === b.id}>
          {likeBusy === b.id ? <Spinner /> : likedIds.has(b.id) ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />} {b.likeCount} Thích
        </button>
        <button className="link" onClick={() => toggleComments(b.id)}>
          <FiMessageCircle aria-hidden="true" /> {b.commentCount} Bình luận
        </button>
        <span><FiFlag aria-hidden="true" /> Báo cáo</span>
      </div>

      {openComments[b.id] && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
          {(comments[b.id] ?? []).map((c) => (
            <div key={c.id} style={{ fontSize: 13, marginBottom: 8 }}>
              <strong>{c.displayName}:</strong> {c.content}
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <input
              placeholder="Viết bình luận…"
              value={newComment[b.id] ?? ""}
              onChange={(e) => setNewComment((prev) => ({ ...prev, [b.id]: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && submitComment(b.id)}
              style={{ flex: 1, padding: "6px 10px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}
            />
            <button className="btn btn--sm" onClick={() => submitComment(b.id)} disabled={commentBusy === b.id}>
              {commentBusy === b.id ? <Spinner /> : "Gửi"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="page">
      <SiteNavbar user={user!} active="community" onLogout={logout} />
      <main className="container">
        <div className="community-layout">
          <div>
            <div className="composer">
              <div className="composer__row">
                <div className="avatar">{initial}</div>
                <input
                  placeholder="Bạn đang nghĩ gì về truyện hôm nay?"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitPost()}
                />
              </div>

              {/* User-requested: cho người đăng chọn tên tác phẩm / tác giả / thể
                  loại mà bài viết đang nói tới — mỗi ô đều có thể để trống. */}
              <div className="composer__tags" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
                <select
                  value={postStorySlug}
                  onChange={(e) => handlePickPostStory(e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}
                >
                  <option value="">Tên tác phẩm (tuỳ chọn)</option>
                  {allStories.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <select
                  value={effectiveAuthor}
                  disabled={authorLocked}
                  title={authorLocked ? "Đã chọn tác phẩm nên tác giả tự động khớp theo truyện đó — bỏ chọn tác phẩm để tự chọn tác giả khác" : undefined}
                  onChange={(e) => setPostStoryAuthor(e.target.value)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border)",
                    opacity: authorLocked ? 0.7 : 1,
                    cursor: authorLocked ? "not-allowed" : "pointer",
                  }}
                >
                  <option value="">Tác giả (tuỳ chọn)</option>
                  {authorOptions.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <select
                  value={postGenre}
                  onChange={(e) => setPostGenre(e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}
                >
                  <option value="">Thể loại (tuỳ chọn)</option>
                  {GENRE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              {imageUrl && (
                <div style={{ margin: "10px 0" }}>
                  <img src={imageUrl} alt="Ảnh đính kèm" style={{ maxHeight: 160, borderRadius: "var(--radius-sm)" }} />
                  <button className="link" style={{ marginLeft: 10, fontSize: 12.5 }} onClick={() => setImageUrl(null)}>
                    Bỏ ảnh
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                style={{ display: "none" }}
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
              />
              <div className="composer__footer">
                <button className="link" onClick={handlePickImage} disabled={uploading} style={{ fontSize: 13 }}>
                  {uploading ? <Spinner /> : <><FiPaperclip aria-hidden="true" /> Ảnh đính kèm</>} · Bài có ảnh sẽ chờ Admin duyệt
                </button>
                <button className="btn btn--primary btn--sm" onClick={submitPost} disabled={posting || !content.trim()}>
                  {posting ? <Spinner /> : "Đăng bài"}
                </button>
              </div>
            </div>

            {/* User-requested: Top 5 bài viết được yêu thích nhất (thích + bình
                luận), ưu tiên hiện trước — khu riêng phía trên bảng tin thường. */}
            {tab === "feed" && topPosts !== null && topPosts.length > 0 && (
              <div id="top-posts" className="side-card" style={{ marginBottom: 16 }}>
                <h4><FiTrendingUp aria-hidden="true" /> Top bài viết nổi bật</h4>
                {topPosts.map((b, i) => (
                  <div key={b.id} style={{ display: "flex", gap: 8, alignItems: "baseline", padding: "6px 0", borderBottom: i < topPosts.length - 1 ? "1px solid var(--border)" : undefined }}>
                    <strong style={{ color: "var(--text-faint)" }}>#{i + 1}</strong>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13 }}>
                        <strong>{b.displayName}</strong>: {b.content.slice(0, 80)}
                        {b.content.length > 80 ? "…" : ""}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        <FaHeart aria-hidden="true" /> {b.likeCount} · <FiMessageCircle aria-hidden="true" /> {b.commentCount}
                        {b.storyTitle ? ` · 📖 ${b.storyTitle}` : ""}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="chip-tabs">
              <button className={`chip-tab ${tab === "feed" ? "active" : ""}`} onClick={() => setTab("feed")}>
                Bảng tin
              </button>
              <button className={`chip-tab ${tab === "mine" ? "active" : ""}`} onClick={() => setTab("mine")}>
                Bài đăng của tôi
              </button>
            </div>

            {tab === "feed" && (
              <>
                {/* User-requested: bộ lọc theo thể loại / tên truyện / tác giả */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0" }}>
                  <select value={filterGenre} onChange={(e) => setFilterGenre(e.target.value)} style={{ padding: "6px 10px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    <option value={ALL}>Tất cả thể loại</option>
                    {GENRE_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  <select value={filterStoryTitle} onChange={(e) => setFilterStoryTitle(e.target.value)} style={{ padding: "6px 10px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    <option value={ALL}>Tất cả truyện</option>
                    {storyTitleOptions.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <select value={filterAuthor} onChange={(e) => setFilterAuthor(e.target.value)} style={{ padding: "6px 10px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    <option value={ALL}>Tất cả tác giả</option>
                    {authorOptions.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>

                {feed === null && <p style={{ color: "var(--text-muted)" }}>Đang tải bảng tin…</p>}
                {feed?.length === 0 && <p style={{ color: "var(--text-muted)" }}>Chưa có bài đăng nào phù hợp.</p>}
                {feed?.map((b) => renderPostCard(b))}
                {hasMore && (
                  <div style={{ textAlign: "center", margin: "16px 0" }}>
                    <button className="btn btn--sm" onClick={loadMore} disabled={loadingMore}>
                      {loadingMore ? <Spinner /> : "Xem thêm"}
                    </button>
                  </div>
                )}
              </>
            )}

            {tab === "mine" && (
              <>
                {myPosts === null && <p style={{ color: "var(--text-muted)" }}>Đang tải…</p>}
                {myPosts?.length === 0 && <p style={{ color: "var(--text-muted)" }}>Bạn chưa đăng bài nào.</p>}
                {myPosts?.map((b) => (
                  <div className="post-card" key={b.id}>
                    <div className="post-card__head">
                      <div className="avatar">{initial}</div>
                      <div>
                        <strong>{user!.displayName}</strong>
                        <div style={{ fontSize: 12, color: "var(--text-faint)" }}>{formatRelativeTime(b.createdAt)}</div>
                      </div>
                      <span className={`badge ${STATUS_BADGE[b.status]}`} style={{ marginLeft: "auto" }}>
                        {STATUS_LABEL[b.status]}
                      </span>
                    </div>
                    <p className="post-card__body">{b.content}</p>
                    {b.imageUrl && (
                      <img src={b.imageUrl} alt="" style={{ maxWidth: "100%", borderRadius: "var(--radius-sm)" }} />
                    )}
                  </div>
                ))}
                {mineHasMore && (
                  <div style={{ textAlign: "center", margin: "16px 0" }}>
                    <button className="btn btn--sm" onClick={loadMoreMine} disabled={loadingMoreMine}>
                      {loadingMoreMine ? <Spinner /> : "Xem thêm"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div>
            <div className="side-card">
              <h4>Bài đăng của tôi</h4>
              {(myPosts ?? []).slice(0, 5).map((b) => (
                <div className="my-post-row" key={b.id}>
                  <span>{b.content.slice(0, 24)}{b.content.length > 24 ? "…" : ""}</span>
                  <span className={`badge ${STATUS_BADGE[b.status]}`}>{STATUS_LABEL[b.status]}</span>
                </div>
              ))}
              {(myPosts ?? []).length === 0 && <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Chưa có bài đăng nào.</p>}
            </div>
            <div className="side-card">
              <h4>Quy tắc cộng đồng</h4>
              <ol>
                <li>Không spam, quảng cáo.</li>
                <li>Tôn trọng thành viên.</li>
                <li>Không nội dung nhạy cảm.</li>
                <li>Không tiết lộ nội dung (spoiler) không cảnh báo.</li>
              </ol>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
