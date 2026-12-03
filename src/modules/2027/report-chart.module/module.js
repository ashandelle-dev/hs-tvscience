// Report Chart: when a chart scrolls into view, numbers count up from 0 and bars, donut arcs and stat bars
// draw in (CSS in main.css "Report charts"). Same feel as the 2026 holiday report: ease-out, played once.
(function () {
  var COUNT_MS = 1200;
  var charts = document.querySelectorAll("[data-report-chart]:not([data-report-ready])");
  if (!charts.length) return;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return; // final values are already in the markup

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // "73%" -> { before: "", target: 73, after: "%" }
  function parse(el) {
    var match = (el.getAttribute("data-final") || "").match(/^(\D*)(\d+)(.*)$/);
    return match ? { before: match[1], target: parseInt(match[2], 10), after: match[3] } : null;
  }

  function countUp(el) {
    var parts = parse(el);
    if (!parts) return;
    var start = null;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / COUNT_MS);
      el.textContent = parts.before + Math.round(easeOutCubic(t) * parts.target) + parts.after;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var unit = entry.target;
        observer.unobserve(unit);
        // Next frame so the zero state paints before the transition starts
        requestAnimationFrame(function () {
          unit.classList.add("is-visible");
          unit.querySelectorAll("[data-count]").forEach(countUp);
        });
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -10% 0px" }
  );

  charts.forEach(function (chart) {
    chart.setAttribute("data-report-ready", "");
    // A chart animates as one unit, unless it marks parts (e.g. two stacked bar lists) that animate on their own
    var units = chart.querySelectorAll("[data-report-unit]");
    (units.length ? Array.prototype.slice.call(units) : [chart]).forEach(function (unit) {
      unit.classList.add("report-anim");
      unit.querySelectorAll("[data-count]").forEach(function (el) {
        el.setAttribute("data-final", el.textContent.trim());
        var parts = parse(el);
        if (parts) el.textContent = parts.before + "0" + parts.after;
      });
      observer.observe(unit);
    });
  });
})();
