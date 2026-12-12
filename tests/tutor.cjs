const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function fixture({verified=true,allow=true,key='fixture'}={}){
  let handler;
  const requests=[];
  const env={SUPABASE_URL:'https://backend.invalid',SUPABASE_SERVICE_ROLE_KEY:'private-fixture',OPENAI_API_KEY:key};
  vm.runInNewContext(fs.readFileSync('supabase/functions/cad-help/index.ts','utf8'),{
    Deno:{env:{get:n=>env[n]},serve:fn=>{handler=fn}},
    Response,AbortSignal,TextDecoder,Uint8Array,
    fetch:async(url,params)=>{
      if(url.endsWith('/auth/v1/user'))return Response.json({id:'a'.repeat(36),email_confirmed_at:verified?'confirmed':null});
      if(url.endsWith('/claim_cad_help_quota'))return Response.json(allow);
      assert.equal(url,'https://api.openai.com/v1/responses');
      requests.push(JSON.parse(params.body));
      return Response.json({output_text:'Try a construction line.'});
    }
  });
  const send=(extra={})=>handler(new Request('https://backend.invalid/functions/v1/cad-help',{
    method:'POST',headers:{origin:'https://cad-to-career.vercel.app',authorization:'Bearer fixture'},
    body:JSON.stringify({message:'What is a sketch?',...extra})
  }));
  return {send,requests};
}

test('tutor only sends bounded personalization as untrusted input and keeps the provider store option off',async()=>{
  const {send,requests}=fixture();
  const result=await send({
    context:{tutorName:'Nova',nickname:'T'.repeat(100),notes:['metric','shop','FreeCAD','S'.repeat(350),'excluded-note'],email:'excluded-data'},
    history:[{role:'user',content:'excluded-old'},...['one','two','three','four'].map(content=>({role:'user',content}))]
  });
  assert.equal(result.status,200);
  assert.equal((await result.json()).source,'model');
  assert.equal(requests.length,1);
  const {store,input}=requests[0];
  assert.equal(store,false);
  assert.equal(input.length,6);
  assert.equal(input[0].role,'developer');
  assert.doesNotMatch(input[0].content,/Nova|TTT/);
  assert.equal(input.at(-1).role,'user');
  const data=JSON.parse(input.at(-1).content.split('context): ')[1].split('\n\nQuestion: ')[0]);
  assert.deepEqual(data.learnerContext,{tutorName:'Nova',nickname:'T'.repeat(32),notes:['metric','shop','FreeCAD','S'.repeat(280)]});
  assert.doesNotMatch(JSON.stringify(input),/excluded|private-fixture/);
});
test('unverified, over-budget, unavailable and oversized requests never reach the model',async()=>{
  for(const [options,status,body] of [[{verified:false},401],[{allow:false},429],[{key:''},503],[{},400,{memo:'X'.repeat(26000)}]]){
    const {send,requests}=fixture(options);
    assert.equal((await send(body)).status,status);
    assert.equal(requests.length,0);
  }
});
