// The file of bookmarks that a browser exports (docs/bookmarks-import.md): the "Netscape" HTML that Chrome, Edge, Firefox and Safari all write. A file is untrusted input:
// DOMParser runs no script and loads nothing; only addresses, names and folders are taken from it.
import { fallbackColorForDomain } from "./favoriteColor.js";
import { cutLabel } from "./favoritesShared.js";
import { GridFileError } from "./gridFile.js";
import { dedupKey, normalizeFavoriteUrl } from "./widgetsService.js";

export const BOOKMARKS_FILE_MAX_BYTES = 64 * 1024 * 1024;

const MAX_DEPTH = 100; // lists open at once, the outer one too
const FOLDER_NAME_MAX_LENGTH = 200; // every folder inside says the name again to a screen reader
const NOT_BOOKMARKS = "This isn't a bookmarks file. Export your bookmarks from the browser as an HTML file and choose that.";

// The tags and their attributes, by the rules of HTML: its white space is these five characters and not `\s`, `</dl-x>` is not `</dl>`, a `</dl>` inside a value is not a tag, `<?` and `</1` begin a comment.
// ATTRIBUTE finds nothing where the file ends inside a tag, also after a quote that is not closed.
const TAG = /<!--(?:-?>|[^]*?(?:--!?>|$))|<(?:\?|\/(?=[^a-z]))[^>]*(?:>|$)|<(\/?)([a-z][^\t\n\f\r />]*)/gi;
const OF_FORMAT = /^(?:a|h[1-6]|d[ltd])$/;
const ATTRIBUTE = /[\t\n\f\r /]*(?:(>)|([^\t\n\f\r />][^\t\n\f\r />=]*)(?![^\t\n\f\r />=])(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|(?![\t\n\f\r "'])([^\t\n\f\r >]*))|(?![\t\n\f\r ]*=)))/y;

// In one pass, what stands in the file: "dl", "/dl", and for a link or a heading the two halves of its `html`, written here anew.
// So the parser gets no tag of the file: a flat list of our own, nothing in one another. A tag that is not of the format is text.
function stepsOf(text) {
  const steps = [];
  let depth = 0;
  let open = null;
  let last = 0;
  let end = text.length;
  TAG.lastIndex = 0;
  tags: for (let tag = TAG.exec(text); tag; tag = TAG.exec(text)) {
    const comment = tag[2] === undefined;
    const name = comment ? "" : tag[2].toLowerCase();
    let next = TAG.lastIndex;
    let href;
    if (!comment) {
      ATTRIBUTE.lastIndex = next;
      for (let part = ATTRIBUTE.exec(text); part?.[1] !== ">"; part = ATTRIBUTE.exec(text)) {
        if (!part) {
          end = tag.index; // a browser drops this tag
          break tags;
        }
        if (part[2].toLowerCase() === "href") href ??= part[3] ?? part[4] ?? part[5] ?? "";
      }
      TAG.lastIndex = next = ATTRIBUTE.lastIndex;
      if (!OF_FORMAT.test(name)) continue;
    }
    if (open) open.html += text.slice(last, tag.index).replaceAll("<", "&lt;");
    last = next;
    if (comment) continue;
    open = null;
    if (name === "dl") {
      depth = tag[1] ? Math.max(0, depth - 1) : depth + 1;
      if (depth > MAX_DEPTH) throw new GridFileError(NOT_BOOKMARKS);
      steps.push(`${tag[1]}dl`);
    } else if (!tag[1] && (name === "a" || name > "h1")) {
      open = { link: name === "a", html: `<a href="${(href ?? "").replaceAll('"', "&quot;")}">` };
      steps.push(open);
    }
  }
  if (open) open.html += text.slice(last, end).replaceAll("<", "&lt;");
  return steps;
}

const wordsOf = (node) => node.textContent.replace(/\s+/g, " ").trim();

// `folders`: in the order of the file, each with its parent (-1 for the first, the file itself); `links`: { folder, url, domain, label }; `skipped`: bookmarks with an address no link takes.
export function readBookmarks(text, parser = new DOMParser()) {
  if (!/^\s*<!doctype\s+netscape-bookmark-file-1\b/i.test(text)) throw new GridFileError(NOT_BOOKMARKS);
  try {
    const steps = stepsOf(text);
    const nodes = parser.parseFromString(steps.map(({ html }) => (html ? `${html}</a>` : "")).join(""), "text/html").body.children;
    return contentOf(steps, nodes);
  } catch (error) {
    throw error instanceof GridFileError ? error : new GridFileError(NOT_BOOKMARKS); // nothing in a file may show an error of the code
  }
}

function contentOf(steps, nodes) {
  const folders = [{ name: "", parent: -1 }];
  const links = [];
  const inside = [0]; // the folder of every open list
  let at = 0;
  let heading = null;
  let skipped = 0;
  for (const step of steps) {
    const folder = inside.at(-1);
    if (step === "/dl") {
      if (inside.length > 1) inside.pop();
    } else if (step === "dl") {
      inside.push(heading ? folders.push({ name: cutLabel(wordsOf(heading), FOLDER_NAME_MAX_LENGTH), parent: folder }) - 1 : folder);
      heading = null;
    } else {
      const node = nodes[at++];
      heading = step.link ? null : node;
      if (!step.link) continue;
      const href = node.getAttribute("href").trim();
      if (!/^https?:/i.test(href)) { // the field of a link completes what a person typed, and `javascript:1` would become a site
        skipped += 1;
        continue;
      }
      try {
        const address = normalizeFavoriteUrl(href);
        links.push({ folder, ...address, label: cutLabel(wordsOf(node) || address.domain) });
      } catch {
        skipped += 1;
      }
    }
  }
  if (links.length === 0) throw new GridFileError("There are no bookmarks in this file that can be added.");
  return { folders, links, skipped };
}

// The rows of the list: a folder with everything inside it. `own`: the folders whose own links the row stands for. A folder without a link in it has no row.
export function folderRows({ folders, links }) {
  const counts = folders.map(() => 0);
  for (const { folder } of links) counts[folder] += 1;
  const own = folders.map((_, i) => (counts[i] ? [i] : []));
  for (let i = folders.length - 1; i > 0; i -= 1) for (const folder of own[i]) own[folders[i].parent].push(folder);
  const depths = [];
  folders.forEach(({ parent }, i) => depths.push(i ? depths[parent] + 1 : 0));
  const rows = folders.map(({ name, parent }, i) => ({ name: i ? name || "Unnamed folder" : "All bookmarks", inside: parent > 0 ? folders[parent].name || "Unnamed folder" : "", depth: depths[i], own: own[i] }))
    .filter(({ own: list }) => list.length > 0);
  if (counts[0] && rows.length > 1) rows.splice(1, 0, { name: "Not in a folder", inside: "", depth: 1, own: [0] });
  return { rows, counts };
}

// The links of the marked folders in the order of the file, each address once, ready to be added.
export function chosenLinks({ links }, marked, now) {
  const seen = new Set();
  const chosen = [];
  let repeated = 0;
  for (const { folder, ...link } of links) {
    if (!marked.has(folder)) continue;
    const key = dedupKey(link.url);
    if (seen.has(key)) {
      repeated += 1;
      continue;
    }
    seen.add(key);
    chosen.push({
      id: null, type: "favorite", ...link, iconMode: "favicon", customIconUrl: null,
      backgroundColor: fallbackColorForDomain(link.domain), backgroundColorSource: "none",
      grid: { x: 0, y: 0, w: 2, h: 1 }, createdAt: now, updatedAt: now
    });
  }
  return { links: chosen, repeated };
}
