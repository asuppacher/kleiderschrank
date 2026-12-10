/**
 * Turns a picked picture (usually a cut-out PNG with transparency) into
 * - the stored picture: WebP with alpha channel, longest edge at most 1.600 px
 * - a preview: WebP, longest edge about 400 px, for grid views.
 * The display background is never drawn into the picture.
 */
export const FULL_MAX_EDGE = 1600;
export const THUMB_MAX_EDGE = 400;
const FULL_QUALITY = 0.86;
const THUMB_QUALITY = 0.8;

export interface ProcessedImage {
  full: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: Blob): Promise<Source> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => undefined };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function releaseCanvas(canvas: HTMLCanvasElement) {
  // Frees the pixel memory right away (important on iPhone).
  canvas.width = 0;
  canvas.height = 0;
}

/** Scales down in halving steps for a clean result, then to the exact target size. */
function scaleTo(source: Source, maxEdge: number): HTMLCanvasElement {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  const targetW = Math.max(1, Math.round(source.width * scale));
  const targetH = Math.max(1, Math.round(source.height * scale));

  let current: CanvasImageSource = source.image;
  let cw = source.width;
  let ch = source.height;
  const temps: HTMLCanvasElement[] = [];
  while (cw / 2 >= targetW && ch / 2 >= targetH) {
    const step = makeCanvas(Math.round(cw / 2), Math.round(ch / 2));
    const ctx = step.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, 0, 0, step.width, step.height);
    temps.push(step);
    current = step;
    cw = step.width;
    ch = step.height;
  }
  const out = makeCanvas(targetW, targetH);
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(current, 0, 0, targetW, targetH);
  temps.forEach(releaseCanvas);
  return out;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

let nativeWebp: Promise<boolean> | null = null;

/** Safari can display WebP but (so far) not create it; this detects native support once. */
export function supportsNativeWebp(): Promise<boolean> {
  if (!nativeWebp) {
    nativeWebp = (async () => {
      const c = makeCanvas(2, 2);
      const blob = await canvasToBlob(c, 'image/webp', 0.8);
      releaseCanvas(c);
      return blob?.type === 'image/webp';
    })();
  }
  return nativeWebp;
}

let forceWasm = false;
/** For tests: always use the built-in WebAssembly encoder. */
export function setForceWasmEncoder(value: boolean) {
  forceWasm = value;
}

async function encodeWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  if (!forceWasm && (await supportsNativeWebp())) {
    const blob = await canvasToBlob(canvas, 'image/webp', quality);
    if (blob && blob.type === 'image/webp') return blob;
  }
  const { default: encode } = await import('@jsquash/webp/encode');
  const ctx = canvas.getContext('2d')!;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const buffer = await encode(data, { quality: Math.round(quality * 100), alpha_quality: 100, method: 4, exact: 0 });
  return new Blob([buffer], { type: 'image/webp' });
}

export async function processImage(file: Blob): Promise<ProcessedImage> {
  const source = await decode(file);
  try {
    const fullCanvas = scaleTo(source, FULL_MAX_EDGE);
    const width = fullCanvas.width;
    const height = fullCanvas.height;
    const full = await encodeWebp(fullCanvas, FULL_QUALITY);
    // The preview is made from the scaled picture – faster and just as sharp at 400 px.
    const fullSource: Source = { image: fullCanvas, width, height, close: () => undefined };
    const thumbCanvas = scaleTo(fullSource, THUMB_MAX_EDGE);
    const thumb = await encodeWebp(thumbCanvas, THUMB_QUALITY);
    releaseCanvas(thumbCanvas);
    releaseCanvas(fullCanvas);
    return { full, thumb, width, height };
  } finally {
    source.close();
  }
}
