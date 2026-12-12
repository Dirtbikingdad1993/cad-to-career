"""Exercise actual signup, cloud client, lessons and CAD UI with an isolated HTTP fixture.
No external mail, users or awards. Run via browser.py, which serves only the production build.
"""
from urllib.parse import urlsplit
from uuid import uuid4


def check_journey(browser, origin):
    people, sessions, work, exercises = {}, {}, {}, {}
    errors = []

    def handle(route):
        req = route.request
        path = urlsplit(req.url).path
        def respond(data, code=200):
            route.fulfill(status=code, json=data, headers={"access-control-allow-origin": origin})
        data = req.post_data_json if req.post_data else {}
        if path == '/auth/v1/settings':
            return respond({'external': {'email': True}})
        if path == '/auth/v1/signup':
            uid = str(uuid4())
            people[data['email']] = {'id': uid, 'email': data['email']}
            return respond({'id': uid})
        if path == '/auth/v1/token':
            person = people[data['email']]
            token = str(uuid4())
            sessions['Bearer '+token] = person['id']
            return respond({'user': person, 'access_token': token, 'refresh_token': str(uuid4())})
        auth = req.headers.get('authorization')
        uid = sessions.get(auth)
        if not uid:
            return respond({'message': 'No session'}, 401)
        if path == '/auth/v1/logout':
            sessions.pop(auth)
            return respond({})
        if path == '/rest/v1/cloud_workspaces':
            if req.method in ('GET', 'PATCH') and 'user_id=eq.'+uid not in req.url:
                errors.append('wrong workspace filter')
            if req.method == 'POST' and data['user_id'] != uid:
                errors.append('wrong account')
            if req.method in ('PATCH', 'POST'):
                work[uid] = dict(user_id=uid, payload=data['payload'], updated_at=str(uuid4()))
            return respond([work[uid]] if uid in work else [])
        if path == '/functions/v1/cad-assess':
            if data['action'] == 'exercise':
                exercises.setdefault(uid, []).append(data['lessonId'])
            return respond({'status': {}, 'reviewer': None})
        if path == '/rest/v1/rpc/cad_upload_ready':
            return respond(False)
        route.abort()

    def login(page, email, register=False):
        def form(name):
            page.goto(origin+'/#/'+name)
            page.fill('input[name=email]', email)
            page.fill('input[name=password]', secret)
            if name == 'register':
                page.fill('input[name=confirm]', secret)
            page.click('#'+name+'Form button[type=submit]')
        if register:
            form('register')
            page.wait_for_selector('#authResult .notice')
            assert 'Check your email' in page.inner_text('#authResult'),page.inner_text('#authResult')
        form('login')
        page.wait_for_url('**/#/dashboard')
        page.wait_for_function("()=>/Cloud saved|Changes pending|Saving/.test(document.querySelector('#cloudBadge')?.textContent)")
        return people[email]['id']

    def logout(page):
        page.goto(origin+'/#/settings')
        page.click('#syncNow')
        page.wait_for_selector('#syncNow:enabled')
        page.click('#signOut')
        page.wait_for_url('**/#/login')
        assert not page.evaluate("CAD_CLOUD.currentUser()")
        assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('cad-to-career-account-')||k.includes('auth-session'))")
        assert not sessions

    secret = str(uuid4())
    for width in [360, 1280]:
        page = browser.new_page(viewport=dict(width=width,height=800),has_touch=width==360,is_mobile=width==360,service_workers="block")
        page.set_default_timeout(5000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda r: handle(r) if r.request.url.startswith('https:') else r.continue_())
        for idx in ([0,1] if width==360 else [1,0]):
            uid = login(page, f'learner{idx}@example.invalid', width==360)
            if width==360:
                page.goto(origin+'/#/courses')
                assert page.locator('progress').get_attribute('value')=='0'
                for lesson in range(1,5):
                    page.goto(origin+'/#/learn/lesson-'+str(lesson))
                    page.wait_for_selector('#quizForm')
                    keys = page.evaluate('n=>CAD_CONTENT.lessons[n-1].quiz.map(q=>q.answer)',lesson)
                    assert len(keys)==3 and not page.is_enabled('#completeLesson')
                    for i, value in enumerate(keys):
                        choice = 'B' if value=='A' else 'A'
                        page.check(f'#quizForm [name=q{i}][value={choice}]')
                    page.click('#quizForm button[type=submit]')
                    assert page.locator('#quizResult .answer-review').count()==3
                    assert not page.is_enabled('#completeLesson')
                    for i, value in enumerate(keys):
                        page.check(f'#quizForm [name=q{i}][value={value}]')
                    page.click('#quizForm button[type=submit]')
                    assert '100%' in page.inner_text('#quizResult')
                    page.check('#exerciseConfirm')
                    page.click('#completeLesson')
                    page.wait_for_selector('#exerciseConfirm:checked')
                page.goto(origin+'/#/lab/2d')
                assert not page.locator('#drawingSvg [data-shape]').count()
                page.tap('#addRect')
                page.fill('#shape-w','99')
                page.tap('#applyShape')
                page.tap('#undo')
                page.wait_for_selector('#drawingSvg rect[data-shape]')
                page.tap('#addCircle')
                page.fill('#shape-d',str(8+idx))
                page.fill('#shape-x','15')
                page.fill('#shape-y','15')
                page.tap('#applyShape')
                for x,y in [(105,15),(15,55),(105,55)]:
                    page.tap('#addCircle')
                    page.fill('#shape-x',str(x))
                    page.fill('#shape-y',str(y))
                    page.tap('#applyShape')
            else:
                page.goto(origin+'/#/courses')
                page.wait_for_selector('progress[value="4"]')
                page.goto(origin+'/#/lab/2d')
                page.wait_for_selector('#drawingSvg circle[data-shape]')
                assert page.locator('#drawingSvg circle[data-shape]').count()==4
            page.click('#validateLab')
            result = page.locator('#gradingResult').inner_text()
            assert ('100/100' if idx==0 else '80/100') in result,result[:95]

            logout(page)
            payload = work[uid]['payload']
            assert sorted(payload['completed'])==[1,2,3,4]
            assert exercises[uid]==[1,2,3,4]
            assert all(payload['quizzes'][str(i)]['passed'] for i in [1,2,3,4])
            assert payload['lab'][0]['w']==120 and payload['lab'][1]['d']==8+idx
            assert not errors, errors
        page.close()
    print('Two isolated HTTP fixtures passed signup, practice, feedback, sign-out and restore.')
