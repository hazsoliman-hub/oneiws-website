"""Build www.oneiws.com (design: Figma "OneIWS Website V9") into ../docs, which Azure Static Web Apps serves.

    python3 src/build.py

Needs Python 3 only. Pages are in src/pages, the shared layout in src/layout, styles in src/site.css and
behaviour in src/site.js (every page) and src/tour.js (the product tour). Icons come from src/icons (Lucide,
ISC licence). Pictures are prepared by src/images.py; until a picture exists the page shows a drawn
stand-in, so the site never links a missing file.
docs/assets/js/config.js holds the site settings and is never overwritten by this script.
"""
import datetime, html, json, math, os, re, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "docs")
ICON_DIR = os.path.join(HERE, "icons")
LUCIDE = os.environ.get("LUCIDE_DIR", "/home/claude/tools/node_modules/lucide-static/icons")

PHONE = "+971 56 790 5905"
TEL = "+971567905905"
SALES = "sales@oneiws.com"
SUPPORT = "support@oneiws.com"
FOUNDER_EMAIL = "hazem.soliman@oneiws.com"
FOUNDER_LINKEDIN = "https://www.linkedin.com/in/hazem-soliman-mba-7a29a135/"
TODAY = datetime.date(2026, 12, 9)
VERSION = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d%H%M")
SITE = "https://www.oneiws.com"

CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; "
       "media-src 'self' https:; font-src 'self'; connect-src 'self' https:; form-action 'self' mailto:; base-uri 'self'; "
       "object-src 'none'; upgrade-insecure-requests")


# ------------------------------------------------------------------ icons
_icons = {}


def icon_inner(name):
    if name not in _icons:
        p = os.path.join(ICON_DIR, name + ".svg")
        if not os.path.exists(p):
            src = os.path.join(LUCIDE, name + ".svg")
            if not os.path.exists(src):
                raise SystemExit(f"Icon '{name}' is missing: copy {name}.svg from the lucide-static package into src/icons")
            shutil.copy(src, p)
        s = open(p).read()
        inner = s[s.index(">", s.index("<svg")) + 1:s.rindex("</svg>")]
        _icons[name] = re.sub(r"\s*\n\s*", "", inner).replace(" />", "/>").strip()
    return _icons[name]


def icon(name, cls="i"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{icon_inner(name)}</svg>'


# ------------------------------------------------------------------ the OneIWS mark
V9_MARK = open(os.path.join(HERE, "mark", "v9-mark.svg")).read()
V9_MARK = re.sub(r"\s*\n\s*", "", V9_MARK[V9_MARK.index(">", V9_MARK.index("<svg")) + 1:V9_MARK.rindex("</svg>")])


def svg_mark(u, cls="mark"):
    """The V9 logo mark (Figma 'Logo / OneIWS' › Mark), with ids made unique for each copy on a page."""
    return (f'<svg class="{cls}" viewBox="0 0 38 38" fill="none" aria-hidden="true" focusable="false">'
            + V9_MARK.replace("_163_3163", "-" + u) + '</svg>')


def logo(u, home=True):
    inner = svg_mark(u) + '<span class="wordmark" aria-hidden="true"><span class="w1">One</span><span class="w2">IWS</span></span>'
    return f'<a class="logo" href="/" aria-label="OneIWS home">{inner}</a>' if home else f'<span class="logo">{inner}</span>'




def hero_visual():
    """Figma 'Hero visual' (15:6348): the data wave, the mark as stacked layers and the One WS AI label. Generated from the
    Figma file into src/hero/hero.html; its motion is in src/hero/home.css."""
    return read("hero", "hero.html").strip()


# ------------------------------------------------------------------ pictures
IMG_DIR = os.path.join(OUT, "assets", "img", "v9")
MANIFEST = os.path.join(HERE, "images.json")
IMAGES = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
MISSING = set()


def pic(name, alt="", sizes="100vw", cls="", eager=False, pos=None):
    """<img> with a WebP srcset from src/images.json, or a drawn stand-in while the picture is missing."""
    m = IMAGES.get(name)
    files = [w for w in (m or {}).get("widths", []) if os.path.exists(os.path.join(IMG_DIR, f"{name}-{w}.webp"))]
    style = f' style="object-position:{pos}"' if pos else ""
    if not files:
        MISSING.add(name)
        a = f'role="img" aria-label="{html.escape(alt)}"' if alt else 'aria-hidden="true"'
        return f'<span class="pic-ph pic-ph-{name} {cls}" {a}></span>'
    files.sort()
    srcset = ", ".join(f"/assets/img/v9/{name}-{w}.webp {w}w" for w in files)
    w = files[-1]
    h = round(w * m["h"] / m["w"])
    mid = next((x for x in files if x >= 1200), files[-1])
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img class="{cls}" src="/assets/img/v9/{name}-{mid}.webp" srcset="{srcset}" sizes="{sizes}" width="{w}" height="{h}" '
            f'alt="{html.escape(alt)}" decoding="async" {load}{style}>')


