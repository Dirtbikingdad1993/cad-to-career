"""Production verifier UI with controlled public responses. No real award is issued."""
from uuid import uuid4

def check_verifier(browser, origin):
    page=browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers='block')
    page.set_default_timeout(5000)
    ident=str(uuid4())
    valid=dict(valid=True,revoked=False,id=ident,issuedAt='2026-03-17T12:00:00Z',program='CAD Foundations',name='Example <student>')
    payload=[]
    def route(r):
        if r.request.url.startswith(origin+'/'):
            return r.continue_()
        if '/functions/v1/cad-verify?id=' not in r.request.url:
            return r.abort()
        assert r.request.method=='GET' and 'authorization' not in r.request.headers
        code,body=payload.pop(0)
        r.fulfill(status=code,json=body,headers={"access-control-allow-origin":origin})
    page.route('**/*',route)
    page.goto(origin+'/verify.html?id='+ident+'extra')
    page.wait_for_selector('#result[data-state=invalid]')
    for status,response,state in [
        (200,valid,"valid"),
        (200,{"valid":False, "revoked":True},"invalid"),
        (200,{"valid":False},"invalid"),
        (503,{"error":"unavailable"},"error"),
        (200,{**valid,"id":str(uuid4())},"error"),
        (200,{"valid":True},"error")
    ]:
        payload.append((status,response))
        page.fill('#certificate-id',ident)
        page.click('#verify-button')
        page.wait_for_selector('#result[data-state='+state+']')
        page.wait_for_selector('#verify-button:enabled')
        assert not payload
        assert page.is_visible('#result-details')==(state=='valid')
        assert page.locator('#cert-name').text_content()==(valid['name'] if state=='valid' else '')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
    page.close()
    print('Public verification UI passed matching, revoked, missing, outage and malformed response cases.')
