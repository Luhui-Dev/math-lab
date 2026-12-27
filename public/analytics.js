export function setupAnalytics(win, doc) {
  const { location } = win;
  const { gtm, env, base } = doc.documentElement.dataset;
  const live = base && location.href.startsWith(base + "/") && env === "production";
  const context = {
    env: live ? env : "development", platform: "web", lang: "zh-cn",
    page_type: location.pathname.includes("/works/") ? "math_lab_detail" : "home",
    site_name: "math_lab",
  };
  function send(event, params) {
    const payload = { event, ...context, ...params };
    if (!live) return win.console.info("[analytics:dev]", payload);
    win.dataLayer.push(payload);
    if (event === "select_content" && typeof win.clarity === "function")
      win.clarity("event", "cta_click");
  }
  if (live) {
    win.dataLayer ||= [];
    if (/^GTM-[A-Z0-9]+$/.test(gtm)) {
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const script = doc.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtm.js?id=" + gtm;
      doc.head.append(script);
    }
  }
  const url = new URL(location.href);
  url.searchParams.delete("q");
  url.hash = "";
  send("page_view", {
    page_path: location.pathname, page_title: doc.title, page_location: url.href,
    ...(url.search && { page_query: url.search.slice(1) }),
  });
  doc.addEventListener("click", (e) => {
    const el = e.target.closest("[data-analytics-event]");
    if (!el) return;
    const id = el.closest("[data-vid]")?.dataset.vid;
    send("select_content", {
      cta_name: el.dataset.analyticsEvent,
      cta_position: id ? "work" : "navigation",
      content_type: "math_lab", ...(id && { content_id: id }),
    });
  }, true);
}
if (typeof window !== "undefined") setupAnalytics(window, document);
