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
sys.path.insert(0, os.path.join(HERE, "mark"))
import oneiws  # noqa: E402  (the v19 mark)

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


# ------------------------------------------------------------------ the OneIWS mark
def mark_body(u, **k):
    return oneiws.mark(u, **k)


ALT_MARK = ("OneIWS mark: data flows in from projects and portfolios, finance and procurement, and operations and IT services; "
            "the AI orb analyses it, and the decision goes out to workspace and workforce.")


def svg_mark(body, label=None, cls="mark"):
    a = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true" focusable="false"'
    return f'<svg class="{cls}" viewBox="0 0 100 100" {a} style="overflow:visible">{body}</svg>'


MARKS = {
    "hero": svg_mark(mark_body("h", animate=True), ALT_MARK),
    "small:nav": svg_mark(mark_body("n", small=True)),
    "small:menu": svg_mark(mark_body("m", small=True)),
    "small:foot": svg_mark(mark_body("f", small=True, bg="#040C17")),
    "small:page": svg_mark(mark_body("p", small=True)),
    "step:in": svg_mark(mark_body("si", animate=True, focus="in")),
    "step:orb": svg_mark(mark_body("so", animate=True, focus="orb")),
    "step:out": svg_mark(mark_body("sd", animate=True, focus="out")),
}
MARKBODY = {"eco": mark_body("e", animate=True)}


# ------------------------------------------------------------------ illustrations
def sys_box(x, y, w, ic, label, state):
    fill, stroke, icol, tcol = {
        "before": (INK, LINE, MUTED, MIST),
        "after": (INK, "rgba(34,211,238,.45)", CY, WHITE),
        "team": ("rgba(52,227,154,.10)", "rgba(52,227,154,.5)", GR, WHITE),
    }[state]
    return (f'<rect x="{x + .5}" y="{y + .5}" width="{w - 1}" height="32" rx="10" fill="{fill}" stroke="{stroke}"/>'
            + svg_icon(ic, x + 10, y + 9, 15, icol)
            + f'<text x="{x + 32}" y="{y + 21}" fill="{tcol}">{html.escape(label)}</text>')


STORY = 10.0   # seconds in the before/after story loop


def kt_story(times):
    return ";".join(f"{max(0.0, min(1.0, x / STORY)):.4f}" for x in times)


def s_anim(attr, times, values, extra=""):
    times = [0.0] + times + [STORY]
    values = [values[0]] + values + [values[-1]]
    return (f'<animate attributeName="{attr}" dur="{STORY:g}s" repeatCount="indefinite" keyTimes="{kt_story(times)}" '
            f'values="{";".join(str(v) for v in values)}"{extra}/>')


def s_scale(cx, cy, times, values, inner):
    times = [0.0] + times + [STORY]
    values = [values[0]] + values + [values[-1]]
    return (f'<g transform="translate({cx} {cy})"><g><animateTransform attributeName="transform" type="scale" dur="{STORY:g}s" repeatCount="indefinite" '
            f'keyTimes="{kt_story(times)}" values="{";".join(str(v) for v in values)}"/><g transform="translate({-cx} {-cy})">{inner}</g></g></g>')


def s_packet(x1, y1, x2, y2, t0, color, r=3.2, dur=0.7):
    a = kt_story([0, t0, t0 + dur, STORY])
    return (f'<circle r="{r}" fill="{color}" opacity="0" filter="url(#spk)">'
            f'<animateMotion dur="{STORY:g}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="{a}" path="M{x1} {y1} L{x2} {y2}"/>'
            + s_anim("opacity", [t0 - 0.05, t0 + 0.06, t0 + dur - 0.08, t0 + dur + 0.02], [0, 1, 1, 0]) + "</circle>")


SPK = ('<defs><filter id="spk" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="1.8" result="b"/>'
       '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>')


