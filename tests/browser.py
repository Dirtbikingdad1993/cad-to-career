"""Run after the static build with Playwright and Chromium installed."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os, shutil, json
from playwright.sync_api import sync_playwright
headers=json.loads(Path('vercel.json').read_text())['headers'][0]['headers']
class Site(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        for h in headers:self.send_header(h['key'],h['value'])
        super().end_headers()
os.chdir('vercel-output')
http=ThreadingHTTPServer(('127.0.0.1',0),Site)
Thread(target=http.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in [360,1280]:
        page=browser.new_page(viewport={'width':width,'height':800},has_touch=width<500,is_mobile=width<500)
        page.set_default_timeout(3500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://**',lambda r:r.abort())
        page.goto(f'http://127.0.0.1:{http.server_port}/')
        for url in ['courses','careers','projects','portfolio','login','register','settings','dashboard','certificate']+['learn/lesson-'+str(i) for i in range(1,54)]+['projects/'+str(i) for i in range(1,6)]+['lab/2d']:
            page.evaluate('(url)=>new Promise(done=>{addEventListener("hashchange",()=>requestAnimationFrame(()=>done()),{once:true}); location.hash="/"+url})',url)
            assert page.locator('h1').count() and 'not found' not in page.locator('h1').first.inner_text().lower(),url
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,url)
        page.click('#addRect')
        for x,y in [(15,15),(105,15),(15,55),(105,55)]:
            page.click('#addCircle')
            page.fill('#shape-x',str(x))
            page.fill('#shape-y',str(y))
            page.click('#applyShape')
        page.click('#validateLab')
        assert '100' in page.inner_text('#gradingResult')
        page.reload()
        page.click('#validateLab')
        assert '100' in page.inner_text('#gradingResult')
        assert not errors,errors
        print(width,'passed')
        page.close()
http.shutdown()
