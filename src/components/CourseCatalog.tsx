"use client";

import { useState, useMemo } from "react";
import { onTablistKeyDown } from "@/lib/a11y";
import Link from "next/link";
import { Search, Clock, BookOpen, ArrowRight } from "lucide-react";
import { AUDIENCE_LABELS, LEVEL_LABELS, formatRupiah } from "@/lib/format";

export type CatalogCourse = {
  id: string;
  slug: string;
  code: string | null;
  title: string;
  subtitle: string;
  level: string;
  audience: string;
  category: string;
  durationHours: number;
  price: number;
  thumbnail: string;
  instructorName: string;
  lessonCount: number;
  enrollmentCount: number;
  userProgressPct: number | null;
  hasPendingOrder?: boolean;
};

const AUDIENCES = [
  { key: "ALL", label: "Semua program" },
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
        !c.category.toLowerCase().includes(q) &&
        !(c.code || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [courses, audience, level, query]);

  return (
    <div>
      <div className="filter-bar">
        <div className="filter-tabs" role="tablist" onKeyDown={onTablistKeyDown} aria-label="Filter segmen peserta">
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
            <Search size={16} strokeWidth={1.5} />
            <input
              id="catalog-search"
              type="search"
              className="input"
              placeholder="Cari program atau kode"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            id="catalog-level-filter"
            className="select"
            style={{ width: "auto", minWidth: 148 }}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Filter tingkat kesulitan"
          >
            <option value="ALL">Semua level</option>
            <option value="PEMULA">Pemula</option>
            <option value="MENENGAH">Menengah</option>
            <option value="LANJUTAN">Lanjutan</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card" style={{ textAlign: "center", padding: "48px 24px" }}>
          <p style={{ fontWeight: 500, marginBottom: 12 }}>
            Tidak ada program yang sesuai filter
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
            Reset filter
          </button>
        </div>
      ) : (
        <div className="courses-grid">
          {filtered.map((course) => {
            const isUnlocked = course.userProgressPct !== null;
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
                    <span className="course-meta-line">
                      {course.code && <span className="course-code-mono">{course.code}</span>}
                      {course.code && <span>·</span>}
                      <span>{AUDIENCE_LABELS[course.audience] || course.audience}</span>
                      <span>·</span>
                      <span>{LEVEL_LABELS[course.level] || course.level}</span>
                    </span>

                    {isUnlocked ? (
                      <span className="badge badge-emerald">
                        {course.userProgressPct === 100 ? "Lulus" : "Terbuka"}
                      </span>
                    ) : course.hasPendingOrder ? (
                      <span className="badge badge-gold">Menunggu konfirmasi</span>
                    ) : null}
                  </div>

                  <h3 className="course-title">{course.title}</h3>
                  <p className="course-subtitle">{course.subtitle}</p>

                  <div className="course-meta-row">
                    <span className="course-meta-item">
                      <Clock size={16} strokeWidth={1.5} /> {course.durationHours} jam
                    </span>
                    <span className="course-meta-item">
                      <BookOpen size={16} strokeWidth={1.5} /> {course.lessonCount} materi
                    </span>
                    <span
                      className="tabular"
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontWeight: 500,
                        color: "var(--ink-primary)",
                        fontSize: "0.86rem",
                      }}
                    >
                      {course.price > 0 ? `Mulai ${formatRupiah(course.price)}` : "Gratis"}
                    </span>
                  </div>

                  {isUnlocked && (
                    <div style={{ marginBottom: 16 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.8rem",
                          color: "var(--ink-secondary)",
                          marginBottom: 6,
                        }}
                      >
                        <span>Progres belajar</span>
                        <span className="tabular" style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                          {course.userProgressPct}%
                        </span>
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
                    href={isUnlocked ? `/learn/${course.slug}` : `/courses/${course.slug}`}
                    id={`course-cta-${course.slug}`}
                    className={`btn ${isUnlocked ? "btn-primary" : "btn-secondary"}`}
                    style={{ width: "100%" }}
                  >
                    <span>{isUnlocked ? "Lanjutkan belajar" : "Lihat silabus & beli"}</span>
                    <ArrowRight size={16} strokeWidth={1.5} />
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
