/* Drawing navigation is view-only. The model, undo stack and exported files are independent. */
(function(){
 'use strict';
 const clamp=(n,low,high)=>Math.min(high,Math.max(low,n));
 function bounds(shapes){
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
   for(const s of shapes){
     const r=s.type==='circle'?s.d/2:0;
     left=Math.min(left,20+s.x-r);right=Math.max(right,20+s.x+(r||s.w));
     top=Math.min(top,110-s.y-(r||s.h));bottom=Math.max(bottom,110-s.y+r);
   }
   if(!Number.isFinite(left))return [0,0,180,130];
   const pad=Math.max(1.5,Math.max(right-left,bottom-top)*.085);
   return [left-pad,top-pad,right-left+2*pad,bottom-top+2*pad];
 }
 function encompass(box,ratio){
   const [x,y,w,h]=box, width=Math.max(w,h*ratio),height=width/ratio;
   return [x+(w-width)/2,y+(h-height)/2,width,height];
 }
 function frame(shapes){
   const [x,y,w,h]=bounds(shapes);
   if(x>=0&&y>=0&&x+w<=180&&y+h<=130)return [0,0,180,130];
   return encompass([x,y,w,h],180/130);
 }
 function mount(svg,options={}){
   const initial=svg.getAttribute('viewBox').split(/[ ,]+/).map(Number);
   const base=initial[2],ratio=base/initial[3];
   const camera=options.camera||{};
   let box=camera.box||initial;
   const panel=document.createElement('div');
   panel.className='view-tools';panel.setAttribute('role','group');
   panel.setAttribute('aria-label','Drawing view');
   panel.innerHTML='<button type="button" data-view="out" aria-label="Zoom out">−</button><output aria-label="Zoom level"></output><button type="button" data-view="in" aria-label="Zoom in">+</button><button type="button" data-view="fit" title="Fit entire drawing (0)">Fit</button>'+
    (options.selection?'<button type="button" data-view="selection" title="Zoom to selected shape">Selection</button>':'')+
    '<button type="button" data-view="home" title="Reset zoom and position">Reset</button>';
   svg.before(panel);
   svg.classList.add('view-surface');
   svg.setAttribute('tabindex','0');
   svg.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown ArrowLeft ArrowRight + - 0');
   const help=document.createElement('p');
   help.className='view-hint';
   help.textContent='Drag to pan · Pinch or scroll to zoom · Arrow keys move the view · + / − zoom · 0 fits all';
   help.id='view-keys-'+svg.id;svg.setAttribute('aria-describedby',help.id);svg.after(help);
   const output=panel.querySelector('output');
   function update(next){
     if(!next.every(Number.isFinite)||next[2]<=0||next[3]<=0)return;
     box=next;
     camera.box=box;
     svg.setAttribute('viewBox',box.join(' '));
     const pct=100*base/box[2];
     output.textContent=(pct<10?pct.toFixed(1):Math.round(pct))+'%';
   }
   function fit(){update(encompass(options.fit?.()||initial,ratio))}
   function reset(){update(options.home?.()||initial)}
   function zoom(factor,from,to=from){
     // Map viewport pixels to the current drawing coordinate system, including letterboxing.
     const matrix=svg.getScreenCTM();
     if(!matrix||!matrix.a||!matrix.d)return;
     const [x,y,w,h]=box;
     const a=from?(from.x-matrix.e)/matrix.a:x+w/2;
     const b=from?(from.y-matrix.f)/matrix.d:y+h/2;
     const dx=from?(to.x-from.x)/matrix.a:0,dy=from?(to.y-from.y)/matrix.d:0;
     const next=clamp(w/factor,base/64,base*256),r=next/w;
     update([a-(a-x+dx)*r,b-(b-y+dy)*r,next,h*r]);
   }
   panel.addEventListener('click',event=>{
     const action=event.target.dataset.view;
     if(action==='fit')fit();
     if(action==='home')reset();
     if(action==='in'||action==='out')zoom(action==='in'?1.4:1/1.4);
     if(action==='selection'){
       const region=options.selection();
       if(region)update(encompass(region,ratio));
     }
   });
   svg.addEventListener('keydown',e=>{
     if(e.altKey||e.ctrlKey||e.metaKey)return;
     const [x,y,w,h]=box,step=e.shiftKey ? .35 : .1;
     const key=e.key;
     if(key==='0')fit();
     else if(['+','=','-','_'].includes(key))zoom(key==='-'||key==='_'?1/1.25:1.25);
     else if(key.startsWith('Arrow'))update([x+step*w*((key==='ArrowRight')-(key==='ArrowLeft')),y+step*h*((key==='ArrowDown')-(key==='ArrowUp')),w,h]);
     else return;
     e.preventDefault();
   });
   svg.addEventListener('wheel',e=>{
     if(!e.deltaY)return;
     e.preventDefault();
     const units=e.deltaMode===1?16:e.deltaMode===2?svg.clientHeight:1;
     zoom(Math.exp(clamp(-e.deltaY*units*(e.ctrlKey ? .008 : .002),-.6,.6)),{x:e.clientX,y:e.clientY});
   },{passive:false});
   const pointers=new Map();
   let start,dragged=false;
   const point=e=>({x:e.clientX,y:e.clientY});
   function gesture(){
     const [a,b]=pointers.values();
     return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:1};
   }
   svg.addEventListener('pointerdown',e=>{
     if(e.button!==0&&e.button!==1)return;
     if(e.button===1)e.preventDefault();
     if(!pointers.size){start=point(e);dragged=false}
     pointers.set(e.pointerId,point(e));
     // Capture on the actual hit target so a tap can still select a shape.
     e.target.setPointerCapture?.(e.pointerId);
     if(pointers.size>1)dragged=true;
   });
   svg.addEventListener('pointermove',e=>{
     if(!pointers.has(e.pointerId))return;
     const before=gesture(),p=point(e);
     if(!dragged&&Math.hypot(p.x-start.x,p.y-start.y)<5)return;
     dragged=true;svg.classList.add('is-panning');
     pointers.set(e.pointerId,p);
     const after=gesture();
     zoom(after.d/before.d,before,after);
   });
   function release(e){
     pointers.delete(e.pointerId);
     if(!pointers.size)svg.classList.remove('is-panning');
   }
   for(const name of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(name,release);
   svg.addEventListener('click',e=>{if(dragged&&e.detail){e.stopImmediatePropagation();e.preventDefault()}},true);
   update(box);
   return {fit,reset};
 }
 window.CAD_VIEW={bounds,frame,mount};
 // Static lesson pages keep their drawing and dimension table when scripts are disabled.
 if(typeof document!=='undefined'&&document.querySelector){
   const sheet=document.querySelector('main[itemscope] #lessonSheet');
   if(sheet)mount(sheet);
 }
})();
