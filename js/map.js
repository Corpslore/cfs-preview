// Service-area map: draw the rings and fill the counties once the map scrolls
// into view. With reduced motion the stylesheet shows the finished state.
const maps = document.querySelectorAll(".map");
if (maps.length && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }, { threshold: 0.35 });
  maps.forEach(m => io.observe(m));
} else {
  maps.forEach(m => m.classList.add("is-in"));
}
