"""Builds every Telegram visual asset from code: python3 tools/tg-assets/build.py [icons] [headers] [anims] [tgs]
Output: /tmp/tga/out (png/, sticker/, thumb/, header/, anim/, manifest.json). Upload with upload.py."""
import asyncio, json, os, subprocess, sys, shutil, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svglib import PAL, icon_svg, icon_inner, load_catalog
from PIL import Image
from playwright.async_api import async_playwright

OUT = os.environ.get("TGA_OUT", "/tmp/tga/out")
VARIANTS = {  # extra colour versions of one design
    "fin-dollar": ["green", "silver"], "fin-rupiah": ["green", "silver"], "fin-euro": ["gold"], "fin-gold-coin": ["pink", "purple"],
    "fin-wallet": ["blue", "purple"], "fin-card": ["blue", "gold"], "fin-gems": ["purple", "pink"], "fin-deposit": ["blue"],
    "fin-withdraw": ["purple"], "store-cart": ["green", "orange"], "store-gift": ["red", "purple"], "store-package": ["blue"],
    "store-discount": ["green", "purple"], "store-voucher": ["gold", "green"], "trx-history": ["teal"], "acc-security": ["green", "gold"],
    "acc-profile": ["purple", "green"], "svc-bot": ["purple", "green"], "svc-notif": ["red", "blue"], "svc-message": ["green"],
    "st-info": ["purple"], "dec-star": ["silver", "pink", "blue"], "dec-crown": ["purple", "silver"], "dec-diamond": ["purple", "pink", "green"],
    "dec-fire": ["red", "blue"], "dec-rocket": ["red", "green"], "dec-bolt": ["blue", "purple"], "dec-medal": ["silver", "brown"],
    "dec-trophy": ["silver", "brown"], "dec-heart": ["red", "purple"], "dec-shield": ["blue", "gold"], "dec-check": ["blue", "gold"],
    "dec-arrow": ["green", "gold"], "dec-key": ["silver"], "rw-membership": ["orange", "red", "green"],
}
COLOR_ID = {"gold": "Emas", "silver": "Perak", "green": "Hijau", "red": "Merah", "blue": "Biru", "purple": "Ungu", "teal": "Toska", "orange": "Oranye",
            "pink": "Pink", "cyan": "Cyan", "indigo": "Indigo", "amber": "Kuning", "slate": "Abu", "brown": "Perunggu"}
