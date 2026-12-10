"use client";

// Admin: community moderation queue (feature #12) — posts with an attached
// image stay "pending" until approved or rejected here; the author gets a
// notification either way.
import { useEffect, useState } from "react";
import { layToken, useYeuCauDangNhap } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";
import { Spinner } from "../../_components/Spinner";

function authHeaders(): HeadersInit {
  const token = layToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface PendingPost {
  id: string;
  content: string;
  imageUrl: string | null;
  displayName: string;
  createdAt: string;
}

export default function TrangAdminCongDong() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap(true);
  const [pending, setPending] = useState<PendingPost[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/community/posts", { headers: authHeaders() });
    if (res.ok) setPending((await res.json()).pending);
  };

  useEffect(() => {
    if (sanSang) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sanSang]);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  const decide = async (id: string, status: "approved" | "rejected") => {
    setBusyId(id);
    try {
      await fetch(`/api/admin/community/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ status }),
      });
      setPending((prev) => prev?.filter((p) => p.id !== id) ?? null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell active="cong-dong" title="Duyệt bài đăng cộng đồng" nguoiDung={nguoiDung!} onDangXuat={dangXuat}>
      <p style={{ color: "var(--text-muted)", marginBottom: 16, fontSize: 13.5 }}>
        Chỉ bài đăng có đính kèm hình ảnh mới cần duyệt — bài chỉ có văn bản được hiển thị ngay.
      </p>

      {pending === null && <p>Đang tải…</p>}
      {pending?.length === 0 && <p style={{ color: "var(--text-muted)" }}>Không có bài nào đang chờ duyệt. 🎉</p>}

      <div className="table-card" style={{ padding: 16 }}>
        {pending?.map((p) => (
          <div key={p.id} style={{ borderBottom: "1px solid var(--border)", padding: "14px 0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <strong>{p.displayName}</strong>
              <span style={{ fontSize: 12, color: "var(--text-faint)" }}>
                {new Date(p.createdAt).toLocaleString("vi-VN")}
              </span>
            </div>
            <p style={{ marginBottom: 8 }}>{p.content}</p>
            {p.imageUrl && (
              <img src={p.imageUrl} alt="" style={{ maxWidth: 320, borderRadius: "var(--radius-sm)", marginBottom: 10 }} />
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn--primary btn--sm" onClick={() => decide(p.id, "approved")} disabled={busyId === p.id}>
                {busyId === p.id ? <Spinner /> : "Duyệt"}
              </button>
              <button className="btn btn--danger-outline btn--sm" onClick={() => decide(p.id, "rejected")} disabled={busyId === p.id}>
                {busyId === p.id ? <Spinner /> : "Từ chối"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
