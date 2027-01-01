"""Animated stickers (.tgs = gzipped Lottie, 512x512, 60 fps, 3 s) built from vector primitives only."""
import gzip, json, math, os
from svglib import PAL

FR, OP = 60, 180
def rgb(h): h = h.lstrip("#"); return [round(int(h[i:i + 2], 16) / 255, 3) for i in (0, 2, 4)]
def st(v): return {"a": 0, "k": v}
def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))
def spring(t): return 0 if t <= 0 else 1 - math.exp(-6.5 * t) * math.cos(11 * t)
def ease_out(t): return 1 - (1 - clamp(t)) ** 3
def ease_in(t): return clamp(t) ** 3
def bounce(t):
    t = clamp(t); n, d = 7.5625, 2.75
    if t < 1 / d: return n * t * t
    if t < 2 / d: t -= 1.5 / d; return n * t * t + 0.75
    if t < 2.5 / d: t -= 2.25 / d; return n * t * t + 0.9375
    t -= 2.625 / d; return n * t * t + 0.984375

def anim(fn, step=3):
    """Samples fn(seconds) -> list; static when it never changes."""
    vals = [[round(x, 2) for x in fn(f / FR)] for f in range(0, OP + 1, step)]
    if all(v == vals[0] for v in vals): return st(vals[0])
    ks = []
    for i, v in enumerate(vals):
        k = {"t": i * step, "s": v}
        if i < len(vals) - 1: k["i"] = {"x": [0.833], "y": [0.833]}; k["o"] = {"x": [0.167], "y": [0.167]}
        ks.append(k)
    return {"a": 1, "k": ks}

def fill(c, o=100): return {"ty": "fl", "c": st(rgb(c) + [1]), "o": st(o), "r": 1}
def stroke(c, w, o=100): return {"ty": "st", "c": st(rgb(c) + [1]), "o": st(o), "w": st(w), "lc": 2, "lj": 2}
def grad(stops, s, e, radial=False):
    k = []
    for pos, c in stops: k += [pos] + rgb(c)
    return {"ty": "gf", "o": st(100), "r": 1, "g": {"p": len(stops), "k": st(k)}, "s": st(s), "e": st(e), "t": 2 if radial else 1}
def ellipse(x, y, w, h): return {"ty": "el", "p": st([x, y]), "s": st([w, h]), "d": 1}
def rect(x, y, w, h, r): return {"ty": "rc", "p": st([x, y]), "s": st([w, h]), "r": st(r), "d": 1}
def path(pts, closed=False, ins=None, outs=None):
    z = [[0, 0]] * len(pts)
    return {"ty": "sh", "ks": st({"i": ins or z, "o": outs or z, "v": [list(p) for p in pts], "c": closed})}
def tr(p=(0, 0), s=(100, 100), r=0, o=100): return {"ty": "tr", "p": st(list(p)), "a": st([0, 0]), "s": st(list(s)), "r": st(r), "o": st(o), "sk": st(0), "sa": st(0)}
def group(items, **kw): return {"ty": "gr", "it": items + [tr(**kw)], "nm": "g"}
def layer(ind, shapes, ks=None, parent=None, nm="l"):
    k = {"o": st(100), "r": st(0), "p": st([256, 256, 0]), "a": st([0, 0, 0]), "s": st([100, 100, 100])}
    k.update(ks or {})
    l = {"ddd": 0, "ind": ind, "ty": 4, "nm": nm, "sr": 1, "ks": k, "ao": 0, "shapes": shapes, "ip": 0, "op": OP, "st": 0, "bm": 0}
    if parent: l["parent"] = parent
    return l

