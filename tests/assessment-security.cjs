const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');

const learner='11111111-1111-4111-8111-111111111111';
const reviewer='22222222-2222-4222-8222-222222222222';
const submissionId='33333333-3333-4333-8333-333333333333';
const fileId='44444444-4444-4444-8444-444444444444';
const validPath=`${learner}/${submissionId}/${fileId}-source.FCStd`;

function service(evidencePath=validPath,hasRole=true,cleared=true){
 let handler;const signed=[];
 const fetcher=async(input,init={})=>{
  const url=new URL(input);
  if(url.pathname==='/auth/v1/user')return Response.json({id:reviewer});
  if(url.pathname==='/rest/v1/reviewer_memberships')return Response.json(hasRole?[{role:'reviewer'}]:[]);
  if(url.pathname==='/rest/v1/evidence_scans')return Response.json([{cleared}]);
  if(url.pathname==='/rest/v1/project_submissions')return Response.json([{id:submissionId,user_id:learner,evidence_paths:[evidencePath]}]);
  if(url.pathname.startsWith('/storage/v1/object/sign/cad-submissions/')){
   signed.push({url:url.toString(),body:JSON.parse(init.body)});
   return Response.json({signedURL:'/object/sign/cad-submissions/'+validPath+'?token=synthetic-test-token'});
  }
  throw Error('Unexpected backend request');
 };
 vm.runInNewContext(fs.readFileSync('supabase/functions/cad-assess/index.ts','utf8'),{
  Deno:{env:{get:key=>key==='SUPABASE_URL'?'https://backend.test':'synthetic-key'},serve:fn=>handler=fn},
  fetch:fetcher,Response,URL,crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,console,
 });
 const request=(body,raw=false)=>handler(new Request('https://edge.test/cad-assess',{
  method:'POST',headers:{authorization:'Bearer synthetic-token','content-type':'application/json'},body:raw?body:JSON.stringify(body),
 }));
 return {request,signed};
}

test('review links only sign the exact owner, submission and generated filename',async()=>{
 const good=service();
 const result=await good.request({action:'review_file',submissionId,path:validPath});
 assert.equal(result.status,200);
 assert.equal(good.signed.length,1);
 assert.equal(good.signed[0].body.expiresIn,300);
 for(const path of [
  `${learner}/${submissionId}/../../${reviewer}/private.step`,
  `${learner}/${submissionId}/${fileId}-%2e%2e%2fsecret.step`,
  `${learner}/${submissionId}/${fileId}-file%252fsecret.step`,
  `${learner}/${reviewer}/${fileId}-source.step`,
  `${reviewer}/${submissionId}/${fileId}-source.step`,
  `${learner}/${submissionId}/${fileId}-folder\\file.step`,
  `${learner}/${submissionId}/model.step`,
 ]){
  const bad=service(path);
  assert.equal((await bad.request({action:'review_file',submissionId,path})).status,403,path);
  assert.equal(bad.signed.length,0,'invalid paths must not reach Storage');
 }
 const quarantined=service(validPath,true,false);
 assert.equal((await quarantined.request({action:'review_file',submissionId,path:validPath})).status,409);
 assert.equal(quarantined.signed.length,0);
 const outsider=service(validPath,false);
 assert.equal((await outsider.request({action:'review_file',submissionId,path:validPath})).status,403);
 assert.equal(outsider.signed.length,0);
});

test('malformed and oversized assessment bodies fail with bounded client errors',async()=>{
 const s=service();
 for(const body of ['{', '[]', 'null'])assert.equal((await s.request(body,true)).status,400);
 const oversized=JSON.stringify({action:'review_file',feedback:'x'.repeat(17000)});
 assert.equal((await s.request(oversized,true)).status,413);
 // Multibyte text is measured in bytes, even without a Content-Length header.
 assert.equal((await s.request({action:'review_file',feedback:'🙂'.repeat(5000)})).status,413);
 assert.equal(s.signed.length,0);
});