def before_svg():
    p = []
    for i, (a, b, c, d) in enumerate([(78, 38, 214, 74), (276, 72, 394, 30), (174, 140, 318, 146), (244, 92, 120, 122)]):
        o = i * 0.35
        p.append(f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="{LINE}" stroke-width="1.5" stroke-dasharray="4 5" stroke-linecap="round">'
                 + s_anim("stroke-opacity", [0.3 + o, 0.55 + o, 1.6 + o, 1.85 + o, 4.4, 5.0, 9.5], [0.2, 1, 0.2, 1, 1, 0.5, 0.5]) + "</line>")
    for i, (cx, cy) in enumerate([(146, 56), (335, 51), (246, 143), (182, 107)]):
        o = 0.4 + i * 0.45
        p.append(s_scale(cx, cy, [o, o + 0.2, o + 0.55, o + 2.0, o + 2.2, o + 2.5], [1, 1.45, 1, 1, 1.3, 1],
                         f'<circle cx="{cx}" cy="{cy}" r="8.5" fill="#040C17" stroke="{LINE}"/>' + svg_icon("x", cx - 5, cy - 5, 10, MUTED)))
    for i, (x, y, w, ic, label) in enumerate([(20, 20, 69, "landmark", "ERP"), (214, 56, 74, "handshake", "CRM"), (394, 12, 78, "mail", "Email"),
                                              (52, 122, 127, "file-spreadsheet", "Spreadsheets"), (318, 128, 122, "headset", "Service desk")]):
        a, o = (2.5 if i % 2 else -2.5), i * 0.22
        tt = [0.6 + o, 1.3 + o, 2.0 + o, 2.7 + o]
        drift = (f'<animateTransform attributeName="transform" type="translate" dur="{STORY:g}s" repeatCount="indefinite" '
                 f'keyTimes="{kt_story([0] + tt + [STORY])}" values="0 0;0 {a};0 {-a};0 {a};0 0;0 0"/>')
        p.append(f'<g>{drift}<g>' + s_anim("opacity", [4.4, 5.0, 9.5], [1, 0.6, 0.6]).replace("<animate ", "<animate ") + sys_box(x, y, w, ic, label, "before") + "</g></g>")
    return '<svg viewBox="0 0 496 176" focusable="false">' + "".join(p) + "</svg>"


def after_svg():
    p = [SPK]
    ins = [(48, 32, 248, 84), (48, 146, 248, 84), (440, 32, 248, 84), (406, 146, 248, 84), (252, 18, 248, 84)]
    for i, (a, b, c, d) in enumerate(ins):
        t = 4.6 + i * 0.18
        p.append(f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="{CY}" stroke-width="1.5" stroke-linecap="round" stroke-opacity=".8">'
                 + s_anim("stroke-opacity", [t, t + 0.3, 9.4], [0.25, 0.85, 0.85]) + "</line>")
    t = 4.6 + 5 * 0.18
    p.append(f'<line x1="248" y1="84" x2="248" y2="150" stroke="{GR}" stroke-width="2" stroke-linecap="round">'
             + s_anim("stroke-opacity", [t, t + 0.3, 9.4], [0.3, 1, 1]) + "</line>")
    boxes = [(8, 14, 69, "landmark", "ERP", "after"), (400, 14, 74, "handshake", "CRM", "after"),
             (212, 0, 78, "mail", "Email", "after"), (8, 128, 127, "file-spreadsheet", "Spreadsheets", "after"),
             (366, 128, 122, "headset", "Service desk", "after")]
    for i, (x, y, w, ic, label, s) in enumerate(boxes):
        t = 4.6 + i * 0.18
        p.append("<g>" + s_anim("opacity", [t, t + 0.3, 9.4], [0.55, 1, 1]) + sys_box(x, y, w, ic, label, s) + "</g>")
    p.append(s_scale(252, 156, [7.1, 7.3, 7.7, 9.3, 9.5, 9.9], [1, 1.08, 1, 1, 1.08, 1], sys_box(196, 140, 112, "users", "Your teams", "team")))
    p.append(f'<svg x="216" y="52" width="64" height="64" viewBox="0 0 100 100" overflow="visible">{mark_body("b", small=True, bg=RAISED)}</svg>')
    p.append(f'<circle cx="248" cy="84" r="22" fill="none" stroke="{CY}" stroke-width="1.5" opacity="0">'
             + s_anim("opacity", [6.15, 6.25, 6.9, 8.35, 8.45, 9.1], [0, 0.9, 0, 0, 0.9, 0])
             + f'<animate attributeName="r" dur="{STORY:g}s" repeatCount="indefinite" keyTimes="{kt_story([0, 6.2, 6.9, 8.4, 9.1, STORY])}" values="22;22;36;22;36;36"/></circle>')
    for i, (a, b, c, d) in enumerate(ins):
        for t0 in (5.2 + i * 0.22, 7.4 + i * 0.22):
            p.append(s_packet(a, b, c, d, t0, "#DFFBFF"))
    for t0 in (6.5, 8.7):
        p.append(s_packet(248, 84, 248, 150, t0, "#B8FFE0"))
    return '<svg viewBox="0 0 496 176" focusable="false">' + "".join(p) + "</svg>"


