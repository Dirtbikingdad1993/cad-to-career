export type Message = {
  source:"model"|"guide"|"user"|"status";
  text:string; label?:string; route?:string; status?:string
};
export type Profile = {name:string;nickname:string;keepChat:boolean;notes:string[];chat:Message[]};
export type History = {role:"user"|"assistant"; content:string};
export type Context = {
  route:string;lessonTitle:string;lessonText:string;tutorName:string;nickname:string;notes:string[]
};
export type TutorClient = {
  tutorMemory:(owner:string,profile?:Profile|null,version?:string)=>Promise<{profile:unknown;version:string}|null>
};
declare global {
  interface Window {
    CAD_ASSISTANT:{open:()=>void;ask:(q:string)=>void;reply:(q:string,context:Context,history:History[])=>Promise<Message>};
    CAD_PRACTICE_WHY?:Record<string,string>
  }
}

export const names=["Pip","Nova","Finn","Mira","Atlas","Kit","Sage","Remy","Juno","Theo","Rae","Kai","Indy","Pico","Lux","Ivy"];
const deviceKey="cad-tutor-guest-v1";
function choice(identity:string){
  let hash=0;
  for(const c of identity)hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;
  return names[(hash>>>0)%names.length];
}
export function defaults(owner:string):Profile{
  let id=owner;
  if(!id){
    try{
      id=localStorage.getItem(deviceKey+"-seed")||crypto.randomUUID();
      localStorage.setItem(deviceKey+"-seed",id);
    }catch{id=String(Math.random())}
  }
  return {name:choice(id),nickname:"",notes:[],chat:[],keepChat:false};
}
export function privateText(value:string){
  return /\b(?:sk-(?:proj-)?[\w-]{12,}|eyJ[\w-]{10,}\.[\w-]{10,}|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:password|api key|reset code|phone number|access token)\s*(?:is|=|:)\s*\S+)|(?:\d[ -]?){13,19}/i.test(value);
}
export const clean=(s:unknown,n:number)=>typeof s==="string"?s.trim().slice(0,n):"";
function normalize(value:unknown,initial:Profile):Profile{
  const p=(value||{}) as Partial<Profile>;
  const keepChat=p.keepChat===true;
  const notes=Array.isArray(p.notes)?p.notes.map(n=>clean(n,280)).filter(n=>n&&!privateText(n)).slice(0,24):[];
  const chat:Message[]=[];
  if(keepChat&&Array.isArray(p.chat)){
    for(const m of p.chat.slice(-80)){
      if(!m||!["user","guide","model"].includes(m.source))continue;
      const text=clean(m.text,m.source==="user"?800:2600);
      if(!text||privateText(text))continue;
      const row:Message={source:m.source,text};
      if(typeof m.route==="string"&&/^#\/[a-z0-9/-]*$/.test(m.route)){
        row.route=clean(m.route,150);row.label=clean(m.label,90);
      }
      chat.push(row);
    }
  }
  const name=clean(p.name,32),nickname=clean(p.nickname,32);
  return {name:name&&!privateText(name)?name:initial.name,nickname:privateText(nickname)?"":nickname,keepChat,notes,chat};
}
export function transcript(thread:Message[]){
  return thread.filter(m=>m.source!=="status"&&!privateText(m.text)).slice(-80);
}
export function contextNotes(notes:string[],q:string){
  const words=new Set(q.toLowerCase().match(/[\p{L}\d]{3,}/gu)||[]);
  const rank=(s:string)=>s.toLowerCase().split(/\s+/).filter(w=>words.has(w)).length;
  return [...notes].reverse().sort((a,b)=>rank(b)-rank(a)).slice(0,4);
}
export async function read(owner:string,initial:Profile){
  const data=owner?await window.CAD_CLOUD.tutorMemory(owner):JSON.parse(localStorage.getItem(deviceKey)||"null");
  return {profile:normalize(data?.profile,initial),version:clean(data?.version,40)};
}
export async function write(owner:string,profile:Profile|null,version:string){
  if(owner)return (await window.CAD_CLOUD.tutorMemory(owner,profile,version))?.version||"";
  const current=JSON.parse(localStorage.getItem(deviceKey)||"null");
  if((current?.version||"")!==version)throw Error("Stale memory");
  if(!profile){localStorage.removeItem(deviceKey);localStorage.removeItem(deviceKey+"-seed");return ""}
  const next=crypto.randomUUID();
  localStorage.setItem(deviceKey,JSON.stringify({profile,version:next}));
  return next;
}
