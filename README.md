# www.oneiws.com

The OneIWS website. Azure Static Web Apps serves the `docs/` folder.

Pages: `/` (home), `/platform/`, `/one-ws-ai/`, `/product-tour/`, `/business-value/`, `/editions/`, `/security/`, `/about/`, `/book-a-demo/`, plus `/privacy.html`, `/terms.html` and the 404 page.

The design is the Figma prototype "OneIWS Website v5 · App look & feel". Each page is one or more screens:

| Page | Screens |
| --- | --- |
| Home | Overview (`hero`), Explore (`explore`) |
| Platform | The challenge (`challenge`), Ecosystem (`ecosystem`), Starting fresh (`fresh`), Decision intelligence (`di`) |
| One WS AI | Meet One WS AI (`meet`), Capabilities (`caps`) |
| Product Tour | Executive AI Command Center (`tour`) |
| Business Value | `value` |
| Editions | Deployment (`deploy`), Tailoring (`tailor`) |
| Security | `security` |
| About Us | `about` |
| Book a Demo | `demo` |

## Screen sizes

- **Laptops and monitors** (mouse or trackpad, window at least 1180 px wide and 600 px tall): the page is a 1440 × 900 stage scaled to fit the window, showing one screen at a time with Back and Next arrows, the dots in the footer line, the arrow keys or the mouse wheel. On short laptop windows the stage keeps a readable size (at least 82 %) and the page scrolls a little. On wide monitors the stage also grows sideways (up to 2200 design px), so the panel and its content fill the screen instead of leaving empty gutters.
- **Tablets and phones** (or narrower windows): the screens stack into one scrolling page. Grids reflow to the width, and the three fixed-size visuals (the hero mark, the challenge diagrams and the Command Center window) are zoomed to fit.
- The layout is chosen before the page first paints, and pages cross-fade when you change tabs (in browsers that support view transitions).
- Headlines type in when a screen appears. "Pause motion" in the footer line stops all animation, and reduced-motion settings are respected.

## Pictures

The Platform screens use the pictures from the Figma frame "Website pictures · export", saved in `docs/assets/img/v5/` as WebP: `team` (756 × 244), `areas` (600 × 200) and the seven Decision intelligence stages `di-simplify`, `di-connect`, `di-understand`, `di-predict`, `di-optimize`, `di-execute`, `di-learn` (320 × 240). The three Home step cards use `step-integrate` (572 × 312), `step-analyse` (531 × 312) and `step-decide` (572 × 312), from the Figma "Website pictures · export" copies of the card art; each sits on the right of its card and fades into the navy. To replace one, save the new picture under the same name and rebuild. If a picture is missing, the build draws a stand-in, so the site never links a missing file.

## Motion

The hero mark is drawn by `src/hero.py` from the Figma layers of "Hero visual · OneIWS mark (v19 motion)", with the Figma keyframes of its 3.6 s cycle: packets run down the three spokes into One WS AI, ripples travel with them, the orb thinks, and a decision flows out through the port to Workspace & workforce, which glows. The One WS AI step bar plays the Figma track light and step ripples (4 s cycle). The Home step cards play their Figma light layers on the same 3.6 s cycle as the hero: packets run into the Integrate hub, a scan line crosses the Analyse orb and lights the insight cards, and on Decide the options are weighed, the chosen card glows, the check lands and a pulse runs up the arrow. On One WS AI, each step has a "Behind the answer" card (the areas it reads from, the trail so far and who it acts for); its Live dot pings every 2 s and a highlight sweeps the four areas every 4 s, as in Figma.

## Layout

| Path | What it is |
| --- | --- |
| `docs/` | The published website. Everything here is public. |
| `docs/assets/js/config.js` | Site settings (contact email, verification service, demo service). The build never overwrites it. |
| `src/partials/` | The building blocks: head, navigation, footer line, footer, dialogs and one file per screen (see the table above). `{{icon:name}}`, `{{mark:...}}` and similar placeholders are filled by the build. |
| `src/site.css`, `src/site.js` | Styles and behaviour. Plain CSS and JavaScript, no frameworks. |
| `src/build.py` | Builds `docs/` from `src/`. The `PAGES` list sets each page's address, title, description and sections. Also writes the privacy, terms and 404 pages, the sitemap and `staticwebapp.config.json`. |
| `.github/workflows/azure-static-web-apps.yml` | Uploads `docs/` to Azure whenever it changes on `main`. |
| `src/mark/` | Generates the OneIWS mark (SVG). |
| `src/icons/` | Lucide icons used on the site. |

## Edit and build

```
python3 src/build.py
```

Python 3 only. Check the result through a local web server, for example `cd docs && python3 -m http.server 8765`, then open http://127.0.0.1:8765.

