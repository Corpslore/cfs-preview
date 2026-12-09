// Exploded building: the plates start stacked as one building and pull apart as
// the reader scrolls through the pinned section. --p runs 0 (whole) to 1 (open).
// The list on the left follows the plate that is currently separating; hovering
// or focusing a list item or plate highlights that layer.
(function () {
  var sec = document.querySelector('[data-explode]');
  if (!sec) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(max-width: 900px)').matches;
  var items = [].slice.call(sec.querySelectorAll('[data-layer]'));
  var plates = [].slice.call(sec.querySelectorAll('[data-plate]'));
  var n = plates.length;
  var current = -1;

  function setActive(i) {
    if (i === current) return;
    current = i;
    items.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
    plates.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
  }

  function focus(i) { sec.setAttribute('data-focus', i == null ? '' : i); }
  items.concat(plates).forEach(function (el) {
    var i = +el.getAttribute('data-layer') || +el.getAttribute('data-plate');
    el.addEventListener('mouseenter', function () { focus(i); });
    el.addEventListener('focusin', function () { focus(i); });
    el.addEventListener('mouseleave', function () { focus(null); });
    el.addEventListener('focusout', function () { focus(null); });
  });

  if (still) {
    sec.style.setProperty('--p', 1);
    setActive(0);
    return;
  }

  var stage = sec.querySelector('.explode__pin');
  var ticking = false;
  function update() {
    ticking = false;
    if (window.matchMedia('(max-width: 900px)').matches) { sec.style.setProperty('--p', 1); setActive(0); return; }
    var r = sec.getBoundingClientRect();
    var travel = sec.offsetHeight - stage.offsetHeight;
    var p = travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 1;
    // ease so the plates leave slowly and settle slowly
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    sec.style.setProperty('--p', e.toFixed(4));
    // the plate separating right now: top plate first
    setActive(Math.min(n - 1, Math.floor(p * n)));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
})();