function assessmentFixture() {
  const store={quiz_results:[],exercise_confirmations:[],project_submissions:[],certificates:[]};
  const person={id:learner,email_confirmed_at:"2026-01-01T00:00:00Z"};
  const calls=[];
  let handler;
  async function fakeFetch(input,init={}) {
    const url=new URL(input);
    if(url.pathname==="/auth/v1/user")return Response.json(person);
    const name=url.pathname.slice("/rest/v1/".length);
    assert.ok(Object.hasOwn(store,name));
    if(init.method==="POST"){
      const record={id:webcrypto.randomUUID(),...JSON.parse(init.body)};
      assert.equal(record.user_id,learner);
      store[name].push(record);
      calls.push(name);
      return Response.json([record]);
    }
    assert.equal(url.searchParams.get("user_id"),"eq."+learner);
    if(name==="quiz_results")assert.equal(url.searchParams.get("assessment_version"),"eq.foundations-v2-private");
    return Response.json(store[name]);
  }
  vm.runInNewContext(fs.readFileSync("supabase/functions/cad-assess/index.ts","utf8"),{
    Deno:{env:{get:key=>key==="SUPABASE_URL"?"https://backend.test":"test"},serve:fn=>handler=fn},
    fetch:fakeFetch,Response,URL,crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,console
  });
  const send=body=>handler(new Request("https://edge.test/cad-assess",{
    method:"POST",headers:{authorization:"Bearer fixture","content-type":"application/json"},body:JSON.stringify(body)
  }));
  return {person,store,calls,send};
}

test("Project 1 recomputes dimensions, ignores claimed grades, and retains only measured evidence",async()=>{
  const {store,calls,send}=assessmentFixture();
  const rect={type:"rect",x:0,y:0,w:120,h:70};
  const holes=[[15,15],[105,15],[15,55],[105,55]].map(([x,y])=>({type:"circle",x,y,d:8}));
  const grade=shapes=>send({action:"project1",shapes,score:100,pass:true,verified:true,status:"approved"});
  for(const wrong of [
    [], [rect,...holes,holes[0]], [rect,holes[0],...holes.slice(0,3)],
    [{...rect,w:"120"},...holes], [{...rect,w:120.26},...holes],
    [rect,{...holes[0],d:8.16},...holes.slice(1)]
  ]) {
    const response=await grade(wrong);
    assert.equal(response.status,200);
    const result=await response.json();
    assert.equal(result.pass,false);
    assert.ok(result.score<100);
    assert.equal(result.evidenceSaved,false);
    assert.equal(calls.length,0);
  }
  const good=[{...rect,privateNote:"fixture"},...holes];
  const result=await (await grade(good)).json();
  assert.equal(result.pass,true);
  assert.equal(result.score,100);
  assert.equal(result.evidenceSaved,true);
  const record=store.project_submissions[0];
  assert.equal(record.project_id,1);
  assert.equal(record.score,100);
  const evidence=JSON.parse(record.submitted_notes);
  assert.deepEqual(JSON.parse(evidence.snapshot).shapes,[rect,...holes]);
  assert.match(evidence.sha256,/^[a-f0-9]{64}$/);
  const second=await (await grade(good)).json();
  assert.equal(second.submissionId,result.submissionId);
  assert.deepEqual(calls,["project_submissions"]);
});

test("certificate eligibility honors only official records, every project, the 85-point boundary and revocation",async()=>{
  const {person,store,calls,send}=assessmentFixture();
  const lessons=Array.from({length:20},(_,i)=>({lesson_id:i+1}));
  const quizzes=lessons.map(l=>({...l,score:100,passed:true}));
  const projects=Array.from({length:5},(_,i)=>({project_id:i+1,status:"approved",score:100}));
  const issue=()=>send({action:"issue_certificate",publicName:"Test graduate",quizzes,lessons,projects,eligible:true});
  assert.equal((await issue()).status,409);
  store.exercise_confirmations=lessons;
  store.quiz_results=quizzes.slice(1);
  store.project_submissions=projects.slice();
  assert.equal((await issue()).status,409);
  store.quiz_results=quizzes;
  store.exercise_confirmations=lessons.slice(1);
  assert.equal((await issue()).status,409);
  store.exercise_confirmations=lessons;
  for(let i=0;i<5;i++){
    store.project_submissions=projects.filter((_,j)=>j!==i);
    assert.equal((await issue()).status,409);
  }
  store.project_submissions=projects;
  projects[4].score=84;
  assert.equal((await issue()).status,409);
  projects[4].score=85;
  person.email_confirmed_at=null;
  assert.equal((await issue()).status,403);
  assert.deepEqual(calls,[]);
  person.email_confirmed_at="2026-01-01T00:00:00Z";
  assert.equal((await (await issue()).json()).issued,true);
  assert.equal((await (await issue()).json()).issued,false);
  store.certificates[0].revoked_at="2026-01-02T00:00:00Z";
  assert.equal((await issue()).status,409);
  assert.deepEqual(calls,["certificates"]);
});
