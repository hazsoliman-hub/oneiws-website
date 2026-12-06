"""The hero visual, redrawn layer by layer from the Figma design ("Hero visual · OneIWS mark (v19 motion)").

Coordinates are those of the 520 x 478 hero stage (Figma frame 14:1083 minus 688, 52). Every animated layer
uses the Figma keyframes of one 3.6 s cycle (rotations use their own turn time), so the website plays the
same choreography as the prototype:
data packets run down the three spokes into One WS AI, ripples travel with them, the orb thinks, and a
decision flows out through the port to Workspace & workforce, which glows.
"""
import math

CX, CY = 154, 232
CYCLE = 3.6


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def lerp_stops(stops, p):
    """stops: [(pos, '#hex', alpha)] -> (r, g, b, a) at p."""
    if p <= stops[0][0]:
        return hexrgb(stops[0][1]) + (stops[0][2],)
    for (p0, c0, a0), (p1, c1, a1) in zip(stops, stops[1:]):
        if p0 <= p <= p1:
            t = 0 if p1 == p0 else (p - p0) / (p1 - p0)
            r0, g0, b0 = hexrgb(c0); r1, g1, b1 = hexrgb(c1)
            return (round(r0 + (r1 - r0) * t), round(g0 + (g1 - g0) * t), round(b0 + (b1 - b0) * t), a0 + (a1 - a0) * t)
    return hexrgb(stops[-1][1]) + (stops[-1][2],)


def pt(r, deg):
    a = math.radians(deg)
    return CX + r * math.cos(a), CY + r * math.sin(a)


def angular_stroke(r, width, stops, n=90, start=0.0):
    """An angular-gradient stroke as n short arcs (clockwise from `start` degrees, 0 = 3 o'clock)."""
    out = []
    step = 360 / n
    for k in range(n):
        p = (k + .5) / n
        rr, gg, bb, a = lerp_stops(stops, p)
        if a < .01:
            continue
        a0, a1 = start + k * step - .4, start + (k + 1) * step + .4
        (x0, y0), (x1, y1) = pt(r, a0), pt(r, a1)
        out.append(f'<path d="M{x0:.2f} {y0:.2f}A{r} {r} 0 0 1 {x1:.2f} {y1:.2f}" stroke="rgb({rr},{gg},{bb})" stroke-opacity="{a:.3f}"/>')
    return f'<g fill="none" stroke-width="{width}">' + ''.join(out) + '</g>'


def angular_fill(r, stops, n=120, start=0.0):
    out = []
    step = 360 / n
    for k in range(n):
        p = (k + .5) / n
        rr, gg, bb, a = lerp_stops(stops, p)
        if a < .004:
            continue
        a0, a1 = start + k * step - .3, start + (k + 1) * step + .3
        (x0, y0), (x1, y1) = pt(r, a0), pt(r, a1)
        out.append(f'<path d="M{CX} {CY}L{x0:.2f} {y0:.2f}A{r} {r} 0 0 1 {x1:.2f} {y1:.2f}Z" fill="rgb({rr},{gg},{bb})" fill-opacity="{a:.3f}"/>')
    return '<g>' + ''.join(out) + '</g>'


def glow(fid, radius, color, alpha, spread=0.0):
    """Figma drop shadow (offset 0) as an SVG filter; Figma blur radius = 2 x stdDeviation."""
    src = 'SourceAlpha'
    morph = ''
    if spread:
        morph = f'<feMorphology in="SourceAlpha" operator="dilate" radius="{spread}" result="sp"/>'
        src = 'sp'
    return (f'<filter id="{fid}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="640" height="600" color-interpolation-filters="sRGB">{morph}'
            f'<feGaussianBlur in="{src}" stdDeviation="{radius / 2:.2f}" result="b"/><feFlood flood-color="{color}" flood-opacity="{alpha}"/>'
            f'<feComposite in2="b" operator="in" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')


# ------------------------------------------------------------------ keyframes
CSS = []


