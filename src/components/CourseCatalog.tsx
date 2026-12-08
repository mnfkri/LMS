"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Clock, BookOpen, Users, ArrowRight, CheckCircle2 } from "lucide-react";
import { AUDIENCE_LABELS, LEVEL_LABELS } from "@/lib/format";

export type CatalogCourse = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  level: string;
  audience: string;
  category: string;
  durationHours: number;
  thumbnail: string;
  instructorName: string;
  lessonCount: number;
  enrollmentCount: number;
  userProgressPct: number | null;
};

const AUDIENCES = [
  { key: "ALL", label: "Semua Program" },
  { key: "UMUM", label: "Umum" },
  { key: "MAHASISWA", label: "Mahasiswa" },
  { key: "KORPORAT", label: "Korporat" },
];

export function CourseCatalog({ courses }: { courses: CatalogCourse[] }) {
  const [audience, setAudience] = useState("ALL");
  const [level, setLevel] = useState("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (audience !== "ALL" && c.audience !== audience) return false;
      if (level !== "ALL" && c.level !== level) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.subtitle.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [courses, audience, level, query]);

  return (
    <div>
      <div className="filter-bar">
        <div className="filter-tabs" role="tablist" aria-label="Filter segmen peserta">
          {AUDIENCES.map((item) => (
            <button
              key={item.key}
              type="button"
              id={`filter-audience-${item.key.toLowerCase()}`}
              className={`filter-tab ${audience === item.key ? "active" : ""}`}
              onClick={() => setAudience(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              id="catalog-search"
              type="search"
              className="input"
              placeholder="Cari topik, mis. BEI, valuasi..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            id="catalog-level-filter"
            className="select"
            style={{ width: "auto", minWidth: 150 }}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Filter tingkat kesulitan"
          >
            <option value="ALL">Semua Level</option>
            <option value="PEMULA">Pemula</option>
            <option value="MENENGAH">Menengah</option>
            <option value="LANJUTAN">Lanjutan</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card" style={{ textAlign: "center", padding: "48px 24px" }}>
          <p style={{ fontWeight: 600, marginBottom: 6 }}>
            Tidak ada kursus yang sesuai dengan filter Anda.
          </p>
          <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem", marginBottom: 18 }}>
            Coba ubah kata kunci pencarian atau pilih kategori program lain.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setAudience("ALL");
              setLevel("ALL");
              setQuery("");
            }}
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="courses-grid">
          {filtered.map((course) => {
            const isEnrolled = course.userProgressPct !== null;
            return (
              <article key={course.id} className="course-card">
                <div className="course-thumb-wrap">
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="course-thumb"
                  />
                </div>
                <div className="course-body">
                  <div className="course-tags">
                    <span className="badge badge-navy">
                      {AUDIENCE_LABELS[course.audience] || course.audience}
                    </span>
                    <span className="badge badge-neutral">
                      {LEVEL_LABELS[course.level] || course.level}
                    </span>
                    {course.userProgressPct === 100 && (
                      <span className="badge badge-emerald">
                        <CheckCircle2 size={12} /> Selesai
                      </span>
                    )}
                  </div>

                  <h3 className="course-title">{course.title}</h3>
                  <p className="course-subtitle">{course.subtitle}</p>

                  <div className="course-meta-row">
                    <span className="course-meta-item">
                      <Clock size={14} /> {course.durationHours} jam
                    </span>
                    <span className="course-meta-item">
                      <BookOpen size={14} /> {course.lessonCount} materi
                    </span>
                    <span className="course-meta-item">
                      <Users size={14} /> {course.enrollmentCount} peserta
                    </span>
                  </div>

                  {isEnrolled && (
                    <div style={{ marginBottom: 14 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.78rem",
                          color: "var(--ink-secondary)",
                          marginBottom: 5,
                        }}
                      >
                        <span>Progres Belajar</span>
                        <strong style={{ fontFamily: "var(--font-mono)" }}>
                          {course.userProgressPct}%
                        </strong>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${course.userProgressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <Link
                    href={isEnrolled ? `/learn/${course.slug}` : `/courses/${course.slug}`}
                    id={`course-cta-${course.slug}`}
                    className={`btn ${isEnrolled ? "btn-emerald" : "btn-primary"}`}
                    style={{ width: "100%" }}
                  >
                    <span>{isEnrolled ? "Lanjutkan Belajar" : "Lihat Silabus & Daftar"}</span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
