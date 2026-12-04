"""OneIWS v7: Design A with a new outer ring (the circle that holds the four endpoints) and new
connections into the orb (not necessarily arrows). Orb, orbit line and the four endpoints are unchanged."""
import math

CY, CY_LINK, CY_DEEP = "#22D3EE", "#5FE9F2", "#0FB0CC"
GR, GR_DEEP, MINT = "#34E39A", "#16A36A", "#B8FFE0"
WH, INK, TEAL = "#F2FAFF", "#06111F", "#14B8A6"
FAR, FAR_FLAT = "#1592B5", "#0B6E8A"   # far side of the colour sweep
R, ORB, DEC = 38, 19, -45
ENDS = [-135, -45, 45, 135]
INS = [-135, 45, 135]


def pt(r, a, c=(50, 50)):
    t = math.radians(a)
    return (c[0] + r * math.cos(t), c[1] + r * math.sin(t))


def P(p):
    return f"{p[0]:.2f} {p[1]:.2f}"


def arc(r, a0, a1, c=(50, 50), sweep=1):
    return f"M{P(pt(r, a0, c))} A{r} {r} 0 0 {sweep} {P(pt(r, a1, c))}"


def chev(tip, a, s, inward=True):
    p = math.radians(a)
    k = 0.75 if inward else 2.39
    l = (tip[0] + s * math.cos(p + k), tip[1] + s * math.sin(p + k))
    r = (tip[0] + s * math.cos(p - k), tip[1] + s * math.sin(p - k))
    return f"M{P(l)} L{P(tip)} L{P(r)}"


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def mix(a, b, t):
    A, B = hexrgb(a), hexrgb(b)
    return "#" + "".join(f"{round(A[i] + (B[i] - A[i]) * t):02X}" for i in range(3))


def sweep_col(theta, flat=False):
    """Colour of the ring at angle theta: green at the decision endpoint, cyan, then deep on the far side."""
    d = abs(((theta - DEC) + 180) % 360 - 180) / 180  # 0 at the decision endpoint, 1 opposite
    g, c, f = (GR_DEEP, CY_DEEP, FAR_FLAT) if flat else (GR, CY, FAR)
    return mix(g, c, d / 0.42) if d < 0.42 else mix(c, f, (d - 0.42) / 0.58)


def lin(gid, p0, p1, stops):
    s = "".join(f'<stop offset="{o:.3f}" stop-color="{c}" stop-opacity="{op}"/>' for o, c, op in stops)
    return (f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{p0[0]:.2f}" y1="{p0[1]:.2f}" '
            f'x2="{p1[0]:.2f}" y2="{p1[1]:.2f}">{s}</linearGradient>')


RINGS = {
    "current": "Today's ring",
    "sweep": "Colour sweep ring",
    "ticks": "Data dial",
    "bus": "Twin-track bus",
    "frame": "Workspace frame",
    "swirl": "Momentum ring",
}
LINKS = {
    "current": "Today's arrows",
    "waves": "Signal waves",
    "pulse": "Pulse lines",
    "streams": "Streams",
    "dots": "Data dots",
}


