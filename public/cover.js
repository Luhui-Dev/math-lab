export function needsPoster(connection, reducedMotion, local = false) {
  if (reducedMotion || connection?.saveData) return true;
  // Browser WAN estimates do not measure the local preview server.
  if (local) return false;
  return ["slow-2g", "2g", "3g"].includes(connection?.effectiveType) ||
    connection?.downlink < 1.5 || connection?.rtt >= 600;
}

export async function enhanceCover(cover, currentPlate) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const limited = () => needsPoster(connection, motion.matches, local) || (!local && !navigator.onLine);
  if (limited() || !window.WebGL2RenderingContext) return;

  const poster = cover.querySelector("img");
  const motionButton = cover.querySelector(".motion");
  const start = performance.now();
  let art, frame, observer;
  const events = new AbortController();
  const options = { signal: events.signal };
  function stop() {
    cover.classList.remove("live");
    motionButton.hidden = true;
    events.abort();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    art?.dispose();
    art = null;
  }

  try {
    await poster.decode().catch(() => {});
    if (limited() || performance.now() - start > 1600) return;
    const { createScene } = await import("./scene.js");
    if (limited() || performance.now() - start > 3500) return;
    const canvas = cover.querySelector("canvas");
    art = createScene(canvas, currentPlate());
    canvas.addEventListener("webglcontextlost", stop, options);
    motion.addEventListener("change", stop, options);
    connection?.addEventListener("change", () => { if (limited()) stop(); }, options);
    if (!local) window.addEventListener("offline", stop, options);
    cover.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      const rect = cover.getBoundingClientRect();
      art.aim((event.clientX - rect.left) / rect.width - .5,
              (event.clientY - rect.top) / rect.height - .5);
    }, options);
    cover.addEventListener("pointerleave", () => art.aim(0, 0), options);

    let visible = false, paused = false, last = 0, slowFrames = 0;
    function tick(now) {
      const elapsed = now - last;
      if (elapsed >= 32) {
        slowFrames = last && elapsed > 85 ? slowFrames + 1 : 0;
        if (slowFrames >= 12) return stop();
        last = now;
        try {
          art.draw(Math.min(elapsed, 60) / 1000);
          if (!cover.classList.contains("live")) {
            cover.classList.add("live");
            motionButton.hidden = false;
          }
        } catch {
          return stop();
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !paused && !document.hidden && art) frame = requestAnimationFrame(tick);
    }
    motionButton.addEventListener("click", () => {
      paused = !paused;
      motionButton.classList.toggle("paused", paused);
      motionButton.setAttribute("aria-label", paused ? "播放动画" : "暂停动画");
      resume();
    }, options);
    document.addEventListener("visibilitychange", resume, options);
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    observer.observe(cover);
    return {
      select(n) {
        try {
          art?.select(n);
          if (paused) art?.draw(0);
        } catch {
          stop();
        }
      },
    };
  } catch {
    stop();
  }
}
