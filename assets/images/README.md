# assets/images

This folder is intentionally empty.

The Mini-Me avatar is built entirely from inline SVG + CSS (see
`js/avatar.js`), per the project's "no image assets" design constraint.

To upgrade to illustrated sprites later:
1. Add your images here, e.g. `mini-me-idle.png`, `mini-me-hug.png`, etc.
2. In `js/avatar.js`, replace the contents of `Avatar._buildSVG()` with an
   `<img>`/`<picture>` pointing at `assets/images/mini-me-${this.state}.png`.
3. Keep the `data-state` attribute on the root `.avatar` element — scenes
   and CSS animations key off it, so no other code needs to change.
