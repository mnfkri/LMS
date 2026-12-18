"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, Pencil, Trash2, Eye, EyeOff, Upload, Save, X } from "lucide-react";

export type AdminTrainerItem = {
  id: string;
  name: string;
  title: string;
  licenses: string | null;
  bio: string | null;
  expertise: string | null;
  photoUrl: string | null;
  linkedinUrl: string | null;
  order: number;
  isActive: boolean;
};

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file foto."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak valid."));
      img.onload = () => {
        const maxSize = 360;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas tidak didukung browser."));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/webp", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function TrainerManager({ initialTrainers }: { initialTrainers: AdminTrainerItem[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [licenses, setLicenses] = useState("");
  const [expertise, setExpertise] = useState("");
  const [bio, setBio] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [order, setOrder] = useState(initialTrainers.length + 1);
  const [isActive, setIsActive] = useState(true);

  function resetForm() {
    setEditingId(null);
    setName("");
    setTitle("");
    setLicenses("");
    setExpertise("");
    setBio("");
    setPhotoUrl("");
    setLinkedinUrl("");
    setOrder(initialTrainers.length + 1);
    setIsActive(true);
  }

  function startEdit(tr: AdminTrainerItem) {
    setEditingId(tr.id);
    setName(tr.name);
    setTitle(tr.title);
    setLicenses(tr.licenses || "");
    setExpertise(tr.expertise || "");
    setBio(tr.bio || "");
    setPhotoUrl(tr.photoUrl || "");
    setLinkedinUrl(tr.linkedinUrl || "");
    setOrder(tr.order);
    setIsActive(tr.isActive);
    setErrorMsg("");
    setStatusMsg("");
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setPhotoUrl(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memproses foto.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const endpoint = editingId ? `/api/admin/trainers/${editingId}` : "/api/admin/trainers";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          title,
          licenses,
          expertise,
          bio,
          photoUrl,
          linkedinUrl,
          order: Number(order),
          isActive,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menyimpan data trainer.");
      } else {
        setStatusMsg(
          editingId
            ? `Profil trainer "${name}" berhasil diperbarui.`
            : `Trainer "${name}" berhasil ditambahkan ke halaman muka.`
        );
        resetForm();
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(tr: AdminTrainerItem) {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/trainers/${tr.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !tr.isActive }),
      });
      if (res.ok) router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(tr: AdminTrainerItem) {
    if (!window.confirm(`Hapus profil trainer "${tr.name}" dari halaman muka?`)) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/trainers/${tr.id}`, { method: "DELETE" });
      if (res.ok) {
        if (editingId === tr.id) resetForm();
        setStatusMsg(`Trainer "${tr.name}" dihapus.`);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {errorMsg && <div className="alert-error" role="alert">{errorMsg}</div>}
      {statusMsg && <div className="alert-success">{statusMsg}</div>}

      <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Urutan</th>
                <th>Trainer</th>
                <th>Lisensi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {initialTrainers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: "32px 16px", color: "var(--ink-muted)" }}>
                    Belum ada Trainer halaman muka. Tambahkan melalui form di bawah.
                  </td>
                </tr>
              ) : (
                initialTrainers.map((tr) => {
                  const initials = tr.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  return (
                    <tr key={tr.id}>
                      <td className="tabular" style={{ fontFamily: "var(--font-mono)", width: 70 }}>
                        #{tr.order}
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {tr.photoUrl ? (
                            <img
                              src={tr.photoUrl}
                              alt={tr.name}
                              style={{ width: 38, height: 38, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: 8,
                                background: "var(--accent-soft)",
                                color: "var(--accent-primary)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 600,
                                fontSize: "0.82rem",
                                flexShrink: 0,
                              }}
                            >
                              {initials}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 500 }}>{tr.name}</div>
                            <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>{tr.title}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: "0.82rem" }}>{tr.licenses || "-"}</td>
                      <td>
                        {tr.isActive ? (
                          <span className="badge badge-emerald">Tampil</span>
                        ) : (
                          <span className="badge badge-neutral">Disembunyikan</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => startEdit(tr)}
                            disabled={saving}
                          >
                            <Pencil size={13} strokeWidth={1.5} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => toggleActive(tr)}
                            disabled={saving}
                          >
                            {tr.isActive ? <EyeOff size={13} strokeWidth={1.5} /> : <Eye size={13} strokeWidth={1.5} />}
                            <span>{tr.isActive ? "Sembunyikan" : "Tampilkan"}</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleDelete(tr)}
                            disabled={saving}
                            style={{ color: "#991b1b" }}
                          >
                            <Trash2 size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="surface-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ fontSize: "1.05rem", fontWeight: 600 }}>
            {editingId ? "Edit Profil Trainer" : "Tambah Trainer Halaman Muka"}
          </h2>
          {editingId && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetForm}>
              <X size={14} strokeWidth={1.5} />
              <span>Batal edit</span>
            </button>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Nama Lengkap &amp; Gelar *</label>
            <input
              className="input"
              required
              placeholder="Contoh: Raka Pratama, CFA, WMI"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Jabatan / Instansi *</label>
            <input
              className="input"
              required
              placeholder="Contoh: Lead Instructor · Asesor Pasar Modal"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Tag Lisensi (pisahkan koma)</label>
            <input
              className="input"
              placeholder="Contoh: WMI, WPPE, WAPERD"
              value={licenses}
              onChange={(e) => setLicenses(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Urutan Tampil</label>
            <input
              type="number"
              className="input"
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
            />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Keahlian Utama</label>
            <input
              className="input"
              placeholder="Contoh: Valuasi Saham, Manajemen Portofolio, Kepatuhan OJK"
              value={expertise}
              onChange={(e) => setExpertise(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">URL LinkedIn (Opsional)</label>
            <input
              className="input"
              placeholder="https://www.linkedin.com/in/..."
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Bio / Pengalaman Singkat</label>
          <textarea
            className="textarea"
            rows={3}
            placeholder="Ceritakan pengalaman industri, latar belakang pasar modal, atau rekam jejak mengajar."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Foto Profil (Tempel URL https:// atau Upload File)</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="https://... (kosongkan jika ingin memakai inisial nama)"
              value={photoUrl.startsWith("data:") ? "" : photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
            />
            <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
              <Upload size={14} strokeWidth={1.5} />
              <span>Upload Foto</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
            </label>
            {photoUrl && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPhotoUrl("")}
              >
                Hapus foto
              </button>
            )}
          </div>
          {photoUrl && (
            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 10 }}>
              <img
                src={photoUrl}
                alt="Preview foto trainer"
                style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", border: "1px solid var(--border-subtle)" }}
              />
              <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                Preview foto profil trainer
              </span>
            </div>
          )}
        </div>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.86rem", marginBottom: 14 }}>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span>Tampilkan trainer ini di halaman muka</span>
        </label>

        <div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {editingId ? <Save size={16} strokeWidth={1.5} /> : <PlusCircle size={16} strokeWidth={1.5} />}
            <span>{editingId ? "Simpan perubahan trainer" : "Tambahkan trainer"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
