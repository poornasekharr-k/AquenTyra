const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_INPUT_BYTES = 8 * 1024 * 1024; // 8 MB before compression
const MAX_DIMENSION = 1280;

export interface ProcessedWaterPhoto {
  previewDataUrl: string;
  compressedBlob: Blob;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  metadataStripped: boolean;
  fileName: string;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Please choose a JPG, PNG, or WebP photograph.";
  }
  if (file.size > MAX_INPUT_BYTES) {
    return "Please choose an image smaller than 8 MB.";
  }
  return null;
}

/**
 * Compresses the image client-side and redraws it on a clean HTML canvas.
 * Redrawing on a canvas automatically strips EXIF/GPS location metadata
 * before preview or upload to a private Supabase Storage bucket.
 */
export async function compressAndStripPhoto(file: File): Promise<ProcessedWaterPhoto> {
  const err = validateImageFile(file);
  if (err) throw new Error(err);

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode the selected image."));
      el.src = objectUrl;
    });

    let { naturalWidth: width, naturalHeight: height } = img;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const scale = MAX_DIMENSION / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable for image compression.");
    ctx.drawImage(img, 0, 0, width, height);

    const compressedBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Failed to compress image."));
        },
        "image/jpeg",
        0.78
      );
    });

    const previewDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Failed to generate image preview."));
      reader.readAsDataURL(compressedBlob);
    });

    const cleanBase = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");
    return {
      previewDataUrl,
      compressedBlob,
      originalBytes: file.size,
      compressedBytes: compressedBlob.size,
      width,
      height,
      metadataStripped: true,
      fileName: `${cleanBase}_clean.jpg`,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
