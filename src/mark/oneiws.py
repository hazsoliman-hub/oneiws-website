"""The OneIWS mark (v19). viewBox 0 0 100 100.

Three tapered arrows bring data in from the systems (top, bottom right, bottom left) to the One WS AI orb;
the fourth, in green, points out from the orb to the team's port on the right. Each incoming arrow starts at
a simple endpoint dot on the ring and can carry a dotted data stream with an arrowhead at the orb.

mark(u, mode="glow"|"flat", col=None, bg, small, animate, stream)
  glow   dark backgrounds (gradients); flat: light backgrounds; col: one colour.
  small  heavier proportions for 48 px and below.
  animate  the website loop: waves radiate in from the endpoints, data dots travel to the orb, light runs
           round the ring to the team, green waves carry the decision out, the port pings; the orb pulses slowly.
  stream dotted data streams and arrowheads inside the incoming arrows (large sizes).
"""
import math

CY, CY_DEEP, CY_LINK, GR, GR_DEEP, MINT, INK, TEAL = "#22D3EE", "#0E9FB0", "#5FE9F2", "#34E39A", "#16A36A", "#B8FFE0", "#06111F", "#14B8A6"
R = 38
FEEDS = [-90, 45, 135]          # top, bottom right, bottom left
DEC = 0                         # the decision goes out to the team port on the right
T = 3.6
IN_OFF = {-90: 0.0, 45: 0.15, 135: 0.30}


def pt(r, a, c=(50, 50)):
    t = math.radians(a)
    return (c[0] + r * math.cos(t), c[1] + r * math.sin(t))


def P(p):
    return f"{p[0]:.2f} {p[1]:.2f}"


def blade(a, r0, r1, w0, w1):
    """Tapered shape along angle a: half-width w0 at radius r0, w1 at radius r1."""
    t = math.radians(a)
    ux, uy, nx, ny = math.cos(t), math.sin(t), -math.sin(t), math.cos(t)
    b, e = (50 + ux * r0, 50 + uy * r0), (50 + ux * r1, 50 + uy * r1)
    pts = [(b[0] + nx * w0, b[1] + ny * w0), (e[0] + nx * w1, e[1] + ny * w1), (e[0] - nx * w1, e[1] - ny * w1), (b[0] - nx * w0, b[1] - ny * w0)]
    return "M" + " L".join(P(p) for p in pts) + " Z"


def kt(times):
    return ";".join(f"{min(max(t / T, 0), 1):.4f}" for t in times)


def anim(attr, times, vals):
    return (f'<animate attributeName="{attr}" dur="{T}s" repeatCount="indefinite" keyTimes="0;{kt(times)};1" '
            f'values="{vals[0]};{";".join(str(v) for v in vals)};{vals[-1]}"/>')


def arcd(r, a0, a1, c=(50, 50), sweep=1):
    return f"M{P(pt(r, a0, c))} A{r:.2f} {r:.2f} 0 0 {sweep} {P(pt(r, a1, c))}"


def wave(center, a_dir, r0, r1, span, t0, t1, stroke, width, peak=0.95, steps=6, glt=""):
    radii = [r0 + (r1 - r0) * k / (steps - 1) for k in range(steps)]
    ds = [arcd(r, a_dir - span, a_dir + span, center) for r in radii]
    times = [t0 + (t1 - t0) * k / (steps - 1) for k in range(steps)]
    return (f'<path d="{ds[0]}" fill="none" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" opacity="0"{glt}>'
            f'<animate attributeName="d" dur="{T}s" repeatCount="indefinite" keyTimes="0;{kt(times)};1" values="{ds[0]};{";".join(ds)};{ds[-1]}"/>'
            + anim("opacity", [t0, t0 + 0.12 * (t1 - t0), t0 + 0.6 * (t1 - t0), t1], [0, peak, peak * 0.75, 0]) + "</path>")


def motion(p0, p1, t0, t1, spline):
    return (f'<animateMotion dur="{T}s" repeatCount="indefinite" calcMode="spline" keyPoints="0;0;1;1" '
            f'keyTimes="0;{kt([t0, t1])};1" keySplines="0 0 1 1;{spline};0 0 1 1" path="M{P(p0)} L{P(p1)}"/>')


def slow_pulse(lo, hi):
    return (f'<animateTransform attributeName="transform" type="scale" dur="{T}s" repeatCount="indefinite" calcMode="spline" '
            f'keyTimes="0;0.5;1" values="{lo};{hi};{lo}" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/>')


