/* The 3D model in the hero. It starts as one real NAND gate, comes apart
   into its layers as the page scrolls, and closes up. Then the camera keeps
   pulling back: five more cells arrive and are wired into a ring oscillator,
   the circuit turns out to be a speck in the middle of a die with four bond
   pads, and the die is wired into a six-pin plastic package. Everything is
   drawn to the same scale. Drag to turn it. Plain WebGL, no libraries.

   Cells: the layouts of four standard cells from the IHP Open PDK (Apache
   License 2.0), using the polygons and layer heights extracted by SkillSurf,
   "Standard Cells in 3D" (CC BY 4.0).
   Everything else is drawn by hand for this page: the wiring, the die and
   its pads, the bond wires and the package. The sizes are realistic (the
   PDK's wire widths, spacing and layer heights; an 80 micrometre pad; a
   package the size of a SOT-23), but none of it came from a design tool and
   none of it has been rule-checked. See THIRD_PARTY.md. */
(function () {
  "use strict";

  var root = document.getElementById("circuit");
  if (!root) return;
  var track = root.parentNode;
  var view = root.querySelector(".circuit__view");
  var canvas = root.querySelector("canvas");
  var hero = document.getElementById("top");
  var pin = hero.querySelector(".hero__pin");
  var hint = hero.querySelector(".hero__scroll");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----- the cells. x and y in nanometres, heights (z) in micrometres -----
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
  // Metal, via and contact heights are to scale (IHP stack-up); the silicon
  // and gate layers are drawn thick enough to see.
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
  var VIA = "#e3e9f4", METAL2 = "#fea23a", METAL3 = "#ff7d9c", TOP = "#eef2f8", STACK = "#8e9bb3";
  var WIRE_LAYERS = [
    { z: [1.46, 2.0], color: VIA },
    { z: [2.0, 2.49], color: METAL2 },
    { z: [2.49, 3.03], color: VIA },
    { z: [3.03, 3.52], color: METAL3 }
  ];
  var TOP_Z = [11.23, 14.23];   // the thick top metal that pads are made of
  var LEVEL_Z = [[-0.4, 0], [-0.25, 0], [0, 0.05], [0.05, 0.25], [0.05, 1.04], [1.04, 1.46]];
  var GAP = 0.5;                // extra height per level when the gate is fully open
  var CX = 3.36, CY = 3.78;     // the middle of the circuit; the die and package are centred on it

  // What the camera frames at each stage: centre, radius of the circle the
  // model turns in, lowest and highest point, the height it turns about, how
  // strong the perspective is and how depth is scaled (both shrink as the
  // scene grows, so every stage looks the same shape on screen).
  var VIEWS = [
    { x: 0.96, y: 1.89, r: 2.12, persp: 0.05, depth: 0.1 },                                       // the gate
    { x: 3.135, y: CY, r: 5.25, zs: [-0.4, 3.52], mid: 1.56, persp: 0.05, depth: 0.1 },           // the circuit
    { x: CX, y: CY, r: 245, zs: [-184, 14.23], mid: -60, persp: 0.001, depth: 0.0014 },           // the die
    { x: CX, y: CY, r: 2060, zs: [-930, 280], mid: -325, persp: 0.00012, depth: 0.00016 }         // the package
  ];

  var tags = [].slice.call(root.querySelectorAll(".circuit__tag"));
  var marks = [].slice.call(root.querySelectorAll("[data-x]"));

  /* ----- shapes to triangles and outlines ----- */
  function box(x0, y0, x1, y1) { return [x0, y0, x0, y1, x1, y1, x1, y0]; }
  function rgbOf(color) { return [1, 3, 5].map(function (i) { return parseInt(color.substr(i, 2), 16) / 255; }); }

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

  // Each corner of a mesh carries a position, a facing direction and a
  // colour: nine numbers.
  function quad(mesh, rgb, a, b, c, d, n) {
    [a, b, c, a, c, d].forEach(function (v) { mesh.tri.push(v[0], v[1], v[2], n[0], n[1], n[2], rgb[0], rgb[1], rgb[2]); });
  }

  // Add one flat shape (nanometres), z[0] to z[1] high, to a mesh.
  function solid(mesh, p, z, color) {
    var rgb = rgbOf(color), z0 = z[0], z1 = z[1], i, turn = 0;
    function seg(a, b) {
      mesh.line.push(a[0], a[1], a[2], 0, 0, 1, rgb[0], rgb[1], rgb[2], b[0], b[1], b[2], 0, 0, 1, rgb[0], rgb[1], rgb[2]);
    }
    rects(p).forEach(function (r) {
      var x0 = r[0] / 1000, y0 = r[1] / 1000, x1 = r[2] / 1000, y1 = r[3] / 1000;
      [[z1, 1], [z0, -1]].forEach(function (f) {
        quad(mesh, rgb, [x0, y0, f[0]], [x1, y0, f[0]], [x1, y1, f[0]], [x0, y1, f[0]], [0, 0, f[1]]);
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
      quad(mesh, rgb, [ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1], [(ay - by) / len, (bx - ax) / len, 0]);
      seg([ax, ay, z1], [bx, by, z1]);
      seg([ax, ay, z0], [bx, by, z0]);
      seg([ax, ay, z0], [ax, ay, z1]);
    }
  }
  // a plain block, in micrometres
  function slab(mesh, xa, ya, xb, yb, z0, z1, color) {
    solid(mesh, box(Math.min(xa, xb) * 1000, Math.min(ya, yb) * 1000, Math.max(xa, xb) * 1000, Math.max(ya, yb) * 1000), [z0, z1], color);
  }
  // a square rod between two points, for the bond wires
  function rod(mesh, a, b, thick, color) {
    var rgb = rgbOf(color);
    var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    var flat = Math.sqrt(d[0] * d[0] + d[1] * d[1]), len = Math.sqrt(flat * flat + d[2] * d[2]);
    var u = [-d[1] / flat, d[0] / flat, 0];                                           // sideways
    var v = [-d[0] * d[2] / (flat * len), -d[1] * d[2] / (flat * len), flat / len];   // upwards
    function at(p, su, sv) {
      return [0, 1, 2].map(function (k) { return p[k] + (u[k] * su + v[k] * sv) * thick / 2; });
    }
    // four long faces: the two sides (s) and the top and bottom (t)
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (f) {
      var s = f[0], t = f[1], n = s ? u : v, sign = s || t;
      var c1 = s ? [s, -1] : [-1, t], c2 = s ? [s, 1] : [1, t];
      quad(mesh, rgb, at(a, c1[0], c1[1]), at(b, c1[0], c1[1]), at(b, c2[0], c2[1]), at(a, c2[0], c2[1]),
        [n[0] * sign, n[1] * sign, n[2] * sign]);
    });
  }

  /* ----- the pieces that move on their own -----
     show(p) says how solid a piece is at point p of the story (0 to 1);
     fall is how far above its place it starts; fine pieces are too small to
     draw once the camera is far away. */
  var pieces = [];
  function ease(from, to, x) {
    var u = Math.min(Math.max((x - from) / (to - from), 0), 1);
    return u * u * (3 - 2 * u);
  }
  function piece(from, to, fall, opts) {
    var m = { tri: [], line: [], fall: fall, show: function (p) { return ease(from, to, p); } };
    for (var k in opts) m[k] = opts[k];
    pieces.push(m);
    return m;
  }

  // the gate's six levels, then the other cells one after another
  PLACE.forEach(function (at, i) {
    var cell = CELLS[at[0]];
    var levels = i ? null : [0, 1, 2, 3, 4, 5].map(function (n) { return piece(-1, 0, 0, { level: n, fine: true }); });
    var whole = i ? piece(0.275 + 0.025 * i, 0.355 + 0.025 * i, 1.4, { fine: true }) : null;
    LAYERS.forEach(function (L) {
      var shapes = L.id === "sub" ? [box(0, 0, cell.w, H)]
        : L.id === "nwell" ? [box(-6, 1750, cell.w + 6, H + 6)]
        : L.id === "cont" ? cell.cont.map(function (b) { return box(b[0], b[1], b[2], b[3]); })
        : cell[L.id];
      shapes.forEach(function (p) { solid(whole || levels[L.level], placed(p, at), L.z, L.color); });
    });
  });
  // the wires between the cells, in signal order
  WIRES.forEach(function (net, k) {
    var m = piece(0.44 + 0.012 * k, 0.5 + 0.012 * k, 1.4, { fine: true });
    net.forEach(function (b) { solid(m, box(b[1], b[2], b[3], b[4]), WIRE_LAYERS[b[0]].z, WIRE_LAYERS[b[0]].color); });
  });

  // The way out to the pads. Enable and out carry on along metal 3 to a
  // stack of vias; the VDD rail in the middle runs out to its own stack; the
  // two VSS rails are tied together by a metal 2 strap.
  var hook = piece(0.61, 0.66, 3, { fine: true });
  [1.685, 6.6].forEach(function (y) {
    slab(hook, -2.6, y - 0.1, -0.5, y + 0.1, 3.03, 3.52, METAL3);
    slab(hook, -3.4, y - 0.8, -1.8, y + 0.8, 3.52, TOP_Z[0], VIA);
  });
  slab(hook, 6.72, 3.56, 10, 4, 1.04, 1.46, LAYERS[6].color);
  slab(hook, 8.4, 2.98, 10, 4.58, 1.46, TOP_Z[0], VIA);
  slab(hook, 6.72, 0, 7.5, 0.22, 1.04, 1.46, LAYERS[6].color);
  slab(hook, 6.72, 7.34, 7.5, 7.56, 1.04, 1.46, LAYERS[6].color);
  slab(hook, 7.105, 0.015, 7.295, 0.205, 1.46, 2, VIA);
  slab(hook, 7.105, 7.355, 7.295, 7.545, 1.46, 2, VIA);
  slab(hook, 7.05, -3.8, 7.35, 7.56, 2, 2.49, METAL2);
  slab(hook, 6.4, -4.6, 8, -3, 2.49, TOP_Z[0], VIA);

  // Top-metal tracks, 2 micrometres wide, from those stacks to the four
  // pads, and a seal ring round the edge of the die.
  var tracks = piece(0.64, 0.7, 3, { fine: true });
  [[-40, 0.685, -1.6, 2.685], [-41, -57.22, -39, 2.685], [-60, -57.22, -39, -55.22],       // enable
    [-40, 5.6, -1.6, 7.6], [-41, 5.6, -39, 64.78], [-60, 62.78, -39, 64.78],               // out
    [8.4, 2.78, 46, 4.78], [44, 2.78, 46, 64.78], [44, 62.78, 66, 64.78],                  // VDD
    [6.4, -4.8, 46, -2.8], [44, -57.22, 46, -2.8], [44, -57.22, 66, -55.22]                // VSS
  ].forEach(function (b) { slab(tracks, b[0], b[1], b[2], b[3], TOP_Z[0], TOP_Z[1], TOP); });
  [[-160, -160, 160, -155], [-160, 155, 160, 160], [-160, -155, -155, 155], [155, -155, 160, 155]].forEach(function (b) {
    slab(tracks, CX + b[0], CY + b[1], CX + b[2], CY + b[3], 1.04, TOP_Z[1], STACK);
  });

  // the die: a block of silicon 340 micrometres square, and four 80 micrometre
  // pads, each a stack of every metal layer under a top-metal plate
  var die = piece(0.62, 0.7, 0, {});
  slab(die, CX - 170, CY - 170, CX + 170, CY + 170, -184, 0, LAYERS[0].color);
  var pads = piece(0.65, 0.73, 6, {});
  var CORNERS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  CORNERS.forEach(function (s) {
    var x = CX + s[0] * 100, y = CY + s[1] * 60;
    slab(pads, x - 38, y - 38, x + 38, y + 38, 1.04, TOP_Z[0], STACK);
    slab(pads, x - 40, y - 40, x + 40, y + 40, TOP_Z[0], TOP_Z[1], TOP);
  });

  // The package, the size of a six-pin SOT-23: a metal frame (a paddle under
  // the die and six legs), gold bond wires from the pads to four of the
  // legs, and the plastic body moulded round it all.
  var LEAD = "#c9d1de";
  var frame = piece(0.83, 0.89, -260, {});
  slab(frame, CX - 450, CY - 350, CX + 450, CY + 350, -334, -204, LEAD);
  [-950, 0, 950].forEach(function (x) {
    [-1, 1].forEach(function (s) {
      slab(frame, CX + x - 200, CY + s * 480, CX + x + 200, CY + s * 1000, -334, -204, LEAD);
      slab(frame, CX + x - 200, CY + s * 1000, CX + x + 200, CY + s * 1130, -930, -204, LEAD);
      slab(frame, CX + x - 200, CY + s * 1130, CX + x + 200, CY + s * 1400, -930, -800, LEAD);
    });
  });
  var bonds = piece(0.87, 0.925, 160, {});
  CORNERS.forEach(function (s) {
    var from = [CX + s[0] * 100, CY + s[1] * 60, TOP_Z[1]], to = [CX + s[0] * 950, CY + s[1] * 580, -204], last = null;
    slab(bonds, from[0] - 22, from[1] - 22, from[0] + 22, from[1] + 22, TOP_Z[1], TOP_Z[1] + 16, "#ffd166");
    for (var i = 0; i <= 14; i++) {
      var t = i / 14;
      var at = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t,
        from[2] + (to[2] - from[2]) * t + 720 * t * (1 - t) * (1 - 0.45 * t)];   // the wire loops up, then down
      if (last) rod(bonds, last, at, 26, "#ffd166");
      last = at;
    }
  });
  // The body closes over the die and wires as it sets, to a solid near-black
  // plastic. "glass" is how solid it ends up; glass pieces are drawn last.
  var BODY_TOP = 280;
  var mould = piece(0.915, 0.97, 0, { glass: 1 });
  slab(mould, CX - 1450, CY - 800, CX + 1450, CY + 800, -830, BODY_TOP, "#222733");

  pieces.forEach(function (m) { m.tri = new Float32Array(m.tri); m.line = new Float32Array(m.line); });

  /* ----- WebGL ----- */
  var VERT =
    "attribute vec3 p; attribute vec3 n; attribute vec3 c;" +
    "uniform vec4 turn; uniform vec4 fit; uniform vec3 origin; uniform vec2 lens; uniform float lift; uniform float bias;" +
    "varying float shade; varying vec3 col;" +
    "vec3 spin(vec3 v) {" +
    "  vec2 q = vec2(turn.x * v.x - turn.y * v.y, turn.y * v.x + turn.x * v.y);" +
    "  return vec3(q.x, v.z * turn.z + q.y * turn.w, q.y * turn.z - v.z * turn.w); }" +
    "void main() {" +
    "  vec3 v = spin(vec3(p.xy - origin.xy, p.z + lift - origin.z));" +
    "  float w = 1.0 + lens.x * v.z;" +
    "  gl_Position = vec4(v.xy * fit.xy + fit.zw * w, v.z * lens.y - bias * w, w);" +
    "  shade = 0.42 + 0.66 * max(dot(spin(n), normalize(vec3(-0.45, 0.8, -0.55))), 0.0);" +
    "  col = c; }";
  // outline = 1 draws the thin light edges, 0 the lit faces
  var FRAG =
    "precision mediump float; uniform float alpha; uniform float outline;" +
    "varying float shade; varying vec3 col;" +
    "void main() { gl_FragColor = vec4(mix(col * shade, 0.5 + 0.5 * col, outline), 1.0) * alpha * mix(1.0, 0.45, outline); }";

  var gl, at;
  function buffer(data) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { b: b, count: data.length / 9 };
  }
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
    ["turn", "fit", "origin", "lens", "lift", "bias", "alpha", "outline"].forEach(function (u) {
      at[u] = gl.getUniformLocation(prog, u);
    });
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    pieces.forEach(function (m) { m.faces = buffer(m.tri); m.edges = buffer(m.line); });
    return true;
  }

  /* ----- drawing: only when something changes, so it costs nothing at rest ----- */
  // p is how far through the story the scroll is, 0 to 1
  var state = { p: reduceMotion ? 1 : 0, yaw: 0, tilt: 0 };
  var size = { w: 0, h: 0 };
  function mix(a, b, t) { return a + (b - a) * t; }
  function grow(a, b, t) { return Math.exp(mix(Math.log(a), Math.log(b), t)); }   // even steps of zoom

  function draw() {
    if (!size.w || gl.isContextLost()) return;
    var p = state.p;
    var open = ease(0, 0.15, p) * (1 - ease(0.22, 0.3, p));   // the gate's layers apart, then back
    // the camera pulls back three times: to the circuit, the die, the package
    var pulls = [ease(0.26, 0.46, p), ease(0.62, 0.78, p), ease(0.8, 0.93, p)];
    var yaw = -0.8 + 0.35 * open + 0.2 * pulls[0] + state.yaw;
    var tilt = Math.min(Math.max(0.6 - 0.12 * open + 0.2 * pulls[0] - 0.12 * pulls[2] + state.tilt, 0.12), 1.45);
    var cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    // same sums as the vertex shader, for fitting and for placing the labels
    function project(x, y, z, persp) {
      var q = sy * x + cy * y, w = 1 + persp * (q * ct - z * st);
      return [(cy * x - sy * y) / w, (z * ct + q * st) / w];
    }
    // Fit the circle the model turns in, not the model, so dragging it round
    // doesn't make it grow and shrink.
    function frame(v, heights, gutter) {
      var lo = [1e9, 1e9], hi = [-1e9, -1e9];
      for (var a = 0; a < 24; a++) {
        var x = v.r * Math.cos(a * Math.PI / 12), y = v.r * Math.sin(a * Math.PI / 12);
        heights.forEach(function (z) {
          var s = project(x, y, z, v.persp);
          for (var k = 0; k < 2; k++) { lo[k] = Math.min(lo[k], s[k]); hi[k] = Math.max(hi[k], s[k]); }
        });
      }
      // a little clear of the canvas edges, which fade out (see the CSS mask)
      var scale = Math.min((size.w - gutter) * 0.95 / (hi[0] - lo[0]), size.h * 0.92 / (hi[1] - lo[1]));
      return { scale: scale, x: (size.w - gutter) / 2 - scale * (lo[0] + hi[0]) / 2, y: size.h / 2 + scale * (lo[1] + hi[1]) / 2 };
    }

    var gateMid = (1.06 + 5 * GAP * open) / 2;    // turn about the middle of the stack
    VIEWS[0].mid = gateMid;
    var step = Math.min(2, Math.floor(pulls[0] + pulls[1] + pulls[2]));
    var t = pulls[step], from = VIEWS[step], to = VIEWS[step + 1];
    function fitted(v, i) {
      if (i) return frame(v, [v.zs[0] - v.mid, v.zs[1] - v.mid], 0);
      var heights = [];
      LEVEL_Z.forEach(function (z, level) {
        heights.push(z[0] + level * GAP * open - gateMid, z[1] + level * GAP * open - gateMid);
      });
      return frame(v, heights, Math.min(124, size.w * 0.29));   // leaves room for the layer names
    }
    var a = fitted(from, step), b = fitted(to, step + 1);
    var scale = grow(a.scale, b.scale, t);
    // the centre moves in step with how much the view has widened
    var k = (grow(from.r, to.r, t) - from.r) / (to.r - from.r);
    var ox = mix(a.x, b.x, t), oy = mix(a.y, b.y, t);
    var origin = [mix(from.x, to.x, k), mix(from.y, to.y, k), mix(from.mid, to.mid, k)];
    var persp = grow(from.persp, to.persp, t), depth = grow(from.depth, to.depth, t);
    // where a point of the model (micrometres) lands on the canvas (pixels)
    function screen(x, y, z) {
      var s = project(x - origin[0], y - origin[1], z - origin[2], persp);
      return [ox + scale * s[0], oy - scale * s[1]];
    }

    // each piece's height above its place, and how solid it is
    pieces.forEach(function (m) {
      if (m.level !== undefined) { m.lift = m.level * GAP * open; m.alpha = 1; }
      else { m.alpha = m.show(p); m.lift = (1 - m.alpha) * m.fall; }
      if (m.fine && scale < 0.45) m.alpha = 0;   // smaller than a few pixels from here
      m.edged = !m.fine || scale > 6;            // outlines only where they can be told apart
    });

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(at.turn, cy, sy, ct, st);
    gl.uniform4f(at.fit, 2 * scale / size.w, 2 * scale / size.h, 2 * ox / size.w - 1, 1 - 2 * oy / size.h);
    gl.uniform3f(at.origin, origin[0], origin[1], origin[2]);
    gl.uniform2f(at.lens, persp, depth);
    function pass(m, buf, mode, outline, alpha) {
      gl.uniform1f(at.lift, m.lift);
      gl.uniform1f(at.alpha, alpha);
      gl.uniform1f(at.outline, outline);
      gl.uniform1f(at.bias, outline * 0.0012);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.b);
      gl.vertexAttribPointer(at.p, 3, gl.FLOAT, false, 36, 0);
      gl.vertexAttribPointer(at.n, 3, gl.FLOAT, false, 36, 12);
      gl.vertexAttribPointer(at.c, 3, gl.FLOAT, false, 36, 24);
      gl.drawArrays(mode, 0, buf.count);
    }
    pieces.forEach(function (m) { if (m.alpha === 1 && !m.glass) pass(m, m.faces, gl.TRIANGLES, 0, 1); });
    pieces.forEach(function (m) {
      if (m.alpha <= 0 || m.alpha === 1 || m.glass) return;
      // a piece that is fading in: lay down its shape first, so its hidden
      // faces don't show through its front ones
      gl.colorMask(false, false, false, false);
      pass(m, m.faces, gl.TRIANGLES, 0, m.alpha);
      gl.colorMask(true, true, true, true);
      pass(m, m.faces, gl.TRIANGLES, 0, m.alpha);
    });
    pieces.forEach(function (m) { if (m.alpha > 0 && m.edged && !m.glass) pass(m, m.edges, gl.LINES, 1, m.alpha); });
    // Glass goes on last, over what is inside it. Its shape is laid down
    // first, so only its near faces and edges are drawn.
    pieces.forEach(function (m) {
      if (!m.glass || m.alpha <= 0) return;
      gl.colorMask(false, false, false, false);
      pass(m, m.faces, gl.TRIANGLES, 0, 1);
      gl.colorMask(true, true, true, true);
      pass(m, m.faces, gl.TRIANGLES, 0, m.alpha * m.glass);
      pass(m, m.edges, gl.LINES, 1, m.alpha);
    });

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
      place(el, [right + 18, screen(VIEWS[0].x, VIEWS[0].y, (z[0] + z[1]) / 2 + level * GAP * open)[1]]);
    });
    // every other name sits on the point of the model its data-x, y and z give
    marks.forEach(function (el) {
      place(el, screen(el.dataset.x / 1000, el.dataset.y / 1000, el.dataset.z ? +el.dataset.z : 1.46 + 5 * GAP * open));
    });
    root.classList.toggle("is-open", open > 0.45);
    root.classList.toggle("is-wide", pulls[0] > 0.06);
    root.classList.toggle("is-built", p > 0.5 && pulls[1] < 0.06);
    root.classList.toggle("is-die", pulls[1] > 0.92 && pulls[2] < 0.08);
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

  /* ----- the SHaRC mark on top of the package -----
     The mark's outline is read from its SVG file and filled on a small
     hidden canvas; each row of that picture becomes a few flat strips lying
     on the body. If the file can't be read the package is simply unmarked. */
  if (window.fetch && window.Path2D) {
    fetch("assets/brand/sharc-mark-lightblue.svg").then(function (r) { return r.ok ? r.text() : ""; }).then(function (svg) {
      var paths = svg.match(/ d="[^"]+"/g);
      if (!paths) return;
      var W = 300, H = 316, c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      var ctx = c.getContext("2d");
      ctx.setTransform(W / 16000, 0, 0, -H / 16820, 0, H);   // the file's own units, y up
      paths.forEach(function (d) { ctx.fill(new Path2D(d.slice(4, -1))); });
      var ink = ctx.getImageData(0, 0, W, H).data;
      function cover(i, j) { return i < 0 || i >= W ? 0 : ink[(j * W + i) * 4 + 3] / 255; }
      var tall = 1160, wide = tall * 1600 / 1682, z = BODY_TOP + 4, rgb = rgbOf("#6CCCD8");
      var mark = piece(0.95, 0.99, 0, { glass: 1 });
      for (var j = 0; j < H; j++) {
        var y1 = CY + tall / 2 - j * tall / H, y0 = y1 - tall / H, start = -1;
        for (var i = 0; i <= W; i++) {
          var a = cover(i, j);
          if (a > 0.06 && start < 0) start = i + 1 - a;          // a part-filled pixel moves the edge
          if (a <= 0.06 && start >= 0) {
            var end = i - 1 + cover(i - 1, j);
            if (end - start > 0.05) {
              var xa = CX - wide / 2 + start * wide / W, xb = CX - wide / 2 + end * wide / W;
              quad(mark, rgb, [xa, y0, z], [xb, y0, z], [xb, y1, z], [xa, y1, z], [0, 0, 1]);
            }
            start = -1;
          }
        }
      }
      mark.tri = new Float32Array(mark.tri);
      mark.line = new Float32Array(0);
      if (!gl.isContextLost()) { mark.faces = buffer(mark.tri); mark.edges = buffer(mark.line); }
      draw();
    }).catch(function () {});
  }

  /* ----- scroll tells the story ----- */
  function onScroll() {
    var p, runway = hero.offsetHeight - pin.offsetHeight, travel = track.offsetHeight - root.offsetHeight;
    if (runway > 120) {
      // Wide screens: the whole hero is pinned (position: sticky) for a
      // scroll runway whose length is set in CSS (.hero::after). Finish at
      // 85% of it, so the packaged chip is held on screen for a beat.
      p = window.scrollY / (runway * 0.85);
    } else if (travel > 120) {
      // Phones and tablets: only the model is pinned, inside its own runway
      // (.circuit__track::after).
      p = (parseFloat(getComputedStyle(root).top) - track.getBoundingClientRect().top) / (travel * 0.9);
    } else {
      // Nothing is pinned (a very short screen): the story plays as the
      // model rises from the bottom of the screen to a little above the middle.
      var box = view.getBoundingClientRect(), vh = window.innerHeight;
      var middle = box.top + box.height / 2;
      var start = Math.min(vh * 0.95, middle + window.scrollY);
      p = (start - middle) / Math.max(start - vh * 0.4, vh * 0.25);
    }
    p = Math.min(Math.max(p, 0), 1);
    hint.style.opacity = String(1 - Math.min(p * 8, 1));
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

  if ("ResizeObserver" in window) new ResizeObserver(function () { resize(); if (!reduceMotion) onScroll(); }).observe(view);
  else window.addEventListener("resize", resize);
  resize();
})();
