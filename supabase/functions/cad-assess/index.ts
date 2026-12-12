// CAD to Career trusted assessment service. Deploy with verify_jwt=true.
// Service key stays only in Supabase Edge Function environment.
const BASE=Deno.env.get("SUPABASE_URL")||"";
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const ASSESSMENT_VERSION="foundations-v2-private";
function cors(req){
 const origin=req.headers.get("origin")||"";
 const allowed=origin==="https://cad-to-career.vercel.app"||/^https:\/\/cad-to-career-[a-z0-9-]+\.vercel\.app$/.test(origin)||/^http:\/\/localhost:\d+$/.test(origin);
 return {"Access-Control-Allow-Origin":allowed?origin:"https://cad-to-career.vercel.app","Vary":"Origin","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
}
function response(req,data,status=200){return new Response(JSON.stringify(data),{status,headers:cors(req)})}
function uid(value){return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value||"")}
function validEvidencePath(path,userId,submissionId){
 if(typeof path!=="string"||path.length>500||!uid(userId)||!uid(submissionId))return false;
 const parts=path.split("/");
 return parts.length===3&&parts[0]===userId&&parts[1]===submissionId&&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[a-z0-9._-]{1,100}$/i.test(parts[2]);
}
async function requestBody(req){
 if(Number(req.headers.get("content-length")||0)>16384)throw Error("Request too large");
 if(!req.body)throw Error("Invalid request body");
 const reader=req.body.getReader();let size=0;const chunks=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;
  if(size>16384){await reader.cancel();throw Error("Request too large")}chunks.push(value);
 }
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
 try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}catch(_){throw Error("Invalid request body")}
}
async function database(table,query="",method="GET",body,preference="return=representation"){
 const headers={"apikey":SERVICE,"Authorization":"Bearer "+SERVICE,"Content-Type":"application/json"};
 if(method!=="GET")headers["Prefer"]=preference;
 const r=await fetch(BASE+"/rest/v1/"+table+query,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const raw=await r.text();let payload;try{payload=raw?JSON.parse(raw):null}catch(_){payload=raw}
 if(!r.ok){console.error("Database operation failed",r.status,table);throw Error("Database request failed")}
 return payload;
}
async function authenticatedUser(req){
 const auth=req.headers.get("authorization")||"";
 if(!auth.startsWith("Bearer "))throw Error("Sign in required");
 const token=auth.slice(7);
 const r=await fetch(BASE+"/auth/v1/user",{headers:{"apikey":SERVICE,"Authorization":"Bearer "+token}});
 if(!r.ok)throw Error("Invalid or expired session");
 const user=await r.json();if(!uid(user.id))throw Error("Invalid account");
 return user;
}
function evaluatePlate(shapes){
 const lines=[],tol=(a,b,t)=>typeof a==="number"&&Number.isFinite(a)&&Math.abs(a-b)<=t+1e-9;
 if(!Array.isArray(shapes)||shapes.length!==5)return {pass:false,score:0,feedback:["Exactly one rectangle and four circles are required."]};
 const rs=shapes.filter(s=>s&&s.type==="rect"),cs=shapes.filter(s=>s&&s.type==="circle");
 if(rs.length!==1||cs.length!==4)return {pass:false,score:0,feedback:["Drawing must contain exactly one rectangle and four circles."]};
 let score=0;
 const r=rs[0];
 if(tol(r.x,0,.25)&&tol(r.y,0,.25)&&tol(r.w,120,.25)&&tol(r.h,70,.25)){score+=20;lines.push("Plate geometry correct.")}
 else lines.push("Plate must be 120 × 70 mm with lower-left at (0,0), within ±0.25 mm.");
 const expected=[[15,15],[105,15],[15,55],[105,55]],used=new Set();
 for(const [x,y] of expected){
  const j=cs.findIndex((c,i)=>!used.has(i)&&tol(c.x,x,.25)&&tol(c.y,y,.25)&&tol(c.d,8,.15));
  if(j<0)lines.push("Missing or incorrect Ø8 mm hole at ("+x+","+y+").");
  else{used.add(j);score+=20}
 }
 return {score,pass:score===100,feedback:lines};
}
// Store only measured geometry, never learner-supplied IDs or arbitrary metadata.
async function geometryEvidence(shapes){
 const sanitized=shapes.map(s=>s.type==="rect"?{type:"rect",x:s.x,y:s.y,w:s.w,h:s.h}:{type:"circle",x:s.x,y:s.y,d:s.d});
 const snapshot=JSON.stringify({format:"cad-plate-v1",units:"mm",shapes:sanitized});
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(snapshot));
 const sha256=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("");
 return JSON.stringify({kind:"geometry-evidence-v1",validator:ASSESSMENT_VERSION,snapshot,sha256});
}
async function projectStatus(userId){
 const id=encodeURIComponent(userId);
 const [quizzes,lessons,projects,certificates]=await Promise.all([
  database("quiz_results","?user_id=eq."+id+"&assessment_version=eq."+ASSESSMENT_VERSION+"&select=lesson_id,score,passed,taken_at"),
  database("exercise_confirmations","?user_id=eq."+id+"&select=lesson_id,confirmed_at"),
  database("project_submissions","?user_id=eq."+id+"&select=id,project_id,status,score,submitted_at,reviewed_at&order=submitted_at.desc"),
  database("certificates","?user_id=eq."+id+"&select=id,program_code,issued_at,revoked_at,public_name")
 ]);
 return {quizzes,lessons,projects,certificates};
}
async function reviewerRole(userId){
 const rs=await database("reviewer_memberships","?user_id=eq."+encodeURIComponent(userId)+"&select=role");
 return rs?.[0]?.role||null;
}
async function projectReview(req,user,body){
 const role=await reviewerRole(user.id);
 if(!role)return response(req,{error:"Reviewer access required."},403);
 if(body.action==="review_queue"){
  const offset=Number.isSafeInteger(body.offset)&&body.offset>=0?body.offset:0;
  const historyOffset=Number.isSafeInteger(body.historyOffset)&&body.historyOffset>=0?body.historyOffset:0;
  const workload=await database("rpc/cad_review_workload","","POST",{});
  const history=await database("project_reviews","?select=submission_id,verdict,score,feedback,rubric,reviewed_at,project_submissions!inner(project_id,submitted_at)&order=reviewed_at.desc,id.desc&limit=21&offset="+historyOffset);
  const pending=await database("project_submissions","?status=eq.needs_review&project_id=gt.1&select=id,project_id,user_id,submitted_notes,evidence_paths,submitted_at&order=submitted_at.asc,id.asc&limit=20&offset="+offset);
  const scans=pending.length?await database("evidence_scans","?submission_id=in.("+pending.map(row=>row.id).join(",")+")&select=submission_id,cleared"):[];
  const results=new Map(scans.map(x=>[x.submission_id,x.cleared]));
  return response(req,{role,workload,history:history.slice(0,20),moreHistory:history.length>20,pending:pending.map(row=>({...row,clearance:results.get(row.id)===true?"cleared":results.has(row.id)?"blocked":"pending"}))});
 }
 if(body.action!=="review")return response(req,{error:"Unsupported reviewer action"},400);
 const id=String(body.submissionId||"");
 const verdict=String(body.verdict||""),points=body.points;
 const feedback=typeof body.feedback==="string"?body.feedback.trim():"";
 if(/\[[^\]]+\]/.test(feedback))return response(req,{error:"Replace the template placeholders before recording your decision."},400);
 if(!uid(id)||!["approved","changes_requested","rejected"].includes(verdict)||!Array.isArray(points)||points.length!==4||
   points.some((n,i)=>!Number.isInteger(n)||n<0||n>[40,25,20,15][i])||feedback.length<12||feedback.length>2500)
   return response(req,{error:"Complete the four scoring criteria and add specific feedback."},400);
 const result=await database("rpc/cad_score_review","","POST",{
  p_submission_id:id,p_reviewer_id:user.id,p_verdict:verdict,p_feedback:feedback,p_points:points
 });
 return response(req,{ok:true,id,verdict:result.verdict,score:result.score});
}
async function signedReviewEvidence(req,user,body){
 const role=await reviewerRole(user.id);
 if(!role)return response(req,{error:"Reviewer access required"},403);
 const id=String(body.submissionId||""),path=String(body.path||"");
 if(!uid(id)||path.length>500)return response(req,{error:"Invalid file request"},400);
 const entries=await database("project_submissions","?id=eq."+id+"&select=id,user_id,evidence_paths");
 const submission=entries?.[0];
 if(!submission||!Array.isArray(submission.evidence_paths)||!submission.evidence_paths.includes(path)||!validEvidencePath(path,submission.user_id,submission.id))
   return response(req,{error:"File does not belong to this submission"},403);
 const scans=await database("evidence_scans","?submission_id=eq."+id+"&select=cleared");
 if(scans[0]?.cleared!==true)return response(req,{error:"Evidence is quarantined pending clearance."},409);
 const signed=await fetch(BASE+"/storage/v1/object/sign/cad-submissions/"+path.split("/").map(encodeURIComponent).join("/"),{
  method:"POST",headers:{"apikey":SERVICE,"Authorization":"Bearer "+SERVICE,"Content-Type":"application/json"},
  body:JSON.stringify({expiresIn:300})
 });
 if(!signed.ok)return response(req,{error:"Could not open evidence"},503);
 const result=await signed.json();
 const location=String(result.signedURL||result.signedUrl||"");
 if(!location)return response(req,{error:"No signed URL returned"},503);
 const absolute=new URL(location.startsWith("/storage/v1/")?BASE+location:location.startsWith("/")?BASE+"/storage/v1"+location:location);
 if(absolute.origin!==new URL(BASE).origin||!absolute.pathname.startsWith("/storage/v1/object/sign/cad-submissions/"))return response(req,{error:"Invalid signed URL"},503);
 return response(req,{url:absolute.toString(),expiresIn:300});
}

