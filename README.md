# 数学实验室

独立静态站，使用 Node.js 22，首次运行请执行 `npm ci` 安装构建依赖。在仓库根目录执行 `npm run check` 构建并测试，`npm run dev` 使用 Python 3 在 http://127.0.0.1:4178/ 预览。修改源文件后重新执行 `npm run build` 并刷新。只发布 dist。

## 更新作品

编辑 public/videos.json。vid 是 19 位抖音作品编号字符串，同时作为永久链接的标识。date 填 YYYY-MM-DD，title 为标题，tags 只放专题和题型，aliases 存储具体术语和常见搜索词。notes 为段落数组，sections 可添加含 title 和 lines 的折叠区。art 填实验 HTML 的文件名（不含扩展名，仅小写字母、数字及连字符），无实验时省略。首页作品卡片直接内嵌抖音播放器，默认不自动播放。跨域播放器未提供播放通知和暂停接口，桌面按焦点切换，触屏先点「切换到此视频」再播放。切换会重建上一播放器，进度重置。首页和作品页在新标签页打开 art 对应的 public/experiments/ 下的同名 HTML。helix 自带图片和音乐，parabola 和 eg-minimum 需要联网加载大角 Algeo SDK，部署时需确认应用授权域名。首页标题链接到独立作品页，完整视频打开抖音。

## 独立发布

推送 main 触发本仓库的 GitHub Pages 工作流。工作流从 Pages 配置读取 SITE_URL，同时支持主域下 /math-lab/ 和独立域名 https://mathlab.luhuidev.com 。本地默认模拟独立域名的根路径。

首页与作品页都包含静态链接、canonical、Open Graph 和 JSON-LD。每次构建都按作品数据重新生成 sitemap.xml 和 robots.txt。子路径部署时，爬虫读取域名根目录 robots.txt，应在 Search Console 单独提交 https://luhuidev.com/math-lab/sitemap.xml 。

切换独立域名时，在 Pages 设置添加 mathlab.luhuidev.com，在 Cloudflare DNS 设置 mathlab 的 CNAME 指向 luhui-dev.github.io，先仅 DNS 解析。证书生效后启用 HTTPS 并重新运行工作流。核对域名根目录 robots.txt 和 sitemap.xml，提交新站点地图，检查主站导航。

## 统计

与 Luhui Dev 共用 NEXT_PUBLIC_GTM_ID 和 NEXT_PUBLIC_APP_ENV 两个仓库变量。只有构建时配置的生产地址加载 GTM。预览只输出 [analytics:dev]。通过 dataLayer 发送 page_view 和 select_content，并在 Clarity 已加载时发送 cta_click。自定义页面事件移除搜索词 q。作品交互携带 content_id，名称包括 work_detail、open_experiment、toggle_notes、watch_douyin。抖音 iframe 内的播放动作不计为站内点击。

发布后用 GTM 预览、GA4 DebugView 和 Clarity 核对容器触发范围及去重。统计服务的后台接收情况不能由本地单元测试确认。

## 首页三维插画

`scene.js` 在构建时打包到 dist，浏览器在首图解码后按需加载。首页使用 phase.webp 和 point.webp 作为静态首帧，作品页继续使用原插画。调整场景后，可在本地预览页控制台运行以下代码，按顺序导出两幅 1800 × 600 的 WebP 到下载目录，检查后更新 public。

```js
const { createScene } = await import("./scene.js");
const canvas = document.createElement("canvas");
canvas.style.cssText = "width:1800px;max-width:none;position:fixed;left:-2000px";
document.body.append(canvas);
const art = createScene(canvas, 0);
for (const [i, name] of ["phase.webp", "point.webp"].entries()) {
  art.select(i);
  art.draw(0);
  const link = document.createElement("a");
  link.download = name;
  link.href = canvas.toDataURL("image/webp", .84);
  link.click();
}
art.dispose();
canvas.remove();
```