def wires_svg():
    lines = [((340, 78), (516.34, 208.22), "available"), ((340, 225), (497.52, 252.26), "custom"),
             ((340, 352.97), (500.93, 301.6), "custom"), ((340, 480.97), (519.25, 335.5), "custom"),
             ((859.96, 49), (679.2, 202.64), "custom"), ((860.04, 186), (699, 238.03), "custom"),
             ((859.97, 342.99), (700.1, 298.1), "configurable"), ((859.96, 491.04), (679.2, 337.4), "custom")]
    style = {"custom": f'stroke="{MUTED}" stroke-width="1.5" stroke-dasharray="1 6" stroke-opacity=".75"',
             "available": f'stroke="{CY}" stroke-width="2"',
             "configurable": f'stroke="{CY}" stroke-width="1.5" stroke-dasharray="6 5"'}
    p, packets = [], []
    for i, ((x1, y1), (x2, y2), kind) in enumerate(lines):
        p.append(f'<line class="w{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" {style[kind]} stroke-linecap="round" vector-effect="non-scaling-stroke"/>')
        for k in range(3):
            packets.append(
                f'<g class="pkt" data-line="{i}" data-k="{k}"><circle r="4" fill="#E6FDFF" opacity="0" filter="url(#pk)">'
                f'<animateMotion dur="0.9s" begin="indefinite" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.42 0 0.58 1" path="M{x1} {y1} L{x2} {y2}"/>'
                f'<animate attributeName="opacity" dur="0.9s" begin="indefinite" fill="freeze" values="0;1;1;0" keyTimes="0;0.1;0.85;1"/>'
                "</circle></g>")
    defs = ('<defs><filter id="pk" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b"/>'
            '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>')
    return ('<svg class="wires" viewBox="0 0 1200 540" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
            + defs + "".join(p + packets) + "</svg>")


