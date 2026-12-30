# MediaGroots site

The site is static HTML, CSS and JavaScript with no build step or dependencies. A small Cloudflare Worker (`worker/`) adds the admin portal at `/up` and sends the enquiry form.

The whole site is in `new-site/`: edit it there, and the host publishes that folder as it is. `index.html` holds every section; the other pages are generated from it. Link to pages without `.html` (`/about`), the address the host serves them at. `wrangler.jsonc` is the Cloudflare setup.

| Command | What it does |
| --- | --- |
| `npm run dev` | Preview `new-site/` at http://127.0.0.1:4173 |
| `npx wrangler dev` | Preview with the Worker too (the portal itself needs the sign-in below) |
| `npm run pages` | Rebuild the other pages, SEO tags, sitemap and `?v=` versions. Run after editing `index.html`, a script or the stylesheet |
| `npm run check` | Check `new-site/` for missing files, broken anchors, missing SEO tags and stale versions. Netlify runs this as `npm run build` and stops the deploy if it fails |

## Admin portal (`/up`)

Signed-in admins add, edit, reorder, hide and delete projects and client logos there; changes are live at once. Projects and logos are kept in Cloudflare D1, uploaded pictures in Workers KV (1 GB free). The first deploy creates both. The projects and logos in `index.html` are only the starting set: once the portal has been opened, the saved ones replace them, and they still show if the database cannot be reached.

### Setting it up, once, in the Cloudflare dashboard

Until this is done the site works as before: `/up` says it is not set up, and "Send by email" opens the visitor's email app.

Do all of it in the Cloudflare account that has the domain `mediagroots.com`. Two accounts build this repository, each with its own `mg-marketing` Worker and its own production branch (Settings > Build > Branch control); the site goes live from that account's branch.

1. **Sign-in.** Zero Trust > Access controls > Applications > Create new application > Self-hosted and private > Add public hostname: domain `mediagroots.com`, path `up`. Add a policy with the action **Allow** and the rule **Emails**, listing each admin's address. Never use "Everyone" here: whoever passes this policy can edit the site. To sign in with a code sent by email, first add **One-time PIN** under Zero Trust > Integrations > Identity providers.
2. **Email.** Compute > Email Service > Email Routing > Destination addresses: add `mediagroots@gmail.com` and press the link in the email Cloudflare sends. (A different inbox: change `ENQUIRY_TO` in `wrangler.jsonc`.) The domain already uses Email Routing, which is enough for this. If the Worker's log still says the sender domain is not available, add the domain under Email Sending as well.
3. **Bots.** Turnstile > Add widget, hostname `mediagroots.com`. It gives a site key and a secret key.
4. **Settings.** Workers & Pages > mg-marketing > Settings > Variables and Secrets. Add these, then deploy:

| Name | Type | Value |
| --- | --- | --- |
| `ACCESS_TEAM` | Text | The Zero Trust team name (the part before `.cloudflareaccess.com`) |
| `ACCESS_AUD` | Text | The Application Audience (AUD) Tag, under the Access application's Additional settings |
| `TURNSTILE_SITEKEY` | Text | The widget's site key |
| `TURNSTILE_SECRET` | Secret | The widget's secret key |
