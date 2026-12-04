"""OneIWS v8: Signal ring + pulse lines, with light arrows (in from the three endpoints, out to the green one)
and a looping animation whose waves show the direction of flow. viewBox 0 0 100 100."""
import math
from v7 import (pt, P, arc, sweep_col, lin, CY, CY_LINK, CY_DEEP, GR, GR_DEEP, MINT, WH, INK, TEAL,
                R, ORB, DEC, ENDS, INS)

T = 3.6          # loop length in seconds
IN_OFF = {-135: 0.0, 45: 0.15, 135: 0.30}


def f4(x):
    return f"{x:.4f}"


def kt(times):
    return ";".join(f4(min(max(t / T, 0), 1)) for t in times)


def dart_local(k=1.0):
    L, W, n = 4.8 * k, 4.6 * k, 1.1 * k
    pts = [(0.54 * L, 0), (-0.46 * L, -W / 2), (-0.46 * L + n, 0), (-0.46 * L, W / 2)]
    return "M" + " L".join(P(p) for p in pts) + " Z"


def pulse_scale(times, vals):
    return (f'<animateTransform attributeName="transform" type="scale" dur="{T}s" repeatCount="indefinite" '
            f'keyTimes="0;{kt(times)};1" values="{vals[0]};{";".join(str(v) for v in vals)};{vals[-1]}"/>')


def opacity(times, vals):
    return (f'<animate attributeName="opacity" dur="{T}s" repeatCount="indefinite" '
            f'keyTimes="0;{kt(times)};1" values="{vals[0]};{";".join(str(v) for v in vals)};{vals[-1]}"/>')


def motion(p0, p1, t0, t1, spline):
    return (f'<animateMotion dur="{T}s" repeatCount="indefinite" calcMode="spline" keyPoints="0;0;1;1" '
            f'keyTimes="0;{kt([t0, t1])};1" keySplines="0 0 1 1;{spline};0 0 1 1" path="M{P(p0)} L{P(p1)}"/>')


def wave(center, a_dir, r0, r1, span, t0, t1, stroke, width, peak=0.95, steps=6):
    radii = [r0 + (r1 - r0) * k / (steps - 1) for k in range(steps)]
    ds = [arc(r, a_dir - span, a_dir + span, center) for r in radii]
    times = [t0 + (t1 - t0) * k / (steps - 1) for k in range(steps)]
    return (f'<path d="{ds[0]}" fill="none" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" opacity="0">'
            f'<animate attributeName="d" dur="{T}s" repeatCount="indefinite" keyTimes="0;{kt(times)};1" values="{ds[0]};{";".join(ds)};{ds[-1]}"/>'
            + opacity([t0, t0 + 0.12 * (t1 - t0), t0 + 0.6 * (t1 - t0), t1], [0, peak, peak * 0.75, 0]) + "</path>")


