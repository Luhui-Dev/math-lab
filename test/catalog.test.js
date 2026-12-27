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

import { projection } from "../public/figures.js";
test("投影落在直线上，PQ 垂直于直线，Q 可越过 B", () => {
  for (let i = 0; i <= 100; i++) {
    const { x, y, qx, qy } = projection(i / 100);
    assert.ok(Math.abs(qx + 2 * qy - 300) < 1e-8);
    assert.ok(Math.abs(2 * (x - qx) - (y - qy)) < 1e-8);
  }
  assert.equal(projection(6 / 7).qx, 180);
  assert.ok(projection(1).qx > 180);
});

test("可按新增折叠区标题和正文检索", () => {
  const item = {
    title: "测试",
    tags: [],
    sections: [{ title: "练习题", lines: ["求出交点"] }],
  };
  assert.deepEqual(search([item], "练习题 交点"), [item]);
});