def old_pic(path, w, h, alt="", cls=""):
    """Pictures already in the site (v5 folder)."""
    if not os.path.exists(os.path.join(OUT, path.lstrip("/"))):
        MISSING.add(path)
        return f'<span class="pic-ph {cls}" aria-hidden="true"></span>'
    return f'<img class="{cls}" src="{path}" width="{w}" height="{h}" alt="{html.escape(alt)}" loading="lazy" decoding="async">'


# ------------------------------------------------------------------ site map
NAV = [
    ("Platform", "/platform/", [("The challenge", "/platform/"), ("Connected ecosystem", "/platform/connected-ecosystem/"),
                               ("Start fresh", "/platform/start-fresh/"), ("Decision intelligence", "/platform/decision-intelligence/")]),
    ("One WS AI", "/one-ws-ai/", [("Meet One WS AI", "/one-ws-ai/"), ("Capabilities", "/one-ws-ai/capabilities/"), ("AI Agents Team", "/one-ws-ai/ai-agents-team/")]),
    ("Product Tour", "/product-tour/", []),
    ("Business Value", "/business-value/", []),
    ("Editions", "/editions/", [("Deployment", "/editions/"), ("Tailoring", "/editions/tailoring/")]),
    ("Security", "/security/", []),
    ("About OneIWS", "/about/", []),
]
TABS = {u: subs for _, u, subs in NAV if subs}

