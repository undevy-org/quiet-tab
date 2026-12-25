import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PICTURE_ERRORS,
  PICTURE_MAX_BYTES,
  PICTURE_MAX_CHARS,
  PICTURE_MAX_PIXELS,
  PICTURE_SIZE,
  PictureError,
  containBox,
  fingerprintOf,
  readPicture,
  redrawPicture,
  createLatestRead,
  shortName
} from "../src/iconPicture.js";

// docs/icon-upload.md, decision 3 and "Storage format"; every expected value here is a literal of the spec
const PREFIX = "data:image/webp;base64,";
const webp = (length) => PREFIX + "A".repeat(length - PREFIX.length);

// A loader and a canvas that record what the module asked of them
function fakeTools({ width = 64, height = 64, alpha = 255, lossless = webp(100), lossy = webp(50), loadError, drawError, pixelError, canvasError, noContext, encodeError } = {}) {
  const calls = { loaded: [], canvases: [], drawn: [], encoded: [] };
  const image = { naturalWidth: width, naturalHeight: height };
  return {
    calls,
    image,
    loadImage: async (src) => {
      calls.loaded.push(src);
      if (loadError) throw loadError;
      return image;
    },
    createCanvas: (w, h) => {
      calls.canvases.push([w, h]);
      if (canvasError) throw canvasError;
      return {
        getContext: () => (noContext ? null : {
          drawImage: (...args) => {
            if (drawError) throw drawError;
            calls.drawn.push(args);
          },
          getImageData: (x, y, gw, gh) => {
            if (pixelError) throw pixelError;
            const data = new Uint8ClampedArray(gw * gh * 4);
            data[data.length - 1] = alpha;
            return { data };
          }
        }),
        toDataURL: (type, quality) => {
          if (encodeError) throw encodeError;
          calls.encoded.push([type, quality]);
          return quality === 1 ? lossless : lossy;
        }
      };
    }
  };
}

const picture = (parts = ["abc"], name = "cat.png", type = "image/png") => new File(parts, name, { type });

const refuses = (promise, kind, text) =>
  assert.rejects(promise, (error) => {
    assert.ok(error instanceof PictureError, `not a PictureError: ${error}`);
    assert.equal(error.kind, kind);
    assert.equal(error.message, text);
    return true;
  });

const LARGE = "This picture is too large. Choose one under 10 MB and 100 megapixels.";
const UNREADABLE = "Chrome can't open this picture. Choose a PNG, JPEG, WebP, GIF or SVG file.";
const BLANK = "This picture looks empty. Choose another one.";

describe("iconPicture: limits and texts", () => {
  it("states the limits of decision 3", () => {
    assert.equal(PICTURE_SIZE, 128);
    assert.equal(PICTURE_MAX_BYTES, 10485760);
    assert.equal(PICTURE_MAX_PIXELS, 100000000);
    assert.equal(PICTURE_MAX_CHARS, 40000);
  });

  it("has the three texts of the spec", () => {
    assert.deepEqual(PICTURE_ERRORS, { large: LARGE, unreadable: UNREADABLE, blank: BLANK });
  });
});

describe("containBox: the whole picture, centred, never cropped", () => {
  it("fits a wide picture", () => assert.deepEqual(containBox(400, 200), { x: 0, y: 32, w: 128, h: 64 }));
  it("fits a tall picture", () => {
    const { x, y, w, h } = containBox(200, 600);
    assert.ok(Math.abs(x - 42.6666667) < 1e-6, `x ${x}`);
    assert.ok(Math.abs(w - 42.6666667) < 1e-6, `w ${w}`);
    assert.deepEqual([y, h], [0, 128]);
  });
  it("enlarges a small one", () => assert.deepEqual(containBox(16, 16), { x: 0, y: 0, w: 128, h: 128 }));
  it("leaves a 128 square as it is", () => assert.deepEqual(containBox(128, 128), { x: 0, y: 0, w: 128, h: 128 }));
});

