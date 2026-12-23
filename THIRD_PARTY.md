# Third-party material

## The 3D model on the home page

`assets/js/circuit3d.js` and `assets/img/packaged-chip.webp` show a NAND gate,
then a small ring oscillator built from four standard cells (`sg13g2_nand2_1`,
`sg13g2_inv_1`, `sg13g2_buf_4` and `sg13g2_decap_4`), then the die it sits on
and the package round the die.

| What | Source | Licence |
|---|---|---|
| The cells' layouts, the layer heights, and the wire widths, spacing and directions | [IHP Open PDK](https://github.com/IHP-GmbH/IHP-Open-PDK), IHP GmbH | Apache License 2.0 ([copy](assets/licenses/Apache-2.0.txt)) |
| The polygons and layer heights extracted from it, and the idea of an exploded 3D view | SkillSurf, [Standard Cells in 3D](https://www.skillsurf.org/physical-design/explore/cells-3d/), from *Physical Design with Open-Source Tools* | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (text and figures), MIT (code) |

**Changes made:** four cells chosen and placed in two rows, layers grouped into
six levels, each n-well drawn 6 nm larger so it displays cleanly, new colours.
The viewer code was written for this site; no SkillSurf code or three.js is used.

**Everything else is ours, and is an illustration.** None of it came from a
design tool or has been through a design-rule check, so the model shows how a
chip is put together; it is not a chip that was taped out.

- **Wiring between the cells** (via 1, metal 2, via 2, metal 3): drawn by hand
  to the PDK's wire width (0.20 µm), spacing (at least 0.21 µm), via size
  (0.19 µm), directions (metal 2 vertical, metal 3 horizontal) and heights.
  Every via lands on the right pin.
- **The way out to the pads:** via stacks, a metal 2 strap joining the two VSS
  rails, and top-metal tracks 2 µm wide at the PDK's TopMetal2 height.
- **The die:** 340 µm square and 184 µm thick, with four 80 µm bond pads drawn
  as a stack of every metal layer, and a seal ring. The sizes are typical, not
  taken from a real design.
- **The package:** the size of a six-pin SOT-23 (2.9 × 1.6 × 1.1 mm body), with
  a metal frame, 26 µm gold bond wires and a black plastic body carrying the
  SHaRC mark (drawn from `assets/brand/sharc-mark-lightblue.svg`).
  The dimensions are typical figures for that package style, from memory, not
  from a manufacturer's drawing.

Everything is drawn to one scale. Metal, via and contact heights are to scale;
the silicon and gate layers inside the cells are drawn thick enough to see, so
they are a diagram, not a measured cross-section.

Keep the credit line under the model on the home page: CC BY 4.0 requires it.

## Fonts

See [assets/fonts/README.md](assets/fonts/README.md).