DEMO = "/book-a-demo/#demo"
P_HDR = "Platform"
PAGES = [
    dict(slug="", file="home", title="OneIWS · AI-powered intelligent digital workspace", bare=True,
         desc="Connect your people, processes, systems and data in one intelligent digital workspace. OneIWS turns fragmented information into actionable insights and accelerates decisions with One WS AI."),
    dict(slug="platform", file="platform-challenge", title="The challenge · Platform · OneIWS", img="card-platform", group="/platform/", tab=0,
         crumb="Platform", sub="01 · The challenge", h1=("Your systems are connected.", "Your decisions still wait."),
         intro="Many organizations have already integrated their ERP, CRM and other tools. Data moves between them, yet decisions still depend on reports, follow-ups and meetings. OneIWS turns connected data into context and decisions, in one workspace.",
         desc="Your systems are connected, yet decisions still wait. OneIWS turns connected data into context and decisions, in one workspace.",
         next=("Next in Platform", "02 · Connected ecosystem", "/platform/connected-ecosystem/")),
    dict(slug="platform/connected-ecosystem", file="platform-ecosystem", title="Connected ecosystem · Platform · OneIWS", img="card-platform", group="/platform/", tab=1,
         crumb="Platform", sub="02 · Connected ecosystem", h1=("Connect the systems you have,", "or start without them."),
         intro="OneIWS is designed to complement the systems you have already invested in. If you don't have them yet, it gives you the essentials from day one.",
         desc="OneIWS complements the systems you already run, and gives you the essentials from day one if you don't have them yet.",
         next=("Next in Platform", "03 · Start fresh", "/platform/start-fresh/")),
    dict(slug="platform/start-fresh", file="platform-fresh", title="Start fresh · Platform · OneIWS", img="card-platform", group="/platform/", tab=2,
         crumb="Platform", sub="03 · For small and medium businesses", h1=("No PPM, ERP, CRM or Jira yet?", "Start with one workspace."),
         intro="The essentials in one intelligent workspace, including team chat, meetings and planners, with One WS AI built in.",
         desc="No PPM, ERP, CRM or Jira yet? Start with one intelligent workspace, with team chat, meetings, planners and One WS AI built in.",
         next=("Next in Platform", "04 · Decision intelligence", "/platform/decision-intelligence/")),
    dict(slug="platform/decision-intelligence", file="platform-di", title="Decision intelligence · Platform · OneIWS", img="card-platform", group="/platform/", tab=3,
         crumb="Platform", sub="04 · Decision intelligence", h1=("Decision intelligence.", "A core pillar, not another module."),
         intro="Decision intelligence runs through the whole product, from simplifying everyday work to learning from measured outcomes. The first three stages work from day one; the next four work through your AI team and sharpen as your data grows.",
         desc="Decision intelligence runs through the whole product: seven stages, from simplifying everyday work to learning from measured outcomes.",
         next=("Next in OneIWS", "One WS AI · Beyond conversation", "/one-ws-ai/")),
    dict(slug="one-ws-ai", file="ai-meet", title="Meet One WS AI · OneIWS", img="card-ai", group="/one-ws-ai/", tab=0,
         crumb="One WS AI", sub="01 · Meet One WS AI", h1=("Beyond conversation.", "Intelligence that understands your organization and helps you act."),
         intro="One WS AI works across every area of the workspace. It answers in context, prepares the work and acts only with the right person's authorization.",
         desc="One WS AI answers in context, prepares the work and acts only with the right person's authorization.",
         next=("Next in One WS AI", "02 · Capabilities", "/one-ws-ai/capabilities/")),
    dict(slug="one-ws-ai/capabilities", file="ai-caps", title="Capabilities · One WS AI · OneIWS", img="card-ai", group="/one-ws-ai/", tab=1,
         crumb="One WS AI", sub="02 · Capabilities", h1=("What One WS AI can do.", "Each capability shows where it stands today."),
         intro="From answering in context to acting with authorization: every capability below is marked as available in the product, in pilot with users, or planned on the roadmap.",
         desc="What One WS AI can do, and where each capability stands today: available, in pilot or planned.",
         next=("Next in One WS AI", "03 · AI Agents Team", "/one-ws-ai/ai-agents-team/")),
    dict(slug="one-ws-ai/ai-agents-team", file="ai-team", title="AI Agents Team · One WS AI · OneIWS", img="card-ai", group="/one-ws-ai/", tab=2,
         crumb="One WS AI", sub="03 · AI Agents Team", h1=("Meet your AI Agents Team.", "An AI Director and five specialists at work."),
         intro="Each AI specialist looks after one area of your workspace and follows up with the people who own the work. The AI Director brings it together for your leadership, while AI Assurance and AI Security check the team independently. One WS AI stays your main assistant.",
         desc="An AI Director and five AI specialists follow up on the work and report to your leadership, while AI Assurance and AI Security check the team independently.",
         next=("Next", "Product Tour · See the workspace at work", "/product-tour/")),
    dict(slug="product-tour", file="tour", title="Product Tour · OneIWS", img="card-tour", scripts=["tour"],
         crumb="Product Tour", h1=("See the workspace", "at work."),
         intro="Explore the Executive AI Command Center now. Register once to unlock the other seven areas. Sample data only.",
         desc="Explore the Executive AI Command Center now. Register once to unlock the other seven areas. Sample data only.",
         next=("Next", "Business Value · Measurable outcomes", "/business-value/")),
    dict(slug="business-value", file="value", title="Business Value · OneIWS", img="card-value",
         crumb="Business Value", h1=("Less fragmentation. More intelligence.", "Better decisions."),
         intro="What changes when every team works from one intelligent workspace.",
         desc="Less fragmentation. More intelligence. Better decisions. What changes when every team works from one intelligent workspace.",
         next=("Next", "Editions · Your workspace. Your name. Your data.", "/editions/")),
    dict(slug="editions", file="editions-deploy", title="Deployment · Editions · OneIWS", img="card-editions", group="/editions/", tab=0,
         crumb="Editions", sub="01 · Deployment", h1=("Your workspace. Your name.", "Your data."),
         intro="Every organization gets its own edition of OneIWS, with its own name, branding, modules and data, on a separate deployment and database.",
         desc="Every organization gets its own edition of OneIWS, hosted by OneIWS on Microsoft Azure or on your own infrastructure.",
         next=("Next in Editions", "02 · Tailoring", "/editions/tailoring/")),
    dict(slug="editions/tailoring", file="editions-tailor", title="Tailoring · Editions · OneIWS", img="card-editions", group="/editions/", tab=1,
         crumb="Editions", sub="02 · Tailoring", h1=("Tailored to", "how you work."),
         intro="Your edition is configured around your organization, and delivered with your team, step by step.",
         desc="Your OneIWS edition is configured around your organization and delivered with your team, step by step.",
         next=("Next", "Security · Built into the workspace", "/security/")),
    dict(slug="security", file="security", title="Security and trust · OneIWS", img="card-security",
         crumb="Security &amp; trust", h1=("Security and trust,", "built into the workspace."),
         intro="How OneIWS protects access, data and decisions. We walk your security team through the details for your deployment.",
         desc="How OneIWS protects access, data and decisions, on Azure or on-premises, confirmed for each deployment.",
         next=("Next", "About OneIWS · Meet the founder", "/about/")),
    dict(slug="about", file="about", title="About OneIWS", img="about",
         crumb="About OneIWS", h1=("Simplifies Work. Connects People and Processes.", "Accelerates Intelligent Decisions."),
         intro="OneIWS is a technology business with a long-term vision: adaptable digital workspaces with embedded artificial intelligence, so every organization can work as one.",
         desc="OneIWS simplifies work, connects people and processes, and accelerates intelligent decisions. Our vision, our mission and our founder.",
         next=("Continue exploring", "Back to Home · See how it all fits together", "/")),
    dict(slug="book-a-demo", file="demo", title="Book a Demo · OneIWS", img="cta-team",
         crumb="Book a Demo", h1=("See OneIWS with", "your own workflows."),
         intro="Tell us what you'd like to explore, and we'll tailor the walkthrough to your organization.",
         desc="See OneIWS with your own workflows. Tell us what you'd like to explore, and we'll tailor the walkthrough to your organization.",
         next=("Explore first", "Product Tour · See the workspace at work", "/product-tour/")),
    dict(slug="privacy", out="privacy.html", file="privacy", title="Privacy notice · OneIWS", img="about",
         crumb="Privacy notice", h1=("How we handle", "your information."),
         intro="This notice explains what OneIWS does with the information you share through www.oneiws.com.",
         desc="How OneIWS handles the information you share through www.oneiws.com.",
         next=("Continue exploring", "Back to Home · See how it all fits together", "/")),
    dict(slug="terms", out="terms.html", file="terms", title="Terms of use · OneIWS", img="about",
         crumb="Terms of use", h1=("Using this", "website."),
         intro="These terms apply to www.oneiws.com. By using the website, you agree to them.",
         desc="The terms for using www.oneiws.com.",
         next=("Continue exploring", "Back to Home · See how it all fits together", "/")),
    dict(slug="404", out="404.html", file="404", title="Page not found · OneIWS", img="about", noindex=True,
         crumb="Error 404", h1=("This page isn't here.", "Let's get you back on track."),
         intro="The link may be old, or the page may have moved. Try one of these instead.",
         desc="This page does not exist.",
         next=("Start again", "Back to Home", "/")),
]

