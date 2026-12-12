import {useCallback, useEffect, useRef, useState} from "react";
import type {TutorClient} from "./tutorMemory";

type Totals = {learners:number, quizPasses:number, geometry:number, reviewed:number};
type Seat = {
  id:string, organization:string, label:string, role:"instructor"|"learner",
  starts:string, ends:string, sharing:boolean, totals:Totals|null
};
type Client = TutorClient & {
  trainingSummary:()=>Promise<Seat[]>,
  trainingConsent:(id:string, share:boolean)=>Promise<boolean>,
  currentUser:()=>{id:string}|null
};
declare global {interface Window {CAD_CLOUD:Client}}
function date(value:string){
  return new Date(value).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
}

function exportTotals(summary:Totals){
  const {learners,quizPasses,geometry,reviewed}=summary;
  const values=[learners,quizPasses,geometry,reviewed];
  if(learners<5||!values.every(x=>Number.isSafeInteger(x)&&x>=0))throw Error("No exportable totals");
  const data="participating_learners,official_quiz_passes,verified_plates,reviewed_projects\r\n"+values.join(",")+"\r\n";
  const url=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download="cad-cohort-"+new Date().toISOString().slice(0,10)+".csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function Training({signedIn}:{signedIn:boolean}){
  const [rows, change]=useState<Seat[]>([]);
  const [choice, select]=useState("");
  const [busy, wait]=useState(signedIn);
  const [message, report]=useState("");
  const revision=useRef(0);
  const user=signedIn?window.CAD_CLOUD.currentUser()?.id:null;
  const selected=rows.find(row=>row.id===choice)??rows[0];
  const totals=selected?.totals;

  const load=useCallback(async(action?:"export"|"change",seat?:Seat)=>{
    const client=window.CAD_CLOUD;
    if(!user || client.currentUser()?.id!==user)return;
    const turn=++revision.current;
    const current=()=>turn===revision.current&&client.currentUser()?.id===user;
    wait(true);report("");
    try {
      if(action==="change"&&seat){
        const shared=await client.trainingConsent(seat.id,!seat.sharing);
        if(shared!==!seat.sharing)throw Error();
      }
      if(!current())return;
      const fresh=await client.trainingSummary();
      if(!current())return;
      change(fresh);
      const item=fresh.find(row=>row.id===seat?.id);
      if(action==="export"){
        if(item?.role==="instructor"&&item.totals){
          exportTotals(item.totals);
          report("Current group totals downloaded.");
        }else report("This group no longer has a report available.");
      }else if(action==="change"&&item)report(item.sharing?"Sharing enabled.":"Sharing withdrawn.");
    }catch{
      if(current()){
        change([]);
        report("Could not confirm the current group settings. Refresh before trying again.");
      }
    }finally{if(current())wait(false)}
  },[user]);

  useEffect(()=>{
    if(!user)return;
    void load();
    const refresh=()=>{if(!document.hidden)void load()};
    document.addEventListener("visibilitychange",refresh);
    return ()=>{revision.current++;document.removeEventListener("visibilitychange",refresh)};
  },[load,user]);
  useEffect(()=>{
    if(!selected)return;
    const delay=new Date(selected.ends).getTime()-Date.now();
    const timer=setTimeout(()=>{change([]);void load()},Math.min(Math.max(delay,1000),60000));
    return ()=>clearTimeout(timer);
  },[selected,load]);

  if(!signedIn)return <><h1>Training groups</h1><a href="#/login" className="btn primary">Sign in to see your groups</a></>;
  return <>
    <a href="#/settings">← Account settings</a>
    <h1>Training groups</h1>
    <p>Your personal lessons and portfolio stay free. A group seat never grants access to student files or review notes.</p>
    <p role="status">{busy?"Checking group access…":message}</p>
    <button className="btn" disabled={busy} onClick={()=>void load()}>Refresh groups</button>
    {!busy&&!rows.length&&!message&&<p>You have no active training groups. Only invited participants in an approved pilot can use reporting.</p>}
    {!!rows.length&&<label className="field">Organization and group
      <select value={selected.id} disabled={busy} onChange={e=>{select(e.target.value);report("")}}>
        {rows.map(r=><option key={r.id} value={r.id}>{r.organization} · {r.label}</option>)}
      </select>
    </label>}
    {selected&&<section className="panel" aria-busy={busy}>
      <div className="eyebrow">{selected.role==="instructor"?"Instructor":"Learner"}</div>
      <h2>{selected.organization} · {selected.label}</h2>
      <p>From {date(selected.starts)} until {date(selected.ends)}.</p>
      {selected.role==="learner"?<>
        <h3>{selected.sharing?"Sharing enabled":"Sharing off"}</h3>
        <p>If you opt in, instructors in this group can count your official quiz passes, verified plates and approved projects from that point until the group ends. Reports require at least five participants. Your name and individual results stay private.</p>
        <p>Withdraw any time to exclude your results from future reports. Previously downloaded totals cannot be recalled. Group seats are removed within 30 days after the end.</p>
        <button type="button" className="btn primary" disabled={busy} onClick={()=>void load("change",selected)}>
          {selected.sharing?"Withdraw sharing":"Include my results in group totals"}
        </button>
      </>:totals&&totals.learners>=5?<>
        <h3>Group results</h3>
        <dl className="terms-list">
          <div><dt>Participating learners</dt><dd>{totals.learners}</dd></div>
          <div><dt>Official quiz passes</dt><dd>{totals.quizPasses}</dd></div>
          <div><dt>Verified plates</dt><dd>{totals.geometry}</dd></div>
          <div><dt>Reviewed projects approved</dt><dd>{totals.reviewed}</dd></div>
        </dl>
        <p>Counts start at each learner’s opt-in. Each lesson or project counts once per learner. Results exclude practice and may decrease if someone withdraws.</p>
        <button className="btn primary" disabled={busy} onClick={()=>void load("export",selected)}>Download group totals (CSV)</button>
      </>:<p>Group totals will appear once five learners choose to participate.</p>}
    </section>}
  </>;
}
