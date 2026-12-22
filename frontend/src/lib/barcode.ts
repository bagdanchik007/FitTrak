import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from "@zxing/library";

export function createScanner() {
  const reader = new MultiFormatReader();
  reader.setHints(
    new Map<DecodeHintType, unknown>([
      [
        DecodeHintType.POSSIBLE_FORMATS,
        [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A],
      ],
      [DecodeHintType.TRY_HARDER, true],
    ]),
  );
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  return (source: HTMLVideoElement | HTMLImageElement, rotate = false) => {
    const live = source instanceof HTMLVideoElement;
    const w = live ? source.videoWidth : source.naturalWidth;
    const h = live ? source.videoHeight : source.naturalHeight;
    if (!w || !h) return null;
    const scale = Math.min(1, (live ? 1280 : 1920) / Math.max(w, h));
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    canvas.width = rotate ? height : width;
    canvas.height = rotate ? width : height;
    if (rotate) {
      ctx.translate(height, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.drawImage(source, 0, 0, width, height);
    const rows = live ? Math.min(canvas.height, 240) : canvas.height;
    const { data } = ctx.getImageData(
      0,
      Math.floor((canvas.height - rows) / 2),
      canvas.width,
      rows,
    );
    const gray = new Uint8ClampedArray(canvas.width * rows);
    for (let i = 0; i < gray.length; i++) {
      const j = i * 4;
      gray[i] = (data[j] + 2 * data[j + 1] + data[j + 2]) >> 2;
    }
    const bitmap = new BinaryBitmap(
      new HybridBinarizer(new RGBLuminanceSource(gray, canvas.width, rows)),
    );
    try {
      const code = reader.decodeWithState(bitmap).getText();
      return /^(?:\d{8}|\d{12,13})$/.test(code) ? code : null;
    } catch {
      return null;
    } finally {
      reader.reset();
    }
  };
}