JSONLD = ('<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"OneIWS","url":"' + SITE + '/",'
          '"logo":"' + SITE + '/icon-512.png","slogan":"One Connected Workspace.","description":"AI-powered intelligent digital workspace",'
          '"email":"' + SALES + '","telephone":"' + TEL + '","founder":{"@type":"Person","name":"Hazem Soliman","jobTitle":"Founder and CEO"}}</script>')


def read(*p):
    return open(os.path.join(HERE, *p)).read()


def page_header(p):
    """The dark page header: photo on the right, breadcrumb, two-line heading, intro and (for multi-part pages) tabs."""
    crumb = f'<span class="crumb-a">{p["crumb"]}</span>' + (f'<span class="crumb-s" aria-hidden="true">/</span><span>{p["sub"]}</span>' if p.get("sub") else "")
    tabs = ""
    if p.get("group"):
        items = TABS[p["group"]]
        tabs = '<nav class="ph-tabs" aria-label="' + html.escape(p["crumb"]) + ' sections"><div class="wrap ph-tabs-in">' + "".join(
            f'<a class="ph-tab" href="{u}"' + (' aria-current="page"' if k == p["tab"] else "") + f'><span class="n">0{k + 1}</span><span>{t}</span></a>'
            for k, (t, u) in enumerate(items)) + "</div></nav>"
    a, b = p["h1"]
    return (f'<header class="ph{" has-tabs" if tabs else ""}" id="top-section">'
            f'<div class="ph-bg" aria-hidden="true">{pic(p["img"], "", "(max-width: 900px) 100vw, 70vw", "ph-img", eager=True)}</div>'
            f'<div class="wrap ph-in"><p class="eyebrow crumb">{crumb}</p>'
            f'<h1 class="h-page"><span class="l1">{a}</span> <span class="l2">{b}</span></h1>'
            f'<p class="ph-intro">{p["intro"]}</p></div>{tabs}</header>')


