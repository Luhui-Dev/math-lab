import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { search, videoUrl } from "../public/search.js";
const list = JSON.parse(
  readFileSync(new URL("../public/videos.json", import.meta.url)),
);
test("每条作品都有唯一 ID、日期和检索标签", () => {
  assert.equal(new Set(list.map((x) => x.vid)).size, list.length);
  for (const v of list) {
    assert.equal(typeof v.vid, "string");
    assert.ok(v.title && v.tags.length);
    assert.equal(new Date(v.date).toISOString().slice(0, 10), v.date);
    assert.equal(
      videoUrl(v.vid),
      "https://open.douyin.com/player/video?vid=" + v.vid + "&autoplay=0",
    );
  }
});
test("公式、多个词、标签和日期顺序", () => {
  const pair = list.filter((x) =>
    ["7723076295705251106", "7722854323952127275"].includes(x.vid),
  );
  assert.equal(
    search(pair, "bq + 2pq 垂足", "二次函数")[0].vid,
    "7722854323952127275",
  );
  assert.equal(
    search(pair, "圣诞 cos 单位圆 投影", "三角函数")[0].vid,
    "7723076295705251106",
  );
  assert.equal(search(pair, "BQ＋2PQ", "三角函数").length, 0);
  assert.equal(search(pair, "", "", true)[0].vid, "7722854323952127275");
});

test("定角构圆可按题型、角度和线段检索", () => {
  const [eg] = search(list, "30度 EG 最短", "动点最值");
  assert.equal(eg.vid, "7724293612602789171");
  assert.equal(search(list, "定角构圆", "平面几何")[0], eg);
});

test("作品使用对应的独立互动页，构建保留完整文件", () => {
  for (const [vid, art, title] of [
    ["7724293612602789171", "eg-minimum", "EG 最短是多少"],
    ["7723076295705251106", "helix", "螺旋线的两个影子"],
    ["7722854323952127275", "parabola", "动点 P 在哪里"],
  ]) {
    assert.equal(list.find(item => item.vid === vid).art, art);
    const file = `experiments/${art}.html`;
    const html = readFileSync("dist/" + file, "utf8");
    assert.ok(html.includes(title));
    assert.ok(html === readFileSync("public/" + file, "utf8"));
    const detail = readFileSync(`dist/works/${vid}/index.html`, "utf8");
    const link = detail.match(/<a class="experiment"[^>]*>/)[0];
    assert.ok(link.includes(`/experiments/${art}.html"`));
    assert.ok(link.includes('target="_blank"'));
    assert.ok(link.includes('rel="noopener noreferrer"'));
    assert.ok(detail.includes('data-analytics-event="open_experiment"'));
  }
});

test("可按新增折叠区标题和正文检索", () => {
  const item = {
    title: "测试",
    tags: [],
    sections: [{ title: "练习题", lines: ["求出交点"] }],
  };
  assert.deepEqual(search([item], "练习题 交点"), [item]);
});
