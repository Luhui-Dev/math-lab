// 屏幕纵坐标向下。抛物线与直线 y=150−x/2 相交于 B(180,60)。
export function projection(t) {
  const x = 60 + 140 * t,
    y = 30 + (x - 120) ** 2 / 120;
  const qx = (x + 0.5 * (150 - y)) / 1.25;
  return { x, y, qx, qy: 150 - qx / 2 };
}
const blue = "#183eb5",
  red = "#d93f16";
function draw(ctx, art, t) {
  ctx.clearRect(0, 0, 240, 150);
  function line(color, points, width = 1.6) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  }
  function point(x, y, color, label, dx = 5, dy = -6) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, 2 * Math.PI);
    ctx.fill();
    if (label) ctx.fillText(label, x + dx, y + dy);
  }
  ctx.font = "italic 13px Georgia";
  const curve = (fn) => Array.from({ length: 241 }, (_, x) => [x, fn(x)]);
  if (art === "helix") {
    const phase = t * 2 * Math.PI;
    line(
      "#bcb7a9",
      [
        [0, 75],
        [240, 75],
      ],
      1,
    );
    line(
      "#bcb7a9",
      [
        [t * 240, 8],
        [t * 240, 142],
      ],
      1,
    );
    for (const [color, f, name] of [
      [blue, Math.sin, "sin"],
      [red, Math.cos, "cos"],
    ]) {
      line(
        color,
        curve((x) => 75 - 46 * f((Math.PI * x) / 120)),
      );
      point(240 * t, 75 - 46 * f(phase), color);
      ctx.fillText(name, name === "sin" ? 47 : 108, name === "sin" ? 20 : 138);
    }
  } else {
    const { x, y, qx, qy } = projection(t);
    line(
      blue,
      curve((u) => 30 + (u - 120) ** 2 / 120),
    );
    line(
      "#928b7b",
      [
        [0, 150],
        [240, 30],
      ],
      1,
    );
    line(
      red,
      [
        [x, y],
        [qx, qy],
      ],
      2.4,
    );
    line(
      blue,
      [
        [qx, qy],
        [180, 60],
      ],
      2.4,
    );
    point(180, 60, blue, "B", 13, -10);
    point(qx, qy, "#242833", "Q", -12, 16);
    point(x, y, red, "P", -14, -9);
  }
}
export function readings(art, t) {
  if (art === "helix") {
    const angle = 2 * Math.PI * t;
    return [`t = ${(2*t).toFixed(2)}π`, `sin t = ${Math.sin(angle).toFixed(2)}`, `cos t = ${Math.cos(angle).toFixed(2)}`];
  }
  const { x, y, qx, qy } = projection(t);
  const bq = Math.hypot(180 - qx, 60 - qy);
  const pq = Math.hypot(x - qx, y - qy);
  return [`BQ = ${bq.toFixed(2)}`, `PQ = ${pq.toFixed(2)}`, `BQ + 2PQ = ${(bq + 2*pq).toFixed(2)}`];
}
export function mount(el, art, values) {
  if (!["helix", "parabola"].includes(art)) {
    el.hidden = true;
    return;
  }
  el.innerHTML =
    '<canvas width="720" height="450"></canvas><div class="scrub"><button type="button"></button><input type="range" min="0" max="1000" value="290" /></div>';
  const ctx = el.querySelector("canvas").getContext("2d");
  ctx.scale(3, 3);
  const range = el.querySelector("input"),
    btn = el.querySelector("button");
  range.setAttribute(
    "aria-label",
    art === "helix" ? "调整正弦与余弦的取值位置" : "调整抛物线上点 P 的位置",
  );
  let active = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    visible = false,
    raf,
    last,
    step = 1,
    t = 0.29;
  const fields = readings(art, t).map(() => document.createElement("span"));
  values.replaceChildren(...fields);
  function paint() {
    draw(ctx, art, t);
    readings(art, t).forEach((text, i) => {
      if (fields[i].textContent !== text) fields[i].textContent = text;
    });
  }
  function frame(now) {
    const dt = last ? Math.min(now - last, 80) : 0;
    last = now;
    t += (dt * step) / 7600;
    if (t >= 1 || t <= 0) {
      t = Math.max(0, Math.min(1, t));
      step = t >= 1 ? -1 : 1;
    }
    range.value = Math.round(1000 * t);
    paint();
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(raf);
    last = null;
    btn.textContent = active ? "Ⅱ" : "▷";
    btn.setAttribute("aria-label", active ? "暂停图形演示" : "播放图形演示");
    paint();
    if (active && visible) raf = requestAnimationFrame(frame);
  }
  btn.onclick = () => {
    active = !active;
    sync();
  };
  range.oninput = () => {
    active = false;
    t = range.valueAsNumber / 1000;
    step = t === 1 ? -1 : 1;
    sync();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(el);
  sync();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(raf);
  };
}
