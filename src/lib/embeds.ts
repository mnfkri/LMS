function isSafeHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const EMBED_HOSTS = new Set([
  "www.youtube.com",
  "youtube.com",
  "www.youtube-nocookie.com",
  "youtu.be",
  "player.vimeo.com",
  "vimeo.com",
  "drive.google.com",
  "docs.google.com",
  "view.officeapps.live.com",
]);

function isAllowedEmbedHost(url: string): boolean {
  try {
    return EMBED_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** Returns the URL only if it is a well-formed https URL (safe for href / link targets). */
export function safeHttpsUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const url = raw.trim();
  return url && isSafeHttpsUrl(url) ? url : null;
}

export function toVideoEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const url = raw.trim();
  if (!url || !isSafeHttpsUrl(url)) return null;

  const ytWatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/);
  if (ytWatch) {
    return `https://www.youtube.com/embed/${ytWatch[1]}?rel=0&modestbranding=1`;
  }

  if (url.includes("youtube.com/embed/") || url.includes("player.vimeo.com/video/")) {
    return isAllowedEmbedHost(url) ? url : null;
  }

  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) {
    return `https://player.vimeo.com/video/${vimeo[1]}`;
  }

  const gDrive = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gDrive) {
    return `https://drive.google.com/file/d/${gDrive[1]}/preview`;
  }

  // Unknown hosts are never embedded (prevents arbitrary third-party pages inside an iframe).
  return isAllowedEmbedHost(url) ? url : null;
}

export function toPptEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const url = raw.trim();
  if (!url || !isSafeHttpsUrl(url)) return null;

  const gSlides = url.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (gSlides) {
    return `https://docs.google.com/presentation/d/${gSlides[1]}/embed?start=false&loop=false&delayms=5000`;
  }

  const gDrive = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gDrive) {
    return `https://drive.google.com/file/d/${gDrive[1]}/preview`;
  }

  if (/\.(pptx?|odp)(\?.*)?$/i.test(url)) {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  }

  // Unknown hosts are never embedded (prevents arbitrary third-party pages inside an iframe).
  return isAllowedEmbedHost(url) ? url : null;
}

export function toExcelEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const url = raw.trim();
  if (!url || !isSafeHttpsUrl(url)) return null;

  // Google Sheets -> clean embedded preview
  const gSheets = url.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (gSheets) {
    return `https://docs.google.com/spreadsheets/d/${gSheets[1]}/preview`;
  }

  // Google Drive uploaded .xlsx file -> preview
  const gDrive = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gDrive) {
    return `https://drive.google.com/file/d/${gDrive[1]}/preview`;
  }

  // Direct .xlsx/.xls/.csv -> Office Web Viewer
  if (/\.(xlsx?|csv)(\?.*)?$/i.test(url)) {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  }

  // Unknown hosts are never embedded (prevents arbitrary third-party pages inside an iframe).
  return isAllowedEmbedHost(url) ? url : null;
}