def orb_live_svg(q="ol"):
    """The One WS AI orb, active (green) and moving: it sits exactly over the orb baked into the screen image."""
    D = 3.6
    def sp(values, key="0;0.5;1"):
        return f'dur="{D}s" repeatCount="indefinite" calcMode="spline" keyTimes="{key}" values="{values}" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"'
    def drift(vals):
        return (f'<animateTransform attributeName="transform" type="translate" dur="{D}s" repeatCount="indefinite" calcMode="spline" '
                f'keyTimes="0;0.25;0.5;0.75;1" values="{vals}" keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"/>')
    return f'''<svg viewBox="0 0 300 300" aria-hidden="true" focusable="false"><defs>
<radialGradient id="{q}H" cx="150" cy="138" r="148" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3FE0C5" stop-opacity=".30"/><stop offset=".45" stop-color="#1FB8A4" stop-opacity=".12"/><stop offset="1" stop-color="#128F86" stop-opacity="0"/></radialGradient>
<radialGradient id="{q}B" cx="146" cy="122" r="78" fx="142" fy="112" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4ADBC4"/><stop offset=".36" stop-color="#1DB5A2"/><stop offset=".66" stop-color="#0F8A80"/><stop offset=".86" stop-color="#095F5E"/><stop offset="1" stop-color="#064B4D"/></radialGradient>
<linearGradient id="{q}G" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".92"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".18"/></linearGradient>
<filter id="{q}2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="{q}6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="{q}9" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
<clipPath id="{q}C"><circle cx="150" cy="138" r="58"/></clipPath></defs>
<g transform="translate(150 138)"><g><animateTransform attributeName="transform" type="scale" {sp("1;1.18;1")}/><g transform="translate(-150 -138)">
<circle cx="150" cy="138" r="148" fill="url(#{q}H)" opacity="0"><animate attributeName="opacity" {sp("0;0.7;0")}/></circle></g></g></g>
<circle cx="150" cy="138" r="63" fill="#7FF2DA" filter="url(#{q}6)" opacity="0"><animate attributeName="opacity" {sp("0;0.5;0")}/></circle>
<g transform="translate(150 138)"><g><animateTransform attributeName="transform" type="scale" {sp("1;1.05;1")}/><g transform="translate(-150 -138)">
<circle cx="150" cy="138" r="58" fill="url(#{q}B)"/>
<g clip-path="url(#{q}C)">
 <ellipse cx="140" cy="140" rx="31" ry="29" fill="#DCD9FA" opacity=".92" filter="url(#{q}9)">{drift("0 0;14 -10;22 4;6 12;0 0")}</ellipse>
 <ellipse cx="113" cy="124" rx="22" ry="17" fill="#EFFFFA" opacity=".72" filter="url(#{q}6)">{drift("0 0;12 9;18 14;6 6;0 0")}</ellipse>
 <ellipse cx="183" cy="128" rx="24" ry="20" fill="#B4F7E6" opacity=".88" filter="url(#{q}9)">{drift("0 0;-16 12;-30 2;-12 -10;0 0")}</ellipse>
 <ellipse cx="154" cy="194" rx="60" ry="17" fill="#04393C" opacity=".55" filter="url(#{q}9)"/>
 <ellipse cx="92" cy="150" rx="10" ry="38" fill="#05474A" opacity=".35" filter="url(#{q}9)"/>
 <ellipse cx="207" cy="152" rx="11" ry="40" fill="#06504F" opacity=".32" filter="url(#{q}9)"/>
 <ellipse cx="150" cy="99" rx="31" ry="10" fill="url(#{q}G)" filter="url(#{q}2)"><animate attributeName="opacity" {sp("1;0.72;1")}/></ellipse>
</g>
<circle cx="150" cy="138" r="57.6" fill="none" stroke="#C9FFF2" stroke-opacity=".40" stroke-width="1"/>
</g></g></g>
<g transform="translate(150 138)"><g><animateTransform attributeName="transform" type="scale" dur="{D}s" repeatCount="indefinite" keyTimes="0;0.33;0.89;1" values="1;1;1.3;1.3"/><g transform="translate(-150 -138)">
<circle cx="150" cy="138" r="63.5" fill="none" stroke="#9CF7E2" stroke-width="1.6" opacity="0"><animate attributeName="opacity" dur="{D}s" repeatCount="indefinite" keyTimes="0;0.33;0.89;1" values="0;0.5;0;0"/></circle>
</g></g></g></svg>'''


SVGS = {"before": before_svg(), "after": after_svg(), "wires": wires_svg()}
ORBS = {k: orb_live_svg("o" + k) for k in "abc"}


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

INLINE_JS = "document.documentElement.classList.add('js')"
CSP = ("default-src 'self'; script-src 'self' 'sha256-" + base64.b64encode(hashlib.sha256(INLINE_JS.encode()).digest()).decode() + "'; "
       "style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; media-src 'self' https:; font-src 'self'; "
       "connect-src 'self' https:; form-action 'self' mailto:; base-uri 'self'; object-src 'none'; upgrade-insecure-requests")


