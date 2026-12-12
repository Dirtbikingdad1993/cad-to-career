import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {clean,contextNotes,defaults,names,privateText,read,transcript,write,type Message,type Profile} from "./tutorMemory";
import type {Catalog,Lesson} from "./Study";

type Topic=Lesson & {
  body:string;guide:{concept:string;example:string;mistake:string;answer:string};
  quiz:Array<{question:string;options:string[];answer:string}>
};
type Props=Catalog & {account:string;route:string;revision:number};

function TutorMark(){
  return <svg className="tutor-mark" viewBox="0 0 52 52" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round">
    <path d="M21 13V8l-4-3M8 22H4v10h4m33-10h4v10h-4"/>
    <path d="M30 13H16a8 8 0 0 0-8 8v12a8 8 0 0 0 8 8h2v6l9-6h6a8 8 0 0 0 8-8V21"/>
    <path d="M17 24v3m14-3v3m-11 5q4 4 8 0" strokeWidth="3.4"/>
    <path d="m41 2 2.3 6.7L50 11l-6.7 2.3L41 20l-2.3-6.7L32 11l6.7-2.3Z" fill="currentColor" strokeWidth="1.6"/>
  </svg>
}

type Save=(next:Profile|null,notice:string,clear?:boolean)=>Promise<boolean>;
function Memory({profile,save,account,locked,thread,initialNote,onCancel}:{profile:Profile;save:Save;account:string;locked:boolean;thread:Message[];initialNote:string;onCancel:()=>void}){
  const [name,setName]=useState(profile.name);
  const [nickname,setNickname]=useState(profile.nickname);
  const [note,setNote]=useState(initialNote);
  const [index,setIndex]=useState(-1);
  const [reset,setReset]=useState(false);
  const field=useRef<HTMLTextAreaElement>(null);
  const invalid=privateText(note);
  function suggest(){
    const choices=names.filter(n=>n!==name);
    setName(choices[Math.floor(Math.random()*choices.length)]);
  }
  function forget(i:number){
    void save({...profile,notes:profile.notes.filter((_,j)=>j!==i)},"Memory removed.");
    setIndex(-1);setNote("");
  }
  return <section className="tutor-settings">
    <h3>Make it yours</h3>
    <p>{account?"Saved to your private account across devices.":"Saved in this browser only. Anyone using guest mode here can see saved items."} Use nicknames and learning details only.</p>
    <form onSubmit={e=>{e.preventDefault();void save({...profile,name:name.trim(),nickname:nickname.trim()},"Names saved.")}}>
      <label>My tutor’s name<input required maxLength={32} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Call me <span>(optional)</span><input placeholder="Your nickname" maxLength={32} value={nickname} onChange={e=>setNickname(e.target.value)}/></label>
      {(privateText(name)||privateText(nickname))&&<p role="alert">Use a nickname without contact or payment details.</p>}
      <div className="tutor-line"><button type="button" onClick={suggest}>Pick another name</button>
        <button className="solid" disabled={locked||!name.trim()||privateText(name)||privateText(nickname)}>Save names</button></div>
    </form>
    <hr/>
    <h3>Saved memories · {profile.notes.length}/24</h3>
    <p>Keep your goals, tools or preferred units here. Type “Remember that I use FreeCAD” in chat to add one. Up to four relevant notes and your chosen names can accompany a live AI question.</p>
    <form onSubmit={async e=>{
      e.preventDefault();
      const notes=[...profile.notes];notes[index<0?notes.length:index]=note.trim();
      if(await save({...profile,notes},"Memory saved.")){setNote("");setIndex(-1)}
    }}>
      <label>{index<0?"What should I remember?":"Edit memory"}
        <textarea ref={field} maxLength={280} rows={2} value={note} onChange={e=>setNote(e.target.value)} placeholder="I’m learning CAD to design furniture."/>
      </label>
      {invalid&&<p role="alert">Remove passwords and contact or payment details.</p>}
      <div className="tutor-line">
        <button type="button" onClick={()=>{setIndex(-1);setNote("");if(index<0)onCancel()}}>{index<0?"Back to chat":"Cancel edit"}</button>
        <button className="solid" disabled={locked||!note.trim()||invalid||(index<0&&profile.notes.length>=24)}>{index<0?"Save memory":"Update memory"}</button>
      </div>
    </form>
    {profile.notes.map((n,i)=><div key={i} className="tutor-note">
      <p>{n}</p><div className="tutor-line">
        <button disabled={locked} onClick={()=>{setNote(n);setIndex(i);field.current?.focus()}}>Edit</button>
        <button disabled={locked} onClick={()=>forget(i)}>Forget</button>
      </div>
    </div>)}
    <hr/>
    <h3>Conversation</h3>
    <p id="chat-privacy">Off by default. Turn on to keep the last 80 chat messages, including this conversation. Turning it off clears the chat. Pinned memories stay until removed.</p>
    <label className="tutor-choice"><input aria-describedby="chat-privacy" type="checkbox" checked={profile.keepChat} disabled={locked}
      onChange={e=>{
        const keepChat=e.target.checked;
        void save({...profile,keepChat,chat:keepChat?transcript(thread):[]},keepChat?"Chat history on.":"Chat history off. Conversation cleared.",!keepChat);
      }}/> Remember our chats</label>
    <div className="tutor-line">
      <button disabled={locked} onClick={()=>void save({...profile,chat:[]},"Chat cleared.",true)}>Clear chat</button>
      <button disabled={locked} onClick={()=>setReset(true)}>Reset all</button>
    </div>
    {reset&&<div className="tutor-note">
      <p>Erase your saved names, memories and conversation? Your lessons and drawings stay as they are.</p>
      <div className="tutor-line"><button onClick={()=>setReset(false)}>Cancel</button>
      <button disabled={locked} className="danger" onClick={async()=>{if(await save(null,"All tutor data erased.",true))onCancel()}}>Erase everything</button></div>
    </div>}
    <p>Deleting a note leaves the original conversation in place. Clear chat to remove those messages too. <a href="/privacy">Privacy notice</a></p>
  </section>
}

