import crypto from "crypto";

export function extractDriveFolderId(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match full Google Drive folder URL: https://drive.google.com/drive/folders/<ID>
  const match = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];

  // Raw folder ID (alphanumeric, -, _)
  if (/^[a-zA-Z0-9_-]{10,120}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function isGoogleDriveConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
  );
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getServiceAccountAccessToken(): Promise<string> {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawPrivateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (!clientEmail || !rawPrivateKey) {
    throw new Error("Google Drive Service Account belum dikonfigurasi.");
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/drive",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${unsignedJwt}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Gagal mendapatkan token Google Drive: ${errText}`);
  }

  const data = await tokenRes.json();
  return String(data.access_token);
}

export async function grantDriveFolderViewer(
  folderIdOrUrl: string | null | undefined,
  email: string
): Promise<{ ok: boolean; permissionId?: string; skipped?: boolean; error?: string }> {
  const folderId = extractDriveFolderId(folderIdOrUrl);
  if (!folderId) {
    return { ok: false, skipped: true, error: "Folder ID Google Drive belum diatur pada kursus ini." };
  }

  if (!isGoogleDriveConfigured()) {
    return {
      ok: false,
      skipped: true,
      error: "GOOGLE_SERVICE_ACCOUNT_EMAIL / PRIVATE_KEY belum diatur di Environment Variables.",
    };
  }

  try {
    const accessToken = await getServiceAccountAccessToken();
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}/permissions?sendNotificationEmail=false&supportsAllDrives=true`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role: "reader",
          type: "user",
          emailAddress: email.trim().toLowerCase(),
        }),
      }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error?.message || `Google Drive API error (${res.status})`,
      };
    }

    return { ok: true, permissionId: String(data.id || "") };
  } catch (err) {
    console.error("Grant Drive Viewer error:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memberikan akses Google Drive.",
    };
  }
}

export async function revokeDriveFolderAccess(
  folderIdOrUrl: string | null | undefined,
  permissionId: string | null | undefined
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const folderId = extractDriveFolderId(folderIdOrUrl);
  if (!folderId || !permissionId) {
    return { ok: false, skipped: true, error: "Folder ID atau Permission ID tidak tersedia." };
  }

  if (!isGoogleDriveConfigured()) {
    return {
      ok: false,
      skipped: true,
      error: "GOOGLE_SERVICE_ACCOUNT_EMAIL / PRIVATE_KEY belum diatur di Environment Variables.",
    };
  }

  try {
    const accessToken = await getServiceAccountAccessToken();
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}/permissions/${encodeURIComponent(permissionId)}?supportsAllDrives=true`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!res.ok && res.status !== 404) {
      const data = await res.json().catch(() => ({}));
      return {
        ok: false,
        error: data?.error?.message || `Google Drive API error (${res.status})`,
      };
    }

    return { ok: true };
  } catch (err) {
    console.error("Revoke Drive Access error:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mencabut akses Google Drive.",
    };
  }
}
