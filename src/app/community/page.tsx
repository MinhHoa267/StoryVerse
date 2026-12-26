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
import { useEffect, useRef, useState } from "react";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { FiFlag, FiMessageCircle, FiPaperclip } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";
import { Spinner } from "../_components/Spinner";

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

export default function CommunityPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const [tab, setTab] = useState<"feed" | "mine">("feed");

  const [feed, setFeed] = useState<FeedPost[] | null>(null);
  const [myPosts, setMyPosts] = useState<MyPost[] | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set()); // optimistic, this session only
  const [likeBusy, setLikeBusy] = useState<string | null>(null);

  // Composer
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Comments (expanded per post)
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Record<string, PostComment[]>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [commentBusy, setCommentBusy] = useState<string | null>(null);

  const loadPosts = async () => {
    const res = await fetch("/api/community/posts", { headers: authHeaders() });
    if (res.ok) {
      const data = await res.json();
      setFeed(data.feed);
      setMyPosts(data.myPosts);
    }
  };

  // Feature #12 "đồng bộ": poll the feed periodically so new posts/comments
  // from other users (or admin moderation decisions) show up without a reload.
  useEffect(() => {
    if (!ready) return;
    loadPosts();
    const id = setInterval(loadPosts, 8000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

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

  const submitPost = async () => {
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ content: content.trim(), imageUrl: imageUrl ?? undefined }),
      });
      if (res.ok) {
        setContent("");
        setImageUrl(null);
        await loadPosts();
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

  return (
    <div className="page">
      <SiteNavbar user={user!} active="community" onLogout={logout} />
      <main className="container">
        <h1 className="section-title">Cộng đồng</h1>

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
                {feed === null && <p style={{ color: "var(--text-muted)" }}>Đang tải bảng tin…</p>}
                {feed?.length === 0 && <p style={{ color: "var(--text-muted)" }}>Chưa có bài đăng nào.</p>}
                {feed?.map((b) => (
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
                ))}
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