def keyframes(name, frames, period=CYCLE):
    """frames: [(seconds, 'decls', timing or None)] -> @keyframes over one period."""
    frames = sorted(frames, key=lambda f: f[0])
    if frames[0][0] > 0:
        frames.insert(0, (0, frames[0][1], None))
    if frames[-1][0] < period:
        frames.append((period, frames[-1][1], None))
    body = ''
    for t, decl, tf in frames:
        pct = f'{t / period * 100:.3f}'.rstrip('0').rstrip('.')
        body += f'{pct}%{{{decl}' + (f';animation-timing-function:{tf}' if tf else '') + '}'
    CSS.append(f'@keyframes {name}{{{body}}}')


def anim(sel, origin, *animations):
    CSS.append(f'{sel}{{transform-box:view-box;transform-origin:{origin[0]}px {origin[1]}px;animation:{", ".join(animations)}}}')


def pulse_op(name, t0, peak, t_peak, t_end, mid=None, t_mid=None):
    fr = [(0, 'opacity:0', None), (t0, 'opacity:0', None), (t_peak, f'opacity:{peak}', None)]
    if mid is not None:
        fr.append((t_mid, f'opacity:{mid}', None))
    fr.append((t_end, 'opacity:0', None))
    keyframes(name, fr)


def build():
    CSS.clear()
    D = []   # defs
    U = []   # layers under the orb
    T = []   # layers over the orb

    # ---------------------------------------------------------- defs
    D.append(glow('hgLp', 7, '#5fe9f2', .95))
    D.append(glow('hgDot', 5.28, '#5ff3e4', .9))
    D.append(glow('hgDisc', 31.68, '#2ee0cf', .28, 1.76))
    D.append('<filter id="hgBlur" filterUnits="userSpaceOnUse" x="-60" y="-60" width="640" height="600"><feGaussianBlur stdDeviation="7"/></filter>')
    D.append(glow('hgRl', 7.04, '#2ee0cf', .9))
    D.append(glow('hgWv1', 5.28, '#e4fffa', .7))
    D.append(glow('hgWv', 5.28, '#5fe9f2', .7))
    D.append(glow('hgPk', 7.92, '#2ee0cf', .9, .88))
    D.append(glow('hgOut', 7.04, '#34e39a', .7))
    D.append(glow('hgDp', 8.8, '#34e39a', 1, .88))
    D.append(glow('hgThink', 5.28, '#5ff3e4', .8))
    D.append(glow('hgPort', 7.04, '#34e39a', .8))
    D.append(glow('hgComet', 9, '#2ee0cf', 1))
    D.append(glow('hgComet2', 6, '#18b4d1', .9))
    D.append('<radialGradient id="hgAura"><stop offset="0" stop-color="#2ee6d6" stop-opacity="0"/><stop offset=".6" stop-color="#2ee6d6" stop-opacity="0"/>'
             '<stop offset=".65" stop-color="#2ee6d6" stop-opacity=".26"/><stop offset=".8" stop-color="#5ff3e4" stop-opacity=".09"/><stop offset="1" stop-color="#5ff3e4" stop-opacity="0"/></radialGradient>')
    D.append('<radialGradient id="hgDiscF"><stop offset="0" stop-color="#17404e"/><stop offset=".55" stop-color="#122f3f"/><stop offset="1" stop-color="#112735"/></radialGradient>')
    D.append('<radialGradient id="hgGloss" cx=".49" cy=".15" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>')
    D.append('<radialGradient id="hgHalo"><stop offset="0" stop-color="#3fe0c5" stop-opacity=".3"/><stop offset=".45" stop-color="#3fe0c5" stop-opacity=".3"/><stop offset="1" stop-color="#128f86" stop-opacity="0"/></radialGradient>')
    D.append('<linearGradient id="hgRing" x1=".11" y1=".13" x2=".81" y2=".93"><stop offset="0" stop-color="#71f0e6"/><stop offset=".5" stop-color="#2dd7d4"/><stop offset="1" stop-color="#18b4d1"/></linearGradient>')
    D.append('<linearGradient id="hgIn1" gradientUnits="userSpaceOnUse" x1="154" y1="114.71" x2="154" y2="187.42"><stop offset="0" stop-color="#3adcd8"/><stop offset="1" stop-color="#7fefe8"/></linearGradient>')
    D.append('<linearGradient id="hgIn2" gradientUnits="userSpaceOnUse" x1="236.9" y1="314.9" x2="185.5" y2="263.5"><stop offset="0" stop-color="#3adcd8"/><stop offset="1" stop-color="#7fefe8"/></linearGradient>')
    D.append('<linearGradient id="hgIn3" gradientUnits="userSpaceOnUse" x1="71.1" y1="314.9" x2="122.5" y2="263.5"><stop offset="0" stop-color="#3adcd8"/><stop offset="1" stop-color="#7fefe8"/></linearGradient>')
    D.append('<linearGradient id="hgDec" gradientUnits="userSpaceOnUse" x1="198.58" y1="232" x2="246" y2="232"><stop offset="0" stop-color="#34e39a"/><stop offset="1" stop-color="#a6fbd7"/></linearGradient>')
    D.append('<radialGradient id="hgEnd" cx=".41" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#8ff6f0"/><stop offset="1" stop-color="#16afc2"/></radialGradient>')

    # ---------------------------------------------------------- leaders (under the mark)
    U.append('<g stroke="#2DD7D4" stroke-opacity=".5" stroke-width="1.25"><path d="M234.39 324.36L330.5 386"/><path d="M73.61 324.36L121.5 386"/></g>')
    U.append('<circle class="h-lp1" cx="121.5" cy="386" r="3.4" fill="#3ADCD8" filter="url(#hgLp)"/>')
    U.append('<circle class="h-lp2" cx="330.5" cy="386" r="3.4" fill="#3ADCD8" filter="url(#hgLp)"/>')
    keyframes('h-lp1o', [(0, 'opacity:0', None), (.04, 'opacity:1', None), (.25, 'opacity:1', None), (.28, 'opacity:0', None)])
    keyframes('h-lp1t', [(0, 'translate:0 0', 'ease-in'), (.28, 'translate:-47.9px -61.63px', None)])
    keyframes('h-lp2o', [(0, 'opacity:0', None), (3.28, 'opacity:0', None), (3.32, 'opacity:1', None), (3.55, 'opacity:1', None), (3.58, 'opacity:0', None)])
    keyframes('h-lp2t', [(0, 'translate:0 0', None), (3.28, 'translate:0 0', 'ease-in'), (3.58, 'translate:-96.1px -61.63px', None), (3.599, 'translate:-96.1px -61.63px', None)])
    anim('.h-lp1', (121.5, 386), 'h-lp1o 3.6s infinite', 'h-lp1t 3.6s infinite')
    anim('.h-lp2', (330.5, 386), 'h-lp2o 3.6s infinite', 'h-lp2t 3.6s infinite')

    # ---------------------------------------------------------- aura, orbit, ticks
    U.append(f'<circle class="h-aura" cx="{CX}" cy="{CY}" r="180.4" fill="url(#hgAura)" opacity=".7"/>')
    keyframes('h-aurao', [(0, 'opacity:.7', 'ease-in-out'), (1.8, 'opacity:1', 'ease-in-out'), (3.6, 'opacity:.7', None)])
    keyframes('h-auras', [(0, 'scale:1', 'ease-in-out'), (1.8, 'scale:1.06', 'ease-in-out'), (3.6, 'scale:1', None)])
    anim('.h-aura', (CX, CY), 'h-aurao 3.6s infinite', 'h-auras 3.6s infinite')
    U.append(f'<circle cx="{CX}" cy="{CY}" r="136.84" fill="none" stroke="#2ee6d6" stroke-opacity=".28" stroke-width=".88" stroke-dasharray="1.76 6.16"/>')
    dots = ''
    for k in range(24):
        x, y = pt(137.28, k * 15)
        if k % 4 == 0:
            dots += f'<circle cx="{x:.2f}" cy="{y:.2f}" r="2.82" fill="#5ff3e4" filter="url(#hgDot)"/>'
        else:
            dots += f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.76" fill="#2ee6d6" fill-opacity=".55"/>'
    U.append(f'<g class="h-data">{dots}</g>')
    CSS.append('@keyframes h-turn{to{rotate:360deg}}@keyframes h-turnr{to{rotate:-360deg}}')
    anim('.h-data', (CX, CY), 'h-turn 21.6s linear infinite')
    per = 2 * math.pi * 125 / 96
    U.append(f'<circle class="h-ticks2" cx="{CX}" cy="{CY}" r="125" fill="none" stroke="#71F0E6" stroke-opacity=".45" stroke-width="3" stroke-dasharray="1.4 {per - 1.4:.3f}"/>')
    anim('.h-ticks2', (CX, CY), 'h-turnr 43.2s linear infinite')

    # ---------------------------------------------------------- disc, radar, gloss, halo
    U.append(f'<circle cx="{CX}" cy="{CY}" r="115.49" fill="url(#hgDiscF)" filter="url(#hgDisc)"/>')
    U.append(f'<g fill="none" stroke="#7ff3e8" stroke-opacity=".1" stroke-width=".88"><circle cx="{CX}" cy="{CY}" r="62.09"/><circle cx="{CX}" cy="{CY}" r="90.52"/></g>')
    radar = [(0, '#5ff3e4', .14), (.01, '#5ff3e4', 0), (.32, '#5ff3e4', 0), (.49, '#5ff3e4', .14), (.5, '#5ff3e4', 0), (.82, '#5ff3e4', 0), (1, '#5ff3e4', .14)]
    U.append(f'<g class="h-radar">{angular_fill(111.3, radar)}</g>')
    anim('.h-radar', (CX, CY), 'h-turn 7.2s linear infinite')
    U.append('<ellipse cx="154" cy="175.15" rx="83.78" ry="47.87" fill="url(#hgGloss)"/>')
    U.append(f'<circle class="h-halo" cx="{CX}" cy="{CY}" r="88.86" fill="url(#hgHalo)"/>')
    keyframes('h-halos', [(0, 'scale:1', 'ease-in-out'), (1.8, 'scale:1.3', 'ease-in-out'), (3.6, 'scale:1', None)])
    anim('.h-halo', (CX, CY), 'h-halos 3.6s infinite')

    # ---------------------------------------------------------- ring and its lights
    U.append(f'<circle class="h-rglow" cx="{CX}" cy="{CY}" r="105.7" fill="none" stroke="#2ee0cf" stroke-width="16" opacity=".16" filter="url(#hgBlur)"/>')
    keyframes('h-rglowo', [(0, 'opacity:.16', 'ease-out'), (1.55, 'opacity:.6', 'ease-in-out'), (3.0, 'opacity:.16', None)])
    anim('.h-rglow', (CX, CY), 'h-rglowo 3.6s infinite')
    U.append(f'<circle cx="{CX}" cy="{CY}" r="109.2" fill="none" stroke="url(#hgRing)" stroke-width="8.98"/>')
    sheen = [(0, '#d2fff9', 0), (.05, '#d2fff9', .95), (.13, '#d2fff9', 0), (.5, '#d2fff9', 0), (.55, '#d2fff9', .95), (.63, '#d2fff9', 0), (1, '#d2fff9', 0)]
    U.append(f'<g class="h-sheen" opacity=".6">{angular_stroke(111.45, 4.49, sheen)}</g>')
    anim('.h-sheen', (CX, CY), 'h-turn 7.2s linear infinite')
    comet = [(0, '#18b4d1', 0), (.66, '#18b4d1', 0), (.9, '#5ae8e0', .75), (.99, '#d8fffa', 1), (1, '#f2fffd', 1)]
    U.append(f'<g class="h-comet1" filter="url(#hgComet)">{angular_stroke(111.2, 5, comet, 120)}</g>')
    anim('.h-comet1', (CX, CY), 'h-turn 3.6s linear infinite')
    U.append(f'<circle cx="{CX}" cy="{CY}" r="99.5" fill="none" stroke="#2ee0cf" stroke-opacity=".12"/>')
    comet2 = [(0, '#c9fff8', 1), (.01, '#8ff6f0', .9), (.22, '#18b4d1', .35), (.34, '#18b4d1', 0), (1, '#18b4d1', 0)]
    U.append(f'<g class="h-comet2b" filter="url(#hgComet2)"><g transform="rotate(180 {CX} {CY})">{angular_stroke(100, 2.4, comet2, 120)}</g></g>')
    anim('.h-comet2b', (CX, CY), 'h-turnr 5.4s linear infinite')
    U.append('<g class="h-rl" fill="none" stroke="#9af7ee" stroke-width="4.49" stroke-linecap="round" filter="url(#hgRl)" opacity="0">'
             '<path d="M40.3 232C40.3 201.84 52.28 172.92 73.6 151.6C94.92 130.28 123.84 118.3 154 118.3C184.15 118.3 213.07 130.28 234.39 151.6C255.71 172.92 267.69 201.84 267.69 232"/>'
             '<path d="M40.3 232C40.3 262.15 52.28 291.07 73.6 312.4C94.92 333.72 123.84 345.7 154 345.7C184.15 345.7 213.07 333.72 234.39 312.4C255.71 291.07 267.69 262.15 267.69 232"/></g>')
    pulse_op('h-rlo', 1.45, .95, 1.55, 2.3, .95, 2.2)
    anim('.h-rl', (CX, CY), 'h-rlo 3.6s infinite')

    # ---------------------------------------------------------- three inflows: spoke, flash, two waves, three packets
    spokes = [
        dict(path='M168.36 114.71L158.49 187.42L149.51 187.42L139.64 114.71Z', grad='hgIn1', end=(154, 118.31), flash=(.55, .76, 1.0),
             arc='M180.05 176.82C171.85 180.47 162.97 182.36 154 182.36C145.02 182.36 136.15 180.47 127.95 176.82', wf='hgWv1',
             w=[(.10, .20, .61, .95), (.38, .48, .89, 1.23)], pk=(154, 130.27), mv=(0, 55.95), pks=(.12, .28, .44), ping=0),
        dict(path='M226.77 325.08L182.35 266.69L188.69 260.35L247.08 304.77Z', grad='hgIn2', end=(234.4, 312.4), flash=(.70, .91, 1.15),
             arc='M174.6 289.45C177.82 281.06 182.76 273.45 189.11 267.11C195.45 260.76 203.06 255.82 211.45 252.6', wf='hgWv',
             w=[(.25, .35, .76, 1.10), (.53, .63, 1.04, 1.38)], pk=(225.93, 303.93), mv=(-39.56, -39.56), pks=(.27, .43, .59), ping=.15),
        dict(path='M60.91 304.77L119.3 260.35L125.64 266.69L81.22 325.08Z', grad='hgIn3', end=(73.6, 312.4), flash=(.85, 1.06, 1.30),
             arc='M96.56 252.6C104.94 255.82 112.55 260.76 118.9 267.11C125.25 273.45 130.19 281.06 133.41 289.45', wf='hgWv',
             w=[(.40, .50, .91, 1.25), (.68, .78, 1.19, 1.53)], pk=(82.07, 303.93), mv=(39.56, -39.56), pks=(.42, .58, .74), ping=.30),
    ]
    for k, s in enumerate(spokes, 1):
        U.append(f'<path d="{s["path"]}" fill="url(#{s["grad"]})" stroke="url(#{s["grad"]})" stroke-width="1.76" stroke-linejoin="round"/>')
        U.append(f'<path class="h-fl{k}" d="{s["path"]}" fill="#c8fff7" opacity="0"/>')
        a, b, c = s['flash']
        keyframes(f'h-fl{k}o', [(0, 'opacity:0', None), (a, 'opacity:0', None), (b, 'opacity:.45', None), (c, 'opacity:0', None)])
        anim(f'.h-fl{k}', s['end'], f'h-fl{k}o 3.6s infinite')
        for j, (t0, tp, tm, t1) in enumerate(s['w'], 1):
            sw, peak, mid = (5.68, .95, .713) if j == 1 else (4.79, .7, .525)
            U.append(f'<g class="h-w{k}{j}" opacity="0" filter="url(#{s["wf"]})"><path d="{s["arc"]}" fill="none" stroke="#7fefe8" stroke-width="{sw}" stroke-linecap="round"/></g>')
            pulse_op(f'h-w{k}{j}o', tp - .1, peak, tp, t1, mid, tm)
            keyframes(f'h-w{k}{j}s', [(0, 'scale:.2488', None), (t0, 'scale:.2488', None), (t1, 'scale:1', None), (3.599, 'scale:1', None)])
            anim(f'.h-w{k}{j}', s['end'], f'h-w{k}{j}o 3.6s infinite', f'h-w{k}{j}s 3.6s infinite')
        for j, t0 in enumerate(s['pks'], 1):
            peak = (1, .8, .6)[j - 1]
            px, py = s['pk']
            U.append(f'<g class="h-p{k}{j}" opacity="0" filter="url(#hgPk)"><circle cx="{px}" cy="{py}" r="5.37" fill="#0c6672"/>'
                     f'<circle cx="{px}" cy="{py}" r="4.72" fill="none" stroke="#a6fbef" stroke-width="1.3"/></g>')
            keyframes(f'h-p{k}{j}o', [(0, 'opacity:0', None), (t0, 'opacity:0', None), (t0 + .08, f'opacity:{peak}', None), (t0 + .68, f'opacity:{peak}', None), (t0 + .8, 'opacity:0', None)])
            mx, my = s['mv']
            keyframes(f'h-p{k}{j}t', [(0, 'translate:0 0', None), (t0, 'translate:0 0', 'ease-in'), (t0 + .8, f'translate:{mx}px {my}px', None), (3.599, f'translate:{mx}px {my}px', None)])
            anim(f'.h-p{k}{j}', s['pk'], f'h-p{k}{j}o 3.6s infinite', f'h-p{k}{j}t 3.6s infinite')

    # ---------------------------------------------------------- decision out: arrow, flash, waves, packets
    dec = 'M198.58 246.36L246 236.49L246 227.51L198.58 217.64Z'
    U.append(f'<path d="{dec}" fill="url(#hgDec)" stroke="url(#hgDec)" stroke-width="1.76" stroke-linejoin="round"/>')
    U.append(f'<path class="h-dfl" d="{dec}" fill="#c8fff7" opacity="0"/>')
    keyframes('h-dflo', [(0, 'opacity:0', None), (1.88, 'opacity:0', None), (2.05, 'opacity:.5', None), (2.28, 'opacity:0', None)])
    anim('.h-dfl', (222, 232), 'h-dflo 3.6s infinite')
    for j, (t0, sw, peak, mid) in enumerate([(1.45, 6.58, .95, .713), (1.75, 5.39, .7, .525)], 1):
        U.append(f'<g class="h-wo{j}" opacity="0" filter="url(#hgOut)"><path d="M239.52 210.68C243.01 224.68 243.01 239.32 239.52 253.32" fill="none" stroke="#34e39a" stroke-width="{sw}" stroke-linecap="round"/></g>')
        pulse_op(f'h-wo{j}o', t0, peak, t0 + .1, t0 + .85, mid, t0 + .51)
        keyframes(f'h-wo{j}s', [(0, 'scale:.5546', None), (t0, 'scale:.5546', None), (t0 + .85, 'scale:1', None), (3.599, 'scale:1', None)])
        anim(f'.h-wo{j}', (CX, CY), f'h-wo{j}o 3.6s infinite', f'h-wo{j}s 3.6s infinite')
    for j, (t0, r, peak, d) in enumerate([(1.50, 5.985, 1, .75), (1.66, 4.19, .75, .74)], 1):
        U.append(f'<circle class="h-dp{j}" cx="201.57" cy="232" r="{r}" fill="#a6fbd7" opacity="0" filter="url(#hgDp)"/>')
        keyframes(f'h-dp{j}o', [(0, 'opacity:0', None), (t0, 'opacity:0', None), (t0 + .1, f'opacity:{peak}', None), (t0 + d - .1, f'opacity:{peak}', None), (t0 + d, 'opacity:0', None)])
        keyframes(f'h-dp{j}t', [(0, 'translate:0 0', None), (t0, 'translate:0 0', 'ease-in-out'), (t0 + d, 'translate:44.43px 0', None), (3.599, 'translate:44.43px 0', None)])
        anim(f'.h-dp{j}', (201.57, 232), f'h-dp{j}o 3.6s infinite', f'h-dp{j}t 3.6s infinite')

    # ---------------------------------------------------------- endpoints with pings
    for k, s in enumerate(spokes, 1):
        ex, ey = s['end']
        t = s['ping']
        U.append(f'<circle class="h-ep{k}" cx="{ex}" cy="{ey}" r="10.87" fill="none" stroke="#7fefe8" stroke-width="2.2" opacity="0"/>')
        keyframes(f'h-ep{k}o', [(0, 'opacity:0', None), (t, 'opacity:0', None), (t + .02, 'opacity:.95', 'ease-out'), (t + .75, 'opacity:0', None)])
        keyframes(f'h-ep{k}s', [(0, 'scale:1', None), (t + .02, 'scale:1', 'ease-out'), (t + .75, 'scale:2.7', None), (3.599, 'scale:2.7', None)])
        anim(f'.h-ep{k}', (ex, ey), f'h-ep{k}o 3.6s infinite', f'h-ep{k}s 3.6s infinite')
        U.append(f'<circle cx="{ex}" cy="{ey}" r="11.97" fill="url(#hgEnd)"/><circle cx="{ex}" cy="{ey}" r="10.18" fill="none" stroke="#06111f" stroke-width="3.59"/>')

    # ---------------------------------------------------------- orb socket and thinking ring (the orb itself is HTML)
    U.append(f'<circle cx="{CX}" cy="{CY}" r="45.78" fill="#0d2a3d"/>')
    think = [(0, '#5ff3e4', 0), (.55, '#5ff3e4', 0), (.97, '#e4fffa', 1), (.975, '#e4fffa', 0), (1, '#5ff3e4', 0)]
    U.append(f'<g class="h-think" filter="url(#hgThink)">{angular_stroke(51.9, 2.11, think, 120)}</g>')
    keyframes('h-thinko', [(0, 'opacity:.45', None), (.9, 'opacity:.45', 'ease-out'), (1.2, 'opacity:1', None), (1.8, 'opacity:1', 'ease-in-out'), (2.6, 'opacity:.45', None)])
    anim('.h-think', (CX, CY), 'h-thinko 3.6s infinite', 'h-turn 3.6s linear infinite')

    # ---------------------------------------------------------- over the orb: flash, port pings, team port
    T.append(f'<circle class="h-oflash" cx="{CX}" cy="{CY}" r="40.39" fill="#e6fff8" opacity="0"/>')
    keyframes('h-oflasho', [(0, 'opacity:0', None), (1.0, 'opacity:0', 'ease-out'), (1.15, 'opacity:.45', 'ease-in-out'), (1.8, 'opacity:.2', None), (3.0, 'opacity:0', None)])
    anim('.h-oflash', (CX, CY), 'h-oflasho 3.6s infinite')
    PX, PY = 267.7, 232
    T.append(f'<circle class="h-pp" cx="{PX}" cy="{PY}" r="21.75" fill="#34e39a" opacity="0"/>')
    keyframes('h-ppo', [(0, 'opacity:0', None), (2.2, 'opacity:0', None), (2.3, 'opacity:.55', 'ease-out'), (2.9, 'opacity:0', None)])
    keyframes('h-pps', [(0, 'scale:1', None), (2.2, 'scale:1', 'ease-out'), (2.9, 'scale:1.9', None), (3.599, 'scale:1.9', None)])
    anim('.h-pp', (PX, PY), 'h-ppo 3.6s infinite', 'h-pps 3.6s infinite')
    T.append(f'<circle class="h-ppr" cx="{PX}" cy="{PY}" r="20.65" fill="none" stroke="#34e39a" stroke-width="2.2" opacity="0"/>')
    keyframes('h-ppro', [(0, 'opacity:0', None), (2.35, 'opacity:0', None), (2.42, 'opacity:.85', 'ease-out'), (3.25, 'opacity:0', None)])
    keyframes('h-pprs', [(0, 'scale:1', None), (2.35, 'scale:1', 'ease-out'), (3.25, 'scale:2.8', None), (3.599, 'scale:2.8', None)])
    anim('.h-ppr', (PX, PY), 'h-ppro 3.6s infinite', 'h-pprs 3.6s infinite')
    T.append(f'<circle cx="{PX}" cy="{PY}" r="19.45" fill="#06111f"/><circle cx="{PX}" cy="{PY}" r="16.01" fill="none" stroke="#34e39a" stroke-width="6.88"/>')
    T.append(f'<circle class="h-pdot" cx="{PX}" cy="{PY}" r="8.98" fill="#34e39a" filter="url(#hgPort)"/>')
    keyframes('h-pdots', [(0, 'scale:1', None), (2.2, 'scale:1', 'ease-out'), (2.35, 'scale:1.35', 'ease-in-out'), (2.8, 'scale:1', None)])
    anim('.h-pdot', (PX, PY), 'h-pdots 3.6s infinite')

    # ---------------------------------------------------------- the HTML orb, the workspace card glow
    keyframes('h-orbs', [(0, 'scale:1', 'ease-in-out'), (1.8, 'scale:1.08', 'ease-in-out'), (3.6, 'scale:1', None)])
    keyframes('h-cl1', [(0, 'translate:0 0', 'ease-in-out'), (.9, 'translate:9.75px -6.96px', 'ease-in-out'), (1.8, 'translate:15.32px 2.79px', 'ease-in-out'), (2.7, 'translate:4.18px 8.36px', 'ease-in-out'), (3.6, 'translate:0 0', None)])
    keyframes('h-cl2', [(0, 'translate:0 0;opacity:.72', 'ease-in-out'), (1.2, 'translate:12.54px 9.75px;opacity:.5', 'ease-in-out'), (1.8, 'opacity:.4', 'ease-in-out'), (2.4, 'translate:5.57px 15.32px;opacity:.5', 'ease-in-out'), (3.6, 'translate:0 0;opacity:.72', None)])
    keyframes('h-cl3', [(0, 'translate:0 0', 'ease-in-out'), (.9, 'translate:-11.14px 8.36px', 'ease-in-out'), (1.8, 'translate:-20.89px 1.39px', 'ease-in-out'), (2.7, 'translate:-8.36px -6.96px', 'ease-in-out'), (3.6, 'translate:0 0', None)])
    keyframes('h-gloss', [(0, 'opacity:.95', 'ease-in-out'), (1.8, 'opacity:.7', 'ease-in-out'), (3.6, 'opacity:.95', None)])
    keyframes('h-wsglow', [(0, 'opacity:0', None), (2.25, 'opacity:0', 'ease-out'), (2.45, 'opacity:1', 'ease-in-out'), (3.3, 'opacity:0', None)])
    CSS.append('.hero-orb::before{display:none}'
               '.hero-orb .ball{animation:h-orbs 3.6s infinite}'
               '.hero-orb .c1{animation:h-cl1 3.6s infinite}.hero-orb .c2{animation:h-cl2 3.6s infinite}.hero-orb .c3{animation:h-cl3 3.6s infinite}'
               '.hero-orb .gloss{animation:h-gloss 3.6s infinite}'
               '@keyframes h-bul{0%{scale:1;animation-timing-function:ease-out}3.33%{scale:1.7;animation-timing-function:ease-in-out}13.89%{scale:1}100%{scale:1}}'
               '@keyframes h-bulws{0%{scale:1}62.5%{scale:1;animation-timing-function:ease-out}66.67%{scale:1.8;animation-timing-function:ease-in-out}80.56%{scale:1}100%{scale:1}}'
               '.feed::before{animation:h-bul 3.6s infinite}.f-ops::before{animation-delay:.15s}.f-fin::before{animation-delay:.3s}.f-ws::before{animation:h-bulws 3.6s infinite}'
               '.f-ws{z-index:1}'
               '.f-ws::after{content:"";position:absolute;inset:0;border-radius:inherit;background:#0f3a36;box-shadow:0 0 28px 3px rgba(52,227,154,.6);opacity:0;z-index:-1;animation:h-wsglow 3.6s infinite}')

    under = ('<svg class="hero-svg" viewBox="0 0 520 478" aria-hidden="true" focusable="false"><defs>' + ''.join(D) + '</defs>' + ''.join(U) + '</svg>')
    top = ('<svg class="hero-svg hero-top" viewBox="0 0 520 478" aria-hidden="true" focusable="false">' + ''.join(T) + '</svg>')
    return under, top, '\n'.join(CSS)
