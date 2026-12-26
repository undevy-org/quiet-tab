import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { chosenLinks, folderRows, readBookmarks } from "../src/bookmarksFile.js";
import { createWidgetsService } from "../src/widgetsService.js";
import { createWidgetsStore } from "../src/widgetsStore.js";
import { createMemoryStorageArea } from "./memoryStorageArea.js";

// Node has no DOMParser. readBookmarks hands it a flat list of `a`, written by itself, so this stand-in is enough here; the real parser is dg-119's.
const plain = (text) => text.replaceAll("&lt;", "<").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
const flat = {
  parseFromString: (html) => ({
    body: {
      children: [...html.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)].map(([, href, text]) => ({
        textContent: plain(text),
        getAttribute: () => plain(href)
      }))
    }
  })
};
const HEAD = "<!DOCTYPE NETSCAPE-Bookmark-file-1>\n";
const read = (body) => readBookmarks(HEAD + body, flat);
const link = (name) => `<DT><A HREF="https://${name}.example/">${name}</A>`;
const where = ({ folders, links }) => links.map(({ folder, label }) => [folders[folder].name, label]);
const REFUSED = /This isn't a bookmarks file/;

describe("bookmarks file (docs/bookmarks-import.md)", () => {
  it("folders and links, a DD between the heading and the list, no outer DL, a folder without a name", () => {
    assert.deepEqual(where(read(`<DL><p><DT><H3>Bar</H3><DD>note<DL><p>${link("a")}<DD>note<DT><H3></H3><DL>${link("b")}</DL>${link("c")}</DL>${link("d")}</DL>`)),
      [["Bar", "a"], ["", "b"], ["Bar", "c"], ["", "d"]]);
    assert.deepEqual(where(read(`<DT><H3 FOLDED>One</H3><DL>${link("a")}</DL><DT><H3>Two</H3><DL>${link("b")}</DL>`)), [["One", "a"], ["Two", "b"]]);
  });

  it("only a real closing tag closes a list", () => {
    for (const fake of ["</dl-x>", "</dlx>", '<A T="</dl>">x</A>', "<A T='</dl>'>x</A>", "<!-- </dl> -->"]) {
      assert.throws(() => read(`<DL>${fake}`.repeat(101) + link("a")), REFUSED, fake);
      assert.deepEqual(where(read(`<H3>F</H3><DL>${fake}${link("a")}`)), [["F", "a"]], fake);
    }
    assert.equal(read("<DL></DL >".repeat(5000) + link("a")).links.length, 1);
  });

  it("the file that hung the tab (768 KB) is refused at once", () => {
    const text = HEAD + '<DL></dl-x><p><DT><A HREF="https://a.example/">x'.repeat(16000);
    let asked = 0;
    assert.throws(() => readBookmarks(text, { parseFromString: () => (asked += 1) }), REFUSED);
    assert.equal(asked, 0);
  });

  it("the parser gets a flat list written here, no tag of the file", () => {
    const given = (body) => {
      let html = "";
      assert.throws(() => readBookmarks(HEAD + body, { parseFromString: (text) => { html = text; throw new TypeError("stop"); } }), REFUSED); // an error of the code is never shown
      return html;
    };
    assert.equal(given('<DL><DT><H3 ID=1>a<img src=x><DT><A HREF="https://a.example/" ICON="data:,">b<script>c<DL><A HREF=\'https://b.example/"\'>d'),
      '<a href="">a&lt;img src=x></a><a href="https://a.example/">b&lt;script>c</a><a href="https://b.example/&quot;">d</a>');
    for (const space of ["\u00a0", "\v", "\u3000", "\ufeff", "\u2028"]) { // white space to JavaScript, not to HTML
      assert.equal(given(`<A HREF="https://a.example/">a</A><A${space}HREF="https://b.example/">b</A>`), '<a href="https://a.example/">a</a>');
      assert.equal(given(`<A HREF=https://a.example/${space}b>a</A>`), `<a href="https://a.example/${space}b">a</a>`);
    }
  });

  it("tags as loose as HTML allows", () => {
    const loose = ['<A HREF="https://a.example/"ADD_DATE="1">', '<A/HREF="https://a.example/">', "<A HREF=https://a.example/'x'>", "<a\n\thref\f=\r'https://a.example/'/>", '<A HREF="https://a.example/" HREF="tel:1">', '<A X= Y HREF=https://a.example/>', '<A = "" HREF="https://a.example/">'];
    for (const tag of loose) assert.equal(read(`${tag}x</A >`).links[0].domain, "a.example", tag);
    assert.equal(read(`${link("a")}<A HREF="https://b.example/>b</A>`).links.length, 1); // the file ends inside a tag
  });

  it("a quote that is not closed takes the rest of the file, as in a browser; the name before it stays", () => {
    for (const tag of ['<IMG ALT="x> <A HREF=https://hidden.example/>y', "<A T='x> <A HREF=https://hidden.example/>y", '<A HREF = "https://hidden.example/>y</A>', '<IMG ALT= "x> <A HREF=https://hidden.example/>y', "<A T=\t'x> <A HREF=https://hidden.example/>y", '</DL X="></DL>']) {
      assert.deepEqual(read(`<A HREF="https://a.example/">name ${tag}`).links.map(({ domain, label }) => [domain, label]), [["a.example", "name"]], tag);
    }
  });

  it("`<?` and `</` before anything but a letter are comments up to the next `>`", () => {
    const urls = (text) => read(text).links.map(({ domain }) => domain);
    for (const start of ["<?x ", "</ ", "</1"]) assert.deepEqual(urls(`${start}<A HREF="https://hidden.example/">h</A>${link("a")}`), ["a.example"], start);
    for (const inside of ["<?x <!-- ?>", "</ <!-- >", "</>"]) assert.deepEqual(urls(inside + link("a")), ["a.example"], inside);
    assert.throws(() => read('<?x <A HREF="https://hidden.example/"'), /There are no bookmarks/);
  });

  it("a no-break space is a part of the name of an attribute, not white space", () => {
    assert.throws(() => read('<A X=1 \u00a0HREF="https://a.example/">a</A>'), /There are no bookmarks/);
    assert.equal(read('<A X=1 \f\t\r\nHREF = "https://a.example/">a</A>').links.length, 1);
  });

  it("100 lists may be open at once, the outer one included, 101 may not", () => {
    assert.equal(read("<DL>".repeat(100) + link("a")).links.length, 1);
    assert.throws(() => read("<DL>".repeat(101) + link("a")), REFUSED);
    assert.equal(read("<DL></DL>".repeat(101) + "<DL>".repeat(100) + link("a")).links.length, 1);
  });

  it("the first line decides, in any case, after a byte order mark and white space", () => {
    for (const first of [HEAD, "\ufeff \r\n\n<!doctype netscape-bookmark-file-1>", "<!DOCTYPE\tNETSCAPE-Bookmark-File-1 >"]) assert.equal(readBookmarks(first + link("a"), flat).links.length, 1, first);
    for (const first of ["", "x", "<!DOCTYPE html>", "<!DOCTYPE NETSCAPE-Bookmark-file-12>", `<!-- x -->${HEAD}`]) assert.throws(() => readBookmarks(first + link("a"), flat), REFUSED, first);
  });

  it("a long name is cut to 100 characters between signs, never inside one", () => {
    const n = (count) => "n".repeat(count);
    const cut = (text) => read(`<A HREF="https://a.example/">${text}</A>`).links[0].label;
    const flag = "\u{1f1ec}\u{1f1ea}";
    const family = "\u{1f468}\u200d\u{1f469}\u200d\u{1f467}\u200d\u{1f466}";
    const hand = "\u{1f44b}\u{1f3fd}";
    for (const [text, label] of [
      [n(100), n(100)], [n(101), `${n(99)}\u2026`], [n(300), `${n(99)}\u2026`], [`${n(98)} ${n(9)}`, `${n(98)}\u2026`],
      [`${n(98)}\u{1f600}${n(9)}`, `${n(98)}\u{1f600}\u2026`], ["\u{1f600}".repeat(100), "\u{1f600}".repeat(100)],
      [`${n(97)}${flag}${n(9)}`, `${n(97)}${flag}\u2026`], [`${n(98)}${flag}${n(9)}`, `${n(98)}\u2026`],
      [`${n(92)}${family}${n(9)}`, `${n(92)}${family}\u2026`], [`${n(93)}${family}${n(9)}`, `${n(93)}\u2026`], [`${n(98)}${hand}${n(9)}`, `${n(98)}\u2026`]
    ]) assert.equal(cut(text), label, text);
    assert.equal([...cut(n(5000))].length, 100);
  });

  it("the name of a folder is cut to 200 characters, also where a folder inside says it", () => {
    const inside = (name) => folderRows(read(`<DT><H3>${name}</H3><DL><DT><H3>In</H3><DL>${link("a")}</DL></DL>`)).rows.at(-1).inside;
    assert.equal(inside("n".repeat(200)), "n".repeat(200));
    assert.equal(inside("n".repeat(1_000_000)), `${"n".repeat(199)}…`);
  });

  it("the headings: H1 is no folder, a list takes only the heading right before it, one `</dl>` too many leaves the outer list", () => {
    assert.deepEqual(where(read(`<H1>Bookmarks</H1><DL>${link("a")}</DL>`)), [["", "a"]]);
    assert.deepEqual(folderRows(read(`<H1>Bookmarks</H1><DL>${link("a")}</DL>`)).rows.length, 1);
    assert.deepEqual(where(read(`<DL><H3>One</H3><DL>${link("a")}</DL><DL>${link("b")}</DL></DL>`)), [["One", "a"], ["", "b"]]);
    assert.deepEqual(where(read(`<DL><H3>One</H3><DL></DL><DL>${link("a")}</DL></DL>`)), [["", "a"]]);
    assert.deepEqual(where(read(`<DL><H3>One</H3>${link("a")}<DL>${link("b")}</DL></DL>`)), [["", "a"], ["", "b"]]);
    assert.deepEqual(where(read(`</DL></DL><H3>One</H3><DL>${link("a")}</DL>${link("b")}`)), [["One", "a"], ["", "b"]]);
  });

  it("a comment ends at `--!>` too; an address is trimmed and begins with its scheme", () => {
    assert.deepEqual(where(read(`<!-- x --!>${link("a")}<!-- y -->`)), [["", "a"]]);
    const { links, skipped } = read('<A HREF=" https://a.example/ ">a</A><A HREF="view-source:https://b.example/">b</A><A HREF="b.example/https://c.example/">d</A><A>c</A>');
    assert.deepEqual([links.map(({ url }) => url), skipped], [["https://a.example/"], 3]);
  });

  it("rows: links outside every folder have their own row next to one folder; a folder of the first level is in none", () => {
    const { rows } = folderRows(read(`<DL>${link("a")}<H3>One</H3><DL>${link("b")}<H3>Two</H3><DL>${link("c")}</DL></DL></DL>`));
    assert.deepEqual(rows.map(({ name, inside }) => [name, inside]), [["All bookmarks", ""], ["Not in a folder", ""], ["One", ""], ["Two", "One"]]);
    assert.deepEqual(folderRows(read(`${link("a")}<H3>One</H3><DL>${link("b")}</DL>`)).rows.map(({ name }) => name), ["All bookmarks", "Not in a folder", "One"]);
  });

  it("the links of the marked folders: in the order of the file, an address once, 2×1 with the icon of the site", () => {
    const content = read(`${link("a")}<H3>F</H3><DL>${link("b")}${link("a")}</DL><H3>G</H3><DL>${link("b")}${link("c")}</DL>`);
    const of = (...marked) => { const { links, repeated } = chosenLinks(content, new Set(marked), "now"); return [links.map(({ label }) => label), repeated]; };
    assert.deepEqual([of(0, 1, 2), of(1), of(1, 2), of()], [[["a", "b", "c"], 2], [["b", "a"], 0], [["b", "a", "c"], 1], [[], 0]]);
    const [first] = chosenLinks(content, new Set([0]), "now").links;
    assert.deepEqual([first.iconMode, first.backgroundColorSource, first.grid.w, first.grid.h, Object.hasOwn(first, "folder")], ["favicon", "none", 2, 1, false]);
  });

  it("a link inside the value of any tag is not a link", () => {
    assert.equal(read(`${link("a")}<IMG ALT='${link("b")}'><H1 T='${link("c")}'>x</H1>`).links.length, 1);
  });

  it("a link in a comment is not a bookmark; a comment that does not end takes the rest", () => {
    assert.deepEqual(where(read(`<!-- DO NOT EDIT! --><DL><!-- ${link("hidden")} -->${link("a")}<!-- ${link("tail")}`)), [["", "a"]]);
  });

  it("a tag with a million attributes does not overflow", () => {
    assert.equal(read(`<a${" b=c".repeat(1e6)} href=https://a.example/>`).links.length, 1);
  });

  it("only web addresses; the name is cut or the domain", () => {
    const { links, skipped } = read('<A HREF="javascript:1">x</A><A HREF="tel:123">x</A><A>x</A><A HREF="https://a.example/"> </A>');
    assert.deepEqual([links.map(({ label }) => label), skipped], [["a.example"], 3]);
  });

  it("not a bookmarks file, and one with nothing in it", () => {
    assert.throws(() => readBookmarks("<!DOCTYPE html><a href='https://a.example/'>x</a>", flat), REFUSED);
    assert.throws(() => read(""), /There are no bookmarks in this file/);
  });

  it("rows: a folder counts what is inside it, an empty one has none", () => {
    const content = read(`<DL><H3>A</H3><DL>${link("a")}<H3>B</H3><DL>${link("b")}</DL></DL><H3>None</H3><DL></DL>${link("c")}</DL>`);
    assert.deepEqual(folderRows(content).rows.map(({ name, depth, own }) => [name, depth, own.length]), [["All bookmarks", 0, 3], ["Not in a folder", 1, 1], ["A", 1, 2], ["B", 2, 1]]);
  });

  it("the room of Chrome Sync is read under the lock: two imports at once do not overfill it", async () => {
    const area = createMemoryStorageArea({ filler: "x".repeat(92000) });
    const store = createWidgetsStore(area);
    let id = 0;
    const service = createWidgetsService({ store, createId: () => `fav-1798267514203-${String(id++).padStart(11, "0")}` });
    const content = (word) => ({ ...chosenLinks(read(Array.from({ length: 60 }, (_, i) => link(`${word}${i}`)).join("")), new Set([0]), new Date().toISOString()), counted: true });
    const answers = await Promise.all([service.addMissing(content("a"), { columns: 14 }), service.addMissing(content("b"), { columns: 14 })]);
    assert.ok(answers[0].missing.length > 5 && answers.every(({ full }) => full));
    const free = 102400 - (await area.getBytesInUse(null));
    assert.ok(free >= 2500 && free < 4000, String(free));
  });
});
