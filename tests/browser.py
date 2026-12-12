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
    from tutor import check_tutor
    check_tutor(browser, f"http://127.0.0.1:{http.server_port}")
    from verifier import check_verifier
    check_verifier(browser, f"http://127.0.0.1:{http.server_port}")
    from journey import check_journey
    check_journey(browser, f"http://127.0.0.1:{http.server_port}")
    for width in [360,1280]:
        page=browser.new_page(viewport={'width':width,'height':800},has_touch=width<500,is_mobile=width<500)
        page.set_default_timeout(3500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda r:r.abort() if r.request.url.startswith('https:') else r.continue_())
        page.goto(f'http://127.0.0.1:{http.server_port}/')
        for url in ['courses','careers','workshop/placement','workshop/drills','workshop/desktop','workshop/fits','projects','portfolio','training','login','register','settings','dashboard','certificate']+['learn/lesson-'+str(i) for i in range(1,54)]+['projects/'+str(i) for i in range(1,6)]+['projects/practice/'+slug for slug in page.evaluate('CAD_PRACTICE_PROJECTS.map(p=>p.slug)')]+['lab/2d']:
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
        # The camera must never change the saved model, exports or grade.
        def export_svg():
            with page.expect_download() as event:
                page.click('#exportSvg')
            return event.value.path().read_bytes()
        original=export_svg()
        svg=page.locator('#drawingSvg')
        def camera():
            return list(map(float,svg.get_attribute('viewBox').split()))
        before=camera()
        page.click('[data-view=in]')
        assert camera()[2]<before[2]
        svg.focus()
        x=camera()[0]
        page.keyboard.press('ArrowRight')
        assert camera()[0]>x
        page.keyboard.press('0')
        assert camera()[2]<before[2]
        page.click('[data-view=home]')
        svg.scroll_into_view_if_needed()
        box=svg.bounding_box()
        x,y=box['x']+box['width']*.5,box['y']+box['height']*.5
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+35,y+25,steps=6)
        page.mouse.up()
        assert camera()[0]<before[0] and camera()[1]<before[1]
        page.mouse.wheel(0,-100)
        page.wait_for_function('document.querySelector("#drawingSvg").viewBox.baseVal.width < 180')
        if width<500:
            old=camera()
            cdp=page.context.new_cdp_session(page)
            for kind,d in [('touchStart',30),('touchMove',60),('touchEnd',0)]:
                cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x+i*d,'y':y,'id':i+2} for i in [-1,1]] if d else []})
            assert camera()[2]<old[2]*.8
        assert original==export_svg()
        page.click('#validateLab')
        assert '100' in page.inner_text('#gradingResult')
        page.click('[data-view=home]')
        circle=svg.locator('circle[data-shape]').first
        if width<500: circle.tap()
        else: circle.click()
        assert page.input_value('#shape-x')=='15'
        page.click('[data-view=selection]')
        assert camera()[2]<30
        def go(url):
            page.evaluate('(url)=>new Promise(done=>{addEventListener("hashchange",()=>requestAnimationFrame(()=>done()),{once:true}); location.hash="/"+url})',url)
        go('courses')
        page.focus('.skip-content')
        page.keyboard.press('Enter')
        assert page.evaluate('document.activeElement.id')=='content-start'
        page.keyboard.press('Tab')
        assert page.evaluate('document.activeElement.hash')=='#/learn/lesson-1'
        assert page.locator('.listitem').count()==53
        page.select_option('#content-start select','core')
        assert page.locator('.listitem').count()==20
        page.fill('input[type=search]','What CAD really is')
        assert page.locator('.listitem').count()==1
        go('glossary/4')
        assert page.locator('dt').count()==4
        page.fill('input[type=search]','radius')
        assert 'Diameter and radius' in page.inner_text('dl')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        page.click('a.btn[href="#/learn/lesson-4"]')
        page.wait_for_selector('#quizForm')
        go('careers')
        assert page.locator('article a[href*="/projects/practice/"]').count()==6
        assert page.evaluate('Array.from(document.querySelectorAll(\'article a[href*="/projects/practice/"]\')).every(a=>CAD_PRACTICE_PROJECTS.some(p=>a.href.endsWith("/"+p.slug)&&p.track===a.closest("article").querySelector("h2").textContent))')
        go('workshop/placement')
        page.evaluate("""()=>{CAD_WORKSHOP.stages.forEach((q,i)=>document.querySelector('#placement').elements['p'+i].value=i?q[4]:3)}""")
        page.click('#placement button')
        assert '8 / 9' in page.inner_text('#planResult')
        assert page.locator('#planResult a[href="#/learn/lesson-3"]').count()
        go('workshop/drills')
        page.click('[data-new=rect]')
        page.click('#checkParts')
        assert 'width' in page.inner_text('#drillScore')
        page.fill('[data-key=w]','60')
        page.fill('[data-key=h]','40')
        page.click('#checkParts')
        assert '100%' in page.inner_text('#drillScore')
        page.click('#drillScore button')
        assert page.input_value('#difficulty')=='1'
        page.select_option('#difficulty','0')
        assert '✓' in page.inner_text('#difficulty option:checked')
        assert page.input_value('[data-key=w]')=='60'
        go('learn/lesson-1')
        def answer(first_wrong):
            page.evaluate("""bad=>{CAD_CONTENT.lessons[0].quiz.forEach((q,i)=>document.querySelector('#quizForm').elements['q'+i].value=bad&&!i?(q.answer==='A'?'B':'A'):q.answer);document.querySelector('#quizForm').requestSubmit()}""",first_wrong)
        answer(True)
        assert page.locator('#quizResult li.answer-review').count()==1
        page.click('#retryMissed')
        assert page.locator('#quizForm input:checked').count()==2
        answer(False)
        assert page.is_enabled('#completeLesson')
        answer(True)
        assert page.is_enabled('#completeLesson') and 'previous pass' in page.inner_text('#quizResult')
        go('workshop/desktop')
        assert page.locator('#practiceHost a[download]').count()==6
        assert page.locator('#practiceHost img').count()==4
        with page.expect_download() as file:
            page.locator('a[download][href$="plate-complete.FCStd"]').click()
        assert file.value.path().read_bytes()[:2]==b'PK'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        go('workshop/fits')
        assert page.locator('#practiceHost input').count()>=4
        page.fill('input[name=prediction]','0.07')
        page.click('#practiceHost button')
        assert 'Correct' in page.inner_text('#practiceHost [role=status]')
        # The public endpoint accepts a simple GET without credentials or custom headers.
        assert page.evaluate('''async()=>{
          const real=window.fetch;
          try{
            window.fetch=async (url,opt)=>Response.json({simple:!Object.keys(opt.headers).length});
            return (await CAD_CLOUD.verifyCertificate("test")).simple;
          }finally{window.fetch=real}
        }''')
        # Synthetic account data only. All external network requests are blocked.
        page.evaluate("""()=>{
          const id='12345678-1234-4234-9234-123456789012',date='2026-01-01T00:00:00Z';
          const review={submission_id:'entry',reviewed_at:date,project_submissions:{project_id:2,submitted_at:date},verdict:'changes_requested',score:70,feedback:'Private example',rubric:{points:[30,20,10,10]}};
          const cert={id,program_code:'cad-foundations',public_name:'Test graduate',issued_at:date,revoked_at:null};
          window.fakeAward=cert;
          Object.assign(CAD_CLOUD,{
            currentUser:()=>({id:'viewer',email:'test@example.invalid'}),
            officialStatus:async()=>({reviewer:'reviewer',status:{certificates:[cert]}}),
            verifyCertificate:async()=>({id,name:'Test graduate',valid:!cert.revoked_at,issuedAt:date}),
            getReviewInfo:async()=>[review],
            portfolioLoad:async()=>({profile:{display_name:'Test',is_public:false},entries:[],certificate:{id,issuedAt:date},submissions:[{id:'part',submittedAt:date,status:'approved',projectNumber:2,verification:{kind:'human',label:'Approved',scope:'Test scope',score:90,date}}]}),
            loadReviewQueue:async()=>({workload:{waiting:1,ready:1,blocked:0,oldest:date,overdue:1,recent:1},history:[review],pending:[{id:'entry',project_id:2,submitted_at:date,user_id:'other',submitted_notes:'Sample',evidence_paths:[],clearance:'cleared'}]})
          })
        }""")
        page.evaluate('''()=>{
          const dates={starts:"2026-01-01T00:00:00Z",ends:new Date(Date.now()+1000*3600).toISOString()};
          const a={id:"member",organization:"Training fixture",label:"Day",role:"learner",sharing:false,totals:null,...dates};
          const b={id:"lead",organization:"=Test()",label:"Evening",role:"instructor",sharing:false,...dates,totals:{learners:5,quizPasses:9,geometry:2,reviewed:1}};
          window.exampleGroup=b;
          CAD_CLOUD.trainingSummary=async()=>structuredClone([a,b]);
          CAD_CLOUD.trainingConsent=async(id,value)=>{if(id!==a.id)throw Error("wrong group");return a.sharing=value}
        }''')
        go('training')
        page.get_by_role('button',name='Include my results in group totals').click()
        page.get_by_role('button',name='Withdraw sharing').click()
        page.get_by_text('Sharing withdrawn.').wait_for()
        group=page.get_by_label('Organization and group')
        group.select_option('lead')
        assert page.get_by_text('Reviewed projects approved').is_visible()
        download=page.get_by_role('button',name='Download group totals (CSV)')
        with page.expect_download() as file:
            download.click()
        assert file.value.path().read_text().splitlines()==['participating_learners,official_quiz_passes,verified_plates,reviewed_projects','5,9,2,1']
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        page.evaluate('exampleGroup.totals=null')
        download.click()
        page.get_by_text('This group no longer has a report available.').wait_for()
        assert not download.count()
        go('certificate')
        page.click('#refreshVerified')
        page.wait_for_selector('#printableCertificate img')
        assert 'Jan 1, 2026' in page.inner_text('#printableCertificate')
        assert page.locator('#printableCertificate img').evaluate('img=>img.naturalWidth>0')
        page.emulate_media(media='print')
        assert not page.is_visible('.sidebar') and not page.is_visible('#printCertificate') and page.is_visible('#printableCertificate')
        page.emulate_media(media='screen')
        go('portfolio')
        assert page.locator('#privateReviews').get_by_text('Private example').count()==1
        assert not page.locator('input[name=shareCertificate]').is_checked()
        with page.expect_download() as file:
            page.click('[data-pack=all]')
        html=file.value.path().read_text()
        assert 'data:image/' in html and 'Skills summary' in html and '/verify?id=' in html
        assert 'Private example' not in html and 'test@example.invalid' not in html
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,'signed-in portfolio')
        go('reviewer')
        assert 'Oldest submission' in page.inner_text('#reviewQueue')
        for i,points in enumerate([34,23,10,13]): page.fill('input[name=points'+str(i)+']',str(points))
        assert page.inner_text('.reviewForm output')=='80 / 100'
        page.click('[data-template="0"]')
        assert '[feature]' in page.input_value('textarea[name=feedback]')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,'reviewer')
        page.evaluate('fakeAward.revoked_at=new Date().toISOString()')
        go('certificate')
        assert 'revoked' in page.inner_text('.content').lower()
        assert not page.locator('#printCertificate,#certificateRequestForm').count()

        page.evaluate('''()=>{
          CAD_CLOUD.currentUser=()=>null;
          CAD_CLOUD.portfolioPublic=async()=>({
            profile:{displayName:'Public alias'},
            projects:[{id:'example',projectNumber:2,title:'Public spacer',summary:'Example with a bore',tools:'FreeCAD',hasCover:true,
             verification:{kind:'human',score:91,label:'Approved',date:'2026-01-01T00:00:00Z',scope:'Reviewed example'}}],
            certificate:null
          });
          CAD_CLOUD.portfolioCover=async()=>await (await fetch('/resources/workshop/freecad-pad.jpg')).blob();
        }''')
        go('portfolio/12345678-1234-4234-9234-123456789012')
        assert page.locator('#publicPortfolio h1').inner_text()=='Public alias'
        with page.expect_download() as file:
            page.click('[data-pack=all]')
        public=file.value.path().read_text()
        assert 'Public spacer' in public and 'data:image/jpeg;base64' in public and 'Jan 1, 2026' in public
        assert all(private not in public for private in ['Test graduate','Private example','/verify?id=','test@example.invalid'])
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,'public profile')
        assert not errors,errors
        print(width,'passed')
        page.close()
http.shutdown()
