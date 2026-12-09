function isSafeHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function toVideoEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const url = raw.trim();
  if (!url || !isSafeHttpsUrl(url)) return null;

  // YouTube standard watch URL
  const ytWatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/);
  if (ytWatch) {
    return `https://www.youtube.com/embed/${ytWatch[1]}?rel=0&modestbranding=1`;
  }

  // Already embed URL
  if (url.includes("youtube.com/embed/") || url.includes("player.vimeo.com/video/")) {
    return url;
  }

  // Vimeo standard URL
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) {
    return `https://player.vimeo.com/video/${vimeo[1]}`;
  }

  // Google Drive private video file -> /preview iframe
  const gDrive = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gDrive) {
    return `https://drive.google.com/file/d/${gDrive[1]}/preview`;
  }

  return url;
}

export function toPptEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const url = raw.trim();
  if (!url || !isSafeHttpsUrl(url)) return null;

  // Google Slides: convert /edit or /view to /embed
  const gSlides = url.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (gSlides) {
    return `https://docs.google.com/presentation/d/${gSlides[1]}/embed?start=false&loop=false&delayms=5000`;
  }

  // Google Drive file preview (PDF / PPTX uploaded to Drive)
  const gDrive = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gDrive) {
    return `https://drive.google.com/file/d/${gDrive[1]}/preview`;
  }

  // Direct .pptx or .ppt file -> Office Web Viewer
  if (/\.(pptx?|odp)(\?.*)?$/i.test(url)) {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  }

  return url;
}