def next_band(p):
    if not p.get("next"):
        return ""
    e, t, u = p["next"]
    return (f'<section class="next-band" aria-label="{html.escape(e)}"><div class="wrap"><a class="nb-link" href="{u}">'
            f'<span class="eyebrow">{e}</span><span class="nb-row"><span class="nb-t">{t}</span><span class="nb-go" aria-hidden="true">{icon("arrow-right")}</span></span></a></div></section>')


def nav_current(text, p):
    """Marks the menu and footer links to the current page, and the menu section it belongs to."""
    url = "/" + p["out"] if p.get("out") else "/" + (p["slug"] + "/" if p["slug"] else "")
    sec = p.get("group") or url
    def mark(m):
        tag, href = m.group(0), m.group(1)
        if href == url:
            tag = tag.replace(">", ' aria-current="page">', 1)
        if 'data-sec' in tag and href == sec and url != "/":
            tag = tag.replace('class="', 'class="on ', 1)
        return tag
    return re.sub(r'<a [^>]*href="([^"#]+)"[^>]*data-nav[^>]*>', mark, text)


def fill(t, p):
    slug = p["slug"]
    url = SITE + ("/" + p["out"] if p.get("out") else "/" + (slug + "/" if slug else ""))
    reps = {
        "{{version}}": VERSION, "{{csp}}": CSP, "{{sales}}": SALES, "{{support}}": SUPPORT, "{{phone}}": PHONE, "{{tel}}": TEL,
        "{{founder:email}}": FOUNDER_EMAIL, "{{founder:linkedin}}": FOUNDER_LINKEDIN, "{{demo}}": DEMO,
        "{{page:title}}": html.escape(p["title"]), "{{page:desc}}": html.escape(p["desc"]), "{{page:url}}": url, "{{site}}": SITE,
        "{{page:robots}}": '\n<meta name="robots" content="noindex">' if p.get("noindex") else "",
        "{{page:jsonld}}": JSONLD if not slug else "",
        "{{page:scripts}}": "".join(f'\n<script src="/assets/js/{s}.js?v={VERSION}" defer></script>' for s in p.get("scripts", [])),
        "{{logo}}": logo("lg"), "{{logo:menu}}": logo("lm"), "{{logo:foot}}": logo("lf"), "{{hero}}": hero_visual(), "{{earth}}": read("hero", "earth.html").strip(),
        "{{page:css}}": f'\n<link rel="stylesheet" href="/assets/css/home.css?v={VERSION}">' if p["file"] == "home" else "",
        "{{year}}": str(TODAY.year),
    }
    for k, v in reps.items():
        t = t.replace(k, v)
    t = re.sub(r"\{\{pic:([\w-]+)\|([^|}]*)\|([^|}]*)\|?([^|}]*)\|?([^}]*)\}\}",
               lambda m: pic(m.group(1), m.group(2), m.group(3) or "100vw", m.group(4), pos=m.group(5) or None), t)
    t = re.sub(r"\{\{old:([^|}]+)\|(\d+)\|(\d+)\|([^|}]*)\|?([^}]*)\}\}",
               lambda m: old_pic(m.group(1), m.group(2), m.group(3), m.group(4), m.group(5)), t)
    t = re.sub(r"\{\{icon:([a-z0-9-]+)\}\}", lambda m: icon(m.group(1)), t)
    head, sep, rest = t.partition("<body")
    if sep:  # keep the product name together on one line in visible text
        rest = re.sub(r">([^<]*)<", lambda m: ">" + m.group(1).replace("One WS AI", "One&nbsp;WS&nbsp;AI") + "<", rest)
        t = head + sep + rest
    left = re.findall(r"\{\{[^}]+\}\}", t)
    assert not left, (p["file"], left)
    return t


