"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Trash2 } from "lucide-react";

export function CourseRowActions({
  courseId,
  courseTitle,
  published,
}: {
  courseId: string;
  courseTitle: string;
  published: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function togglePublish() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !published }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Hapus program "${courseTitle}" beserta seluruh modul, materi, dan data terkaitnya? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <Link href={`/dashboard/courses/${courseId}`} className="btn btn-secondary btn-sm">
        Kelola Video, PPT &amp; Excel
      </Link>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={loading}
        onClick={togglePublish}
        title={published ? "Ubah ke Draft (sembunyikan dari katalog)" : "Publikasikan ke katalog"}
      >
        {published ? <EyeOff size={14} strokeWidth={1.5} /> : <Eye size={14} strokeWidth={1.5} />}
        <span>{published ? "Draft" : "Publish"}</span>
      </button>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={loading}
        onClick={handleDelete}
        title="Hapus program"
        style={{ color: "#991b1b" }}
      >
        <Trash2 size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
}
