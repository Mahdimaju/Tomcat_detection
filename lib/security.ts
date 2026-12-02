import crypto from "node:crypto";

export const ADMIN_COOKIE_NAME = "rt_admin_session";
const MAX_IMAGE_BYTES = 1_048_576; // 1 MB

// shortcut: in-memory sliding window rate limit, upgrade to Upstash Redis / Postgres for multi-instance production
const rateBuckets = new Map<string, number[]>();

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "radartomcat-bjm-dev-secret-change-me"
  );
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "banjarmasin2026";
}

export function isUsingDefaultAdminPassword(): boolean {
  return !process.env.ADMIN_PASSWORD;
}

export function hashReporter(ip: string, userAgent: string): string {
  const salt = getSigningSecret();
  return crypto
    .createHash("sha256")
    .update(`${salt}:${ip}:${userAgent.slice(0, 120)}`)
    .digest("hex");
}

export function getRequestClientMeta(request: Request): {
  ip: string;
  userAgent: string;
  reporterHash: string;
} {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";
  const userAgent = request.headers.get("user-agent") || "unknown";
  return { ip, userAgent, reporterHash: hashReporter(ip, userAgent) };
}

export function checkRateLimit(
  bucket: string,
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const compositeKey = `${bucket}:${key}`;
  const existing = (rateBuckets.get(compositeKey) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (existing.length >= limit) {
    rateBuckets.set(compositeKey, existing);
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing[0] + windowMs,
    };
  }

  existing.push(now);
  rateBuckets.set(compositeKey, existing);
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.length),
    resetAt: existing[0] + windowMs,
  };
}

export function resetRateLimitsForTests(): void {
  rateBuckets.clear();
}

export async function verifyTurnstileToken(
  token: string | undefined | null,
  ip: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: true, skipped: true };
  }
  if (!token) {
    return { ok: false, error: "Verifikasi anti-spam diperlukan." };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: ip,
    });
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      }
    );
    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: "Verifikasi anti-spam tidak valid. Muat ulang dan coba lagi." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Gagal memeriksa verifikasi anti-spam." };
  }
}

/**
 * Menghapus segmen APP1 (EXIF/GPS) dari buffer JPEG agar metadata kamera tidak tersimpan.
 */
export function stripJpegExif(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }
  const parts: Buffer[] = [buffer.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    if (marker === 0xda || marker === 0xd9) {
      parts.push(buffer.subarray(offset));
      return Buffer.concat(parts);
    }
    const segLen = buffer.readUInt16BE(offset + 2);
    if (segLen < 2 || offset + 2 + segLen > buffer.length) break;
    // Skip APP1 (0xE1 EXIF/XMP) and APP2 (0xE2 ICC/metadata)
    if (marker !== 0xe1 && marker !== 0xe2) {
      parts.push(buffer.subarray(offset, offset + 2 + segLen));
    }
    offset += 2 + segLen;
  }
  return Buffer.concat(parts);
}

export function sanitizeImageDataUrl(input: string | null | undefined): {
  ok: boolean;
  dataUrl: string | null;
  bytes?: number;
  mime?: string;
  buffer?: Buffer;
  error?: string;
} {
  if (!input) return { ok: true, dataUrl: null };
  const match = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(
    input.trim()
  );
  if (!match) {
    return {
      ok: false,
      dataUrl: null,
      error: "Format gambar harus WebP, JPEG, atau PNG.",
    };
  }
  const mime = match[1];
  let buf: Buffer = Buffer.from(match[2], "base64");
  if (buf.length === 0) {
    return { ok: false, dataUrl: null, error: "File gambar kosong." };
  }
  if (buf.length > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      dataUrl: null,
      error: "Ukuran gambar melebihi batas maksimal 1 MB.",
    };
  }
  if (mime === "image/jpeg") {
    buf = stripJpegExif(buf);
  }
  return {
    ok: true,
    dataUrl: `data:${mime};base64,${buf.toString("base64")}`,
    bytes: buf.length,
    mime,
    buffer: buf,
  };
}

export function createAdminSessionToken(): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000; // 12 jam
  const payload = `admin.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "admin") return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;

  const payload = `${parts[0]}.${parts[1]}`;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");

  const actualBuf = Buffer.from(parts[2], "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
