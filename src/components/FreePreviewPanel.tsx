"use client";

import { useState } from "react";
import { PlayCircle, X } from "lucide-react";
import { toVideoEmbedUrl } from "@/lib/embeds";

export function FreePreviewPanel({
  lessonTitle,
  videoUrl,
  content,
}: {
  lessonTitle: string;
  videoUrl: string | null;
  content: string;
}) {
  const [open, setOpen] = useState(false);
  const embedUrl = toVideoEmbedUrl(videoUrl);

  return (
    <div style={{ marginTop: 12 }}>
      <button
        type="button"
        id="btn-free-preview"
        className="btn btn-secondary btn-sm"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={16} strokeWidth={1.5} /> : <PlayCircle size={16} strokeWidth={1.5} />}
        <span>{open ? "Tutup pratinjau" : "Pratinjau gratis materi 1"}</span>
      </button>

      {open && (
        <div
          className="surface-card"
          style={{
            marginTop: 12,
            padding: 20,
            background: "var(--bg-canvas)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div>
              <span className="badge badge-emerald" style={{ marginBottom: 4 }}>Pratinjau gratis</span>
              <div style={{ fontWeight: 600, fontSize: "0.96rem" }}>{lessonTitle}</div>
            </div>
          </div>

          {embedUrl && (
            <div
              style={{
                width: "100%",
                aspectRatio: "16 / 9",
                borderRadius: "var(--radius-sm)",
                overflow: "hidden",
                background: "#0B1220",
                marginBottom: 16,
              }}
            >
              <iframe
                src={embedUrl}
                title={lessonTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ width: "100%", height: "100%", border: 0 }}
              />
            </div>
          )}

          <p style={{ fontSize: "0.875rem", color: "var(--ink-secondary)", whiteSpace: "pre-line" }}>
            {content.replace(/###\s*/g, "").replace(/\*\*/g, "").slice(0, 480)}...
          </p>
        </div>
      )}
    </div>
  );
}