THEMES = {
    "royal": dict(c1="#140F4F", c2="#5B21B6", accent="#FFC226", o1="#7C3AED", o2="#2563EB", name="Royal"),
    "emerald": dict(c1="#042F2E", c2="#0F766E", accent="#BEF264", o1="#10B981", o2="#22D3EE", name="Emerald"),
    "sunset": dict(c1="#4A0A33", c2="#C2410C", accent="#FDE047", o1="#F43F5E", o2="#F59E0B", name="Sunset"),
}
HEADERS = [  # slot, title, subtitle, main icon, side icons
    ("main", "MENU UTAMA", "Murah • Terpercaya • Cepat", "store-shop", "fin-gold-coin", "dec-rocket"),
    ("buyer", "MENU PEMBELI", "Belanja cepat, aman, bergaransi", "store-cart", "store-gift", "store-tag"),
    ("deposit", "DEPOSIT SALDO", "Isi saldo lewat QRIS & e-wallet", "fin-deposit", "fin-qris", "fin-rupiah"),
    ("saldo", "SALDO & DOMPET", "Saldo, PIN, dan riwayat akunmu", "fin-wallet", "fin-rupiah", "fin-gems"),
    ("product", "KATALOG PRODUK", "Pilih produk, atur jumlah, lalu beli", "store-package", "store-discount", "store-flash"),
    ("transaction", "RIWAYAT TRANSAKSI", "Semua transaksi tercatat rapi", "trx-history", "trx-receipt", "trx-success"),
    ("payment", "PEMBAYARAN", "Bayar aman dengan PIN 6 digit", "fin-card", "acc-pin", "trx-success"),
    ("admin", "PANEL OWNER", "Kelola toko langsung dari Telegram", "acc-owner", "svc-settings", "fin-chart"),
    ("reseller", "MEMBERSHIP & RESELLER", "Harga khusus dan bonus deposit", "acc-reseller", "rw-membership", "fin-percent"),
    ("tutorial", "BANTUAN & TUTORIAL", "Panduan perintah dan cara belanja", "svc-tutorial", "svc-help", "st-question"),
    ("rental", "SEWA BOT TELEGRAM", "Bot aktif otomatis selama masa sewa", "svc-rental", "svc-telegram", "trx-timer"),
    ("info", "INFO TOKO", "Kabar, status bot, dan kontak admin", "svc-info", "svc-broadcast", "svc-online"),
    ("account", "AKUN & KEAMANAN", "Login, PIN, 2FA, dan perangkat", "acc-security", "acc-profile", "acc-password"),
    ("reward", "HADIAH & QUEST", "Streak, quest, dan hadiah harian", "rw-quest", "rw-streak", "dec-trophy"),
    ("promo", "INFO & PROMO", "Promo terbaru dari Agung Adi Store", "svc-broadcast", "store-sale", "store-voucher"),
    ("support", "LIVE CS & TIKET", "Admin siap membantu kamu", "svc-cs", "svc-ticket", "svc-message"),
]
ANIMS = [  # code, name, body, palette, glyph, motion
    ("welcome", "Welcome", "badge", "purple", "L:hand", "wave"),
    ("payment_success", "Pembayaran Berhasil", "coin", "green", "L:check", "success"),
    ("payment_failed", "Pembayaran Gagal", "badge", "red", "L:x", "fail"),
    ("deposit_success", "Deposit Berhasil", "coin", "gold", "L:arrow-down", "drop"),
    ("withdraw_success", "Withdraw Berhasil", "coin", "orange", "L:arrow-up", "rise"),
    ("order_success", "Pesanan Berhasil", "tile", "blue", "L:package-check", "success"),
    ("loading", "Loading", "badge", "blue", "L:loader-circle", "spin"),
    ("processing", "Diproses", "badge", "indigo", "L:cog", "gear"),
    ("notification", "Notifikasi", "badge", "gold", "L:bell", "bell"),
    ("error", "Error", "burst", "amber", "L:triangle-alert", "fail"),
    ("maintenance", "Maintenance", "tile", "orange", "L:wrench", "rock"),
    ("promotion", "Promo", "burst", "red", "L:percent", "pulse"),
]
ROWS = {r["code"]: r for r in load_catalog()}

def designs():
    out = []
    for r in load_catalog():
        out.append(dict(r, variant=None))
        for pal in VARIANTS.get(r["code"], []):
            out.append(dict(r, code=f'{r["code"]}-{pal}', name=f'{r["name"]} {COLOR_ID[pal]}', pal=pal, variant=pal))
    return out

def page_html(svg, w, h, bg="transparent"):
    return f'<html><body style="margin:0;background:{bg};width:{w}px;height:{h}px;overflow:hidden">{svg}</body></html>'

async def build_icons(pg):
    for d in ("png", "sticker", "thumb"): os.makedirs(f"{OUT}/{d}", exist_ok=True)
    ds = designs()
    await pg.set_viewport_size({"width": 512, "height": 512})
    for i, d in enumerate(ds):
        if os.path.exists(f'{OUT}/thumb/{d["code"]}.webp'): continue
        await pg.set_content(page_html(icon_svg(d["body"], d["pal"], d["glyph"]), 512, 512))
        p = f'{OUT}/png/{d["code"]}.png'
        await pg.screenshot(path=p, omit_background=True, clip={"x": 0, "y": 0, "width": 512, "height": 512})
        im = Image.open(p).convert("RGBA")
        im.save(p)
        im.save(f'{OUT}/sticker/{d["code"]}.webp', "WEBP", quality=92, method=4)
        im.resize((128, 128), Image.LANCZOS).save(f'{OUT}/thumb/{d["code"]}.webp', "WEBP", quality=82)
    print("icons:", len(ds))

