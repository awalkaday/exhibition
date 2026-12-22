"""Makes the images in this folder. Run from anywhere:

    pip install playwright segno && playwright install chromium
    python3 make.py          (needs the Inter typeface)

source/hand.jpg is photograph 10, cut free of its white mount; source/virtual-room.jpg
is a picture of the virtual room in the evening.
"""
from pathlib import Path
import segno
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[1] / 'simulation-2/public/documentation'
LOGOS = HERE.parents[1] / 'assets/awalkaday-hectolitre.svg'   # Hectolitre's with its agreement
BLUE = '#0c29e3'
ROOM = 'https://exhibition.awalkaday.art/simulation-2/'
SHADE = 'linear-gradient(#000a 0,#0000 22%,#0000 48%,#000d 82%)'

code = segno.make(ROOM, error='m')
code.save(str(HERE / 'space-qr-code.svg'), scale=10, border=4)
code.save(str(HERE / 'space-qr-code.png'), scale=30, border=4)

PAGE = '''<body style="margin:0;width:1080px;height:1350px;position:relative;overflow:hidden;font-family:Inter;color:#fff;background:#111">
<img src="{img}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;{fit}"><div style="position:absolute;inset:0;background:{shade}"></div>
<div style="position:absolute;left:72px;top:72px;font-size:34px;font-weight:500">Time is the material</div>
<img src="{logos}" style="position:absolute;right:72px;{at};width:330px">{middle}
<div style="position:absolute;left:72px;right:72px;bottom:72px"><div style="font-size:40px;color:#ddd">{date}</div>
<div style="font-size:{size}px;font-weight:700;letter-spacing:-.03em;line-height:1.04;margin:10px 0 24px">{word}</div>
<div style="font-size:30px;line-height:1.42;color:#eee">{foot}</div></div></body>'''

def page(at='bottom:196px', **k):
    return PAGE.format(at=at, logos=LOGOS.as_uri(), **k)

def photo(img, position, date, word, foot):
    return page(img=img.as_uri(), fit=f'object-position:{position}', shade=SHADE, middle='', date=date, word=word, foot=foot, size=128)

room = HERE / 'source/virtual-room.jpg'
qr = f'<div style="position:absolute;left:0;right:0;top:245px;text-align:center"><img src="{(HERE / "space-qr-code.png").as_uri()}" style="width:580px;border-radius:6px"></div>'
CARDS = [
    photo(HERE / 'source/hand.jpg', 'center', '2025', 'A mark.', 'Left on a wall by a stranger.<br>Simulation #1 at Hectolitre, Brussels Art Week'),
    photo(DOCS / '044.jpg', '62% center', '2026', 'A light.', 'Shown for the first time, in a shop window.<br>Simulation #2 at Hectolitre, Brussels Art Week'),
    photo(room, 'center', '24 December 2026', 'A name?', 'Walk into the virtual room and give it one.<br>exhibition.awalkaday.art'),
    page(img=room.as_uri(), fit='display:none', shade=BLUE, at='top:68px', middle=qr, date='', size=96,
                word='Come in.<br>Name a mark.', foot='exhibition.awalkaday.art<br>Simulation #2, by Chris-Armel Iradukunda (daqhris)<br>Trait d’Union, Hectolitre, Brussels'),
]

# For Hectolitre: a story (9:16) and a picture for the event page of its website (16:9).
SCENE = '''<body style="margin:0;width:{w}px;height:{h}px;position:relative;overflow:hidden;font-family:Inter;color:#fff;background:#111">
<img src="{img}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:{at}"><div style="position:absolute;inset:0;background:{shade}"></div>{inside}</body>'''
STORY = SCENE.format(w=1080, h=1920, img=room.as_uri(), at='46% center', shade='linear-gradient(#000b 0,#0000 30%,#0000 45%,#000e 80%)', inside=f'''
<img src="{LOGOS.as_uri()}" style="position:absolute;left:220px;top:280px;width:640px">
<div style="position:absolute;left:90px;right:90px;bottom:390px"><div style="font-size:42px;color:#ddd">24 December 2026, online</div>
<div style="font-size:112px;font-weight:700;letter-spacing:-.03em;line-height:1.04;margin-top:14px">Come in.<br>Name a mark.</div></div>''')
WEB = SCENE.format(w=1920, h=1080, img=(DOCS / '044.jpg').as_uri(), at='center 46%', shade='linear-gradient(20deg,#000d 8%,#0000 45%)', inside=f'''
<img src="{LOGOS.as_uri()}" style="position:absolute;left:96px;bottom:90px;width:470px">''')

# Teaser, 22 December: a story, so that the grid keeps its four images for the 24th. The hand alone,
# with room in the middle for Instagram's countdown sticker.
TEASER = SCENE.format(w=1080, h=1920, img=(HERE / 'source/hand.jpg').as_uri(), at='center', shade='linear-gradient(#000c 0,#0000 32%,#0000 55%,#000d 85%)', inside=f'''
<img src="{LOGOS.as_uri()}" style="position:absolute;right:72px;top:230px;width:330px">
<div style="position:absolute;left:84px;top:262px;font-size:40px;font-weight:500">Time is the material</div>
<div style="position:absolute;left:84px;right:84px;bottom:300px"><div style="font-size:44px;color:#ddd">2025. A mark, left by a stranger.</div>
<div style="font-size:112px;font-weight:700;letter-spacing:-.03em;line-height:1.04;margin-top:14px">In two days,<br>give it a name.</div></div>''')

JOBS = [(f'time-is-the-material-{i}.jpg', 1080, 1350, html) for i, html in enumerate(CARDS, 1)]
JOBS += [('hectolitre-story.jpg', 1080, 1920, STORY), ('hectolitre-web.jpg', 1920, 1080, WEB), ('teaser-story.jpg', 1080, 1920, TEASER)]
with sync_playwright() as p:
    import os
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
    for name, w, h, html in JOBS:
        tab = browser.new_page(viewport={'width': w, 'height': h})
        draft = HERE / 'page.html'
        draft.write_text(html)
        tab.goto(draft.as_uri())
        tab.wait_for_timeout(500)
        tab.screenshot(path=str(HERE / name), type='jpeg', quality=93)
        tab.close()
        draft.unlink()
    browser.close()