G = 8.6  # glyph scale (24-unit box -> px), centred on 0,0
def gp(pts): return [((x - 12) * G, (y - 12) * G) for x, y in pts]
def glyph_shapes(name):
    """List of (shape, kind) where kind is 'line' (stroked) or 'dot' (filled)."""
    L = lambda pts, closed=False: (path(gp(pts), closed), "line")
    C = lambda x, y, r: (ellipse((x - 12) * G, (y - 12) * G, 2 * r * G, 2 * r * G), "line")
    D = lambda x, y, r: (ellipse((x - 12) * G, (y - 12) * G, 2 * r * G, 2 * r * G), "dot")
    if name == "check": return [L([(4.5, 12.5), (9.8, 17.8), (19.5, 6.8)])]
    if name == "x": return [L([(6.5, 6.5), (17.5, 17.5)]), L([(17.5, 6.5), (6.5, 17.5)])]
    if name == "down": return [L([(12, 4.5), (12, 19.5)]), L([(5.5, 13), (12, 19.5), (18.5, 13)])]
    if name == "up": return [L([(12, 19.5), (12, 4.5)]), L([(5.5, 11), (12, 4.5), (18.5, 11)])]
    if name == "smile":
        s = path(gp([(7, 13.6), (17, 13.6)]), False, [[0, 0], [-1.6 * G, 4.6 * G]], [[1.6 * G, 4.6 * G], [0, 0]])
        return [(s, "line"), D(8.6, 9, 1.25), D(15.4, 9, 1.25)]
    if name == "box": return [L([(5, 8), (12, 4), (19, 8), (19, 16), (12, 20), (5, 16)], True), L([(5, 8), (12, 12), (19, 8)]), L([(12, 12), (12, 20)])]
    if name == "arc": return [C(12, 12, 7)]
    if name == "cog":
        out = [C(12, 12, 4.6)]
        for i in range(8):
            a = math.pi * i / 4
            out.append(L([(12 + 6.6 * math.cos(a), 12 + 6.6 * math.sin(a)), (12 + 8.8 * math.cos(a), 12 + 8.8 * math.sin(a))]))
        return out
    if name == "bell": return [L([(5, 17), (7, 14.6), (7, 11), (9, 7), (12, 5.6), (15, 7), (17, 11), (17, 14.6), (19, 17)], True), L([(10.4, 20.2), (13.6, 20.2)])]
    if name == "alert": return [L([(12, 4.5), (20.8, 19), (3.2, 19)], True), L([(12, 10), (12, 13.8)]), D(12, 16.4, 0.7)]
    if name == "wrench": return [L([(6.5, 17.5), (13.6, 10.4)]), C(16.2, 7.8, 3.3)]
    if name == "percent": return [L([(18, 6), (6, 18)]), C(7.6, 7.6, 2.5), C(16.4, 16.4, 2.5)]
    raise ValueError(name)

def body_shape(body):
    if body in ("coin", "badge"): return ellipse(0, 0, 336, 336)
    if body == "tile": return rect(0, 0, 336, 336, 94)
    n, ro, ri = 14, 186, 158
    pts = [((ro if i % 2 == 0 else ri) * math.sin(math.pi * i / n), -(ro if i % 2 == 0 else ri) * math.cos(math.pi * i / n)) for i in range(2 * n)]
    return path(pts, True)

def rnd(i, k):
    x = math.sin(i * 127.1 + k * 311.7) * 43758.5453
    return x - math.floor(x)
CONF = ["#FFC226", "#22C55E", "#2F86FF", "#F84C9E", "#9B4DFF", "#FFFFFF", "#22C7F0", "#FF8A1F"]