export function Tutor({account,route,revision,lessons,completed}:Omit<Props,"minutes">){
  const [initial]=useState(()=>defaults(account));
  const [profile,change]=useState(initial);
  const [thread,show]=useState<Message[]>([]);
  const [ready,loadState]=useState<"loading"|"ready"|"error">("loading");
  const [busy,setBusy]=useState(false),[waiting,setWaiting]=useState(false);
  const [notice,tell]=useState(""),[draft,type]=useState("");
  const [settings,edit]=useState(false),[prefill,fill]=useState("");
  const [quiz,choose]=useState<number|null>(null),[answer,grade]=useState("");
  const [connected,setOnline]=useState(navigator.onLine);
  const [slots,place]=useState<{mobile:HTMLElement|null;intro:HTMLElement|null}>({mobile:null,intro:null});
  const panel=useRef<HTMLDialogElement>(null),log=useRef<HTMLDivElement>(null);
  const version=useRef(""),sequence=useRef(0);
  const writing=useRef(false);
  const lesson=lessons.find(l=>route==="/learn/"+l.slug) as Topic|undefined;
  const topic=lesson??(lessons.find(l=>!completed.includes(l.id))||lessons[0]) as Topic;
  const lab=route==="/lab/2d";
  const active=()=>account===(window.CAD_CLOUD?.currentUser()?.id||"");
  const locked=busy||waiting||ready!=="ready";
  const target=lab?"2D CAD Lab":topic.title;
  useLayoutEffect(()=>{
    place({mobile:document.getElementById("mobile-tutor"),intro:document.getElementById("tutor-intro")});
  },[revision]);

  async function restore(refresh=false){
    if(writing.current||busy||!active())return;
    const seq=++sequence.current;
    loadState("loading");tell("");
    try{
      const result=await read(account,initial);
      if(seq!==sequence.current||!active())return;
      if(!refresh||version.current!==result.version){
        version.current=result.version;
        change(result.profile);show(result.profile.chat);
        if(refresh){edit(false);fill("");tell("Loaded the latest tutor settings.")}
      }
      loadState("ready");
    }catch{if(seq===sequence.current)loadState("error")}
  }
  useEffect(()=>{
    void restore();
    const offline=()=>setOnline(false);
    const online=()=>setOnline(true);
    window.addEventListener("offline",offline);window.addEventListener("online",online);
    return ()=>{sequence.current++;window.removeEventListener("offline",offline);window.removeEventListener("online",online)};
  },[]);
  useEffect(()=>{
    const sync=()=>{
      if(document.visibilityState==="visible"&&panel.current?.open&&ready!=="loading"&&!settings)void restore(true);
    };
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("online",sync);
    return ()=>{document.removeEventListener("visibilitychange",sync);window.removeEventListener("online",sync)};
  });
  const save:Save=async(next,text,clear=false)=>{
    if(ready!=="ready"||!active()||writing.current)return false;
    writing.current=true;setWaiting(true);
    const seq=sequence.current;
    try{
      const token=await write(account,next,version.current);
      if(seq!==sequence.current||!active())return false;
      version.current=token;
      change(next||initial);tell(text);
      if(clear){show([]);type("");choose(null);fill("")}
      return true;
    }catch{
      if(active()&&seq===sequence.current){loadState("error");tell("Change not saved. Reload to see the latest settings.")}
      return false;
    }finally{writing.current=false;setWaiting(false)}
  };
  function memory(note=""){
    fill(note);edit(true);tell("");
    requestAnimationFrame(()=>{if(log.current)log.current.scrollTop=0});
  }
  function chat(){edit(false);fill("")}
  function open(){
    if(!panel.current?.open){
      if(ready!=="loading"&&(!account||navigator.onLine))void restore(true);
      chat();panel.current?.showModal();
      requestAnimationFrame(()=>{if(log.current)log.current.scrollTop=thread.length||quiz!==null?log.current.scrollHeight:0});
    }
  }
  function close(){panel.current?.close()}
  useEffect(()=>{close();choose(null);grade("");type("");tell("")},[route]);
  useEffect(()=>{
    if(log.current&&!settings)log.current.scrollTop=thread.length||quiz!==null?log.current.scrollHeight:0;
  },[thread,settings,quiz,answer,busy]);
  function quizMe(){
    chat();grade("");tell("");choose(i=>i===null?0:(i+1)%topic.quiz.length);
  }
  function tip(kind:"example"|"hint"){
    if(lab)return kind==="example"?"How do I pan and zoom in the lab?":"How do I place the holes?";
    return kind==="example"?"Show a worked example":"What mistake should I watch for?";
  }
  async function ask(value:string){
    const q=clean(value,800);
    if(!q||busy||waiting||!active())return;
    chat();type("");tell("");choose(null);
    if(privateText(q)){tell("Please remove passwords and contact or payment details. Nothing was sent.");return}
    if(/^quiz me[.!?]?$/i.test(q)){quizMe();return}
    if(/^(?:what (?:do you|did you) remember|show (?:my )?(?:memories|memory)|forget(?: everything| all)?|change (?:your|my) name)\b/i.test(q)){memory();return}
    const remember=q.match(/^(?:please )?remember(?: that)?\s+(.+)$/i);
    if(remember){
      const fact=remember[1].trim();
      if(fact.length>280||ready!=="ready"||profile.notes.length>=24){
        memory(fact.slice(0,280));
        tell(profile.notes.length>=24?"Your 24 notes are full. Edit or forget a memory to make room.":"Review the note before saving. Each memory holds 280 characters.");return
      }
      if(profile.notes.includes(fact)){tell("I already have that note in Memory.");return}
      await save({...profile,notes:[...profile.notes,fact]},"Saved in Memory. You can edit or forget it there.");
      return;
    }
    const seq=sequence.current;
    const pending:Message[]=[...thread,{source:"user" as const,text:q}].slice(-79);
    show(pending);setBusy(true);
    try{
      const notes=ready==="ready"?contextNotes(profile.notes,q):[];
      const hint=topic.guide;
      const guide=(text:string):Message=>({source:"guide",text,route:lab?"#/lab/2d":"#/learn/"+topic.slug,label:lab?"Back to lab":"Open lesson "+topic.id});
      let reply:Message;
      if(q===tip("example")&&lab)reply=guide("Drag the drawing to pan. Pinch two fingers to zoom in or out. Tap Fit to bring the whole drawing back into view. Try zooming in on a hole and tapping Fit. Its diameter stays the same.");
      else if(q===tip("example"))reply=guide(hint.example);
      else if(q===tip("hint"))reply=guide(lab?"Start at the lower-left corner. Set the first center to X 15, Y 15 and diameter 8 mm. Subtract 15 from the plate width for the far column. What Y value puts the upper row 15 mm below the top edge?":hint.mistake);
      else if(/^(hello|hi|hey|thanks|thank you)[!. ]*$/i.test(q))reply=guide("I’m "+profile.name+". Let’s work on "+target+". Want a quick example or a practice question?");
      else if(q==="Explain this lesson"||(!account&&/^(explain this lesson|explain this|what does this mean)[?.! ]*$/i.test(q)))reply=guide(hint.concept);
      else if(notes.length&&/^(what|which|do you know).*(do i use|do i prefer|my goal|remember|told you)/i.test(q))reply={source:"guide",text:"Here’s what you asked me to remember. "+notes.join(" • ")};
      else {
        const context={route:route.split("/").slice(0,2).join("/"),lessonTitle:target,lessonText:lab?"The 2D CAD Lab uses a 120 × 70 mm plate and four Ø8 holes.":hint.concept.slice(0,650),
          tutorName:ready==="ready"?profile.name:initial.name,nickname:ready==="ready"?profile.nickname:"",notes};
        const history=ready==="ready"?transcript(thread).slice(-4).map(m=>({role:m.source==="user"?"user" as const:"assistant" as const,content:m.text.slice(0,500)})):[];
        reply=await window.CAD_ASSISTANT.reply(q,context,history);
      }
      if(seq!==sequence.current||!active())return;
      const updated=[...pending,reply];
      show(updated);
      if(profile.keepChat&&ready==="ready")await save({...profile,chat:transcript(updated)},"");
    }catch{tell("I couldn’t answer this time. Try a worked example or a practice question.")}
    finally{setBusy(false)}
  }
  useEffect(()=>{
    const launch=(e:Event)=>{open();const q=(e as CustomEvent).detail;if(typeof q==="string")void ask(q)};
    window.addEventListener("cad-tutor-open",launch);
    return ()=>window.removeEventListener("cad-tutor-open",launch);
  });
  const question=quiz===null?null:topic.quiz[quiz];
  const nickname=profile.nickname?", "+profile.nickname:"";
  const again=thread.length>0||profile.notes.length>0||completed.length>0;
  const intro=(again?"Welcome back":"Hi")+nickname+"! I’m "+profile.name+".";
  const launchProps={"aria-haspopup":"dialog" as const,"aria-controls":"cad-help-panel",onClick:open,type:"button" as const};
  return <>
    {slots.mobile&&createPortal(<button {...launchProps} className="mobile-tutor-btn"><TutorMark/>AI Tutor</button>,slots.mobile)}
    {slots.intro&&createPortal(<button {...launchProps} className="tutor-invite">
      <TutorMark/><span><strong>{lesson?"Ask "+profile.name+" about this lesson":(again?"Ask ":"Meet ")+profile.name+", your AI tutor"}</strong>
      <small>{lesson?"Get a hint or try a practice question":"Try a worked example or a quick quiz"}</small></span>
      <span aria-hidden="true">→</span>
    </button>,slots.intro)}
    <button id="cad-help-launcher" {...launchProps}><TutorMark/><span>AI Tutor</span></button>
    <dialog ref={panel} id="cad-help-panel" className="cad-help-panel" aria-labelledby="cad-help-heading" onClick={e=>{if(e.target===panel.current)close()}}>
      <div className="tutor-inner">
        <header><TutorMark/><div><strong id="cad-help-heading">{profile.name} · AI Tutor</strong>
          <small>{!connected?"Offline course guide":account?"CAD practice & live AI questions":"Course guide · Sign in for live AI"}</small></div>
          <button type="button" aria-label="Close AI tutor" onClick={close}>×</button>
        </header>
        <nav aria-label="Tutor controls">
          <button aria-pressed={!settings} onClick={chat}>Chat</button>
          <button aria-pressed={settings} onClick={()=>memory()}>Memory{profile.notes.length?" · "+profile.notes.length:""}</button>
          <button disabled={busy||waiting} onClick={quizMe}>Quiz me</button>
        </nav>
        {ready==="error"&&<div className="tutor-warning">Memory unavailable. Changes won’t save. <button disabled={busy} onClick={()=>{chat();void restore()}}>Reload memory</button></div>}
        {waiting?<div role="status" className="tutor-notice">Saving…</div>:notice&&<div role="status" className="tutor-notice">{notice}</div>}
        <div id="cad-help-log" ref={log} tabIndex={0} aria-label={settings?"Tutor memory":"Tutor chat"}>
          {settings?<Memory profile={profile} save={save} account={account} locked={locked} initialNote={prefill} thread={thread} onCancel={chat}/>:<>
            <div className="tutor-intro">
              <h3>{intro}</h3>
              <p>{lab?"I can help you place a hole, check a measurement or find your drawing.":"What would you like to work on? Ask a CAD question or try a short exercise with me."}</p>
              {profile.notes.length>0&&<p className="tutor-recall">You asked me to remember “{profile.notes.at(-1)}”</p>}
              {!thread.length&&!question&&<div className="tutor-start">
                <small>{lab?"Drawing practice":(lesson?"This lesson":"Suggested lesson")+" · "+topic.id}</small>
                <h3>{target}</h3>
                <div className="tutor-line">
                  <button disabled={busy||waiting} onClick={()=>ask(lab?tip("example"):"Explain this lesson")}>{lab?"Find my drawing":"Explain this lesson"}</button>
                  <button disabled={busy||waiting} onClick={quizMe}>Try a question</button>
                </div>
              </div>}
              {!account&&<a href="#/login" onClick={close}>Sign in for live AI questions →</a>}
            </div>
            <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Messages">
              {thread.map((m,i)=><article key={i} className={"tutor-bubble "+m.source}>
                <small>{m.source==="user"?"You":m.source==="model"?"Live AI tutor · "+profile.name:"Course guide · local"}</small>
                {m.status&&<p className="tutor-warning">{m.status}</p>}
                <p>{m.text}</p>
                {m.route&&m.label&&<a href={m.route} onClick={close}>{m.label} →</a>}
                {m.source==="user"&&!profile.notes.includes(m.text)&&<button className="pin" disabled={locked} onClick={()=>memory(m.text.slice(0,280))}>+ Remember this</button>}
              </article>)}
              {busy&&<p role="status">{profile.name} is working on your question…</p>}
            </div>
            {question&&<section className="tutor-quiz">
              <small>Practice only · Lesson {topic.id}</small><h3>{question.question}</h3>
              {question.options.map((option,i)=>{
                const key="ABC"[i];
                return <button key={i} aria-pressed={answer===key} onClick={()=>grade(key)}>{key} · {option}</button>
              })}
              {answer&&<div role="status"><strong>{answer===question.answer?"That’s right.":"Try again."}</strong>
                <p>{answer===question.answer?window.CAD_PRACTICE_WHY?.[question.question]||topic.guide.answer:topic.guide.concept}</p>
                {answer===question.answer&&<button className="solid" onClick={quizMe}>Next question →</button>}
              </div>}
            </section>}
          </>}
        </div>
        {!settings&&<div className="tutor-compose">
          <div className="tutor-line">
            <button disabled={busy||waiting} onClick={()=>ask(tip("example"))}>{lab?"Pan & zoom":"Worked example"}</button>
            <button disabled={busy||waiting} onClick={()=>ask(tip("hint"))}>{lab?"Place holes":"Common mistake"}</button>
            <button onClick={()=>memory()}>My tutor</button>
          </div>
          <form onSubmit={e=>{e.preventDefault();void ask(draft)}}>
            <label htmlFor="cad-help-input" className="tutor-sr">Ask your CAD tutor</label>
            <input id="cad-help-input" type="text" value={draft} onChange={e=>type(e.target.value)} maxLength={800} placeholder={"Ask "+profile.name+" about CAD…"} autoComplete="off" required/>
            <button className="solid" disabled={busy||waiting||!draft.trim()} type="submit">Send</button>
          </form>
          <small>{profile.keepChat?"Chat history on.":"Chat history off."} {account?"Live questions use OpenAI. ":""}Use “Remember that…” to save a note{account?"":" in this browser"}. Keep private details out.</small>
        </div>}
      </div>
    </dialog>
  </>;
}