def header_svg(slot, title, sub, main, s1, s2, th):
    t = THEMES[th]
    def nested(code, x, y, size, rot, uid, blur=0, op=1.0):
        r = ROWS[code]
        f = f' filter="url(#hb{blur})"' if blur else ""
        return (f'<g transform="rotate({rot} {x + size / 2} {y + size / 2})" opacity="{op}"{f}><svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 512 512">'
                f'{icon_inner(r["body"], r["pal"], r["glyph"], uid)}</svg></g>')
    words = title.split(" ")
    lines = [title] if len(title) <= 13 else [" ".join(words[: (len(words) + 1) // 2]), " ".join(words[(len(words) + 1) // 2:])]
    if len(lines) == 2 and len(words) == 3 and len(words[0]) + len(words[1]) + 1 <= 12: lines = [" ".join(words[:2]), words[2]]
    fs = 92 if len(lines) == 1 else 78
    ty = 318 if len(lines) == 1 else 270
    ttl = "".join(f'<text x="112" y="{ty + i * (fs + 6)}" font-family="Noto Sans" font-weight="800" font-size="{fs}" fill="url(#ht)" letter-spacing="-1.5">{l.replace("&", "&amp;")}</text>' for i, l in enumerate(lines))
    sy = ty + (len(lines) - 1) * (fs + 6) + 62
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
<defs><linearGradient id="hbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{t["c1"]}"/><stop offset="1" stop-color="{t["c2"]}"/></linearGradient>
<linearGradient id="ht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E6E0FF"/></linearGradient>
<linearGradient id="hcard" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient>
<linearGradient id="hacc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{t["accent"]}"/><stop offset="1" stop-color="{t["accent"]}" stop-opacity="0"/></linearGradient>
<filter id="hb90" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="90"/></filter>
<filter id="hb3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="hb2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
<pattern id="hgrid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#fff" stroke-opacity=".055" stroke-width="1.5"/></pattern>
<radialGradient id="hvig" cx="50%" cy="50%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
<rect width="1280" height="640" fill="url(#hbg)"/>
<circle cx="1010" cy="250" r="260" fill="{t["o1"]}" opacity=".75" filter="url(#hb90)"/><circle cx="240" cy="600" r="220" fill="{t["o2"]}" opacity=".55" filter="url(#hb90)"/>
<circle cx="1180" cy="620" r="160" fill="{t["accent"]}" opacity=".30" filter="url(#hb90)"/>
<rect width="1280" height="640" fill="url(#hgrid)"/><rect width="1280" height="640" fill="url(#hvig)"/>
<rect x="48" y="56" width="1184" height="528" rx="52" fill="url(#hcard)" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>
<rect x="112" y="128" width="{34 + 15.2 * len("AGUNG ADI STORE")}" height="46" rx="23" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".25"/>
<circle cx="136" cy="151" r="7" fill="{t["accent"]}"/>
<text x="154" y="159" font-family="Noto Sans" font-weight="700" font-size="21" fill="#fff" letter-spacing="3.2">AGUNG ADI STORE</text>
{ttl}
<rect x="112" y="{sy - 38}" width="150" height="7" rx="3.5" fill="url(#hacc)"/>
<text x="112" y="{sy + 14}" font-family="Noto Sans" font-weight="500" font-size="30" fill="#fff" fill-opacity=".86">{sub.replace("&", "&amp;")}</text>
{nested(s1, 700, 84, 150, -14, "a", 3, .85)}{nested(s2, 1064, 398, 156, 12, "b", 2, .92)}{nested(main, 772, 110, 430, 0, "m")}
</svg>'''

async def build_headers(pg):
    os.makedirs(f"{OUT}/header", exist_ok=True); os.makedirs(f"{OUT}/thumb", exist_ok=True)
    await pg.set_viewport_size({"width": 1280, "height": 640})
    n = 0
    for th in THEMES:
        for h in HEADERS:
            await pg.set_content(page_html(header_svg(*h, th), 1280, 640, "#000"))
            tmp = f"{OUT}/header/_tmp.png"
            await pg.screenshot(path=tmp, clip={"x": 0, "y": 0, "width": 1280, "height": 640})
            im = Image.open(tmp).convert("RGB")
            im.save(f"{OUT}/header/{h[0]}-{th}.jpg", "JPEG", quality=90, optimize=True)
            im.resize((320, 160), Image.LANCZOS).save(f"{OUT}/thumb/header-{h[0]}-{th}.webp", "WEBP", quality=80)
            n += 1
    os.remove(f"{OUT}/header/_tmp.png")
    print("headers:", n)

ANIM_JS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "anim.js")).read()

async def build_anims(pg):
    os.makedirs(f"{OUT}/anim", exist_ok=True)
    await pg.set_viewport_size({"width": 512, "height": 512})
    bg = Image.new("RGB", (512, 512)); px = bg.load()
    for y in range(512):
        for x in range(512):
            d = min(1.0, (((x - 256) ** 2 + (y - 230) ** 2) ** 0.5) / 380)
            px[x, y] = (int(46 - 31 * d), int(38 - 26 * d), int(110 - 72 * d))
    bg.save(f"{OUT}/anim/_bg.png")
    for code, name, body, pal, g, motion in ANIMS:
        fd = f"{OUT}/anim/_f_{code}"; shutil.rmtree(fd, ignore_errors=True); os.makedirs(fd)
        extra = f'<g id="fx-back"></g>'
        svg = icon_svg(body, pal, g, 512, uid="i", parts=True, extra=extra).replace("</svg>", '<g id="fx-front"></g></svg>')
        await pg.set_content(page_html(svg, 512, 512) + f"<script>{ANIM_JS}</script>")
        await pg.evaluate("([m, c]) => window.initAnim(m, c)", [motion, list(PAL[pal])])
        for f in range(90):
            await pg.evaluate("t => window.setT(t)", f / 30)
            await pg.screenshot(path=f"{fd}/f{f:03d}.png", omit_background=True, clip={"x": 0, "y": 0, "width": 512, "height": 512})
        run = lambda *a: subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *a], check=True)
        webm = f"{OUT}/anim/{code}.webm"
        for br in ("520k", "380k", "260k", "180k"):
            run("-framerate", "30", "-i", f"{fd}/f%03d.png", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", br, "-an", "-t", "3", "-auto-alt-ref", "0", webm)
            if os.path.getsize(webm) <= 250_000: break
        run("-loop", "1", "-i", f"{OUT}/anim/_bg.png", "-framerate", "30", "-i", f"{fd}/f%03d.png", "-filter_complex", "[0][1]overlay=shortest=1,format=yuv420p",
            "-c:v", "libx264", "-crf", "24", "-preset", "slow", "-an", "-movflags", "+faststart", "-t", "3", f"{OUT}/anim/{code}.mp4")
        run("-loop", "1", "-i", f"{OUT}/anim/_bg.png", "-framerate", "30", "-i", f"{fd}/f%03d.png", "-filter_complex",
            "[0][1]overlay=shortest=1,fps=15,scale=320:320:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
            "-t", "3", f"{OUT}/anim/{code}.gif")
        Image.open(f"{fd}/f045.png").resize((128, 128), Image.LANCZOS).save(f"{OUT}/thumb/anim-{code}.webp", "WEBP", quality=82)
        shutil.copy(f"{fd}/f045.png", f"{OUT}/anim/{code}-poster.png")
        shutil.rmtree(fd)
        print("anim", code, {e: os.path.getsize(f"{OUT}/anim/{code}.{e}") for e in ("webm", "mp4", "gif")})

async def main():
    stages = sys.argv[1:] or ["icons", "headers", "anims", "tgs"]
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        pg = await b.new_page(viewport={"width": 512, "height": 512})
        if "icons" in stages: await build_icons(pg)
        if "headers" in stages: await build_headers(pg)
        if "anims" in stages: await build_anims(pg)
        await b.close()
    if "tgs" in stages:
        import tgs; tgs.build_all(f"{OUT}/anim")

if __name__ == "__main__": asyncio.run(main())
