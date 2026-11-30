// Turn a picture the athlete picked into a small plain PNG.
//
// The picture is drawn onto a canvas and read back as pixels, so whatever else was in the file
// (location data, comments, anything hidden) is gone. SVG files are turned away because they
// can carry code. Nothing is uploaded: this all happens on the athlete's device.

import { cleanLogo, MAX_LOGO_CHARS } from "@/lib/device";

export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_LOGO_FILE = 8_000_000;
export type LogoResult = { ok: true; dataUrl: string } | { ok: false; why: string };

export async function shrinkLogo(file: File): Promise<LogoResult> {
  if (!LOGO_TYPES.includes(file.type)) return { ok: false, why: "Use a PNG or JPG picture." };
  if (file.size > MAX_LOGO_FILE) return { ok: false, why: "That picture is too big. Use one under 8 MB." };
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { ok: false, why: "That file could not be read as a picture." };
  }
  try {
    for (const side of [256, 192, 128, 96]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) break;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/png");
      if (dataUrl.length <= MAX_LOGO_CHARS && cleanLogo(dataUrl)) return { ok: true, dataUrl };
    }
    return { ok: false, why: "That picture has too much detail. Try a simpler logo." };
  } finally {
    bitmap.close();
  }
}
