/* The 3D NAND gate in the hero: one real standard cell that comes apart as
   the page scrolls and turns when dragged. Plain WebGL, no libraries.

   The shapes are the layout of sg13g2_nand2_1 from the IHP Open PDK
   (Apache License 2.0), using the polygons and layer heights extracted by
   SkillSurf, "Standard Cells in 3D" (CC BY 4.0). Changes made here: one cell
   only, layers grouped into six levels, new colours. See THIRD_PARTY.md. */
(function () {
  "use strict";

  var root = document.getElementById("nand");
  if (!root) return;
  var view = root.querySelector(".nand__view");
  var canvas = root.querySelector("canvas");
  var hero = document.getElementById("top");
  var pin = hero.querySelector(".hero__pin");
  var hint = hero.querySelector(".hero__scroll");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----- the cell. x and y in nanometres, heights (z) in micrometres -----
     Metal 1 and contact heights are to scale; the silicon and gate layers
     are drawn thick enough to see. */
  function box(x0, y0, x1, y1) { return [x0, y0, x0, y1, x1, y1, x1, y0]; }
  var W = 1920, H = 3780;
  var PARTS = [
    { level: 0, z: [-0.4, 0], color: "#34435f", polys: [box(0, 0, W, H)] },
    // a hair bigger than the substrate, so the faces they share don't flicker
    { level: 1, z: [-0.25, 0.006], color: "#4b71b8", polys: [box(-6, 1750, W + 6, H + 6)] },
    { level: 2, z: [0, 0.05], color: "#4fb58a", polys: [box(300, 590, 1620, 1330), box(0, 3630, W, H)] },
    { level: 2, z: [0, 0.05], color: "#fea23a", polys: [box(0, 0, W, 150), box(300, 2060, 1620, 3180)] },
    { level: 3, z: [0.05, 0.25], color: "#a78bfa", polys: [
      [640, 410, 640, 1455, 330, 1455, 330, 1755, 640, 1755, 640, 3360, 770, 3360, 770, 410],
      [1150, 410, 1150, 3360, 1280, 3360, 1280, 1755, 1560, 1755, 1560, 1455, 1280, 1455, 1280, 410]] },
    { level: 4, z: [0.05, 1.04], color: "#b9c4d8", polys: [
      box(160, 0, 320, 80), box(640, 0, 800, 80), box(1120, 0, 1280, 80),
      box(1600, 0, 1760, 80), box(370, 670, 530, 830), box(1390, 670, 1550, 830),
      box(370, 1065, 530, 1225), box(1390, 1065, 1550, 1225), box(400, 1525, 560, 1685),
      box(1330, 1525, 1490, 1685), box(370, 2130, 530, 2290), box(880, 2130, 1040, 2290),
      box(1390, 2130, 1550, 2290), box(370, 2540, 530, 2700), box(880, 2540, 1040, 2700),
      box(1390, 2540, 1550, 2700), box(370, 2950, 530, 3110), box(880, 2950, 1040, 3110),
      box(1390, 2950, 1550, 3110), box(160, 3700, 320, 3780), box(640, 3700, 800, 3780),
      box(1120, 3700, 1280, 3780), box(1600, 3700, 1760, 3780)] },
    { level: 5, z: [1.04, 1.46], color: "#6cccd8", polys: [
      [0, 0, 0, 220, 320, 220, 320, 1275, 580, 1275, 580, 220, 1920, 220, 1920, 0],
      box(330, 1470, 620, 1900),
      box(1270, 1470, 1600, 1900),
      [1340, 620, 1340, 1060, 830, 1060, 830, 3160, 1090, 3160, 1090, 1245, 1600, 1245, 1600, 620],
      [320, 2080, 320, 3560, 0, 3560, 0, 3780, 1920, 3780, 1920, 3560, 1600, 3560, 1600, 2080,
        1340, 2080, 1340, 3560, 580, 3560, 580, 2080]] }
  ];
  var LEVEL_Z = [[-0.4, 0], [-0.25, 0], [0, 0.05], [0.05, 0.25], [0.05, 1.04], [1.04, 1.46]];
  var GAP = 0.5;                                   // extra height per level, fully open
  var RADIUS = Math.sqrt(W * W + H * H) / 2000;    // the cell's corners turn inside this circle
  var PERSPECTIVE = 0.05;

  var tags = [].slice.call(root.querySelectorAll(".nand__tag"));
  var pins = [].slice.call(root.querySelectorAll(".nand__pin"));

  /* ----- polygons to triangles and outlines ----- */

  // Every shape has only horizontal and vertical edges, so slicing it at each
  // corner's y gives plain rectangles.
  function rects(p) {
    var ys = [], out = [], i, k;
    for (i = 1; i < p.length; i += 2) if (ys.indexOf(p[i]) < 0) ys.push(p[i]);
    ys.sort(function (a, b) { return a - b; });
    for (k = 0; k + 1 < ys.length; k++) {
      var mid = (ys[k] + ys[k + 1]) / 2, xs = [];
      for (i = 0; i < p.length; i += 2) {
        var j = (i + 2) % p.length;
        if ((p[i + 1] > mid) !== (p[j + 1] > mid)) xs.push(p[i]);
      }
      xs.sort(function (a, b) { return a - b; });
      for (i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], ys[k], xs[i + 1], ys[k + 1]]);
    }
    return out;
  }

  function X(x) { return (x - W / 2) / 1000; }
  function Y(y) { return (y - H / 2) / 1000; }

  function meshOf(part) {
    var tri = [], line = [], z0 = part.z[0], z1 = part.z[1];
    function quad(a, b, c, d, n) {
      [a, b, c, a, c, d].forEach(function (v) { tri.push(v[0], v[1], v[2], n[0], n[1], n[2]); });
    }
    function seg(a, b) { line.push(a[0], a[1], a[2], 0, 0, 1, b[0], b[1], b[2], 0, 0, 1); }
    part.polys.forEach(function (p) {
      rects(p).forEach(function (r) {
        var x0 = X(r[0]), y0 = Y(r[1]), x1 = X(r[2]), y1 = Y(r[3]);
        [[z1, 1], [z0, -1]].forEach(function (f) {
          quad([x0, y0, f[0]], [x1, y0, f[0]], [x1, y1, f[0]], [x0, y1, f[0]], [0, 0, f[1]]);
        });
      });
      // corners run clockwise, so the outside is to the left of each edge
      for (var i = 0; i < p.length; i += 2) {
        var j = (i + 2) % p.length;
        var ax = X(p[i]), ay = Y(p[i + 1]), bx = X(p[j]), by = Y(p[j + 1]);
        var len = Math.abs(bx - ax) + Math.abs(by - ay);
        quad([ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1], [(ay - by) / len, (bx - ax) / len, 0]);
        seg([ax, ay, z1], [bx, by, z1]);
        seg([ax, ay, z0], [bx, by, z0]);
        seg([ax, ay, z0], [ax, ay, z1]);
      }
    });
    return { tri: new Float32Array(tri), line: new Float32Array(line) };
  }

  /* ----- WebGL ----- */
  var VERT =
    "attribute vec3 p; attribute vec3 n;" +
    "uniform vec4 turn; uniform vec4 fit; uniform float lift; uniform float bias;" +
    "varying float shade;" +
    "vec3 spin(vec3 v) {" +
    "  vec2 q = vec2(turn.x * v.x - turn.y * v.y, turn.y * v.x + turn.x * v.y);" +
    "  return vec3(q.x, v.z * turn.z + q.y * turn.w, q.y * turn.z - v.z * turn.w); }" +
    "void main() {" +
    "  vec3 v = spin(vec3(p.xy, p.z + lift));" +
    "  float w = 1.0 + " + PERSPECTIVE.toFixed(3) + " * v.z;" +
    "  gl_Position = vec4(v.xy * fit.xy + fit.zw * w, v.z / 6.0 + " + (6 * PERSPECTIVE).toFixed(3) + " - bias * w, w);" +
    "  shade = 0.42 + 0.66 * max(dot(spin(n), normalize(vec3(-0.45, 0.8, -0.55))), 0.0); }";
  var FRAG =
    "precision mediump float; uniform vec4 color; varying float shade;" +
    "void main() { gl_FragColor = vec4(color.rgb * mix(shade, 1.0, step(color.a, 0.99)), 1.0) * color.a; }";

  var gl, at, meshes;
  function setup() {
    gl = canvas.getContext("webgl", { antialias: true, alpha: true });
    if (!gl) return false;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
      var sh = gl.createShader(s[0]);
      gl.shaderSource(sh, s[1]);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    at = { p: gl.getAttribLocation(prog, "p"), n: gl.getAttribLocation(prog, "n") };
    ["turn", "fit", "lift", "bias", "color"].forEach(function (u) { at[u] = gl.getUniformLocation(prog, u); });
    gl.enableVertexAttribArray(at.p);
    gl.enableVertexAttribArray(at.n);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    function buffer(data) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return { b: b, count: data.length / 6 };
    }
    meshes = PARTS.map(function (part) {
      var m = meshOf(part);
      var c = [1, 3, 5].map(function (i) { return parseInt(part.color.substr(i, 2), 16) / 255; });
      return { level: part.level, color: c, tri: buffer(m.tri), line: buffer(m.line) };
    });
    return true;
  }

  /* ----- drawing: only when something changes, so it costs nothing at rest ----- */
  var state = { open: reduceMotion ? 0.8 : 0, yaw: 0, tilt: 0 };
  var size = { w: 0, h: 0 };

  function draw() {
    if (!size.w || gl.isContextLost()) return;
    var open = state.open;
    var yaw = -0.8 + 0.35 * open + state.yaw;
    var tilt = 0.6 - 0.12 * open + state.tilt;
    var cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    var mid = (1.06 + 5 * GAP * open) / 2;         // turn about the middle of the stack
    function lift(level) { return level * GAP * open - mid; }
    // same sums as the vertex shader, for fitting and for placing the labels
    function project(x, y, z) {
      var q = sy * x + cy * y, w = 1 + PERSPECTIVE * (q * ct - z * st);
      return [(cy * x - sy * y) / w, (z * ct + q * st) / w];
    }

    // Fit the circle the cell turns in, not the cell, so dragging it round
    // doesn't make it grow and shrink.
    var lo = [1e9, 1e9], hi = [-1e9, -1e9];
    LEVEL_Z.forEach(function (z, level) {
      for (var a = 0; a < 24; a++) {
        var x = RADIUS * Math.cos(a * Math.PI / 12), y = RADIUS * Math.sin(a * Math.PI / 12);
        z.forEach(function (h) {
          var s = project(x, y, h + lift(level));
          for (var k = 0; k < 2; k++) { lo[k] = Math.min(lo[k], s[k]); hi[k] = Math.max(hi[k], s[k]); }
        });
      }
    });
    var gutter = Math.min(124, size.w * 0.29);     // room for the layer names
    var scale = Math.min((size.w - gutter) / (hi[0] - lo[0]), (size.h - 12) / (hi[1] - lo[1]));
    var ox = (size.w - gutter) / 2 - scale * (lo[0] + hi[0]) / 2;
    var oy = size.h / 2 + scale * (lo[1] + hi[1]) / 2;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(at.turn, cy, sy, ct, st);
    gl.uniform4f(at.fit, 2 * scale / size.w, 2 * scale / size.h, 2 * ox / size.w - 1, 1 - 2 * oy / size.h);
    function pass(buf, mode) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.b);
      gl.vertexAttribPointer(at.p, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(at.n, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(mode, 0, buf.count);
    }
    meshes.forEach(function (m) {
      gl.uniform1f(at.lift, lift(m.level));
      gl.uniform1f(at.bias, 0);
      gl.uniform4f(at.color, m.color[0], m.color[1], m.color[2], 1);
      pass(m.tri, gl.TRIANGLES);
    });
    meshes.forEach(function (m) {                  // thin light outlines
      gl.uniform1f(at.lift, lift(m.level));
      gl.uniform1f(at.bias, 0.002);
      gl.uniform4f(at.color, 0.5 + m.color[0] / 2, 0.5 + m.color[1] / 2, 0.5 + m.color[2] / 2, 0.45);
      pass(m.line, gl.LINES);
    });

    function place(el, x, y) { el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; }
    // names line up just right of the cell's rightmost corner
    var right = -1e9;
    LEVEL_Z.forEach(function (z, level) {
      [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) {
        right = Math.max(right, project(a * W / 2000, b * H / 2000, z[1] + lift(level))[0]);
      }); });
    });
    var edge = ox + scale * right + 18;
    tags.forEach(function (el, level) {
      var z = LEVEL_Z[level];
      place(el, edge, oy - scale * project(0, 0, (z[0] + z[1]) / 2 + lift(level))[1]);
    });
    pins.forEach(function (el) {
      var s = project(X(+el.dataset.x), Y(+el.dataset.y), 1.46 + lift(5));
      place(el, ox + scale * s[0], oy - scale * s[1]);
    });
    root.classList.toggle("is-open", open > 0.45);
  }

  function resize() {
    size.w = view.clientWidth;
    size.h = view.clientHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    draw();
  }

  // without WebGL the still picture in the HTML simply stays
  if (!setup()) return;
  root.classList.add("is-live");
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
  canvas.addEventListener("webglcontextrestored", function () { if (setup()) draw(); });

  /* ----- scroll takes it apart ----- */
  function onScroll() {
    // The hero is pinned (position: sticky) for a scroll runway whose length
    // is set in CSS (.hero::after). Finish at 75% of it, so the open stack is
    // held on screen for a beat before the page moves on.
    var runway = hero.offsetHeight - pin.offsetHeight, p;
    if (runway > 120) {
      p = window.scrollY / (runway * 0.75);
    } else {
      // Phones and tablets: the gate sits under the text and nothing is
      // pinned, so it opens as it rises to the middle of the screen.
      var box = view.getBoundingClientRect(), vh = window.innerHeight;
      var middle = box.top + box.height / 2;
      p = (Math.min(vh * 0.85, middle + window.scrollY) - middle) / (vh * 0.35);
    }
    p = Math.min(Math.max(p, 0), 1);
    var open = 1 - Math.pow(1 - p, 2);
    hint.style.opacity = String(1 - Math.min(p * 3, 1));
    if (open === state.open) return;
    state.open = open;
    draw();
  }
  if (!reduceMotion) {
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ----- drag, or the left and right arrow keys, turn it ----- */
  var last = null;
  canvas.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    last = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!last) return;
    state.yaw += (e.clientX - last[0]) * 0.01;
    // on touch, up and down belongs to the page (see touch-action in the CSS)
    if (e.pointerType !== "touch") {
      state.tilt = Math.min(Math.max(state.tilt + (e.clientY - last[1]) * 0.006, -0.4), 0.9);
    }
    last = [e.clientX, e.clientY];
    draw();
  });
  ["pointerup", "pointercancel"].forEach(function (ev) {
    canvas.addEventListener(ev, function () { last = null; });
  });
  canvas.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    state.yaw += e.key === "ArrowLeft" ? -0.15 : 0.15;
    draw();
  });

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(view);
  else window.addEventListener("resize", resize);
  resize();
})();
