const test=require('node:test'), assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'), {runInNewContext}=require('node:vm');
const window={};
for(const file of ['data','expanded-curriculum','lesson-guides','drawing-view','workshop','practice-feedback','graduation','reviews']){
 runInNewContext(readFileSync(file+'.js','utf8'),{window});
}
const {CAD_WORKSHOP:w,CAD_CONTENT:content,CAD_VIEW:view}=window;
test('all lessons have time, prerequisite order and question-specific explanations',()=>{
 assert.equal(w.minutes.length,content.lessons.length);
 assert.equal(w.prereqs.length,content.lessons.length);
 let count=0;
 for(const l of content.lessons){
   assert.ok(w.minutes[l.id-1]>0);
   assert.ok(w.prereqs[l.id-1].every(i=>i>0&&i<l.id));
   assert.doesNotMatch(w.metadata(l.id),/undefined|NaN/);
   for(const q of l.quiz){
     assert.ok(window.CAD_PRACTICE_WHY[q.question]?.length>25,q.question);
     count++;
   }
 }
 assert.equal(count,159);
 assert.equal(w.stages.length,9);
 for(const [,id,,options,key,why] of w.stages){
   assert.ok(content.lessons[id-1]&&options[key]&&why.length>15);
 }
});
test('every exercise grades in any order, catches duplicates and checks dimensional tolerance',()=>{
 assert.equal(w.drills.length,8);
 for(const [name,,,goal] of w.drills){
  assert.equal(w.grade(goal,goal.slice().reverse()).score,100);
  assert.ok(!w.grade(goal,goal.slice(1)).pass,name);
  assert.ok(!w.grade(goal,goal.concat(goal[0])).pass);
  assert.equal(w.grade(goal,[]).score,0);
  assert.doesNotMatch(w.drawing(goal),/NaN|undefined/);
  for(let i=0;i<goal.length;i++){
    for(const key of Object.keys(goal[i]).filter(k=>k!=='type')){
     const edge=key==='d' ? .15 : .25;
     const attempt=goal.map(p=>({...p}));
     attempt[i][key]+=edge;
     assert.ok(w.grade(goal,attempt).pass,name);
     attempt[i][key]+=.001;
     assert.ok(!w.grade(goal,attempt).pass,name);
    }
  }
 }
});
test('drawing camera fits off-sheet geometry without changing model coordinates',()=>{
 const shapes=[{type:'circle',x:-300,y:505,d:22},{type:'rect',x:90,y:-50,w:400,h:26}];
 const before=JSON.stringify(shapes);
 const [x,y,width,height]=view.frame(shapes);
 assert.ok(x<-291&&x+width>510&&y< -406&&y+height>160);
 assert.equal(before,JSON.stringify(shapes));
 assert.deepEqual([...view.frame([])],[0,0,180,130]);
});
test('printable portfolio escapes learner text and omits private fields',()=>{
 const project={projectNumber:2,summary:'<script>unsafe</script>',feedback:'PRIVATE',evidence_paths:['SECRET'],verification:{score:90,date:'2026-01-01',scope:'Edit test',label:'Approved'}};
 const html=window.CAD_PACKET.content('A & B',[project],null,'');
 assert.match(html,/A &amp; B/);
 assert.match(html,/&lt;script&gt;/);
 assert.match(html,/Skills demonstrated/);
 assert.match(html,/Accomplishment/);
 assert.doesNotMatch(html,/PRIVATE|SECRET|<script>|\/verify\?/);
 assert.equal(window.CAD_REVIEWS.criteria.reduce((sum,row)=>sum+row[1],0),100);
});
test('revoked and unrelated awards never expose the name or produce valid verification',async()=>{
 let handler,record={id:'12345678-1234-1234-1234-123456789012',program_code:'cad-foundations',revoked_at:null,public_name:'Student example',issued_at:'2026-01-01'};
 runInNewContext(readFileSync('supabase/functions/cad-verify/index.ts','utf8'),{Deno:{serve:h=>handler=h,env:{get:()=> 'test'}},Response,URL,fetch:()=>Response.json([record])});
 const check=async()=> (await handler(new Request('https://site.test/verify?id='+record.id))).json();
 assert.equal((await check()).valid,true);
 record.revoked_at='2026-01-02';
 assert.deepEqual(await check(),{valid:false,revoked:true});
 record.revoked_at=null;
 record.program_code='other';
 assert.deepEqual(await check(),{valid:false});
});
