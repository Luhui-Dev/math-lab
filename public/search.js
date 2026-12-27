const clean = (value) =>
  value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
export function search(items, query, tag, oldest) {
  const words = query.trim().split(/\s+/).map(clean);
  return items
    .filter((item) => {
      const index = clean(
        [
          item.title,
          item.date,
          item.aliases,
          item.vid,
          ...item.tags,
          ...(item.notes || []),
          ...(item.sections ?? []).flatMap((section) => [
            section.title,
            ...section.lines,
          ]),
        ].join(" "),
      );
      return (
        (!tag || item.tags.includes(tag)) &&
        words.every((word) => index.includes(word))
      );
    })
    .sort((a, b) => (oldest ? 1 : -1) * a.date.localeCompare(b.date));
}
export function videoUrl(vid, autoplay = false) {
  if (!/^\d{19}$/.test(vid)) throw Error("无效作品编号");
  return "https://open.douyin.com/player/video?vid=" + vid + "&autoplay=" + (autoplay ? "1" : "0");
}
