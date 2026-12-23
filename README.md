# SHaRC Website

Public website for **SHaRC — Sheffield Hardware and Reconfigurable Computing**, the University of Sheffield's student-led chip design group.

**Live site:** https://sheffield-chip-design-team.github.io/SHaRC/

## Stack

Plain HTML, CSS and vanilla JavaScript — no build step, no dependencies. GitHub Pages serves the repo as-is.

```
index.html              home page: highlights of everything below
projects.html           every project team in detail, the silicon library, competitions
events.html             every event, with photos
assets/css/style.css    styles (palette + type defined in BRANDING.md)
assets/js/main.js       nav, scroll reveals, counters, hero chip animation
assets/brand/           SVG logo colourways (master uses currentColor)
assets/img/logos/       original high-res PNG logos
assets/img/projects/    chip layout renders, taken from the project repos
BRANDING.md             brand guidelines
```

The nav, footer and `<head>` are repeated in each page, so a change to one needs
making in all three. When CSS or JS changes, bump the `?v=` on the stylesheet and
script links in every page so browsers don't pair new HTML with a cached old file.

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
