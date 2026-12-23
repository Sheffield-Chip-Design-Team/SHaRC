/* The 3D model in the hero. It starts as one real NAND gate, comes apart
   into its layers as the page scrolls, then closes up while five more cells
   arrive and are wired into a small complete circuit: a ring oscillator.
   Drag to turn it. Plain WebGL, no libraries.

   Cells: the layouts of four standard cells from the IHP Open PDK (Apache
   License 2.0), using the polygons and layer heights extracted by SkillSurf,
   "Standard Cells in 3D" (CC BY 4.0).
   Wiring (via 1, metal 2, via 2, metal 3): drawn by hand for this page. It
   follows the PDK's wire widths, spacing, directions and heights, but it did
   not come from a place-and-route tool and has not been rule-checked.
   See THIRD_PARTY.md. */
(function () {
  "use strict";

  var root = document.getElementById("circuit");
  if (!root) return;
  var view = root.querySelector(".circuit__view");
  var canvas = root.querySelector("canvas");
  var hero = document.getElementById("top");
  var pin = hero.querySelector(".hero__pin");
  var hint = hero.querySelector(".hero__scroll");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----- the data. x and y in nanometres, heights (z) in micrometres -----
     CELLS: each cell's shapes by layer; contacts are boxes (x0, y0, x1, y1).
     PLACE: where each cell sits (name, x, y, orientation). The first one is
            the NAND gate the page opens on. Row two is upside down ("S" is
            rotated half a turn, "FS" is flipped top to bottom), so the two
            rows share the VDD rail between them, as on a real chip.
     WIRES: one list of boxes per net, in signal order. The first number is
            the layer: 0 via 1, 1 metal 2, 2 via 2, 3 metal 3. */
  var H = 3780;   // the height of a row
  var CELLS = {
    nand2: {  // sg13g2_nand2_1
      w: 1920,
      ndiff: [
        [300, 590, 300, 1330, 1620, 1330, 1620, 590], [0, 3630, 0, 3780, 1920, 3780, 1920, 3630]],
      pdiff: [
        [0, 0, 0, 150, 1920, 150, 1920, 0], [300, 2060, 300, 3180, 1620, 3180, 1620, 2060]],
      poly: [
        [640, 410, 640, 1455, 330, 1455, 330, 1755, 640, 1755, 640, 3360, 770, 3360, 770, 410],
        [1150, 410, 1150, 3360, 1280, 3360, 1280, 1755, 1560, 1755, 1560, 1455, 1280, 1455, 1280, 410]],
      m1: [
        [0, 0, 0, 220, 320, 220, 320, 1275, 580, 1275, 580, 220, 1920, 220, 1920, 0],
        [330, 1470, 330, 1900, 620, 1900, 620, 1470], [1270, 1470, 1270, 1900, 1600, 1900, 1600, 1470],
        [1340, 620, 1340, 1060, 830, 1060, 830, 3160, 1090, 3160, 1090, 1245, 1600, 1245, 1600, 620],
        [320, 2080, 320, 3560, 0, 3560, 0, 3780, 1920, 3780, 1920, 3560, 1600, 3560, 1600, 2080, 1340, 2080, 1340, 3560, 580, 3560, 580, 2080]],
      cont: [
        [160, 0, 320, 80], [640, 0, 800, 80], [1120, 0, 1280, 80], [1600, 0, 1760, 80], [370, 670, 530, 830],
        [1390, 670, 1550, 830], [370, 1065, 530, 1225], [1390, 1065, 1550, 1225], [400, 1525, 560, 1685],
        [1330, 1525, 1490, 1685], [370, 2130, 530, 2290], [880, 2130, 1040, 2290], [1390, 2130, 1550, 2290],
        [370, 2540, 530, 2700], [880, 2540, 1040, 2700], [1390, 2540, 1550, 2700], [370, 2950, 530, 3110],
        [880, 2950, 1040, 3110], [1390, 2950, 1550, 3110], [160, 3700, 320, 3780], [640, 3700, 800, 3780],
        [1120, 3700, 1280, 3780], [1600, 3700, 1760, 3780]]
    },
    inv: {  // sg13g2_inv_1
      w: 1440,
      ndiff: [
        [310, 590, 310, 1330, 1120, 1330, 1120, 590], [0, 3630, 0, 3780, 1440, 3780, 1440, 3630]],
      pdiff: [
        [0, 0, 0, 150, 1440, 150, 1440, 0], [310, 2075, 310, 3195, 1120, 3195, 1120, 2075]],
      poly: [
        [650, 410, 650, 1520, 310, 1520, 310, 1850, 650, 1850, 650, 3375, 780, 3375, 780, 410]],
      m1: [
        [0, 0, 0, 220, 330, 220, 330, 1210, 590, 1210, 590, 220, 1440, 220, 1440, 0],
        [310, 1520, 310, 1850, 625, 1850, 625, 1520], [855, 610, 855, 3175, 1085, 3175, 1085, 610],
        [330, 2235, 330, 3560, 0, 3560, 0, 3780, 1440, 3780, 1440, 3560, 590, 3560, 590, 2235]],
      cont: [
        [160, 0, 320, 80], [640, 0, 800, 80], [1120, 0, 1280, 80], [380, 660, 540, 820],
        [890, 660, 1050, 820], [380, 1000, 540, 1160], [890, 1000, 1050, 1160], [395, 1605, 555, 1765],
        [380, 2285, 540, 2445], [890, 2285, 1050, 2445], [380, 2625, 540, 2785], [890, 2625, 1050, 2785],
        [380, 2965, 540, 3125], [890, 2965, 1050, 3125], [160, 3700, 320, 3780], [640, 3700, 800, 3780],
        [1120, 3700, 1280, 3780]]
    },
    buf: {  // sg13g2_buf_4
      w: 3840,
      ndiff: [
        [215, 590, 215, 1330, 3575, 1330, 3575, 590], [0, 3630, 0, 3780, 3840, 3780, 3840, 3630]],
      pdiff: [
        [0, 0, 0, 150, 3840, 150, 3840, 0],
        [215, 2060, 215, 3180, 2525, 3180, 2525, 2900, 3575, 2900, 3575, 2060]],
      poly: [
        [3105, 410, 3105, 1570, 2820, 1570, 2820, 1750, 2595, 1750, 2595, 3080, 2725, 3080, 2725, 1900, 3105, 1900, 3105, 3080, 3235, 3080, 3235, 410],
        [555, 410, 555, 3360, 685, 3360, 685, 1670, 1065, 1670, 1065, 3360, 1195, 3360, 1195, 1670, 1575, 1670, 1575, 3360, 1705, 3360, 1705, 1820, 2085, 1820, 2085, 3360, 2215, 3360, 2215, 1820, 2300, 1820, 2300, 1520, 2215, 1520, 2215, 410, 2085, 410, 2085, 1520, 1705, 1520, 1705, 410, 1575, 410, 1575, 1520, 1195, 1520, 1195, 410, 1065, 410, 1065, 1520, 685, 1520, 685, 410]],
      m1: [
        [0, 0, 0, 220, 235, 220, 235, 1210, 495, 1210, 495, 220, 1255, 220, 1255, 870, 1515, 870, 1515, 220, 2545, 220, 2545, 610, 2375, 610, 2375, 870, 2975, 870, 2975, 610, 2805, 610, 2805, 220, 3840, 220, 3840, 0],
        [2700, 1475, 2700, 1885, 3150, 1885, 3150, 1475],
        [3245, 640, 3245, 1050, 2265, 1050, 2265, 1540, 1680, 1540, 1680, 1800, 2430, 1800, 2430, 1210, 3400, 1210, 3400, 2150, 2785, 2150, 2785, 2770, 3045, 2770, 3045, 2420, 3590, 2420, 3590, 640],
        [745, 605, 745, 1525, 320, 1525, 320, 1840, 745, 1840, 745, 3130, 1005, 3130, 1005, 2165, 1765, 2165, 1765, 3130, 2025, 3130, 2025, 1995, 1005, 1995, 1005, 1225, 2025, 1225, 2025, 645, 1765, 645, 1765, 1065, 1005, 1065, 1005, 605],
        [2275, 2080, 2275, 3560, 1515, 3560, 1515, 2490, 1255, 2490, 1255, 3560, 495, 3560, 495, 2115, 235, 2115, 235, 3560, 0, 3560, 0, 3780, 3840, 3780, 3840, 3560, 3555, 3560, 3555, 2640, 3295, 2640, 3295, 3560, 2535, 3560, 2535, 2080]],
      cont: [
        [160, 0, 320, 80], [640, 0, 800, 80], [1120, 0, 1280, 80], [1600, 0, 1760, 80], [2080, 0, 2240, 80],
        [2560, 0, 2720, 80], [3040, 0, 3200, 80], [3520, 0, 3680, 80], [285, 660, 445, 820],
        [795, 660, 955, 820], [1305, 660, 1465, 820], [1815, 660, 1975, 820], [2425, 660, 2585, 820],
        [2765, 660, 2925, 820], [3345, 660, 3505, 820], [285, 1000, 445, 1160], [795, 1000, 955, 1160],
        [1815, 1000, 1975, 1160], [3345, 1000, 3505, 1160], [1730, 1590, 1890, 1750],
        [2070, 1590, 2230, 1750], [2905, 1655, 3065, 1815], [285, 2130, 445, 2290], [795, 2130, 955, 2290],
        [1815, 2130, 1975, 2290], [2325, 2130, 2485, 2290], [2835, 2200, 2995, 2360], [285, 2540, 445, 2700],
        [795, 2540, 955, 2700], [1305, 2540, 1465, 2700], [1815, 2540, 1975, 2700], [2325, 2540, 2485, 2700],
        [2835, 2540, 2995, 2700], [3345, 2670, 3505, 2830], [285, 2950, 445, 3110], [795, 2950, 955, 3110],
        [1305, 2950, 1465, 3110], [1815, 2950, 1975, 3110], [160, 3700, 320, 3780], [640, 3700, 800, 3780],
        [1120, 3700, 1280, 3780], [1600, 3700, 1760, 3780], [2080, 3700, 2240, 3780],
        [2560, 3700, 2720, 3780], [3040, 3700, 3200, 3780], [3520, 3700, 3680, 3780]]
    },
    decap: {  // sg13g2_decap_4
      w: 1920,
      ndiff: [
        [120, 645, 120, 1065, 1800, 1065, 1800, 645], [0, 3630, 0, 3780, 1920, 3780, 1920, 3630]],
      pdiff: [
        [0, 0, 0, 150, 1920, 150, 1920, 0], [120, 2180, 120, 3180, 1800, 3180, 1800, 2180]],
      poly: [
        [460, 465, 460, 1245, 1065, 1245, 1065, 1800, 1460, 1800, 1460, 465],
        [460, 1475, 460, 3360, 1460, 3360, 1460, 2000, 855, 2000, 855, 1475]],
      m1: [
        [0, 0, 0, 220, 130, 220, 130, 935, 530, 935, 530, 1805, 855, 1805, 855, 220, 1510, 220, 1510, 935, 1790, 935, 1790, 220, 1920, 220, 1920, 0],
        [1065, 1470, 1065, 3560, 400, 3560, 400, 2220, 130, 2220, 130, 3560, 0, 3560, 0, 3780, 1920, 3780, 1920, 3560, 1790, 3560, 1790, 2220, 1405, 2220, 1405, 1470]],
      cont: [
        [160, 0, 320, 80], [640, 0, 800, 80], [1120, 0, 1280, 80], [1600, 0, 1760, 80], [190, 720, 350, 880],
        [1570, 720, 1730, 880], [1150, 1555, 1310, 1715], [610, 1560, 770, 1720], [190, 2270, 350, 2430],
        [1570, 2270, 1730, 2430], [190, 2610, 350, 2770], [1570, 2610, 1730, 2770], [190, 2950, 350, 3110],
        [1570, 2950, 1730, 3110], [160, 3700, 320, 3780], [640, 3700, 800, 3780], [1120, 3700, 1280, 3780],
        [1600, 3700, 1760, 3780]]
    }
  };
  var PLACE = [
    ["nand2", 0, 0, "N"], ["inv", 1920, 0, "N"], ["inv", 3360, 0, "N"], ["decap", 4800, 0, "N"],
    ["inv", 5280, 3780, "S"], ["inv", 3840, 3780, "S"], ["buf", 0, 3780, "FS"]];
  var WIRES = [
    [  // en
      [0, 380, 1590, 570, 1780], [1, 325, 1535, 625, 1835], [2, 380, 1590, 570, 1780],
      [3, -600, 1585, 625, 1785]],
    [  // n1
      [0, 865, 2425, 1055, 2615], [1, 810, 2370, 1110, 2670], [2, 865, 2425, 1055, 2615],
      [3, 810, 2420, 2537, 2620], [2, 2292, 2425, 2482, 2615], [1, 2237, 2370, 2537, 2670],
      [1, 2287, 1535, 2487, 2670], [0, 2292, 1590, 2482, 1780], [1, 2237, 1535, 2537, 1835]],
    [  // n2
      [0, 2795, 1165, 2985, 1355], [1, 2740, 1110, 3040, 1410], [2, 2795, 1165, 2985, 1355],
      [3, 2740, 1160, 3977, 1360], [2, 3732, 1165, 3922, 1355], [1, 3727, 1110, 3927, 1835],
      [0, 3732, 1590, 3922, 1780], [1, 3677, 1535, 3977, 1835]],
    [  // n3
      [0, 4235, 2845, 4425, 3035], [1, 4180, 2790, 4480, 3090], [2, 4235, 2845, 4425, 3035],
      [3, 4180, 2840, 6402, 3040], [2, 6157, 2845, 6347, 3035], [1, 6152, 2790, 6352, 6025],
      [0, 6157, 5780, 6347, 5970], [1, 6102, 5725, 6402, 6025]],
    [  // n4
      [0, 5655, 6505, 5845, 6695], [1, 5600, 6450, 5900, 6750], [2, 5655, 6505, 5845, 6695],
      [3, 4662, 6500, 5900, 6700], [2, 4717, 6505, 4907, 6695], [1, 4712, 5725, 4912, 6750],
      [0, 4717, 5780, 4907, 5970], [1, 4662, 5725, 4962, 6025]],
    [  // n5
      [0, 4215, 4705, 4405, 4895], [1, 4160, 4650, 4460, 4950], [2, 4215, 4705, 4405, 4895],
      [3, 1350, 4700, 4460, 4900], [2, 1405, 4705, 1595, 4895], [1, 1400, 1535, 1600, 4950],
      [0, 1405, 1590, 1595, 1780], [1, 1350, 1535, 1650, 1835], [2, 2830, 4705, 3020, 4895],
      [1, 2825, 4650, 3025, 6030], [0, 2830, 5785, 3020, 5975], [1, 2775, 5730, 3075, 6030]],
    [  // out
      [0, 780, 6505, 970, 6695], [1, 725, 6450, 1025, 6750], [2, 780, 6505, 970, 6695],
      [3, -600, 6500, 1025, 6700]]
  ];
  // Metal and contact heights are to scale (IHP stack-up); the silicon and
  // gate layers are drawn thick enough to see.
  var LAYERS = [
    { id: "sub", level: 0, z: [-0.4, 0], color: "#34435f" },
    // a hair bigger than the substrate, so the faces they share don't flicker
    { id: "nwell", level: 1, z: [-0.25, 0.006], color: "#4b71b8" },
    { id: "ndiff", level: 2, z: [0, 0.05], color: "#4fb58a" },
    { id: "pdiff", level: 2, z: [0, 0.05], color: "#fea23a" },
    { id: "poly", level: 3, z: [0.05, 0.25], color: "#a78bfa" },
    { id: "cont", level: 4, z: [0.05, 1.04], color: "#b9c4d8" },
    { id: "m1", level: 5, z: [1.04, 1.46], color: "#6cccd8" }
  ];
  var WIRE_LAYERS = [
    { z: [1.46, 2.0], color: "#e3e9f4" },
    { z: [2.0, 2.49], color: "#fea23a" },
    { z: [2.49, 3.03], color: "#e3e9f4" },
    { z: [3.03, 3.52], color: "#ff7d9c" }
  ];
  var LEVEL_Z = [[-0.4, 0], [-0.25, 0], [0, 0.05], [0.05, 0.25], [0.05, 1.04], [1.04, 1.46]];
  var GAP = 0.5;                // extra height per level when the gate is fully open
  var PERSPECTIVE = 0.05;
  // what the camera frames: the gate alone, then the whole circuit
  var GATE = { x: 0.96, y: 1.89, r: 2.12 };
  var CHIP = { x: 3.135, y: 3.78, r: 5.25, zs: [-0.4, 3.52], mid: 1.56 };

  var tags = [].slice.call(root.querySelectorAll(".circuit__tag"));
  var marks = [].slice.call(root.querySelectorAll("[data-x]"));

  /* ----- polygons to triangles and outlines ----- */
  function box(x0, y0, x1, y1) { return [x0, y0, x0, y1, x1, y1, x1, y0]; }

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

  // a cell's shape, moved to where the cell sits
  function placed(p, at) {
    var w = CELLS[at[0]].w, out = [];
    for (var i = 0; i < p.length; i += 2) {
      out.push((at[3] === "S" ? w - p[i] : p[i]) + at[1], (at[3] === "N" ? p[i + 1] : H - p[i + 1]) + at[2]);
    }
    return out;
  }

  // Add one shape, z[0] to z[1] high, to a mesh. Each corner carries a
  // position, a facing direction and a colour: nine numbers.
  function solid(mesh, p, z, color) {
    var rgb = [1, 3, 5].map(function (i) { return parseInt(color.substr(i, 2), 16) / 255; });
    var z0 = z[0], z1 = z[1], i, turn = 0;
    function quad(a, b, c, d, n) {
      [a, b, c, a, c, d].forEach(function (v) { mesh.tri.push(v[0], v[1], v[2], n[0], n[1], n[2], rgb[0], rgb[1], rgb[2]); });
    }
    function seg(a, b) {
      mesh.line.push(a[0], a[1], a[2], 0, 0, 1, rgb[0], rgb[1], rgb[2], b[0], b[1], b[2], 0, 0, 1, rgb[0], rgb[1], rgb[2]);
    }
    rects(p).forEach(function (r) {
      var x0 = r[0] / 1000, y0 = r[1] / 1000, x1 = r[2] / 1000, y1 = r[3] / 1000;
      [[z1, 1], [z0, -1]].forEach(function (f) {
        quad([x0, y0, f[0]], [x1, y0, f[0]], [x1, y1, f[0]], [x0, y1, f[0]], [0, 0, f[1]]);
      });
    });
    // walk the corners clockwise, so the outside is to the left of each edge;
    // a flipped cell's corners come the other way round
    for (i = 0; i < p.length; i += 2) turn += p[i] * p[(i + 3) % p.length] - p[(i + 2) % p.length] * p[i + 1];
    if (turn > 0) {
      var back = [];
      for (i = p.length - 2; i >= 0; i -= 2) back.push(p[i], p[i + 1]);
      p = back;
    }
    for (i = 0; i < p.length; i += 2) {
      var j = (i + 2) % p.length;
      var ax = p[i] / 1000, ay = p[i + 1] / 1000, bx = p[j] / 1000, by = p[j + 1] / 1000;
      var len = Math.abs(bx - ax) + Math.abs(by - ay);
      quad([ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1], [(ay - by) / len, (bx - ax) / len, 0]);
      seg([ax, ay, z1], [bx, by, z1]);
      seg([ax, ay, z0], [bx, by, z0]);
      seg([ax, ay, z0], [ax, ay, z1]);
    }
  }

  // The pieces that move on their own: the gate's six levels, then each
  // other cell, then each wire.
  var pieces = [];
  function piece(kind, n) {
    var m = { kind: kind, n: n, tri: [], line: [] };
    pieces.push(m);
    return m;
  }
  PLACE.forEach(function (at, i) {
    var cell = CELLS[at[0]];
    var levels = i ? null : [0, 1, 2, 3, 4, 5].map(function (n) { return piece("gate", n); });
    var whole = i ? piece("cell", i - 1) : null;
    LAYERS.forEach(function (L) {
      var shapes = L.id === "sub" ? [box(0, 0, cell.w, H)]
        : L.id === "nwell" ? [box(-6, 1750, cell.w + 6, H + 6)]
        : L.id === "cont" ? cell.cont.map(function (b) { return box(b[0], b[1], b[2], b[3]); })
        : cell[L.id];
      shapes.forEach(function (p) { solid(whole || levels[L.level], placed(p, at), L.z, L.color); });
    });
  });
  WIRES.forEach(function (net, k) {
    var m = piece("wire", k);
    net.forEach(function (b) { solid(m, box(b[1], b[2], b[3], b[4]), WIRE_LAYERS[b[0]].z, WIRE_LAYERS[b[0]].color); });
  });
  pieces.forEach(function (m) { m.tri = new Float32Array(m.tri); m.line = new Float32Array(m.line); });

  /* ----- WebGL ----- */
  var VERT =
    "attribute vec3 p; attribute vec3 n; attribute vec3 c;" +
    "uniform vec4 turn; uniform vec4 fit; uniform vec3 origin; uniform float lift; uniform float bias;" +
    "varying float shade; varying vec3 col;" +
    "vec3 spin(vec3 v) {" +
    "  vec2 q = vec2(turn.x * v.x - turn.y * v.y, turn.y * v.x + turn.x * v.y);" +
    "  return vec3(q.x, v.z * turn.z + q.y * turn.w, q.y * turn.z - v.z * turn.w); }" +
    "void main() {" +
    "  vec3 v = spin(vec3(p.xy - origin.xy, p.z + lift - origin.z));" +
    "  float w = 1.0 + " + PERSPECTIVE.toFixed(3) + " * v.z;" +
    "  gl_Position = vec4(v.xy * fit.xy + fit.zw * w, v.z / 10.0 - bias * w, w);" +
    "  shade = 0.42 + 0.66 * max(dot(spin(n), normalize(vec3(-0.45, 0.8, -0.55))), 0.0);" +
    "  col = c; }";
  // outline = 1 draws the thin light edges, 0 the lit faces
  var FRAG =
    "precision mediump float; uniform float alpha; uniform float outline;" +
    "varying float shade; varying vec3 col;" +
    "void main() { gl_FragColor = vec4(mix(col * shade, 0.5 + 0.5 * col, outline), 1.0) * alpha * mix(1.0, 0.45, outline); }";

  var gl, at;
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
    at = {};
    ["p", "n", "c"].forEach(function (a) {
      at[a] = gl.getAttribLocation(prog, a);
      gl.enableVertexAttribArray(at[a]);
    });
    ["turn", "fit", "origin", "lift", "bias", "alpha", "outline"].forEach(function (u) {
      at[u] = gl.getUniformLocation(prog, u);
    });
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    function buffer(data) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return { b: b, count: data.length / 9 };
    }
    pieces.forEach(function (m) { m.faces = buffer(m.tri); m.edges = buffer(m.line); });
    return true;
  }

  /* ----- drawing: only when something changes, so it costs nothing at rest ----- */
  // p is how far through the story the scroll is, 0 to 1
  var state = { p: reduceMotion ? 1 : 0, yaw: 0, tilt: 0 };
  var size = { w: 0, h: 0 };

  function ease(from, to, x) {
    var u = Math.min(Math.max((x - from) / (to - from), 0), 1);
    return u * u * (3 - 2 * u);
  }
  function mix(a, b, t) { return a + (b - a) * t; }

  function draw() {
    if (!size.w || gl.isContextLost()) return;
    var p = state.p;
    var open = ease(0, 0.28, p) * (1 - ease(0.4, 0.55, p));   // the gate's layers apart, then back
    var wide = ease(0.45, 0.82, p);                           // the camera pulls back
    var yaw = -0.8 + 0.35 * open + 0.2 * wide + state.yaw;
    var tilt = Math.min(Math.max(0.6 - 0.12 * open + 0.2 * wide + state.tilt, 0.12), 1.45);
    var cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    // same sums as the vertex shader, for fitting and for placing the labels
    function project(x, y, z) {
      var q = sy * x + cy * y, w = 1 + PERSPECTIVE * (q * ct - z * st);
      return [(cy * x - sy * y) / w, (z * ct + q * st) / w];
    }
    // Fit the circle the model turns in, not the model, so dragging it round
    // doesn't make it grow and shrink.
    function frame(radius, heights, gutter) {
      var lo = [1e9, 1e9], hi = [-1e9, -1e9];
      for (var a = 0; a < 24; a++) {
        var x = radius * Math.cos(a * Math.PI / 12), y = radius * Math.sin(a * Math.PI / 12);
        heights.forEach(function (z) {
          var s = project(x, y, z);
          for (var k = 0; k < 2; k++) { lo[k] = Math.min(lo[k], s[k]); hi[k] = Math.max(hi[k], s[k]); }
        });
      }
      var scale = Math.min((size.w - gutter) / (hi[0] - lo[0]), (size.h - 12) / (hi[1] - lo[1]));
      return { scale: scale, x: (size.w - gutter) / 2 - scale * (lo[0] + hi[0]) / 2, y: size.h / 2 + scale * (lo[1] + hi[1]) / 2 };
    }

    var gateMid = (1.06 + 5 * GAP * open) / 2;    // turn about the middle of the stack
    var gateHeights = [];
    LEVEL_Z.forEach(function (z, level) {
      gateHeights.push(z[0] + level * GAP * open - gateMid, z[1] + level * GAP * open - gateMid);
    });
    var near = frame(GATE.r, gateHeights, Math.min(124, size.w * 0.29));   // leaves room for the layer names
    var far = frame(CHIP.r, [CHIP.zs[0] - CHIP.mid, CHIP.zs[1] - CHIP.mid], 0);
    var scale = Math.exp(mix(Math.log(near.scale), Math.log(far.scale), wide));
    var ox = mix(near.x, far.x, wide), oy = mix(near.y, far.y, wide);
    var origin = [mix(GATE.x, CHIP.x, wide), mix(GATE.y, CHIP.y, wide), mix(gateMid, CHIP.mid, wide)];
    // where a point of the model (micrometres) lands on the canvas (pixels)
    function screen(x, y, z) {
      var s = project(x - origin[0], y - origin[1], z - origin[2]);
      return [ox + scale * s[0], oy - scale * s[1]];
    }

    // each piece's height above its place, and how solid it is
    pieces.forEach(function (m) {
      if (m.kind === "gate") { m.lift = m.n * GAP * open; m.alpha = 1; return; }
      // cells arrive one after another, then the wires
      var start = m.kind === "cell" ? 0.52 + 0.04 * m.n : 0.8 + 0.02 * m.n;
      m.alpha = ease(start, start + (m.kind === "cell" ? 0.12 : 0.08), p);
      m.lift = (1 - m.alpha) * 1.4;
    });

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(at.turn, cy, sy, ct, st);
    gl.uniform4f(at.fit, 2 * scale / size.w, 2 * scale / size.h, 2 * ox / size.w - 1, 1 - 2 * oy / size.h);
    gl.uniform3f(at.origin, origin[0], origin[1], origin[2]);
    function pass(m, buf, mode, outline) {
      gl.uniform1f(at.lift, m.lift);
      gl.uniform1f(at.alpha, m.alpha);
      gl.uniform1f(at.outline, outline);
      gl.uniform1f(at.bias, outline * 0.0012);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.b);
      gl.vertexAttribPointer(at.p, 3, gl.FLOAT, false, 36, 0);
      gl.vertexAttribPointer(at.n, 3, gl.FLOAT, false, 36, 12);
      gl.vertexAttribPointer(at.c, 3, gl.FLOAT, false, 36, 24);
      gl.drawArrays(mode, 0, buf.count);
    }
    pieces.forEach(function (m) { if (m.alpha === 1) pass(m, m.faces, gl.TRIANGLES, 0); });
    pieces.forEach(function (m) {
      if (m.alpha <= 0 || m.alpha === 1) return;
      // a piece that is fading in: lay down its shape first, so its hidden
      // faces don't show through its front ones
      gl.colorMask(false, false, false, false);
      pass(m, m.faces, gl.TRIANGLES, 0);
      gl.colorMask(true, true, true, true);
      pass(m, m.faces, gl.TRIANGLES, 0);
    });
    pieces.forEach(function (m) { if (m.alpha > 0) pass(m, m.edges, gl.LINES, 1); });

    function place(el, at) { el.style.transform = "translate(" + at[0].toFixed(1) + "px," + at[1].toFixed(1) + "px)"; }
    // layer names line up just right of the gate's rightmost corner
    var right = -1e9;
    LEVEL_Z.forEach(function (z, level) {
      [0, 1.92].forEach(function (x) { [0, 3.78].forEach(function (y) {
        right = Math.max(right, screen(x, y, z[1] + level * GAP * open)[0]);
      }); });
    });
    tags.forEach(function (el, level) {
      var z = LEVEL_Z[level];
      place(el, [right + 18, screen(GATE.x, GATE.y, (z[0] + z[1]) / 2 + level * GAP * open)[1]]);
    });
    // pin names sit on the gate's metal, cell names on top of the wiring
    marks.forEach(function (el) {
      place(el, screen(el.dataset.x / 1000, el.dataset.y / 1000, el.dataset.z ? +el.dataset.z : 1.46 + 5 * GAP * open));
    });
    root.classList.toggle("is-open", open > 0.45);
    root.classList.toggle("is-wide", wide > 0.06);
    root.classList.toggle("is-built", p > 0.96);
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

  /* ----- scroll tells the story ----- */
  function onScroll() {
    // The hero is pinned (position: sticky) for a scroll runway whose length
    // is set in CSS (.hero::after). Finish at 80% of it, so the finished
    // circuit is held on screen for a beat before the page moves on.
    var runway = hero.offsetHeight - pin.offsetHeight, p;
    if (runway > 120) {
      p = window.scrollY / (runway * 0.8);
    } else {
      // Phones and tablets: the model sits under the text and nothing is
      // pinned, so the story plays as it rises from the bottom of the screen
      // to a little above the middle.
      var box = view.getBoundingClientRect(), vh = window.innerHeight;
      var middle = box.top + box.height / 2;
      var from = Math.min(vh * 0.95, middle + window.scrollY);
      p = (from - middle) / Math.max(from - vh * 0.4, vh * 0.25);
    }
    p = Math.min(Math.max(p, 0), 1);
    hint.style.opacity = String(1 - Math.min(p * 5, 1));
    if (p === state.p) return;
    state.p = p;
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
      state.tilt = Math.min(Math.max(state.tilt + (e.clientY - last[1]) * 0.006, -0.6), 0.9);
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
