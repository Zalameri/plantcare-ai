export const MAX_IMAGE_DIMENSION = 1280;
export const JPEG_QUALITY = 0.88;

/** Size after shrinking so the longest side is at most `maxDim`. Never enlarges, never returns 0. */
export function scaledSize(width: number, height: number, maxDim = MAX_IMAGE_DIMENSION) {
  const longest = Math.max(width, height);
  const scale = longest > 0 ? Math.min(1, maxDim / longest) : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Reads an image file and returns a JPEG data URL no larger than 1280px on its longest side.
 * If the browser cannot decode the image or has no canvas, the original data URL is returned.
 */
export function fileToResizedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const size = scaledSize(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = size.width;
        canvas.height = size.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
