// A link's own picture (docs/icon-upload.md, decision 3): a file is redrawn into a still 128x128 picture and only that is kept. Nothing here touches the page or the
// storage: the image loader and the canvas are passed in, as { loadImage, createCanvas }.
export const PICTURE_SIZE = 128;
export const PICTURE_MAX_BYTES = 10 * 1024 * 1024;
export const PICTURE_MAX_PIXELS = 100_000_000;
export const PICTURE_MAX_CHARS = 40_000; // of the data URL: above it the quality drops (decision 3), so 200 links fit in chrome.storage.local
const NAME_MAX_LENGTH = 255;
const BASE64_CHUNK = 0x8000; // bytes per String.fromCharCode call: a longer argument list overflows the stack

export const PICTURE_ERRORS = {
  large: "This picture is too large. Choose one under 10 MB and 100 megapixels.",
  unreadable: "Chrome can't open this picture. Choose a PNG, JPEG, WebP, GIF or SVG file.",
  blank: "This picture looks empty. Choose another one."
};

export class PictureError extends Error {
  constructor(kind, { cause } = {}) {
    super(PICTURE_ERRORS[kind], { cause });
    this.name = "PictureError";
    this.kind = kind;
  }
}

// The whole picture inside the square, in the middle, never cropped (contain); a small one is enlarged.
export function containBox(width, height, size = PICTURE_SIZE) {
  const scale = Math.min(size / width, size / height);
  const w = width * scale;
  const h = height * scale;
  return { x: (size - w) / 2, y: (size - h) / 2, w, h };
}

// The first 16 hex digits of the SHA-256 of the FILE, not of the redrawn picture: the same file chosen on another computer gives the same mark (R4).
export async function fingerprintOf(blob) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
  return Array.from(hash.subarray(0, 8), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// A data: address, not blob:: an SVG with a foreignObject read from a blob: makes the canvas unreadable.
async function dataUrlOf(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let at = 0; at < bytes.length; at += BASE64_CHUNK) binary += String.fromCharCode(...bytes.subarray(at, at + BASE64_CHUNK));
  return `data:${blob.type};base64,${btoa(binary)}`;
}

function checkBytes(blob) {
  if (blob.size > PICTURE_MAX_BYTES) throw new PictureError("large");
}

export async function redrawPicture(blob, { loadImage, createCanvas }) {
  checkBytes(blob);
  let image;
  try {
    image = await loadImage(await dataUrlOf(blob));
  } catch (error) {
    throw new PictureError("unreadable", { cause: error });
  }
  const { naturalWidth: width, naturalHeight: height } = image;
  if (width * height > PICTURE_MAX_PIXELS) throw new PictureError("large");
  let canvas;
  let pixels;
  try {
    canvas = createCanvas(PICTURE_SIZE, PICTURE_SIZE);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const box = containBox(width || PICTURE_SIZE, height || PICTURE_SIZE);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, box.x, box.y, box.w, box.h);
    pixels = context.getImageData(0, 0, PICTURE_SIZE, PICTURE_SIZE).data;
  } catch (error) {
    throw new PictureError("unreadable", { cause: error });
  }
  if (!pixels.some((value, index) => index % 4 === 3 && value > 0)) throw new PictureError("blank");
  try {
    const lossless = canvas.toDataURL("image/webp", 1);
    return lossless.length > PICTURE_MAX_CHARS ? canvas.toDataURL("image/webp", 0.9) : lossless;
  } catch (error) {
    throw new PictureError("unreadable", { cause: error });
  }
}

// A UTF-16 cut at the limit can leave the first half of a surrogate pair: drop it.
export function shortName(name) {
  return name.slice(0, NAME_MAX_LENGTH).replace(/[\uD800-\uDBFF]$/, "");
}

export async function readPicture(file, tools) {
  // one after the other: the redraw refuses a file that is too large before anything is read
  const data = await redrawPicture(file, tools);
  let fingerprint;
  try {
    fingerprint = await fingerprintOf(file);
  } catch (error) {
    throw new PictureError("unreadable", { cause: error });
  }
  return { fingerprint, name: shortName(file.name), data };
}

// The reading of the chosen files of one dialog (decision 2): only the latest choice counts, and one Add or Save waits for it.
// `press()`: true = nothing is being read, save at once; false = an earlier press is already waiting; else a promise of
// whether to go on. `drop()` forgets the read and the waiting press (another Icon option, Remove picture). `start` gives the
// promise of the handling: a throw of `done` or `fail` ends the read all the same and is left to be reported.
export function createLatestRead() {
  let latest = null;
  let answer = null; // of the waiting press
  const end = (goOn) => {
    latest = null;
    answer?.(goOn);
    answer = null;
  };
  return {
    start(reading, { done, fail }) {
      const own = (latest = {});
      const handle = (take, goOn) => (value) => {
        if (latest !== own) return;
        let taken = false;
        try {
          take(value);
          taken = true;
        } finally {
          end(taken && goOn); // a throw must not leave Add or Save waiting
        }
      };
      return reading.then(handle(done, true), handle(fail, false));
    },
    press() {
      if (!latest) return true;
      if (answer) return false;
      return new Promise((resolve) => {
        answer = resolve;
      });
    },
    drop: () => end(false)
  };
}
