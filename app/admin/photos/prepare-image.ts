import { DISPLAY_EDGE, PREVIEW_EDGE, MAX_DISPLAY_BYTES } from "@/lib/photo-media";

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob?.type === "image/webp"
      ? resolve(blob) : reject(new Error("Trình duyệt chưa hỗ trợ tạo WebP. Hãy dùng Chrome/Edge mới.")), "image/webp", quality);
  });
}

async function resize(image: HTMLImageElement, edge: number, quality: number) {
  const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Không thể xử lý ảnh.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await encode(canvas, quality);
    if (blob.size > MAX_DISPLAY_BYTES) throw Error("Ảnh WebP vượt giới hạn 8 MB.");
    return blob;
  } finally {
    canvas.width = 1; canvas.height = 1;
  }
}

// Browser creates only display variants. The original File is uploaded unchanged.
export async function prepareImage(file: File) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(Error("Không đọc được ảnh. Hãy chọn JPG, PNG hoặc WebP."));
      image.src = url;
    });
    const width = image.naturalWidth, height = image.naturalHeight;
    if (!width || !height || width * height > 80000000 || width>30000 || height>30000)
      throw Error("Ảnh quá lớn để xử lý trong trình duyệt (tối đa 80 megapixel).");
    const preview = await resize(image, PREVIEW_EDGE, .85);
    const display = await resize(image, DISPLAY_EDGE, .92);
    return { width, height, preview, display };
  } finally {
    image.src = "";
    URL.revokeObjectURL(url);
  }
}
