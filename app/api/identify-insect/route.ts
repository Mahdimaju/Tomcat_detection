import { NextResponse } from "next/server";
import {
  checkRateLimit,
  getRequestClientMeta,
  sanitizeImageDataUrl,
  verifyTurnstileToken,
} from "@/lib/security";
import type { IdentifyInsectResult } from "@/lib/types";

const ONE_HOUR_MS = 60 * 60 * 1000;
const DISCLAIMER =
  "Hasil identifikasi ini bersifat panduan awal untuk kewaspadaan warga, bukan pengganti pemeriksaan tenaga medis atau entomolog.";

interface VisualHints {
  orangeRatio?: number;
  darkRatio?: number;
  contrastPairs?: number;
}

async function analyzeWithGemini(
  mime: string,
  base64Data: string
): Promise<IdentifyInsectResult | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    "Anda adalah sistem identifikasi lapangan untuk serangga Tomcat (Paederus fuscipes / rove beetle) di Banjarmasin, Indonesia.",
    "Analisis gambar ini dan kembalikan HANYA JSON valid dengan struktur persis:",
    '{"is_tomcat": boolean, "status": "likely_tomcat" | "similar_caution" | "not_tomcat", "confidence": number (0.00-1.00), "label": string (Bahasa Indonesia singkat), "visual_notes": [string, string], "warning": string}',
    "Ciri Paederus: tubuh ramping memanjang 7-10 mm, kepala hitam, dada (pronotum) oranye kemerahan, sayap pendek (elytra) hitam kebiruan, perut belang oranye dan ujung hitam.",
    "Jika bukan serangga atau gambar buram, set is_tomcat=false, status='not_tomcat' atau 'similar_caution' dengan alasan jujur dalam Bahasa Indonesia tanpa tanda em dash.",
  ].join("\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mime, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      }),
    }
  );

  if (!res.ok) return null;
  const payload = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;

  const parsed = JSON.parse(text) as Partial<IdentifyInsectResult>;
  const confidence =
    typeof parsed.confidence === "number" && Number.isFinite(parsed.confidence)
      ? Math.max(0, Math.min(1, Math.round(parsed.confidence * 100) / 100))
      : 0.5;
  const status =
    parsed.status === "likely_tomcat" ||
    parsed.status === "similar_caution" ||
    parsed.status === "not_tomcat"
      ? parsed.status
      : parsed.is_tomcat
        ? "likely_tomcat"
        : "not_tomcat";

  return {
    is_tomcat: Boolean(parsed.is_tomcat),
    status,
    confidence,
    label:
      typeof parsed.label === "string" && parsed.label.trim()
        ? parsed.label.trim()
        : status === "likely_tomcat"
          ? "Kemungkinan Besar Tomcat (Paederus)"
          : status === "similar_caution"
            ? "Mirip / Perlu Waspada"
            : "Bukan Tomcat",
    visual_notes:
      Array.isArray(parsed.visual_notes) && parsed.visual_notes.length > 0
        ? parsed.visual_notes.slice(0, 3).map(String)
        : ["Analisis visual selesai berdasarkan pola warna dan siluet tubuh."],
    warning:
      typeof parsed.warning === "string" && parsed.warning.trim()
        ? parsed.warning.trim()
        : status === "not_tomcat"
          ? "Tetap singkirkan serangga dengan tisu atau kertas bila ragu."
          : "JANGAN DITEPUK ATAU DIPENCET. Tiup atau singkirkan memakai kertas.",
    engine: "gemini_vision",
    disclaimer: DISCLAIMER,
  };
}

