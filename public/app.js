import { enhanceCover } from "./cover.js?v=7";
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
// 抖音跨域播放器没有播放通知或暂停接口。切换时卸载旧实例以停止音视频。
const touch = matchMedia("(pointer: coarse)").matches;
let lastPlayer, focusTimer;
function selectPlayer(frame) {
  if (lastPlayer === frame) return;
  if (lastPlayer?.isConnected) {
    const replacement = lastPlayer.cloneNode(false);
    lastPlayer.replaceWith(replacement);
    if (touch) setSelectable(replacement, true);
  }
  lastPlayer = frame;
  if (touch) setSelectable(frame, false);
}

// 触屏点击跨域视频不一定改变焦点，只有选中的播放器接收触摸。
function setSelectable(frame, selectable) {
  frame.tabIndex = selectable ? -1 : 0;
  frame.parentElement.querySelector(".switch-player").hidden = !selectable;
}
function prepareTouchPlayer(frame, number) {
  const button = document.createElement("button");
  button.className = "switch-player";
  button.setAttribute("aria-label", "切换到视频：" + frame.title);
  button.innerHTML = "<span>切换到此视频</span>";
  button.onclick = () => {
    const current = button.parentElement.querySelector("iframe");
    selectPlayer(current);
    if (button.matches(":focus-visible")) current.focus();
  };
  frame.parentElement.append(button);
  if (number === 0) selectPlayer(frame);
  else setSelectable(frame, true);
}

// 两个 iframe 间直接切换不会再次触发顶层 blur，仅在播放器获得焦点时检查。
function checkPlayerFocus() {
  clearTimeout(focusTimer);
  const frame = document.activeElement;
  if (document.hidden || !grid.contains(frame) || !frame.matches(".player iframe")) return;
  selectPlayer(frame);
  focusTimer = setTimeout(checkPlayerFocus, 80);
}
if (!touch) {
  window.addEventListener("blur", () => setTimeout(checkPlayerFocus, 0));
  document.addEventListener("visibilitychange", checkPlayerFocus);
}

const params = new URLSearchParams(location.search);
input.value = params.get("q") || "";
let tag = params.get("tag") || "",
  oldest = params.get("order") === "asc",
  limit = 12;
// 抖音竖屏播放器有固定的内容宽度。窄卡片按比例缩放，避免裁掉播放控件。
const sizes = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    const frame = target.querySelector("iframe");
    const scale = Math.min(contentRect.width / frame.width, contentRect.height / frame.height);
    frame.style.transform =
      "translate(-50%, -50%) scale(" + scale + ")";
  }
});
function card(item, number) {
  const el = $("#card").content.firstElementChild.cloneNode(true);
  el.dataset.vid = item.vid;
  const frame = el.querySelector(".player iframe");
  frame.title = item.title;
  frame.src = videoUrl(item.vid);
  if (touch) prepareTouchPlayer(frame, number);
  sizes.observe(frame.parentElement);
  el.querySelector(".video").href = "https://www.douyin.com/video/" + item.vid;
  el.querySelector("em").textContent =
    "Nº " + String(number + 1).padStart(2, "0");
  const experiment = el.querySelector(".experiment");
  if (item.art) {
    experiment.href = `./experiments/${item.art}.html`;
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
    clearTimeout(focusTimer);
    lastPlayer = null;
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