describe("fingerprintOf", () => {
  it("is the first 8 bytes of the SHA-256 of the file, in lowercase hex", async () => {
    // FIPS 180 vectors: "abc" and the empty message
    assert.equal(await fingerprintOf(new Blob(["abc"])), "ba7816bf8f01cfea");
    assert.equal(await fingerprintOf(new Blob([])), "e3b0c44298fc1c14");
  });
});

describe("redrawPicture", () => {
  it("decodes through a data: address with the type of the file", async () => {
    const tools = fakeTools();
    await redrawPicture(new Blob(["abc"], { type: "image/svg+xml" }), tools);
    assert.deepEqual(tools.calls.loaded, ["data:image/svg+xml;base64,YWJj"]);
  });

  it("keeps every byte of a long file in the address", async () => {
    const bytes = Uint8Array.from({ length: 100001 }, (_, i) => i % 256);
    const tools = fakeTools();
    await redrawPicture(new Blob([bytes], { type: "image/png" }), tools);
    assert.equal(tools.calls.loaded[0], `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`);
  });

  it("draws the whole picture on a 128x128 canvas and gives its lossless WebP", async () => {
    const tools = fakeTools({ width: 400, height: 200 });
    assert.equal(await redrawPicture(picture(), tools), webp(100));
    assert.deepEqual(tools.calls.canvases, [[128, 128]]);
    assert.deepEqual(tools.calls.drawn, [[tools.image, 0, 32, 128, 64]]);
    assert.deepEqual(tools.calls.encoded, [["image/webp", 1]]);
  });

  it("draws an image without a size into the whole square", async () => {
    const tools = fakeTools({ width: 0, height: 0 });
    await redrawPicture(picture(), tools);
    assert.deepEqual(tools.calls.drawn, [[tools.image, 0, 0, 128, 128]]);
  });

  it("keeps the lossless one at 40,000 characters", async () => {
    const tools = fakeTools({ lossless: webp(40000) });
    assert.equal((await redrawPicture(picture(), tools)).length, 40000);
    assert.deepEqual(tools.calls.encoded, [["image/webp", 1]]);
  });

  it("compresses at 0.9 only above 40,000 characters", async () => {
    const tools = fakeTools({ lossless: webp(40001), lossy: webp(30000) });
    assert.equal(await redrawPicture(picture(), tools), webp(30000));
    assert.deepEqual(tools.calls.encoded, [["image/webp", 1], ["image/webp", 0.9]]);
  });

  it("lets a file of exactly 10 MB through", async () => {
    const tools = fakeTools();
    assert.equal(await redrawPicture(picture([new Uint8Array(10485760)]), tools), webp(100));
  });

  it("refuses a file one byte larger before it is read", async () => {
    const tools = fakeTools();
    let reads = 0;
    const file = { size: 10485761, type: "image/png", name: "big.png", arrayBuffer: async () => { reads += 1; return new ArrayBuffer(0); } };
    await refuses(redrawPicture(file, tools), "large", LARGE);
    await refuses(readPicture(file, tools), "large", LARGE);
    assert.equal(reads, 0);
    assert.deepEqual(tools.calls.loaded, []);
  });

  it("draws a picture of exactly 100,000,000 pixels", async () => {
    const tools = fakeTools({ width: 10000, height: 10000 });
    await redrawPicture(picture(), tools);
    assert.equal(tools.calls.drawn.length, 1);
  });

  it("refuses more than 100,000,000 pixels before drawing", async () => {
    const tools = fakeTools({ width: 10001, height: 10000 });
    await refuses(redrawPicture(picture(), tools), "large", LARGE);
    assert.deepEqual(tools.calls.canvases, []);
    assert.deepEqual(tools.calls.drawn, []);
  });

  it("is unreadable when the image does not load", async () => {
    await refuses(redrawPicture(picture(), fakeTools({ loadError: new Error("decode") })), "unreadable", UNREADABLE);
  });

  it("is unreadable when the file cannot be read", async () => {
    const file = { size: 3, type: "image/png", name: "gone.png", arrayBuffer: async () => { throw new Error("NotReadableError"); } };
    await refuses(redrawPicture(file, fakeTools()), "unreadable", UNREADABLE);
  });

  it("is unreadable when the canvas refuses the drawing or its pixels", async () => {
    await refuses(redrawPicture(picture(), fakeTools({ drawError: new Error("InvalidStateError") })), "unreadable", UNREADABLE);
    await refuses(redrawPicture(picture(), fakeTools({ pixelError: new Error("SecurityError") })), "unreadable", UNREADABLE);
  });

  it("is unreadable when there is no canvas or no context", async () => {
    await refuses(redrawPicture(picture(), fakeTools({ canvasError: new Error("no canvas") })), "unreadable", UNREADABLE);
    await refuses(redrawPicture(picture(), fakeTools({ noContext: true })), "unreadable", UNREADABLE);
  });

  it("is unreadable when the picture cannot be encoded", async () => {
    await refuses(redrawPicture(picture(), fakeTools({ encodeError: new Error("EncodingError") })), "unreadable", UNREADABLE);
  });

  it("keeps the reason of an unreadable picture", async () => {
    for (const key of ["loadError", "drawError", "encodeError"]) {
      const reason = new Error(key);
      await assert.rejects(redrawPicture(picture(), fakeTools({ [key]: reason })), (error) => error.cause === reason, key);
    }
  });

  it("draws an image with only one side of zero as if that side were 128", async () => {
    const noWidth = fakeTools({ width: 0, height: 64 });
    await redrawPicture(picture(), noWidth);
    assert.deepEqual(noWidth.calls.drawn, [[noWidth.image, 0, 32, 128, 64]]);
    const noHeight = fakeTools({ width: 64, height: 0 });
    await redrawPicture(picture(), noHeight);
    assert.deepEqual(noHeight.calls.drawn, [[noHeight.image, 32, 0, 64, 128]]);
  });

  it("is blank when no pixel is visible, and not when one is barely visible", async () => {
    await refuses(redrawPicture(picture(), fakeTools({ alpha: 0 })), "blank", BLANK);
    assert.equal(await redrawPicture(picture(), fakeTools({ alpha: 1 })), webp(100));
  });
});

