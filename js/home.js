// Home page motion: one orchestrated hero entrance, a slow scroll parallax on
// the hero photograph, callouts pinned to real features of that photograph,
// and the pinned trades section whose photo changes as the list scrolls.
// Everything here is additive: the page reads the same with the script off.
(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wide = matchMedia("(min-width: 900px)");

  // the sticky header's height, for anything that pins under it
  const topbar = document.querySelector(".top");
  function setTopHeight() { if (topbar) document.documentElement.style.setProperty("--top-h", topbar.offsetHeight + "px"); }
  setTopHeight(); addEventListener("resize", setTopHeight);

  // ---- hero ---------------------------------------------------------------
  const hero = document.querySelector("[data-hero]");
  if (hero) {
    const media = hero.querySelector(".hero__media");
    const img = media.querySelector("img");
    const callouts = [...hero.querySelectorAll(".callout")];
    const NW = +img.getAttribute("width") || 1344, NH = +img.getAttribute("height") || 756;
    const POS = [0.5, 0.45];   // must match object-position in the stylesheet

    // place each callout on the feature it names, however the photo is cropped
    function placeCallouts() {
      const bw = media.clientWidth, bh = media.clientHeight;
      const s = Math.max(bw / NW, bh / NH), rw = NW * s, rh = NH * s;
      const ox = (bw - rw) * POS[0], oy = (bh - rh) * POS[1];
      for (const c of callouts) {
        const x = ox + (+c.dataset.x / 100) * rw, y = oy + (+c.dataset.y / 100) * rh;
        const off = x < 16 || x > bw - 16 || y < 16 || y > bh - 16;
        c.classList.toggle("is-off", off);
        c.classList.toggle("callout--flip", x > bw * 0.62);
        c.style.left = x.toFixed(1) + "px"; c.style.top = y.toFixed(1) + "px";
      }
    }
    placeCallouts();

    // the van plate: same photo-to-pixel mapping as the callouts, then one drive-in
    const van = media.querySelector(".hero__van");
    let vanAnim = null, vanShown = false;
    function vanPoses() {
      const bw = media.clientWidth, bh = media.clientHeight;
      const s = Math.max(bw / NW, bh / NH), rw = NW * s, rh = NH * s;
      const ox = (bw - rw) * POS[0], oy = (bh - rh) * POS[1];
      const ew = (+van.dataset.w) * rw, k = ew / (+van.getAttribute("width") || ew);
      const ex = ox + (+van.dataset.x) * rw, ey = oy + (+van.dataset.y) * rh;   // plate top-left in media pixels
      // it enters from off the right edge, a little higher in the lane, slightly further from the camera
      const sx = ex + 0.62 * rw, sy = ey - 0.13 * rh;
      return { start: `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) scale(${(k * 0.9).toFixed(4)})`,
               end: `translate(${ex.toFixed(1)}px, ${ey.toFixed(1)}px) scale(${k.toFixed(4)})` };
    }
    function parkVan() {   // final pose, no motion (resize, reduced motion, or after the drive)
      if (!van) return;
      if (vanAnim) { vanAnim.cancel(); vanAnim = null; }
      van.style.transform = vanPoses().end; van.classList.add("is-placed");
    }
    function driveVan() {
      if (!van || vanShown) return; vanShown = true;
      if (reduced || !van.animate) { parkVan(); return; }
      const p = vanPoses();
      van.style.transform = p.start; van.classList.add("is-placed");
      vanAnim = van.animate([{ transform: p.start }, { transform: p.end }],
        { duration: 3600, delay: 500, easing: "cubic-bezier(0.3, 0.05, 0.1, 1)", fill: "forwards" });
      vanAnim.onfinish = () => { vanAnim = null; van.style.transform = p.end; };
    }
    let lastW = media.clientWidth, lastH = media.clientHeight;
    new ResizeObserver(() => {
      placeCallouts();
      const w = media.clientWidth, h = media.clientHeight;
      if (vanShown && (w !== lastW || h !== lastH)) parkVan();   // a real resize, not the first callback
      lastW = w; lastH = h;
    }).observe(media);

    let arrived = false;
    function arrive() {
      if (arrived) return; arrived = true;
      hero.classList.add("is-ready");
      callouts.forEach((c, i) => setTimeout(() => c.classList.add("is-shown"), reduced ? 0 : 1100 + i * 170));
      if (van) { if (van.complete) driveVan(); else van.addEventListener("load", driveVan, { once: true }); }
    }
    if (img.complete) arrive(); else img.addEventListener("load", arrive, { once: true });
    setTimeout(arrive, 2500);   // never hold the headline for a slow image

    // phones: a tap on a dot shows its label; a second tap follows the link
    callouts.forEach(c => c.addEventListener("click", (e) => {
      if (wide.matches || c.classList.contains("is-open")) return;
      e.preventDefault();
      callouts.forEach(o => o.classList.remove("is-open"));
      c.classList.add("is-open");
    }));

    if (!reduced) {
      let raf = 0;
      const onScroll = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const p = Math.min(1, Math.max(0, scrollY) / (hero.offsetHeight || 1));
          media.style.setProperty("--p", p.toFixed(4));
        });
      };
      addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }

  // ---- pinned trades ------------------------------------------------------
  const scroller = document.querySelector("[data-trades]");
  if (scroller && "IntersectionObserver" in window) {
    const items = [...scroller.querySelectorAll("[data-trade]")];
    const slides = [...scroller.querySelectorAll("[data-slide]")];
    let current = null;
    function show(key) {
      if (key === current) return;
      current = key;
      slides.forEach(s => s.classList.toggle("is-on", s.dataset.slide === key));
      items.forEach(i => i.classList.toggle("is-on", i.dataset.trade === key));
    }
    const io = new IntersectionObserver((entries) => {
      let best = null;
      for (const e of entries) if (e.isIntersecting) best = e.target;
      if (best) show(best.dataset.trade);
    }, { rootMargin: "-42% 0px -42% 0px", threshold: 0 });
    items.forEach(i => io.observe(i));
    if (items[0]) show(items[0].dataset.trade);
  }
})();
