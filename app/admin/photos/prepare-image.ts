import { DISPLAY_EDGE, PREVIEW_EDGE, MAX_DISPLAY_BYTES, displayImageTypes, type PhotoDisplayFormat } from "@/lib/photo-media";

function encode(canvas: HTMLCanvasElement, format: PhotoDisplayFormat, quality: number): Promise<Blob | null> {
  const mime = displayImageTypes[format];
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(blob => {
        // Safari can return PNG instead of the requested WebP. Never label that as WebP.
        resolve(blob && blob.size > 0 && blob.type === mime ? blob : null);
      }, mime, quality);
    } catch (error) {
      reject(error);
    }
  });
}

async function resize(image: HTMLImageElement, edge: number, quality: number, format: PhotoDisplayFormat): Promise<Blob | null> {
  const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Không thể xử lý ảnh.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    // JPEG cannot store transparency. Use a white background rather than black.
    if (format === "jpg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await encode(canvas, format, quality);
    if (!blob) return null;
    if (blob.size <= MAX_DISPLAY_BYTES) return blob;
    // For a particularly detailed photo, try a lower quality before refusing it.
    const smaller = await encode(canvas, format, .75);
    return smaller && smaller.size <= MAX_DISPLAY_BYTES ? smaller : null;
  } finally {
    // Release Canvas backing memory promptly, especially on iOS.
    canvas.width = 1; canvas.height = 1;
  }
}

async function makeVariants(image: HTMLImageElement, format: PhotoDisplayFormat) {
  const preview = await resize(image, PREVIEW_EDGE, .85, format);
  if (!preview) return null;
  const display = await resize(image, DISPLAY_EDGE, .92, format);
  if (!display) return null;
  return { preview, display, format };
}

// WebP first. If unavailable, generate two real JPEG files instead.
// The original File is uploaded unchanged, regardless of the display format.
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

    const variants = await makeVariants(image, "webp").catch(() => null)
      ?? await makeVariants(image, "jpg");
    if (!variants) throw Error("Không thể tạo ảnh tối ưu (tối đa 8 MB/bản). Hãy chọn ảnh nhỏ hơn.");
    return { width, height, ...variants };
  } finally {
    image.onload = null;
    image.onerror = null;
    image.src = "";
    URL.revokeObjectURL(url);
  }
}