describe("readPicture", () => {
  it("gives the fingerprint of the file, its name and the redrawn picture", async () => {
    assert.deepEqual(await readPicture(picture(), fakeTools()), { fingerprint: "ba7816bf8f01cfea", name: "cat.png", data: webp(100) });
  });

  it("cuts the name to 255 characters", async () => {
    const { name } = await readPicture(picture(["abc"], "n".repeat(300)), fakeTools());
    assert.equal(name, "n".repeat(255));
  });

  it("does not split a surrogate pair at the cut", async () => {
    const cat = "\u{1F431}";
    const cut = await readPicture(picture(["abc"], `${"n".repeat(254)}${cat}.png`), fakeTools());
    assert.equal(cut.name, "n".repeat(254));
    const whole = await readPicture(picture(["abc"], `${"n".repeat(253)}${cat}.png`), fakeTools());
    assert.equal(whole.name, `${"n".repeat(253)}${cat}`);
  });

  it("refuses with the same errors as the redraw", async () => {
    await refuses(readPicture(picture(), fakeTools({ alpha: 0 })), "blank", BLANK);
  });

  it("is unreadable when the file is lost between the redraw and the fingerprint", async () => {
    let reads = 0;
    const file = { size: 3, type: "image/png", name: "gone.png", arrayBuffer: async () => { if ((reads += 1) > 1) throw new Error("NotReadableError"); return new ArrayBuffer(3); } };
    await refuses(readPicture(file, fakeTools()), "unreadable", UNREADABLE);
  });

  it("does not touch the page or the storage", async () => {
    const touched = [];
    const trap = (name) => new Proxy({}, { get: (_, key) => { touched.push(`${name}.${String(key)}`); throw new Error("touched"); } });
    const names = ["document", "window", "chrome", "localStorage"];
    const before = names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    try {
      for (const name of names) Object.defineProperty(globalThis, name, { value: trap(name), configurable: true });
      await readPicture(picture(), fakeTools());
    } finally {
      for (const [name, descriptor] of before) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else delete globalThis[name];
      }
    }
    assert.deepEqual(touched, []);
  });
});

