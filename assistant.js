/* Navigation and practice use public course material. Live answers require sign-in.
   The React tutor owns the dialog, account changes and explicit memory controls. */
(function(){
"use strict";

const app=window.CAD_CONTENT||{lessons:[],projects:[]};
const practice=Array.isArray(window.CAD_PRACTICE_PROJECTS)?window.CAD_PRACTICE_PROJECTS:[];
const links=[
 {keys:/\b(sign ?in|log ?in|login)\b/i,route:"#/login",label:"Open sign in",text:"Use Sign in to access an existing account. A verified account can restore your lessons and drawings across devices."},
 {keys:/\b(register|sign ?up|create (an? )?account)\b/i,route:"#/register",label:"Open registration",text:"Create a free account from the registration page. Email confirmation is required; public signup emails may be temporarily rate-limited until the sending provider is configured."},
 {keys:/\b(password|forgot|reset)\b/i,route:"#/forgot-password",label:"Reset password",text:"Choose Forgot password to request a reset email. The reset link should return to the public CAD to Career website."},
 {keys:/\b(cloud|sync|offline|save (my |the )?(work|progress)|backup|export progress)\b/i,route:"#/settings",label:"Open settings",text:"Signed-in lesson progress and CAD drawings save locally and synchronize to your private cloud workspace when connected. In Settings you can save online, download a backup, or sign out. Offline changes sync after reconnection; keep the app installed until Cloud saved appears."},
 {keys:/\b(certificate|credential|verified|certification)\b/i,route:"#/certificate",label:"View certificate requirements",text:"The free CAD Foundations certificate requires separately verified quizzes, practice confirmations, project evidence and authorized reviews. Completing extra practice projects does not grant verified credit. The credential is platform-issued, not an accredited license."},
 {keys:/\b(portfolio|submission|evidence|reviewer|submit a project)\b/i,route:"#/portfolio",label:"Open portfolio",text:"Your Portfolio shows assessed projects, submission evidence and review status. The five certification-track projects are separate from the self-reviewed challenges."},
 {keys:/\b(dashboard|progress|completed lesson)\b/i,route:"#/dashboard",label:"Open dashboard",text:"Your Dashboard displays lesson confirmations and quiz practice. Check your cloud status before switching devices."},
 {keys:/\b(project|challenge|build something|make something)\b/i,route:"#/projects",label:"Browse projects",text:"Browse five assessed portfolio projects and additional guided challenges, with CAD requirements, steps, deliverables and self-checks."},
 {keys:/\b(2d lab|cad lab|drawing tool|draw|geometry editor)\b/i,route:"#/lab/2d",label:"Open CAD drawing lab",text:"Use the 2D CAD Lab to draw rectangles and circles, enter measurements, edit geometry and export a drawing as SVG or JSON. The lab is not a full replacement for desktop CAD."},
 {keys:/\b(lesson|course|where (do|should) i start|start learning|beginner)\b/i,route:"#/courses",label:"Browse lessons",text:"Begin with the first CAD Foundations lesson, then work through the 53 lessons in order. Practice is free and works from a phone; desktop CAD is recommended for detailed modeling."}
];
function clean(s){return String(s||"").replace(/\s+/g," ").trim()}
function words(s){return clean(s).toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(w=>w.length>2&&!/^(what|when|where|how|the|and|for|with|can|does|from|about|help|find|show|want|need|make|this|that|please|project|lesson)$/.test(w))}
function matchContent(question){
 const raw=question.toLowerCase(),terms=words(question);
 if(!terms.length)return null;
 const items=[...app.lessons.map(l=>({kind:"lesson",title:l.title,detail:l.body||"",group:l.unit||"",route:"#/learn/"+l.slug})),
 ...app.projects.map(p=>({kind:"assessed project",title:p.title,detail:p.brief||"",group:(p.skills||[]).join(" "),route:"#/projects/"+p.id})),
 ...practice.map(p=>({kind:"practice project",title:p.title,detail:p.brief||"",group:p.track||"",route:"#/projects/practice/"+p.slug}))];
 const scored=items.map(item=>{
  const title=item.title.toLowerCase(),all=(title+" "+item.group).toLowerCase();
  const titleHits=terms.filter(t=>title.includes(t)).length;
  const hits=terms.filter(t=>all.includes(t)).length;
  const nameExact=raw.includes(title);
  return {item,score:(nameExact?20:0)+titleHits*3+hits};
 }).sort((a,b)=>b.score-a.score);
 const best=scored[0];
 if(!best||best.score<4||best.score<((scored[1]?.score||0)+2) && !raw.includes(best.item.title.toLowerCase()))return null;
 return {text:"I found "+best.item.kind+" “"+best.item.title+".” "+clean(best.item.detail).slice(0,440)+(best.item.detail.length>440?"…":""),label:"Open "+best.item.kind,route:best.item.route};
}
function guidedReply(question){
 const q=clean(question).toLowerCase();
 if(window.CAD_WORKSHOP){
   if(/\b(zoom|pan|pinch|lost my drawing|fit to screen)\b/.test(q))return {text:"Drag in the drawing to pan. Pinch with two fingers or use the wheel to zoom. Press 0 or tap Fit to see the whole drawing. In the lab you can also select a shape and tap Selection to inspect just that feature. Dimensions stay the same.",route:"#/lab/2d",label:"Try the controls"};
   if(/\b(placement|where (do|should) i start|test my skills|skip ahead)\b/.test(q))return {text:"Try nine quick questions to see which concepts to review. Your study plan includes examples and links. This practice does not change your official progress.",route:"#/workshop/placement",label:"Find my starting point"};
   if(/\b(starter files?|screenshots?|reference (files?|models?)|troubleshoot\w*|walkthrough)\b/.test(q))return {text:"Work through the 96 × 56 mm plate. Compare your circles in LibreCAD and your Pad and Pocket in FreeCAD. The desktop guide also covers Fusion and Blender import checks.",route:"#/workshop/desktop",label:"Open files and troubleshooting"};
   if(/\b(clearance|interference|limits of fit)\b/.test(q))return {text:"Subtract the largest shaft from the smallest hole to check worst-case clearance. A negative result means the allowed sizes can overlap. Check the other extreme before calling it a press fit.",route:"#/workshop/fits",label:"Compare limits"};
   if(/\b(challenges?|drawing exercises?|drills?)\b/.test(q))return {text:"Start with one rectangle and progress to an audio control panel. Enter your own dimensions, then check each feature against the target. You can save the result as a DXF.",route:"#/workshop/drills",label:"Start drawing"};
   if(/\b(interview|resume|résumé|career|jobs?)\b/.test(q))return {text:"Choose one of six paths. Use the sample brief to create an example you can measure and explain. Rehearse the interview question before opening the suggested answer.",route:"#/careers",label:"See career paths"};
 }
 if(!q)return {text:"Type a question or select an example below.",route:"#/courses",label:"Browse lessons"};
 if(/\b(units?|millimeters?|mm|inches?|convert|dimension|tolerance|datum)\b/.test(q)){
  const specific=matchContent(question);if(specific)return specific;
  return {text:"Start every drawing by setting units. Use a clear origin (datum), dimension sizes and locations, then verify tolerances. The course has examples for measurement and dimensioning.",route:"#/courses",label:"Find measurement lessons"};
 }
 const found=matchContent(question);if(found)return found;
 for(const link of links)if(link.keys.test(question))return {text:link.text,route:link.route,label:link.label};
 if(/\b(start|home|overview)\b/.test(q))return {text:"Home starts your learning path. Open Courses or the 2D Lab below. Progress takes you to your dashboard.",route:"#/",label:"Open overview"};
 return {text:"I can help locate lessons, projects, your dashboard, the CAD lab, certificates and account settings. Ask about a specific topic or use the shortcuts below. For open-ended explanations, sign in and use the AI tutor when it is configured.",route:"#/courses",label:"Browse CAD courses"};
}
function navigationIntent(question){
 return /^(?:where (?:is|are|can i|do i)|(?:show|open|find|navigate|go to|take me)\b|how (?:do|can) i (?:find|open|navigate|get to|go to))/.test(clean(question).toLowerCase());
}
function statusFor(error){
 if(error?.code==="ai_key_missing")return "The live AI is not connected yet. You can still use lessons, hints and practice here.";
 if(error?.code==="backend_not_configured")return "Tutor backend configuration is incomplete.";
 if(error?.code==="auth_unavailable"||error?.status===401)return "Your AI session could not be verified. Sign out and sign in again.";
 if(error?.code==="quota_unavailable")return "The tutor quota service is unavailable.";
 if(error?.code==="provider_credential_rejected")return "The live AI is temporarily unavailable. You can still use the course guide.";
 if(error?.code==="provider_quota_exceeded")return "The AI provider's usage or billing limit was reached. Course guidance remains available.";
 if(error?.code==="provider_request_failed")return "The AI provider returned a service error.";
 if(error?.status===429)return "Your AI question allowance was reached. You can still use the course guide.";
 if(error?.status===502)return "The model provider could not return a response.";
 if(error?.status===503)return "The live tutor is temporarily unavailable or not configured.";
 return "Live AI could not be reached. Check your connection or try again.";
}

let aiRetryAfter=0;
async function reply(question,context,history){
 const q=clean(question);
 const fallback=guidedReply(q);
 const local={...fallback,source:"guide"};
 if(!window.CAD_CLOUD?.currentUser?.()||!navigator.onLine||navigationIntent(q)||q.length<2)return local;
 if(Date.now()<aiRetryAfter)return {...local,status:"Live AI is temporarily unavailable. You can try again in a minute."};
 try{
   const response=await window.CAD_CLOUD.askTutor(q,context,history.slice(-4));
   if(response?.source==="model"&&typeof response.answer==="string"&&response.answer.trim()){
     return {source:"model",text:response.answer,route:fallback.route,label:fallback.label};
   }
   return {...local,status:"Live AI returned an incomplete reply. Try the course guide."};
 }catch(error){
   if([404,429,502,503].includes(error.status))aiRetryAfter=Date.now()+60000;
   return {...local,status:statusFor(error)};
 }
}
window.addEventListener("cad-auth-change",()=>{aiRetryAfter=0});
function launch(question){
 window.dispatchEvent(new CustomEvent("cad-tutor-open",{detail:question}));
}
window.CAD_ASSISTANT={open:()=>launch(),ask:q=>launch(q),reply,guidedReply};
})();