def build(code, body, pal, gname, mode):
    light, base, dark, deep = PAL[pal]
    loop = mode in ("spin", "gear", "rock")
    out_k = lambda t: 1 - ease_in((t - 2.72) / 0.28) if t > 2.72 else 1
    def body_state(t):
        s = 1 if loop else spring(t * 1.15) * out_k(t)
        x, y, rot = 0, math.sin(t / 3 * math.pi * 2) * 7, 0
        if mode == "fail" and t > 0.35: x = math.sin((t - 0.35) * 42) * 24 * math.exp(-3.2 * (t - 0.35)); rot = x * 0.25
        if mode == "drop": y += -470 * (1 - bounce(t / 0.85)); s = out_k(t)
        if mode == "rise":
            r = ease_out(t / 0.7); y += 330 * (1 - r) - 26 * math.sin(clamp((t - 0.7) / 0.5) * math.pi); s = (0.55 + 0.45 * r) * out_k(t)
        if mode == "bell": rot = math.sin(t * math.pi * 2 * 2.333) * 17 * (0.25 + 0.75 * math.exp(-1.1 * t))
        if mode == "rock": rot = math.sin(t / 3 * math.pi * 2 * 3 + 0.6) * 2.5
        if mode == "pulse": s *= 1 + 0.07 * math.sin(t / 3 * math.pi * 2 * 4); rot = math.sin(t / 3 * math.pi * 2 * 2) * 5
        return x, y, rot, s
    def glyph_state(t):
        gs = 1 if loop else spring((t - 0.16) * 1.2)
        rot = 0
        if mode == "spin": rot = t / 3 * 720
        if mode == "gear": rot = t / 3 * 270
        if mode == "bell": rot = -body_state(t)[2] * 0.8
        if mode == "rock": rot = math.sin(t / 3 * math.pi * 2 * 3) * 24
        if mode == "wave": rot = math.sin(t / 3 * math.pi * 2 * 4) * 14 * clamp((t - 0.3) * 3)
        return rot, gs
    t0 = {"drop": 0.31, "rise": 0.55}.get(mode, 0.28)
    layers, ind = [], 1
    CTRL = 1
    ctrl = {"ddd": 0, "ind": CTRL, "ty": 3, "nm": "ctrl", "sr": 1, "ao": 0, "ip": 0, "op": OP, "st": 0, "bm": 0, "ks": {
        "o": st(100), "a": st([0, 0, 0]),
        "p": anim(lambda t: [256 + body_state(t)[0], 232 + body_state(t)[1], 0]),
        "r": anim(lambda t: [body_state(t)[2]]), "s": anim(lambda t: [body_state(t)[3] * 100, body_state(t)[3] * 100, 100])}}
    layers.append(ctrl); ind = 2
    # particles (front)
    n = {"success": 14, "pulse": 12, "wave": 10, "drop": 10, "rise": 8, "fail": 8, "bell": 6}.get(mode, 0)
    for i in range(n):
        a = i / n * math.pi * 2 + rnd(i, 1) * 0.5; v = 210 + rnd(i, 2) * 190; spin = (rnd(i, 3) - 0.5) * 900; d = rnd(i, 4) * 0.18; sc = 0.8 + rnd(i, 5) * 0.8
        cyc = 1.5 if mode in ("pulse", "wave") else 10; life = 1.4 if mode in ("pulse", "wave") else 1.7
        def P(t, a=a, v=v, d=d, cyc=cyc):
            p = t - t0 - d
            return p % cyc if p > 0 else 0
        def pos(t, a=a, v=v):
            p = P(t)
            if mode == "fail": return [256 + math.cos(a) * 150 + math.cos(a) * 40 * p, 232 + math.sin(a) * 80 + 420 * p * p, 0]
            drag = 1 - 0.32 * min(p, 1.5)
            return [256 + math.cos(a) * (130 + v * p * drag), 232 + math.sin(a) * (130 + v * p * drag) + 250 * p * p - (120 * p if mode == "rise" else 0), 0]
        def op(t, life=life):
            p = P(t)
            return [0 if p <= 0 else 100 * clamp(1 - (p - life * 0.55) / (life * 0.45)) * out_k(t)]
        col = (dark if i % 2 else base) if mode == "fail" else (["#FFE98F", "#FFC226", "#FFFFFF"][i % 3] if mode in ("drop", "rise") else CONF[i % len(CONF)])
        shp = ellipse(0, 0, 20, 20) if mode in ("drop", "rise") else (path([(0, -16), (5, -5), (16, 0), (5, 5), (0, 16), (-5, 5), (-16, 0), (-5, -5)], True) if i % 3 == 0 else rect(0, 0, 18, 10, 3))
        layers.append(layer(ind, [group([shp, fill(col)])], {"p": anim(pos), "o": anim(op), "r": anim(lambda t, spin=spin: [spin * P(t)]),
                                                            "s": anim(lambda t, sc=sc: [sc * 100 * ease_out(P(t) * 6)] * 2 + [100])}, nm="p")); ind += 1
    if mode == "gear":
        for i in range(3):
            pv = lambda t, i=i: (math.sin((t / 3 * 3 - i / 3) * math.pi * 2) + 1) / 2
            layers.append(layer(ind, [group([ellipse(0, 0, 26, 26), fill(light)])], {"p": st([196 + i * 60, 486, 0]), "o": anim(lambda t, pv=pv: [45 + 55 * pv(t)]),
                                                                                  "s": anim(lambda t, pv=pv: [70 + 55 * pv(t)] * 2 + [100])}, nm="dot")); ind += 1
    # glyph (child of ctrl)
    lines = [s for s, k in glyph_shapes(gname) if k == "line"]; dotsg = [s for s, k in glyph_shapes(gname) if k == "dot"]
    gl = []
    if mode == "spin": gl.append(group(lines + [{"ty": "tm", "s": st(0), "e": st(72), "o": st(0), "m": 1}, stroke("#FFFFFF", 2.3 * G)]))
    else:
        if dotsg: gl.append(group(dotsg + [fill("#FFFFFF")]))
        gl.append(group(lines + [stroke("#FFFFFF", 2.3 * G)]))
        if dotsg: gl.append(group(dotsg + [fill(dark)], p=(0, 9)))
        gl.append(group(lines + [stroke(dark, 2.3 * G)], p=(0, 9)))
    layers.append(layer(ind, gl, {"p": st([0, 0, 0]), "r": anim(lambda t: [glyph_state(t)[0]]), "s": anim(lambda t: [glyph_state(t)[1] * 100] * 2 + [100])}, parent=CTRL, nm="glyph")); ind += 1
    # gloss + body
    shp = body_shape(body)
    gloss = group([ellipse(0, 0, 250, 120), grad([(0, "#FFFFFF"), (1, light)], [0, -60], [0, 60])], p=(-36, -92), r=-14, o=42)
    rim = group([shp, stroke("#FFFFFF", 6, 45)])
    face = group([shp, grad([(0, light), (0.5, base), (1, dark)], [-60, -90], [150, 170], True)])
    side = group([shp, grad([(0, dark), (1, deep)], [0, -150], [0, 190])], p=(0, 24))
    extra = [group([ellipse(0, 0, 270, 270), stroke(deep, 7, 30)])] if body == "coin" else []
    layers.append(layer(ind, [gloss, rim] + extra + [face, side], {"p": st([0, 0, 0])}, parent=CTRL, nm="body")); ind += 1
    if mode == "spin":
        layers.append(layer(ind, [group([ellipse(0, 0, 412, 412), {"ty": "tm", "s": st(0), "e": st(25), "o": st(0), "m": 1}, stroke(light, 16)])],
                            {"p": st([256, 232, 0]), "r": anim(lambda t: [t / 3 * 720])}, nm="orbit")); ind += 1
    rings = {"bell": 2, "pulse": 2}.get(mode, 0 if loop else 1)
    for i in range(rings):
        start = t0 + i * (0.75 if mode == "bell" else 1.2)
        pr = lambda t, start=start: clamp((t - start) / 0.7)
        layers.append(layer(ind, [group([ellipse(0, 0, 320, 320), stroke(base if mode == "fail" else light, 14)])],
                            {"p": st([256, 232, 0]), "s": anim(lambda t, pr=pr: [100 + 52 * ease_out(pr(t))] * 2 + [100]),
                             "o": anim(lambda t, pr=pr: [80 * (1 - pr(t)) if 0 < pr(t) < 1 else 0])}, nm="ring")); ind += 1
    def ground(t):
        x, y, rot, s = body_state(t); lift = clamp(1 + y / 520, 0.25, 1.1)
        return s * lift
    layers.append(layer(ind, [group([ellipse(0, 0, 300, 40), fill("#000000", 26)])], {"p": st([256, 466, 0]), "s": anim(lambda t: [ground(t) * 100, 100, 100]),
                                                                                    "o": anim(lambda t: [100 * clamp(ground(t))])}, nm="ground"))
    return {"tgs": 1, "v": "5.5.2", "fr": FR, "ip": 0, "op": OP, "w": 512, "h": 512, "nm": code, "ddd": 0, "assets": [], "layers": layers}

