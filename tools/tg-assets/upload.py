"""Registers the built assets through the admin-only `telegram-manage` function (studio_upload).
Needs an admin session: TGA_TOKEN (access token) and TGA_URL/TGA_ANON, or ~/.cache/lovable-auth/session.json."""
import base64, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import designs, HEADERS, THEMES, ANIMS, OUT

URL = os.environ.get("TGA_URL", "https://qhkcohwrforhqjylaapo.supabase.co") + "/functions/v1/telegram-manage"
ANON = os.environ.get("TGA_ANON", "sb_publishable_gokcvCzf6wJZgaGcmEirYQ_1TB8VTiJ")
TOKEN = os.environ.get("TGA_TOKEN") or json.load(open(os.path.expanduser("~/.cache/lovable-auth/session.json")))["access_token"]

def call(body):
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": f"Bearer {TOKEN}", "apikey": ANON})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:200]
            if e.code < 500: return {"error": msg}
        except Exception as e: msg = str(e)
    return {"error": msg}
b64 = lambda p: base64.b64encode(open(p, "rb").read()).decode()

def jobs():
    out = []
    for d in designs():
        common = dict(action="studio_upload", builtin=True, category=d["category"], emoji=d["emoji"], color=d["pal"], design=d["code"], width=512, height=512,
                      preview=b64(f'{OUT}/thumb/{d["code"]}.webp'))
        out.append(dict(common, code=d["code"], kind="png", folder="png", name=d["name"], filename=f'{d["code"]}.png', transparent=True, data=b64(f'{OUT}/png/{d["code"]}.png')))
        out.append(dict(common, code=f'{d["code"]}-stk', kind="sticker_static", folder="sticker", name=f'{d["name"]} (stiker)', filename=f'{d["code"]}.webp', data=b64(f'{OUT}/sticker/{d["code"]}.webp')))
    for th, t in THEMES.items():
        for h in HEADERS:
            out.append(dict(action="studio_upload", builtin=True, category="header", code=f"header-{h[0]}-{th}", kind="image", folder="header", color=th, design=f"header-{h[0]}",
                            name=f'Header {h[1].title()} ({t["name"]})', filename=f"{h[0]}-{th}.jpg", width=1280, height=640, transparent=False,
                            data=b64(f"{OUT}/header/{h[0]}-{th}.jpg"), preview=b64(f"{OUT}/thumb/header-{h[0]}-{th}.webp")))
    for code, name, *_ in ANIMS:
        pv = b64(f"{OUT}/thumb/anim-{code}.webp")
        for ext, kind, label in (("webm", "sticker_video", "stiker video"), ("tgs", "sticker_animated", "stiker animasi"), ("gif", "gif", "GIF"), ("mp4", "gif", "MP4")):
            out.append(dict(action="studio_upload", builtin=True, category="animation", code=f"anim-{code}-{ext}", kind=kind, folder="anim", design=f"anim-{code}",
                            name=f"{name} ({label})", filename=f"{code}.{ext}", width=512 if ext != "gif" else 320, height=512 if ext != "gif" else 320, data=b64(f"{OUT}/anim/{code}.{ext}"), preview=pv))
    seen = set()
    for d in designs():
        if d["variant"] or d["emoji"] in seen: continue
        seen.add(d["emoji"])
        out.append(dict(action="studio_unicode", builtin=True, emoji=d["emoji"], name=d["name"], category=d["category"]))
    return out

if __name__ == "__main__":
    js = jobs(); bad = 0
    with ThreadPoolExecutor(6) as ex:
        for j, r in zip(js, ex.map(call, js)):
            if r.get("error"): bad += 1; print("GAGAL", j.get("code") or j.get("emoji"), r["error"])
    print(f"selesai: {len(js)} aset, gagal {bad}")
