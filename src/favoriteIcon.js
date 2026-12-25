import { firstGrapheme, trimString } from "./favoritesShared.js";

export const FAVICON_SIZE = 32;

function getAltText(item) {
  return item.label || item.domain;
}

export function getFaviconUrl({ baseUrl, pageUrl, size = FAVICON_SIZE }) {
  const params = new URLSearchParams({
    pageUrl,
    size: String(size)
  });

  return `${baseUrl}?${params.toString()}`;
}

export function getFavoriteIconModel(item, { faviconBaseUrl, getPicture = () => null } = {}) {
  const alt = getAltText(item);

  // The link's own picture (docs/icon-upload.md, decisions 4 and 7) wins over the address; on a computer without it the link draws its letter.
  if (item.iconMode === "custom" && item.iconUpload) {
    const picture = getPicture(item.iconUpload);
    return picture
      ? { type: "image", src: picture.data, alt, sampleable: true, own: true }
      : { type: "letter", letter: getFavoriteLetter(item), alt, missingPicture: true };
  }

  if (item.iconMode === "custom" && item.customIconUrl) {
    return {
      type: "image",
      src: item.customIconUrl,
      alt,
      // Arbitrary third-party hosts rarely send CORS headers, so reading
      // their pixels into a canvas would fail — don't attempt it.
      sampleable: false
    };
  }

  // Without a stored emoji the link draws its letter (docs/emoji-icon.md decision 5).
  if (item.iconMode === "emoji" && item.emoji) {
    return { type: "emoji", emoji: item.emoji, alt };
  }

  if (item.iconMode === "favicon" && faviconBaseUrl) {
    return {
      type: "image",
      src: getFaviconUrl({
        baseUrl: faviconBaseUrl,
        pageUrl: item.url,
        size: FAVICON_SIZE
      }),
      alt,
      // Served through the extension's own same-origin favicon proxy.
      sampleable: true
    };
  }

  return {
    type: "letter",
    letter: getFavoriteLetter(item),
    alt
  };
}

export function getFavoriteLetter(item) {
  const source = trimString(item.label) || trimString(item.domain) || "?";
  // A grapheme, not a code point (docs/emoji-icon.md decision 8).
  return firstGrapheme(source).toLocaleUpperCase("en-US");
}
