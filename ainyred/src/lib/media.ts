export type CompressionLevel = "alta" | "estandar" | "original";

const PRESETS: Record<
  CompressionLevel,
  { maxSize: number; quality: number; targetKb: number }
> = {
  alta: { maxSize: 900, quality: 0.45, targetKb: 55 },
  estandar: { maxSize: 1400, quality: 0.68, targetKb: 210 },
  original: { maxSize: 1900, quality: 0.86, targetKb: 900 }
};

export interface CompressedImage {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo procesar la imagen."));
    image.src = dataUrl;
  });
}

export function dataUrlSizeKb(dataUrl: string) {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.round((base64.length * 3) / 4 / 1024);
}

export async function compressImage(
  file: File,
  level: CompressionLevel = "estandar"
): Promise<CompressedImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("El archivo no es una imagen.");
  }
  const preset = PRESETS[level];
  const original = await readFile(file);
  const image = await loadImage(original);
  const scale = Math.min(1, preset.maxSize / Math.max(image.width, image.height));
  let width = Math.max(1, Math.round(image.width * scale));
  let height = Math.max(1, Math.round(image.height * scale));
  let quality = preset.quality;
  let dataUrl = "";
  let sizeKb = 0;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la imagen.");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    sizeKb = dataUrlSizeKb(dataUrl);
    if (sizeKb <= preset.targetKb) break;
    if (attempt >= 3) {
      width = Math.max(1, Math.round(width * 0.85));
      height = Math.max(1, Math.round(height * 0.85));
    }
    quality = Math.max(0.3, quality - 0.09);
  }

  return { dataUrl, sizeKb, width, height };
}

export async function compressAvatar(file: File) {
  return compressImage(file, "estandar");
}
