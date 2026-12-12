/* Build a portable summary from server-checked projects only. No evidence paths,
   private reviews, email, unpublished case-study text or account IDs are copied. */
(function(){
'use strict';
const site='https://cad-to-career.vercel.app/';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const date=s=>new Date(s).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric",timeZone:"UTC"});
const credential=id=>site+'verify?id='+encodeURIComponent(id);
const portfolio=id=>site+'#/portfolio/'+encodeURIComponent(id);
const project=id=>window.CAD_CONTENT.projects.find(p=>p.id===Number(id));
const skills=id=>(project(id)?.skills||[]).map(esc).join(' · ');
const accomplishments=[
 'Drafted a dimensioned plate and checked the outline, four center positions and four diameters against specified limits.',
 'Modeled a spacer in FreeCAD using a constrained sketch, a pad and through cuts, then delivered a neutral solid export.',
 'Built an editable slotted plate and documented how its feature relationships respond to parameter changes.',
 'Produced a Blender product visualization using materials, camera placement and lighting to reveal form.',
 'Translated a cable bracket brief into a design, documented decisions and submitted evidence for independent review.'
];
function qr(url){
 const code=window.qrcode(0,'M');code.addData(url);code.make();
 return '<img width="152" height="152" alt="Scan to verify current certificate status" src="'+code.createDataURL(4,16)+'">';
}
function content(name,items,cert,link){
 const allSkills=Array.from(new Set(items.flatMap(item=>project(item.projectNumber)?.skills||[])));
 const stamp=cert?`<h2>CAD Foundations Certificate of Completion</h2><p>Issued to <b>${esc(cert.name)}</b> on ${date(cert.issuedAt)} by CAD to Career.</p>
 <p>Completed platform assessments and approved project work. This course credential does not confer professional licensure or accreditation.</p>
 ${qr(credential(cert.id))}<p><a href="${credential(cert.id)}">${credential(cert.id)}</a></p>`:'<p>Portfolio summary · No certificate included.</p>';
 const pages=items.map(item=>{
   const p=project(item.projectNumber),v=item.verification;
   const image=/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(item.cover||'')?`<img class="cover" src="${item.cover}" alt="Public project preview">`:'';
   const drawing=window.CAD_PORTFOLIO?.geometryMarkup(v)||'';
   return `<article><small>PROJECT ${p.id} / CAD TO CAREER · ${esc(name)}</small><h2>${esc(item.title||p.title)}</h2>
   ${drawing}${image}
   <p>${esc(v.label)} · ${date(v.date)} · ${Number(v.score)}/100</p><p>${esc(v.scope)}</p>
   <h3>Assignment</h3><p>${esc(p.brief)}</p>
   ${item.tools?'<p>Tools reported by student · '+esc(item.tools)+'</p>':''}
   ${item.summary?'<h3>Student summary</h3><p>'+esc(item.summary)+'</p>':''}
   ${item.process?'<h3>Process</h3><p>'+esc(item.process)+'</p>':''}
   <h3>Skills demonstrated</h3><p>${skills(p.id)}</p>
   <h3>Accomplishment</h3><p>${esc(accomplishments[p.id-1])}</p>
   </article>`;
 }).join('');
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} · CAD portfolio</title><style>body{font:17px/1.55 system-ui;color:#152d31;margin:auto;max-width:760px;padding:5%;overflow-wrap:anywhere}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.1}h1{font-size:2.6em}h2{font-size:2em}h3,small,a{color:#16594b}p{white-space:pre-line}.cover,.geometry-preview svg{display:block;max-width:100%;max-height:60mm;margin:auto}.geometry-preview svg{width:87mm;fill:none;stroke:#24604d;stroke-width:.6}.geometry-preview{margin:0;font-size:.85em}.geometry-preview code{font-size:.82em}article{border-top:2px solid #28544b;padding-top:24px;margin-top:36px}button{background:#173e39;color:white;padding:12px 22px;border:none;cursor:pointer}@media print{body{font-size:11pt;padding:0}button{display:none}article{break-before:page}h2,h3{break-after:avoid}}</style></head><body>
 <small>CAD TO CAREER · PORTFOLIO</small><h1>${esc(name)}</h1>${stamp}
 ${allSkills.length?'<h3>Skills summary</h3><p>'+allSkills.map(esc).join(' · ')+'</p>':''}
 ${link?'<p>Public portfolio · <a href="'+link+'">'+link+'</a></p>':''}
 <p>Snapshot generated ${date(Date.now())}. Check live links for current status. This downloaded file can be edited.</p>
 <p>Use your browser’s Print command to print or save as PDF.</p>${pages}</body></html>`;
}
function save(name,html){
 const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
 const a=document.createElement('a');a.download=name+'.html';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
// Only the public image endpoint may supply a printable preview. Re-encode to
// exclude source metadata. Never read or embed a private submission path.
async function printableItem(item,id){
 if(!item.hasCover||!id)return item;
 try{
   const source=await CAD_CLOUD.portfolioCover(id,item.id);
   const image=await createImageBitmap(source);
   try{
     const canvas=document.createElement('canvas');
     const scale=Math.min(1,900/Math.max(image.width,image.height));
     canvas.width=Math.max(1,Math.round(image.width*scale));
     canvas.height=Math.max(1,Math.round(image.height*scale));
     const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
     ctx.drawImage(image,0,0,canvas.width,canvas.height);
     return {...item,cover:canvas.toDataURL('image/jpeg',.88)};
   }finally{image.close()}
 }catch(_){return item}
}
function attach(target,name,items,cert,id,owner){
 const link=id?portfolio(id):'';
 const panel=document.createElement('section');panel.className='panel review-area';
 const include=items.filter(item=>item.verification&&project(item.projectNumber));
 if(!include.length&&!cert)return;
 panel.innerHTML=`<h2>${cert?'Graduation package':'Portfolio summary'}</h2><p>Download a printable HTML file with skills, project pages, available public previews and accomplishment descriptions. Open it in a browser to print or save a PDF. Review the wording against your actual work before using it on a résumé.</p>
 ${owner?'<p>Your private download includes approved projects, including ones you have not published, and your issued credential if available. Project notes, unpublished text, reviews and raw files stay out. Downloading does not publish anything.</p>':''}
 <div class="actions"><button type="button" class="btn primary" data-pack="all">Download ${cert?'graduation package':'portfolio summary'}</button>
 ${include.map((item,i)=>`<button class="btn" data-pack="${i}" type="button">Project ${item.projectNumber} sheet · ${date(item.verification.date)}</button>`).join('')}</div><p role="status"></p>`;
 panel.querySelectorAll('[data-pack]').forEach(btn=>btn.onclick=async()=>{
   btn.disabled=true;
   try{
    const all=btn.dataset.pack==='all';
    let current=null;
    if(all&&cert){
     const check=await CAD_CLOUD.verifyCertificate(cert.id);
     if(check?.valid!==true||check.revoked||check.id!==cert.id)throw Error('The credential could not be confirmed. Refresh your portfolio.');
     current=check;
    }
    if(!target.isConnected || (owner&&CAD_CLOUD.currentUser()?.id!==owner))return;
    const rows=[];
    const selected=all?include:[include[Number(btn.dataset.pack)]];
    for(const item of selected){
      if(!target.isConnected || (owner&&CAD_CLOUD.currentUser()?.id!==owner))return;
      rows.push(await printableItem(item,id));
    }
    if(!target.isConnected || (owner&&CAD_CLOUD.currentUser()?.id!==owner))return;
    save(all?'cad-portfolio':'cad-project-'+rows[0].projectNumber,content(name,rows,current,link));
    const skipped=rows.some(item=>item.hasCover&&!item.cover);
    panel.querySelector('[role=status]').textContent='Download prepared. Open the HTML file to print.'+(skipped?' An unavailable public image was omitted.':'');
   }catch(_){panel.querySelector('[role=status]').textContent='Could not confirm current status. Reconnect and refresh before downloading.'}
   finally{btn.disabled=false}
 });
 target.append(panel);
}
function own(target,data,owner){
 const p=data.profile||{}, entries=data.entries||[];
 const items=data.submissions.map(sub=>{
  const published=p.is_public&&entries.find(e=>e.is_public&&e.submission_id===sub.id);
  return {...sub,title:published?.title,summary:published?.summary,process:published?.design_process,tools:published?.tools,hasCover:Boolean(published?.cover_path)};
 });
 attach(target,p.display_name||'CAD learner',items,data.certificate,p.is_public?p.public_id:'',owner);
}
function shared(target,data,id){
 if(data.certificate){
  const badge=document.createElement('p');
  badge.innerHTML=`<a class="btn primary" href="${credential(data.certificate.id)}">Verify CAD Foundations certificate · ${date(data.certificate.issuedAt)}</a>`;
  target.querySelector('.portfolio-hero').append(badge);
 }
 attach(target,data.profile.displayName,data.projects,data.certificate,id,null);
}
window.CAD_PACKET={own,shared,content,skills};
})();
