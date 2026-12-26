// The pictures of links, on this computer only (docs/icon-upload.md, Storage format): chrome.storage.local, one key per mark of a file, { name, data }, and one
// store per page. `put` and `sweep` are called only under the lock of the grid. The storage area is passed in.
const PICTURE_KEY_PREFIX = "quietTabIcon:";
const PICTURE_WRITE_ERROR = "Couldn't keep the picture on this computer. Nothing was saved.";
const keyOf = (mark) => PICTURE_KEY_PREFIX + mark;
// Any other value is no picture: the tile shows the letter (decision 7).
const isPicture = (value) => typeof value?.data === "string" && value.data.startsWith("data:image/webp;base64,");

export function createIconPictureStore(area) {
  const known = new Map(); // what this page has read or written: the grid is drawn from it without waiting
  const sweeping = new Set(); // the `used` sets of the sweeps that are running
  const loading = new Set(); // for each load in flight, the `used` sets of the sweeps that ran during it

  return {
    get: (mark) => known.get(mark) ?? null,

    // Reads only what the page does not know yet. Never fails and never writes: what cannot be read is a missing picture.
    async load(items) {
      const wanted = [...new Set(items.map((item) => item.iconUpload).filter((mark) => mark && !known.has(mark)))];
      if (wanted.length === 0) return;
      const swept = [...sweeping];
      loading.add(swept);
      try {
        const values = await area.get(wanted.map(keyOf));
        for (const mark of wanted) {
          const value = values[keyOf(mark)];
          // a picture a sweep removed while it was being read does not come back; the others do (decision 8)
          if (isPicture(value) && swept.every((used) => used.has(mark))) known.set(mark, { name: value.name, data: value.data });
        }
      } catch {
        // drawn as a letter until the next read
      } finally {
        loading.delete(swept);
      }
    },

    // The pictures of these marks that are in the storage now: another tab may have removed one this page remembers. Fails when the storage does.
    async read(marks) {
      const values = await area.get(marks.map(keyOf));
      const here = marks.filter((mark) => isPicture(values[keyOf(mark)]));
      return new Map(here.map((mark) => [mark, { name: values[keyOf(mark)].name, data: values[keyOf(mark)].data }]));
    },

    async put({ fingerprint, name, data }) {
      try {
        await area.set({ [keyOf(fingerprint)]: { name, data } });
      } catch (cause) {
        throw new Error(PICTURE_WRITE_ERROR, { cause });
      }
      known.set(fingerprint, { name, data });
    },

    // Removes every picture whose mark is not in `used`. Never fails: what stays is taken by the next one (decision 6).
    async sweep(used) {
      sweeping.add(used);
      for (const swept of loading) swept.push(used);
      for (const mark of known.keys()) if (!used.has(mark)) known.delete(mark);
      try {
        const unused = Object.keys(await area.get(null)).filter((key) => key.startsWith(PICTURE_KEY_PREFIX) && !used.has(key.slice(PICTURE_KEY_PREFIX.length)));
        if (unused.length > 0) await area.remove(unused);
      } catch {
        // see above
      } finally {
        sweeping.delete(used);
      }
    }
  };
}
