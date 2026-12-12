const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const read=path=>require('node:fs').readFileSync(path,'utf8');
test('all instructional pages have canonical addresses, directory links and usable content',()=>{
 const urls=[...read('vercel-output/sitemap.xml').matchAll(/<loc>https:\/\/cad-to-career.vercel.app(\/(?:learn|projects)\/[^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.equal(new Set(urls).size,53+5+18);
 const directory=read('vercel-output/courses.html');
 for(const path of urls){
  const html=read('vercel-output'+path+'.html');
  if(path.startsWith("/learn/")) assert.match(html,/About [0-9]+ min/);
  assert.ok(directory.includes('href="'+path+'"'));
  assert.ok(html.includes('rel="canonical" href="https://cad-to-career.vercel.app'+path+'"'));
  assert.match(html,/href="\/#\/(learn|projects)\//);
  assert.doesNotMatch(html,/undefined|\[object Object\]/);
 }
});
test('merge keeps separate edits and asks for conflicting drawing choices',()=>{
 const src=read('app.js'),ctx={validLessonId:()=>true,content:{lessons:Array(53)},practiceCatalog:[],confirm:()=>false,localStorage:{setItem(){}},activeStorageKey:'abc'};
 vm.runInNewContext(src.slice(src.indexOf('function cleanWorkspace'),src.indexOf('function meaningfulWorkspace'))+src.slice(src.indexOf('function mergeWorkspace'),src.indexOf('async function flushCloudSync')),ctx);
 const base=ctx.cleanWorkspace({}), left=ctx.cleanWorkspace({completed:[1],drafts:{1:'one'},lab:[{type:'circle',x:1,y:2,d:3}]}),right=ctx.cleanWorkspace({completed:[2],drafts:{2:'two'},lab:[{type:'circle',x:1,y:2,d:5}]});
 const merged=ctx.mergeWorkspace(base,left,right);
 assert.equal(merged.lab[0].d,5);
 assert.equal(merged.completed.length,2);
 assert.equal(merged.drafts[1],'one');assert.equal(merged.drafts[2],'two');
 ctx.confirm=()=>true;assert.equal(ctx.mergeWorkspace(base,left,right).lab[0].d,3);
});
test('nameplate practice checks dimensions and exports four edges and holes in millimeters',()=>{
 const s=read('app.js'),ctx={};
 vm.runInNewContext(s.slice(s.indexOf('function exportDxf'),s.indexOf('function lab()')),ctx);
 const drawing=[{type:'rect',x:0,y:0,w:160,h:55}];
 for(const x of [12,148])for(const y of [12,43])drawing.push({type:'circle',x,y,d:5});
 assert.equal(ctx.practiceFit(drawing,160,55,5,12).length,0);
 const out=ctx.exportDxf(drawing);
 assert.equal(out.match(/LINE/g).length,4);assert.equal(out.match(/CIRCLE/g).length,4);
 assert.ok(out.includes('$INSUNITS\r\n70\r\n4'));
 drawing[1].d=6;assert.ok(ctx.practiceFit(drawing,160,55,5,12).length);
});
