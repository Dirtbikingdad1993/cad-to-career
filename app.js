
(function(){
"use strict";
var content=window.CAD_CONTENT||{lessons:[],projects:[],software:[]};
var practiceCatalog=Array.isArray(window.CAD_PRACTICE_PROJECTS)?window.CAD_PRACTICE_PROJECTS:[];
var KEY="cad-to-career-local-v1";
var defaults={completed:[],quizzes:{},project1:null,drafts:{},notes:{},portfolio:[],displayName:"",lab:[],practiceProjects:{}};
var state={};try{var saved=JSON.parse(localStorage.getItem(KEY)||"{}");state=Object.assign({},defaults,saved);if(!Array.isArray(state.lab))state.lab=[];if(!Array.isArray(state.completed))state.completed=[]}catch(e){state=JSON.parse(JSON.stringify(defaults))}
var selected=null,history=[],future=[],lastGrading=null;
var activeStorageKey=KEY,cloudReady=false,cloudDirty=false,cloudSaveTimer=null,cloudSaveInFlight=null,cloudLoadSequence=0,cloudStatus="Guest • device only",verifiedStatus=null,reviewerRole=null;
var root=document.getElementById("root");
function saveLocalOnly(){try{localStorage.setItem(activeStorageKey,JSON.stringify(state))}catch(e){notify("Browser storage unavailable. Export your progress instead.")}}
function save(){state._updatedAt=new Date().toISOString();saveLocalOnly();if(window.CAD_CLOUD&&CAD_CLOUD.currentUser()){if(cloudReady)queueCloudSync();else{cloudDirty=true;try{localStorage.setItem(activeStorageKey+"-pending","1")}catch(_){}}}}
function escapeHtml(s){return String(s===undefined||s===null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function icon(name){var shapes={home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',lab:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h8v8H8z"/>',layers:'<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',chart:'<path d="M3 3v18h18"/><path d="M7 16v-4m5 4V8m5 8V5"/>',award:'<circle cx="12" cy="8" r="6"/><path d="m8 13-2 9 6-3 6 3-2-9"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',check:'<path d="m4 12 5 5L20 6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M19 13.5a7.5 7.5 0 0 0 0-3l2-1.5-2-3.5-2.5 1a8 8 0 0 0-2.5-1.5L13.5 2h-3l-.5 3a8 8 0 0 0-2.5 1.5L5 5.5 3 9l2 1.5a7.5 7.5 0 0 0 0 3L3 15l2 3.5 2.5-1A8 8 0 0 0 10 19l.5 3h3l.5-3a8 8 0 0 0 2.5-1.5l2.5 1 2-3.5z"/>'};return '<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" viewBox="0 0 24 24" aria-hidden="true">'+(shapes[name]||shapes.lab)+'</svg>'}
var nav=[["#/","Overview","home"],["#/courses","Courses","book"],["#/lab/2d","2D CAD Lab","lab"],["#/projects","Projects","layers"],["#/dashboard","Dashboard","chart"],["#/portfolio","Portfolio","user"],["#/certificate","Certificate","award"],["/support","Support us","heart"]];
function page(){return location.hash.slice(1)||"/"}
function navItem(n){return '<a class="nav '+(page()===n[0]?"active":"")+'" href="'+n[0]+'">'+icon(n[2])+escapeHtml(n[1])+'</a>'}
function layout(html,title){root.innerHTML='<div class="shell"><aside class="sidebar"><a class="brand" href="#/"><img class="tag-logo" src="/resources/cad-wordmark.svg" alt="CAD to Career" /></a><div class="section">LEARNING WORKSPACE</div>'+nav.slice(0,4).map(navItem).join("")+navItem(["#/workshop/drills","Practice workshop","layers"])+'<div class="section">YOUR JOURNEY</div>'+nav.slice(4).concat([["#/careers","Career paths","chart"]]).map(navItem).join("")+'<div class="sidebar-bottom">' + sidebarCloudHtml() + '<a class="nav" href="#/settings">'+icon("settings")+'Settings & export</a></div></aside><main class="main"><header class="topbar"><div class="breadcrumbs">CAD to Career / <strong>'+escapeHtml(title)+'</strong></div><a class="mobile-heading" href="#/"><img class="tag-logo" src="/resources/cad-wordmark.svg" alt="CAD to Career" /></a><div class="top-actions">' + topCloudHtml() + '</div></header><div class="content">'+html+'<footer class="footer"><a href="#/careers">Career paths</a> · <a href="/courses">Course directory</a> · CAD to Career · Free technical education · Guest work stays on this device; signed-in work syncs privately to the cloud · No certificate is awarded without verified assessment. · <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a> · <a href="/support">Support free CAD education</a></footer></div></main><nav class="mobilebar" aria-label="Mobile navigation">'+nav.slice(0,5).map(function(n){return '<a href="'+n[0]+'" class="'+(page()===n[0]?"active":"")+'">'+icon(n[2])+escapeHtml(n[1])+'</a>'}).join("")+'</nav></div>'}
function pct(n,total){return total?Math.min(100,Math.round(n/total*100)):0}
function lessonDone(n){return state.completed.indexOf(n)!==-1}
function validLessonId(n){return Number.isInteger(n)&&content.lessons.some(function(l){return l.id===n})}
function isCoreLesson(n){return content.lessons.some(function(l){return l.id===n&&!l.practiceOnly})}
function completedCount(){return content.lessons.filter(function(l){return lessonDone(l.id)}).length}
function passedCount(){return content.projects.filter(function(p){return p.id===1&&state.project1&&state.project1.pass}).length}
function stat(n,name){return '<div class="card"><div class="kpi">'+n+'</div><div class="kpi-label">'+name+'</div></div>'}
function titleBlock(eyebrow,title,sub){return '<div class="sectionhead"><div><div class="eyebrow">'+eyebrow+'</div><h2>'+title+'</h2>'+(sub?'<span class="muted smalltext">'+sub+'</span>':"")+'</div></div>'}
function overview(){
  const done = completedCount();
  const next = content.lessons.find(lesson => !lessonDone(lesson.id));
  const lessonLink = next ? '#/learn/' + next.slug : '#/projects';
  const lessonAction = next ? (done ? 'Resume lesson' : 'Start the first lesson') : 'Open your projects';
  const software = content.software.map(tool => `<li><a href="${escapeHtml(tool.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tool.name)}</a><span>${escapeHtml(tool.role)} · ${escapeHtml(tool.cost)}</span></li>`).join('');
  layout(`<div class="workbook">
    <section class="workbook-lead">
      <div><p class="workbook-meta">Free course · CAD foundations</p>
        <h1>Draw your first mounting plate.</h1>
        <p>How would you tell someone exactly where to drill four holes? Start with units and coordinates on your phone, then lay out the plate in the 2D lab.</p>
        <div class="actions"><a class="btn primary" href="${lessonLink}">${lessonAction}</a><a class="btn" href="#/workshop/drills">Try a drawing</a><a class="text-link" href="#/workshop/placement">Know CAD already?</a></div>
      </div>
      <figure><img src="/resources/mounting-plate.svg" width="440" height="274" alt="Top view of a 120 by 70 mm plate with four 8 mm holes."/>
        <figcaption><strong>Precision mounting plate</strong><span>Top view · mm</span></figcaption>
      </figure>
    </section>
    <section class="bench-section"><h2>Your workbook</h2><p class="bench-count">${done} of ${content.lessons.length} lessons confirmed · ${passedCount()} of 5 projects validated locally</p>
      <a class="bench-row" href="${lessonLink}"><small>${next ? 'Current lesson' : 'Project work'}</small><strong>${next ? escapeHtml(next.title) : 'Review your projects'}</strong><span>${next ? escapeHtml(next.unit) : 'Portfolio'}</span></a>
      <a class="bench-row" href="#/workshop/desktop"><small>Desktop guide</small><strong>From sketch to solid</strong><span>Start files and screenshots</span></a><a class="bench-row" href="#/lab/2d"><small>Drafting lab</small><strong>Lay out the hole pattern</strong><span>Browser CAD</span></a>
      <a class="bench-row" href="#/projects"><small>Project briefs</small><strong>Check and document your work</strong><span>5 assessed + ${practiceCatalog.length} practice</span></a>
      <a class="bench-row" href="#/careers"><small>Career paths</small><strong>Choose a project for your field</strong><span>6 paths and interview practice</span></a>
    </section>
    <section class="bench-section"><h2>Moving to desktop CAD</h2><p>Choose a tool for the kind of drawing or model you want to make. <a class="text-link" href="/resources/phone-to-desktop-roadmap.md">Read the setup guide</a>.</p><ul class="tool-index">${software}</ul></section></div>`, 'Overview');
}
function courses(){
 var groups={},total=content.lessons.length,core=content.lessons.filter(function(l){return !l.practiceOnly}).length;
 content.lessons.forEach(function(l){(groups[l.unit]||(groups[l.unit]=[])).push(l)});
 var html='<div class="eyebrow">STRUCTURED CURRICULUM</div><h1>CAD learning paths</h1><p class="muted">'+total+' detailed lessons, guided exercises, practice quizzes and five project milestones. The '+core+' core lessons belong to the existing certificate curriculum; additional lessons are practice-only and do not change certificate requirements. <a href="/resources/technical-references.html">Technical references ↗</a></p><progress class="progress-track" value="'+completedCount()+'" max="'+total+'" aria-label="Lessons completed"></progress><p class="smalltext muted">'+completedCount()+' of '+total+' lessons recorded in your learning workspace</p>';
 html+='<nav class="study-links" aria-label="Learning shortcuts"><a href="#/workshop/placement">Find my starting point</a><a href="#/workshop/drills">8 drawing challenges</a><a href="#/workshop/desktop">Desktop guide &amp; files</a><a href="#/careers">6 career paths</a></nav>';
 Object.keys(groups).forEach(function(unit){html+=titleBlock("COURSE MODULE",escapeHtml(unit),groups[unit].length+" lessons")+'<div class="list">'+groups[unit].map(function(l){return '<a class="listitem" href="#/learn/'+l.slug+'"><div class="step">'+(lessonDone(l.id)?"✓":l.id)+'</div><div class="listcontent"><strong>'+escapeHtml(l.title)+'</strong><p>'+escapeHtml(l.practice)+'</p><span class="smalltext muted">'+(l.practiceOnly?'Additional practice':'Core curriculum')+(window.CAD_WORKSHOP?' · ~'+window.CAD_WORKSHOP.minutes[l.id-1]+' min':'')+'</span></div><span class="badge '+(lessonDone(l.id)?"done":"")+'">'+(lessonDone(l.id)?"Confirmed":"Start")+'</span></a>'}).join("")+'</div>'});
 layout(html,"Courses");
}
// Keep the original answer key on each radio button as we vary its position.
function practiceOrder(){
 const order=[0,1,2];
 for(let i=2;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [order[i],order[j]]=[order[j],order[i]];
 }
 return order;
}
function lesson(slug){
 var l=content.lessons.find(function(x){return x.slug===slug});if(!l){notfound();return}
 var quiz=state.quizzes[l.id]||{},position=content.lessons.findIndex(function(x){return x.id===l.id});
 var previous=content.lessons[position-1],next=content.lessons[position+1],guide=l.guide||{};
 var sections=Array.isArray(l.sections)?l.sections:[];
 var existingExample=sections.find(function(section){return section.heading==='Worked example'});
 var reading=sections.filter(function(section){return section.heading!=='Worked example'});
 var steps=Array.isArray(guide.steps)&&guide.steps.length?guide.steps:(l.steps||[]);
 var html='<div class="lesson-page"><a class="lesson-back" href="#/courses">← All lessons</a>';
 html+='<header class="lesson-hero"><div class="lesson-hero-copy"><div class="lesson-kicker">'+escapeHtml(l.unit)+' <span> / </span> Lesson '+l.id+' of '+content.lessons.length+'</div><h1>'+escapeHtml(l.title)+'</h1><p class="lesson-intro">'+escapeHtml(l.body)+'</p><div class="lesson-tags"><span>'+(l.practiceOnly?'Additional practice':'Core curriculum')+'</span><span>'+(lessonDone(l.id)?'✓ Confirmed by you':'Not confirmed')+'</span></div></div><div class="lesson-hero-art" aria-hidden="true"><div class="blueprint-label">CAD TO CAREER <span>FIELD NOTES / '+String(l.id).padStart(2,'0')+'</span></div><svg viewBox="0 0 280 170" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M44 35h158v94H44z" stroke="currentColor" stroke-width="1.5"/><path d="M54 45h138v74H54z" stroke="currentColor" opacity=".2" stroke-dasharray="3 5"/><circle cx="73" cy="64" r="8" stroke="currentColor" stroke-width="1.5"/><circle cx="173" cy="64" r="8" stroke="currentColor" stroke-width="1.5"/><circle cx="73" cy="100" r="8" stroke="currentColor" stroke-width="1.5"/><circle cx="173" cy="100" r="8" stroke="currentColor" stroke-width="1.5"/><path d="M44 21h158M44 17v8M202 17v8M216 35v94M212 35h8M212 129h8" stroke="currentColor" opacity=".55"/><path d="M123 55v54M96 82h54" stroke="currentColor" opacity=".3" stroke-dasharray="3 5"/><path d="M230 111l16-9 16 9v20l-16 9-16-9zM230 111l16 10 16-10M246 121v19" stroke="currentColor" opacity=".5"/></svg><div class="blueprint-caption">DESIGN INTENT <span>•</span> PRACTICE <span>•</span> EVIDENCE</div></div></header>';
 if(window.CAD_WORKSHOP)html+=window.CAD_WORKSHOP.metadata(l.id);
 html+='<nav class="lesson-outline" aria-label="On this lesson"><span class="outline-label">IN THIS LESSON</span><button type="button" data-lesson-jump="lesson-reading"><b>01</b> Learn</button><button type="button" data-lesson-jump="lesson-example"><b>02</b> Example</button><button type="button" data-lesson-jump="lesson-practice"><b>03</b> Practice</button><button type="button" data-lesson-jump="lesson-quiz"><b>04</b> Quiz</button></nav>';
 html+='<div class="lesson-notice">'+(l.practiceOnly?'Additional practice lesson: progress is a learning record and does not change certificate requirements.':'Core curriculum: sign in to take the separate server-graded knowledge assessment.')+'</div>';
 html+='<section class="lesson-block" id="lesson-reading" tabindex="-1"><div class="lesson-section-heading"><span class="lesson-section-number">01</span><div><div class="lesson-overline">BUILD THE FOUNDATION</div><h2>Understand the idea</h2><p>Learn the principle before reaching for a tool.</p></div></div><div class="lesson-reading">';
 if(guide.concept)html+='<p class="lesson-lead">'+escapeHtml(guide.concept)+'</p>';
 if(guide.application)html+='<p>'+escapeHtml(guide.application)+'</p>';
 reading.forEach(function(section){html+='<div class="lesson-reading-note"><h3>'+escapeHtml(section.heading)+'</h3><p>'+escapeHtml(section.text)+'</p></div>'});
 if(!guide.concept&&!reading.length)html+='<p>'+escapeHtml(l.body)+'</p>';
 html+='</div></section>';
 html+='<section class="lesson-block" id="lesson-example" tabindex="-1"><div class="lesson-section-heading"><span class="lesson-section-number">02</span><div><div class="lesson-overline">SEE HOW IT WORKS</div><h2>Worked example</h2><p>Follow the reasoning, not just the final answer.</p></div></div><div class="lesson-example"><div class="example-mark" aria-hidden="true">↗</div><div><div class="example-label">WORK IT THROUGH</div>'+(existingExample?'<p>'+escapeHtml(existingExample.text)+'</p>':'')+(guide.example?'<p>'+escapeHtml(guide.example)+'</p>':'')+'</div></div>';
 if(guide.question&&guide.answer)html+='<details class="lesson-check"><summary><span>QUICK CHECK</span> '+escapeHtml(guide.question)+'</summary><p>'+escapeHtml(guide.answer)+'</p></details>';
 html+='</section>';
 if(window.CAD_WORKSHOP)html+=window.CAD_WORKSHOP.lessonExtra(l.id);
 html+='<section class="lesson-block" id="lesson-practice" tabindex="-1"><div class="lesson-section-heading"><span class="lesson-section-number">03</span><div><div class="lesson-overline">PUT IT INTO PRACTICE</div><h2>Guided practice</h2><p>Start on your phone. Use desktop CAD when the task calls for it.</p></div></div><div class="lesson-task"><div class="task-label">YOUR TASK</div><p>'+escapeHtml(l.practice)+'</p></div><ol class="lesson-steps">'+steps.map(function(step,i){return '<li><span aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><p>'+escapeHtml(step)+'</p></li>'}).join("")+'</ol>'+(guide.mistake?'<div class="lesson-caution"><strong>Common mistake to avoid</strong><p>'+escapeHtml(guide.mistake)+'</p></div>':'')+'<p class="lesson-reference"><a href="/resources/technical-references.html">Technical references and further reading ↗</a></p></section>';
 html+='<section class="lesson-block" id="lesson-quiz" tabindex="-1"><div class="lesson-section-heading"><span class="lesson-section-number">04</span><div><div class="lesson-overline">KNOWLEDGE CHECK</div><h2>Test your understanding</h2><p>'+(l.practiceOnly?'Practice feedback is recorded in your learning workspace.':'The local practice quiz is separate from official, server-graded questions.')+'</p></div></div>';
 html+='<form id="quizForm" data-id="'+l.id+'" class="lesson-quiz"><div class="quiz-intro"><strong>Three practice questions. Take your time.</strong><p>Practice score ≥80% (all three correct). Local practice scores do not award official course credit.</p></div>'+l.quiz.map(function(q,i){return '<fieldset class="quizq"><legend><span class="question-number">0'+(i+1)+'</span>'+escapeHtml(q.question)+'</legend><div class="options">'+practiceOrder().map(function(j){const opt=q.options[j];return '<label class="option"><input required type="radio" name="q'+i+'" value="'+("ABC"[j])+'"><span>'+escapeHtml(opt)+'</span></label>'}).join("")+'</div></fieldset>'}).join("")+'<div class="actions"><button class="btn primary" type="submit">Grade my answers</button></div><div id="quizResult" aria-live="polite">'+(quiz.passed?'<p class="notice">Best practice score · passed ('+quiz.score+'%).</p>':"")+'</div></form></section>';
 if(cloudUser()&&!l.practiceOnly){
  html+='<section class="panel" data-margin-top="20" aria-label="Official assessment"><div class="eyebrow">SERVER-VERIFIED KNOWLEDGE CHECK</div><h2>Official lesson assessment</h2><p class="muted">This assessment uses a separate question set, graded privately on the server. Five attempts per lesson are allowed in a rolling 24-hour period. Correct answers are not distributed to browsers. A quiz alone is not proof of design skill.</p><div id="officialExamContainer" aria-live="polite"><p>Loading official questions…</p></div></section>';
 }else if(!l.practiceOnly){
  html+='<div class="notice">The three questions above are guest practice only. <a href="#/register">Create a free account</a> or <a href="#/login">sign in</a> to take the separate official assessment.</div>';
 }
 html+='<section class="lesson-confirm"><div><div class="lesson-overline">YOUR LEARNING RECORD</div><h2>Confirm practical work</h2><p>After passing the quiz and completing the task, confirm the work yourself. This is a learning record, not independent verification of practical skill.</p></div><label class="option"><input type="checkbox" id="exerciseConfirm" '+(lessonDone(l.id)?"checked":"")+'/><span>I personally completed the practical task and understand the lesson.</span></label><div class="actions"><button type="button" class="btn primary" id="completeLesson" data-lesson="'+l.id+'" '+(!quiz.passed?"disabled":"")+'>'+(lessonDone(l.id)?"Update confirmation":"Confirm lesson completed")+'</button></div></section>';
 html+='<nav class="lesson-bottom-nav" aria-label="Lesson navigation">'+(previous?'<a href="#/learn/'+previous.slug+'"><span>← PREVIOUS LESSON</span><strong>'+escapeHtml(previous.title)+'</strong></a>':'<a href="#/courses"><span>← COURSE</span><strong>All lessons</strong></a>')+(next?'<a class="next" href="#/learn/'+next.slug+'"><span>NEXT LESSON →</span><strong>'+escapeHtml(next.title)+'</strong></a>':'<a class="next" href="#/courses"><span>BACK TO COURSE →</span><strong>All lessons</strong></a>')+'</nav></div>';
 layout(html,l.title);
 const diagram=document.getElementById("lessonSheet");
 if(diagram&&window.CAD_VIEW)window.CAD_VIEW.mount(diagram);
 if(cloudUser()&&!l.practiceOnly)loadOfficialQuestions(l.id);
}
function projectCard(p){return '<a href="#/projects/'+p.id+'" class="card card-link"><div class="row between"><span class="badge">'+escapeHtml(p.level)+'</span><span class="badge '+(p.id===1&&state.project1&&state.project1.pass?"done":"pending")+'">'+(p.id===1&&state.project1&&state.project1.pass?"Locally validated":p.kind)+'</span></div><h3>0'+p.id+' · '+escapeHtml(p.title)+'</h3><p>'+escapeHtml(p.brief)+'</p><div class="row" data-wrap>'+p.skills.map(function(s){return '<span class="badge">'+escapeHtml(s)+'</span>'}).join("")+'</div></a>'}
function practiceRecord(slug){
 var store=state.practiceProjects;
 if(!store||typeof store!=="object"||Array.isArray(store))return {notes:"",checked:[]};
 var r=store[slug];return r&&typeof r==="object"&&!Array.isArray(r)?r:{notes:"",checked:[]};
}
function ensurePracticeRecord(slug){
 var p=practiceCatalog.find(function(x){return x.slug===slug});if(!p)return null;
 if(!state.practiceProjects||typeof state.practiceProjects!=="object"||Array.isArray(state.practiceProjects))state.practiceProjects={};
 if(!state.practiceProjects[slug])state.practiceProjects[slug]={notes:"",checked:[]};
 return state.practiceProjects[slug];
}
function practiceComplete(p){
 var record=practiceRecord(p.slug);
 return Array.isArray(record.checked)&&p.checks.every(function(_,i){return record.checked.indexOf(i)>=0});
}
function practiceCard(p){
 var completed=practiceComplete(p);
 return '<a href="#/projects/practice/'+encodeURIComponent(p.slug)+'" class="card card-link"><div class="row between"><span class="badge">'+escapeHtml(p.level)+'</span><span class="badge '+(completed?"done":"pending")+'">'+(completed?"Self-check complete":"Practice only")+'</span></div><h3>'+escapeHtml(p.title)+'</h3><p>'+escapeHtml(p.brief)+'</p><p class="smalltext muted">'+escapeHtml(p.track)+' · '+escapeHtml(p.hours)+' · '+escapeHtml(p.tools)+'</p></a>';
}
function projects(){
 var completed=practiceCatalog.filter(practiceComplete).length;
 layout('<div class="eyebrow">GUIDED CAD PORTFOLIO</div><h1>Projects and practice challenges</h1><p class="muted">Five assessed portfolio projects plus '+practiceCatalog.length+' additional hands-on practice projects. The additional challenges include detailed requirements, step-by-step plans, deliverables and self-review checklists.</p><div class="notice">The five certification-track projects remain separate. Additional practice projects are self-assessed and do not confer independently verified credit or a credential.</div>'+titleBlock("CERTIFICATION TRACK","Five assessed projects","Server checks and authorized review remain required for verified credit")+'<div class="grid two">'+content.projects.map(projectCard).join("")+'</div>'+titleBlock("EXPLORE AND PRACTICE","'+practiceCatalog.length+' extra project challenges",completed+' self-checks completed · Saved notes and checklist progress can sync to your private account')+'<div class="grid two">'+practiceCatalog.map(practiceCard).join("")+'</div>',"Projects");
}
function practiceProject(slug){
 var p=practiceCatalog.find(function(item){return item.slug===slug});if(!p)return notfound();
 var record=practiceRecord(p.slug),checked=Array.isArray(record.checked)?record.checked:[];
 var completed=practiceComplete(p);
 function items(values){return '<ol>'+values.map(function(value){return '<li>'+escapeHtml(value)+'</li>'}).join("")+'</ol>'}
 var html='<a href="#/projects" class="smalltext muted">← All projects</a><div class="eyebrow" data-margin-top="25">EXTRA PRACTICE · '+escapeHtml(p.level)+' · '+escapeHtml(p.track)+'</div><h1>'+escapeHtml(p.title)+'</h1><p class="muted">'+escapeHtml(p.brief)+'</p><div class="row" data-wrap><span class="badge">'+escapeHtml(p.hours)+'</span><span class="badge">'+escapeHtml(p.tools)+'</span><span class="badge" id="practiceCompletion">'+(completed?"Self-check complete":checked.length+" of "+p.checks.length+" checks")+'</span></div><div class="notice" data-margin-top="18">Practice exercise only. Checklist completion records your own review; it does not award certificate credit, independent engineering approval, or an official grade.</div>';
 html+='<div class="grid two" data-margin-top="20"><section class="panel"><h3>Design requirements</h3>'+items(p.specs)+'</section><section class="panel"><h3>Deliverables to export</h3>'+items(p.deliverables)+'</section></div>';
 html+='<section class="panel" data-margin-top="20"><h3>Step-by-step project plan</h3>'+items(p.steps)+'</section>';
 html+='<section class="panel" data-margin-top="20"><h3>Self-review checklist</h3><p class="muted">Tick each item only after inspecting your own work. These checks are not reviewed by a credential examiner.</p>'+p.checks.map(function(c,i){return '<label class="option"><input type="checkbox" data-practice-check="'+escapeHtml(p.slug)+'" data-check-index="'+i+'" '+(checked.includes(i)?"checked":"")+'/><span>'+escapeHtml(c)+'</span></label>'}).join("")+'</section>';
 html+='<section class="panel" data-margin-top="20"><h3>Save project notes</h3><p>Record measurements, CAD decisions, file names, and what you would improve. Notes and checklist items synchronize with your account when online; guest work stays on this device.</p><label class="field">Design journal<textarea id="practiceNotes" maxlength="5000" placeholder="Measurements, decisions, what I checked, next revision...">'+escapeHtml(record.notes||"")+'</textarea></label><button type="button" class="btn primary" id="savePracticeNotes" data-practice-slug="'+escapeHtml(p.slug)+'">Save practice notes</button></section><div class="actions"><a class="btn" href="#/projects">All projects</a><a class="btn" href="#/lab/2d">Open 2D CAD lab</a></div>';
 layout(html,p.title);
}

function project(id){
 var p=content.projects.find(function(x){return x.id===id});if(!p)return notfound();
 var draft=state.drafts[id]||"";
 var html='<a class="smalltext muted" href="#/projects">← All projects</a><div class="eyebrow" data-margin-top="25">PROJECT 0'+p.id+' · '+escapeHtml(p.kind)+'</div><h1>'+escapeHtml(p.title)+'</h1><div class="grid two"><div class="panel"><h3>Engineering brief</h3><p>'+escapeHtml(p.brief)+'</p></div><div class="panel"><h3>Required deliverables</h3><p>'+escapeHtml(p.evidence)+'</p><p><strong>Skill targets</strong>: '+p.skills.map(escapeHtml).join(", ")+'</p></div></div><div class="actions"><a class="btn" href="/resources/project-'+id+'-brief.md" target="_blank" rel="noopener noreferrer">Download brief & rubric ↗</a></div>';
 if(id===1){
   html+='<div class="actions"><a class="btn primary" href="#/lab/2d">Open geometry lab</a></div><div class="notice" data-margin-top="18">'+(cloudUser()?'Your finished plate will be checked by the server and recorded as Project 1 when it passes.':'Practice validation works as a guest. Sign in for official Project 1 geometry review and cloud progress.')+'</div>';
 }else{
   html+='<section class="panel" data-margin-top="20"><h3>Save your project work</h3><p>Prepare your native CAD file, neutral export, drawing or render, and engineering notes. Files stay private unless you choose to share an eligible portfolio image.</p><label class="field">Engineering notes<textarea id="draftNotes" data-id="'+id+'" placeholder="Dimensions, constraints, design choices and evidence...">'+escapeHtml(draft)+'</textarea></label><div class="actions"><button type="button" class="btn" id="saveDraft" data-id="'+id+'">Save draft notes'+(cloudUser()?' to cloud':' on this device')+'</button></div>';
   if(cloudUser()){
     html+='<p id="uploadAvailability" role="status">Checking secure upload availability…</p><form hidden id="submissionForm" data-id="'+id+'" class="stack" data-margin-top="20"><label class="field">Select evidence files (up to 8, maximum 25 MB each)<input type="file" id="submissionFiles" name="files" multiple required accept=".fcstd,.step,.stp,.pdf,.blend,.png,.jpg,.jpeg,.obj,.stl,.dxf,.glb,.json"/></label><label class="field">Submission rationale<textarea name="notes" required maxlength="12000" placeholder="Explain design intent, dimensions, how files can be verified and manufacturing decisions.">'+escapeHtml(draft)+'</textarea></label><button type="submit" class="btn primary">Upload privately & request human review</button><div id="submissionResult" role="status"></div><p class="smalltext muted">Uploads remain private. Submission creates a Needs Review record; it does not award project completion or a certificate. Allowed file types are checked before upload.</p></form>';
   }else{
     html+='<div class="notice" data-margin-top="18">Save drafts on this device. Private uploads require an account and an active screening service. <a href="#/register"><strong>Create account</strong></a></div>';
   }
   html+='</section>';
 }
 if(id>1&&window.CAD_REVIEWS)html+=window.CAD_REVIEWS.policy;
 layout(html,p.title);
 const availability=document.getElementById("uploadAvailability"),submission=document.getElementById("submissionForm");
 if(availability&&submission&&window.CAD_CLOUD?.uploadReady)CAD_CLOUD.uploadReady().catch(()=>false).then(ready=>{
   submission.hidden=ready!==true;
   availability.textContent=ready===true?"Files are quarantined for scanning before review.":"Uploads are paused or your storage limit has been reached. Save your notes and keep your CAD files on your device.";
 });
}
function download(name,content,type){var blob=new Blob([content],{type:type||"application/json"});var url=URL.createObjectURL(blob);var a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000)}
function num(id,fallback){var e=document.getElementById(id);return e?Number(e.value):fallback}
function exportDxf(shapes){
 const pairs=[0,"SECTION",2,"HEADER",9,"$ACADVER",1,"AC1015",9,"$INSUNITS",70,4,0,"ENDSEC",0,"SECTION",2,"ENTITIES"];
 for(const s of shapes){
   if(s.type==="circle")pairs.push(0,"CIRCLE",8,"0",10,s.x,20,s.y,30,0,40,s.d/2);
   if(s.type==="rect"){
     const corners=[[s.x,s.y],[s.x+s.w,s.y],[s.x+s.w,s.y+s.h],[s.x,s.y+s.h]];
     corners.forEach(([x,y],i)=>pairs.push(0,"LINE",8,"0",10,x,20,y,30,0,11,corners[(i+1)%4][0],21,corners[(i+1)%4][1],31,0));
   }
 }
 return pairs.concat([0,"ENDSEC",0,"EOF",""]).join("\r\n");
}
function practiceFit(shapes,w,h,d,offset){
 const near=(a,b,t=.25)=>Number.isFinite(a)&&Math.abs(a-b)<=t+1e-9;
 const remaining=shapes.slice(),missing=[];
 function check(label,test){
   const i=remaining.findIndex(test);
   if(i<0)missing.push(label);else remaining.splice(i,1);
 }
 check("outer rectangle",s=>s.type==="rect"&&near(s.x,0)&&near(s.y,0)&&near(s.w,w)&&near(s.h,h));
 for(const x of [offset,w-offset])for(const y of [offset,h-offset])
   check("hole at ("+x+", "+y+")",s=>s.type==="circle"&&near(s.x,x)&&near(s.y,y)&&near(s.d,d,.15));
 if(remaining.length)missing.push("remove extra or misplaced shapes");
 return missing;
}
let labCamera={};
function mountLabView(){
 const svg=document.getElementById("drawingSvg");
 if(!window.CAD_VIEW||!svg)return;
 labCamera.box??=window.CAD_VIEW.frame(state.lab);
 window.CAD_VIEW.mount(svg,{
   camera:labCamera,
   home:()=>window.CAD_VIEW.frame(state.lab),
   fit:()=>window.CAD_VIEW.bounds(state.lab),
   selection:()=>{
     const shape=state.lab.find(item=>item.id===selected);
     if(!shape){notify("Select a shape in the drawing or entity list first.");return null}
     return window.CAD_VIEW.bounds([shape]);
   }
 });
}
function saveDrawingSvg(){
 const clone=document.getElementById("drawingSvg").cloneNode(true);
 clone.setAttribute("viewBox",window.CAD_VIEW.frame(state.lab).join(" "));
 for(const attr of ["class","aria-describedby","aria-keyshortcuts","tabindex"])clone.removeAttribute(attr);
 clone.querySelectorAll("[data-shape]").forEach(el=>{
   for(const attr of ["role","tabindex","aria-pressed","data-shape"])el.removeAttribute(attr);
 });
 download("cad-to-career-drawing.svg",new XMLSerializer().serializeToString(clone),"image/svg+xml");
}
function lab(){var rects=state.lab.filter(function(s){return s.type==="rect"}).length;var circs=state.lab.filter(function(s){return s.type==="circle"}).length;var html='<div class="eyebrow">REAL GEOMETRY · MM UNITS</div><h1>Precision drafting lab</h1><a class="btn" href="#/workshop/drills">Practice 8 graded challenges</a><p class="muted">Enter actual measurements, select shapes to edit or delete, undo changes and export editable JSON. Your work autosaves to this device. Project 1 can be checked against tolerance requirements.</p><div class="notice">Start with a blank drawing. Build the plate and all four holes using the numeric shape controls. Select + Rectangle and apply the 120 × 70 dimensions at (0, 0). Add four Ø8 circles. Set X to 15 or 105 and Y to 15 or 55, using each combination once. Apply each edit and check your drawing.</div><div class="toolstrip" data-margin-top="20"><button id="addRect" class="btn small">+ Rectangle</button><button id="addCircle" class="btn small">+ Circle</button><button id="undo" class="btn small">↶ Undo</button><button id="redo" class="btn small">↷ Redo</button><button id="removeShape" class="btn small">Delete selected</button><button id="resetLab" class="btn small warning">Clear all</button></div><div class="lab-layout"><div><div class="canvas-wrap" id="canvasWrap"><svg id="drawingSvg" viewBox="0 0 180 130" role="group" aria-label="Drawing in millimeters. Select shapes with a tap, Enter or Space."></svg></div><p class="hint">Drawing origin: bottom-left at (0, 0). Grid spacing: 10 mm. Shape selection works by touch, mouse, or the keyboard-accessible entity list. Coordinates and measurements are numeric.</p><div class="actions"><button id="exportLab" class="btn small">'+icon("download")+' Export CAD JSON</button><button id="exportDxf" class="btn small">Export DXF</button><button id="exportSvg" class="btn small">Export SVG</button><label class="btn small">Import JSON <input type="file" id="importLab" accept=".json,application/json" data-hidden/></label></div></div><div class="stack"><div class="panel"><h3 id="editorTitle">Shape properties</h3><div class="fields" id="shapeEditor"></div><div id="shapeList" class="stack" role="group" aria-label="Keyboard-selectable drawing entities" data-margin-top="16"></div><div class="actions"><button id="applyShape" class="btn small primary">Apply dimensions</button></div></div><div class="panel"><h3>Drawing summary</h3><p><span class="stat">'+rects+'</span> rectangles<br><span class="stat">'+circs+'</span> circles</p><p class="smalltext muted">All lengths in millimeters. Coordinates are stored in document units.</p></div><div class="panel"><h3>Project 1 validator</h3><p>Target 120 × 70 mm plate, four 8 mm holes at the specified coordinates.</p><button class="btn primary" id="validateLab">Validate my geometry</button><details><summary>Two additional practice drawings</summary><p>Draw one plate at (0,0) with a hole at each corner, measured inward from both adjacent edges. Use ±0.25 mm for position and plate dimensions and ±0.15 mm for diameters. These checks give practice feedback only. Export your original work before starting over.</p><button type="button" class="btn" data-fit="160,55,5,12">Check nameplate · 160 × 55 · Ø5 · inset 12</button><button type="button" class="btn" data-fit="90,60,6,10">Check cover · 90 × 60 · Ø6 · inset 10</button><p id="practiceFeedback" role="status"></p></details><div id="gradingResult" aria-live="polite"></div></div></div></div>';layout(html,"CAD Lab");drawCanvas();editShape();mountLabView()}
function fmt(n){return Number(n).toFixed(2).replace(/\.?0+$/,"")}
function drawCanvas(){
 var s=document.getElementById("drawingSvg");if(!s)return;
 var bg='<rect x="0" y="0" width="180" height="130" fill="#f4f9fd"/>';
 for(var x=20;x<=170;x+=10)bg+='<line x1="'+x+'" y1="5" x2="'+x+'" y2="125" stroke="#d5e7ee" stroke-width=".25"/>';
 for(var y=10;y<=120;y+=10)bg+='<line x1="10" y1="'+y+'" x2="175" y2="'+y+'" stroke="#d5e7ee" stroke-width=".25"/>';
 bg+='<path d="M20 10 V110 H175" stroke="#6b9ba9" fill="none" stroke-width=".8"/><text x="24" y="122" font-size="5" fill="#537085">(0,0)</text><text x="170" y="122" font-size="5" fill="#537085">X →</text><text x="8" y="12" font-size="5" fill="#537085">Y</text>';
 state.lab.forEach(function(o,i){
  var active=selected===o.id,stroke=active?"#ec7d47":o.type==="rect"?"#127a8a":"#244c93";
  var label=(o.type==="rect"?"Rectangle":"Circle")+" "+(i+1)+" at X "+fmt(o.x)+", Y "+fmt(o.y);
  if(o.type==="rect"){
   label+=", width "+fmt(o.w)+", height "+fmt(o.h)+" millimeters";
   bg+='<rect tabindex="0" role="button" aria-label="'+escapeHtml(label)+'" data-shape="'+escapeHtml(o.id)+'" x="'+(20+o.x)+'" y="'+(110-o.y-o.h)+'" width="'+o.w+'" height="'+o.h+'" fill="#58c9d5" fill-opacity=".12" stroke="'+stroke+'" stroke-width="'+(active?"1.6":".85")+'"/>';
  }else{
   label+=", diameter "+fmt(o.d)+" millimeters";
   bg+='<circle tabindex="0" role="button" aria-label="'+escapeHtml(label)+'" data-shape="'+escapeHtml(o.id)+'" cx="'+(20+o.x)+'" cy="'+(110-o.y)+'" r="'+(o.d/2)+'" fill="#4b70aa" fill-opacity=".12" stroke="'+stroke+'" stroke-width="'+(active?"1.6":".85")+'"/>';
  }
 });
 s.innerHTML=bg;
 s.querySelectorAll("[data-shape]").forEach(function(el){
  var pick=function(){selected=el.getAttribute("data-shape");drawCanvas();editShape()};
  if(el.setAttribute)el.setAttribute("aria-pressed",String(el.getAttribute("data-shape")===selected));
  el.addEventListener("click",pick);
  el.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}});
 });
 renderShapeList();
}
function renderShapeList(){
 var el=document.getElementById("shapeList");if(!el)return;
 if(!state.lab.length){el.innerHTML='<p class="hint">No drawing entities yet. Add a rectangle or circle to begin.</p>';return}
 el.innerHTML='<p class="hint">Select an entity by keyboard or touch to edit its dimensions:</p>'+
  state.lab.map(function(shape,i){
   var isSelected=shape.id===selected;
   var label=(shape.type==="rect"?"Rectangle":"Circle")+" "+(i+1)+" · X="+fmt(shape.x)+" Y="+fmt(shape.y)+
     (shape.type==="rect"?" · "+fmt(shape.w)+" × "+fmt(shape.h)+" mm":" · Ø"+fmt(shape.d)+" mm");
   return '<button type="button" data-select-shape="'+escapeHtml(shape.id)+'" class="btn small '+(isSelected?"primary":"")+'" aria-pressed="'+(isSelected?"true":"false")+'">'+escapeHtml(label)+'</button>';
  }).join("");
}
function editShape(){var e=document.getElementById("shapeEditor");if(!e)return;var o=state.lab.find(function(s){return s.id===selected});var title=document.getElementById("editorTitle");if(!o){title.textContent="Shape properties";e.innerHTML='<p class="muted smalltext" data-grid-full>Tap a shape in the drawing to edit its measured geometry. New shapes can be added above.</p>';return}title.textContent=(o.type==="rect"?"Rectangle":"Circle")+" properties";e.innerHTML=(o.type==="rect"?["x","y","w","h"]:["x","y","d"]).map(function(k){return '<label class="field">'+({x:"X",y:"Y",w:"Width",h:"Height",d:"Diameter"}[k])+'<input inputmode="decimal" type="number" step="0.01" id="shape-'+k+'" value="'+o[k]+'"/></label>'}).join("")}
document.addEventListener("click",function(event){
 const button=event.target.closest("[data-fit]");
 if(button?.dataset?.fit){
   const misses=practiceFit(state.lab,...button.dataset.fit.split(",").map(Number));
   document.getElementById("practiceFeedback").textContent=misses.length?"Check "+misses.join(", "):"All five practice dimensions passed.";
 }
 if(event.target.id==="careerSummary")careerSummary();
 if(event.target.id==="recoverEdits"&&cloudUser()){
   const copy=localStorage.getItem(activeStorageKey+"-recovery");
   if(copy)download("cad-conflict-backup.json",copy);else notify("No conflict backup on this device.");
 }
});
function record(){history.push(JSON.stringify(state.lab));if(history.length>60)history.shift();future=[]}
function addShape(type){record();var id="shape-"+Date.now()+"-"+Math.round(Math.random()*1e6);state.lab.push(type==="rect"?{id:id,type:type,x:0,y:0,w:120,h:70}:{id:id,type:type,x:15,y:15,d:8});selected=id;state.project1=null;save();lab()}
function applyShape(){var obj=state.lab.find(function(o){return o.id===selected});if(!obj)return;var keys=obj.type==="rect"?["x","y","w","h"]:["x","y","d"];var vals={};for(var i=0;i<keys.length;i++){vals[keys[i]]=num("shape-"+keys[i],NaN);if(!Number.isFinite(vals[keys[i]])||Math.abs(vals[keys[i]])>10000){notify("Enter finite geometry values within ±10,000 mm.");return}}if((obj.type==="rect"&&(vals.w<=0||vals.h<=0))||(obj.type==="circle"&&vals.d<=0)){notify("Sizes must be positive.");return}record();Object.assign(obj,vals);state.project1=null;save();drawCanvas();editShape();notify("Geometry updated and saved.")}
function gradeProject1(shapes){if(!Array.isArray(shapes)||shapes.some(function(shape){return !shape||typeof shape!=="object"||Array.isArray(shape)}))return {pass:false,score:0,reasons:["No valid drawing."]};var reasons=[],score=0;var rect=shapes.filter(function(x){return x.type==="rect"}),circles=shapes.filter(function(x){return x.type==="circle"});function within(a,b,t){return typeof a==="number"&&Number.isFinite(a)&&Math.abs(a-b)<=t+1e-9}if(rect.length===1&&within(rect[0].x,0,.25)&&within(rect[0].y,0,.25)&&within(rect[0].w,120,.25)&&within(rect[0].h,70,.25)){score+=20;reasons.push("✓ Outer plate: 120 × 70 mm at origin.")}else reasons.push("✕ Plate must be exactly one 120 × 70 mm rectangle at (0,0), tolerance ±0.25 mm.");var expected=[[15,15],[105,15],[15,55],[105,55]];var used={};expected.forEach(function(pt,i){var idx=circles.findIndex(function(c,j){return !used[j]&&within(c.x,pt[0],.25)&&within(c.y,pt[1],.25)&&within(c.d,8,.15)});if(idx!==-1){score+=20;used[idx]=true;reasons.push("✓ Hole "+(i+1)+": Ø8 at ("+pt.join(", ")+").")}else reasons.push("✕ Missing/incorrect hole at ("+pt.join(", ")+"), Ø8 mm. Center tolerance ±0.25 mm; diameter ±0.15 mm.")});if(rect.length!==1||circles.length!==4||shapes.length!==5){reasons.push("✕ Drawing includes missing or extra entities; exactly five are required.")}var pass=score>=80&&score===100&&shapes.length===5;return {pass:pass,score:score,reasons:reasons}}
function validation(){var result=gradeProject1(state.lab);lastGrading=result;state.project1={pass:result.pass,score:result.score,date:new Date().toISOString(),source:"local-draft-only"};save();var e=document.getElementById("gradingResult");if(e)e.innerHTML='<p class="notice '+(result.pass?"":"warning")+'">Geometry score: <strong>'+result.score+'/100</strong><br>'+(result.pass?"Passed local dimensional checks. Not a verified submission.":"Correct each reported issue and retry.")+'</p><ul class="hint">'+result.reasons.map(function(s){return '<li>'+escapeHtml(s)+'</li>'}).join("")+'</ul>'}
// Milestone ask, modeled on freeCodeCamp: only after real progress, never blocking.
function supportPromptHtml(){var done=completedCount();if(done<3)return "";return '<section class="panel support-prompt" data-margin-top="20"><h3>You have confirmed '+done+' lessons. Nice work.</h3><p>CAD to Career stays free because supporters cover hosting and human project review. If it has helped you, a few dollars a month keeps it free for the next learner.</p><div class="actions"><a class="btn primary" href="/support">Support free CAD education</a><a class="btn ghost" href="/support#teams">Use it with a class or team</a></div></section>'}
function careerPaths(){
 const tracks=[
  ['Mechanical drafting',[3,10,12,28,37,46,47],'shaft-fit-study','Junior mechanical drafter','Update parts and assemblies from marked-up drawings. Prepare views, dimensions and revision records for review.',
   'A section view, editable model, fit calculation and a marked-up revision.','How do you prove two parts fit across their allowed sizes?','Compare the smallest opening with the largest shaft, show both limits and name the effects the size calculation omits.'],
  ['Architectural drafting',[5,6,7,24,27,28,31],'studio-plan-elevation','Entry-level architectural drafting assistant','Convert field notes into scaled plans and elevations. Update schedules and resolve missing dimensions with the design lead.',
   'A plan, elevation and annotated PDF. At 1:50 the room outline should measure 96 × 72 mm on a correctly printed sheet.','An elevation disagrees with the plan. Where do you start?','Check units, shared references and revision labels, identify the conflicting dimension and request confirmation before changing it.'],
  ['CNC and manufacturing design',[8,25,30,39,42,48],'spacer-inspection','Manufacturing CAD technician','Create part drawings and neutral exports for shop review. Check dimensions against the brief and document inspection requirements.',
   'A STEP solid, dimensioned PDF, inspection table and a note identifying which dimensions affect fit.','What would you check after sending a solid to a supplier?','Open the exported model independently, measure the bore and length, and confirm that its units and revision match the drawing.'],
  ['3D printing and product design',[9,10,11,33,44,51],'stand-variants','Product prototyping assistant','Maintain editable design files, prepare model variants and document how prototypes compare with requirements.',
   'Two variants, a dimension table, an STL scale check and a revision note.','A prototype slot is too tight. How would you investigate?','Compare nominal and measured sizes, check scale and orientation, and isolate the change with a small fit sample.'],
  ['Industrial fabrication',[7,12,35,43,45,52],'folded-cover','Junior fabrication detailer','Maintain shop drawings, part identifiers and bills of materials. Coordinate design revisions with fabrication staff.',
   'Folded and flat views, a parts list and an annotated cover fit check.','Why can the flat length differ from the sum of outside dimensions?','Explain where bend allowance enters the calculation and which tooling and material inputs still need confirmation.'],
  ['Furniture and woodworking design',[6,21,27,38,47,52],'organizer-revision','Cabinet drafting assistant','Produce panel drawings, elevations, part lists and assembly diagrams. Check material thickness and hardware clearances.',
   'An exploded view, cut list, joint detail and before-and-after dimension table.','What happens to a shelf between two sides if each side gets 3 mm thicker?','At fixed outer width, the inside opening loses 6 mm. Show how that changes the shelf and its assembly clearances.']
 ];
 const html=tracks.map(([title,ids,slug,job,duties,deliverables,question,answer])=>{
   const next=ids.find(id=>!lessonDone(id));
   const project=practiceCatalog.find(p=>p.slug===slug);
   const links=ids.map(id=>{const l=content.lessons.find(x=>x.id===id);return '<li><a href="#/learn/'+l.slug+'">'+escapeHtml(l.title)+'</a>'+(lessonDone(id)?' ✓':'')+'</li>'}).join('');
   return `<article class="panel review-area"><h2>${title}</h2><strong>${job}</strong><p>${duties}</p><details class="ws-support"><summary>${ids.filter(lessonDone).length} of ${ids.length} lessons confirmed</summary><ol>${links}</ol></details><h3>Practice brief</h3><p>${escapeHtml(project.brief)}</p><p><strong>Prepare for your portfolio</strong> · ${deliverables}</p>
   <div class="actions">${next?'<a class="btn primary" href="#/learn/lesson-'+next+'">Continue at lesson '+next+'</a>':''}<a class="btn" href="#/projects/practice/${slug}">${practiceComplete(project)?"Self-checked":"Open assignment"} · ${escapeHtml(project.title)}</a></div>
   <h3>Interview question</h3><p>${question}</p><details class="ws-support"><summary>Compare your answer</summary><p>${answer}</p></details></article>`;
 }).join('');
 layout(`<div class="eyebrow">FREE CAREER PREPARATION</div><h1>Choose a drafting path</h1><p>These six practice paths use the existing course. Each includes an example entry-level role and a separate project brief. They are optional and do not add official credit.</p>
 <div class="actions"><a href="#/workshop/placement" class="btn">Find my starting point</a><a class="btn" href="#/portfolio">Portfolio and downloads</a></div><div class="grid two">${html}</div>
 <section class="panel review-area"><h2>Prepare your application</h2><ol>
 <li><strong>Choose a role.</strong> Highlight three tasks in the job posting. Match each one with a drawing, measurement or revision you can explain.</li>
 <li><strong>Write a project bullet.</strong> State what you made, how you checked it and what changed. For example, “Revised a FreeCAD practice plate from 96 to 120 mm wide and confirmed the four hole centers retained 12 mm edge offsets.” Only claim steps you actually completed.</li>
 <li><strong>Build a two-project portfolio.</strong> Choose complementary projects. For each include a brief, one readable drawing, one decision, measured evidence and a limitation. Remove identifying information and check permission before sharing.</li>
 <li><strong>Rehearse a two-minute walkthrough.</strong> Explain the requirement, show the model tree, then make one controlled edit and measure its effect. Use the questions above for practice before revealing the sample reasoning.</li>
 <li><strong>Check the employer view.</strong> Visit your public link while signed out. Confirm the right case studies are visible, check credential status and test your downloadable sheets.</li></ol>
 <button class="btn" id="careerSummary">Download project and résumé worksheet</button></section>`,"Career paths");
}
function careerSummary(){
 const text=["CAD to Career | Project worksheet","Practice record. Verify each statement before sharing.","","Completed practice lessons",...content.lessons.filter(x=>lessonDone(x.id)).map(x=>x.title),"","Projects"];
 for(const p of content.projects){
   const approved=verifiedStatus?.projects?.some(x=>x.project_id===p.id&&x.status==="approved");
   text.push("",p.title,approved?"Approved in the latest account status":"Approval not confirmed",p.skills.join(", "),state.drafts[p.id]||"Describe your design and attach a drawing.","Résumé prompt: Designed [part] with [tool], checked [measurement] against [constraint], and revised [feature] to achieve [verified result].");
 }
 text.push("","Review your notes for private information before sharing. Include a current verification link only for issued credentials.");
 download("cad-career-worksheet.txt",text.join("\n"),"text/plain");
}
function dashboard(){var quizzes=content.lessons.filter(function(l){return state.quizzes[l.id]&&state.quizzes[l.id].passed}).length;layout('<div class="eyebrow">YOUR LEARNING SNAPSHOT</div><h1>Progress dashboard</h1><a class="btn" href="#/careers">Career paths and résumé worksheet</a><p class="muted">' + dashboardCloudMessage() + '</p><div class="grid">'+stat(completedCount()+"/"+content.lessons.length,"Confirmed lessons")+stat(quizzes+"/"+content.lessons.length,"Practice quizzes passed")+stat(passedCount()+"/5","Projects locally checked")+stat(practiceCatalog.filter(practiceComplete).length+"/"+practiceCatalog.length,"Extra practice self-checks")+'</div>'+supportPromptHtml()+titleBlock("YOUR PROGRESS","Lesson checklist","Open any lesson to practice or confirm completion")+'<progress class="progress-track" value="'+completedCount()+'" max="'+content.lessons.length+'" aria-label="Lessons completed"></progress><div class="list">'+content.lessons.map(function(l){return '<a class="listitem" href="#/learn/'+l.slug+'"><div class="step">'+(lessonDone(l.id)?"✓":l.id)+'</div><div class="listcontent"><strong>'+escapeHtml(l.title)+'</strong><p>'+escapeHtml(l.unit)+'</p></div><span class="badge '+(lessonDone(l.id)?"done":"pending")+'">'+(lessonDone(l.id)?"Confirmed":"Incomplete")+'</span></a>'}).join("")+'</div>',"Dashboard")}
function practicePortfolioHtml(){
 var done=practiceCatalog.filter(practiceComplete),started=practiceCatalog.filter(function(p){var r=practiceRecord(p.slug);return r.notes||Array.isArray(r.checked)&&r.checked.length});
 return titleBlock("ADDITIONAL PRACTICE","Self-reviewed challenge projects",done.length+" of "+practiceCatalog.length+" complete · These do not count toward certificate eligibility")+
 '<p class="muted">Practice records show your own completed checklists, not independent portfolio approval.</p><div class="grid two">'+started.map(function(p){return practiceCard(p)}).join("")+'</div><div class="actions"><a class="btn" href="#/projects">Explore all '+practiceCatalog.length+' practice projects</a></div>';
}
function portfolioOverview(){
 const jumps=cloudUser()?'<div class="actions"><button class="btn" type="button" data-lesson-jump="portfolioEditor">Publishing and downloads</button><button class="btn" type="button" data-lesson-jump="privateReviews">My review history</button></div>':'';
 const records=verifiedStatus?.projects||[];
 const latest={};records.forEach(function(rec){if(!latest[rec.project_id])latest[rec.project_id]=rec});
 const html='<div class="eyebrow">YOUR ENGINEERING PORTFOLIO</div><h1>Saved project work</h1><p class="muted">Your original CAD files and review records are private. Reviewers assess actual evidence before a project can count toward certification.</p>'+(cloudUser()?'<div class="notice">Signed-in submissions and their review status are stored in your private Supabase account. Your draft notes and practice drawings also sync across devices.</div>':'<div class="notice warning">Sign in to submit, track and retrieve your CAD project evidence from another device. <a href="#/login"><strong>Sign in</strong></a></div>')+titleBlock("ASSESSMENT ROADMAP","Five portfolio projects","Every project must pass independent evidence checks")+'<div class="grid two">'+content.projects.map(function(p){
  const record=latest[p.id],draft=Boolean(state.drafts[p.id]);const status=record?record.status==="approved"?"Approved · "+record.score+"/100":record.status.replaceAll("_"," "):draft?"Notes drafted":"Not submitted";
  return '<div class="card"><div class="row between"><span class="badge">Project 0'+p.id+'</span><span class="badge '+(record?.status==="approved"?"done":"pending")+'">'+escapeHtml(status)+'</span></div><h3>'+escapeHtml(p.title)+'</h3><p>'+escapeHtml(p.evidence)+'</p>'+(record?'<p class="smalltext muted">Last submitted: '+escapeHtml(new Date(record.submitted_at).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric",timeZone:"UTC"}))+'</p>':'')+'<a href="#/projects/'+p.id+'" class="btn small">View project & evidence</a></div>'
 }).join("")+'</div>'+practicePortfolioHtml()+(cloudUser()?'<div class="actions"><button class="btn" type="button" id="refreshVerified">Refresh review status</button></div>':'');
 return html.replace('</h1>','</h1>'+jumps);
}
function portfolio(){
 layout('<section id="portfolioOverview">'+portfolioOverview()+'</section><section id="privateReviews" tabindex="-1"></section><section id="portfolioEditor" tabindex="-1"></section>',"Portfolio");
 if(window.CAD_REVIEWS&&cloudUser())window.CAD_REVIEWS.student(document.getElementById("privateReviews"));
 if(window.CAD_PORTFOLIO)CAD_PORTFOLIO.renderEditor(document.getElementById("portfolioEditor"));
}
function certificate(){
 const data=verifiedStatus||{quizzes:[],lessons:[],projects:[],certificates:[]};
 const existing=(data.certificates||[]).find(function(c){return c.program_code==="cad-foundations"});
 const passedQuizzes=new Set((data.quizzes||[]).filter(x=>x.passed&&x.score>=80).map(x=>x.lesson_id)).size;
 const confirmed=new Set((data.lessons||[]).map(x=>x.lesson_id)).size;
 const approved=new Map();(data.projects||[]).filter(x=>x.status==="approved").forEach(x=>{if(!approved.has(x.project_id)||approved.get(x.project_id).score<x.score)approved.set(x.project_id,x)});
 const capstone=Boolean(approved.get(5)&&approved.get(5).score>=85);
 const requirements=[
  ["20 server-graded quizzes passed",passedQuizzes===20,passedQuizzes+"/20"],
  ["20 practical lessons confirmed",confirmed===20,confirmed+"/20"],
  ["Precision mounting plate verified",approved.has(1),approved.has(1)?"Approved":"Pending"],
  ["Projects 2–4 human-reviewed",approved.has(2)&&approved.has(3)&&approved.has(4),[2,3,4].filter(id=>approved.has(id)).length+"/3"],
  ["Independent capstone ≥85/100",capstone,capstone?"Approved":"Pending"],
  ["Confirmed email address",Boolean(cloudUser()?.email_confirmed_at),cloudUser()?.email_confirmed_at?"Verified":"Pending"]
 ];
 let html='<div class="eyebrow">PROVE YOUR SKILLS</div><h1>CAD Foundations certificate</h1><p class="muted">This free platform-issued credential requires real assessed work. It is not a college degree, professional license or accredited qualification.</p>';
 if(existing?.revoked_at)html+='<p class="notice warning">Credential revoked. This record is no longer valid. Contact the operator for review.</p>';
 if(existing&&!existing.revoked_at){
   html+='<div class="certificate" id="printableCertificate"><div class="eyebrow">CAD TO CAREER · VERIFIED RECORD</div><h2>CAD Foundations Certificate of Completion</h2><p>This confirms that</p><h1>'+escapeHtml(existing.public_name)+'</h1><p>completed assessed learning and independent design projects under the CAD Foundations program.</p><p><strong>Issued:</strong> '+escapeHtml(new Date(existing.issued_at).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric",timeZone:"UTC"}))+'</p><p><strong>Credential ID:</strong> '+escapeHtml(existing.id)+'</p><p><strong>Verification:</strong> cad-to-career.vercel.app/verify?id='+escapeHtml(existing.id)+'</p></div><div class="actions"><button type="button" class="btn primary" id="printCertificate">Print / Save as PDF</button><a class="btn" href="#/verify/'+encodeURIComponent(existing.id)+'">Verify this credential</a></div>';
 }else if(!existing){
   html+='<div class="certificate locked"><div class="eyebrow">CERTIFICATE NOT YET ISSUED</div><h2>Earn it through verified design work.</h2><p class="muted">Quizzes must be graded on the server, and advanced projects need an authorized human reviewer.</p><span class="badge pending">Requirements pending</span></div>';
   html+=titleBlock("EVIDENCE CHECKS","Credential eligibility","Only server-confirmed records count toward the certificate");
   html+='<div class="list">'+requirements.map(function(a,i){return '<div class="listitem"><div class="step">'+(a[1]?"✓":i+1)+'</div><div class="listcontent"><strong>'+escapeHtml(a[0])+'</strong><p>'+escapeHtml(a[2])+'</p></div><span class="badge '+(a[1]?"done":"pending")+'">'+(a[1]?"Verified":"Incomplete")+'</span></div>'}).join("")+'</div>';
   if(cloudUser()&&!existing){
    html+='<section class="panel" data-margin-top="20"><h3>Issue your free credential</h3><p>The server will independently check every requirement before issuing a certificate.</p><form id="certificateRequestForm" class="stack"><label class="field">Name to display on credential<input required name="publicName" minlength="2" maxlength="80" value="'+escapeHtml(state.displayName||"")+'" placeholder="First and last name"/></label><button class="btn primary" type="submit">Check eligibility & issue certificate</button><div id="certificateRequestResult" role="status"></div></form></section>';
   }else html+='<div class="notice warning">Sign in first to see official assessment records and request a credential.</div>';
 }
 html+='<div class="actions"><button type="button" class="btn" id="refreshVerified">Refresh verified results</button></div>';
 html+='<p class="notice">For a correction, appeal or suspected misuse, email the operator listed on the <a href="/privacy">privacy page</a> with your credential ID. The operator checks the original decision and records a confirmed revocation. Recheck the live link before relying on a printed copy.</p>';
 layout(html,"Certificate");
 const paper=document.getElementById("printableCertificate");
 if(paper&&existing&&window.qrcode){
   const qr=window.qrcode(0,"M");
   qr.addData("https://cad-to-career.vercel.app/verify?id="+encodeURIComponent(existing.id));qr.make();
   const img=document.createElement("img");img.alt="Scan to check current credential status";img.src=qr.createDataURL(4,16);paper.appendChild(img);
 }
}
function publicVerification(id){
 if(!/^[0-9a-f-]{36}$/i.test(id)){notfound();return}
 layout('<div class="eyebrow">CREDENTIAL VERIFICATION</div><h1>Verify a CAD Foundations credential</h1><div class="panel" id="verifyOutcome">Checking public credential registry…</div><p class="smalltext muted">Public verification reveals only the credential name, issue date and validity. Email addresses and student project files remain private.</p>',"Verify");
 if(!window.CAD_CLOUD)return;
 CAD_CLOUD.verifyCertificate(id).then(function(result){
  const box=document.getElementById("verifyOutcome");if(!box)return;
  box.innerHTML=result.valid?'<h3>Valid platform-issued credential</h3><p><strong>Recipient:</strong> '+escapeHtml(result.name)+'</p><p><strong>Program:</strong> '+escapeHtml(result.program)+'</p><p><strong>Issued:</strong> '+escapeHtml(new Date(result.issuedAt).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric",timeZone:"UTC"}))+'</p><p><strong>Credential ID:</strong> '+escapeHtml(result.id)+'</p>':result.revoked?'<div class="notice warning">This credential was revoked and is no longer valid.</div>':'<div class="notice warning">No valid credential found for this ID.</div>';
 }).catch(function(){const box=document.getElementById("verifyOutcome");if(box)box.textContent="The verification service is unavailable. Try again later."});
}
function settings(){layout('<div class="eyebrow">YOUR WORKSPACE</div><h1>Settings & data</h1>' + accountPanelHtml() + (cloudUser()?'<button type="button" class="btn" id="recoverEdits">Download latest conflict backup</button>':'') + '<div class="notice warning">' + cloudNoticeText() + '</div><div class="grid two" data-margin-top="20"><div class="panel"><h3>Learning profile</h3><label class="field">Display name (practice profile)<input id="displayName" maxlength="80" value="'+escapeHtml(state.displayName||"")+'" placeholder="Your display name"/></label><div class="actions"><button class="btn primary" id="saveName">Save profile</button></div></div><div class="panel"><h3>Back up your progress</h3><p>Export lessons, quiz results, project notes and CAD geometry to a JSON backup.</p><div class="actions"><button class="btn" id="backup">Download backup</button><label class="btn">Restore backup <input id="restore" type="file" accept=".json,application/json" data-hidden/></label></div></div><div class="panel"><h3>Privacy by default</h3><p>When signed in, lesson progress and CAD drawings synchronize to your private Supabase workspace. Project evidence is uploaded only when you submit it; no portfolio is published automatically. A public credential verifier may show limited certificate details after an eligible credential is issued. You remain responsible for files you export or choose to share.</p></div><div class="panel"><h3>Clear guest data</h3><p>Remove this browser’s guest-only progress. It will not delete a signed-in account or its cloud records. Export a backup first.</p><button class="btn warning" id="clearProgress">Clear guest-only records</button></div></div>'+titleBlock("LEARNING TOOLS","Choose the right CAD software","All core course projects have a free software path")+'<div class="tablewrap"><table><thead><tr><th>Tool</th><th>Best use</th><th>Cost</th><th>Device</th></tr></thead><tbody>'+content.software.map(function(s){return '<tr><td><a href="'+s.url+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(s.name)+'</a></td><td>'+escapeHtml(s.role)+'</td><td>'+escapeHtml(s.cost)+'</td><td>'+escapeHtml(s.platform)+'</td></tr>'}).join("")+'</tbody></table></div>',"Settings")}
function notfound(){layout('<h1>Page not found</h1><p class="muted">That learning page does not exist.</p><a href="#/" class="btn primary">Return home</a>',"Not found")}

function cloudUser(){return window.CAD_CLOUD&&CAD_CLOUD.currentUser?CAD_CLOUD.currentUser():null}
function sidebarCloudHtml(){return cloudUser()?'<span class="badge done">Cloud account</span><p>Learning progress and drawings can follow you between devices. Practice scores are not official certifications.</p>':'<span class="badge pending">Guest practice</span><p>This device saves your work locally. Create a free account for private online backup and cross-device progress.</p>'}
function topCloudHtml(){return '<span class="pill" id="cloudBadge">'+escapeHtml(cloudStatus)+'</span><a class="btn small ghost" href="'+(cloudUser()?"#/settings":"#/login")+'">'+(cloudUser()?"Account":"Sign in")+'</a>'}
function cloudNoticeText(){return cloudUser()?"Signed in as "+escapeHtml(cloudUser().email||"student")+". Your practice workspace can sync to Supabase when online. Official certification still requires verified reviewer assessment.":"Guest mode saves progress on this device only. Sign in or create a free account to carry your progress between your phone and computer."}
function dashboardCloudMessage(){return cloudUser()?"Your practice progress and CAD geometry are stored privately in the cloud after synchronization. Locally recorded quiz results are not verified credential credit.":"This is browser-only practice progress. Create a free account to sync it online. This is not verified credential credit."}
function accountPanelHtml(){return '<section class="panel" data-margin-top="20"><h3>Cloud account & sync</h3>'+(cloudUser()?'<p>Signed in as <strong>'+escapeHtml(cloudUser().email||"Student")+'</strong>. <span id="accountCloudStatus">'+escapeHtml(cloudStatus)+'</span>.</p><div class="actions"><button class="btn primary" type="button" id="syncNow">Save online now</button><button class="btn" type="button" id="importGuest">Import guest practice</button><button class="btn warning" type="button" id="signOut">Sign out</button></div><p class="smalltext muted">You can log out and sign in again on another device to retrieve saved work. Keep a backup if you intend to work offline for a long period.</p>':'<p>Your current learning progress has no online backup.</p><div class="actions"><a class="btn primary" href="#/register">Create free account</a><a class="btn" href="#/login">Sign in</a></div>')+'</section>' + (reviewerRole?'<div class="actions"><a href="#/reviewer" class="btn">Open authorized reviewer desk</a></div>':'')}
function showSocialSignIn(){
 var container=document.getElementById("social-signin");
 if(!container||!window.CAD_SOCIAL)return;
 CAD_SOCIAL.enabledProviders().then(function(providers){
   if(!container.isConnected||!providers.length)return;
   container.hidden=false;
   var label=document.createElement("p");label.className="smalltext muted";label.textContent="Or continue with";container.appendChild(label);
   providers.forEach(function(provider){
     var button=document.createElement("button");button.className="btn";button.type="button";button.textContent="Continue with "+provider.label;
     button.addEventListener("click",async function(){
       var buttons=container.querySelectorAll("button");buttons.forEach(function(item){item.disabled=true});
       try{await CAD_SOCIAL.begin(provider.id)}
       catch(error){var out=document.getElementById("authResult");if(out)out.textContent=error.message||"Could not start sign-in.";buttons.forEach(function(item){item.disabled=false})}
     });
     container.appendChild(button);
   });
 }).catch(function(){/* Email sign-in remains available when provider settings cannot be reached. */});
}
function accountPage(mode){
 var user=cloudUser(),register=mode==="/register",forgot=mode==="/forgot-password",reset=mode==="/reset-password";
 var heading=register?"Create your free account":forgot?"Reset your password":reset?"Choose a new password":"Welcome back";
 var intro=register?"Create one private account to keep lessons, quizzes, drawings, notes and project history available on your Android phone and computer. Public verification emails are still in pilot setup until the custom SMTP sender is connected.":forgot?"Enter your email address and we will send a password reset link.":reset?"Set a new password to secure your account.":"Sign in to restore your saved CAD practice and learning progress from the cloud.";
 var id=register?"registerForm":forgot?"forgotForm":reset?"passwordForm":"loginForm";
 var html='<div class="eyebrow">YOUR CAD TO CAREER ACCOUNT</div><h1>'+heading+'</h1><p class="muted">'+intro+'</p><div class="grid two"><section class="panel"><form id="'+id+'"><div class="stack">'+(!reset?'<label class="field">Email address<input name="email" type="email" autocomplete="email" required placeholder="you@example.com" maxlength="200"/></label>':'')+(!forgot?'<label class="field">'+(reset?"New password":"Password")+'<input name="password" type="password" autocomplete="'+(register?"new-password":reset?"new-password":"current-password")+'" required minlength="'+(register||reset?"10":"1")+'" maxlength="200" placeholder="'+(register||reset?"At least 10 characters":"Your password")+'"/></label>':'')+(register?'<label class="field">Confirm password<input type="password" name="confirm" autocomplete="new-password" required minlength="10"/></label>':'')+'<button class="btn primary" type="submit">'+(register?"Create account":forgot?"Send reset link":reset?"Update password":"Sign in")+'</button></div></form><div id="social-signin" class="stack" hidden></div><div id="authResult" role="status" data-margin-top="15"></div><div class="actions">'+(register?'<a href="#/login" class="btn small">Already registered? Sign in</a>':forgot?'<a href="#/login" class="btn small">Return to sign in</a>':reset?'<a href="#/settings" class="btn small">Account settings</a>':'<a href="#/register" class="btn small">New? Create an account</a><a href="#/forgot-password" class="btn small">Forgot password?</a>')+'</div></section><div class="panel"><h3>Private progress across devices</h3><p>Use the same email and password on a phone, laptop or desktop to load your own cloud workspace.</p><div class="notice">Email confirmation may be required before your first sign-in. Existing guest data is not automatically added to somebody else’s account; you can import it from Settings after signing in.</div><p class="smalltext muted">Private workspace access is restricted by database row-level security. Browser-stored practice scores do not grant official certificates.</p>'+(user?'<a href="#/dashboard" class="btn small">Continue as '+escapeHtml(user.email||"student")+'</a>':'')+'</div></div>';
 layout(html,"Account");if(!forgot&&!reset&&!user)showSocialSignIn();
}
function cleanWorkspace(raw){
 var v={completed:[],quizzes:{},project1:null,drafts:{},notes:{},portfolio:[],displayName:"",lab:[],practiceProjects:{}};
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return v;
 if(Array.isArray(raw.completed))v.completed=Array.from(new Set(raw.completed.filter(validLessonId))).slice(0,content.lessons.length);
 if(raw.quizzes&&typeof raw.quizzes==="object")Object.keys(raw.quizzes).forEach(function(k){var q=raw.quizzes[k];if(/^[1-9][0-9]*$/.test(k)&&validLessonId(Number(k))&&q&&Number.isInteger(q.score)&&q.score>=0&&q.score<=100)v.quizzes[k]={score:q.score,passed:Boolean(q.passed&&q.score>=80),date:String(q.date||"").slice(0,60)}});
 if(raw.drafts&&typeof raw.drafts==="object")Object.keys(raw.drafts).forEach(function(k){if(/^[1-5]$/.test(k)&&typeof raw.drafts[k]==="string")v.drafts[k]=raw.drafts[k].slice(0,12000)});
 if(Array.isArray(raw.lab))v.lab=raw.lab.slice(0,500).flatMap(function(o,i){if(!o||!["rect","circle"].includes(o.type))return [];var keys=o.type==="rect"?["x","y","w","h"]:["x","y","d"];if(!keys.every(function(k){return typeof o[k]==="number"&&Number.isFinite(o[k])&&Math.abs(o[k])<=10000}))return [];if((o.w!==undefined&&o.w<=0)||(o.h!==undefined&&o.h<=0)||(o.d!==undefined&&o.d<=0))return [];var shape={id:String(o.id||"shape-"+i).replace(/[^a-z0-9_-]/gi,"").slice(0,80)||"shape-"+i,type:o.type};keys.forEach(function(k){shape[k]=o[k]});return [shape]});
 if(raw.project1&&Number.isInteger(raw.project1.score))v.project1={pass:Boolean(raw.project1.pass),score:Math.max(0,Math.min(100,raw.project1.score)),source:"local-draft-only"};
 if(raw.practiceProjects&&typeof raw.practiceProjects==="object"&&!Array.isArray(raw.practiceProjects))practiceCatalog.forEach(function(p){
  var entry=raw.practiceProjects[p.slug];if(!entry||typeof entry!=="object"||Array.isArray(entry))return;
  var selected=Array.isArray(entry.checked)?entry.checked.filter(function(i){return Number.isInteger(i)&&i>=0&&i<p.checks.length}):[];
  v.practiceProjects[p.slug]={notes:typeof entry.notes==="string"?entry.notes.slice(0,5000):"",checked:Array.from(new Set(selected))};
 });
 v.displayName=typeof raw.displayName==="string"?raw.displayName.slice(0,80):"";
 if(typeof raw._updatedAt==="string"&&Number.isFinite(Date.parse(raw._updatedAt)))v._updatedAt=raw._updatedAt;
 return v;
}
function meaningfulWorkspace(value){return Boolean(value.completed.length||Object.keys(value.quizzes).length||Object.keys(value.drafts).length||value.lab.length||value.displayName||Object.values(value.practiceProjects||{}).some(function(p){return p.notes||(p.checked&&p.checked.length)}))}
function setCloudStatus(value){cloudStatus=value;var badge=document.getElementById("cloudBadge"),el=document.getElementById("accountCloudStatus");if(badge)badge.textContent=value;if(el)el.textContent=value}
function refreshOfficialStatus(){
 if(!cloudUser()){verifiedStatus=null;reviewerRole=null;return Promise.resolve(null)}
 const owner=cloudUser().id,seq=cloudLoadSequence;
 return CAD_CLOUD.officialStatus().then(function(result){
   if(seq!==cloudLoadSequence||owner!==cloudUser()?.id)return null;
   verifiedStatus=result.status||null;reviewerRole=result.reviewer||null;
   if(page()==="/portfolio"){
     const overview=document.getElementById("portfolioOverview");
     if(overview)overview.innerHTML=portfolioOverview();
   }else if(["/dashboard","/certificate","/reviewer","/settings"].includes(page()))render();
   return result;
 }).catch(function(e){console.warn("Verified status unavailable:",e.message);return null});
}
function queueCloudSync(){
 if(!cloudUser()||!cloudReady)return;
 cloudDirty=true;try{localStorage.setItem(activeStorageKey+"-pending","1")}catch(_){}setCloudStatus("Changes pending");
 clearTimeout(cloudSaveTimer);
 cloudSaveTimer=setTimeout(function(){flushCloudSync().catch(function(e){console.warn("Cloud sync pending:",e.message)})},900);
}
var syncBase=null, syncRevision=null;
function rememberBase(row){
 syncBase=cleanWorkspace(row?.payload);
 syncRevision=row?.updated_at||null;
 try{localStorage.setItem(activeStorageKey+"-base",JSON.stringify({payload:syncBase,updated_at:syncRevision}))}catch(_){}
}
function mergeWorkspace(base,local,remote){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const merged=cleanWorkspace(local);
 function pick(key,old,mine,theirs){
   if(same(mine,old))return theirs;
   if(same(theirs,old)||same(mine,theirs))return mine;
   try{localStorage.setItem(activeStorageKey+"-recovery",JSON.stringify({local,remote}))}
   catch(_){throw Error("Export your changes and free device storage before resolving the conflict.")}
   return confirm("Two devices changed "+key+". OK keeps this device’s edit. Cancel keeps the online edit. A recovery copy is stored on this device.")?mine:theirs;
 }
 merged.completed=Array.from(new Set([...remote.completed,...local.completed]));
 for(const field of ["drafts","practiceProjects","quizzes"]){
   for(const key of new Set([...Object.keys(local[field]),...Object.keys(remote[field])])){
     const mine=local[field][key],theirs=remote[field][key];
     merged[field][key]=field==="quizzes"?(mine&&(!theirs||mine.score>=theirs.score)?mine:theirs):
       pick(field+" "+key,base[field][key],mine,theirs);
   }
 }
 merged.lab=pick("your drawing",base.lab,local.lab,remote.lab);
 merged.project1=same(merged.lab,local.lab)?local.project1:remote.project1;
 merged.displayName=pick("your display name",base.displayName,local.displayName,remote.displayName);
 return cleanWorkspace(merged);
}
async function flushCloudSync(){
 clearTimeout(cloudSaveTimer);
 if(!cloudUser()||!cloudReady)throw Error("Wait for the account to load.");
 if(cloudSaveInFlight){await cloudSaveInFlight;if(cloudDirty)return flushCloudSync();return}
 if(!cloudDirty)return;
 const seq=cloudLoadSequence;
 cloudSaveInFlight=(async()=>{
   for(let attempt=0;attempt<4;attempt++){
     if(seq!==cloudLoadSequence)return;
     cloudDirty=false;setCloudStatus("Saving to cloud…");
     const snapshot=cleanWorkspace(state);
     try{
       const row=await CAD_CLOUD.saveWorkspace(snapshot,syncRevision);
       if(seq!==cloudLoadSequence)return;
       rememberBase(row);
       if(!cloudDirty){try{localStorage.removeItem(activeStorageKey+"-pending")}catch(_){}setCloudStatus("Cloud saved")}
       return;
     }catch(err){
       if(err.status!==409)throw err;
       const current=await CAD_CLOUD.loadWorkspace();
       if(seq!==cloudLoadSequence)return;
       if(!current)throw Error("Cloud workspace unavailable. Try again.");
       state=mergeWorkspace(syncBase||cleanWorkspace({}),cleanWorkspace(state),cleanWorkspace(current.payload));
       rememberBase(current);saveLocalOnly();cloudDirty=true;render();
     }
   }
   throw Error("Multiple devices are still editing. Retry sync.");
 })();
 try{await cloudSaveInFlight}
 catch(e){if(seq===cloudLoadSequence){cloudDirty=true;setCloudStatus("Changes pending · retry sync")}throw e}
 finally{cloudSaveInFlight=null}
 if(cloudDirty)return flushCloudSync();
}
async function enterCloudAccount(user){
 var sequence=++cloudLoadSequence;labCamera={};history=[];future=[];verifiedStatus=null;reviewerRole=null;
 clearTimeout(cloudSaveTimer);cloudReady=false;cloudDirty=false;
 if(!user){verifiedStatus=null;reviewerRole=null;activeStorageKey=KEY;try{state=cleanWorkspace(JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(_){state=cleanWorkspace({})}setCloudStatus("Guest • device only");selected=null;render();return}
 activeStorageKey="cad-to-career-account-"+user.id;
 var cached;
 try{cached=cleanWorkspace(JSON.parse(localStorage.getItem(activeStorageKey)||"{}"))}catch(_){cached=cleanWorkspace({})}
 let pending=false,prior=null;
 try{pending=!!localStorage.getItem(activeStorageKey+"-pending");prior=JSON.parse(localStorage.getItem(activeStorageKey+"-base")||"null")}catch(_){}
 syncBase=cleanWorkspace(prior?.payload);syncRevision=prior?.updated_at||null;
 state=cached;selected=null;setCloudStatus("Loading cloud…");render();
 try{
   const cloud=await CAD_CLOUD.loadWorkspace();
   if(sequence!==cloudLoadSequence||cloudUser()?.id!==user.id)return;
   const changed=cloudDirty||pending||state!==cached||JSON.stringify(cleanWorkspace(state))!==JSON.stringify(syncBase)&&!prior&&meaningfulWorkspace(state);
   if(cloud){
     const remote=cleanWorkspace(cloud.payload);
     state=changed?mergeWorkspace(syncBase,cleanWorkspace(state),remote):remote;
     cloudDirty=!!changed;
   }else cloudDirty=true;
   rememberBase(cloud);
   cloudReady=true;saveLocalOnly();setCloudStatus(cloudDirty?"Changes pending":"Cloud saved");render();
   if(cloudDirty)queueCloudSync();
   refreshOfficialStatus();
 }catch(e){
   if(sequence!==cloudLoadSequence)return;
   cloudReady=true;cloudDirty=pending||meaningfulWorkspace(state);setCloudStatus("Offline • changes pending");render();
   notify("Cloud unavailable. Changes are saved on this device; sign in while online to sync.");
 }
}
function mergeGuestPractice(){
 var guest;try{guest=cleanWorkspace(JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(_){guest=cleanWorkspace({})}
 if(!meaningfulWorkspace(guest)){notify("There is no guest practice to import.");return}
 if(!confirm("Merge guest lessons, quizzes and project notes with this account? If cloud drawing is blank, guest shapes will be included."))return;
 state.completed=Array.from(new Set(state.completed.concat(guest.completed))).sort(function(a,b){return a-b});
 Object.keys(guest.quizzes).forEach(function(id){if(!state.quizzes[id]||state.quizzes[id].score<guest.quizzes[id].score)state.quizzes[id]=guest.quizzes[id]});
 Object.keys(guest.drafts).forEach(function(id){if(!state.drafts[id])state.drafts[id]=guest.drafts[id]});
 if(!state.lab.length&&guest.lab.length)state.lab=guest.lab;
 if(!state.displayName&&guest.displayName)state.displayName=guest.displayName;
 save();render();notify("Guest practice added. Cloud save scheduled.");
}

function reviewerDesk(){
 if(!cloudUser()||!reviewerRole){layout('<div class="eyebrow">AUTHORIZED REVIEWERS ONLY</div><h1>Reviewer desk</h1><div class="notice warning">An administrator must grant reviewer membership. Student accounts cannot approve their own work.</div>',"Reviewer desk");return}
 layout('<div class="eyebrow">ASSESSMENT OPERATIONS</div><h1>Project review queue</h1><p class="muted">Inspect native CAD files, exported geometry and dimensional evidence before issuing a score. Reviews are restricted to server-authorized reviewer identities.</p><div class="actions"><button class="btn" id="refreshReviews">Refresh queue</button></div><div id="reviewQueue" class="list"><div class="notice">Loading private submissions…</div></div>',"Reviewer desk");
 loadReviewerQueue();
}
let reviewSequence=0;
async function loadReviewerQueue(offset=0,historyOffset=0){
 const target=document.getElementById("reviewQueue");if(!target)return;
 const owner=cloudUser()?.id,seq=++reviewSequence;
 try{
  const data=await CAD_CLOUD.loadReviewQueue(offset,historyOffset);
  if(!target.isConnected||owner!==cloudUser()?.id||seq!==reviewSequence)return;
  window.CAD_REVIEWS.dashboard(target,data,offset,historyOffset,loadReviewerQueue);
 }catch(error){if(target.isConnected)target.textContent=error.message||"Could not load review queue"}
}

function render(){var p=page();if(p!=="/lab/2d")labCamera={};if(p==="/login"||p==="/register"||p==="/forgot-password"||p==="/reset-password")accountPage(p);else if(p==="/")overview();else if(p==="/courses")courses();else if(p.indexOf("/learn/")===0)lesson(p.split("/")[2]);else if(p.startsWith("/workshop/")&&window.CAD_WORKSHOP)window.CAD_WORKSHOP.open(p.split("/")[2],layout,download,exportDxf);else if(p==="/lab/2d")lab();else if(p==="/projects")projects();else if(/^\/projects\/[1-5]$/.test(p))project(Number(p.split("/")[2]));else if(/^\/projects\/practice\/[a-z0-9-]+$/.test(p))practiceProject(p.split("/")[3]);else if(p==="/careers")careerPaths();else if(p==="/dashboard")dashboard();else if(p==="/portfolio")portfolio();else if(/^\/portfolio\/[0-9a-f-]{36}$/i.test(p)&&window.CAD_PORTFOLIO){layout('<section id="publicPortfolio"></section>',"Shared portfolio");CAD_PORTFOLIO.renderPublic(document.getElementById("publicPortfolio"),p.split("/")[2])}else if(p==="/reviewer")reviewerDesk();else if(p==="/certificate")certificate();else if(/^\/verify\/[0-9a-f-]{36}$/i.test(p))publicVerification(p.split("/")[2]);else if(p==="/settings")settings();else notfound()}
function notify(msg){var n=document.getElementById("flash");if(!n){n=document.createElement("div");n.id="flash";n.setAttribute("role","status");document.body.appendChild(n)}n.textContent=msg;setTimeout(function(){if(n.parentNode)n.remove()},3900)}
document.addEventListener("submit",function(e){
 if(e.target.id!=="quizForm")return;
 e.preventDefault();
 const id=Number(e.target.getAttribute("data-id"));
 const lesson=content.lessons.find(x=>x.id===id);
 if(!lesson)return;
 const answers=new FormData(e.target);
 const results=lesson.quiz.map((q,i)=>{
   const choice=answers.get("q"+i);
   const right=choice===q.answer;
   const explanation=window.CAD_PRACTICE_WHY?.[q.question]||lesson.guide?.answer||"";
   return {right,html:'<li class="'+(right?"answer-good":"answer-review")+'"><strong>'+ (right?'Correct':'Review question '+(i+1))+'</strong> · '+escapeHtml(q.question)+
    (right?'':'<p>You chose “'+escapeHtml(q.options["ABC".indexOf(choice)]||"No answer")+'”.</p>')+
    '<p><b>'+escapeHtml(q.options["ABC".indexOf(q.answer)])+'</b> — '+escapeHtml(explanation)+'</p></li>'};
 });
 const correct=results.filter(r=>r.right).length,score=Math.round(correct/results.length*100);
 const pass=score>=80;
 const prior=state.quizzes[id];
 if(!prior||prior.score<=score){state.quizzes[id]={score,passed:pass,date:new Date().toISOString()};save()}
 const out=document.getElementById("quizResult"),button=document.getElementById("completeLesson");
 if(button)button.disabled=!state.quizzes[id].passed;
 if(!out)return;
 out.innerHTML='<div class="answer-sheet"><h3>'+correct+' of '+results.length+' correct · '+score+'%</h3><p>'+
  (pass?'Passed. Try applying this to the practical task.':prior?.passed?'Your previous pass is saved. Review the missed ideas and try again.':'Read the feedback and try the missed questions again.')+
  '</p><ol>'+results.map(r=>r.html).join("")+'</ol>'+
  (pass?'':'<div class="actions"><button class="btn primary" type="button" id="retryMissed">Retry missed questions</button><button class="btn" type="button" data-lesson-jump="lesson-example">Revisit example</button></div>')+'</div>';
 if(cloudUser()&&!lesson.practiceOnly)out.insertAdjacentHTML("beforeend",'<p class="smalltext muted">Practice feedback only. Complete the separate official assessment for server-verified credit.</p>');
 const retry=document.getElementById("retryMissed");
 if(retry)retry.onclick=()=>{
   const missed=results.findIndex(r=>!r.right);
   results.forEach((r,i)=>{if(!r.right)e.target.querySelectorAll('input[name=q'+i+']').forEach(input=>{input.checked=false})});
   out.replaceChildren();
   const first=e.target.querySelector('input[name=q'+missed+']');
   first.closest('fieldset').scrollIntoView({block:'center'});first.focus({preventScroll:true});
 };
 out.tabIndex=-1;out.focus?.({preventScroll:true});out.scrollIntoView?.({block:'nearest'});
});

var officialQuestionsByLesson={};
async function loadOfficialQuestions(lessonId){
 const container=document.getElementById("officialExamContainer");
 if(!container||!cloudUser())return;
 container.innerHTML='<p class="muted">Retrieving official questions securely…</p>';
 try{
  const result=await CAD_CLOUD.getOfficialQuestions(lessonId);
  if(page()!="/learn/lesson-"+lessonId)return;
  if(!Array.isArray(result?.questions)||result.questions.length!==3||
     result.questions.some(q=>!q.key||!q.question||!Array.isArray(q.options)||q.options.length!==3||
        Object.prototype.hasOwnProperty.call(q,"answer")||Object.prototype.hasOwnProperty.call(q,"correct_index")))
    throw Error("Official questions unavailable. Try again later.");
  officialQuestionsByLesson[lessonId]=result.questions.map(q=>({key:q.key,question:q.question,options:q.options}));
  const form='<form id="officialExamForm" data-lesson-id="'+lessonId+'" class="stack">'+result.questions.map((q,i)=>
    '<fieldset class="quizq"><legend><span class="question-number">0'+(i+1)+'</span>'+escapeHtml(q.question)+'</legend><div class="options">'+q.options.map((option,j)=>
      '<label class="option"><input type="radio" required name="official-'+i+'" value="'+j+'"><span>'+escapeHtml(option)+'</span></label>'
    ).join("")+'</div></fieldset>'
  ).join("")+'<button class="btn primary" type="submit">Submit for server grading</button><div id="officialExamResult" role="status" aria-live="polite"></div></form>';
  const active=document.getElementById("officialExamContainer");if(active)active.innerHTML=form;
 }catch(error){
  const active=document.getElementById("officialExamContainer");
  if(active)active.innerHTML='<div class="notice warning">'+escapeHtml(error.message||"Could not load official assessment")+'</div><button type="button" class="btn small" id="retryOfficialExam" data-lesson-id="'+lessonId+'">Retry</button>';
 }
}
document.addEventListener("submit",async function(e){
 if(e.target?.id!=="officialExamForm")return;
 e.preventDefault();
 const form=e.target,lessonId=Number(form.getAttribute("data-lesson-id"));
 const questions=officialQuestionsByLesson[lessonId]||[],data=new FormData(form);
 const button=form.querySelector('button[type="submit"]'),out=document.getElementById("officialExamResult");
 if(questions.length!==3||!cloudUser()){if(out)out.textContent="Sign in and reload the official assessment.";return}
 const responses=questions.map((q,i)=>({key:q.key,choice:Number(data.get("official-"+i))}));
 if(responses.some(r=>!Number.isInteger(r.choice)||r.choice<0||r.choice>2)){if(out)out.textContent="Answer all three questions.";return}
 button.disabled=true;
 if(out)out.textContent="Sending assessment to the server…";
 try{
  const result=await CAD_CLOUD.gradeOfficialQuiz(lessonId,responses);
  if(out)out.innerHTML='<div class="notice '+(result.passed?"":"warning")+'"><strong>Official assessment: '+Number(result.score)+'%</strong>. '+(result.passed?"Requirement passed and recorded.":"Requirement not met. Review and retry.")+' Remaining attempts in the next 24 hours: '+Number(result.remainingToday)+'.</div>';
  await refreshOfficialStatus();
 }catch(error){
  if(out)out.innerHTML='<div class="notice warning">'+escapeHtml(error.message||"Official assessment unavailable")+'</div>';
 }finally{button.disabled=false}
});
document.addEventListener("click",function(e){
 const b=e.target.closest("button");
 if(b?.id==="retryOfficialExam")loadOfficialQuestions(Number(b.getAttribute("data-lesson-id")));
});

document.addEventListener("click",function(e){var el=e.target.closest("button");if(!el)return;var jump=el.getAttribute("data-lesson-jump");if(jump){var section=document.getElementById(jump);if(section){section.scrollIntoView();section.focus({preventScroll:true})}return}var id=el.id;if(el.hasAttribute("data-select-shape")){selected=el.getAttribute("data-select-shape");drawCanvas();editShape();return}if(id==="completeLesson"){var n=Number(el.getAttribute("data-lesson"));if(!state.quizzes[n]||!state.quizzes[n].passed){notify("Pass the quiz first.");return}if(!document.getElementById("exerciseConfirm").checked){notify("Complete and confirm the practical exercise first.");return}if(!lessonDone(n))state.completed.push(n);save();notify("Practice exercise confirmed.");render();if(cloudUser()&&isCoreLesson(n))CAD_CLOUD.confirmOfficialExercise(n).then(function(){refreshOfficialStatus();notify("Exercise confirmation stored in your account.")}).catch(function(error){notify("Online confirmation pending: "+error.message)})}else if(id==="addRect")addShape("rect");else if(id==="addCircle")addShape("circle");else if(id==="applyShape")applyShape();else if(id==="removeShape"){if(!selected)return;record();state.lab=state.lab.filter(function(o){return o.id!==selected});selected=null;state.project1=null;save();lab()}else if(id==="resetLab"){if(confirm("Clear all drawing geometry?")){record();labCamera={};state.lab=[];selected=null;state.project1=null;save();lab()}}else if(id==="undo"){if(history.length){future.push(JSON.stringify(state.lab));state.lab=JSON.parse(history.pop());selected=null;state.project1=null;save();lab()}}else if(id==="redo"){if(future.length){history.push(JSON.stringify(state.lab));state.lab=JSON.parse(future.pop());selected=null;state.project1=null;save();lab()}}else if(id==="validateLab")validation();else if(id==="exportLab")download("cad-to-career-drawing.json",JSON.stringify({format:"cad-to-career-v1",units:"mm",shapes:state.lab},null,2));else if(id==="exportDxf")download("drawing-mm.dxf",exportDxf(state.lab),"application/dxf");else if(id==="exportSvg"){saveDrawingSvg()}else if(id==="saveDraft"){var k=Number(el.getAttribute("data-id"));state.drafts[k]=document.getElementById("draftNotes").value.slice(0,10000);save();notify("Notes saved locally. No submission occurred.")}else if(id==="savePracticeNotes"){var slug=el.getAttribute("data-practice-slug"),entry=ensurePracticeRecord(slug);if(!entry)return;entry.notes=String(document.getElementById("practiceNotes")?.value||"").slice(0,5000);save();notify("Practice notes saved. No certificate credit awarded.")}else if(id==="saveName"){state.displayName=document.getElementById("displayName").value.slice(0,80);save();notify("Local display name updated.")}else if(id==="backup")download("cad-to-career-progress.json",JSON.stringify({format:"cad-progress-v1",exportedAt:new Date().toISOString(),data:state},null,2));else if(id==="clearProgress"){if(confirm("Clear only this browser’s guest practice? This does not affect cloud accounts.")){localStorage.removeItem(KEY);if(!cloudUser()){state=cleanWorkspace({});selected=null;history=[];future=[];render()}notify("Guest-only records cleared. Cloud account data was not deleted.")}}});
function readFile(input,cb){var f=input.files&&input.files[0];if(!f)return;if(f.size>2e6){notify("JSON file must be smaller than 2 MB.");return}var reader=new FileReader();reader.onload=function(){try{cb(JSON.parse(reader.result))}catch(e){notify("Invalid or incompatible JSON.")}};reader.readAsText(f)}
document.addEventListener("change",function(e){
 var input=e.target;if(!input.matches||!input.matches("input[data-practice-check]"))return;
 var slug=input.getAttribute("data-practice-check"),entry=ensurePracticeRecord(slug),p=practiceCatalog.find(function(x){return x.slug===slug});
 if(!entry||!p)return;
 var i=Number(input.getAttribute("data-check-index"));if(!Number.isInteger(i)||i<0||i>=p.checks.length)return;
 var current=Array.isArray(entry.checked)?entry.checked:[];
 entry.checked=input.checked?Array.from(new Set([...current,i])):current.filter(function(k){return k!==i});
 save();
 var result=document.getElementById("practiceCompletion");
 if(result)result.textContent=practiceComplete(p)?"Self-check complete":entry.checked.length+" of "+p.checks.length+" checks";
});
document.addEventListener("change",function(e){if(e.target.id==="importLab")readFile(e.target,function(obj){if(obj.format!=="cad-to-career-v1"||!Array.isArray(obj.shapes)||obj.shapes.length>1000)throw Error("Invalid CAD schema");var shapes=obj.shapes.map(function(s,i){var keys=s.type==="rect"?["x","y","w","h"]:s.type==="circle"?["x","y","d"]:null;if(!keys)throw Error("Unknown type");var r={id:"import-"+i+"-"+Date.now(),type:s.type};keys.forEach(function(k){if(typeof s[k]!=="number"||!Number.isFinite(s[k])||Math.abs(s[k])>10000)throw Error("Invalid number");r[k]=s[k]});if((r.w!==undefined&&r.w<=0)||(r.h!==undefined&&r.h<=0)||(r.d!==undefined&&r.d<=0))throw Error("Invalid size");return r});record();labCamera={};state.lab=shapes;selected=null;state.project1=null;save();lab();notify("CAD geometry imported.")});if(e.target.id==="restore")readFile(e.target,function(obj){if(obj.format!=="cad-progress-v1"||!obj.data||!Array.isArray(obj.data.completed)||!Array.isArray(obj.data.lab))throw Error("Invalid backup");if(!confirm("Replace all current local progress with this backup?"))return;var d=cleanWorkspace(obj.data);state={completed:d.completed,quizzes:d.quizzes,project1:null,drafts:d.drafts,notes:{},portfolio:[],displayName:d.displayName,lab:d.lab,practiceProjects:d.practiceProjects};state.project1=null;save();render();notify("Backup restored. Project validation needs to be rerun.")})});
document.addEventListener("keydown",function(e){if(page()!=="/lab/2d"||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();document.getElementById("undo")?.click()}if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();document.getElementById("removeShape")?.click()}});

document.addEventListener("submit",async function(e){
 if(e.target?.id!=="certificateRequestForm")return;
 e.preventDefault();
 const form=e.target,button=form.querySelector("button[type=submit]"),out=document.getElementById("certificateRequestResult");
 button.disabled=true;
 try{
  const name=String(new FormData(form).get("publicName")||"").trim();
  const result=await CAD_CLOUD.issueCertificate(name);
  if(result.certificate){await refreshOfficialStatus();notify("Free credential issued and recorded in the verification registry.");}
  else throw Error("The certificate could not be issued.");
 }catch(error){if(out)out.innerHTML='<div class="notice warning">'+escapeHtml(error.message||"Requirements are not complete")+'</div>'}
 finally{button.disabled=false}
});
document.addEventListener("submit",async function(e){
 if(!e.target?.classList?.contains("reviewForm"))return;
 e.preventDefault();
 let form=e.target,button=form.querySelector('button[type="submit"]'),out=form.querySelector(".reviewResult"),fd=new FormData(form);
 button.disabled=true;
 try{
  const points=[0,1,2,3].map(i=>Number(fd.get("points"+i))),total=points.reduce((sum,v)=>sum+v,0);
  const feedback=String(fd.get("feedback")||"").trim();
  if(/\[[^\]]+\]/.test(feedback))throw Error("Replace every template placeholder with specific feedback.");
  if(fd.get("verdict")==="approved"&&total<(form.dataset.project==="5"?85:80))throw Error("The rubric total is below the approval threshold.");
  if(!confirm("Record "+String(fd.get("verdict")).replaceAll("_"," ")+" with "+total+"/100? This decision will be visible to the student."))return;
  const result=await CAD_CLOUD.reviewProject(form.getAttribute("data-id"),String(fd.get("verdict")),points,feedback);
  if(out)out.innerHTML='<div class="notice">Decision recorded: '+escapeHtml(result.verdict)+' · '+Number(result.score)+'/100</div>';
  delete form.dataset.edited;
  if(document.querySelector(".reviewForm[data-edited]")){
   form.querySelectorAll("button,input,textarea,select").forEach(x=>x.disabled=true);
   button=null;
  }else await loadReviewerQueue();
 }catch(error){if(out)out.innerHTML='<div class="notice warning">'+escapeHtml(error.message||"Review failed")+'</div>'}
 finally{if(button)button.disabled=false}
});
document.addEventListener("click",async function(e){
 const button=e.target.closest("button");if(!button)return;
 if(button.id==="refreshVerified"){
   button.disabled=true;
   const updated=await refreshOfficialStatus();
   if(!updated)notify("Could not refresh. Check your connection.");
   if(page()==="/portfolio"&&window.CAD_REVIEWS)window.CAD_REVIEWS.student(document.getElementById("privateReviews"));
   button.disabled=false;
 }
 if(button.id==="refreshReviews"&&(!document.querySelector(".reviewForm[data-edited]")||confirm("Discard unsaved review edits?"))){await loadReviewerQueue()}
 if(button.id==="printCertificate"){
   const owner=cloudUser()?.id,record=verifiedStatus?.certificates?.find(c=>c.program_code==="cad-foundations");
   button.disabled=true;
   try{
     const current=await CAD_CLOUD.verifyCertificate(record.id);
     if(!button.isConnected||!owner||cloudUser()?.id!==owner)return;
     if(current?.valid&&current.id===record.id&&current.name===record.public_name&&!current.revoked)window.print();
     else{notify("Could not verify this version. Refresh your credential.");await refreshOfficialStatus()}
   }catch(_){notify("Could not verify your credential. Reconnect before printing.")}
   finally{button.disabled=false}
 }
 if(button.hasAttribute("data-review-file")){
   const popup=window.open("about:blank","_blank");
   try{
    const result=await CAD_CLOUD.signedEvidence(button.getAttribute("data-submission-id"),button.getAttribute("data-review-file"));
    const checked=new URL(result.url);
    if(checked.protocol!=="https:"||checked.hostname!=="kcerxxauczxydmexcdly.supabase.co")throw Error("Untrusted evidence URL");
    if(popup)popup.location.href=result.url;
    else window.location.href=result.url;
   }catch(error){if(popup)popup.close();notify("Cannot open evidence: "+error.message)}
 }
});

document.addEventListener("submit",async function(e){
 if(e.target?.id!=="submissionForm")return;
 e.preventDefault();
 const form=e.target,projectId=Number(form.getAttribute("data-id"));
 const button=form.querySelector("button[type=submit]");
 const output=document.getElementById("submissionResult");
 const files=Array.from(form.querySelector('input[type="file"]').files||[]);
 const notes=String(new FormData(form).get("notes")||"").trim();
 const allowed=/\.(fcstd|step|stp|pdf|blend|png|jpg|jpeg|obj|stl|dxf|glb|json)$/i;
 try{
  if(!cloudUser())throw Error("Sign in before submitting files.");
  if(!Number.isInteger(projectId)||projectId<2||projectId>5)throw Error("Invalid project.");
  if(files.length<2||files.length>8)throw Error("Include 2–8 evidence files (native source and exports).");
  if(!notes||notes.length<30||notes.length>12000)throw Error("Write at least 30 characters explaining your design.");
  if(projectId===5){const words=notes.split(/\s+/).filter(Boolean).length;if(words<150||words>300)throw Error("Capstone rationale must contain 150–300 words.");}
  for(const file of files){if(!allowed.test(file.name)||file.size===0||file.size>25*1024*1024)throw Error("Unsupported or oversized file: "+file.name)}
  if(files.reduce((sum,file)=>sum+file.size,0)>90*1024*1024)throw Error("Limit combined evidence to 90 MB.");
  button.disabled=true;
  const submissionId=crypto.randomUUID(),paths=[];
  for(let i=0;i<files.length;i++){
    if(output)output.textContent="Uploading file "+(i+1)+" of "+files.length+"…";
    paths.push(await CAD_CLOUD.uploadEvidence(submissionId,files[i]));
  }
  if(output)output.textContent="Creating private review request…";
  const result=await CAD_CLOUD.createSubmission(projectId,notes,paths,submissionId);
  state.drafts[projectId]=notes;save();
  if(output)output.innerHTML='<div class="notice">Submission received. Status: <strong>Needs Review</strong>. Reference: '+escapeHtml(result.id)+'. Your evidence stays private until an authorized reviewer evaluates it.</div>';
  await refreshOfficialStatus();
 }catch(error){if(output)output.innerHTML='<div class="notice warning">'+escapeHtml(error.message||"Upload failed")+'</div>'}
 finally{if(button)button.disabled=false}
});

document.addEventListener("submit",async function(e){
 const id=e.target?.id;
 if(!["loginForm","registerForm","forgotForm","passwordForm"].includes(id))return;
 e.preventDefault();
 const form=e.target,button=form.querySelector("button[type=submit]"),out=document.getElementById("authResult"),fd=new FormData(form);
 const email=String(fd.get("email")||"").trim().toLowerCase(),password=String(fd.get("password")||"");
 if(button)button.disabled=true;
 if(out)out.textContent="Connecting securely…";
 try{
   if(!window.CAD_CLOUD?.configured())throw Error("Cloud authentication is not configured.");
   if(id==="registerForm"){
     if(password!==String(fd.get("confirm")||""))throw Error("Passwords do not match.");
     if(password.length<10)throw Error("Use at least 10 characters for your password.");
     const result=await CAD_CLOUD.signUp(email,password);
     if(result.needsVerification){
       if(out)out.innerHTML='<div class="notice">Registration requested. Check your email for the verification link, then return here and sign in. Check spam if you do not see the message.</div>';
     }else{location.hash="#/dashboard";notify("Account created. Loading your cloud workspace.")}
   }else if(id==="loginForm"){
     await CAD_CLOUD.signIn(email,password);
     location.hash="#/dashboard";
     notify("Signed in. Restoring your private learning workspace.");
   }else if(id==="forgotForm"){
     await CAD_CLOUD.sendRecovery(email);
     if(out)out.innerHTML='<div class="notice">If an account exists for that email, a password reset link has been sent. Follow the link to continue.</div>';
   }else{
     await CAD_CLOUD.changePassword(password);
     if(out)out.innerHTML='<div class="notice">Password updated. Sign in again with the new password.</div>';
     await CAD_CLOUD.signOut();
     location.hash="#/login";
   }
 }catch(error){
   const emailLimited=error.status===429&&(id==="registerForm"||id==="forgotForm");
   const message=emailLimited
     ?"Email delivery is temporarily limited. Please wait before requesting another signup or reset email. If you already have a verified account, sign in instead."
     :(error.message||"Authentication failed. Please try again.");
   if(out)out.innerHTML='<div class="notice warning">'+escapeHtml(message)+(emailLimited?'<p><a href="#/login">Sign in to an existing account</a></p>':'')+'</div>';
 }finally{if(button)button.disabled=false}
});
document.addEventListener("click",async function(e){
 const b=e.target.closest("button");if(!b)return;
 if(b.id==="validateLab"&&cloudUser()){
  const copy=JSON.parse(JSON.stringify(state.lab));
  CAD_CLOUD.gradeOfficialGeometry(copy).then(function(result){
    const box=document.getElementById("gradingResult");
    if(box)box.insertAdjacentHTML("beforeend",'<div class="notice '+(result.pass?"":"warning")+'" data-margin-top="12">Server result: <strong>'+Number(result.score)+'/100</strong>. '+(result.pass?"Project 1 verified and recorded in your account.":"Fix the listed dimensions and validate again.")+'</div>');
    refreshOfficialStatus();
  }).catch(function(error){notify("Cloud geometry validation failed: "+error.message)});
}
if(b.id==="importGuest"){if(cloudUser())mergeGuestPractice();return}
 if(b.id==="syncNow"){
   if(!cloudUser()){notify("Sign in to sync.");return}
   b.disabled=true;
   try{cloudDirty=true;await flushCloudSync();notify("Your progress and CAD drawing are saved online.")}
   catch(err){notify("Cloud sync failed; changes remain on this device. "+err.message)}
   finally{b.disabled=false}
 }
 if(b.id==="signOut"){
   b.disabled=true;var synchronized=true,privateCacheKey=activeStorageKey;
   try{await flushCloudSync()}
   catch(err){synchronized=false;if(!confirm("Latest changes could not reach the cloud. They remain cached on this device. Sign out anyway?")){b.disabled=false;return}}
   try{await CAD_CLOUD.signOut();if(synchronized)for(const suffix of ["","-base","-pending","-recovery"])localStorage.removeItem(privateCacheKey+suffix);location.hash="#/login";notify("Signed out. Your cloud progress can be restored on any device after signing in.")}
   catch(err){notify("Sign out failed: "+err.message);b.disabled=false}
 }
});
window.addEventListener("cad-auth-change",function(e){enterCloudAccount(e.detail.user).catch(function(err){console.error("Unable to load account:",err)})});
window.addEventListener("online",function(){if(cloudDirty&&cloudUser())flushCloudSync().catch(function(){})});
if(window.CAD_CLOUD){
 (async function(){
   try{
     if(window.CAD_SOCIAL?.hasCallback()){
       var socialSession=await CAD_SOCIAL.completeCallback();
       await CAD_CLOUD.acceptOAuthSession(socialSession);
       location.hash="#/dashboard";
       notify("Signed in. Restoring your private learning workspace.");
     }else await CAD_CLOUD.init();
   }catch(error){
     await CAD_CLOUD.init().catch(function(e){console.warn("Cloud initialization failed",e.message)});
     notify(error.message||"Sign-in could not be completed. Please try again.");
   }
 })();
}

window.addEventListener("hashchange",function(){render();window.scrollTo(0,0);const heading=root.querySelector("h1");if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}});
render();
if(typeof navigator!=="undefined" && "serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){/* offline is optional */})})}
})();