async function issueCertificate(req,user,body){
 if(!user.email_confirmed_at)return response(req,{error:"Email verification is required."},403);
 const data=await projectStatus(user.id);
 const quizIds=new Set(data.quizzes.filter(x=>x.passed&&x.score>=80).map(x=>x.lesson_id));
 const lessonIds=new Set(data.lessons.map(x=>x.lesson_id));
 const approved=new Map();
 data.projects.filter(x=>x.status==="approved").forEach(x=>{
  const prev=approved.get(x.project_id);if(!prev||x.score>prev.score)approved.set(x.project_id,x);
 });
 if(quizIds.size<20||lessonIds.size<20||[1,2,3,4,5].some(i=>!approved.has(i))||approved.get(5).score<85)
  return response(req,{eligible:false,requirements:{verifiedQuizzes:quizIds.size,confirmedExercises:lessonIds.size,approvedProjects:approved.size,capstoneApproved:Boolean(approved.get(5)&&approved.get(5).score>=85)}},409);
 const name=String(body.publicName||"").trim();
 if(name.length<2||name.length>80)return response(req,{error:"Enter a certificate display name (2–80 characters)."},400);
 let existing=data.certificates.find(x=>x.program_code==="cad-foundations");
 if(existing?.revoked_at)return response(req,{error:"This credential was revoked. Contact the operator to request a review."},409);
 if(existing)return response(req,{certificate:existing,issued:false});
 const out=await database("certificates","","POST",{user_id:user.id,program_code:"cad-foundations",public_name:name});
 return response(req,{certificate:out?.[0],issued:true});
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(req)});
 if(req.method!=="POST")return response(req,{error:"POST required"},405);
 if(!BASE||!SERVICE)return response(req,{error:"Assessment service unavailable"},503);
 try{
  const user=await authenticatedUser(req);
  const body=await requestBody(req);
  if(!body||typeof body!=="object"||Array.isArray(body))return response(req,{error:"Invalid request"},400);
  switch(String(body.action||"")){
   case "status":return response(req,{status:await projectStatus(user.id),reviewer:await reviewerRole(user.id)});
   case "quiz_questions":{
    const lessonId=Number(body.lessonId);
    if(!Number.isInteger(lessonId)||lessonId<1||lessonId>20)
      return response(req,{error:"Invalid lesson"},400);
    const questions=await database("rpc/cad_list_private_quiz","","POST",{p_lesson_id:lessonId});
    if(!Array.isArray(questions)||questions.length!==3||questions.some(q=>q.correct_index!==undefined||q.answer!==undefined))
      return response(req,{error:"Official questions unavailable"},503);
    return response(req,{lessonId,assessmentVersion:ASSESSMENT_VERSION,questions});
   }
   case "quiz_submit":{
    const lessonId=Number(body.lessonId),responses=body.responses;
    if(!Number.isInteger(lessonId)||lessonId<1||lessonId>20||!Array.isArray(responses)||responses.length!==3)
      return response(req,{error:"Invalid quiz attempt"},400);
    if(responses.some(r=>!r||typeof r.key!=="string"||!/^L(0[1-9]|1[0-9]|20)-Q[1-3]$/.test(r.key)||
        !Number.isInteger(r.choice)||r.choice<0||r.choice>2))
      return response(req,{error:"Invalid answer format"},400);
    const r=await fetch(BASE+"/rest/v1/rpc/cad_grade_private_quiz",{
      method:"POST",headers:{"apikey":SERVICE,"Authorization":"Bearer "+SERVICE,"Content-Type":"application/json"},
      body:JSON.stringify({p_user_id:user.id,p_lesson_id:lessonId,p_responses:responses})
    });
    const raw=await r.text();let result;
    try{result=raw?JSON.parse(raw):null}catch(_){result=null}
    if(!r.ok){
      const code=String(result?.code||"");
      if(code==="P0001")return response(req,{error:"Five official quiz attempts are allowed per lesson within 24 hours. Try again later."},429);
      if(code==="22023")return response(req,{error:"Quiz submission is invalid or outdated. Reload the lesson and try again."},400);
      console.error("Private quiz grading failed",r.status,code);
      return response(req,{error:"Official assessment unavailable"},503);
    }
    return response(req,{score:result.score,passed:result.passed,verified:true,
      remainingToday:result.remainingToday});
   }
   case "quiz":return response(req,{error:"This legacy practice quiz is not an official assessment. Open the separate official quiz."},410);
   case "exercise":{
    const lessonId=Number(body.lessonId);
    if(!Number.isInteger(lessonId)||lessonId<1||lessonId>20)return response(req,{error:"Invalid lesson"},400);
    await database("exercise_confirmations","?on_conflict=user_id,lesson_id","POST",{user_id:user.id,lesson_id:lessonId},"resolution=merge-duplicates,return=representation");
    return response(req,{confirmed:true,lessonId});
   }
   case "project1":{
    const evaluation=evaluatePlate(body.shapes);
    if(evaluation.pass){
      const evidence=await geometryEvidence(body.shapes);
      // A prior legacy approval contains no drawing. Always store a new record
      // when its exact snapshot has not already been recorded for this account.
      const history=await database("project_submissions","?user_id=eq."+encodeURIComponent(user.id)+"&project_id=eq.1&status=eq.approved&select=id,submitted_notes&order=submitted_at.desc&limit=100");
      let record=history.find(item=>item.submitted_notes===evidence);
      if(!record){
       const rows=await database("project_submissions","","POST",{user_id:user.id,project_id:1,status:"approved",score:100,submitted_notes:evidence,evidence_paths:[]});
       record=rows?.[0];
      }
      if(!record?.id)throw Error("Geometry evidence was not saved");
      return response(req,{...evaluation,verified:true,submissionId:record.id,evidenceSaved:true});
    }
    return response(req,{...evaluation,verified:true,evidenceSaved:false});
   }
   case "review_queue":case "review":return await projectReview(req,user,body);
   case "review_file":return await signedReviewEvidence(req,user,body);
   case "issue_certificate":return await issueCertificate(req,user,body);
   default:return response(req,{error:"Unknown assessment action"},400);
  }
 }catch(error){
  const msg=String(error?.message||"");
  if(msg==="Request too large")return response(req,{error:"Assessment requests must be 16 KB or less."},413);
  if(msg==="Invalid request body")return response(req,{error:"Invalid request body."},400);
  if(/session|Sign in required|Invalid account/.test(msg))return response(req,{error:"Please sign in again."},401);
  console.error("Assessment error",msg);
  return response(req,{error:"Assessment could not be completed. Try again."},500);
 }
});