def fill(t):
    t = (t.replace("{{version}}", VERSION).replace("{{csp}}", CSP).replace("{{inline_js}}", INLINE_JS)
          .replace("{{sales}}", SALES).replace("{{support}}", SUPPORT).replace("{{email}}", EMAIL).replace("{{phone}}", PHONE).replace("{{tel}}", TEL))
    t = re.sub(r"\{\{mark:([a-z:]+)\}\}", lambda m: MARKS[m.group(1)], t)
    t = re.sub(r"\{\{markbody:([a-z]+)\}\}", lambda m: MARKBODY[m.group(1)], t)
    t = re.sub(r"\{\{svg:([a-z]+)\}\}", lambda m: SVGS[m.group(1)], t)
    t = re.sub(r"\{\{orb:([a-z])\}\}", lambda m: ORBS[m.group(1)], t)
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
     "sections": ["hero", "overview"], "next": None},
    {"slug": "platform", "title": "Platform · OneIWS",
     "desc": "From fragmented work to one intelligent enterprise. Connect the systems you have, or start without them.",
     "sections": ["challenge", "ecosystem"], "next": ("one-ws-ai", "One WS AI")},
    {"slug": "one-ws-ai", "title": "One WS AI · OneIWS",
     "desc": "One WS AI answers in context, prepares the work and acts only with the right person's authorization.",
     "sections": ["ai"], "next": ("product-tour", "Product Tour")},
    {"slug": "product-tour", "title": "Product tour · OneIWS",
     "desc": "Eight areas, one workspace. The product tour shows sample data to verified visitors.",
     "sections": ["tour"], "next": ("business-value", "Business Value")},
    {"slug": "business-value", "title": "Business value · OneIWS",
     "desc": "Less fragmentation. More intelligence. Better decisions. What changes when every team works from one intelligent workspace.",
     "sections": ["value"], "next": ("editions", "Editions")},
    {"slug": "editions", "title": "Editions · OneIWS",
     "desc": "Every organization gets its own edition of OneIWS, with its own name, branding, modules and data.",
     "sections": ["editions"], "next": ("security", "Security")},
    {"slug": "security", "title": "Security and trust · OneIWS",
     "desc": "How OneIWS protects access, data and decisions, confirmed for each deployment.",
     "sections": ["security"], "next": ("about", "About Us")},
    {"slug": "about", "title": "About OneIWS",
     "desc": "OneIWS simplifies work, connects people and processes, and accelerates intelligent decisions.",
     "sections": ["about"], "next": None},
    {"slug": "book-a-demo", "title": "Book a Demo · OneIWS",
     "desc": "See OneIWS with your own workflows. Tell us what you'd like to explore, and we'll tailor the walkthrough to your organization.",
     "sections": ["demo"], "next": None, "cta": False},
]
NAV_SLUGS = ["platform", "one-ws-ai", "product-tour", "business-value", "editions", "security", "about", "book-a-demo"]
JSONLD = ('<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"Organization","name":"OneIWS","url":"' + SITE + '/",'
          '"logo":"' + SITE + '/icon-512.png","slogan":"One Connected Workspace.","description":"AI-powered intelligent digital workspace",'
          '"email":"{{sales}}","telephone":"{{tel}}","founder":{"@type":"Person","name":"Hazem Hassan","jobTitle":"Founder & CEO"}}\n</script>\n')


def promote_heading(html):
    """The first section of an inner page carries the page's h1, and its other headings move up one level
    (same look, since the styles come from classes) so the outline has no gaps."""
    i = html.find('<h2 class="h2')
    if i < 0:
        return html
    j = html.index("</h2>", i)
    before, title, after = html[:i], "<h1" + html[i + 3:j] + "</h1>", html[j + 5:]
    for lvl in (3, 4, 5):
        after = after.replace(f"<h{lvl} ", f"<h{lvl - 1} ").replace(f"<h{lvl}>", f"<h{lvl - 1}>").replace(f"</h{lvl}>", f"</h{lvl - 1}>")
    return before + title + after


