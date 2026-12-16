import json, pathlib, requests, concurrent.futures
from PIL import Image, ImageOps, ImageDraw
from io import BytesIO
ROOT = pathlib.Path(__file__).parent
assets = json.loads((ROOT/'assets.json').read_text())
out = ROOT/'dist/assets'; out.mkdir(exist_ok=True, parents=True)
def get(entry):
    group, i, data = entry
    dest = out/f'{group}-{i}.webp'
    if not dest.exists():
        r=requests.get(f'https://images.unsplash.com/photo-{data[0]}?auto=format&fit=max&w=1800&q=85',timeout=45)
        r.raise_for_status()
        im=Image.open(BytesIO(r.content)).convert('RGB')
        im.save(dest,'WEBP',quality=85)
        im.thumbnail((750,1000)); im.save(out/f'{group}-{i}-small.webp','WEBP',quality=78)
    return dest.name
jobs=[(g,i,d) for g,rows in assets.items() for i,d in enumerate(rows)]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    for r in pool.map(get,jobs): print(r)
for g,rows in assets.items():
    sheet=Image.new('RGB',(len(rows)*180,250),'white'); draw=ImageDraw.Draw(sheet)
    for i,d in enumerate(rows):
        im=Image.open(out/f'{g}-{i}.webp')
        sheet.paste(ImageOps.fit(im,(176,220)),(i*180,0)); draw.text((i*180+5,228),f'{g}-{i}',fill='black')
    sheet.save(ROOT/f'contact-{g}.jpg')
print('Downloaded and prepared',len(jobs),'photos')
