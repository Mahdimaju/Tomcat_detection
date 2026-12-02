export interface CompressedPhotoResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
  visualHints: {
    orangeRatio: number;
    darkRatio: number;
    contrastPairs: number;
  };
}

/**
 * Mengompresi foto di sisi klien ke WebP (menggambar ulang ke Canvas otomatis menghapus EXIF/GPS)
 * sekaligus mengekstrak rasio warna oranye-hitam untuk fallback analisis lokal.
 */
export async function compressPhotoClient(
  file: File,
  maxDimension = 1080
): Promise<CompressedPhotoResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas browser tidak tersedia.");

    ctx.drawImage(img, 0, 0, width, height);

    // Sampling pusat gambar (60% area tengah) untuk ciri warna belang oranye-hitam
    const sampleSize = 96;
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = sampleSize;
    sampleCanvas.height = sampleSize;
    const sCtx = sampleCanvas.getContext("2d");
    let orangeRatio = 0;
    let darkRatio = 0;
    let contrastPairs = 0;

    if (sCtx) {
      const cropX = Math.floor(width * 0.2);
      const cropY = Math.floor(height * 0.2);
      const cropW = Math.max(1, Math.floor(width * 0.6));
      const cropH = Math.max(1, Math.floor(height * 0.6));
      sCtx.drawImage(
        canvas,
        cropX,
        cropY,
        cropW,
        cropH,
        0,
        0,
        sampleSize,
        sampleSize
      );
      const pixels = sCtx.getImageData(0, 0, sampleSize, sampleSize).data;
      let orangeCount = 0;
      let darkCount = 0;
      let transitionCount = 0;
      let prevState: "o" | "d" | "n" = "n";
      const total = sampleSize * sampleSize;

      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const isOrange = r > 145 && g > 45 && g < 155 && b < 85 && r - b > 80;
        const isDark = r < 60 && g < 60 && b < 68;
        let state: "o" | "d" | "n" = "n";
        if (isOrange) {
          orangeCount++;
          state = "o";
        } else if (isDark) {
          darkCount++;
          state = "d";
        }
        if (
          (prevState === "o" && state === "d") ||
          (prevState === "d" && state === "o")
        ) {
          transitionCount++;
        }
        prevState = state;
      }

      orangeRatio = Math.round((orangeCount / total) * 1000) / 1000;
      darkRatio = Math.round((darkCount / total) * 1000) / 1000;
      contrastPairs = Math.round((transitionCount / (total * 0.1)) * 1000) / 1000;
    }

    let quality = 0.8;
    let dataUrl = canvas.toDataURL("image/webp", quality);
    // Fallback JPEG bila browser lama tidak mendukung encode WebP
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    // Turunkan kualitas bila masih di atas ~450 KB agar ringan di jaringan seluler 4G
    while (dataUrl.length * 0.75 > 450_000 && quality > 0.35) {
      quality -= 0.15;
      const format = dataUrl.startsWith("data:image/webp")
        ? "image/webp"
        : "image/jpeg";
      dataUrl = canvas.toDataURL(format, quality);
    }

    const approxBytes = Math.round(((dataUrl.split(",")[1]?.length ?? 0) * 3) / 4);
    return {
      dataUrl,
      sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
      width,
      height,
      visualHints: { orangeRatio, darkRatio, contrastPairs },
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const PENDING_REPORT_DRAFT_KEY = "radartomcat_pending_scan_v1";

export interface PendingScanDraft {
  photoDataUrl: string;
  sizeKb: number;
  aiIsTomcat: boolean;
  aiConfidence: number;
  aiLabel: string;
}
