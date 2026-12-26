<p align="center">
  <a href="https://gameaitools.com/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=directory_discovery"><img src="assets/favicon.svg" width="92" alt="GameAITools logo"></a>
</p>

<h1 align="center">GameAITools</h1>
<p align="center"><strong>Discover AI tools. Build better games.</strong></p>
<p align="center">
  <a href="https://gameaitools.com/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=directory_discovery">Visit website</a> ·
  <a href="https://gameaitools.com/directory/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=directory_discovery">AI tools directory</a> ·
  <a href="https://gameaitools.com/tools/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=directory_discovery">Free tools</a>
</p>

[![GameAITools website preview](assets/og-gameaitools.png)](https://gameaitools.com/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery)

## About

GameAITools is an independent resource for indie developers, game studios, artists and designers exploring AI-assisted game development. It combines a curated directory of third-party tools, practical editorial guides, comparisons and original browser-based utilities.

## Free tools

| Tool | Purpose |
| --- | --- |
| [Game Name Generator](https://gameaitools.com/tools/game-name-generator/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Generate inspiration for game titles |
| [Pixel Art Maker](https://gameaitools.com/tools/pixel-art-maker/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Create pixel art in the browser |
| [Image to Pixel Art](https://gameaitools.com/tools/image-to-pixel-art/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Convert images into pixel-style artwork |
| [Sprite Sheet Maker](https://gameaitools.com/tools/sprite-sheet-maker/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Assemble images into sprite sheets |
| [Sprite Sheet Splitter](https://gameaitools.com/tools/sprite-sheet-splitter/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Extract individual frames from a sheet |
| [Sprite Sheet to GIF](https://gameaitools.com/tools/sprite-sheet-to-gif/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Animate sprite sheets as GIFs |
| [Pixel Art Upscaler](https://gameaitools.com/tools/pixel-art-upscaler/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Enlarge pixel art without smoothing |
| [Color Palette Extractor](https://gameaitools.com/tools/color-palette-extractor/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Extract and export image colors |
| [Sprite Palette Swap](https://gameaitools.com/tools/sprite-palette-swap/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Replace exact sprite colors |
| [Sprite Outline Generator](https://gameaitools.com/tools/sprite-outline-generator/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Add pixel outlines to sprites |
| [GIF to Sprite Sheet](https://gameaitools.com/tools/gif-to-sprite-sheet/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) | Convert animated GIF frames to a sprite sheet |

## Directory and editorial coverage

Discover resources for 2D and 3D game art, animation, audio, coding, NPC dialogue, and indie development. Listings link to providers' official websites; capabilities and pricing may change.

- [Directory](https://gameaitools.com/directory/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery)
- [Comparisons](https://gameaitools.com/comparisons/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery)
- [Submit a Tool](https://gameaitools.com/submit-tool/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery)
- [Advertise](https://gameaitools.com/advertise/?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery)

Basic submissions are free and reviewed for relevance. Paid placements and sponsored articles are disclosed; payment does not guarantee editorial approval. Payments use hosted checkout, with manual order verification and refunds when appropriate.

## Technology

- Semantic HTML, responsive CSS and lightweight JavaScript.
- Client-side utilities without account registration.
- Cloudflare Pages static hosting; GitHub Actions validation.
- Canonical metadata, structured data, sitemap, robots.txt and [llms.txt](https://gameaitools.com/llms.txt).

## Local preview and checks

Use a static server that supports directory and extensionless HTML routes. For example, with Node.js:

```sh
npx --yes serve .
```

Validation requires Python 3; submission tests require Node.js.

```sh
python scripts/validate_site.py
node scripts/test_submission.cjs
```

## Repository structure

| Path | Purpose |
| --- | --- |
| `directory/` | Curated third-party tool profiles |
| `tools/` | Original interactive utilities |
| `comparisons/` | Comparison and alternative guides |
| `assets/` | Styles, scripts, brand and social assets |
| `submit-tool/`, `advertise/` | Submission and sponsorship pages |
| `scripts/` | Validation and submission tests |
| `.github/workflows/` | Automated checks |
| `docs/` | Operational documentation |

## Editorial principles

For every new directory profile, follow the [new tool profile template and publication checklist](docs/new-tool-profile-template.md).

- Review tool relevance and verify capabilities against official sources.
- Distinguish provider claims from independently tested findings.
- Clearly disclose sponsored and affiliate relationships.
- Prioritize original, practical guidance.
- Keep payment credentials and private customer information outside GitHub.

[Contact](https://gameaitools.com/contact.html?utm_source=github&utm_medium=readme&utm_campaign=directory_discovery) · [Sitemap](https://gameaitools.com/sitemap.xml) · [AI discovery index](https://gameaitools.com/llms.txt)

Public repository visibility does not grant an open-source license for the project's own code or assets.

