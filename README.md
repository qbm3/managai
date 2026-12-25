# Managai

Landing page for Managai, an AI growth, goals and team tool for businesses. Built from the Figma design as a static site, with no build step.

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Edit it

- `index.html` holds all the copy, the links, the icons and the dashboard drawing in the hero.
- `css/style.css` starts with the colours and fonts.
- `js/main.js` holds the interactions and animations. People who ask their device for reduced motion get a still version.

The contact form checks what is typed but does not send anything yet. To make it work, connect the submit handler in `js/main.js` to a form service.

## Publish

GitHub Pages serves the `main` branch from the root folder: Settings → Pages → Deploy from a branch → `main` / `(root)`.

## Credits

[GSAP](https://gsap.com) and [Lenis](https://lenis.darkroom.engineering) for motion. Host Grotesk stands in for the design's Roobert, and Space Mono for Roobert Mono; both are under the SIL Open Font License.
