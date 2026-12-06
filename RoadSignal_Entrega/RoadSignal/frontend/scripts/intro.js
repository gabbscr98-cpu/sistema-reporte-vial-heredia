"use strict";

const RoadIntro = (() => {
  const dialog = document.querySelector("#signalIntro");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const key = "roadsignal-intro-immersive-v3";
  let timer;
  let seen = false;
  let source;
  let cleanupScene;
  function finish() {
    clearTimeout(timer);
    cleanupScene?.();
    cleanupScene = undefined;
    if (dialog.open) dialog.close();
    if (source?.isConnected) source.focus({ preventScroll: true });
  }
  function play(trigger) {
    if (dialog.open || typeof dialog.showModal !== "function") return false;
    source = trigger;
    const duration = reduced.matches ? 760 : 5500;
    dialog.style.setProperty("--launch-duration", duration + "ms");
    dialog.showModal();
    timer = setTimeout(finish, duration);
    if (!reduced.matches) RoadAudio.play("launch");
    const terrain = dialog.querySelector(".launch-terrain");
    if (terrain && !reduced.matches) {
      try { cleanupScene = RoadScene.mount(terrain, { cinematic:true }); }
      catch { terrain.hidden = true; }
    }
    return true;
  }
  function firstVisit() {
    try { seen ||= localStorage.getItem(key) === "1"; } catch {}
    if (seen) return;
    if (document.hidden) {
      document.addEventListener("visibilitychange", firstVisit, { once: true });
      return;
    }
    if (play(document.querySelector("#main"))) {
      seen = true;
      try { localStorage.setItem(key, "1"); } catch {}
    }
  }
  dialog.addEventListener("cancel", event => event.preventDefault());
  return { firstVisit };
})();
