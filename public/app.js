import { enhanceCover } from "./cover.js?v=7";
import { openLab } from "./lab.js";
let plate = 0, scene;
function showPlate(n) {
  plate = n;
  scene?.select(n);
  document.querySelector(".cover").classList.toggle("arc", n === 1);
  document.querySelector("#caption").textContent = n
    ? "Fig. 02　抛物线与动点"
    : "Fig. 01　波与相位";
}
document.querySelector(".plate button").onclick = () => showPlate(1 - plate);
import { search, videoUrl } from "./search.js?v=7";
const $ = (s) => document.querySelector(s);
const input = $("input"),
  grid = $("#grid"),
  nav = $("nav");
const params = new URLSearchParams(location.search);
input.value = params.get("q") || "";
let tag = params.get("tag") || "",
  oldest = params.get("order") === "asc",
  limit = 12;
// 抖音竖屏播放器有固定的内容宽度。窄卡片按比例缩放，避免裁掉播放控件。
const sizes = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    const scale = Math.min(contentRect.width / 325, contentRect.height / 626);
    target.querySelector("iframe").style.transform =
      "translate(-50%, -50%) scale(" + scale + ")";
  }
});
function card(item, number) {
  const el = $("#card").content.firstElementChild.cloneNode(true);
  el.dataset.vid = item.vid;
  const preview = el.querySelector(".preview");
  const parabola = item.art === "parabola";
  preview.classList.toggle("quadratic", parabola);
  preview.querySelector("img").src = parabola ? "parabola.svg" : "helix.svg";
  preview.querySelector(".topic").textContent = item.tags.join(" / ");
  preview.querySelector(".duration").textContent = item.duration ?? "";
  preview.setAttribute("aria-label", "播放视频：" + item.title);
  preview.onclick = () => {
    const frame = document.createElement("iframe");
    frame.title = item.title;
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.src = videoUrl(item.vid, true);
    preview.replaceWith(frame);
    sizes.observe(frame.parentElement);
    frame.focus();
  };
  el.querySelector(".video").href = "https://www.douyin.com/video/" + item.vid;
  el.querySelector("em").textContent =
    "Nº " + String(number + 1).padStart(2, "0");
  const experiment = el.querySelector(".experiment");
  if (["helix", "parabola"].includes(item.art)) {
    experiment.onclick = () => openLab(item);
  } else experiment.remove();
  el.querySelector("time").textContent = item.date.replaceAll("-", " / ");
  const link = document.createElement("a");
  link.href = "./works/" + item.vid + "/";
  link.dataset.analyticsEvent = "work_detail";
  link.textContent = item.title;
  el.querySelector("h2").append(link);
  el.querySelector(".tags").textContent = item.tags
    .map((t) => "#" + t)
    .join("　");
  if (!item.notes?.length) el.querySelector(".notes").remove();
  else {
    for (const note of item.notes) {
      const li = document.createElement("li");
      li.textContent = note;
      el.querySelector("ol").append(li);
    }
  }
  for (const { title, lines } of item.sections ?? []) {
    const panel = document.createElement("details");
    const heading = document.createElement("summary");
    heading.textContent = title;
    panel.append(heading);
    for (const text of lines) {
      const line = document.createElement("p");
      line.textContent = text;
      panel.append(line);
    }
    el.querySelector(".sections").append(panel);
  }
  return el;
}
function start(items) {
  const tags = ["", ...new Set(items.flatMap((item) => item.tags))];
  if (!tags.includes(tag)) tag = "";
  function render() {
    clearTimeout(timer);
    const found = search(items, input.value, tag, oldest);
    const url = new URL(location.href);
    for (const [key, val] of [
      ["q", input.value],
      ["tag", tag],
      ["order", oldest ? "asc" : ""],
    ]) {
      if (val) url.searchParams.set(key, val);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
    for (const button of nav.children)
      button.setAttribute("aria-pressed", button.value === tag);
    $("#count").textContent = found.length
      ? "共 " + found.length + " 部作品"
      : "没有匹配的作品，试试其他关键词";
    $("#sort").textContent = oldest ? "最早发布 ↑" : "最新发布 ↓";
    if (found.length) showPlate(found[0].art === "parabola" ? 1 : 0);
    sizes.disconnect();
    grid.replaceChildren(...found.slice(0, limit).map(card));
    $("#more").hidden = found.length <= limit;
  }
  for (const value of tags) {
    const btn = document.createElement("button");
    btn.dataset.analyticsEvent = "filter_tag";
    btn.value = value;
    btn.textContent = value || "全部作品";
    btn.onclick = () => {
      tag = value === tag ? "" : value;
      limit = 12;
      render();
    };
    nav.append(btn);
  }
  let timer;
  input.oninput = () => {
    limit = 12;
    clearTimeout(timer);
    timer = setTimeout(render, 240);
  };
  $("#sort").onclick = () => {
    oldest = !oldest;
    render();
  };
  $("#more").onclick = () => {
    const found = search(items, input.value, tag, oldest);
    grid.append(
      ...found.slice(limit, limit + 12).map((item, i) => card(item, limit + i)),
    );
    limit += 12;
    $("#more").hidden = found.length <= limit;
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== input) {
      e.preventDefault();
      input.focus();
    }
  });
  render();
}
fetch("./videos.json", { cache: "no-cache" })
  .then((r) => r.json())
  .then(start)
  .catch(() => {
    $("#count").textContent = "作品加载失败，请刷新页面重试。";
  });

enhanceCover(document.querySelector(".cover"), () => plate).then(value => {
  scene = value;
});
