// One building, every trade.
// An axonometric drawing of a two-storey commercial building, built from boxes
// in Three.js. On wide screens the camera walks around it as the page scrolls
// and each trade is called out in turn. On phones, or with reduced motion,
// the drawing stands still and the chips under it turn the building.
// If anything here fails, the photo that is already in the markup stays.

import * as THREE from "../vendor/three.module.min.js";

// the sticky hero sits under the sticky header: tell the stylesheet how tall the header is
const topbar = document.querySelector(".top");
function setTopHeight() { if (topbar) document.documentElement.style.setProperty("--top-h", topbar.offsetHeight + "px"); }
setTopHeight(); addEventListener("resize", setTopHeight);

const root = document.querySelector("[data-building]");
if (root) init(root);

function init(root) {
  const canvas = root.querySelector("canvas");
  const section = root.closest(".hero--3d");
  const labels = [...root.querySelectorAll("[data-callout]")];
  const chips = [...document.querySelectorAll("[data-trade]")];
  const hint = root.querySelector(".hero__hint");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const C = {
    ink: 0x15202b, concrete: 0xeeefeb, deep: 0xdfe1db, galv: 0x8a949c,
    blueprint: 0x2a5b8c, amber: 0xf5a300, white: 0xffffff, roofNew: 0xf7f7f3,
  };

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd2cc, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(12, 18, 9);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.35);
  fill.position.set(-14, 8, -6);
  scene.add(fill);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const LOOK = new THREE.Vector3(0.6, 3.2, 0.3);
  const ELEV = THREE.MathUtils.degToRad(27);
  const DIST = 60;

  // ---- parts --------------------------------------------------------------
  const parts = {};      // key -> [{mesh, base}]
  const lineMat = new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: 0.85 });
  const glassLine = new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: 0.35 });

  function box(w, h, d, x, y, z, color, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshLambertMaterial({ color, transparent: !!opts.opacity, opacity: opts.opacity ?? 1 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    scene.add(m);
    if (!opts.noEdge) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), opts.opacity ? glassLine : lineMat);
      e.position.copy(m.position); e.rotation.copy(m.rotation);
      scene.add(e);
    }
    if (opts.part) (parts[opts.part] ||= []).push({ mesh: m, base: new THREE.Color(color) });
    return m;
  }
  function cyl(r, h, x, y, z, color, part) {
    const geo = new THREE.CylinderGeometry(r, r, h, 14);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); scene.add(m);
    if (part) (parts[part] ||= []).push({ mesh: m, base: new THREE.Color(color) });
    return m;
  }

  // ground and parking
  box(34, 0.12, 24, 1, -0.06, 1, C.concrete, { noEdge: true });
  const grid = new THREE.GridHelper(60, 30, C.ink, C.ink);
  grid.material.transparent = true; grid.material.opacity = 0.07; grid.position.y = -0.02;
  scene.add(grid);
  for (let i = 0; i < 7; i++) box(0.1, 0.02, 2.6, -9 + i * 2.2, 0.01, 10.4, C.white, { noEdge: true });

  // main block
  box(16, 7, 10, 0, 3.5, 0, C.deep);
  box(16.3, 0.5, 10.3, 0, 7.25, 0, C.concrete);                       // parapet
  box(15.5, 0.06, 9.5, 0, 7.03, 0, C.deep, { part: "roofing" });        // roof membrane
  box(7.4, 0.08, 9.3, -3.95, 7.05, 0, C.roofNew, { part: "roofing" });  // recoated half
  box(0.5, 0.5, 0.5, 0.05, 7.3, 0, C.white, { part: "roofing" });       // coating bucket

  // front: storefront, window band, entrance
  box(9, 3.1, 0.12, -3, 1.65, 5.06, C.blueprint, { opacity: 0.7 });
  for (let i = -3; i <= 3; i++) box(0.08, 3.1, 0.16, -3 + i * 1.5, 1.65, 5.1, C.ink, { noEdge: true });
  box(14.4, 1.5, 0.12, 0, 5.4, 5.06, C.blueprint, { opacity: 0.7 });
  for (let i = -4; i <= 4; i++) box(0.08, 1.5, 0.16, i * 1.6, 5.4, 5.1, C.ink, { noEdge: true });
  box(2.6, 3.0, 1.6, 3.6, 1.5, 5.8, C.blueprint, { opacity: 0.6, part: "security" });   // vestibule
  box(3.6, 0.16, 2.4, 3.6, 3.15, 6.0, C.ink, { part: "security" });                      // canopy
  box(0.22, 0.34, 0.08, 5.0, 1.3, 6.62, C.galv, { part: "security" });                   // card reader
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshLambertMaterial({ color: C.ink }));
  dome.position.set(2.2, 3.0, 6.9); scene.add(dome);
  (parts.security ||= []).push({ mesh: dome, base: new THREE.Color(C.ink) });

  // right face: loading dock
  box(0.14, 3.2, 2.8, 8.07, 1.7, -2.3, C.galv, { part: "doors" });
  box(0.14, 3.2, 2.8, 8.07, 1.7, 1.0, C.galv, { part: "doors" });
  for (const z of [-3.4, -1.2, -0.1, 2.1]) box(0.3, 0.5, 0.3, 8.2, 0.9, z, C.ink, { part: "doors" }); // bumpers
  box(0.12, 2.4, 1.2, 8.06, 1.3, 3.4, C.ink, { part: "doors" });                         // man door

  // rooftop units and screen
  for (const [x, z] of [[-4.2, -1.6], [-0.6, -2.2], [3.4, -1.2]]) {
    box(2.5, 0.3, 1.9, x, 7.22, z, C.deep, { part: "hvac" });
    box(2.3, 1.3, 1.7, x, 8.0, z, C.concrete, { part: "hvac" });
    box(1.4, 0.6, 0.05, x, 8.1, z + 0.86, C.galv, { part: "hvac" });
    box(1.1, 0.06, 1.1, x, 8.68, z, C.galv, { part: "hvac" });
  }
  for (let i = 0; i < 9; i++) box(0.08, 1.5, 0.08, -3.2 + i * 0.8, 8.0, -3.9, C.galv, { noEdge: true, part: "hvac" });
  box(7, 0.08, 0.08, 0, 8.7, -3.9, C.galv, { part: "hvac" });

  // left face: electrical service
  box(1.7, 1.5, 1.3, -9.9, 0.75, -2.2, C.galv, { part: "electrical" });                  // pad transformer
  box(0.14, 6.6, 0.14, -8.08, 3.3, -3.6, C.ink, { part: "electrical" });                 // riser
  box(0.1, 1.0, 0.7, -8.06, 2.0, -3.6, C.ink, { part: "electrical" });                   // disconnect
  box(0.1, 0.5, 0.4, -8.06, 1.0, -2.6, C.ink, { part: "electrical" });                   // meter

  // left face: plumbing
  box(0.2, 7.0, 0.2, -8.12, 3.5, 3.6, C.galv, { part: "plumbing" });                     // downspout
  box(0.6, 0.3, 0.6, -8.0, 7.3, 3.6, C.galv, { part: "plumbing" });                      // scupper
  cyl(0.12, 0.9, -5.5, 7.5, 2.5, C.galv, "plumbing");                                     // vent stacks
  cyl(0.12, 0.9, 1.5, 7.5, 3.0, C.galv, "plumbing");
  box(1.0, 0.5, 0.7, -9.6, 0.25, 2.8, C.galv, { part: "plumbing" });                     // backflow box

  // right-front corner: build-out scaffold
  const sx = 9.0, sz = 4.6;
  for (const [dx, dz] of [[0, 0], [1.6, 0], [0, 1.4], [1.6, 1.4]]) box(0.1, 6.4, 0.1, sx + dx, 3.2, sz + dz, C.galv, { noEdge: true, part: "general-contracting" });
  for (const y of [2.2, 4.4]) {
    box(1.8, 0.08, 0.08, sx + 0.8, y, sz, C.galv, { noEdge: true, part: "general-contracting" });
    box(1.8, 0.08, 0.08, sx + 0.8, y, sz + 1.4, C.galv, { noEdge: true, part: "general-contracting" });
    box(1.6, 0.1, 1.3, sx + 0.8, y + 0.05, sz + 0.7, C.concrete, { part: "general-contracting" });
  }

  // ---- callouts -----------------------------------------------------------
  const ORDER = ["roofing", "hvac", "electrical", "plumbing", "security", "general-contracting", "doors"];
  const ANCHOR = {
    roofing: [-3.9, 7.4, 2.2], hvac: [-0.6, 9.2, -2.2], electrical: [-9.9, 2.0, -2.2],
    plumbing: [-8.1, 5.6, 3.6], security: [3.6, 3.6, 7.0], "general-contracting": [9.8, 5.2, 5.3], doors: [8.2, 3.8, -0.7],
  };
  const AZ = { roofing: -22, hvac: 6, electrical: -62, plumbing: -40, security: 24, "general-contracting": 48, doors: 92 };
  const labelFor = Object.fromEntries(labels.map(l => [l.dataset.callout, l]));
  const v = new THREE.Vector3();

  // ---- state --------------------------------------------------------------
  const pinned = section && matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let az = THREE.MathUtils.degToRad(-30), azTarget = az;   // azimuth
  let progress = 0, shown = 0, active = null, dragging = false, lastX = 0, raf = 0, w = 0, h = 0;

  function place() {
    const theta = az;
    camera.position.set(
      LOOK.x + DIST * Math.cos(ELEV) * Math.sin(theta),
      LOOK.y + DIST * Math.sin(ELEV),
      LOOK.z + DIST * Math.cos(ELEV) * Math.cos(theta));
    camera.lookAt(LOOK);
  }
  function size() {
    const r = root.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const halfW = aspect >= 1 ? 14 : 12.5;
    const halfH = halfW / aspect;
    camera.left = -halfW; camera.right = halfW; camera.top = halfH - 0.5; camera.bottom = -halfH - 0.5;
    camera.updateProjectionMatrix();
  }
  function setActive(key) {
    active = key;
    chips.forEach(c => c.setAttribute("aria-pressed", String(c.dataset.trade === key)));
    labels.forEach(l => l.classList.toggle("is-active", l.dataset.callout === key));
  }
  function tint() {
    let moving = false;
    for (const key in parts) for (const { mesh, base } of parts[key]) {
      const target = key === active ? new THREE.Color(C.amber) : base;
      const c = mesh.material.color;
      if (c.equals(target)) continue;
      c.lerp(target, 0.18);
      if (Math.abs(c.r - target.r) + Math.abs(c.g - target.g) + Math.abs(c.b - target.b) < 0.01) c.copy(target);
      moving = true;
    }
    return moving;
  }
  function placeLabels() {
    if (!labels.length) return;
    for (const key of ORDER) {
      const l = labelFor[key]; if (!l) continue;
      v.set(...ANCHOR[key]).project(camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      l.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      l.classList.toggle("callout--flip", x > w * 0.58);
    }
  }
  function frame() {
    raf = 0;
    let moving = false;
    const dAz = azTarget - az;
    if (Math.abs(dAz) > 0.0005) { az += dAz * 0.1; moving = true; } else az = azTarget;
    place();
    if (tint()) moving = true;
    renderer.render(scene, camera);
    placeLabels();
    root.classList.add("is-3d");
    if (moving) tick();
  }
  function tick() { if (!raf) raf = requestAnimationFrame(frame); }

  // ---- scroll mode (wide screens) ----------------------------------------
  function onScroll() {
    const rect = section.getBoundingClientRect();
    const total = section.offsetHeight - innerHeight;
    progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
    azTarget = THREE.MathUtils.degToRad(-30 + 125 * progress);
    const n = ORDER.length;
    let count = 0;
    for (let i = 0; i < n; i++) if (progress >= (i + 0.6) / (n + 0.4)) count = i + 1;
    if (count !== shown) {
      shown = count;
      labels.forEach(l => l.classList.toggle("is-shown", ORDER.indexOf(l.dataset.callout) < shown));
      setActive(shown ? ORDER[shown - 1] : null);
    }
    if (hint) hint.classList.toggle("is-hidden", progress > 0.04);
    tick();
  }

  // ---- tap and drag mode (phones, reduced motion) -------------------------
  function showTrade(key) {
    setActive(key);
    azTarget = THREE.MathUtils.degToRad(AZ[key]);
    tick();
  }
  function onDown(e) { dragging = true; lastX = e.clientX; canvas.setPointerCapture?.(e.pointerId); }
  function onMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX;
    azTarget += dx * 0.008; az = azTarget; tick();
  }
  function onUp() { dragging = false; }

  // ---- go -----------------------------------------------------------------
  size(); place();
  new ResizeObserver(() => { size(); tick(); }).observe(root);

  if (pinned) {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    onScroll();
  } else {
    root.classList.add("is-static");
    labels.forEach(l => l.classList.add("is-shown"));
    if (reduced) { az = azTarget = THREE.MathUtils.degToRad(-24); }
    chips.forEach(c => c.addEventListener("click", () => showTrade(c.dataset.trade)));
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    if (hint) hint.textContent = "Drag to turn the building";
    tick();
  }
}
