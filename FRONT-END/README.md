# MediaGroots site

The site is static HTML, CSS and JavaScript with no build step or dependencies.

The whole site is in `new-site/`: edit it there, and the host publishes that folder as it is. `index.html` holds every section; the other pages are generated from it. Link to pages without `.html` (`/about`), the address the host serves them at. `wrangler.jsonc` is the Cloudflare setup.

| Command | What it does |
| --- | --- |
| `npm run dev` | Preview `new-site/` at http://127.0.0.1:4173 |
| `npm run pages` | Rebuild the other pages, SEO tags, sitemap and `?v=` versions. Run after editing `index.html`, a script or the stylesheet |
| `npm run check` | Check `new-site/` for missing files, broken anchors, missing SEO tags and stale versions. Netlify runs this as `npm run build` and stops the deploy if it fails |
