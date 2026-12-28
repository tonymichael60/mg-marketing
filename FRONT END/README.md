# MediaGroots site

The site is static HTML, CSS and JavaScript with no build step or dependencies.

- `new-site/` is the source. Edit here. `index.html` holds every section; the other pages are generated from it.
- `dist/` is what Netlify serves. It is a copy of `new-site/`, made with `npm run sync` when the work is ready to go live. Do not edit it.

| Command | What it does |
| --- | --- |
| `npm run dev` | Preview `new-site/` at http://127.0.0.1:4173 |
| `npm start` | Preview `dist/`, the live version, at the same address |
| `npm run pages` | Rebuild the other pages, SEO tags, sitemap and `?v=` versions. Run after editing `index.html`, a script or the stylesheet |
| `npm run sync` | Check `new-site/`, then make `dist/` an exact copy of it |
| `npm run check` | Check `new-site/` for missing files, broken anchors, missing SEO tags and stale versions |

The rest of this file is about the earlier Framer capture, which is no longer served. Its captured files are not in `dist/` any more, so `npm run check:framer` fails, and the customisation files (`scripts/site-*`) have been removed; both are in git history.

# MediaGroots replica (earlier version)

This is a captured, working copy of the supplied public Framer website, checked against the 12 October 2026 screen recording. It preserves the original markup, CSS, fonts, images, compiled React/Framer components, animation settings, and project CMS records. It is not the editable native Framer project.

## Preview locally

No dependency installation or build is needed. `npm run check:framer` validates the captured files.

## Included

- Home page and all four project detail pages.
- Original responsive layouts, scroll reveals, navigation scrolling, page wipe transitions, hover effects, and animated illustrations.
- Service accordions, process controls, work links, statistics and testimonial slideshows, FAQs, and the original contact form controls.
- Original text, including placeholders, social destinations, pricing link behavior, and contact details.

The “Made in Framer” badge is hidden on every page, as requested. Recapture reapplies this customization automatically.

The contact form retains the original Framer configuration. Message delivery is not verified; the supplied recording shows “Something went wrong.” No form submissions were made during validation. The informational AI service descriptions and case studies are preserved; the website itself does not supply separate working AI applications for those services.

`capture-manifest.json` records the original page and asset sources. The files in `scripts/` support recapture, local serving, and asset address configuration. Compiled Framer runtime warnings also occur on the original site; its component behavior was retained.
