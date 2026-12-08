"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, PlayCircle } from "lucide-react";

export function EnrollButton({
  slug,
  isLoggedIn,
  isEnrolled,
}: {
  slug: string;
  isLoggedIn: boolean;
  isEnrolled: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleAction() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    if (isEnrolled) {
      router.push(`/learn/${slug}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/courses/${slug}/enroll`, { method: "POST" });
      if (res.ok) {
        router.push(`/learn/${slug}`);
        router.refresh();
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      id="btn-enroll-course"
      onClick={handleAction}
      disabled={loading}
      className={`btn btn-lg ${isEnrolled ? "btn-emerald" : "btn-primary"}`}
      style={{ width: "100%" }}
    >
      {isEnrolled ? <PlayCircle size={18} /> : null}
      <span>
        {loading
          ? "Mendaftarkan..."
          : isEnrolled
            ? "Lanjutkan Belajar"
            : isLoggedIn
              ? "Daftar Kursus Sekarang"
              : "Masuk untuk Mendaftar"}
      </span>
      <ArrowRight size={18} />
    </button>
  );
}