// docs/icon-upload.md, decision 2: the latest choice decides, and a waiting Add or Save waits for it.
describe("createLatestRead", () => {
  const deferred = () => {
    let resolve;
    let reject;
    const promise = new Promise((a, b) => {
      resolve = a;
      reject = b;
    });
    return { promise, resolve, reject };
  };
  const log = () => {
    const seen = [];
    return { seen, done: (value) => seen.push(["done", value]), fail: (error) => seen.push(["fail", error]) };
  };
  const tick = () => new Promise((resolve) => setImmediate(resolve));

  it("lets a press go on at once when nothing is being read, also after a read has ended", async () => {
    const read = createLatestRead();
    assert.equal(read.press(), true);
    const file = deferred();
    read.start(file.promise, log());
    file.resolve("a");
    await tick();
    assert.equal(read.press(), true);
  });

  it("holds a press until a good read ends; more presses do nothing", async () => {
    const read = createLatestRead();
    const file = deferred();
    const seen = log();
    read.start(file.promise, seen);
    const first = read.press();
    assert.equal(read.press(), false);
    file.resolve("a");
    assert.equal(await first, true);
    assert.deepEqual(seen.seen, [["done", "a"]]);
  });

  it("a bad read reports its error and the press does not go on; the next one does", async () => {
    const read = createLatestRead();
    const file = deferred();
    const seen = log();
    read.start(file.promise, seen);
    const press = read.press();
    file.reject("bad");
    assert.equal(await press, false);
    assert.deepEqual(seen.seen, [["fail", "bad"]]);
    assert.equal(read.press(), true);
  });

  for (const [name, settleEarlier] of [["good", "resolve"], ["bad", "reject"]]) {
    it(`drops a ${name} earlier read that ends last, and the press waits for the latest`, async () => {
      const read = createLatestRead();
      const slow = deferred();
      const fast = deferred();
      const seen = log();
      read.start(slow.promise, seen);
      const press = read.press();
      read.start(fast.promise, seen);
      fast.resolve("second");
      assert.equal(await press, true);
      slow[settleEarlier]("first");
      await tick();
      assert.deepEqual(seen.seen, [["done", "second"]]);
    });
  }

  it("an earlier read that ends first does not end the wait: the latest, a bad one, decides", async () => {
    const read = createLatestRead();
    const slow = deferred();
    const latest = deferred();
    const seen = log();
    read.start(slow.promise, seen);
    const press = read.press();
    let answered;
    void press.then((value) => (answered = value));
    read.start(latest.promise, seen);
    slow.resolve("first");
    await tick();
    assert.equal(answered, undefined);
    latest.reject("second");
    assert.equal(await press, false);
    assert.deepEqual(seen.seen, [["fail", "second"]]);
  });

  it("drop forgets the read and the waiting press: nothing is reported, the next press goes on at once", async () => {
    const read = createLatestRead();
    const file = deferred();
    const seen = log();
    read.start(file.promise, seen);
    const press = read.press();
    read.drop();
    assert.equal(await press, false);
    assert.equal(read.press(), true);
    file.resolve("a");
    await tick();
    assert.deepEqual(seen.seen, []);
  });

  for (const [name, outcome] of [["done", "resolve"], ["fail", "reject"]]) {
    it(`a throwing ${name} still ends the read: the waiting press gets false, the next goes on, and the error is not swallowed`, async () => {
      const read = createLatestRead();
      const file = deferred();
      const throws = () => {
        throw new Error("boom");
      };
      const reading = read.start(file.promise, { done: throws, fail: throws });
      const press = read.press();
      file[outcome]("a");
      await assert.rejects(reading, /boom/);
      assert.equal(await press, false);
      assert.equal(read.press(), true);
    });
  }
});

// docs/grid-backup.md decision 8: the import cuts the name of a picture by the same rule.
describe("shortName", () => {
  it("cuts to 255 characters and never leaves half a pair", () => {
    assert.equal(shortName("n".repeat(255)).length, 255);
    assert.equal(shortName("n".repeat(256)), "n".repeat(255));
    assert.equal(shortName(`${"n".repeat(254)}\u{1F600}`), "n".repeat(254));
  });
});
