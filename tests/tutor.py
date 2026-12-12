"""Exercise the mobile directory, per-lesson practice and explicit guest memory."""
def check_tutor(browser, origin):
    for w, h in [(320,690),(360,800),(412,840),(820,390)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,service_workers='block')
        page.set_default_timeout(4500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda r:r.abort() if r.request.url.startswith('https:') else r.continue_())
        page.goto(origin+'/')
        def button(name):
            return page.get_by_role('button',name=name,exact=True)
        def say(text):
            page.fill('#cad-help-input',text)
            button('Send').tap()
        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem('cad-tutor-guest-v1'))?.profile")
        page.wait_for_selector('.mobile-tutor-btn')
        assert 'AI tutor' in page.inner_text('.tutor-invite')
        page.evaluate('scrollTo(0,document.body.scrollHeight)')
        assert page.locator('.site-directory h2:visible').count()==1
        assert page.locator('.site-directory a svg:visible').count()==8
        assert page.locator('.site-directory a').evaluate_all("""rows=>rows.length===8 && rows.every((a,i)=>{
          const box=a.getBoundingClientRect();
          return a.querySelector('.link-no').innerText===String(i+1).padStart(2,'0') &&
            a.href && box.height>=48 && box.left>=0 && box.right<=innerWidth &&
            box.bottom<=document.querySelector('.mobilebar').getBoundingClientRect().top;
        })""")
        assert page.locator('.mobilebar a,.mobile-tutor-btn').evaluate_all("""items=>items.length===6&&items.every(el=>{
          const r=el.getBoundingClientRect();
          return r.height>=48 && r.width>=48 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
            el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        })"""),w
        button('AI Tutor').tap()
        page.wait_for_selector('dialog[open]')
        assert page.evaluate("""()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1&&
          document.getElementById('cad-help-input').getBoundingClientRect().bottom<=innerHeight""")
        page.keyboard.press('Escape')
        assert page.locator('dialog[open]').count()==0
        page.tap('.site-directory a[href="#/glossary"]')
        page.wait_for_selector('#content-start h1')
        page.wait_for_url('**/#/glossary')
        if w==360:
            page.goto(origin+'/#/learn/lesson-3')
            page.tap('.tutor-invite')
            assert 'This lesson · 3' in page.inner_text('.tutor-start')
            button('Worked example').tap()
            page.wait_for_selector('.tutor-bubble.guide')
            assert page.evaluate("CAD_CONTENT.lessons[2].guide.example") in page.inner_text('.tutor-bubble.guide')
            assert saved() is None
            button('Quiz me').tap()
            key=page.evaluate('CAD_CONTENT.lessons[2].quiz[0].answer')
            options=page.locator('.tutor-quiz > button')
            options.nth(('ABC'.index(key)+1)%3).tap()
            assert 'Try again' in page.inner_text('.tutor-quiz')
            options.nth('ABC'.index(key)).tap()
            button('Next question →').tap()
            assert page.evaluate('CAD_CONTENT.lessons[2].quiz[1].question') in page.inner_text('.tutor-quiz')
            button('Memory').tap()
            page.get_by_label('My tutor’s name').fill('Sparky')
            page.get_by_label('Call me').fill('Robin')
            button('Save names').tap()
            page.wait_for_selector('text=Names saved.')
            assert not saved()['keepChat'] and not saved()['chat']
            button('Chat').tap()
            say('Remember that I design desks in FreeCAD')
            page.wait_for_selector('text=Saved in Memory.',strict=False)
            assert saved()['notes']==['I design desks in FreeCAD']
            say('Remember that my password is private')
            assert 'Nothing was sent' in page.inner_text('.tutor-notice')
            assert len(saved()['notes'])==1
            page.reload()
            button('AI Tutor').tap()
            assert 'Robin' in page.inner_text('.tutor-intro') and 'Sparky' in page.inner_text('#cad-help-heading')
            assert 'FreeCAD' in page.inner_text('.tutor-intro')
            assert not page.locator('.tutor-bubble').count()
            button('Memory · 1').tap()
            button('Edit').tap()
            page.get_by_label('Edit memory').fill('I use LibreCAD')
            button('Update memory').tap()
            assert saved()['notes']==['I use LibreCAD']
            page.get_by_label('Remember our chats').check()
            button('Chat').tap()
            say('Which program do I use?')
            assert 'LibreCAD' in page.inner_text('.tutor-bubble.guide')
            assert len(saved()['chat'])==2
            page.reload()
            button('AI Tutor').tap()
            assert 'LibreCAD' in page.inner_text('.tutor-bubble.guide')
            button('Memory · 1').tap()
            button('Forget').tap()
            assert not saved()['notes']
            page.get_by_label('Remember our chats').uncheck()
            assert not saved()['chat']
            button('Reset all').tap()
            button('Erase everything').tap()
            assert saved() is None
            page.set_viewport_size({'width':360,'height':388})
            page.focus('#cad-help-input')
            assert button('Send').bounding_box()['y']+button('Send').bounding_box()['height']<=388
            button('Close AI tutor').tap()
            page.tap('.mobilebar a[href="#/lab/2d"]')
            page.wait_for_selector('#drawingSvg')
            page.tap('#addRect')
            page.set_viewport_size({'width':360,'height':800})
            button('AI Tutor').tap()
            button('Close AI tutor').focus()
            page.keyboard.press('Delete')
            assert page.locator('#drawingSvg rect[data-shape]').count()==1
            button('Pan & zoom').tap()
            assert 'Pinch' in page.inner_text('.tutor-bubble.guide')
        assert not errors,errors
        page.close()
    print('Tutor, memory, practice and directory passed at phone and landscape widths.')
