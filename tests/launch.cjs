const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const read=path=>require('node:fs').readFileSync(path,'utf8');
test('all instructional pages have canonical addresses, directory links and usable content',()=>{
 const urls=[...read('vercel-output/sitemap.xml').matchAll(/<loc>https:\/\/cad-to-career.vercel.app(\/(?:learn|projects)\/[^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.equal(new Set(urls).size,70);
 const directory=read('vercel-output/courses.html');
 for(const path of urls){
  const html=read('vercel-output'+path+'.html');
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
