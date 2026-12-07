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

## Product tour access and the visitor report

The product screens and the demo video are for verified visitors. The journey is:

1. **Your details**: name, job title, company, business email and mobile (company size optional), and consent.
2. **Send my code**: the service emails a 6-digit code to the business email and emails you a notification with the visitor's details.
3. **Verify**: a correct code unlocks the seven areas and the demo video on that device for 30 days.
4. **Explore**: what the visitor opens, for how long, enlarged screens, video progress and possible screenshots are recorded for your report.

The service is the site's own API (`api/`, Azure Functions run by the Static Web App, same address `/api/`). The website asks `/api/health` whether it is configured. **Until it is, nothing changes: the forms keep opening the visitor's email app.** Once the settings below exist, the site switches to codes by itself, and Book a Demo requests go to the service too.

### Set it up (once)

1. **Email sending.** In the Azure portal, create an *Email Communication Service* and add an *Azure managed domain* (no DNS changes needed; it sends from an address like `DoNotReply@xxxxxxxx.azurecomm.net`). Create a *Communication Services* resource and connect the domain to it (Email > Domains > Connect domain). A custom sender on oneiws.com is possible later but needs DNS records.
2. **Storage.** Create a *Storage account* (Standard, LRS, a nearby region such as UAE North). Keep blob anonymous access off. The service creates its tables and the private `tour` container by itself.
3. **Settings.** In the Static Web App > Settings > Environment variables (Production), add the first three (the rest are optional):

| Name | Value |
| --- | --- |
| `STORAGE_CONNECTION` | the storage account's connection string (Security + networking > Access keys) |
| `ACS_EMAIL_CONNECTION` | the Communication Services connection string (Settings > Keys) |
| `MAIL_FROM` | the sender address of the managed domain (Email > Domains > the domain > MailFrom addresses) |
| `SESSION_SECRET` | optional: 40+ random characters that sign cookies and report links. Without it, a key is derived from the storage connection string (rotating the storage key then signs visitors out, which is harmless) |
| `REPORT_TO` | where notifications and reports go (default `hazem.hassan@oneiws.com`) |
| `SITE_URL` | `https://www.oneiws.com` once the custom domain points to this site. Until then, email links use the address the site is reached on |
| `ALLOW_FREE_EMAIL` | optional, `true` to accept Gmail, Outlook.com and similar addresses (rejected by default) |

4. **Screens and video.** Upload to the `tour` container (Storage browser, or `STORAGE_CONNECTION=... node api/dev/upload.js <folder>`): `pp`, `fin`, `wf`, `ops`, `meet`, `rep`, `nav` as `.webp`/`.png`/`.jpg` (optional larger copies named `pp-full.webp` and so on), and `video.mp4` with optional `video-poster.webp`, `video.vtt` and `transcript.pdf`. Captions and alt text can be set in an optional `tour.json` (see `api/src/lib/media.js`). These files never go in this repository.
5. Open `/api/health`: `"ready": true` means it is live. Then try the form with your own email.

### What you receive

- **For each request**, when the visitor presses *Send my code*: their details, where they started, and Email / Call / Full report buttons. Replying goes to the visitor. (One email per visitor per 12 hours.)
- **For each Book a Demo request**: the request, plus their tour activity if they registered.
- **Every Monday at 09:00 Dubai time**: last week's report, sent by the *Weekly visitor report* workflow. Note that GitHub pauses scheduled workflows after 60 days without commits; re-enable it under Actions if that happens.
- **The full report** at `/visitors/`, opened from the link in any of these emails (valid 14 days; the page can email you a fresh link). It lists every visitor with interest level, and for each one: contact details, consent, visits, time per area and per enlarged screen, video progress, possible screenshots, the demo request and a step-by-step timeline of each visit. The page is not linked anywhere and not indexed.

Interest: **High** = asked for a demo, or came back and either opened 5+ areas or watched half the video; **Medium** = opened 3+ areas or watched a quarter of the video; **Low** = everyone else. Viewing time counts only while the tour is on screen and the visitor was active in the last 2 minutes. Possible screenshots are the screenshot keys, printing, copying or right-clicking a screen on a computer; phone screenshots and some snipping tools can't be detected, so each verified visitor's name and email are shown faintly across the screens.

### Safeguards

Codes are 6 digits, valid 10 minutes, stored only as a keyed hash, 5 wrong entries per code, resend after 30 seconds, at most 3 codes per 15 minutes per email and 10 per IP address. A hidden field and a minimum fill time stop simple bots. The session is a signed, HTTP-only, secure cookie for 30 days. Screens and video are served as read-only links that expire after 3 hours. Requests that change anything must come from the site's own address. Nothing is recorded before a visitor confirms the code and agrees to the consent statement; the privacy notice describes it.

### Endpoints

All JSON under `/api/`. `GET /health`; `POST /start` `{ name, title, company, size, email, mobile, consent, website, ft, from }`; `POST /returning` `{ contact }`; `POST /resend` `{ requestId }`; `POST /verify` `{ requestId, code }` (sets the cookie); `GET /session`; `POST /track` `{ v, e: [...] }`; `POST /demo`; and for the report (header `x-oiws-key` from the email link) `GET /visitors?days=`, `GET /visitors/{id}`, `POST /report/send`; plus `POST /report/link` and `POST /report/tick` (both only ever email `REPORT_TO`).

### Test it locally

```
cd api && npm install
npx azurite --silent --location /tmp/azurite &          # storage emulator
STORAGE_CONNECTION=UseDevelopmentStorage=true SESSION_SECRET=<40 characters> MAIL_OUTBOX=dev/outbox \
  SITE_URL=http://localhost:8790 SITE_ORIGINS=http://localhost:8790 node dev/server.js 8790
```

Emails are written to `api/dev/outbox/` instead of being sent. Use placeholder images for the screens.

## Book a Demo

Until the product tour service is configured, the form opens the visitor's email app with the request filled in. Once `/api/health` reports ready, requests go to `/api/demo`, which emails you the request (with the visitor's tour activity if they registered) and marks it in the report. To use a different service, set `demoApi` in `config.js` to a URL that accepts a JSON `POST` of `{ name, email, organization, title, area, date, message }` and returns `2xx`.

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
