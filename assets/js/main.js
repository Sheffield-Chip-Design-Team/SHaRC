/* SHaRC site interactions: nav state, reveal-on-scroll, counters.
   The 3D model in the hero has its own file, circuit3d.js. */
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

  // the phone menu; "menu-open" dims the page behind it and stops it scrolling
  function setMenu(open) {
    links.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.addEventListener("click", function () { setMenu(!links.classList.contains("is-open")); });
  links.addEventListener("click", function (e) {
    if (e.target.tagName === "A") setMenu(false);
  });
  // a tap on the dimmed page lands on the nav itself
  nav.addEventListener("click", function (e) {
    if (e.target === nav) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && links.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });
  // tabbing on past the last item closes it too, so focus is never behind it
  nav.addEventListener("focusout", function (e) {
    if (e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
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
  // the real numbers are in the HTML; start from 0 only when they will count up
  if ("IntersectionObserver" in window && !reduceMotion) {
    counters.forEach(function (el) { el.textContent = "0"; });
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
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
