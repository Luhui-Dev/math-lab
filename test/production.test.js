import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setupAnalytics } from "../public/analytics.js";
const base = (process.env.SITE_URL || "https://mathlab.luhuidev.com").replace(/\/+$/, "").replace(/^http:/, "https:");
const prefix = new URL(base).pathname.replace(/\/$/, "");
const read = path => readFileSync("dist" + path, "utf8");
test("robots、sitemap、静态目录、作品正文和规范地址一致", () => {
  const list = JSON.parse(read("/videos.json"));
  const home = read("/index.html");
  assert.ok(read("/robots.txt").includes("Sitemap: "+base+"/sitemap.xml"));
  const urls = Array.from(read("/sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]);
  assert.deepEqual(urls, [base+"/",...list.map(v=>base+"/works/"+v.vid+"/")]);
  for (const url of urls) {
    const path = url.slice(base.length);
    const page = read(path+"index.html");
    assert.ok(page.includes('rel="canonical" href="'+url+'"'));
    assert.ok(page.includes('property="og:url" content="'+url+'"'));
    const data = JSON.parse(page.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(data.url,url);
    assert.ok(read(data.image.slice(base.length)).length);
    assert.ok(home.includes('href="'+prefix+path+'"') || path==="/");
    if(path!=="/") assert.ok(page.includes("<h1>") && page.includes('href="'+prefix+'/"'));
  }
});
test("生产环境用 GTM 和 Clarity 上报，预览只打印，事件不带原始搜索词", () => {
  for (const origin of [base, "http://localhost:4178"]) {
    const calls = [], scripts = [], logs = [];
    let click;
    const doc = { documentElement:{dataset:{base,gtm:"GTM-TEST",env:"production"}},
      title:"作品", head:{append:s=>scripts.push(s)}, createElement:()=>({}),
      addEventListener:(_,fn)=>click=fn };
    const win = {location:new URL(origin+"/works/123/?q=private&utm_source=test"),
      console:{info:(_,e)=>logs.push(e)},clarity:(...a)=>calls.push(a)};
    setupAnalytics(win,doc);
    click({target:{closest:()=>({dataset:{analyticsEvent:"open_experiment"},closest:()=>({dataset:{vid:"123"}})})}});
    const events = win.dataLayer || logs;
    assert.equal(events.at(-2).page_type,"math_lab_detail");
    assert.equal(events.at(-2).page_query,"utm_source=test");
    assert.ok(!JSON.stringify(events).includes("private"));
    assert.equal(events.at(-1).event,"select_content");
    assert.equal(events.at(-1).content_id,"123");
    assert.equal(scripts.length,origin===base?1:0);
    assert.deepEqual(calls,origin===base?[["event","cta_click"]]:[]);
  }
});