def mark(u, mode="glow", col=None, bg=INK, small=False, animate=False, orbit=True, ring_w=None):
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
    glt = f' filter="url(#gl{u})"' if glow else ""
    d, s = [], []
    if glow:
        d.append(f'<radialGradient id="orb{u}" cx="0.36" cy="0.30" r="0.78"><stop offset="0" stop-color="#B9FFF2"/><stop offset="0.38" stop-color="#2FCFB8"/><stop offset="0.80" stop-color="#0D6F7E"/><stop offset="1" stop-color="#083C50"/></radialGradient>')
        d.append(f'<radialGradient id="halo{u}" cx="0.5" cy="0.5" r="0.5"><stop offset="0.45" stop-color="#2EE0CF" stop-opacity="0.32"/><stop offset="1" stop-color="#2EE0CF" stop-opacity="0"/></radialGradient>')
        d.append(f'<radialGradient id="dot{u}" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#8EF6F0"/><stop offset="1" stop-color="#16AFC2"/></radialGradient>')
        d.append(f'<filter id="gc{u}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
        d.append(f'<filter id="gg{u}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
        d.append(f'<filter id="gl{u}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
        halo = f'<circle cx="0" cy="0" r="30" fill="url(#halo{u})"/>'
        if animate:
            s.append(f'<g transform="translate(50 50)"><g>{pulse_scale([1.05, 1.35, 1.85], [1, 1.24, 1])}{halo}</g></g>')
        else:
            s.append(f'<g transform="translate(50 50)">{halo}</g>')

    # ---------- colour-sweep ring (unchanged from v7 · 01)
    rw = 9.5 if small else 7
    w_ring = ring_w if ring_w is not None else rw - 0.5
    parts = []
    for i, a in enumerate(ENDS):
        a0, a1 = a + 14, a + 76
        if c:
            stroke = c
        else:
            gid = f"sw{u}{i}"
            d.append(lin(gid, pt(R, a0), pt(R, a1), [(k / 4, sweep_col(a0 + (a1 - a0) * k / 4, flat), 1) for k in range(5)]))
            stroke = f"url(#{gid})"
        parts.append(f'<path d="{arc(R, a0, a1)}" stroke="{stroke}"/>')
    s.append(f'<g fill="none" stroke-width="{w_ring}" stroke-linecap="round"{gfc}>' + "".join(parts) + "</g>")
    if glow:
        s.append(f'<g fill="none" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="{w_ring * 0.17:.2f}" stroke-linecap="round">'
                 + "".join(f'<path d="{arc(R + w_ring * 0.277, a + 18, a + 72)}"/>' for a in ENDS) + "</g>")
    if animate and glow:  # light running round the ring into the green endpoint
        L = math.pi * R
        top = f"{arc(R, 135, 225)} {arc(R, 225, 315)[arc(R, 225, 315).index('A'):]}"
        bot = f"{arc(R, 135, 45, sweep=0)} {arc(R, 45, -45, sweep=0)[arc(R, 45, -45, sweep=0).index('A'):]}"
        for path in (top, bot):
            s.append(f'<path d="{path}" fill="none" stroke="#FFFFFF" stroke-width="{w_ring * 0.4:.2f}" stroke-linecap="round" stroke-dasharray="14 260" stroke-dashoffset="14" opacity="0"{glt}>'
                     f'<animate attributeName="stroke-dashoffset" dur="{T}s" repeatCount="indefinite" keyTimes="0;{kt([1.45, 2.3])};1" values="14;14;{-L:.2f};{-L:.2f}" calcMode="spline" keySplines="0 0 1 1;0.42 0 0.58 1;0 0 1 1"/>'
                     + opacity([1.45, 1.6, 2.15, 2.3], [0, 0.75, 0.75, 0]) + "</path>")

    # ---------- pulse lines
    lw = 4.2 if small else 2.6
    dw = 5.0 if small else 3.2
    g = []
    for i, a in enumerate(INS):
        p0, p1 = pt(30.8, a), pt(19.6, a)
        if c or flat:
            stroke = cyan
        else:
            gid = f"pl{u}{i}"
            d.append(lin(gid, p0, p1, [(0, CY, 0.3), (1, CY_LINK, 1)]))
            stroke = f"url(#{gid})"
        g.append(f'<path d="M{P(p0)} L{P(p1)}" stroke="{stroke}"/>')
    s.append(f'<g fill="none" stroke-width="{lw}" stroke-linecap="round">' + "".join(g) + "</g>")
    q0, q1 = pt(19.6, DEC), pt(30.2, DEC)
    if c or flat:
        dstroke = green
    else:
        d.append(lin(f"pd{u}", q0, q1, [(0, GR, 0.35), (1, GR, 1)]))
        dstroke = f"url(#pd{u})"
    s.append(f'<path d="M{P(q0)} L{P(q1)}" stroke="{dstroke}" stroke-width="{dw}" stroke-linecap="round"{gfg}/>')

    # ---------- animation: waves and pulses travel from the endpoints into the orb
    if animate and glow:
        for a in INS:
            o = IN_OFF[a]
            e = pt(R, a)
            s.append(wave(e, a + 180, 8.4, 18.5, 24, 0.10 + o, 0.95 + o, CY_LINK, 1.9))
            s.append(wave(e, a + 180, 8.4, 18.5, 24, 0.38 + o, 1.23 + o, CY_LINK, 1.6, peak=0.7))
            s.append(f'<circle cx="0" cy="0" r="1.8" fill="#FFFFFF" opacity="0"{glt}>'
                     + motion(pt(31.5, a), pt(16.5, a), 0.12 + o, 0.92 + o, "0.42 0 1 1")
                     + opacity([0.12 + o, 0.2 + o, 0.8 + o, 0.92 + o], [0, 1, 1, 0]) + "</circle>")
        s.append(f'<circle cx="0" cy="0" r="2.0" fill="{MINT}" opacity="0"{glt}>'
                 + motion(pt(16.5, DEC), pt(31.0, DEC), 1.5, 2.25, "0.42 0 0.58 1")
                 + opacity([1.5, 1.6, 2.15, 2.25], [0, 1, 1, 0]) + "</circle>")

    # ---------- light arrows: in from the three endpoints, out to the green endpoint
    k = 1.3 if small else 1.0
    in_fill = c or (CY_DEEP if flat else "#F4FFFF")
    out_fill = c or (GR_DEEP if flat else MINT)
    for a in INS:
        x, y = pt(24.0 if not small else 24.6, a)
        body = f'<path d="{dart_local(k)}" fill="{in_fill}" stroke="{in_fill}" stroke-width="0.5" stroke-linejoin="round"{glt}/>'
        if animate and glow:
            o = IN_OFF[a]
            body = f'<g>{pulse_scale([0.6 + o, 0.76 + o, 0.98 + o], [1, 1.4, 1])}{body}</g>'
        s.append(f'<g transform="translate({x:.2f} {y:.2f}) rotate({a + 180})">{body}</g>')
    x, y = pt(26.0 if not small else 25.4, DEC)
    body = f'<path d="{dart_local(k)}" fill="{out_fill}" stroke="{out_fill}" stroke-width="0.5" stroke-linejoin="round"{glt}/>'
    if animate and glow:
        body = f'<g>{pulse_scale([1.88, 2.05, 2.28], [1, 1.4, 1])}{body}</g>'
    s.append(f'<g transform="translate({x:.2f} {y:.2f}) rotate({DEC})">{body}</g>')

    # ---------- orb + orbit (unchanged)
    s.append(f'<circle cx="50" cy="50" r="{ORB}" fill="{orbc}"/>')
    if not c:
        s.append(f'<ellipse cx="43" cy="42" rx="{7 if not small else 6}" ry="{4.2 if not small else 3.6}" fill="#FFFFFF" fill-opacity="{0.5 if flat else 0.42}"/>')
    if animate and glow:  # the orb thinks
        s.append(f'<circle cx="50" cy="50" r="{ORB}" fill="#E8FFFB" opacity="0">' + opacity([1.1, 1.3, 1.7], [0, 0.22, 0]) + "</circle>")
    if orbit and not small:
        oc = (INK if c == "#FFFFFF" else "#FFFFFF") if c else ("#FFFFFF" if flat else WH)
        s.append(f'<path d="M27 58 A24 8.5 -24 0 0 73.5 39" fill="none" stroke="{oc}" stroke-opacity="{0.9 if (flat or c) else 0.7}" stroke-width="1.6" stroke-linecap="round"/>')

    # ---------- animation: green waves carry the decision out to the green endpoint
    if animate and glow:
        s.append(wave((50, 50), DEC, 21.0, 29.4, 14, 1.45, 2.3, GR, 2.2))
        s.append(wave((50, 50), DEC, 21.0, 29.4, 14, 1.75, 2.6, GR, 1.8, peak=0.7))
        gx, gy = pt(R, DEC)
        s.append(f'<g transform="translate({gx:.2f} {gy:.2f})"><g>{pulse_scale([2.2, 2.9], [1, 1.9])}'
                 f'<circle cx="0" cy="0" r="7.4" fill="{GR}" opacity="0">' + opacity([2.2, 2.3, 2.9], [0, 0.55, 0]) + "</circle></g></g>")

    # ---------- the four endpoints (unchanged)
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
