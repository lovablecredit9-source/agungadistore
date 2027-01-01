"""Original glossy 3D icon renderer (SVG). Shapes, lighting and composition are drawn here;
glyph outlines come from lucide (ISC licence). No AI image tools are involved."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
GLYPHS = json.load(open(os.path.join(HERE, "glyphs.json")))

PAL = {  # light, base, dark, deep
    "gold": ("#FFE98F", "#FFC226", "#E08A00", "#8F4A00"), "silver": ("#F6F9FD", "#C9D2DE", "#8793A6", "#4D5870"),
    "green": ("#9CF7BC", "#22C55E", "#0E9F46", "#045F27"), "red": ("#FFA3A3", "#F43F4E", "#C81E3A", "#7C0D26"),
    "blue": ("#9BD0FF", "#2F86FF", "#1557D6", "#0A2F86"), "purple": ("#DAB4FF", "#9B4DFF", "#6A22D9", "#3A108C"),
    "teal": ("#9CF5E8", "#14B8A6", "#0B8577", "#05544C"), "orange": ("#FFC999", "#FF8A1F", "#E05E00", "#8C3500"),
    "pink": ("#FFBBDC", "#F84C9E", "#CF2277", "#7D0E44"), "cyan": ("#B2F4FF", "#22C7F0", "#0D93C4", "#06587C"),
    "indigo": ("#BBC2FF", "#5B66F5", "#3840CC", "#1B207C"), "amber": ("#FFE699", "#FBB01F", "#D98200", "#854C00"),
    "slate": ("#CDD6E3", "#6F7F98", "#465369", "#222C3D"), "brown": ("#EBC49C", "#B9773C", "#8A5220", "#52300E"),
}
CX, CY = 256, 232

def _poly(points): return " ".join(f"{x:.1f},{y:.1f}" for x, y in points)
def _burst(n=14, ro=178, ri=150):
    import math
    return [(CX + (ro if i % 2 == 0 else ri) * math.sin(math.pi * i / n), CY - (ro if i % 2 == 0 else ri) * math.cos(math.pi * i / n)) for i in range(2 * n)]
def _hex(r=168):
    import math
    return [(CX + r * math.sin(math.pi * i / 3), CY - r * math.cos(math.pi * i / 3)) for i in range(6)]

def shape(body, attrs):
    """Returns the body outline as one SVG element carrying `attrs`."""
    if body in ("coin", "badge"): return f'<circle cx="{CX}" cy="{CY}" r="168" {attrs}/>'
    if body == "tile": return f'<rect x="88" y="64" width="336" height="336" rx="94" {attrs}/>'
    if body == "shield": return f'<path d="M256 50C308 90 368 104 414 104V246C414 336 350 398 256 430C162 398 98 336 98 246V104C144 104 204 90 256 50Z" stroke-linejoin="round" {attrs}/>'
    if body == "hex": return f'<polygon points="{_poly(_hex())}" stroke-linejoin="round" {attrs}/>'
    if body == "burst": return f'<polygon points="{_poly(_burst())}" stroke-linejoin="round" {attrs}/>'
    if body == "gem": return f'<polygon points="158,78 354,78 432,178 256,412 80,178" stroke-linejoin="round" {attrs}/>'
    if body == "note": return f'<rect x="58" y="116" width="396" height="232" rx="40" transform="rotate(-8 {CX} {CY})" {attrs}/>'
    raise ValueError(body)

ROUND = {"hex": 40, "burst": 26, "gem": 36}  # extra stroke that rounds polygon corners

def glyph_nodes(name):
    out = []
    for tag, a in GLYPHS[name]:
        out.append(f"<{tag} " + " ".join(f'{k}="{v}"' for k, v in a.items()) + "/>")
    return "".join(out)

def glyph(g, uid, body, pal, scale=None, anim_id=None):
    light, base, dark, deep = PAL[pal]
    minted = g.startswith("T:") and body == "coin"
    top = f"url(#{uid}gm)" if minted else f"url(#{uid}gw)"
    ext = deep if minted else dark
    layers = []
    if g.startswith("T:"):
        t = g[2:]
        fs = {1: 236, 2: 176, 3: 118, 4: 92}.get(len(t), 84)
        def node(fill, dy, extra=""):
            return f'<text x="{CX}" y="{CY + dy}" font-family="Noto Sans" font-weight="800" font-size="{fs}" text-anchor="middle" dominant-baseline="central" fill="{fill}" {extra}>{t}</text>'
        layers.append(node(deep, 16, f'opacity=".35" filter="url(#{uid}b6)"'))
        for k in range(8, 0, -1): layers.append(node(ext, k * 1.5))
        layers.append(node(top, 0))
        layers.append(node("none", 0, 'stroke="#fff" stroke-opacity=".55" stroke-width="2"'))
    else:
        s = scale or {"note": 6.6, "gem": 6.4, "shield": 7.4, "burst": 7.2, "hex": 7.4}.get(body, 8.0)
        dy0 = {"gem": -16, "shield": -6}.get(body, 0)
        inner = glyph_nodes(g[2:])
        def node(stroke, dy, extra=""):
            return (f'<g transform="translate({CX - 12 * s:.1f},{CY + dy0 - 12 * s + dy:.1f}) scale({s})" fill="none" stroke="{stroke}" '
                    f'stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" {extra}>{inner}</g>')
        layers.append(node(deep, 15, f'opacity=".38" filter="url(#{uid}b6)"'))
        for k in range(8, 0, -1): layers.append(node(ext, k * 1.5))
        layers.append(node(top, 0))
    gid = f' id="{anim_id}"' if anim_id else ""
    return f'<g{gid} style="transform-box:fill-box;transform-origin:center">' + "".join(layers) + "</g>"

def icon_inner(body, pal, g, uid="i", parts=False):
    """Inner SVG (no <svg> wrapper) in a 512 box. parts=True adds ids used by the animator."""
    light, base, dark, deep = PAL[pal]
    rnd = ROUND.get(body, 0)
    rs = lambda paint: f'stroke="{paint}" stroke-width="{rnd}"' if rnd else ""
    defs = f'''<defs>
<radialGradient id="{uid}f" cx="36%" cy="24%" r="95%"><stop offset="0" stop-color="{light}"/><stop offset=".5" stop-color="{base}"/><stop offset="1" stop-color="{dark}"/></radialGradient>
<linearGradient id="{uid}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{dark}"/><stop offset="1" stop-color="{deep}"/></linearGradient>
<linearGradient id="{uid}gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".72"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="{uid}gw" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="360"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE6FF"/></linearGradient>
<linearGradient id="{uid}gm" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="360"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="{light}"/><stop offset="1" stop-color="{base}"/></linearGradient>
<linearGradient id="{uid}rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".55" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="{light}" stop-opacity=".55"/></linearGradient>
<filter id="{uid}b6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="{uid}b12" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="11"/></filter>
<filter id="{uid}b20" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="18"/></filter>
<clipPath id="{uid}c">{shape(body, "")}</clipPath></defs>'''
    ground = f'<ellipse id="{uid}-ground" cx="{CX}" cy="466" rx="150" ry="20" fill="#000" opacity=".30" filter="url(#{uid}b12)"/>'
    side = f'<g transform="translate(0,24)">{shape(body, f"fill=\"url(#{uid}s)\" " + rs(f"url(#{uid}s)"))}</g>'
    mid = f'<g transform="translate(0,12)">{shape(body, f"fill=\"{dark}\" " + rs(dark))}</g>'
    face = shape(body, f'fill="url(#{uid}f)" ' + rs(f"url(#{uid}f)"))
    deco = ""
    if body == "coin":
        deco = (f'<circle cx="{CX}" cy="{CY}" r="136" fill="none" stroke="{deep}" stroke-opacity=".30" stroke-width="7"/>'
                f'<circle cx="{CX}" cy="{CY + 3}" r="136" fill="none" stroke="{light}" stroke-opacity=".65" stroke-width="3"/>')
    elif body == "badge":
        deco = f'<circle cx="{CX}" cy="{CY}" r="150" fill="none" stroke="#fff" stroke-opacity=".30" stroke-width="10"/>'
    elif body == "note":
        deco = f'<rect x="84" y="142" width="344" height="180" rx="22" transform="rotate(-8 {CX} {CY})" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-dasharray="14 12"/>'
    elif body == "gem":
        deco = f'<g stroke="#fff" stroke-opacity=".42" stroke-width="5" fill="none" stroke-linejoin="round"><polyline points="80,178 432,178"/><polyline points="158,78 200,178 256,412 312,178 354,78"/><polyline points="200,178 256,78 312,178"/></g>'
    pad = rnd / 2
    gloss = (f'<g clip-path="url(#{uid}c)"><ellipse cx="206" cy="{96 - pad}" rx="250" ry="138" fill="url(#{uid}gl)"/>'
             f'<ellipse cx="{CX}" cy="430" rx="190" ry="56" fill="{light}" opacity=".30" filter="url(#{uid}b20)"/>'
             f'<rect id="{uid}-sweep" x="-260" y="-40" width="120" height="600" fill="#fff" opacity="0" transform="skewX(-20)"/></g>')
    rim = shape(body, f'fill="none" stroke="url(#{uid}rim)" stroke-width="6"')
    spark = (f'<g id="{uid}-spark" style="transform-box:fill-box;transform-origin:center" fill="#fff">'
             f'<path d="M392 70c5 20 10 25 30 30c-20 5-25 10-30 30c-5-20-10-25-30-30c20-5 25-10 30-30z"/>'
             f'<path d="M124 352c3 11 6 14 17 17c-11 3-14 6-17 17c-3-11-6-14-17-17c11-3 14-6 17-17z" opacity=".9"/><circle cx="430" cy="150" r="6" opacity=".85"/></g>')
    gl = glyph(g, uid, body, pal, anim_id=f"{uid}-glyph" if parts else None)
    bodyg = f'<g id="{uid}-body" style="transform-box:fill-box;transform-origin:center">{side}{mid}{face}{deco}{gloss}{rim}{gl}</g>' if parts else f"{side}{mid}{face}{deco}{gloss}{rim}{gl}"
    return defs + ground + bodyg + spark

def icon_svg(body, pal, g, size=512, uid="i", parts=False, extra=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 512 512">{extra}{icon_inner(body, pal, g, uid, parts)}</svg>'

def load_catalog():
    rows = []
    for line in open(os.path.join(HERE, "catalog.txt"), encoding="utf8"):
        line = line.strip()
        if not line or line.startswith("#"): continue
        code, name, cat, body, pal, g, emoji = line.split("|")
        rows.append(dict(code=code, name=name, category=cat, body=body, pal=pal, glyph=g, emoji=emoji))
    return rows
