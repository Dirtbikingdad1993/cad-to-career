/* CAD fundamentals. These drills use a separate scratch drawing and cannot award course credit. */
(function(){
'use strict';
const L=window.CAD_CONTENT.lessons;
const stages=[
 ['Working in millimeters',3, 'A 2.5 inch edge should measure how many millimeters?',['6.35','63.5','25.4'],1,'Multiply the length in inches by 25.4.'],
 ['Coordinates',6,'From (14,12) move 50 right and 6 down. Where are you?',['(64,6)','(50,6)','(64,18)'],0,'Add the rightward distance to X and subtract the downward distance from Y.'],
 ['Reading drawings',28,'Which dimension do aligned top and front views have in common?',['Height','Depth','Width'],2,'Both views preserve left-to-right width.'],
 ['Sketch constraints',10,'The radius of a free circle is fixed. What can still move in its plane?',['Nothing','The center along both axes','Only the diameter'],1,'The radius sets size. Two independent coordinates locate the center.'],
 ['Features',11,'Which operation cuts a closed profile through an existing pad?',['Through-all pocket','Fillet','Another additive pad'],0,'A pocket removes material. Through all crosses the solid even when the pad gets thicker.'],
 ['Design intent',14,'A right hole must stay 12 mm from the edge through any width edit. What drives its X?',['Width / 2','84 mm','Width − 12 mm'],2,'A fixed value works for only one width. The offset rule follows the edge.'],
 ['Fits',37,'Hole 10.20 ±0.05 mm, pin 10.00 ±0.08 mm. Minimum diametral gap?',['0.20 mm','0.07 mm','0.33 mm'],1,'Pair the smallest hole with the largest pin. 10.15 − 10.08 = 0.07 mm.'],
 ['Exchange',19,'How do you check a transferred model for a unit mismatch?',['Measure a known span in the receiving app','Compare thumbnail sizes','Change its filename'],0,'A view can auto-fit any model. A known dimension reveals scale errors.'],
 ['Design review',48,'A client requests a 60 mm opening with ±0.2 mm tolerance. What supports acceptance?',['A front render','A revision letter','Measured width, method and limits'],2,'Document how you compared the measured width against 59.8–60.2 mm.']
];
const prereqs=[[],[1],[1],[3],[2,3],[4,5],[6],[7],[2,4],[9],[10],[11],[2],[10],[14],[12,15],[2],[17],[12,17],[16,18,19],[3],[21],[3],[23],[21],[22,25],[3],[27],[28],[6,7],[7,21],[4],[10],[33],[33],[12],[25],[37],[27,25],[30],[1],[11,41],[28,41],[19,41],[41],[11],[46,37],[26,27],[41,48],[1],[50],[46,51],[48,51]];
const minutes=[12,15,20,25,25,30,30,35,25,35,40,40,15,30,35,45,30,40,35,55,15,20,15,20,20,20,15,20,25,20,20,25,25,30,30,25,25,30,30,25,25,30,30,35,20,35,30,25,35,20,25,25,35];
const learn=id=>`<a href="#/learn/lesson-${id}">${id} · ${L[id-1].title}</a>`;
const link=(route,title)=>`<a class="btn" href="#/workshop/${route}">${title}</a>`;
function metadata(id){
 const before=prereqs[id-1];
 return `<div class="prep"><b>About ${minutes[id-1]} min</b> including practice · ${before.length?'Helpful first lessons '+before.map(learn).join(' / '):'Start here. No previous CAD experience needed.'}</div>`;
}
const rect=(w,h,x=0,y=0)=>({type:'rect',x,y,w,h});
const circle=(x,y,d)=>({type:'circle',x,y,d});
const pattern=(w,h,m,d)=>[rect(w,h),circle(m,m,d),circle(w-m,m,d),circle(w-m,h-m,d),circle(m,h-m,d)];
const drills=[
 ['One outline','Make a 60 × 40 rectangle with the lower left at the origin.','X and Y locate the lower-left corner. Width goes right. Height goes up.',[rect(60,40)]],
 ['Center a hole','Draw an 80 × 50 panel and a centered Ø12 hole.','Divide each outside dimension by two. The radius is 6 mm.',[rect(80,50),circle(40,25,12)]],
 ['Mirror a pair','On a 90 × 40 panel place two Ø6 holes halfway up, 10 mm in from the left and right.','Mirror the first center across X = 45.',[rect(90,40),circle(10,20,6),circle(80,20,6)]],
 ['Desktop practice plate','Draw a 96 × 56 plate. Four Ø8 holes sit 12 mm from their nearest edges.','For the far centers subtract 12 from the width or depth.',pattern(96,56,12,8)],
 ['Workshop sign','Lay out a 160 × 55 sign with four Ø5 holes inset by 12 mm.','The horizontal center spacing is 136 mm. Check the vertical span independently.',pattern(160,55,12,5)],
 ['Cable panel','Start with a 124 × 64 outline and four Ø6 holes inset by 10. Add a centered Ø22 pass-through.','Use the outer dimensions to center the large circle.',[...pattern(124,64,10,6),circle(62,32,22)]],
 ['Display bezel','On a 140 × 80 plate, place four Ø6 holes inset by 9 and center a 90 × 38 rectangular opening.','Halve the spare width and height to find the opening’s lower-left corner.',[...pattern(140,80,9,6),rect(90,38,25,21)]],
 ['Audio control panel','Use a 168 × 84 panel with four Ø6 holes inset by 10. Center three Ø18 controls on the horizontal midline at 36 mm pitch. Add a 54 × 9 opening centered horizontally with its bottom at Y = 14.','Locate the middle control first. Subtract and add the pitch to find its neighbors.',[...pattern(168,84,10,6),circle(48,42,18),circle(84,42,18),circle(120,42,18),rect(54,9,57,14)]]
];
function grade(target,actual){
 const pool=actual.slice(),notes=[];
 let hits=0;
 for(const goal of target){
   const keys=goal.type==='rect'?['x','y','w','h']:['x','y','d'];
   const errors=item=>keys.filter(k=>!Number.isFinite(item[k])||Math.abs(item[k]-goal[k])>(k==='d' ? .15 : .25)+1e-9);
   const match=pool.findIndex(item=>item.type===goal.type&&!errors(item).length);
   if(match>=0){pool.splice(match,1);hits++;continue}
   const nearest=pool.filter(x=>x.type===goal.type).sort((a,b)=>errors(a).length-errors(b).length||Math.hypot(a.x-goal.x,a.y-goal.y)-Math.hypot(b.x-goal.x,b.y-goal.y))[0];
   const name=goal.type==='rect'?'Rectangle':'Circle';
   notes.push(`${name} at (${goal.x}, ${goal.y}) — ${nearest?'check '+errors(nearest).map(k=>({w:'width',h:'height',d:'diameter',x:'X',y:'Y'})[k]+' '+goal[k]).join(', '):'add the missing shape'}.`);
 }
 if(actual.length>target.length)notes.push('Remove extra shapes, including any duplicates.');
 return {pass:!notes.length,score:Math.round(100*hits/Math.max(target.length,actual.length)),notes};
}
// Model coordinates use a lower-left origin. The sketch, dimensions and table share one source.
function drawing(shapes,id='plan',thickness=0,overlay=[]){
 const {w,h}=shapes[0],a=shapes[1];
 const span=w+56,high=h+54+(thickness?26:0);
 const outlines=(parts,color,dashed)=>parts.map((s,i)=>{
   const xy=s.type==='rect'?`<rect x="${s.x}" y="${h-s.y-s.h}" width="${s.w}" height="${s.h}" />`:
    `<circle cx="${s.x}" cy="${h-s.y}" r="${s.d/2}"/><path stroke-width=".24" d="M${s.x-s.d*.7} ${h-s.y}h${s.d*1.4}M${s.x} ${h-s.y-s.d*.7}v${s.d*1.4}"/>`;
   return `<g fill="none" stroke="${color}" stroke-width=".65" ${dashed?'stroke-dasharray="2 1"':''}>${xy}</g>`;
 }).join('');
 const dim=(x1,y1,x2,y2,label,vertical=false)=>`<path stroke="#286457" fill="none" stroke-width=".34" d="M${x1-1.4} ${y1+1.4}l2.8 -2.8M${x1} ${y1}L${x2} ${y2}m-1.4 1.4l2.8 -2.8"/><text transform="translate(${(x1+x2)/2} ${(y1+y2)/2}) rotate(${vertical?-90:0})" y="-1.6" text-anchor="middle">${label}</text>`;
 const lines=`<path stroke-width=".24" stroke="#568578" fill="none" d="M0 0V-18M${w} 0V-18M0 0H-17M0 ${h}H-17${a?'M'+a.x+' '+(h-a.y)+'V'+(h+14)+'M'+a.x+' '+(h-a.y)+'H'+(w+16)+'M0 '+h+'v14M'+w+' '+h+'h16':''}"/>`;
 return `<svg class="draft" id="${id}" role="img" aria-label="Plate ${w} by ${h} millimeters. Dimensions and coordinates in the table below." viewBox="-24 -24 ${span} ${high}" xmlns="http://www.w3.org/2000/svg">
 <g fill="#193d36" font-size="4.4" font-family="monospace">
 ${lines}${dim(0,-13,w,-13,w)}${dim(-12,0,-12,h,h,true)}
 ${a?dim(0,h+11,a.x,h+11,a.x)+dim(w+12,h-a.y,w+12,h,a.y,true):''}
 ${outlines(shapes,'#163c37',false)}${outlines(overlay,'#c04b16',true)}
 <text x="0" y="${h+22}">${a?'Ø'+a.d+' AT ('+a.x+', '+a.y+')':'OUTLINE'} · mm</text>
 ${thickness?`<rect x="0" y="${h+32}" width="${w}" height="${thickness}" fill="none" stroke="#163c37" stroke-width=".55"/>
 <path d="${[...new Set(shapes.slice(1).flatMap(c=>[c.x-c.d/2,c.x+c.d/2]))].map(x=>'M'+x+' '+(h+32)+'v'+thickness).join(' ')}" stroke="#163c37" stroke-width=".4" stroke-dasharray="1.3 .8"/>
 <text x="0" y="${h+48}">FRONT · ${thickness} mm THICK</text>${dim(w+8,h+32,w+8,h+32+thickness,thickness,true)}`:''}
 </g></svg>`;
}
function table(shapes){
 return `<table class="coordinates"><caption>Feature dimensions in mm · Origin at lower left</caption><thead><tr><th>Feature</th><th>X</th><th>Y</th><th>Size</th></tr></thead><tbody>${shapes.map(s=>`<tr><td>${s.d?'Center':'Corner'}</td><td>${s.x}</td><td>${s.y}</td><td>${s.d?'Ø'+s.d:s.w+' × '+s.h}</td></tr>`).join('')}</tbody></table>`;
}
function reference(shapes=drills[3][3],id='plateSheet',t=6){
 return `<div class="ws-pair"><div class="drawing-box">${drawing(shapes,id,t)}</div><div>${table(shapes)}<p>Read each circle from its center. Ø is the full diameter.${t?' Dashed vertical lines in the front view show hidden edges of through holes.':''}</p></div></div>`;
}
function lessonExtra(id){
 let sheet='';
 if([3,4,6,7,8,30].includes(id))sheet=reference(pattern(120,70,15,8),'lessonSheet',0);
 else if([5,9,10,11,12,14,19,23,27,28,31,32,33,34,35,36,44,48].includes(id))sheet=reference(drills[3][3],'lessonSheet');
 else if(id===37||id===38||id===25)sheet=`<p>Try changing a hole diameter. Predict which combination gives the smallest clearance before you check.</p>${link('fits','Try the clearance calculator')}`;
 const desktop=[5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,36,44].includes(id);
 if(!sheet&&!desktop)return '';
 return `<section class="panel ws-lesson"><h3>${sheet?'Try the drawing':'Desktop resources'}</h3>${sheet} <div class="actions">${desktop?link('desktop','Screenshots, files and troubleshooting'):''}${link('drills','Drawing challenges')}</div></section>`;
}
function placement(host){
 host.innerHTML=`<h2>Find your starting point</h2><p>Allow 6–10 minutes. Work without a reference, then use the results to choose what to study. No official grades, exemptions or lesson completions are awarded.</p><form id="placement">${stages.map(([topic,id,prompt,opts],i)=>`<fieldset class="quizq"><legend>${i+1}. ${prompt}</legend>${[...opts,'I need a refresher'].map((t,j)=>`<label class="option"><input required type="radio" name="p${i}" value="${j}">${t}</label>`).join('')}</fieldset>`).join('')}<button class="btn primary">Show my study plan</button></form><div id="planResult" tabindex="-1"></div>`;
 const form=host.querySelector('form');
 form.onsubmit=e=>{
  e.preventDefault();const fd=new FormData(form),missed=stages.filter((q,i)=>Number(fd.get('p'+i))!==q[4]);
  const result=host.querySelector('#planResult');
  result.innerHTML=`<h2>${stages.length-missed.length} / ${stages.length} skills checked correctly</h2>${missed.length?'Start with '+learn(missed[0][1])+'. Then try the following topics in order.':'Ready for a design challenge. Try the audio panel, then test a parameter change in FreeCAD.'}<ol>${missed.map(([topic,id,,,correct,why])=>`<li><b>${topic}</b> · ${learn(id)}<p>${why}</p></li>`).join('')}</ol>${link('drills','Practice a drawing')}`;
  result.focus();result.scrollIntoView({block:'start'});
 };
}

function exercises(host,download,exportDxf){
 const work=drills.map(()=>[]),scores=[];
 let step=0;
 function show(){
  const [name,brief,hint,goal]=drills[step],parts=work[step];
  host.innerHTML=`<label class="field">Choose a challenge<select id="difficulty">${drills.map(([title],i)=>`<option value="${i}" ${i===step?'selected':''}>${i+1}. ${title}${scores[i]===100?' ✓':''}</option>`).join('')}</select></label>
   <h2>${name}</h2><p>${brief} Measure from (0, 0) at the lower left. Use millimeters.</p>
   <div class="ws-pair"><div class="drawing-box"><div id="preview">${drawing(goal,'target')}</div><p>Solid lines show the target. The dashed orange outline tracks your entries. Drag to explore.</p><details><summary>Show coordinate table</summary>${table(goal)}</details></div>
   <div><details><summary>Need a hint?</summary><p>${hint}</p></details><p>Enter each shape below. Use the lower-left corner for rectangles and the center for circles. Aim within 0.25 mm for position and lengths and 0.15 mm for diameter.</p>
   <div class="actions"><button class="btn" data-new="rect">+ Rectangle</button><button class="btn" data-new="circle">+ Circle</button></div><div id="parts"></div>
   <button type="button" class="btn primary" id="checkParts">Check my drawing</button> <button type="button" class="btn" id="getDxf">Save DXF</button>
   <div id="drillScore" role="status"></div><p class="smalltext">Practice stays on this page until you leave. Your 2D lab drawing stays separate.</p></div></div>`;
  host.querySelector('#difficulty').onchange=e=>{step=Number(e.target.value);show()};
  const svg=host.querySelector('#target'),editor=host.querySelector('#parts'),score=host.querySelector('#drillScore');
  window.CAD_VIEW.mount(svg);
  function update(changed=true){
   if(changed){
     scores[step]=null;score.textContent='';
     host.querySelector('#difficulty').selectedOptions[0].textContent=(step+1)+'. '+name;
   }
   const draft=document.createElement('div');draft.innerHTML=drawing(goal,'target',0,parts);
   svg.innerHTML=draft.firstChild.innerHTML;
   host.querySelector('#getDxf').disabled=!parts.length;
  }
  function edit(changed=true){
   editor.innerHTML=parts.map((part,i)=>`<fieldset class="ws-row"><legend>${i+1}. ${part.type==='rect'?'Rectangle':'Circle'}</legend>${Object.keys(part).filter(k=>k!=='type').map(k=>`<label>${({x:'X',y:'Y',d:'Ø',w:'Width',h:'Height'})[k]}<input type="number" step="any" required data-key="${k}" data-i="${i}" min="${k==='x'||k==='y'?-1000:0.001}" max="1000" value="${part[k]}"></label>`).join('')}<button data-remove="${i}" aria-label="Delete shape ${i+1}">×</button></fieldset>`).join('');
   editor.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{parts.splice(+b.dataset.remove,1);edit()});
   editor.querySelectorAll('input').forEach(input=>input.oninput=()=>{
     if(input.validity.valid)parts[+input.dataset.i][input.dataset.key]=input.valueAsNumber;
     update();host.querySelector('#getDxf').disabled=!!editor.querySelector(':invalid');
   });
   update(changed);
  }
  host.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>{
    if(parts.length>=14){score.textContent='Remove an extra shape before adding another.';return}
    parts.push(b.dataset.new==='rect'?rect(30,20):circle(10,10,6));edit();
    editor.lastElementChild.querySelector('input').focus();
  });
  host.querySelector('#getDxf').onclick=()=>download('practice-'+(step+1)+'.dxf',exportDxf(parts),'application/dxf');
  host.querySelector('#checkParts').onclick=()=>{
    const invalid=editor.querySelector('input:invalid');if(invalid){invalid.reportValidity();return}
    const result=grade(goal,parts);scores[step]=result.score;
    score.innerHTML=`<h3>${result.score}% · ${result.pass?'All features match':'Keep working'}</h3><ul>${result.notes.map(n=>'<li>'+n+'</li>').join('')}</ul>`;
    if(result.pass){
     host.querySelector('#difficulty').selectedOptions[0].textContent=(step+1)+'. '+name+' ✓';
     if(step<drills.length-1){
      const next=document.createElement('button');next.className='btn';next.textContent='Next challenge →';
      next.onclick=()=>{step++;show();host.scrollIntoView()};score.append(next);
     }else score.insertAdjacentHTML('beforeend',link('desktop','Build the 3D model'));
    }
  };
  edit(false);
 }
 show();
}
function clearance(host){
 host.innerHTML=`<h2>Will the pin fit?</h2><p>Enter diameters and symmetric tolerances in mm. Predict the tightest fit before you calculate. This example only considers size, with ideal round, aligned parts.</p>
 <form class="stack"><div class="grid two">${['Hole Ø','Hole ±','Pin Ø','Pin ±'].map((label,i)=>`<label class="field">${label}<input type="number" step=".001" min="0" max="1000" name="v${i}" value="${[10.2,.05,10,.08][i]}" required></label>`).join('')}</div>
 <label class="field">Minimum diametral clearance in mm<input name="prediction" type="number" step="any" placeholder="Your estimate" required></label><button class="btn primary">Check prediction</button></form><section role="status"></section>`;
 const form=host.querySelector('form'),out=host.querySelector('[role=status]');
 form.oninput=()=>out.replaceChildren();
 form.onsubmit=e=>{
  e.preventDefault();const [h,a,p,b]=[0,1,2,3].map(i=>Math.round(form.elements['v'+i].valueAsNumber*1000));
  if(h<=a||p<=b){out.textContent='Each diameter must be larger than its tolerance.';return}
  const low=h-a-p-b,high=h+a-p+b;
  const mm=n=>(n/1000).toFixed(3);
  out.innerHTML=`<h3>${Math.abs(form.elements.prediction.valueAsNumber-low/1000)<1e-7?'Correct':'Check the limiting pair'}</h3>
   <p>Minimum gap = smallest hole − largest pin = ${mm(h-a)} − ${mm(p+b)} = <b>${mm(low)} mm</b>.</p>
   <p>Maximum gap = largest hole − smallest pin = ${mm(h+a)} − ${mm(p-b)} = <b>${mm(high)} mm</b>.</p>
   <p>${low>0?'Every size combination has clearance.':high<0?'Every combination has interference.':low===0||high===0?'An exact line-to-line fit is possible at a limit.':'Some combinations have clearance and others interfere.'} The centered gap per side is half the diameter difference.</p><p>Review ${learn(37)}.</p>`;
 };
}
const file=(name,label)=>`<a class="btn" download href="/resources/workshop/${name}">${label}</a>`;
function photo(name,caption){
 const path='/resources/workshop/'+name+'.jpg';
 return `<figure><a href="${path}" target="_blank" rel="noopener"><img src="${path}" width="1240" height="800" alt="${caption}" loading="lazy"></a><figcaption>${caption} · Open image for full size</figcaption></figure>`;
}
const fixes=[
 ['LibreCAD','My circle is twice the requested size.','The circle command requests a radius after you set the center. For Ø8 enter 4. Measure across the finished circle.','The drawing looks empty.','Check that layers are visible, cancel any active command, then use Auto Zoom from the View menu. Confirm units by measuring the outside edge.'],
 ['FreeCAD','Pad fails or shows no solid.','Close the sketch. Check that every outline corner meets and no segment doubles back. Set the intended closed loop as regular geometry and leave guide lines as construction geometry.','Pocket misses the plate.','Check the sketch plane and preview direction. The cut must intersect the solid. Try Reversed if the preview points outward. Rebuild and inspect the opposite face.'],
 ['Fusion','The sketch will not extrude.','Check that the loop forms a selectable profile. Look for a missing coincidence, a construction edge or duplicate segment. Select the shaded region and preview the solid.','An edit breaks a later feature.','Find the earliest warning in the history. Repair its references to the intended plane, sketch or axis, then rebuild the remaining operations.'],
 ['Blender','The imported part is enormous or tiny.','STL carries no reliable unit declaration. Compare the imported dimensions with 96 × 56 × 6 mm. If one file unit became one meter, set the import scale to 0.001 and verify again.','Round openings look faceted.','Inspect the actual edges in Edit Mode. Smoothing changes shading only. If the silhouette is coarse, regenerate the mesh with smaller chord error from the original solid.']
];
function troubleshooting(){
 return fixes.map(([tool,q,a,r,b])=>`<details class="ws-support"><summary>${tool} troubleshooting</summary><h3>${q}</h3><p>${a}</p><h3>${r}</h3><p>${b}</p></details>`).join('');
}
function desktop(){
 return `<h2>One part, from outline to solid</h2><p>Allow 45–75 minutes. Start with ${learn(3)} and ${learn(4)}. Use the starter files first and save changes under another name. Reference models are for study only.</p>
 ${reference()}<h2>01 · Place four circles in LibreCAD</h2>
 <div class="actions">${file('plate-start.dxf','Starter DXF')}${file('plate-complete.dxf','Dimensioned DXF')}</div>
 <ol><li>Open the starter drawing. Measure the lower edge. It should be 96 mm. In Layer List choose HOLES.</li><li>In the command line enter <code>circle</code>. Enter <code>12,12</code> for the center, then <code>4</code> for the radius.</li><li>Repeat at <code>84,12</code>, <code>84,44</code> and <code>12,44</code>. End the command. Check that the horizontal pitch is 72 mm and the vertical pitch is 32 mm.</li></ol>
 <div class="ws-pair">${photo('librecad-center','LibreCAD 2.2.0.2 · First circle on the HOLES layer. The command history shows center and radius.')}${photo('librecad-pattern','LibreCAD 2.2.0.2 · Four equal circles, measured from the red origin.')}</div>
 <p><a href="https://docs.librecad.org/en/latest/ref/fundamentals.html">LibreCAD coordinate reference ↗</a></p>
 <h2>02 · Add thickness and cut the holes in FreeCAD</h2>
 <div class="actions">${file('plate-start.FCStd','Starter FCStd')}${file('plate-complete.FCStd','Completed FCStd')}${file('plate-complete.step','Reference STEP')}${file('plate-complete.stl','Reference STL')}</div>
 <ol><li>Open the starter and expand Body. Double-click Pad to inspect the 6 mm length. Accept the preview. To build from scratch, sketch a 96 × 56 rectangle on XY with the lower-left corner at the origin, then pad it 6 mm.</li>
 <li>Create a sketch on the top face. Use the table above to locate four centers relative to the lower-left corner. Constrain the first diameter to 8 mm and the other three equal to it. Link far positions to width or depth minus the inset.</li>
 <li>Close the sketch, choose Pocket and select Through all. Turn the solid over and check the four openings. Save your own version.</li>
 <li>In the completed file, edit the Outline width from 96 to 120 mm. Recompute. The two right centers should move from X = 84 to 108. If they stay put, inspect the expressions that locate those holes.</li></ol>
 <div class="ws-pair">${photo('freecad-pad','FreeCAD 1.0.0 · Pad defines the plate thickness.')}${photo('freecad-pocket','FreeCAD 1.0.0 · Through all removes material across the entire plate.')}</div>
 <h2>03 · Check the handoff</h2><p>Open the STEP solid in a second CAD application such as Fusion. Import the STL mesh into Blender. Compare the outside dimensions and count the openings in each. Save a screenshot of the measured width and describe which file you would use for the next design edit.</p>
 ${troubleshooting()}`;
}
const routes={drills:'Drawing challenges',desktop:'Desktop walkthrough',placement:'Placement test',fits:'Clearance calculator'};
function open(route,layout,download,exportDxf){
 if(!Object.hasOwn(routes,route))route='drills';
 layout(`<div class="workshop"><p class="eyebrow">PRACTICE WORKSHOP · FREE</p><h1>${routes[route]}</h1><nav aria-label="Practice tools">${Object.keys(routes).map(r=>`<a href="#/workshop/${r}" ${route===r?'aria-current="page"':''}>${routes[r]}</a>`).join('')}</nav><section id="practiceHost"></section></div>`,routes[route]);
 const host=document.getElementById('practiceHost');
 if(route==='placement')placement(host);
 if(route==='drills')exercises(host,download,exportDxf);
 if(route==='fits')clearance(host);
 if(route==='desktop'){host.innerHTML=desktop();window.CAD_VIEW.mount(host.querySelector('svg'))}
}
window.CAD_WORKSHOP={open,metadata,lessonExtra,drills,grade,stages,minutes,prereqs,drawing,fixes};
})();