def assemble(p):
    slug = p["slug"]
    url = SITE + "/" + (slug + "/" if slug else "")
    blocks = []
    for k, name in enumerate(p["sections"]):
        s = part(name)
        cls = "section" + (" section--deep" if k % 2 else "") + (" page-first" if k == 0 and slug else "")
        s = s.replace('<section class="section', '<section class="' + cls, 1) if name != "hero" else s
        if k == 0 and slug:
            s = promote_heading(s)
        blocks.append(s)
    if p.get("cta", True):
        nxt = p["next"]
        link = (f'<a class="next-link" href="/{nxt[0]}/">Next: {nxt[1]}{{{{icon:arrow-right}}}}</a>' if nxt else "")
        band = part("cta").replace("{{next}}", link)
        if len(p["sections"]) % 2:
            band = band.replace('<section class="section cta-band"', '<section class="section section--deep cta-band"', 1)
        blocks.append(band)
    html = (part("head") + '<body id="top">\n<a class="skip" href="#main">Skip to content</a>\n<div class="deck-stage" id="stage">\n' + part("nav")
            + '\n<main id="main">\n\n' + "\n".join(blocks) + "\n</main>\n\n" + part("footer") + part("footline") + "</div>\n"
            + ("\n" + part("sticky") if p.get("cta", True) else "") + "\n" + part("dialogs") + "</body>\n</html>\n")
    html = html.replace('class="home-link" href="/" aria-label="Home"{{nav:home}}',
                        'class="home-link' + (' active" aria-current="page"' if not slug else '"') + ' href="/" aria-label="Home"')
    html = html.replace("{{nav:home}}", ' class="active" aria-current="page"' if not slug else "")
    for n in NAV_SLUGS:
        cur = n == slug
        html = html.replace("{{nav:" + n + "}}", (' aria-current="page"' if n == "book-a-demo" else ' class="active" aria-current="page"') if cur else "")
    html = (html.replace("{{page:title}}", html_escape(p["title"])).replace("{{page:desc}}", html_escape(p["desc"]))
            .replace("{{page:url}}", url).replace("{{page:jsonld}}", JSONLD if not slug else "").replace("{{site}}", SITE))
    return fill(html)


def html_escape(s):
    return html.escape(s, quote=True)


for p in PAGES:
    write((p["slug"] + "/" if p["slug"] else "") + "index.html", assemble(p))

# ------------------------------------------------------------------ styles, script
write("assets/css/site.css", open(os.path.join(HERE, "site.css")).read())
write("assets/js/site.js", open(os.path.join(HERE, "site.js")).read())
if not os.path.exists(os.path.join(OUT, "assets/js/config.js")):
    write("assets/js/config.js", """/* OneIWS website settings. Edit these values; the build never overwrites this file.

   email      Where access and demo requests go.
   accessApi  Base URL of the verification service that sends one-time codes for the product tour,
              for example "https://access.oneiws.com/api". Leave null to collect access requests by email.
              Before you switch it on, update the privacy notice (src/build.py) to cover online verification.
   demoApi    URL that receives Book a Demo requests as JSON. Leave null to send them by email. */
window.ONEIWS = {
  email: "hazem.hassan@oneiws.com",
  accessApi: null,
  demoApi: null
};
""")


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
<meta name="theme-color" content="#06111F">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/css/site.css?v={{{{version}}}}">
<style>
.page {{ padding: calc(var(--nav-h) + 56px) 0 96px; }}
.page .wrap {{ max-width: 760px; }}
.page h1 {{ margin: 14px 0 20px; }}
.page h2 {{ font: 700 21px/1.3 var(--display); margin: 36px 0 10px; }}
.page p, .page li {{ color: var(--mist); }}
.page p + p {{ margin-top: 12px; }}
.page ul {{ list-style: disc; padding-left: 22px; display: flex; flex-direction: column; gap: 8px; }}
.page a {{ color: var(--cyan); }}
.back {{ display: inline-flex; align-items: center; gap: 8px; color: var(--muted); text-decoration: none; font: 500 15px/1 var(--body); }}
.back svg {{ width: 18px; height: 18px; }}
@media (max-width: 767px) {{ .page-nav .btn {{ display: inline-flex !important; }} }}
</style>
</head>
<body>
<header class="nav page-nav"><div class="wrap nav-row"><a class="logo" href="/" aria-label="OneIWS home">{{{{mark:small:page}}}}<span class="wordmark" aria-hidden="true"><span class="one">One</span><span class="iws">IWS</span></span></a><a class="btn btn-primary btn-sm" href="/book-a-demo/">Book a Demo</a></div></header>
<main class="page"><div class="wrap">{body}</div></main>
</body>
</html>
""")


write("privacy.html", page(
    "Privacy notice · OneIWS", "How OneIWS handles the information you share through www.oneiws.com.",
    """<a class="back" href="/">{{icon:arrow-left}}Back to oneiws.com</a>
