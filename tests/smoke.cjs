const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync("data.js","utf8");
const sandbox={window:{}};
vm.runInNewContext(source,sandbox,{timeout:2000});
const d=sandbox.window.CAD_CONTENT;
assert.equal(d.lessons.length,20,"20 lessons required");
assert.equal(d.projects.length,5,"5 projects required");
assert.equal(new Set(d.lessons.map(l=>l.slug)).size,20,"lesson URLs unique");
assert.equal(d.lessons.reduce((sum,l)=>sum+l.quiz.length,0),60,"60 assessment items");
for(const lesson of d.lessons){
 assert.ok(lesson.body.length>=100,"explanations required: "+lesson.id);
 assert.ok(lesson.practice.length>=30,"exercise required: "+lesson.id);
 for(const q of lesson.quiz){
  assert.equal(q.options.length,3);
  assert.ok(["A","B","C"].includes(q.answer),"correct answer required");
  assert.ok(q.options.every(opt=>typeof opt==="string" && opt.trim().length>0),"nonempty quiz options");
 }
}
for(const p of d.projects){assert.ok(p.brief.length>80);assert.ok(p.evidence.length>30)}
for(const file of ["app.js","data.js"]){new Function(fs.readFileSync(file,"utf8"))}
const html=fs.readFileSync("index.html","utf8");
assert.ok(html.includes("data.js")&&html.includes("app.js")&&html.includes("styles.css"));
const app=fs.readFileSync("app.js","utf8");
assert.ok(app.includes("gradeProject1(")&&app.includes("source:\"local-draft-only\""));
assert.ok(app.includes("CERTIFICATE NOT YET ISSUED"),"Certificate screen must describe its unissued state");
assert.ok(app.includes("lab:[]"),"No pre-earned geometry");
// Keep public authentication links pinned to the production site, not localhost or preview origins.
const cloud=fs.readFileSync("cloud.js","utf8");
new Function(cloud);
assert.match(cloud,/const redirect=encodeURIComponent\("https:\/\/cad-to-career\.vercel\.app\/"\)/,"Signup must use the production return URL");
assert.ok(cloud.includes('"/auth/v1/recover?redirect_to="+encodeURIComponent("https://cad-to-career.vercel.app/")'),"Password recovery must use the production return URL");
assert.ok(!cloud.includes('encodeURIComponent(location.origin+"/")'),"Auth links must not use unpredictable preview origins");
assert.ok(app.includes("Email delivery is temporarily limited."),"Show a usable message when public email is rate limited");
// Additional projects are practice only: never increase the five assessed projects.
const practiceSandbox={window:{}};
vm.runInNewContext(fs.readFileSync("practice-projects.js","utf8"),practiceSandbox,{timeout:2000});
const additional=practiceSandbox.window.CAD_PRACTICE_PROJECTS;
assert.equal(additional.length,18,"18 extra practice projects must be included");
assert.equal(new Set(additional.map(p=>p.slug)).size,18,"extra project routes must be unique");
for(const p of additional){
 assert.match(p.slug,/^[a-z0-9-]+$/,"URL-safe project slug");
 assert.ok(p.title.length>10 && p.brief.length>100,"Each project needs a substantial brief: "+p.slug);
 for(const key of ["steps","specs","deliverables","checks"]){
  assert.ok(Array.isArray(p[key]) && p[key].length>=4 && p[key].every(v=>v.length>20),"Incomplete "+key+" for "+p.slug);
 }
}
assert.ok(html.includes('src="/practice-projects.js"'),"App loads extra project data before app.js");
assert.ok(app.includes("function practiceProject(slug)"),"Practice project detail screen present");
assert.ok(app.includes("practiceProjects:d.practiceProjects"),"Practice progress survives backup restore");
assert.ok(app.includes("v.practiceProjects[p.slug]"),"Practice progress is included in cloud-safe workspace");
assert.ok(app.includes("Self-check complete"),"Practice milestones must be labeled as self-review");
const build=fs.readFileSync("scripts/build-public.mjs","utf8");
const offline=fs.readFileSync("sw.js","utf8");
assert.ok(build.includes("'practice-projects.js'"),"Deploy extra project data");
assert.ok(offline.includes("'/practice-projects.js'"),"Cache extra project data for offline use");
// The assistant works for guests and offline visitors without exposing model keys.
const tutor=fs.readFileSync("src/Tutor.tsx","utf8");
const assistant=fs.readFileSync("assistant.js","utf8");
new Function(assistant);
assert.ok(html.includes('src="/assistant.js"'),"Assistant loaded on every app page");
assert.ok(html.indexOf('src="/app.js"')<html.indexOf('src="/assistant.js"'),"Tutor loads after app navigation");
assert.ok(assistant.includes("guidedReply(question)"),"Local guide provides fallback answers");
assert.ok(tutor.includes('<dialog ')&&tutor.includes('aria-labelledby="cad-help-heading"'),"Help panel is labeled for accessibility");
assert.ok(assistant.includes("CAD_ASSISTANT={open:"),"Navigation helper can be opened programmatically");
assert.ok(assistant.includes('window.CAD_CLOUD.askTutor'),"Model requests use the signed-in Supabase client");
assert.ok(cloud.includes('"/functions/v1/cad-help"'),"Cloud client knows tutor route");
assert.ok(!assistant.includes("sk-proj-")&&!assistant.includes("OPENAI_API_KEY"),"No private model credentials in browser");
const edge=fs.readFileSync("supabase/functions/cad-help/index.ts","utf8");
new Function(edge);
assert.ok(edge.includes('Deno.env.get("OPENAI_API_KEY")'),"AI credential only read on backend");
assert.ok(edge.includes("claim_cad_help_quota"),"Tutor applies durable server usage quotas");
assert.ok(edge.includes("email_confirmed_at"),"Tutor requires a verified account");
assert.ok(edge.includes("max_output_tokens:450"),"Tutor caps model output");
assert.ok(fs.readFileSync("src/study.css","utf8").includes(".cad-help-panel"),"Tutor layout styled");
assert.ok(build.includes("'assistant.js'"),"Tutor included in production build");
assert.ok(offline.includes("'/assistant.js'"),"Tutor available offline");
assert.ok(fs.readFileSync("privacy.html","utf8").includes("Optional AI learning assistant"),"AI privacy disclosure present");
// Do not allow a fallback lesson answer to be mistaken for a provider answer.
assert.ok(tutor.includes('Live AI tutor'),"Model replies are labeled as live AI");
assert.ok(tutor.includes('Course guide · local'),"Fallback replies are clearly labeled local");
assert.ok(assistant.includes('response?.source==="model"'),"Only the model source can earn the live AI label");
assert.ok(assistant.includes('function navigationIntent('),"App navigation remains free and local");
assert.ok(assistant.includes('aiRetryAfter'),"Recoverable tutor failures use timed retries");
assert.ok(assistant.includes('ai_key_missing'),"Missing model key has a useful user-facing status");
assert.ok(cloud.includes('error.code=typeof parsed?.code'),"Safe error identifiers propagate to the UI");
assert.ok(edge.includes('ai_key_missing'),"The backend distinguishes missing provider credentials");
assert.ok(edge.includes('backend_not_configured'),"The backend distinguishes its own configuration failures");
assert.ok(edge.includes('provider_credential_rejected'),"Provider failures have a distinct status code");
console.log("PASS: curriculum, project briefs, entrypoint, JavaScript syntax, integrity checks");