def mark(u, mode="glow", col=None, bg=INK, small=False, animate=False, stream=False, filters=True, focus=None):
    """focus: "in" | "orb" | "out" highlights one step (integrate, analyse, decide) and dims the rest."""
    F = {None: {}, "in": dict(halo=.55, arrows=1, streams=1, ends=1, out=.3, port=.4, orb=.5),
         "orb": dict(halo=1, arrows=.35, streams=0, ends=.55, out=.3, port=.4, orb=1),
         "out": dict(halo=.45, arrows=.35, streams=0, ends=.55, out=1, port=1, orb=.55)}[focus]
    def op(k):
        v = F.get(k)
        return "" if v is None or v == 1 else f' opacity="{v}"'
    c = col
    flat = mode != "glow"
    glow = not flat and not c
    on = animate and glow
    ph = {"in", "orb", "out"} if focus is None else {focus}   # which parts move (step icons move only their own part)
    w = 5.2 if small else 3.0
    hw, tw = (5.6, 2.1) if small else (4.8, 1.5)
    orb_r, socket = 13.5, 1.8
    node_r, knock = (5.4, 1.3) if small else (4.0, 1.2)
    pr, ps, dr = (8.0, 3.4, 3.5) if small else (6.5, 2.3, 3.0)
    port_out = pr + ps / 2
    ring_c = c or (CY_DEEP if flat else CY)
    feed_c = c or (CY_DEEP if flat else CY)
    green = c or (GR_DEEP if flat else GR)
    r_base, r_tip = R + w / 2 - 0.3, orb_r + socket - 0.4
    glt = f' filter="url(#gl{u})"' if (glow and filters) else ""
    d, s = [], []

    if glow:
        d.append(f'<radialGradient id="o{u}" cx="0.36" cy="0.3" r="0.78"><stop offset="0" stop-color="#C8FFF6"/><stop offset="0.38" stop-color="#34D9C4"/><stop offset="0.78" stop-color="#0E8C93"/><stop offset="1" stop-color="#0A4E63"/></radialGradient>')
        d.append(f'<radialGradient id="h{u}"><stop offset="0.45" stop-color="#2EE0CF" stop-opacity="0.34"/><stop offset="1" stop-color="#2EE0CF" stop-opacity="0"/></radialGradient>')
        d.append(f'<radialGradient id="nd{u}" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#8EF6F0"/><stop offset="1" stop-color="#16AFC2"/></radialGradient>')
        if on and filters:
            d.append(f'<filter id="gl{u}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
        halo = f'<circle cx="0" cy="0" r="{orb_r * 2.2:.1f}" fill="url(#h{u})"/>'
        if on and "orb" in ph:
            halo = f'<g>{slow_pulse(1, 1.3)}{halo}</g>'
        hs = ' scale(1.3)' if focus == "orb" else ''
        s.append(f'<g id="halo" transform="translate(50 50){hs}"{op("halo")}>{halo}</g>')
        if focus == "out":
            d.append(f'<radialGradient id="gg{u}"><stop offset="0" stop-color="{GR}" stop-opacity="0.45"/><stop offset="1" stop-color="{GR}" stop-opacity="0"/></radialGradient>')
            s.append(f'<ellipse cx="76" cy="50" rx="17" ry="12" fill="url(#gg{u})"/>')

    # ---------- the ring
    s.append(f'<circle id="ring" cx="50" cy="50" r="{R}" fill="none" stroke="{ring_c}" stroke-width="{w}"/>')
    if on and "orb" in ph:
        L = math.pi * R
        st = DEC + 180
        a1_, a2_ = arcd(R, st, st + 90), arcd(R, st + 90, st + 180)
        b1_, b2_ = arcd(R, st, st - 90, sweep=0), arcd(R, st - 90, st - 180, sweep=0)
        for path in (f"{a1_} {a2_[a2_.index('A'):]}", f"{b1_} {b2_[b2_.index('A'):]}"):
            s.append(f'<path d="{path}" fill="none" stroke="#FFFFFF" stroke-width="{w * 0.45:.2f}" stroke-linecap="round" stroke-dasharray="14 260" stroke-dashoffset="14" opacity="0"{glt}>'
                     f'<animate attributeName="stroke-dashoffset" dur="{T}s" repeatCount="indefinite" keyTimes="0;{kt([1.45, 2.3])};1" values="14;14;{-L:.2f};{-L:.2f}" calcMode="spline" keySplines="0 0 1 1;0.42 0 0.58 1;0 0 1 1"/>'
                     + anim("opacity", [1.45, 1.6, 2.15, 2.3], [0, 0.75, 0.75, 0]) + "</path>")

    # ---------- three arrows in, tapered to the orb
    feeds = []
    for i, a in enumerate(FEEDS):
        fc = feed_c
        if glow:
            gid = f"b{u}{i}"
            p0, p1 = pt(r_base, a), pt(r_tip, a)
            d.append(f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{p0[0]:.2f}" y1="{p0[1]:.2f}" x2="{p1[0]:.2f}" y2="{p1[1]:.2f}">'
                     f'<stop offset="0" stop-color="{CY}"/><stop offset="1" stop-color="{CY_LINK}"/></linearGradient>')
            fc = f"url(#{gid})"
        bd = blade(a, r_base, r_tip, hw, tw)
        feeds.append(f'<path d="{bd}" fill="{fc}" stroke="{fc}" stroke-width="0.6" stroke-linejoin="round"/>')
        if on and "in" in ph:
            o = IN_OFF[a]
            feeds.append(f'<path d="{bd}" fill="#FFFFFF" opacity="0">' + anim("opacity", [0.55 + o, 0.76 + o, 1.0 + o], [0, 0.4, 0]) + "</path>")
    s.append(f'<g id="arrows-in"{op("arrows")}>{"".join(feeds)}</g>')

    # ---------- dotted data streams with an arrowhead at the orb (large sizes)
    if stream and not small and F.get("streams", 1):
        dot_c = bg if c else "#FFFFFF"
        parts = []
        for a in FEEDS:
            r = R - node_r - 3.2
            while r > orb_r + socket + 6.2:
                x, y = pt(r, a)
                parts.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="0.72" fill="{dot_c}" fill-opacity="{0.92 if glow else 1}"/>')
                r -= 3.3
            t = math.radians(a)
            ux, uy, nx, ny = math.cos(t), math.sin(t), -math.sin(t), math.cos(t)
            tip = pt(orb_r + socket + 1.6, a)
            back = pt(orb_r + socket + 4.4, a)
            parts.append(f'<path d="M{P(tip)} L{back[0] + nx * 1.7:.2f} {back[1] + ny * 1.7:.2f} L{back[0] - nx * 1.7:.2f} {back[1] - ny * 1.7:.2f} Z" fill="{dot_c}"/>')
        s.append(f'<g id="data-streams">{"".join(parts)}</g>')

    if on and "in" in ph:   # waves radiate in from each endpoint, with a data dot travelling to the orb
        reach = R - (orb_r + socket) - 1.0
        for a in FEEDS:
            o = IN_OFF[a]
            e = pt(R, a)
            s.append(wave(e, a + 180, node_r + 1.4, reach, 24, 0.10 + o, 0.95 + o, CY_LINK, 1.9, glt=glt))
            s.append(wave(e, a + 180, node_r + 1.4, reach, 24, 0.38 + o, 1.23 + o, CY_LINK, 1.6, peak=0.7, glt=glt))
            s.append(f'<circle cx="0" cy="0" r="1.8" fill="#FFFFFF" opacity="0"{glt}>'
                     + motion(pt(R - node_r, a), pt(orb_r + socket, a), 0.12 + o, 0.92 + o, "0.42 0 1 1")
                     + anim("opacity", [0.12 + o, 0.2 + o, 0.8 + o, 0.92 + o], [0, 1, 1, 0]) + "</circle>")

    # ---------- the fourth arrow points out: wide at the orb, narrowing to its tip at the team port
    o_base, o_tip = orb_r + socket - 0.4, R - port_out + 0.4
    oc = green
    if glow:
        p0, p1 = pt(o_base, DEC), pt(o_tip, DEC)
        d.append(f'<linearGradient id="og{u}" gradientUnits="userSpaceOnUse" x1="{p0[0]:.2f}" y1="{p0[1]:.2f}" x2="{p1[0]:.2f}" y2="{p1[1]:.2f}">'
                 f'<stop offset="0" stop-color="{GR}"/><stop offset="1" stop-color="{MINT}"/></linearGradient>')
        oc = f"url(#og{u})"
    ob = blade(DEC, o_base, o_tip, hw, tw)
    s.append(f'<path id="arrow-out" d="{ob}" fill="{oc}" stroke="{oc}" stroke-width="0.6" stroke-linejoin="round"{op("out")}/>')
    if on and "out" in ph:
        q0, q1 = pt(o_base + 1.0, DEC), pt(o_tip, DEC)
        s.append(f'<path d="{ob}" fill="#FFFFFF" opacity="0">' + anim("opacity", [1.88, 2.05, 2.28], [0, 0.45, 0]) + "</path>")
        s.append(wave((50, 50), DEC, orb_r + socket + 1.2, R - port_out - 0.6, 14, 1.45, 2.3, GR, 2.2, glt=glt))
        s.append(wave((50, 50), DEC, orb_r + socket + 1.2, R - port_out - 0.6, 14, 1.75, 2.6, GR, 1.8, peak=0.7, glt=glt))
        s.append(f'<circle cx="0" cy="0" r="2.0" fill="{MINT}" opacity="0"{glt}>'
                 + motion(q0, q1, 1.5, 2.25, "0.42 0 0.58 1") + anim("opacity", [1.5, 1.6, 2.15, 2.25], [0, 1, 1, 0]) + "</circle>")

    # ---------- simple endpoints where the arrows leave the ring
    nodes = []
    for a in FEEDS:
        x, y = pt(R, a)
        if glow:
            nodes.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{node_r}" fill="url(#nd{u})" stroke="{INK}" stroke-width="{knock}"/>')
        else:
            nodes.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{node_r}" fill="{feed_c}" stroke="{bg}" stroke-width="{knock}"/>')
    s.append(f'<g id="endpoints"{op("ends")}>{"".join(nodes)}</g>')

    # ---------- the One WS AI orb (pulses slowly when animated)
    s.append(f'<circle id="orb-socket" cx="50" cy="50" r="{orb_r + socket:.2f}" fill="{bg if (flat or c) else "#0D2A3D"}"/>')
    if c:
        body = (f'<circle cx="50" cy="50" r="{orb_r}" fill="{c}"/>'
                f'<ellipse cx="{50 - orb_r * 0.32:.2f}" cy="{50 - orb_r * 0.4:.2f}" rx="{orb_r * 0.36:.2f}" ry="{orb_r * 0.2:.2f}" fill="{bg}"/>')
    else:
        body = (f'<circle cx="50" cy="50" r="{orb_r}" fill="{TEAL if flat else f"url(#o{u})"}"/>'
                f'<ellipse cx="{50 - orb_r * 0.33:.2f}" cy="{50 - orb_r * 0.42:.2f}" rx="{orb_r * 0.42:.2f}" ry="{orb_r * 0.24:.2f}" fill="#FFFFFF" fill-opacity="{0.5 if flat else 0.42}"/>')
    if on and "orb" in ph:
        body += (f'<circle cx="50" cy="50" r="{orb_r}" fill="#E8FFFB" opacity="0"><animate attributeName="opacity" dur="{T}s" repeatCount="indefinite" calcMode="spline" '
                 f'keyTimes="0;0.5;1" values="0;0.24;0" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/></circle>')
        body = f'<g transform="translate(50 50)"><g>{slow_pulse(1, 1.08)}<g transform="translate(-50 -50)">{body}</g></g></g>'
    s.append(f'<g id="orb"{op("orb")}>{body}</g>')

    # ---------- the team port (pings when the decision lands)
    x, y = pt(R, DEC)
    s.append(f'<g id="team-port"{op("port")}><circle cx="{x:.2f}" cy="{y:.2f}" r="{pr}" fill="{bg if (flat or c) else INK}" stroke="{green}" stroke-width="{ps}"/>'
             f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{dr}" fill="{green}"/></g>')
    if on and "out" in ph:
        s.append(f'<g transform="translate({x:.2f} {y:.2f})"><g>'
                 f'<animateTransform attributeName="transform" type="scale" dur="{T}s" repeatCount="indefinite" keyTimes="0;{kt([2.2, 2.9])};1" values="1;1;1.9;1.9"/>'
                 f'<circle cx="0" cy="0" r="{port_out * 0.95:.2f}" fill="{GR}" opacity="0">' + anim("opacity", [2.2, 2.3, 2.9], [0, 0.55, 0]) + "</circle></g></g>")
    return (f"<defs>{''.join(d)}</defs>" if d else "") + "".join(s)


# geometry for placing labels around the mark (fractions of the mark box)
def endpoint_xy(angle):
    x, y = pt(R, angle)
    return x / 100, y / 100
