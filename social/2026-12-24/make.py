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
ROOM = 'https://exhibition.awalkaday.art/simulation-2/'
SHADE = 'linear-gradient(#000a 0,#0000 22%,#0000 48%,#000d 82%)'

code = segno.make(ROOM, error='m')
code.save(str(HERE / 'space-qr-code.svg'), scale=10, border=4)
code.save(str(HERE / 'space-qr-code.png'), scale=30, border=4)

PAGE = '''<body style="margin:0;width:1080px;height:1350px;position:relative;overflow:hidden;font-family:Inter;color:#fff;background:#111">
<img src="{img}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;{fit}"><div style="position:absolute;inset:0;background:{shade}"></div>
<div style="position:absolute;left:72px;top:72px;font-size:34px;font-weight:500">Time is the material</div>{middle}
<div style="position:absolute;left:72px;right:72px;bottom:72px"><div style="font-size:40px;color:#ddd">{date}</div>
<div style="font-size:{size}px;font-weight:700;letter-spacing:-.03em;line-height:1.04;margin:10px 0 24px">{word}</div>
<div style="font-size:30px;line-height:1.42;color:#ddd">{foot}</div></div></body>'''

def photo(img, position, date, word, foot):
    return PAGE.format(img=img.as_uri(), fit=f'object-position:{position}', shade=SHADE, middle='', date=date, word=word, foot=foot, size=128)

room = HERE / 'source/virtual-room.jpg'
qr = f'<div style="position:absolute;left:0;right:0;top:215px;text-align:center"><img src="{(HERE / "space-qr-code.png").as_uri()}" style="width:580px;border-radius:6px"></div>'
CARDS = [
    photo(HERE / 'source/hand.jpg', 'center', '2025', 'A mark.', 'Left on a wall by a stranger.<br>Simulation #1 at Hectolitre, Brussels Art Week'),
    photo(DOCS / '044.jpg', '62% center', '2026', 'A light.', 'Shown for the first time, in a shop window.<br>Simulation #2 at Hectolitre, Brussels Art Week'),
    photo(room, 'center', '24 December 2026', 'A name?', 'Walk into the virtual room and give it one.<br>exhibition.awalkaday.art'),
    PAGE.format(img=room.as_uri(), fit='filter:blur(14px) brightness(.35);transform:scale(1.06)', shade='none', middle=qr, date='', size=96,
                word='Come in.<br>Name a mark.', foot='exhibition.awalkaday.art<br>Simulation #2, by Chris-Armel Iradukunda (daqhris)<br>Trait d’Union, Hectolitre, Brussels'),
]
with sync_playwright() as p:
    import os
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
    tab = browser.new_page(viewport={'width': 1080, 'height': 1350})
    for i, html in enumerate(CARDS, 1):
        page = HERE / 'page.html'
        page.write_text(html)
        tab.goto(page.as_uri())
        tab.wait_for_timeout(500)
        tab.screenshot(path=str(HERE / f'time-is-the-material-{i}.jpg'), type='jpeg', quality=93)
        page.unlink()
    browser.close()