def mark(u, ring="current", links="current", mode="glow", col=None, bg=INK, small=False, orbit=True):
    c = col
    flat = mode != "glow"
    glow = not flat and not c
    cyan = c or (CY_DEEP if flat else CY_LINK)
    green = c or (GR_DEEP if flat else GR)
    portc = c or (CY_DEEP if flat else CY)
    dotc = c or (CY_DEEP if flat else f"url(#dot{u})")
    orbc = c or (TEAL if flat else f"url(#orb{u})")
    gfc = f' filter="url(#gc{u})"' if glow else ""
    gfg = f' filter="url(#gg{u})"' if glow else ""
    d, s = [], []
    if glow:
        d.append(f'<linearGradient id="rg{u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.45" stop-color="{CY}"/><stop offset="1" stop-color="{TEAL}"/></linearGradient>')
        d.append(f'<radialGradient id="orb{u}" cx="0.36" cy="0.30" r="0.78"><stop offset="0" stop-color="#B9FFF2"/><stop offset="0.38" stop-color="#2FCFB8"/><stop offset="0.80" stop-color="#0D6F7E"/><stop offset="1" stop-color="#083C50"/></radialGradient>')
        d.append(f'<radialGradient id="halo{u}" cx="0.5" cy="0.5" r="0.5"><stop offset="0.45" stop-color="#2EE0CF" stop-opacity="0.32"/><stop offset="1" stop-color="#2EE0CF" stop-opacity="0"/></radialGradient>')
        d.append(f'<radialGradient id="dot{u}" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#8EF6F0"/><stop offset="1" stop-color="#16AFC2"/></radialGradient>')
        d.append(f'<filter id="gc{u}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
        d.append(f'<filter id="gg{u}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
        s.append(f'<circle cx="50" cy="50" r="30" fill="url(#halo{u})"/>')

    # ================= the outer ring =================
    rw = 9.5 if small else 7
    if ring == "current":
        rc = c or (CY_DEEP if flat else f"url(#rg{u})")
        s.append(f'<g fill="none" stroke="{rc}" stroke-width="{rw}" stroke-linecap="round"{gfc}>'
                 + "".join(f'<path d="{arc(R, a + 14, a + 76)}"/>' for a in ENDS) + "</g>")
    elif ring == "sweep":
        parts = []
        for i, a in enumerate(ENDS):
            a0, a1 = a + 14, a + 76
            if c:
                stroke = c
            else:
                gid = f"sw{u}{i}"
                stops = [(k / 4, sweep_col(a0 + (a1 - a0) * k / 4, flat), 1) for k in range(5)]
                d.append(lin(gid, pt(R, a0), pt(R, a1), stops))
                stroke = f"url(#{gid})"
            parts.append(f'<path d="{arc(R, a0, a1)}" stroke="{stroke}"/>')
        s.append(f'<g fill="none" stroke-width="{rw - 0.5}" stroke-linecap="round"{gfc}>' + "".join(parts) + "</g>")
        if glow:  # glassy highlight along the outer edge
            s.append('<g fill="none" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="1.1" stroke-linecap="round">'
                     + "".join(f'<path d="{arc(R + 1.8, a + 18, a + 72)}"/>' for a in ENDS) + "</g>")
    elif ring == "ticks":
        ticks = []
        n = 11 if small else 17
        for a in ENDS:
            for k in range(n):
                th = a + 16 + (58 * k / (n - 1))
                col_ = c or sweep_col(th, flat)
                r0, r1 = (34.6, 41.4) if not small else (33.8, 42.2)
                ticks.append(f'<path d="M{P(pt(r0, th))} L{P(pt(r1, th))}" stroke="{col_}"/>')
        s.append(f'<g fill="none" stroke-width="{1.7 if not small else 2.8}" stroke-linecap="round"{gfc}>' + "".join(ticks) + "</g>")
    elif ring == "bus":
        rc = c or (CY_DEEP if flat else f"url(#rg{u})")
        w = 2.0 if not small else 3.2
        s.append(f'<g fill="none" stroke="{rc}" stroke-width="{w}" stroke-linecap="round"{gfc}>'
                 + "".join(f'<path d="{arc(R - 2.9, a + 15, a + 75)}"/><path d="{arc(R + 2.9, a + 13, a + 77)}"/>' for a in ENDS) + "</g>")
        if not small:  # data packets riding the bus
            pk = c or (WH if not flat else CY_DEEP)
            s.append("".join(f'<circle cx="{pt(R, a + 45)[0]:.2f}" cy="{pt(R, a + 45)[1]:.2f}" r="1.35" fill="{pk}"/>' for a in ENDS))
    elif ring == "frame":
        rc = c or (CY_DEEP if flat else f"url(#rg{u})")
        s.append(f'<rect x="19" y="19" width="62" height="62" rx="14" fill="none" stroke="{rc}" stroke-width="{rw - 0.5}"{gfc}/>')
    elif ring == "swirl":
        rc = c or (CY_DEEP if flat else f"url(#rg{u})")
        paths = []
        for a in ENDS:
            pts = [pt(35.4 + 5.2 * (k / 24), a + 15 + 60 * k / 24) for k in range(25)]
            paths.append("M" + " L".join(P(p) for p in pts))
        s.append(f'<g fill="none" stroke="{rc}" stroke-width="{rw - 1}" stroke-linecap="round" stroke-linejoin="round"{gfc}>'
                 + "".join(f'<path d="{p}"/>' for p in paths) + "</g>")

    # ================= the connections =================
    lw = 4.2 if small else 2.6
    dw = 5.0 if small else 3.2
    if links == "current":
        lk = "".join(f'<path d="M{P(pt(R - 7.4, a))} L{P(pt(ORB + 1.6, a))}"/>' for a in INS)
        if not small:
            lk += "".join(f'<path d="{chev(pt(25.5, a), a, 3.6)}"/>' for a in INS)
        s.append(f'<g fill="none" stroke="{cyan}" stroke-width="{lw}" stroke-linecap="round" stroke-linejoin="round">{lk}</g>')
        s.append(f'<g fill="none" stroke="{green}" stroke-width="{dw}" stroke-linecap="round" stroke-linejoin="round"{gfg}><path d="M{P(pt(ORB + 2, DEC))} L{P(pt(R - 8.8, DEC))}"/>'
                 f'<path d="{chev(pt(R - 8.8, DEC), DEC, 4.6 if small else 3.9, False)}"/></g>')
    elif links == "waves":
        radii = [9.6, 13.0, 16.4] if not small else [10.5, 15.5]
        ops = [1.0, 0.72, 0.45] if not small else [1.0, 0.7]
        span = 27 if not small else 30
        w = 2.2 if not small else 3.4
        g = []
        for a in INS:
            cen = pt(R, a)
            for rho, op in zip(radii, ops):
                g.append(f'<path d="{arc(rho, a + 180 - span, a + 180 + span, cen)}" stroke-opacity="{op}"/>')
        s.append(f'<g fill="none" stroke="{cyan}" stroke-width="{w}" stroke-linecap="round"{gfc}>' + "".join(g) + "</g>")
        dr = [(23.2, 15, 0.55), (26.8, 12.5, 1.0)] if not small else [(25.0, 15, 1.0)]
        s.append(f'<g fill="none" stroke="{green}" stroke-width="{w + 0.6}" stroke-linecap="round"{gfg}>'
                 + "".join(f'<path d="{arc(rho, DEC - sp, DEC + sp)}" stroke-opacity="{op}"/>' for rho, sp, op in dr) + "</g>")
    elif links == "pulse":
        g = []
        for i, a in enumerate(INS):
            p0, p1 = pt(30.8, a), pt(19.6, a)
            if c or flat:
                stroke = cyan
            else:
                gid = f"pl{u}{i}"
                d.append(lin(gid, p0, p1, [(0, CY, 0.25), (1, CY_LINK, 1)]))
                stroke = f"url(#{gid})"
            g.append(f'<path d="M{P(p0)} L{P(p1)}" stroke="{stroke}"/>')
        s.append(f'<g fill="none" stroke-width="{lw}" stroke-linecap="round">' + "".join(g) + "</g>")
        pk = c or (WH if not flat else CY_DEEP)
        if not small:
            s.append(f'<g{gfc}>' + "".join(f'<circle cx="{pt(23.4, a)[0]:.2f}" cy="{pt(23.4, a)[1]:.2f}" r="2.1" fill="{pk}"/>' for a in INS) + "</g>")
        q0, q1 = pt(19.6, DEC), pt(30.2, DEC)
        if c or flat:
            dstroke = green
        else:
            d.append(lin(f"pd{u}", q0, q1, [(0, GR, 0.35), (1, GR, 1)]))
            dstroke = f"url(#pd{u})"
        s.append(f'<g{gfg}><path d="M{P(q0)} L{P(q1)}" stroke="{dstroke}" stroke-width="{dw}" stroke-linecap="round"/>'
                 + (f'<circle cx="{pt(26.4, DEC)[0]:.2f}" cy="{pt(26.4, DEC)[1]:.2f}" r="2.3" fill="{c or (MINT if not flat else GR_DEEP)}"/>' if not small else "") + "</g>")
    elif links == "streams":
        g = []
        for a in INS:
            p0, cp, p1 = pt(30.8, a), pt(27.0, a + 10), pt(19.8, a + 30)
            g.append(f'<path d="M{P(p0)} Q{P(cp)} {P(p1)}"/>')
        s.append(f'<g fill="none" stroke="{cyan}" stroke-width="{lw}" stroke-linecap="round"{gfc}>' + "".join(g) + "</g>")
        s.append(f'<path d="M{P(pt(19.8, DEC))} L{P(pt(30.2, DEC))}" stroke="{green}" stroke-width="{dw}" stroke-linecap="round"{gfg}/>')
    elif links == "dots":
        steps = [(28.6, 1.2), (25.1, 1.6), (21.5, 2.0)] if not small else [(27.4, 1.9), (22.2, 2.6)]
        s.append(f'<g fill="{cyan}"{gfc}>' + "".join(f'<circle cx="{pt(r_, a)[0]:.2f}" cy="{pt(r_, a)[1]:.2f}" r="{rr}"/>' for a in INS for r_, rr in steps) + "</g>")
        dsteps = [(21.8, 1.5), (25.0, 1.85), (28.1, 2.2)] if not small else [(23.0, 2.4), (27.8, 2.8)]
        s.append(f'<g fill="{green}"{gfg}>' + "".join(f'<circle cx="{pt(r_, DEC)[0]:.2f}" cy="{pt(r_, DEC)[1]:.2f}" r="{rr}"/>' for r_, rr in dsteps) + "</g>")

    # ================= orb + orbit (unchanged) =================
    s.append(f'<circle cx="50" cy="50" r="{ORB}" fill="{orbc}"/>')
    if not c:
        s.append(f'<ellipse cx="43" cy="42" rx="{7 if not small else 6}" ry="{4.2 if not small else 3.6}" fill="#FFFFFF" fill-opacity="{0.5 if flat else 0.42}"/>')
    if orbit and not small:
        oc = (INK if c == "#FFFFFF" else "#FFFFFF") if c else ("#FFFFFF" if flat else WH)
        s.append(f'<path d="M27 58 A24 8.5 -24 0 0 73.5 39" fill="none" stroke="{oc}" stroke-opacity="{0.9 if (flat or c) else 0.7}" stroke-width="1.6" stroke-linecap="round"/>')

    # ================= the four endpoints (unchanged) =================
    pr, ps, dr_ = (8, 3.6, 3.4) if small else (7, 2.6, 3)
    for a in ENDS:
        x, y = pt(R, a)
        dec = a == DEC
        ring_c = c or ((GR_DEEP if flat else GR) if dec else portc)
        dot_c = c or ((GR_DEEP if flat else GR) if dec else dotc)
        f = gfg if dec else gfc
        s.append(f'<g{f}><circle cx="{x:.2f}" cy="{y:.2f}" r="{pr}" fill="{bg}" stroke="{ring_c}" stroke-width="{ps}"/>'
                 f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{dr_}" fill="{dot_c}"/></g>')
    return (f"<defs>{''.join(d)}</defs>" if d else "") + "".join(s)


def svg(body, w, label=None, viewbox="0 0 100 100", style=""):
    a = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg viewBox="{viewbox}" width="{w}" height="{w}" {a} style="flex:none;overflow:visible;{style}">{body}</svg>'
