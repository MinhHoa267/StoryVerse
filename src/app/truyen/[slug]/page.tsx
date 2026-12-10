"use client";

// Story detail page — story metadata is still static sample data (no
// /api/stories/:slug endpoint yet), but likes/comments/favorites below are
// now wired to the real DB-backed endpoints added for feature #4 and #10.
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { layToken, useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../../_components/SiteNavbar";
import { Spinner } from "../../_components/Spinner";
import { timTheoSlug, chuCaiBia } from "@/lib/mockStories";

interface StoryComment {
  id: string;
  content: string;
  displayName: string;
  createdAt: string;
}

function authHeaders(): HeadersInit {
  const token = layToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function TrangChiTietTruyen() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();
  const params = useParams<{ slug: string }>();
  const truyen = timTheoSlug(params.slug);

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

  useEffect(() => {
    if (!truyen || !sanSang) return;
    let cancelled = false;
    const slug = truyen.slug;
    (async () => {
      try {
        const [likesRes, commentsRes, favoritesRes] = await Promise.all([
          fetch(`/api/stories/${slug}/likes`, { headers: authHeaders() }),
          fetch(`/api/stories/${slug}/comments`, { headers: authHeaders() }),
          fetch(`/api/library/favorites`, { headers: authHeaders() }),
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
      } finally {
        if (!cancelled) setLoadingSocial(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [truyen, sanSang]);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;
  if (!truyen) return notFound();

  const toggleLike = async () => {
    setLikeBusy(true);
    try {
      const res = await fetch(`/api/stories/${truyen.slug}/likes`, {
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
        await fetch(`/api/library/favorites/${encodeURIComponent(truyen.slug)}`, {
          method: "DELETE",
          headers: authHeaders(),
        });
        setIsFavorited(false);
      } else {
        await fetch(`/api/library/favorites`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ storySlug: truyen.slug }),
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
      const res = await fetch(`/api/stories/${truyen.slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      if (res.ok) {
        const created = await res.json();
        setComments((prev) => [
          { id: created.id, content: created.content, displayName: nguoiDung?.displayName ?? "Bạn", createdAt: created.createdAt },
          ...prev,
        ]);
        setNewComment("");
      }
    } finally {
      setCommentBusy(false);
    }
  };

  // Danh sách chương: dùng tiêu đề chương thật (cacChuong) nếu có, còn lại dùng nhãn "Chương N" giả lập
  const chuongMau = Array.from({ length: Math.min(10, truyen.soChuong) }, (_, i) => {
    const tieuDeThat = truyen.cacChuong?.[i]?.tieuDe;
    return tieuDeThat ? `Chương ${i + 1}: ${tieuDeThat}` : `Chương ${i + 1}`;
  });

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="truyen" onDangXuat={dangXuat} />
      <main className="container">
        <div className="detail-head">
          <div className="detail-cover" style={{ background: truyen.mauNen }}>
            {chuCaiBia(truyen.tieuDe)}
          </div>
          <div className="detail-info">
            <h1>{truyen.tieuDe}</h1>
            <p className="meta">
              Tác giả: {truyen.tacGia} · Trạng thái: {truyen.trangThai}
            </p>
            <div className="detail-tags">
              {truyen.theLoai.map((tl) => (
                <span className="tag-chip" key={tl}>
                  {tl}
                </span>
              ))}
            </div>
            <p className="meta">
              ★ {truyen.danhGia.toFixed(1)} ({truyen.soLuotDanhGia.toLocaleString("vi-VN")} đánh giá) · {truyen.luotXem}{" "}
              lượt xem · {truyen.soChuong} chương
              {!loadingSocial && <> · ♥ {likeCount} lượt thích</>}
            </p>
            <div className="detail-actions">
              <Link href={`/doc/${truyen.slug}`} className="btn btn--primary">
                ▶ Đọc tiếp · Chương 1
              </Link>
              <Link href={`/nghe/${truyen.slug}`} className="btn btn--outline">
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
            <p className="detail-summary">{truyen.gioiThieu}</p>
          </div>
        </div>

        <h2 className="section-title">Danh sách chương ({truyen.soChuong})</h2>
        <div className="chapter-list">
          {chuongMau.map((c, i) => (
            <div className="chapter-row" key={c}>
              <Link href={`/doc/${truyen.slug}?chuong=${i + 1}`} className="link" style={{ color: "var(--text)" }}>
                {c}
              </Link>
              <Link href={`/nghe/${truyen.slug}`} className="badge badge--purple">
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