SPEC = [("welcome", "badge", "purple", "smile", "wave"), ("payment_success", "coin", "green", "check", "success"), ("payment_failed", "badge", "red", "x", "fail"),
        ("deposit_success", "coin", "gold", "down", "drop"), ("withdraw_success", "coin", "orange", "up", "rise"), ("order_success", "tile", "blue", "box", "success"),
        ("loading", "badge", "blue", "arc", "spin"), ("processing", "badge", "indigo", "cog", "gear"), ("notification", "badge", "gold", "bell", "bell"),
        ("error", "burst", "amber", "alert", "fail"), ("maintenance", "tile", "orange", "wrench", "rock"), ("promotion", "burst", "red", "percent", "pulse")]

def build_all(out):
    os.makedirs(out, exist_ok=True)
    for code, body, pal, g, mode in SPEC:
        data = json.dumps(build(code, body, pal, g, mode), separators=(",", ":")).encode()
        with open(f"{out}/{code}.json", "wb") as f: f.write(data)
        with gzip.open(f"{out}/{code}.tgs", "wb", compresslevel=9) as f: f.write(data)
        print("tgs", code, os.path.getsize(f"{out}/{code}.tgs"))

if __name__ == "__main__": build_all(os.environ.get("TGA_OUT", "/tmp/tga/out") + "/anim")
