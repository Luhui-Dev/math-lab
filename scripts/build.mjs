import { buildSync } from "esbuild";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { videoUrl } from "../public/search.js";

const base = (process.env.SITE_URL || "https://mathlab.luhuidev.com").replace(/\/+$/, "").replace(/^http:/, "https:");
const prefix = new URL(base).pathname.replace(/\/$/, "");
if (!["https://mathlab.luhuidev.com","https://luhuidev.com/math-lab","https://luhui-dev.github.io/math-lab"].includes(base))
  throw new Error("Unexpected deployment URL: " + base);
const env = process.env.NEXT_PUBLIC_APP_ENV || "production";
const gtm = process.env.NEXT_PUBLIC_GTM_ID || "GTM-NNJP6S5J";
if (!/^GTM-[A-Z0-9]+$/.test(gtm) || !["production","development","staging"].includes(env))
  throw new Error("Invalid analytics configuration");
const read = file => readFileSync("public/" + file, "utf8");
const items = JSON.parse(read("videos.json"));
const template = read("index.html");
const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;");
const path = item => "/works/" + item.vid + "/";
const link = item => '<a data-analytics-event="work_detail" href="' + path(item) + '">' + esc(item.title) + '</a>';
const urls = ["/", ...items.map(path)];
if (!items.length || new Set(urls).size !== urls.length) throw new Error("Invalid catalog");
for (const item of items) {
  videoUrl(item.vid);
  if (item.art && (!/^[a-z0-9-]+$/.test(item.art) || !existsSync(`public/experiments/${item.art}.html`)))
    throw new Error("Invalid or missing experiment: " + item.art);
}
rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", { recursive: true });
function write(file, text) {
  if (file.endsWith(".html")) {
    text = text.replace(/(href|src)="\/(?!\/)/g, '$1="' + prefix + '/');
  }
  writeFileSync("dist/" + file, text);
}
function head(route, title, description, image, schema) {
  const url = base + route;
  const data = { "@context":"https://schema.org", url, name:title, description,
    inLanguage:"zh-CN", image:base + image, ...schema };
  return `<!doctype html>
<html lang="zh-CN" data-base="${base}" data-env="${env}" data-gtm="${gtm}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="数学实验室">
<meta property="og:locale" content="zh_CN">
<meta property="og:type" content="${route === "/" ? "website" : "article"}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${base + image}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(data).replaceAll("<","\\u003c")}</script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css?v=12">
<script type="module" src="/analytics.js"></script>
${route === "/" ? '<script type="module" src="/app.js?v=12"></script>' : ""}
</head>`;
}
const catalog = items.map(item => "<li>" + link(item) + "</li>").join("");
write("index.html", head("/", "数学实验室｜互动数学实验与视频讲解 · Luhui Dev",
  "从 30° 圆周角探索线段最短问题，旋转螺旋线观察正弦和余弦的投影，逐步推导二次函数动点最值，按知识点或公式检索数学实验、图文要点与视频讲解。", "/wave.webp",
  { "@type":"CollectionPage", mainEntity:{ "@type":"ItemList",
    itemListElement:items.map((item,i)=>({ "@type":"ListItem",position:i+1,name:item.title,url:base+path(item) })) } })
  + template.slice(template.indexOf("<body>")).replace('<div id="grid"></div>',
    () => '<div id="grid"><ol class="catalog">' + catalog + '</ol></div>').replace("加载中…", "作品目录"));
for (const item of items) {
  const route = path(item);
  mkdirSync("dist" + route, {recursive:true});
  const notes = item.notes || [];
  const image = ({ "eg-minimum": "/eg-minimum.svg", parabola: "/arc.webp" })[item.art] || "/wave.webp";
  const description = notes.slice(0,2).join("") || item.title + " · " + item.tags.join("、");
  const page = head(route, item.title + "｜数学实验室", description, image, {
    "@type":"LearningResource", datePublished:item.date, keywords:item.tags,
    learningResourceType:"数学实验", author:{"@type":"Person",name:"Luhui Dev",url:"https://luhuidev.com/zh-cn"},
  });
  write(route.slice(1)+"index.html", page + `
<body>
<main class="work-page" data-vid="${item.vid}">
  <a href="/" data-analytics-event="home">← 数学实验室</a>
  <div class="meta"><em>${item.tags.map(esc).join(" · ")}</em><time>${esc(item.date)}</time></div>
  <h1>${esc(item.title)}</h1>
  <img src="${image}" alt="" width="2172" height="724" style="height:auto">
  <div class="sections">
    ${item.art ? `<a class="experiment" href="/experiments/${item.art}.html" data-analytics-event="open_experiment" target="_blank" rel="noopener noreferrer">互动实验<span aria-hidden="true">↗</span></a>` : ""}
    <a class="video" data-analytics-event="watch_douyin" href="https://www.douyin.com/video/${item.vid}" target="_blank" rel="noopener noreferrer">完整视频<span aria-hidden="true">↗</span></a>
  </div>
  ${notes.length ? "<h2>内容要点</h2><ol>"+notes.map(n=>"<li>"+esc(n)+"</li>").join("")+"</ol>" : ""}
  ${(item.sections||[]).map(s=>"<h2>"+esc(s.title)+"</h2>"+s.lines.map(n=>"<p>"+esc(n)+"</p>").join("")).join("")}
  <footer><a href="/">全部作品</a>${items.length>1 ? link(items[(items.indexOf(item)+1)%items.length]) : ""}</footer>
</main>
</body></html>`);
}
write("robots.txt", "User-agent: *\nAllow: /\nDisallow: /cdn-cgi/\nSitemap: "+base+"/sitemap.xml\n");
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + urls.map(route => "  <url><loc>"+base+route+"</loc></url>").join("\n")+"\n</urlset>\n");
write("404.html", '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="robots" content="noindex"><title>找不到作品</title><a href="/">返回数学实验室</a></html>');
write(".nojekyll","");
console.log("Built",urls.length,"canonical pages");

buildSync({
  entryPoints: ["scene.js"],
  outfile: "dist/scene.js",
  format: "esm",
  bundle: true,
  minify: true,
});
cpSync("node_modules/three/LICENSE", "dist/three-LICENSE.txt");
