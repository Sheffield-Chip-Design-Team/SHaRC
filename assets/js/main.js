/* SHaRC site interactions: nav state, reveal-on-scroll, counters,
   and the hero chip "decomposition" parallax. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----- nav ----- */
  var nav = document.getElementById("nav");
  var toggle = document.getElementById("navToggle");
  var links = document.querySelector(".nav__links");

  function onScrollNav() {
    nav.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  toggle.addEventListener("click", function () {
    var open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  links.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      links.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  /* ----- reveal on scroll ----- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ----- animated counters ----- */
  var counters = document.querySelectorAll(".stat__n");
  function runCounter(el) {
    var target = parseInt(el.dataset.count, 10);
    if (reduceMotion) { el.textContent = target; return; }
    var t0 = null;
    var dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ----- hero chip decomposition -----
     Layers spread apart as the user scrolls through the hero. */
  var stack = document.getElementById("chipStack");
  if (stack && !reduceMotion) {
    var layers = stack.querySelectorAll(".chip__layer");
    var hero = document.getElementById("top");
    var pin = hero.querySelector(".hero__pin");
    var svg = stack.querySelector("svg");
    var copy = hero.querySelector(".hero__copy");
    var cta = hero.querySelector(".hero__cta");
    var hint = hero.querySelector(".hero__scroll");
    var lift = 78; // extra SVG units each layer rises per depth when fully open

    // Cap the lift to the room there actually is, so the top (transistor)
    // layer never rises behind the fixed nav on a short screen, or over the
    // buttons when the chip is stacked under the copy on a phone. The
    // layer's top edge sits at y=210 in the 640-unit-wide viewBox.
    function fit() {
      var box = svg.getBoundingClientRect();
      var scale = box.width / 640;
      if (!scale) return;
      var stacked = box.top >= copy.getBoundingClientRect().bottom - 1;
      var limit = stacked
        ? cta.getBoundingClientRect().bottom + 10
        : pin.getBoundingClientRect().top + nav.offsetHeight + 12;
      lift = Math.max(0, Math.min(78, ((box.top - limit) / scale + 210) / 4 - 44));
    }

    function explode() {
      var rect = stack.getBoundingClientRect();
      // The hero is pinned (position: sticky) for a scroll runway whose
      // length is set in CSS (.hero::after). Measure it, and finish the
      // explosion at 75% of it so the fully-open stack is held on screen
      // for a beat before the page releases
      var runway = hero.offsetHeight - pin.offsetHeight;
      if (runway < 120) runway = window.innerHeight * 0.6;
      var progress = Math.min(Math.max(window.scrollY / (runway * 0.75), 0), 1);
      if (rect.bottom < -200) return;
      var eased = 1 - Math.pow(1 - progress, 2);
      layers.forEach(function (layer) {
        var depth = parseFloat(layer.dataset.depth);
        // package (0) sinks slightly; deeper layers lift further from the
        // static 44px-per-depth fan set in CSS
        // package sinks 44px so the die's bottom blocks (TPU row) clear it
        var dy = depth === 0 ? 44 * eased : -depth * (44 + lift * eased);
        layer.style.transform = "translateY(" + dy + "px)";
        layer.classList.toggle("is-tagged", progress > 0.08);
      });
      // the "scroll" hint has done its job once the layers start moving
      hint.style.opacity = String(1 - Math.min(progress * 3, 1));
    }
    // called directly: five style writes per event is cheap, and avoids a
    // queued-rAF flag that could wedge if a frame never fires
    window.addEventListener("scroll", explode, { passive: true });
    // re-measure once fonts and images have settled the layout, and on resize
    ["load", "resize"].forEach(function (ev) {
      window.addEventListener(ev, function () { fit(); explode(); });
    });
    // the copy slides up 26px as it is revealed; measure again once it lands
    copy.addEventListener("transitionend", function (e) {
      if (e.target === copy) { fit(); explode(); }
    });
    fit();
    explode();
  }

  /* ----- pause looping animations in blocks that are off-screen ----- */
  if ("IntersectionObserver" in window && !reduceMotion) {
    var idle = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-idle", !entry.isIntersecting);
      });
    }, { rootMargin: "200px 0px" });
    document.querySelectorAll(".hero, .section, .strip").forEach(function (el) { idle.observe(el); });
  }

  /* ----- photo strip: clone the set so the scroll loops seamlessly ----- */
  var track = document.querySelector(".strip__track");
  if (track && !reduceMotion) {
    Array.prototype.slice.call(track.children).forEach(function (item) {
      var clone = item.cloneNode(true);
      // hidden from screen readers here, so the copy can keep its alt text;
      // blanking it made Bing report nine images without a description
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  }

  /* ----- pause/play for looping animations (WCAG 2.2.2) -----
     The button only exists on pages that have looping motion. The choice is
     remembered, so it also holds on the next visit. */
  var motion = document.getElementById("motionToggle");
  if (motion) {
    var root = document.documentElement;
    var setPaused = function (paused) {
      root.classList.toggle("motion-paused", paused);
      motion.setAttribute("aria-pressed", String(paused));
    };
    var saved = false;
    try { saved = window.localStorage.getItem("sharc-motion") === "paused"; } catch (e) { /* storage blocked */ }
    setPaused(saved);
    motion.addEventListener("click", function () {
      var paused = !root.classList.contains("motion-paused");
      setPaused(paused);
      try { window.localStorage.setItem("sharc-motion", paused ? "paused" : "playing"); } catch (e) { /* storage blocked */ }
    });
  }

  /* ----- footer year ----- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