def write(rel, text):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


def assemble(p):
    body = read("pages", p["file"] + ".html")
    top = "" if p.get("bare") else page_header(p)
    doc = (read("layout", "head.html") + f'<body class="pg-{p["file"]}">\n<a class="skip" href="#main">Skip to content</a>\n'
           + read("layout", "header.html") + '<main id="main" tabindex="-1">\n' + top + "\n" + body + "\n" + next_band(p) + "</main>\n"
           + read("layout", "footer.html") + read("layout", "menu.html") + read("layout", "dialogs.html") + "</body>\n</html>\n")
    return fill(nav_current(doc, p), p)


# remove pages of the previous design that no longer exist, then write every page
for p in PAGES:
    write(p.get("out") or ((p["slug"] + "/") if p["slug"] else "") + "index.html", assemble(p))

# ------------------------------------------------------------------ styles, scripts
write("assets/css/site.css", read("site.css"))
write("assets/css/home.css", read("hero", "home.css"))
write("assets/js/early.js", "document.documentElement.className+=' js';\n")
write("assets/js/site.js", read("site.js"))
TOUR_ICONS = ["layout-dashboard", "house", "kanban", "wallet", "wrench", "users", "message-square", "sparkles", "check", "circle-check", "plus", "lock", "send",
              "triangle-alert", "file-text", "calendar-check", "presentation", "compass", "landmark", "eye", "clock"]
write("assets/js/tour.js", read("tour.js").replace("/*ICONS*/{}", json.dumps({n: icon_inner(n) for n in TOUR_ICONS}, separators=(",", ":"))))
if not os.path.exists(os.path.join(OUT, "assets/js/config.js")):
    write("assets/js/config.js", """/* OneIWS website settings. Edit these values; the build never overwrites this file.

   email      Where access and demo requests go when the product tour service is not configured.
   accessApi  Base URL of the product tour service (the site's own /api). Set null to always use email.
   demoApi    URL that receives Book a Demo requests as JSON. Leave null to use the product tour service. */
window.ONEIWS = {
  email: "support@oneiws.com",
  accessApi: "/api",
  demoApi: null
};
""")