// shortcut: deterministic pixel-color heuristic fallback when GEMINI_API_KEY is unset, upgrade by setting GEMINI_API_KEY in .env.local
function analyzeWithLocalHeuristic(hints: VisualHints): IdentifyInsectResult {
  const orange = Math.max(0, Math.min(1, Number(hints.orangeRatio ?? 0)));
  const dark = Math.max(0, Math.min(1, Number(hints.darkRatio ?? 0)));
  const transitions = Math.max(0, Math.min(1, Number(hints.contrastPairs ?? 0)));

  const hasOrangeDarkPair = orange >= 0.04 && dark >= 0.06;
  const strongTomcatBand =
    orange >= 0.07 && dark >= 0.1 && transitions >= 0.06;

  if (strongTomcatBand) {
    const score = Math.min(
      0.92,
      Math.round((0.76 + orange * 0.4 + transitions * 0.35) * 100) / 100
    );
    return {
      is_tomcat: true,
      status: "likely_tomcat",
      confidence: score,
      label: "Kemungkinan Besar Tomcat (Paederus)",
      visual_notes: [
        `Terdeteksi kombinasi warna oranye kemerahan (${Math.round(orange * 100)}%) dan segmen gelap (${Math.round(dark * 100)}%) yang konsisten dengan pola belang Paederus.`,
        "Terbaca transisi kontras warna gelap-oranye pada area objek foto.",
        "Catatan mesin: berjalan pada mode heuristik warna lokal (atur GEMINI_API_KEY untuk analisis Vision AI penuh).",
      ],
      warning:
        "JANGAN DITEPUK ATAU DIPENCET. Singkirkan menggunakan kertas atau tiup perlahan.",
      engine: "local_heuristic",
      disclaimer: DISCLAIMER,
    };
  }

  if (hasOrangeDarkPair || orange >= 0.035) {
    const score = Math.min(
      0.72,
      Math.round((0.52 + orange * 0.5 + dark * 0.25) * 100) / 100
    );
    return {
      is_tomcat: false,
      status: "similar_caution",
      confidence: score,
      label: "Mirip / Perlu Waspada",
      visual_notes: [
        `Terdeteksi sedikit elemen warna oranye/cokelat kemerahan (${Math.round(orange * 100)}%) namun pola belang tubuh belum tegas.`,
        "Bisa berupa semut api, kumbang kecil, atau foto diambil terlalu jauh / kurang cahaya.",
        "Catatan mesin: berjalan pada mode heuristik warna lokal (atur GEMINI_API_KEY untuk analisis Vision AI penuh).",
      ],
      warning:
        "Perlakukan seperti tomcat sampai pasti: jangan ditepuk di kulit, singkirkan dengan kertas.",
      engine: "local_heuristic",
      disclaimer: DISCLAIMER,
    };
  }

  return {
    is_tomcat: false,
    status: "not_tomcat",
    confidence: 0.78,
    label: "Bukan Tomcat",
    visual_notes: [
      "Tidak ditemukan kombinasi warna belang oranye kemerahan dan hitam khas Paederus pada foto ini.",
      "Pastikan objek serangga berada dekat di tengah frame dengan pencahayaan cukup bila ingin memindai ulang.",
      "Catatan mesin: berjalan pada mode heuristik warna lokal (atur GEMINI_API_KEY untuk analisis Vision AI penuh).",
    ],
    warning:
      "Bila serangga masih mencurigakan, tetap hindari memencetnya langsung di kulit.",
    engine: "local_heuristic",
    disclaimer: DISCLAIMER,
  };
}

export async function POST(request: Request) {
  const { ip, reporterHash } = getRequestClientMeta(request);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const turnstile = await verifyTurnstileToken(
    typeof body.turnstile_token === "string" ? body.turnstile_token : undefined,
    ip
  );
  if (!turnstile.ok) {
    return NextResponse.json({ error: turnstile.error }, { status: 403 });
  }

  const rate = checkRateLimit("identify", reporterHash, 5, ONE_HOUR_MS);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Batas 5 pemindaian per jam tercapai. Anda tetap dapat membandingkan ciri visual di bawah atau langsung melapor.",
        reset_at: new Date(rate.resetAt).toISOString(),
      },
      { status: 429 }
    );
  }

  const imgCheck = sanitizeImageDataUrl(
    typeof body.image_data_url === "string" ? body.image_data_url : null
  );
  if (!imgCheck.ok || !imgCheck.dataUrl || !imgCheck.mime || !imgCheck.buffer) {
    return NextResponse.json(
      { error: imgCheck.error || "Unggah foto serangga terlebih dahulu." },
      { status: 400 }
    );
  }

  try {
    const aiResult = await analyzeWithGemini(
      imgCheck.mime,
      imgCheck.buffer.toString("base64")
    );
    if (aiResult) {
      return NextResponse.json({
        result: aiResult,
        remaining_quota: rate.remaining,
      });
    }
  } catch {
    // Fallback bersih ke heuristik lokal jika API eksternal gagal merespons
  }

  const hints =
    typeof body.visual_hints === "object" && body.visual_hints !== null
      ? (body.visual_hints as VisualHints)
      : {};
  const fallback = analyzeWithLocalHeuristic(hints);

  return NextResponse.json({
    result: fallback,
    remaining_quota: rate.remaining,
  });
}
