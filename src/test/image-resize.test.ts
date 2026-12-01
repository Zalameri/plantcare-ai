import { afterEach, describe, expect, it, vi } from "vitest";
import { fileToResizedDataUrl, scaledSize } from "@/lib/image-resize";

describe("scaledSize", () => {
  it("shrinks a landscape photo so the longest side is 1280", () => {
    expect(scaledSize(4000, 3000)).toEqual({ width: 1280, height: 960 });
  });
  it("shrinks a portrait photo so the longest side is 1280", () => {
    expect(scaledSize(3000, 4000)).toEqual({ width: 960, height: 1280 });
  });
  it("never enlarges a small image", () => {
    expect(scaledSize(640, 480)).toEqual({ width: 640, height: 480 });
  });
  it("keeps an image that is exactly at the limit", () => {
    expect(scaledSize(1280, 720)).toEqual({ width: 1280, height: 720 });
  });
  it("never returns a zero side for extreme aspect ratios", () => {
    expect(scaledSize(20000, 2)).toEqual({ width: 1280, height: 1 });
  });
  it("handles a zero-size image without NaN", () => {
    expect(scaledSize(0, 0)).toEqual({ width: 1, height: 1 });
  });
});

describe("fileToResizedDataUrl", () => {
  const OriginalImage = globalThis.Image;
  afterEach(() => {
    globalThis.Image = OriginalImage;
    vi.restoreAllMocks();
  });

  function fakeImage(behaviour: "load" | "error", width = 4000, height = 3000) {
    class FakeImage {
      width = width;
      height = height;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => (behaviour === "load" ? this.onload?.() : this.onerror?.()));
      }
    }
    globalThis.Image = FakeImage as unknown as typeof Image;
  }

  const file = new File(["abc"], "leaf.png", { type: "image/png" });

  it("draws a downscaled canvas and returns it as JPEG", async () => {
    fakeImage("load");
    const drawImage = vi.fn();
    const toDataURL = vi.fn(() => "data:image/jpeg;base64,RESIZED");
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage }), toDataURL };
    vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLCanvasElement);

    await expect(fileToResizedDataUrl(file)).resolves.toBe("data:image/jpeg;base64,RESIZED");
    expect([canvas.width, canvas.height]).toEqual([1280, 960]);
    expect(toDataURL).toHaveBeenCalledWith("image/jpeg", 0.88);
    expect(drawImage).toHaveBeenCalledOnce();
  });

  it("returns the original data URL when the image cannot be decoded", async () => {
    fakeImage("error");
    const result = await fileToResizedDataUrl(file);
    expect(result.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("returns the original data URL when no 2D canvas is available", async () => {
    fakeImage("load");
    const canvas = { width: 0, height: 0, getContext: () => null, toDataURL: vi.fn() };
    vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLCanvasElement);
    const result = await fileToResizedDataUrl(file);
    expect(result.startsWith("data:image/png;base64,")).toBe(true);
    expect(canvas.toDataURL).not.toHaveBeenCalled();
  });
});
