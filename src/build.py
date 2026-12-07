"""Build www.oneiws.com into ../docs, which Azure Static Web Apps serves.

    python3 src/build.py

Needs Python 3 only. Icons come from src/icons (Lucide, ISC licence) and the OneIWS mark from src/mark.
docs/assets/js/config.js holds the site settings and is never overwritten by this script.
"""
import base64, datetime, hashlib, html, os, re, shutil, sys, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "docs")
ICON_DIR = os.path.join(HERE, "icons")
LUCIDE = os.environ.get("LUCIDE_DIR", "/home/claude/tools/node_modules/lucide-static/icons")

EMAIL = "hazem.hassan@oneiws.com"
PHONE = "+971 56 790 5905"
SALES = "sales@oneiws.com"
SUPPORT = "support@oneiws.com"
TEL = "+971567905905"
TODAY = datetime.date(2026, 12, 4)
VERSION = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d%H%M")

CY, GR, LINE, MIST, MUTED, INK, RAISED, WHITE = "#22D3EE", "#34E39A", "#16304A", "#B9CADB", "#9FB4C8", "#06111F", "#0B1B2E", "#F2FAFF"


# ------------------------------------------------------------------ icons
_icons = {}


def icon_inner(name):
    if name not in _icons:
        p = os.path.join(ICON_DIR, name + ".svg")
        if not os.path.exists(p):
            src = os.path.join(LUCIDE, name + ".svg")
            if not os.path.exists(src):
                raise SystemExit(f"Icon '{name}' is missing: copy {name}.svg from the lucide-static package into src/icons")
            os.makedirs(ICON_DIR, exist_ok=True)
            shutil.copy(src, p)
        s = open(p).read()
        inner = s[s.index(">", s.index("<svg")) + 1:s.rindex("</svg>")]
        _icons[name] = re.sub(r"\s*\n\s*", "", inner).replace(" />", "/>").strip()
    return _icons[name]


def icon(name):
    return f'<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{icon_inner(name)}</svg>'