<span class="label cyan" style="display:block;margin-top:28px">Privacy notice</span>
<h1 class="h2">How we handle your information</h1>
<p class="body-l">This notice explains what OneIWS does with the information you share through www.oneiws.com.</p>
<h2>What we collect</h2>
<ul>
<li><strong>Book a Demo form:</strong> your name, business email, organization, job title, area of interest, preferred meeting date and message.</li>
<li><strong>Product tour access form:</strong> your name, job title, company name, company size (optional), business email and mobile number, and your agreement to the consent statement.</li>
<li><strong>Email and calls:</strong> the details you choose to share when you contact us.</li>
</ul>
<h2>How the forms send your details</h2>
<p>Both forms open your own email app with your details filled in. Nothing is sent to us until you press send.</p>
<p>If we switch on online verification for the product tour, your details will go securely to our systems so that we can send you a one-time code by email or SMS, and a necessary cookie will remember your access on that device for 30 days. We will update this notice before that happens.</p>
<h2>Why we use it</h2>
<ul>
<li>To arrange and run your demo.</li>
<li>To give you access to the product tour.</li>
<li>To reply to you, and to contact you about OneIWS if you agreed to that.</li>
</ul>
<h2>Sharing</h2>
<p>We do not sell your details or share them for anyone else's marketing. Your messages pass through your email provider and ours.</p>
<h2>How long we keep it</h2>
<p>We keep your details only as long as we need them for the purposes above, and we delete them sooner if you ask.</p>
<h2>Your choices</h2>
<p>You can ask what we hold about you, ask us to correct or delete it, or ask us to stop contacting you. Email <a href="mailto:{{email}}">{{email}}</a>.</p>
<h2>Cookies and tracking</h2>
<p>This website does not use cookies, analytics or advertising trackers. Fonts and images are served from this website, so no other services are loaded while you browse.</p>
<h2>Hosting</h2>
<p>The website is hosted on Microsoft Azure. Microsoft may record technical data such as your IP address to deliver the website and keep it secure, as described in the <a href="https://privacy.microsoft.com/privacystatement">Microsoft Privacy Statement</a>.</p>
<p style="margin-top:36px" class="body-s muted">Last updated: 4 December 2026</p>""",
    "https://www.oneiws.com/privacy.html"))

write("terms.html", page(
    "Terms of use · OneIWS", "The terms for using www.oneiws.com.",
    """<a class="back" href="/">{{icon:arrow-left}}Back to oneiws.com</a>
<span class="label cyan" style="display:block;margin-top:28px">Terms of use</span>
<h1 class="h2">Using this website</h1>
<p class="body-l">These terms apply to www.oneiws.com. By using the website, you agree to them.</p>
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
<p style="margin-top:36px" class="body-s muted">Last updated: 4 December 2026</p>""",
    "https://www.oneiws.com/terms.html"))

write("404.html", page(
    "Page not found · OneIWS", "This page does not exist.",
    """<span class="label cyan">404</span>
<h1 class="h2">This page doesn't exist.</h1>
<p class="body-l">The link may be old or mistyped.</p>
<p style="margin-top:28px"><a class="btn btn-primary btn-lg" href="/" style="color:var(--ink)">Go to oneiws.com</a></p>""",
    None, '\n<meta name="robots" content="noindex">'))

write("site.webmanifest", """{
  "name": "OneIWS",
  "short_name": "OneIWS",
  "description": "AI-powered intelligent digital workspace",
  "start_url": "/",
  "display": "browser",
  "background_color": "#06111F",
  "theme_color": "#06111F",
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
    ],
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
