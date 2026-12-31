"use client";

// Trang Admin "Sửa truyện" — sửa thông tin truyện đã thêm (ảnh bìa + metadata)
// VÀ thêm/sửa/xóa chương (chính là cách để "thêm chương vào truyện" sau khi
// truyện đã được tạo, theo yêu cầu). Lưu = thay TOÀN BỘ danh sách chương bằng
// danh sách đang hiển thị trên form (xem updateStoryWithChapters ở repository).
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FiPlus, FiTrash2, FiUploadCloud } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../../../_components/AdminShell";
import { GENRE_OPTIONS } from "@/lib/mockStories";

interface ChapterField {
  key: string;
  title: string;
  content: string;
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function newChapter(n: number): ChapterField {
  return { key: `${Date.now()}-${n}-${Math.random().toString(36).slice(2)}`, title: `Chương ${n}`, content: "" };
}

interface AdminStoryDetail {
  id: string;
  title: string;
  author: string;
  genres: string[];
  status: "Đang ra" | "Hoàn thành" | "Tạm ngưng";
  shortDescription: string;
  description: string;
  coverUrl?: string;
  isHidden: boolean;
  chapters?: { title: string; content: string }[];
}

export default function AdminEditStoryPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [loadingStory, setLoadingStory] = useState(true);
  const [notFoundFlag, setNotFoundFlag] = useState(false);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [genrePick, setGenrePick] = useState("");
  const [status, setStatus] = useState<"Đang ra" | "Hoàn thành" | "Tạm ngưng">("Đang ra");
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [chapters, setChapters] = useState<ChapterField[]>([]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        const res = await fetch(`/api/admin/stories/${params.id}`, { headers: authHeaders() });
        if (!res.ok) {
          setNotFoundFlag(true);
          return;
        }
        const data: { story: AdminStoryDetail } = await res.json();
        const s = data.story;
        setTitle(s.title);
        setAuthor(s.author);
        setGenres(s.genres);
        setStatus(s.status);
        setDescription(s.description);
        setCoverUrl(s.coverUrl ?? null);
        setChapters(
          (s.chapters && s.chapters.length > 0 ? s.chapters : [{ title: "Chương 1", content: "" }]).map((c, i) => ({
            key: `${i}-${Math.random().toString(36).slice(2)}`,
            title: c.title,
            content: c.content,
          })),
        );
      } catch {
        setNotFoundFlag(true);
      } finally {
        setLoadingStory(false);
      }
    })();
  }, [ready, params.id]);

  if (loading || !ready || loadingStory) return <div className="loading-screen">Đang tải…</div>;
  if (notFoundFlag) return notFound();

  const handlePickCover = async (file: File) => {
    setFormError(null);
    setCoverUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/stories/upload-cover", { method: "POST", headers: authHeaders(), body: form });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Tải ảnh bìa thất bại.");
        return;
      }
      setCoverUrl(data.imageUrl);
    } catch {
      setFormError("Không kết nối được tới máy chủ khi tải ảnh bìa.");
    } finally {
      setCoverUploading(false);
    }
  };

  const updateChapter = (key: string, patch: Partial<ChapterField>) => {
    setChapters((prev) => prev.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  };
  const addChapter = () => setChapters((prev) => [...prev, newChapter(prev.length + 1)]);
  const removeChapter = (key: string) => setChapters((prev) => (prev.length <= 1 ? prev : prev.filter((c) => c.key !== key)));

  const validate = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!title.trim()) errors.title = "Vui lòng nhập tên truyện.";
    if (!author.trim()) errors.author = "Vui lòng nhập tên tác giả.";
    chapters.forEach((c, i) => {
      if (!c.title.trim()) errors[`chapter-title-${i}`] = "Tên chương không được để trống.";
      if (!c.content.trim()) errors[`chapter-content-${i}`] = "Nội dung chương không được để trống.";
    });
    return errors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError("Vui lòng kiểm tra lại các trường còn thiếu bên dưới.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/stories/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          title: title.trim(),
          author: author.trim(),
          genres,
          status,
          description: description.trim(),
          coverUrl: coverUrl ?? undefined,
          chapters: chapters.map((c) => ({ title: c.title.trim(), content: c.content.trim() })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Lưu truyện thất bại.");
        return;
      }
      router.push("/admin/stories");
    } catch {
      setFormError("Không kết nối được tới máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell active="stories" title="Sửa truyện" user={user!} onLogout={logout}>
      <form noValidate onSubmit={handleSubmit} style={{ maxWidth: 820 }}>
        <div style={{ marginBottom: 18 }}>
          <Link href="/admin/stories" className="link">← Quay lại Quản lý truyện</Link>
        </div>

        {formError && <div className="error-banner" style={{ marginBottom: 16 }}>{formError}</div>}

        <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ marginTop: 0 }}>Thông tin chung</h3>

          <div className="field">
            <label htmlFor="story-cover">Ảnh bìa</label>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 96,
                  height: 128,
                  borderRadius: 10,
                  overflow: "hidden",
                  background: "var(--surface-alt, #f1f1f5)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  border: "1px solid var(--border, #e4e4ea)",
                }}
              >
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverUrl} alt="Ảnh bìa đã chọn" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <FiUploadCloud size={28} style={{ opacity: 0.4, color: "var(--text-muted)" }} />
                )}
              </div>
              <div>
                <input
                  id="story-cover"
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePickCover(file);
                    e.target.value = "";
                  }}
                />
                <button type="button" className="btn btn--outline" disabled={coverUploading} onClick={() => fileInputRef.current?.click()}>
                  {coverUploading ? "Đang tải lên…" : coverUrl ? "Đổi ảnh bìa" : "Tải ảnh bìa lên"}
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="field">
              <label htmlFor="story-title">Tên truyện *</label>
              <input id="story-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!fieldErrors.title} />
              {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
            </div>
            <div className="field">
              <label htmlFor="story-author">Tác giả *</label>
              <input id="story-author" value={author} onChange={(e) => setAuthor(e.target.value)} aria-invalid={!!fieldErrors.author} />
              {fieldErrors.author && <p className="field-error">{fieldErrors.author}</p>}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="field">
              <label htmlFor="story-genres">Thể loại</label>
              <select
                id="story-genres"
                value={genrePick}
                onChange={(e) => {
                  const g = e.target.value;
                  if (g) setGenres((prev) => (prev.includes(g) ? prev : [...prev, g]));
                  setGenrePick("");
                }}
              >
                <option value="">— Chọn để thêm thể loại —</option>
                {GENRE_OPTIONS.filter((g) => !genres.includes(g)).map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              {genres.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                  {genres.map((g) => (
                    <span key={g} className="badge badge--primary" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      {g}
                      <button
                        type="button"
                        onClick={() => setGenres((prev) => prev.filter((x) => x !== g))}
                        style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, fontWeight: 800 }}
                        aria-label={`Bỏ thể loại ${g}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="field">
              <label htmlFor="story-status">Trạng thái</label>
              <select id="story-status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                <option>Đang ra</option>
                <option>Hoàn thành</option>
                <option>Tạm ngưng</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="story-desc">Mô tả chi tiết</label>
            <textarea id="story-desc" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>

        <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>Danh sách chương ({chapters.length})</h3>
            <button type="button" className="btn btn--outline" onClick={addChapter}>
              <FiPlus style={{ verticalAlign: -2 }} /> Thêm chương
            </button>
          </div>

          {chapters.map((c, i) => (
            <div key={c.key} style={{ border: "1px solid var(--border, #e4e4ea)", borderRadius: 10, padding: 16, marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <span className="badge badge--primary">Chương {i + 1}</span>
                <input
                  value={c.title}
                  onChange={(e) => updateChapter(c.key, { title: e.target.value })}
                  placeholder={`Tên chương ${i + 1}`}
                  aria-invalid={!!fieldErrors[`chapter-title-${i}`]}
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="btn btn--danger-outline"
                  disabled={chapters.length <= 1}
                  title={chapters.length <= 1 ? "Phải có ít nhất 1 chương" : "Xóa chương này"}
                  onClick={() => removeChapter(c.key)}
                >
                  <FiTrash2 />
                </button>
              </div>
              {fieldErrors[`chapter-title-${i}`] && <p className="field-error">{fieldErrors[`chapter-title-${i}`]}</p>}

              {/* User-requested: khung nội dung chương mặc định phải RỘNG BẰNG
                  khung cha (cân đối 2 bên viền) như ô "Mô tả chi tiết", chứ
                  không co hẹp lại — thiếu class "field" nên trước đó bị áp
                  theo chiều rộng mặc định hẹp của thẻ <textarea>. */}
              <div className="field">
                <textarea
                  rows={10}
                  value={c.content}
                  onChange={(e) => updateChapter(c.key, { content: e.target.value })}
                  placeholder="Nội dung chương…"
                  aria-invalid={!!fieldErrors[`chapter-content-${i}`]}
                />
                {fieldErrors[`chapter-content-${i}`] && <p className="field-error">{fieldErrors[`chapter-content-${i}`]}</p>}
              </div>
            </div>
          ))}

          <button type="button" className="btn btn--outline" onClick={addChapter} style={{ width: "100%" }}>
            <FiPlus style={{ verticalAlign: -2 }} /> Thêm chương
          </button>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
          <Link href="/admin/stories" className="btn btn--outline">Hủy</Link>
        </div>
      </form>
    </AdminShell>
  );
}