## Content rules

- Do not add statistics, percentages, guarantees, certifications or compliance claims that cannot be evidenced.
- Keep capability statuses current (Available, In pilot, Planned, Coming soon) and update the "Statuses as of" date when they change.
- Use sample data only.
- **Never commit product screenshots or the demo video to this repository.** The repository and the website are public. Product screens are shown only to verified visitors, through short-lived links from the verification service.

## Product tour access

The product screens and demo video are for verified visitors.

**Today (no verification service):** the access form opens the visitor's email app with their details filled in, addressed to the contact email in `config.js`. You reply with access.

**With a verification service:** set `accessApi` in `docs/assets/js/config.js` to its base URL. The page then switches to one-time codes sent to the business email, and a correct code unlocks the tour straight away. Before switching it on, update the privacy notice in `src/build.py` and rebuild.

The service must provide these endpoints. Requests and responses are JSON, and every request is sent with credentials, so the service must set CORS headers for `https://www.oneiws.com` with `Access-Control-Allow-Credentials: true`.

| Endpoint | Request | Success response |
| --- | --- | --- |
| `GET /session` | (cookie) | `{ ok: true, name, contact, channel, until, tour }`. Return `200` with `{ ok: false }` when there is no session. |
| `POST /start` | `{ name, title, company, size, email, mobile, channel: "email", consent: true }` | `{ ok: true, requestId, sentTo, expiresIn: 600, resendIn: 30 }` |
| `POST /returning` | `{ contact, channel: "email" }` (contact is the business email) | Same as `/start`. Respond the same way whether or not the contact is registered. |
| `POST /resend` | `{ requestId, channel }` | Same as `/start` |
| `POST /verify` | `{ requestId, code }` | `{ ok: true, name, contact, channel, until, tour, visitor }`, and set the session cookie |

Errors: `400` with `{ fields: { email: "message" } }` for invalid details; `400` with `{ error: "wrong_code", attemptsLeft }`; `410` or `{ error: "expired" }` for an expired code; `{ error: "locked" }` after too many wrong codes; `429` when rate-limited.

`tour` describes the screens and the video, all as short-lived signed HTTPS links:

```json
{
  "screens": {
    "cc":   { "src": "https://...", "full": "https://...", "alt": "...", "caption": "...", "ring": [10, 20, 30, 25] },
    "pp": {}, "fin": {}, "wf": {}, "ops": {}, "meet": {}, "rep": {}, "nav": {}
  },
  "video": { "src": "https://....mp4", "poster": "https://...", "captions": "https://....vtt", "transcript": "https://..." }
}
```

`ring` is an optional highlight box in percent of the screen (left, top, width, height). Video and captions are loaded with `crossorigin="anonymous"`, so the storage service needs CORS for them too.

Rules for the service: 6-digit codes valid for 10 minutes, stored only as a hash; 5 wrong entries per code; resend after 30 seconds; at most 3 codes per 15 minutes per email, phone number and IP address; bot protection before any code is sent; a signed, HTTP-only, secure cookie valid for 30 days; screens and video kept in private storage. If you add a bot challenge such as Cloudflare Turnstile, add its domains to the Content-Security-Policy in `src/build.py`.

## Book a Demo

Today the form opens the visitor's email app with the request filled in. To send requests to a service instead, set `demoApi` in `config.js` to a URL that accepts a JSON `POST` of `{ name, email, organization, title, area, date, message }` and returns `2xx`.

## Deployment

Hosting: Azure Static Web App `swa-oneiws-website-prod` (Free plan) in resource group `rg-oneiws-website-prod`.
Temporary address: https://yellow-sea-00aec530f.3.azurestaticapps.net

Every push to `main` that changes `docs/` runs the workflow in `.github/workflows/azure-static-web-apps.yml`. It uploads `docs/` as it is; Azure runs no build step.

One-time setup:

1. In the Azure portal, open `swa-oneiws-website-prod` → Overview → **Manage deployment token**, and copy the token.
2. In this repository on GitHub: Settings → Secrets and variables → Actions → **New repository secret**. Name: `AZURE_STATIC_WEB_APPS_API_TOKEN`. Value: the token.
3. Actions → **Deploy to Azure Static Web Apps** → **Run workflow**.

If the token is ever exposed, reset it in the same Azure screen and update the secret.

`docs/staticwebapp.config.json` is written by the build. It sets the security headers (including the Content-Security-Policy), caching and the 404 page. Change the policy in `src/build.py`, not in the generated file.

Custom domain (later): add `oneiws.com` and `www.oneiws.com` under the Static Web App's Custom domains, then add the DNS records Azure shows in Porkbun. Keep the email records (MX and TXT) as they are.

## Credits

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