# ------------------------------------------------------------------ private visitors page (product tour report; not linked, not indexed)
ADMIN = os.path.join(HERE, "admin")
write("visitors/index.html", open(os.path.join(ADMIN, "visitors.html")).read().replace("/assets/js/visitors.js", "/assets/js/visitors.js?v=" + VERSION))
write("assets/js/visitors.js", open(os.path.join(ADMIN, "visitors.js")).read())

write("site.webmanifest", json.dumps({
    "name": "OneIWS", "short_name": "OneIWS", "description": "AI-powered intelligent digital workspace", "start_url": "/",
    "display": "browser", "background_color": "#EEF4F5", "theme_color": "#07141A",
    "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, indent=2) + "\n")
write("robots.txt", "User-agent: *\nAllow: /\nDisallow: /visitors/\n\nSitemap: " + SITE + "/sitemap.xml\n")
urls = [SITE + ("/" + p["out"] if p.get("out") else "/" + (p["slug"] + "/" if p["slug"] else "")) for p in PAGES if not p.get("noindex")]
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + "".join(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>\n" for u in urls) + "</urlset>\n")

# Azure Static Web Apps settings: security headers, caching, the 404 page and the addresses of the previous design
SWA_CONFIG = {
    "responseOverrides": {"404": {"rewrite": "/404.html", "statusCode": 404}},
    "routes": [
        {"route": "/assets/js/config.js", "headers": {"Cache-Control": "no-cache"}},
        {"route": "/assets/fonts/*", "headers": {"Cache-Control": "public, max-age=31536000, immutable"}},
        {"route": "/assets/css/*", "headers": {"Cache-Control": "public, max-age=604800"}},
        {"route": "/assets/js/*", "headers": {"Cache-Control": "public, max-age=604800"}},
        {"route": "/assets/img/*", "headers": {"Cache-Control": "public, max-age=604800"}},
        {"route": "/assets/video/why-oneiws-v2.mp4", "redirect": "/assets/video/why-oneiws-v3.mp4", "statusCode": 302},  # pages left open before v3
        {"route": "/assets/video/*", "headers": {"Cache-Control": "public, max-age=604800"}},
        {"route": "/visitors/*", "headers": {"Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer"}},
    ],
    "platform": {"apiRuntime": "node:22"},
    "globalHeaders": {
        "Content-Security-Policy": CSP + "; frame-ancestors 'none'",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
        "Strict-Transport-Security": "max-age=31536000",
    },
    "mimeTypes": {".webmanifest": "application/manifest+json", ".mp4": "video/mp4"},
}
write("staticwebapp.config.json", json.dumps(SWA_CONFIG, indent=2) + "\n")

# Temporary public pre-launch mode. Remove src/prelaunch.enabled and rebuild
# to restore the complete website. Product source pages and assets are preserved.
if os.path.isfile(os.path.join(HERE, "prelaunch.enabled")):
    write("index.html", fill(read("pages", "prelaunch.html"), PAGES[0]))
    roots = sorted({p["slug"].split("/")[0] for p in PAGES if p["slug"] and not p.get("out")})
    redirects = [{"route": path, "redirect": "/", "statusCode": 302}
                 for root in roots for path in ("/" + root, "/" + root + "/*")]
    redirects.append({"route": "/404.html", "redirect": "/", "statusCode": 302})
    SWA_CONFIG["routes"] = redirects + SWA_CONFIG["routes"]
    SWA_CONFIG["responseOverrides"]["404"] = {"rewrite": "/index.html", "statusCode": 404}
    write("staticwebapp.config.json", json.dumps(SWA_CONFIG, indent=2) + "\n")
    prelaunch_urls = [SITE + "/", SITE + "/privacy.html", SITE + "/terms.html"]
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + "".join(f"  <url><loc>{u}</loc></url>\n" for u in prelaunch_urls) + "</urlset>\n")

print("built", VERSION, "·", len(PAGES), "pages ·", len(_icons), "icons" + (" · pictures still missing: " + ", ".join(sorted(MISSING)) if MISSING else ""))
