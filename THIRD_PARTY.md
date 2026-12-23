# Third-party material

## The 3D gate and circuit on the home page

`assets/js/circuit3d.js` and `assets/img/ring-oscillator.webp` show a NAND gate
and then a small ring oscillator built from four standard cells:
`sg13g2_nand2_1`, `sg13g2_inv_1`, `sg13g2_buf_4` and `sg13g2_decap_4`.

| What | Source | Licence |
|---|---|---|
| The cells' layouts, the layer heights, and the wire widths, spacing and directions | [IHP Open PDK](https://github.com/IHP-GmbH/IHP-Open-PDK), IHP GmbH | Apache License 2.0 ([copy](assets/licenses/Apache-2.0.txt)) |
| The polygons and layer heights extracted from it, and the idea of an exploded 3D view | SkillSurf, [Standard Cells in 3D](https://www.skillsurf.org/physical-design/explore/cells-3d/), from *Physical Design with Open-Source Tools* | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (text and figures), MIT (code) |

**Changes made:** four cells chosen and placed in two rows, layers grouped into
six levels, each n-well drawn 6 nm larger so it displays cleanly, new colours.
The viewer code was written for this site; no SkillSurf code or three.js is used.

**The wiring is ours.** The placement and the wires (via 1, metal 2, via 2,
metal 3) were drawn by hand for this page. They use the PDK's wire width
(0.20 µm), spacing (at least 0.21 µm), via size (0.19 µm), directions (metal 2
vertical, metal 3 horizontal) and heights, and every via lands on the right pin.
They did not come from a place-and-route tool and have not been through a
design-rule check, so this is an illustration of a circuit, not a taped-out one.

Metal, via and contact heights are to scale. The silicon and gate layers are
drawn thick enough to see, so they are a diagram, not a measured cross-section.

Keep the credit line under the model on the home page: CC BY 4.0 requires it.

## Fonts

See [assets/fonts/README.md](assets/fonts/README.md).
