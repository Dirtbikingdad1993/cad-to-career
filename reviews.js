(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const criteria=[['Geometry',40,'Dimensions, feature locations and all brief requirements'],['Design intent',25,'Editable source, constraints and a demonstrated revision'],['Communication',20,'Readable views, units and required exports'],['Verification',15,'Measurements, explanation and limits of the checks']];
const scoreGuide=()=>`<details class="ws-support"><summary>How human reviews are scored</summary><ol>${criteria.map(([title,points,detail])=>`<li><strong>${title} · ${points} points</strong><p>${detail}</p></li>`).join('')}</ol><p>Score each criterion from zero for missing evidence to full points for complete, reproducible work. Award partial points for specific demonstrated requirements and explain deductions. Approval requires at least 80/100 for projects 2–4 and 85/100 for project 5. Project 1 has its own automatic geometry check.</p></details>`;
const policy=`<section class="panel review-area"><h3>Project review and revisions</h3><p>Human reviews are paused while file screening is offline. Once screening is operating, the estimated turnaround is 3–7 calendar days after clearance. This is a planning estimate. Check your portfolio for updates.</p>${scoreGuide()}<details class="ws-support"><summary>How to resubmit</summary><ol><li>Read the decision and score breakdown in Portfolio. List the requested changes.</li><li>Save a new revision of the source and regenerate every affected export. Reopen and measure the revised design.</li><li>Return to the same project. Include the previous submission reference and explain what changed in the notes. Attach the complete revised evidence when uploads are open.</li><li>Submit once. The new reference starts a separate review. Earlier decisions remain in your private history.</li></ol></details></section>`;
const title=id=>esc(window.CAD_CONTENT.projects.find(p=>p.id===id)?.title||'Project '+id);
const date=d=>new Date(d).toLocaleString();
function age(d){
 const min=Math.max(0,Math.floor((Date.now()-Date.parse(d))/60000));
 if(!Number.isFinite(min))return 'Unknown age';
 return min<60?min+' min':min<1440?Math.floor(min/60)+' hr':Math.floor(min/1440)+' d '+Math.floor(min/60)%24+' hr';
}
function pager(offset,next,change){
 return `<div class="actions">${offset>0?'<button class="btn" data-'+change+'="'+(offset-20)+'">Previous 20</button>':''}${next?'<button class="btn" data-'+change+'="'+(offset+20)+'">Next 20</button>':''}</div>`;
}
function history(rows,student,offset,next){
 return `<section class="panel review-area"><h2>${student?'My private decisions':'Reviewer decision history'}</h2>${rows.length?'':'<p>No human reviews recorded yet.</p>'}${rows.map(row=>{
   const project=row.project_submissions,points=row.rubric?.points;
   return `<details class="ws-support"><summary>${title(project?.project_id)} · ${esc(row.verdict).replaceAll('_',' ')} · ${Number(row.score)}/100 · ${date(row.reviewed_at)}</summary>
    <p>Submitted ${date(project?.submitted_at)} · ${esc(row.submission_id)}</p>${Array.isArray(points)?'<ul>'+criteria.map(([name,max],i)=>'<li>'+name+' '+Number(points[i])+'/'+max+'</li>').join('')+'</ul>':'<p>Earlier review with an overall score only.</p>'}
    <p class="portfolio-text">${esc(row.feedback)}</p>${student&&row.verdict!=='approved'?'<a class="btn" href="#/projects/'+Number(project?.project_id)+'">Open project to revise</a>':''}</details>`;
 }).join('')}${pager(offset,next,'decisions')}</section>`;
}
async function student(target,offset=0){
 const owner=window.CAD_CLOUD?.currentUser()?.id;
 if(!owner||!target)return;
 try{
  const rows=await CAD_CLOUD.getReviewInfo(offset);
  if(!target.isConnected||CAD_CLOUD.currentUser()?.id!==owner)return;
  target.innerHTML=history(rows.slice(0,20),true,offset,rows.length>20)+policy;
  target.querySelectorAll('[data-decisions]').forEach(b=>b.onclick=()=>student(target,Number(b.dataset.decisions)));
 }catch(_){target.textContent='Could not load your private review history. Refresh when connected.'}
}
const templates=[
 ['Dimension check','I checked [feature] against [requirement]. The file measures [value]. Change [dimension] and include a new measurement showing the result.'],
 ['Design edit','Changing [parameter] caused [observed change]. Revisit [constraint or reference] and show the model before and after the edit.'],
 ['Missing evidence','I could verify [item]. I still need [specific file or view] to check [requirement]. Include the editable source and matching export in your next submission.'],
 ['Approval','I verified [features] against [brief]. The measured result was [value]. The strongest evidence was [file or view].']
];
function card(sub){
 const timestamp=`<h3>${title(sub.project_id)} · ${age(sub.submitted_at)} in queue</h3><p>Received ${date(sub.submitted_at)} · ${esc(sub.id)}</p>`;
 if(sub.clearance!=='cleared')return `<section class="panel">${timestamp}<p>${sub.clearance==='blocked'?'Screening blocked these files. Refer to the operator.':'Waiting for screening. Evidence remains quarantined.'}</p></section>`;
 if(sub.user_id===window.CAD_CLOUD.currentUser()?.id)return `<section class="panel">${timestamp}<p>Your work requires a different reviewer.</p></section>`;
 return `<section class="panel">${timestamp}<p class="portfolio-text">${esc(sub.submitted_notes)}</p><div class="actions">${sub.evidence_paths.map((path,i)=>`<button type="button" class="btn" data-review-file="${esc(path)}" data-submission-id="${esc(sub.id)}">Evidence ${i+1} ↗</button>`).join('')}</div>
  <form class="reviewForm stack" data-id="${esc(sub.id)}" data-project="${sub.project_id}">
   <div class="grid two">${criteria.map(([name,max,detail],i)=>`<label class="field">${name} / ${max}<input name="points${i}" type="number" min="0" max="${max}" step="1" required><small>${detail}</small></label>`).join('')}</div>
   <output>0 / 100</output><label class="field">Decision<select name="verdict"><option value="changes_requested">Request changes</option><option value="approved">Approve</option><option value="rejected">Reject</option></select></label>
   <div class="actions">${templates.map(([t],i)=>`<button class="btn small" type="button" data-template="${i}">+ ${t}</button>`).join('')}</div>
   <label class="field">Feedback visible to the student<textarea required minlength="12" maxlength="2500" name="feedback" placeholder="Describe the feature you checked, your finding and the next step."></textarea></label>
   <button type="submit" class="btn primary">Record final decision</button><div class="reviewResult" role="status"></div>
  </form></section>`;
}
function dashboard(target,data,offset,historyOffset,load){
 const {workload:w,pending}=data;
 target.innerHTML=`<section class="panel review-area"><h2>Workload</h2><p>${w.waiting} waiting · ${w.ready} cleared · ${w.blocked} blocked · ${w.waiting-w.ready-w.blocked} awaiting screening</p>
 <p>Oldest submission · ${w.oldest?age(w.oldest):'None'} · ${w.overdue} submitted over 7 days ago · ${w.recent} decisions in 7 days</p>${scoreGuide()}</section>
 ${pending.map(card).join('')||'<p>No submissions on this page.</p>'}${pager(offset,offset+20<w.waiting,'pending')}
 ${history(data.history,false,historyOffset,data.moreHistory)}`;
 const change=(x,y)=>{
   if([...target.querySelectorAll('form')].some(f=>f.dataset.edited)&&!confirm('Leave unsaved review edits on this page?'))return;
   load(x,y);
 };
 target.querySelectorAll('[data-decisions]').forEach(b=>b.onclick=()=>change(offset,Number(b.dataset.decisions)));
 target.querySelectorAll('[data-pending]').forEach(b=>b.onclick=()=>change(Number(b.dataset.pending),historyOffset));
 for(const form of target.querySelectorAll('form')){
   form.oninput=()=>{
    form.dataset.edited='yes';
    form.querySelector('output').textContent=criteria.reduce((sum,_,i)=>sum+Number(form.elements['points'+i].value),0)+' / 100';
   };
   form.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{
    const text=form.elements.feedback;
    text.value+=(text.value?'\n':'')+templates[Number(b.dataset.template)][1];
    form.dataset.edited='yes';text.focus();
   });
 }
}
window.CAD_REVIEWS={dashboard,student,policy,age,criteria};
})();
