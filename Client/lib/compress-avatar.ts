export const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const AVATAR_MAX_DIMENSION = 800;
const AVATAR_QUALITY = 0.82;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("Could not read avatar image."));
    };

    image.src = imageUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

function getCompressedAvatarName(fileName: string, type: string) {
  const extension = type === "image/webp" ? "webp" : "jpg";
  const baseName = fileName.replace(/\.[^/.]+$/, "") || "avatar";

  return `${baseName}.${extension}`;
}

export async function compressAvatarFile(file: File) {
  if (!AVATAR_TYPES.has(file.type)) {
    throw new Error("Upload a PNG, JPG, or WebP image.");
  }

  if (file.size > MAX_AVATAR_SIZE) {
    throw new Error("Avatar must be smaller than 5MB.");
  }

  const image = await loadImage(file);
  const scale = Math.min(
    AVATAR_MAX_DIMENSION / image.naturalWidth,
    AVATAR_MAX_DIMENSION / image.naturalHeight,
    1,
  );
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  if (scale === 1 && file.size <= 512 * 1024) {
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not optimize avatar image.");
  }

  context.drawImage(image, 0, 0, width, height);

  const blob =
    (await canvasToBlob(canvas, "image/webp", AVATAR_QUALITY)) ??
    (await canvasToBlob(canvas, "image/jpeg", 0.86));

  if (!blob) {
    throw new Error("Could not optimize avatar image.");
  }

  return new File([blob], getCompressedAvatarName(file.name, blob.type), {
    type: blob.type,
    lastModified: Date.now(),
  });
}