def svg_icon(name, x, y, size, color):
    return (f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" '
            f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{icon_inner(name)}</svg>')


# ------------------------------------------------------------------ the OneIWS mark (v5, logo-image colours)
import math  # noqa: E402

def _defs(u):
    return (f'<radialGradient id="{u}h"><stop offset=".3" stop-color="#2EE0CF" stop-opacity=".16"/><stop offset="1" stop-color="#2EE0CF" stop-opacity="0"/></radialGradient>'
            f'<linearGradient id="{u}r" x1=".12" y1=".1" x2=".88" y2=".9"><stop offset="0" stop-color="#71F0E6"/><stop offset=".5" stop-color="#2DD7D4"/><stop offset="1" stop-color="#18B4D1"/></linearGradient>'
            f'<radialGradient id="{u}o" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#D6FDF7"/><stop offset=".38" stop-color="#30D2BF"/><stop offset=".78" stop-color="#0E8C93"/><stop offset="1" stop-color="#0A4E63"/></radialGradient>'
            f'<radialGradient id="{u}n" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#8FF6F0"/><stop offset="1" stop-color="#16AFC2"/></radialGradient>'
            f'<linearGradient id="{u}b0" gradientUnits="userSpaceOnUse" x1="50" y1="10" x2="50" y2="35.1"><stop offset="0" stop-color="#5AE8E0"/><stop offset="1" stop-color="#3FE0D8"/></linearGradient>'
            f'<linearGradient id="{u}b1" gradientUnits="userSpaceOnUse" x1="78.28" y1="78.28" x2="60.54" y2="60.54"><stop offset="0" stop-color="#1FBFD1"/><stop offset="1" stop-color="#33D6D6"/></linearGradient>'
            f'<linearGradient id="{u}b2" gradientUnits="userSpaceOnUse" x1="21.72" y1="78.28" x2="39.46" y2="60.54"><stop offset="0" stop-color="#3ADCD8"/><stop offset="1" stop-color="#38D9D7"/></linearGradient>'
            f'<linearGradient id="{u}g" gradientUnits="userSpaceOnUse" x1="64.9" y1="50" x2="78.6" y2="50"><stop offset="0" stop-color="#40E5A0"/><stop offset="1" stop-color="#A6FBD7"/></linearGradient>')


def mark_body(u, disc=True, orb=True):
    """The mark drawn in a 0..100 box, centre 50,50. Parts carry classes so CSS can animate them."""
    s = ''
    if disc:
        s += f'<circle class="m-disc" cx="50" cy="50" r="40.3" fill="#112735"/><circle class="m-glow" cx="50" cy="50" r="32.68" fill="url(#{u}h)"/>'
    s += f'<circle class="m-ring" cx="50" cy="50" r="38" fill="none" stroke="url(#{u}r)" stroke-width="4.6"/>'
    s += (f'<g class="m-feeds"><path d="M55.8 10 L51.9 35.1 L48.1 35.1 L44.2 10 Z" fill="url(#{u}b0)" stroke="url(#{u}b0)" stroke-width=".6" stroke-linejoin="round"/>'
          f'<path d="M74.18 82.39 L59.19 61.88 L61.88 59.19 L82.39 74.18 Z" fill="url(#{u}b1)" stroke="url(#{u}b1)" stroke-width=".6" stroke-linejoin="round"/>'
          f'<path d="M17.61 74.18 L38.12 59.19 L40.81 61.88 L25.82 82.39 Z" fill="url(#{u}b2)" stroke="url(#{u}b2)" stroke-width=".6" stroke-linejoin="round"/></g>')
    s += f'<path class="m-out" d="M64.9 55.8 L78.6 51.9 L78.6 48.1 L64.9 44.2 Z" fill="url(#{u}g)" stroke="url(#{u}g)" stroke-width=".6" stroke-linejoin="round"/>'
    s += ''.join(f'<circle class="m-node" cx="{x}" cy="{y}" r="5.4" fill="url(#{u}n)" stroke="#06111F" stroke-width="1.6"/>' for x, y in ((50, 12), (76.87, 76.87), (23.13, 76.87)))
    s += '<circle class="m-socket" cx="50" cy="50" r="15.3" fill="#0D2A3D"/>'
    if orb:
        s += f'<g class="m-orb"><circle cx="50" cy="50" r="13.5" fill="url(#{u}o)"/><ellipse cx="45.55" cy="44.33" rx="5.67" ry="3.24" fill="#FFFFFF" fill-opacity=".42"/></g>'
    s += '<g class="m-port"><circle cx="88" cy="50" r="8.2" fill="#06111F" stroke="#34E39A" stroke-width="3.2"/><circle cx="88" cy="50" r="3.2" fill="#34E39A"/></g>'
    return s


def svg_mark(u, disc=True, cls="mark", label=None):
    a = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true" focusable="false"'
    return f'<svg class="{cls}" viewBox="4 3 96 96" {a}><defs>{_defs(u)}</defs>{mark_body(u, disc)}</svg>'


def hero_svg(u="hm"):
    """The hero mark at work, in the 520×478 stage: ticks ring, ring glow, two comets, data packets in, decision out."""
    S, cx, cy = 2.82, 154, 232
    P = lambda x, y: (round(cx + (x - 50) * S, 1), round(cy + (y - 50) * S, 1))
    feeds = [(P(50, 12), P(50, 34.7)), (P(76.87, 76.87), P(60.8, 60.8)), (P(23.13, 76.87), P(39.2, 60.8))]
    R, Rt = 38 * S, 125
    per = 2 * math.pi * Rt / 96
    pk = ''
    for k, ((x1, y1), (x2, y2)) in enumerate(feeds):
        for j in range(3):
            pk += (f'<circle class="h-pk" r="4.6"><animateMotion dur="1.8s" begin="{-(j * .6 + k * .2):.2f}s" repeatCount="indefinite" path="M{x1} {y1} L{x2} {y2}"/>'
                   f'<animate attributeName="opacity" dur="1.8s" begin="{-(j * .6 + k * .2):.2f}s" repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.15;.8;1"/></circle>')
    (ox, oy), (px, py) = P(65, 50), P(79, 50)
    pk += (f'<circle class="h-out" r="5"><animateMotion dur="1.8s" repeatCount="indefinite" path="M{ox} {oy} L{px} {py}"/>'
           f'<animate attributeName="opacity" dur="1.8s" repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.15;.8;1"/></circle>')
    port = P(88, 50)
    a0 = -math.pi / 2
    arc = lambda r, t0, t1: f'M{cx + r * math.cos(t0):.1f} {cy + r * math.sin(t0):.1f} A{r:.1f} {r:.1f} 0 0 1 {cx + r * math.cos(t1):.1f} {cy + r * math.sin(t1):.1f}'
    return (f'<svg class="hero-svg" viewBox="0 0 520 478" aria-hidden="true" focusable="false"><defs>{_defs(u)}'
            f'<linearGradient id="{u}c1" gradientUnits="userSpaceOnUse" x1="{cx - R}" y1="{cy - R}" x2="{cx + R}" y2="{cy}"><stop offset="0" stop-color="#5AE8E0" stop-opacity="0"/><stop offset=".7" stop-color="#5AE8E0" stop-opacity=".75"/><stop offset="1" stop-color="#F2FFFD"/></linearGradient>'
            f'<linearGradient id="{u}c2" gradientUnits="userSpaceOnUse" x1="{cx + 100}" y1="{cy + 100}" x2="{cx - 100}" y2="{cy}"><stop offset="0" stop-color="#18B4D1" stop-opacity="0"/><stop offset="1" stop-color="#C9FFF8"/></linearGradient>'
            f'<filter id="{u}bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>'
            f'<filter id="{u}gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
            f'<circle class="h-ticks" cx="{cx}" cy="{cy}" r="{Rt}" stroke-dasharray="1.4 {per - 1.4:.3f}"/>'
            f'<circle class="h-orbit" cx="{cx}" cy="{cy}" r="137"/>'
            f'<circle class="h-glow" cx="{cx}" cy="{cy}" r="{R:.1f}" filter="url(#{u}bl)"/>'
            f'<g transform="translate({cx} {cy}) scale({S}) translate(-50 -50)">{mark_body(u, True, False)}</g>'
            f'<circle class="h-track" cx="{cx}" cy="{cy}" r="100"/>'
            f'<g class="h-comet" filter="url(#{u}gl)"><path d="{arc(R, a0 - 1.6, a0)}" stroke="url(#{u}c1)"/></g>'
            f'<g class="h-comet2"><path d="{arc(100, a0 + math.pi, a0 + math.pi + 1.4)}" stroke="url(#{u}c2)"/></g>'
            f'<g class="h-pkts">{pk}</g>'
            f'<circle class="h-ping" cx="{port[0]}" cy="{port[1]}" r="23"/></svg>')


def gauge_svg():
    cx, cy, r1, r2, n, on = 104, 66, 46, 60, 21, 8
    pt = lambda p, r: (cx - r * math.cos(p * math.pi), cy - r * math.sin(p * math.pi))
    s = ''
    for j in range(n):
        p = j / (n - 1); (ax, ay), (bx, by) = pt(p, r1), pt(p, r2)
        s += f'<line class="tk" x1="{ax:.1f}" y1="{ay:.1f}" x2="{bx:.1f}" y2="{by:.1f}"/>'
        if j < on:
            s += f'<line class="tk on" style="--j:{j}" x1="{ax:.1f}" y1="{ay:.1f}" x2="{bx:.1f}" y2="{by:.1f}"/>'
    t0, t1 = math.pi * 1.75, math.pi * 1.85
    s += (f'<path class="bandarc" d="M{cx + 64 * math.cos(t0):.1f} {cy + 64 * math.sin(t0):.1f} A64 64 0 0 1 {cx + 64 * math.cos(t1):.1f} {cy + 64 * math.sin(t1):.1f}"/>')
    mx, my = pt(.39, 53)
    s += f'<circle class="mk" cx="{mx:.1f}" cy="{my:.1f}" r="5"/>'
    return s


MARKS = {
    "nav": svg_mark("mn"),
    "light": svg_mark("ml", disc=False),
    "step": svg_mark("ms", cls="mark step-mark"),
}
import hero as _hero  # noqa: E402
HERO_UNDER, HERO_TOP, HERO_CSS = _hero.build()
MARKS["hero"] = HERO_UNDER


# ------------------------------------------------------------------ mail links (used when JavaScript is off)
def mailto(subject, body=""):
    q = "subject=" + urllib.parse.quote(subject)
    if body:
        q += "&body=" + urllib.parse.quote(body)
    return html.escape(f"mailto:{EMAIL}?{q}")


MAILTO = {
    "access": mailto("OneIWS product tour access",
                     "Hello OneIWS team,\n\nI'd like access to the OneIWS product tour.\n\nName:\nJob title:\nCompany:\nBusiness email:\nMobile number:\n\nThanks,\n"),
    "demo": mailto("OneIWS demo request"),
}

INLINE_JS = ("(function(){var h=document.documentElement;h.classList.add('js');try{if(matchMedia('(min-width: 1180px) and (min-height: 600px) and (pointer: fine)').matches){var w=innerWidth,v=innerHeight,s=Math.min(w/1440,v/900),f=Math.min(w/1440,.82);if(s<f)s=f;var W=Math.max(1440,Math.min(2200,w/s)),t=900*s>v+1;h.classList.add('deck');if(t)h.classList.add('deck-scroll');h.style.setProperty('--s',s.toFixed(4));h.style.setProperty('--sw',W.toFixed(1)+'px');h.style.setProperty('--E',(W-1440).toFixed(1)+'px');h.style.setProperty('--stage-top',t?'0px':((v-900*s)/2).toFixed(1)+'px')}}catch(e){}})()")
CSP = ("default-src 'self'; script-src 'self' 'sha256-" + base64.b64encode(hashlib.sha256(INLINE_JS.encode()).digest()).decode() + "'; "
       "style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; media-src 'self' https:; font-src 'self'; "
       "connect-src 'self' https:; form-action 'self' mailto:; base-uri 'self'; object-src 'none'; upgrade-insecure-requests")


def fill(t):
    t = (t.replace("{{version}}", VERSION).replace("{{csp}}", CSP).replace("{{inline_js}}", INLINE_JS)
          .replace("{{sales}}", SALES).replace("{{support}}", SUPPORT).replace("{{email}}", EMAIL).replace("{{phone}}", PHONE).replace("{{tel}}", TEL))
    t = re.sub(r"\{\{mark:([a-z:]+)\}\}", lambda m: MARKS[m.group(1)], t)
    t = t.replace("{{gauge}}", gauge_svg()).replace("{{hero:top}}", HERO_TOP)
    t = re.sub(r"\{\{icon:([a-z0-9-]+)\}\}", lambda m: icon(m.group(1)), t)
    t = re.sub(r"\{\{mailto:([a-z]+)\}\}", lambda m: MAILTO[m.group(1)], t)
    # keep the product name together on one line in visible text
    head, sep, rest = t.partition("<body")
    if sep:
        rest = re.sub(r">([^<]*)<", lambda m: ">" + m.group(1).replace("One WS AI", "One&nbsp;WS&nbsp;AI") + "<", rest)
        t = head + sep + rest
    left = re.findall(r"\{\{[^}]+\}\}", t)
    assert not left, left
    return t


def write(rel, text):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f:
        f.write(text)


# ------------------------------------------------------------------ pages
SITE = "https://www.oneiws.com"
PART = os.path.join(HERE, "partials")


def part(name):
    return open(os.path.join(PART, name + ".html")).read()


PAGES = [
    {"slug": "", "title": "OneIWS · AI-powered intelligent digital workspace",
     "desc": "Connect your people, processes, systems and data in one intelligent digital workspace. OneIWS turns fragmented information into actionable insights and accelerates decisions with One WS AI.",
     "sections": ["hero", "explore"]},
    {"slug": "platform", "title": "Platform · OneIWS",
     "desc": "Your systems are connected, yet decisions still wait. Connect the systems you have or start without them, and grow into decision intelligence.",
     "sections": ["challenge", "ecosystem", "fresh", "di"]},
    {"slug": "one-ws-ai", "title": "One WS AI · OneIWS",
     "desc": "One WS AI answers in context, prepares the work and acts only with the right person's authorization.",
     "sections": ["meet", "caps"]},
    {"slug": "product-tour", "title": "Product tour · OneIWS",
     "desc": "Explore the Executive AI Command Center now. Register once to unlock the other seven areas. Sample data only.",
     "sections": ["tour"]},
    {"slug": "business-value", "title": "Business value · OneIWS",
     "desc": "Less fragmentation. More intelligence. Better decisions. What changes when every team works from one intelligent workspace.",
     "sections": ["value"]},
    {"slug": "editions", "title": "Editions · OneIWS",
     "desc": "Every organization gets its own edition of OneIWS, hosted by OneIWS on Microsoft Azure or on your own infrastructure.",
     "sections": ["deploy", "tailor"]},
    {"slug": "security", "title": "Security and trust · OneIWS",
     "desc": "How OneIWS protects access, data and decisions, on Azure or on-premises, confirmed for each deployment.",
     "sections": ["security"]},
    {"slug": "about", "title": "About OneIWS",
     "desc": "OneIWS simplifies work, connects people and processes, and accelerates intelligent decisions.",
     "sections": ["about"]},
    {"slug": "book-a-demo", "title": "Book a Demo · OneIWS",
     "desc": "See OneIWS with your own workflows. Tell us what you'd like to explore, and we'll tailor the walkthrough to your organization.",
     "sections": ["demo"]},
]
NAV_SLUGS = ["platform", "one-ws-ai", "product-tour", "business-value", "editions", "security", "about", "book-a-demo"]
JSONLD = ('<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"Organization","name":"OneIWS","url":"' + SITE + '/",'
          '"logo":"' + SITE + '/icon-512.png","slogan":"One Connected Workspace.","description":"AI-powered intelligent digital workspace",'
          '"email":"{{sales}}","telephone":"{{tel}}","founder":{"@type":"Person","name":"Hazem Hassan","jobTitle":"Founder & CEO"}}\n</script>\n')


def promote_heading(html):
    """The first screen of every page carries the page's h1."""
    i = html.find('<h2 class="headline')
    if i < 0:
        return html
    j = html.index("</h2>", i)
    return html[:i] + "<h1" + html[i + 3:j] + "</h1>" + html[j + 5:]


def assemble(p):
    slug = p["slug"]
    url = SITE + "/" + (slug + "/" if slug else "")
    blocks = []
    for k, name in enumerate(p["sections"]):
        s = part(name)
        if k == 0:
            s = promote_heading(s)
        blocks.append(s)
    html = (part("head") + '<body id="top">\n<a class="skip" href="#main">Skip to content</a>\n<div class="ambient" aria-hidden="true"></div>\n'
            + '<div class="stage" id="stage">\n' + part("nav") + '\n<main id="main" class="panel">\n\n' + "\n".join(blocks) + "\n</main>\n"
            + part("footline") + "</div>\n" + part("footer") + "\n" + part("dialogs") + "</body>\n</html>\n")
    html = html.replace('class="tab home" href="/" aria-label="Home"{{nav:home}}',
                        'class="tab home' + (' active" aria-current="page"' if not slug else '"') + ' href="/" aria-label="Home"')
    for n in NAV_SLUGS:
        cur = n == slug
        if n == "book-a-demo":
            html = html.replace("{{nav:" + n + "}}", ' aria-current="page"' if cur else "")
        else:
            html = html.replace('class="tab" href="/' + n + '/"{{nav:' + n + '}}', ('class="tab active" aria-current="page"' if cur else 'class="tab"') + ' href="/' + n + '/"')
    html = html.replace("{{nav:home}}", ' aria-current="page"' if not slug else "")
    for n in NAV_SLUGS:
        html = html.replace("{{nav:" + n + "}}", ' aria-current="page"' if n == slug else "")
    html = (html.replace("{{page:title}}", html_escape(p["title"])).replace("{{page:desc}}", html_escape(p["desc"]))
            .replace("{{page:url}}", url).replace("{{page:jsonld}}", JSONLD if not slug else "").replace("{{site}}", SITE))
    return fill(html)


def html_escape(s):
    return html.escape(s, quote=True)


def flexify(text):
    """On wide monitors the stage grows wider than 1440. Each positioned block gets --ax/--aw: the share of
    the extra width (--E) it moves by and grows by, in proportion to its place in the 1152-wide content area.
    data-flex="fix" keeps a block's width and centres it in its share instead; data-flex="right" keeps
    its width and keeps it on the right edge of the content."""
    def one(m):
        tag = m.group(0)
        sm = re.search(r'style="([^"]*)"', tag)
        if not sm or "--ax" in sm.group(1):
            return tag
        st = sm.group(1)
        xm, wm = re.search(r"--x:(-?[\d.]+)px", st), re.search(r"--w:([\d.]+)px", st)
        if not xm:
            return tag
        x, w = float(xm.group(1)), (float(wm.group(1)) if wm else 0)
        if 'data-flex="right"' in tag:
            ax, aw = 1, 0
        elif 'data-flex="fix"' in tag and w:
            ax, aw = (x - 56) / 1152 + w / 2304, 0
        else:
            ax, aw = (x - 56) / 1152, w / 1152
        add = f";--ax:{ax:.4f}" + (f";--aw:{aw:.4f}" if aw else "")
        return tag.replace(sm.group(0), 'style="' + st.rstrip(";") + add + '"')
    return re.sub(r'<[a-z0-9]+ [^>]*class="[^"]*\babs\b[^"]*"[^>]*>', one, text)


# Pictures from the Figma design go in docs/assets/img/v5/<name>.webp. Until a picture is there,
# the page shows a drawn stand-in instead of a broken image, so the site never links a missing file.
PIC_DIR = os.path.join(OUT, "assets", "img", "v5")
ART = {
    "di-simplify": ("sparkles", "live"), "di-connect": ("network", "live"), "di-understand": ("lightbulb", "live"),
    "di-predict": ("trending-up", "road"), "di-optimize": ("target", "road"), "di-execute": ("workflow", "road"), "di-learn": ("refresh-cw", "road"),
}
ART_ROWS = {
    "team": [("users", "cyan"), ("message-square", "pink"), ("kanban", "blue"), ("calendar-check", "green"), ("sparkles", "purple")],
    "areas": [("kanban", "blue"), ("wallet", "green"), ("wrench", "purple"), ("users", "teal"), ("message-square", "pink"), ("calendar-check", "teal")],
}


def pictures(text):
    def swap(m):
        name = m.group(1)
        if os.path.exists(os.path.join(PIC_DIR, name + ".webp")):
            return m.group(0)
        if name in ART:
            ic, tone = ART[name]
            return ('<span class="art art-stage ' + tone + '" aria-hidden="true"><i class="art-ring"></i><i class="art-ring r2"></i>'
                    '<span class="art-ico">' + icon(ic) + '</span></span>')
        if name in ART_ROWS:
            alt = re.search(r'alt="([^"]*)"', m.group(0))
            chips = "".join('<span class="tile l ' + c + '">' + icon(ic) + '</span>' for ic, c in ART_ROWS[name])
            return ('<span class="art art-row" role="img" aria-label="' + (alt.group(1) if alt else "") + '"><i class="art-line"></i>'
                    + chips + '</span>')
        return m.group(0)
    return re.sub(r'<img src="/assets/img/v5/([\w-]+)\.webp"[^>]*>', swap, text)


for p in PAGES:
    write((p["slug"] + "/" if p["slug"] else "") + "index.html", flexify(pictures(assemble(p))))

# ------------------------------------------------------------------ styles, script
write("assets/css/site.css", open(os.path.join(HERE, "site.css")).read() + "\n/* hero motion, generated from the Figma keyframes by src/hero.py */\n" + HERO_CSS + "\n")
write("assets/js/site.js", open(os.path.join(HERE, "site.js")).read())
if not os.path.exists(os.path.join(OUT, "assets/js/config.js")):
    write("assets/js/config.js", """/* OneIWS website settings. Edit these values; the build never overwrites this file.

   email      Where access and demo requests go.
   accessApi  Base URL of the product tour service (the site's own /api). The website asks it whether it is
              configured; until it is, access requests go by email. Set null to always use email.
   demoApi    URL that receives Book a Demo requests as JSON. Leave null: once the product tour service is
              ready, demo requests go to it (accessApi + "/demo"); until then they go by email. */
window.ONEIWS = {
  email: "hazem.hassan@oneiws.com",
  accessApi: "/api",
  demoApi: null
};
""")


# ------------------------------------------------------------------ private visitors page (product tour report; not linked, not indexed)
ADMIN = os.path.join(HERE, "admin")
write("visitors/index.html", open(os.path.join(ADMIN, "visitors.html")).read().replace("/assets/js/visitors.js", "/assets/js/visitors.js?v=" + VERSION))
write("assets/js/visitors.js", open(os.path.join(ADMIN, "visitors.js")).read())


# ------------------------------------------------------------------ simple pages
def page(title, desc, body, canonical, robots=""):
    return fill(f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{f'<link rel="canonical" href="{canonical}">' if canonical else ''}{robots}
<meta http-equiv="Content-Security-Policy" content="{{{{csp}}}}">
<meta name="theme-color" content="#112735">
<meta name="color-scheme" content="light">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/css/site.css?v={{{{version}}}}">
<style>
.page {{ max-width: 860px; margin: 28px auto 60px; padding: 44px 52px; border-radius: 28px; }}
.page h1 {{ font: 600 40px/1.15 var(--display); letter-spacing: -.03em; margin: 12px 0 18px; }}
.page h2 {{ font: 600 20px/1.3 var(--display); margin: 32px 0 10px; }}
.page p, .page li {{ color: var(--text); font-size: 15px; line-height: 1.6; }}
.page p + p {{ margin-top: 12px; }}
.page ul {{ list-style: disc; padding-left: 22px; display: flex; flex-direction: column; gap: 8px; }}
.page a {{ color: var(--teal); }}
.page .btn-primary {{ color: #fff; }}
.page-top {{ display: flex; justify-content: space-between; align-items: center; max-width: 960px; margin: 16px auto 0; padding: 10px 14px 10px 18px; }}
.back {{ display: inline-flex; align-items: center; gap: 8px; color: var(--teal); font: 600 14px/1 var(--body); }}
.back svg {{ width: 18px; height: 18px; }}
@media (max-width: 700px) {{ .page {{ margin: 16px 12px 40px; padding: 28px 22px; }} .page h1 {{ font-size: 30px; }} }}
</style>
</head>
<body>
<div class="ambient" aria-hidden="true"></div>
<header class="topbar page-top"><a class="logo" href="/" aria-label="OneIWS home">{{{{mark:nav}}}}<span class="wordmark" aria-hidden="true"><span class="one">One</span><span class="iws">IWS</span></span></a><a class="btn btn-primary btn-sm" href="/book-a-demo/">Book a Demo</a></header>
<main class="page glass">{body}</main>
</body>
</html>
""")


write("privacy.html", page(
    "Privacy notice · OneIWS", "How OneIWS handles the information you share through www.oneiws.com.",
    """<a class="back" href="/">{{icon:arrow-left}}Back to oneiws.com</a>
<span class="eyebrow" style="margin-top:26px">Privacy notice</span>
<h1>How we handle your information</h1>
<p class="intro">This notice explains what OneIWS does with the information you share through www.oneiws.com.</p>
<h2>What we collect</h2>
<ul>
<li><strong>Book a Demo form:</strong> your name, business email, organization, job title, area of interest, preferred meeting date and message.</li>
<li><strong>Product tour access form:</strong> your name, job title, company name, company size (optional), business email and mobile number, and your agreement to the consent statement.</li>
<li><strong>Product tour activity, once you have confirmed your code:</strong> which product areas and screens you open and for how long they are on screen, which screens you enlarge, how much of the demo video you watch, when you visit, the type of device and browser, and signs that a screen may have been captured (the screenshot keys, printing, copying or right-clicking a screen). We do not record anything else you do on your device.</li>
<li><strong>Email and calls:</strong> the details you choose to share when you contact us.</li>
</ul>
<h2>How the forms send your details</h2>
<p>When online verification is on, the product tour form sends your details securely to our systems on Microsoft Azure, and we email you a one-time code. When you confirm the code, a necessary cookie keeps the tour unlocked on that device for 30 days, and your tour activity (described above) is recorded so that we can understand what interests you and follow up. Your name and email appear faintly on the product screens while you view them.</p>
<p>When online verification is off, the forms open your own email app with your details filled in, and nothing is sent to us until you press send. The Book a Demo form works the same way: online when verification is on, by email when it is off.</p>
<h2>Why we use it</h2>
<ul>
<li>To arrange and run your demo.</li>
<li>To give you access to the product tour, and to see which parts of it interest you.</li>
<li>To reply to you, and to contact you about OneIWS if you agreed to that.</li>
</ul>
<h2>Sharing</h2>
<p>We do not sell your details or share them for anyone else's marketing. Your messages pass through your email provider and ours.</p>
<h2>How long we keep it</h2>
<p>We keep your details and tour activity for up to 12 months after your last visit, and we delete them sooner if you ask.</p>
<h2>Your choices</h2>
<p>You can ask what we hold about you, ask us to correct or delete it, or ask us to stop contacting you. Email <a href="mailto:{{email}}">{{email}}</a>.</p>
<h2>Cookies and tracking</h2>
<p>This website does not use analytics or advertising trackers. The only cookie is the necessary one that keeps the product tour unlocked after you confirm your code; the tour activity described above is recorded only for registered visitors who agreed to it. Fonts and images are served from this website and from our own Microsoft Azure storage, so no other services are loaded while you browse.</p>
<h2>Hosting</h2>
<p>The website is hosted on Microsoft Azure. Microsoft may record technical data such as your IP address to deliver the website and keep it secure, as described in the <a href="https://privacy.microsoft.com/privacystatement">Microsoft Privacy Statement</a>.</p>
<p style="margin-top:36px" class="note">Last updated: 7 December 2026</p>""",
    "https://www.oneiws.com/privacy.html"))

write("terms.html", page(
    "Terms of use · OneIWS", "The terms for using www.oneiws.com.",
    """<a class="back" href="/">{{icon:arrow-left}}Back to oneiws.com</a>
<span class="eyebrow" style="margin-top:26px">Terms of use</span>
<h1>Using this website</h1>
<p class="intro">These terms apply to www.oneiws.com. By using the website, you agree to them.</p>
<h2>About the content</h2>
<p>The website describes OneIWS and One WS AI. It is not an offer or a contract. Features, capability statuses and deployment options can change, and each capability's status is shown as of the date stated on the page.</p>
<h2>Sample data</h2>
<p>Product screens, scenarios, names and figures shown on the website or in the product tour are sample data. They do not describe real people or organizations.</p>
<h2>Fair use</h2>
<p>Please do not try to get around access controls, disrupt the website, or copy or share the product screens that are shown to verified visitors.</p>
<h2>Names and trademarks</h2>
<p>The OneIWS name, logo and website content belong to OneIWS. Other product names, such as Microsoft Azure, SharePoint, OneDrive and Oracle, belong to their owners and are used only to describe compatibility.</p>
<h2>Availability</h2>
<p>We work to keep the website accurate and available, but we can't promise it will always be complete, current or uninterrupted.</p>
<h2>Changes</h2>
<p>We may update these terms. The date below shows the latest version.</p>
<h2>Contact</h2>
<p>Questions about these terms? Email <a href="mailto:{{email}}">{{email}}</a>.</p>
<p style="margin-top:36px" class="note">Last updated: 4 December 2026</p>""",
    "https://www.oneiws.com/terms.html"))

write("404.html", page(
    "Page not found · OneIWS", "This page does not exist.",
    """<span class="eyebrow">404</span>
<h1>This page doesn't exist.</h1>
<p class="intro">The link may be old or mistyped.</p>
<p style="margin-top:28px"><a class="btn btn-primary btn-lg" href="/" >Go to oneiws.com</a></p>""",
    None, '\n<meta name="robots" content="noindex">'))

write("site.webmanifest", """{
  "name": "OneIWS",
  "short_name": "OneIWS",
  "description": "AI-powered intelligent digital workspace",
  "start_url": "/",
  "display": "browser",
  "background_color": "#E8F2F4",
  "theme_color": "#112735",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
""")
write("robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + SITE + "/sitemap.xml\n")
urls = [SITE + "/" + (p["slug"] + "/" if p["slug"] else "") for p in PAGES] + [SITE + "/privacy.html", SITE + "/terms.html"]
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + "".join(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>\n" for u in urls) + "</urlset>\n")
# Azure Static Web Apps settings: security headers, caching and the 404 page
SWA_CONFIG = {
    "responseOverrides": {"404": {"rewrite": "/404.html", "statusCode": 404}},
    "routes": [
        {"route": "/assets/js/config.js", "headers": {"Cache-Control": "no-cache"}},
        {"route": "/assets/fonts/*", "headers": {"Cache-Control": "public, max-age=31536000, immutable"}},
        {"route": "/assets/css/*", "headers": {"Cache-Control": "public, max-age=604800"}},
        {"route": "/assets/js/*", "headers": {"Cache-Control": "public, max-age=604800"}},
        {"route": "/assets/img/*", "headers": {"Cache-Control": "public, max-age=604800"}},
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
    "mimeTypes": {".webmanifest": "application/manifest+json"},
}
import json  # noqa: E402
write("staticwebapp.config.json", json.dumps(SWA_CONFIG, indent=2) + "\n")
print("built", VERSION, os.path.getsize(os.path.join(OUT, "index.html")), "bytes ·", len(_icons), "icons")
