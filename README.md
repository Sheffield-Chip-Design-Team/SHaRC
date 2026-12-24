# SHaRC Website

Public website for **SHaRC — Sheffield Hardware and Reconfigurable Computing**, the University of Sheffield's student-led chip design group.

**Live site:** https://sheffield-chip-design-team.github.io/SHaRC/

## Stack

Plain HTML, CSS and vanilla JavaScript — no build step, no dependencies. GitHub Pages serves the repo as-is.

```
index.html              home page: highlights of everything below
projects.html           every project team in detail, the silicon library, competitions
events.html             every event, with photos
404.html                shown for any address that doesn't exist
sitemap.xml             the three pages, for search engines
google08ed…html         proves ownership to Google Search Console; do not delete or edit
assets/css/style.css    styles (palette + type defined in BRANDING.md)
assets/js/main.js       nav, scroll reveals, counters
assets/js/circuit3d.js  the 3D model in the hero, from one gate to a packaged chip (WebGL, no libraries)
assets/brand/           SVG logo colourways (master uses currentColor)
assets/favicon.svg      tab icon; PNG copies for older browsers and iPhone home screens are in assets/img/
assets/img/logos/       original high-res PNG logos
assets/fonts/           Source Sans 3 and JetBrains Mono, hosted here (no Google Fonts)
assets/img/projects/    chip layout renders, taken from the project repos
assets/img/tapeouts/    layouts of the six tapeouts, from docs/layout/all_layers.png in each repo
BRANDING.md             brand guidelines
LICENSE                 CC BY 4.0; what it covers is under "Licence" below
THIRD_PARTY.md          sources and licences of the cell layouts in the 3D model
```

The nav, footer and `<head>` are repeated in each page, so a change to one needs
making in all four (the three pages and `404.html`). When CSS or JS changes, bump the `?v=` on the stylesheet and
script links in every page so browsers don't pair new HTML with a cached old file.

If the site moves to its own domain, three things carry the current address and need
changing: the `/SHaRC/` paths in `404.html`, the URLs in `sitemap.xml`, and the
canonical, Open Graph and organisation-data URLs in each page's `<head>`. Add a new page to
`sitemap.xml` when you create it.

## Local development

Any static server works:

```sh
python3 -m http.server 4173
# open http://localhost:4173
```

## Contributing

- All work happens on the **`dev`** branch (or feature branches off it).
- Open a pull request into `main`. **`main` is protected** — only the maintainer merges, and every merge deploys the live site.
- Follow `BRANDING.md` for colours, type and logo usage.

## Deployment

GitHub Pages builds from the `main` branch root. Merging a PR into `main` is a deploy.

## Licence

You are welcome to use, share and adapt this site's text, diagrams, styles and code, for any
purpose, under the [Creative Commons Attribution 4.0 International licence](LICENSE) (CC BY 4.0).

**You must credit us**, link to the licence and say if you changed anything. For example:

> "[what you used]" by SHaRC, University of Sheffield
> (https://sheffield-chip-design-team.github.io/SHaRC/), CC BY 4.0. Changes: [none, or what you changed].

**Please tell us you have used it.** Message us on
[LinkedIn](https://www.linkedin.com/company/sharc-sheffield) or
[Instagram](https://www.instagram.com/sharc_sheffield/), or
[open an issue](https://github.com/Sheffield-Chip-Design-Team/SHaRC/issues). We love seeing where our
work ends up. This is a request and not a condition of the licence.

The licence does **not** cover:

- the SHaRC name and logos (`assets/brand/`, `assets/img/logos/`, the icons and the social card), or
  the names and marks of the University of Sheffield and our partners
- photographs (`assets/img/photos/`), which show people who agreed to appear on this site only
- the chip layout images (`assets/img/projects/`, `assets/img/tapeouts/`): see the licence in each
  chip's own repository
- third-party material, which keeps its own licence: see [THIRD_PARTY.md](THIRD_PARTY.md)
