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

    // Best-effort: auto-lock files inside folder against viewer download/print/copy
    await lockDriveFolderFiles(folderId).catch((err) => {
      console.warn("Auto-lock Drive folder warning:", err);
    });

    return { ok: true, permissionId: String(data.id || "") };
  } catch (err) {
    console.error("Grant Drive Viewer error:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memberikan akses Google Drive.",
    };
  }
}

export async function lockDriveFolderFiles(
  folderIdOrUrl: string | null | undefined
): Promise<{ ok: boolean; lockedCount: number; alreadyLockedCount: number; skipped?: boolean; error?: string }> {
  const rootFolderId = extractDriveFolderId(folderIdOrUrl);
  if (!rootFolderId) {
    return {
      ok: false,
      lockedCount: 0,
      alreadyLockedCount: 0,
      skipped: true,
      error: "Folder ID Google Drive belum diatur pada kursus ini.",
    };
  }

  if (!isGoogleDriveConfigured()) {
    return {
      ok: false,
      lockedCount: 0,
      alreadyLockedCount: 0,
      skipped: true,
      error: "GOOGLE_SERVICE_ACCOUNT_EMAIL / PRIVATE_KEY belum diatur di Environment Variables.",
    };
  }

  try {
    const accessToken = await getServiceAccountAccessToken();
    const saEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "Service Account";

    // Verify folder exists and Service Account has Editor permission
    const folderCheckRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(rootFolderId)}?fields=${encodeURIComponent(
        "id,name,capabilities(canEdit)"
      )}&supportsAllDrives=true`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!folderCheckRes.ok) {
      return {
        ok: false,
        lockedCount: 0,
        alreadyLockedCount: 0,
        error: `Folder Drive tidak dapat diakses oleh Service Account (${saEmail}). Pastikan folder sudah di-share ke email tersebut sebagai Editor.`,
      };
    }

    const folderMeta = (await folderCheckRes.json()) as {
      id?: string;
      name?: string;
      capabilities?: { canEdit?: boolean };
    };

    if (folderMeta.capabilities && folderMeta.capabilities.canEdit === false) {
      return {
        ok: false,
        lockedCount: 0,
        alreadyLockedCount: 0,
        error: `Service Account (${saEmail}) hanya memiliki akses Viewer pada folder "${folderMeta.name || rootFolderId}". Ubah izinnya menjadi Editor di Google Drive agar file dapat dikunci.`,
      };
    }

    const visitedFolders = new Set<string>();
    const queue: Array<{ id: string; depth: number }> = [{ id: rootFolderId, depth: 0 }];
    let lockedCount = 0;
    let alreadyLockedCount = 0;

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visitedFolders.has(current.id) || current.depth > 3) continue;
      visitedFolders.add(current.id);

      const query = `'${current.id.replace(/'/g, "\\'")}' in parents and trashed = false`;
      const listRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=${encodeURIComponent(
          "files(id,name,mimeType,copyRequiresWriterPermission)"
        )}&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (!listRes.ok) {
        const errData = await listRes.json().catch(() => ({}));
        return {
          ok: false,
          lockedCount,
          alreadyLockedCount,
          error: errData?.error?.message || `Gagal membaca isi folder Drive (${listRes.status})`,
        };
      }

      const listData = (await listRes.json()) as {
        files?: Array<{
          id: string;
          name?: string;
          mimeType?: string;
          copyRequiresWriterPermission?: boolean;
        }>;
      };

      for (const file of listData.files || []) {
        if (file.mimeType === "application/vnd.google-apps.folder") {
          queue.push({ id: file.id, depth: current.depth + 1 });
          continue;
        }

        if (file.copyRequiresWriterPermission === true) {
          alreadyLockedCount += 1;
          continue;
        }

        const patchRes = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?supportsAllDrives=true`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ copyRequiresWriterPermission: true }),
          }
        );

        if (patchRes.ok) {
          lockedCount += 1;
        } else {
          console.warn(`Gagal mengunci file Drive ${file.name || file.id}:`, patchRes.status);
        }
      }
    }

    return { ok: true, lockedCount, alreadyLockedCount };
  } catch (err) {
    console.error("Lock Drive folder files error:", err);
    return {
      ok: false,
      lockedCount: 0,
      alreadyLockedCount: 0,
      error: err instanceof Error ? err.message : "Gagal mengunci file Google Drive.",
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
