"use client";

// Dashboard Admin — số "Người dùng" lấy THẬT từ API /api/admin/users (tổng số dòng).
// Các số liệu khác (Truyện, Bài chờ duyệt, Báo cáo...) chưa có API nên để tĩnh minh họa.
import Link from "next/link";
import { useEffect, useState } from "react";
import { layToken, useYeuCauDangNhap } from "@/lib/clientAuth";
import { AdminShell } from "../_components/AdminShell";

const HOAT_DONG_TUAN = [40, 55, 35, 62, 50, 78, 45];
const NGAY = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export default function TrangAdminDashboard() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap(true);
  const [soNguoiDung, setSoNguoiDung] = useState<number | null>(null);

  useEffect(() => {
    if (!sanSang) return;
    fetch("/api/admin/users?pageSize=1", { headers: { Authorization: `Bearer ${layToken()}` } })
      .then((r) => r.json())
      .then((d) => setSoNguoiDung(d.total))
      .catch(() => setSoNguoiDung(null));
  }, [sanSang]);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="dashboard" title="Dashboard" nguoiDung={nguoiDung!} onDangXuat={dangXuat}>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card__label">Người dùng</div>
          <div className="stat-card__value">{soNguoiDung ?? "…"}</div>
          <span className="badge badge--success">dữ liệu thật</span>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Truyện</div>
          <div className="stat-card__value">1.256</div>
          <span className="badge badge--gray">minh họa</span>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Bài chờ duyệt</div>
          <div className="stat-card__value">37</div>
          <span className="badge badge--warning">Cần xử lý</span>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Báo cáo chờ xử lý</div>
          <div className="stat-card__value">12</div>
          <span className="badge badge--danger">3 khẩn cấp</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 18 }}>
        <div className="table-card" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Hoạt động hệ thống (minh họa)</h3>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: 160 }}>
            {HOAT_DONG_TUAN.map((v, i) => (
              <div key={i} style={{ flex: 1, textAlign: "center" }}>
                <div
                  style={{
                    height: v,
                    background: i === 5 ? "var(--primary)" : "var(--primary-light)",
                    borderRadius: 6,
                    marginBottom: 8,
                  }}
                />
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{NGAY[i]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Tình trạng hệ thống</h3>
          <div className="my-post-row"><span>Dịch vụ TTS (AI)</span><span className="badge badge--success">Hoạt động</span></div>
          <div className="my-post-row"><span>Hàng đợi audio</span><span className="badge badge--warning">Minh họa</span></div>
          <div className="my-post-row"><span>Lưu trữ (R2)</span><span className="badge badge--gray">Minh họa</span></div>
        </div>
      </div>

      <h2 className="section-title">Truy cập nhanh</h2>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link href="/admin/truyen" className="btn btn--primary">+ Thêm truyện</Link>
        <Link href="/admin/nguoi-dung" className="btn">Quản lý người dùng</Link>
        <Link href="/admin/audio" className="btn">Quản lý audio AI</Link>
      </div>
    </AdminShell>
  );
}
