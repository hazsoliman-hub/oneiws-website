# www.oneiws.com

The OneIWS website. Azure Static Web Apps serves the `docs/` folder.

Pages: `/` (home); `/platform/` with `connected-ecosystem/`, `start-fresh/` and `decision-intelligence/`; `/one-ws-ai/` with `capabilities/` and `ai-agents-team/`; `/product-tour/`; `/business-value/`; `/editions/` with `tailoring/`; `/security/`; `/about/`; `/book-a-demo/`; plus `/privacy.html`, `/terms.html` and the 404 page.

The design is the Figma prototype "OneIWS Website V9" (modelled on core42.ai, with the Mist palette).

## Temporary pre-launch mode

Production currently serves the branded pre-launch page. The complete website source and all product pages are retained. The temporary page uses the existing V9 logo, animated hero mark, and brand fonts. Marketing page URLs redirect to the pre-launch page; the existing API, visitor administration, and legal pages are retained. The repository is public, so this is not an access-control or confidentiality boundary.

To restore the full website, delete `src/prelaunch.enabled`, run `python3 src/build.py`, and commit the resulting `docs/` changes to main. The existing Azure workflow deploys them. Do not change DNS, email or the separate demo environment.

## Screen sizes

The pages are ordinary scrolling pages that reflow from small phones (320 px) to large monitors. Type and spacing scale with the window, and on screens wider than 1200 px the whole layout grows a little with the width, so a 2560 px monitor shows the same composition as a laptop, only larger. Grids drop to two columns and then one; the team tabs, the area list of the product tour and the card rows become horizontal swipes on phones; the Explore panels stack. Motion stops for visitors who ask their system for reduced motion.

## Pictures

The V9 pictures (Canva art from the Figma file) are in `docs/assets/img/v9/` as WebP at two widths each, listed in `src/images.json`. To replace them, export each picture as PNG strips named `<name>-00.png`, `<name>-01.png`, ... into a folder and run `python3 src/images.py <folder>` (needs Pillow), then rebuild. A missing picture is drawn as a dark stand-in, so the site never links a missing file. The Inside OneIWS cards, the Start fresh areas card and the Decision intelligence stages reuse pictures from `docs/assets/img/v5/`. The phone on the home page (Mobile companion) is a drawing in `docs/assets/img/mobile/`: the app's Home screen redrawn from the Figma design with a sample name and sample figures, not a screenshot; its two charts are separate files so the page can keep their tilt.

## Product tour

The Executive AI Command Center is public: `src/tour.js` draws it and plays how One WS AI supports the decision in four steps (Ask, Analyse, Recommend, Decide), with numbered marks on the screen for each finding, the recommendation, the approval and the follow-up actions. The other seven areas open after the visitor confirms the code (see below). Their content is **not in this repository**: it is the file `walkthroughs.json` in the private `tour` container, which verified visitors receive as a link valid for 3 hours. Until that file is uploaded, verified visitors see the screen pictures from the same container.

## Layout

| Path | What it is |
| --- | --- |
| `docs/` | The published website. Everything here is public. |
| `docs/assets/js/config.js` | Site settings (contact email, verification service, demo service). The build never overwrites it. |
| `src/layout/` | The parts every page shares: head, header, menu, footer, dialogs (sign in, product tour access, enlarged screen, video). |
| `src/pages/` | One file per page. `{{icon:name}}`, `{{pic:name|alt|sizes}}` and similar placeholders are filled by the build. |
| `src/site.css`, `src/site.js`, `src/tour.js` | Styles and behaviour. Plain CSS and JavaScript, no frameworks. `tour.js` loads only on the product tour. |
| `src/build.py` | Builds `docs/` from `src/`. The `PAGES` list sets each page's address, title, header and next-page link. Also writes the sitemap, the web manifest and `staticwebapp.config.json`. |
| `src/mark/` | The logo mark (V9). |
| `src/hero/` | The home hero, generated from the Figma file "OneIWS Website V9": `hero.html` (data wave, mark as stacked layers, One WS AI label), `earth.html` (the moving world) and `home.css` (layer placement and Figma's keyframes, 81 s loop, ids are Figma node ids; loaded on the home page only). The still layers are in `docs/assets/img/v9/hm/`. With reduced motion the hero holds its first frame. |
| `src/images.py`, `src/images.json` | Prepares the pictures (see above). |
| `src/icons/` | Lucide icons used on the site. |
| `.github/workflows/azure-static-web-apps.yml` | Uploads `docs/` and `api/` to the live site whenever they change on `main`. |
| `.github/workflows/preview.yml` | Uploads the `v9` branch to the preview address (see Deployment). |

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
- The one public film is `docs/assets/video/why-oneiws-v3.mp4`, the "OneIWS in 90 seconds" card on the home page. It plays without registration. To replace it, add the new file under a new name (browsers keep the old one for a week), update `data-film` in `src/pages/home.html`, delete the old file and rebuild.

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

4. **Walkthroughs, screens and video.** Upload to the `tour` container (Storage browser, or `STORAGE_CONNECTION=... node api/dev/upload.js <folder>`): `walkthroughs.json` (the seven animated areas), and as a fallback `pp`, `fin`, `wf`, `ops`, `meet`, `rep`, `nav` as `.webp`/`.png`/`.jpg` (optional larger copies named `pp-full.webp` and so on), and `video.mp4` with optional `video-poster.webp`, `video.vtt` and `transcript.pdf`. Captions and alt text can be set in an optional `tour.json` (see `api/src/lib/media.js`). These files never go in this repository.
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

**Preview.** Every push to the `v9` branch runs `.github/workflows/preview.yml`, which uploads the same way to the named environment `preview` of the same Static Web App: https://yellow-sea-00aec530f-preview.3.azurestaticapps.net. The live site is not touched. The product tour service settings are not copied to the preview, so there the forms open the visitor's email app. To publish, merge `v9` into `main`.

One-time setup:

1. In the Azure portal, open `swa-oneiws-website-prod` → Overview → **Manage deployment token**, and copy the token.
2. In this repository on GitHub: Settings → Secrets and variables → Actions → **New repository secret**. Name: `AZURE_STATIC_WEB_APPS_API_TOKEN`. Value: the token.
3. Actions → **Deploy to Azure Static Web Apps** → **Run workflow**.

If the token is ever exposed, reset it in the same Azure screen and update the secret.

`docs/staticwebapp.config.json` is written by the build. It sets the security headers (including the Content-Security-Policy), caching and the 404 page. Change the policy in `src/build.py`, not in the generated file.

Custom domain (later): add `oneiws.com` and `www.oneiws.com` under the Static Web App's Custom domains, then add the DNS records Azure shows in Porkbun. Keep the email records (MX and TXT) as they are.

## Credits

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
