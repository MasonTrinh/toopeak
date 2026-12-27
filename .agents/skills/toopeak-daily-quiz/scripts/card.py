from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
out=Path(sys.argv[1]).resolve()
data=json.loads((out/'quiz.json').read_text(encoding='utf-8-sig'))
data['art']=(out/'art.png').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    page=b.new_page(viewport={'width':1200,'height':1200})
    page.goto((Path(__file__).resolve().parents[1]/'assets/card.html').as_uri())
    page.evaluate('d=>draw(d)',data)
    page.screenshot(path=str(out/'post.png'))
    page.evaluate("document.body.style.zoom='0.45'")
    page.screenshot(path=str(out/'preview.png'),clip=dict(x=0,y=0,width=540,height=540))
    b.close()
