import {Tutor} from "./Tutor";
import {Training} from "./Training";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {Courses,Glossary,type Catalog} from "./Study";

type Link = [string, string, string];
const core:Link[]=[["#/","Overview","home"],["#/courses","Courses","book"],["#/lab/2d","2D CAD Lab","lab"],["#/projects","Projects","layers"]];
const dash:Link=["#/dashboard","Dashboard","chart"];
const learning:Link[]=[...core,["#/workshop/drills","Practice workshop","layers"]];
const journey:Link[]=[dash,["#/portfolio","Portfolio","user"],["#/certificate","Certificate","award"],["#/careers","Career paths","chart"],["/support","Support us","heart"]];
const directory=[
  ["#/careers","Career paths"],["#/glossary","CAD glossary"],["/courses","Course directory"],
  ["#/portfolio","Portfolio"],["#/certificate","Certificate"],["/privacy","Privacy"],
  ["/terms","Terms"],["/support","Support free CAD education"]
];
const shortLabels:Record<string,string>={"#/":"Home","#/lab/2d":"2D Lab","#/dashboard":"Progress"};

function Directory(){
  return <footer className="content footer">
    <nav aria-label="Quick links" className="site-directory">
      <h2>Quick links</h2>
      <ol>{directory.map(([href,label],i)=>
        <li key={href}><a href={href}>
          <span aria-hidden="true" className="link-no">{String(i+1).padStart(2,"0")}</span>
          <span>{label}</span>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        </a></li>
      )}</ol>
    </nav>
  </footer>
}

type Page = Catalog & {
  title:string, route:string, html:string, signedIn:boolean, status:string,
  icon:(name:string)=>string, reviewer:boolean
};

function Shell(props:Page){
  const {title,route,html,signedIn,status,icon,reviewer}=props;
  const nav=(item:Link,mobile=false)=>{
    const [href,label,symbol]=item;
    const active=href==="#"+route||href==="#/courses"&&/^\/(learn|glossary)(\/|$)/.test(route)
      ||href==="#/workshop/drills"&&route.startsWith("/workshop/")||href==="#/projects"&&route.startsWith("/projects/");
    return <a key={href} href={href} aria-label={mobile&&shortLabels[href]?shortLabels[href]+" · "+label:undefined} aria-current={active?"page":undefined} className={(mobile?"":"nav ")+(active?"active":"")}>
      <span className="nav-symbol" aria-hidden="true" dangerouslySetInnerHTML={{__html:icon(symbol)}}/>{mobile?shortLabels[href]??label:label}
    </a>
  };
  const logo=<img className="tag-logo" src="/resources/cad-wordmark.svg" alt="CAD to Career"/>;
  const topic=Number(route.split("/")[2]);
  const glossary=/^\/glossary(\/(1|2|3|4|25))?$/.test(route);
  // The drafting and assessment views own their existing DOM and event handlers.
  // Use a new subtree on every navigation so forms cannot carry across accounts.
  const body=route==="/training"?<Training signedIn={signedIn}/>:route==="/courses"?<Courses {...props}/>:glossary?
    <Glossary lessons={props.lessons} lesson={topic||0}/>:null;
  return <div className="shell">
    <a href="#content-start" className="skip-content" onClick={e=>{e.preventDefault();document.getElementById("content-start")?.focus()}}>Skip to lesson content</a>
    <aside className="sidebar" aria-label="Course navigation">
      <a className="brand" href="#/">{logo}</a>
      <div className="section">Learning workspace</div>{learning.map(l=>nav(l))}
      <div className="section">Your journey</div>{journey.map(l=>nav(l))}
      {reviewer&&nav(["#/reviewer","Reviewer desk","check"])}
      <div className="sidebar-bottom">
        <span className={"badge "+(signedIn?"done":"pending")}>{signedIn?"Cloud account":"Guest practice"}</span>
        <p>{signedIn?"Sync lessons and drawings between devices. Official results require assessment.":"Work stays on this device. Sign in to sync it across devices."}</p>
        {nav(["#/settings","Settings & export","settings"])}
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumbs">CAD to Career / <strong>{title}</strong></div>
        <a className="mobile-heading" href="#/">{logo}</a>
        <div className="top-actions"><span className="pill" id="cloudBadge">{status}</span>
          <a className="btn small ghost" href={signedIn?"#/settings":"#/login"}>{signedIn?"Account":"Sign in"}</a>
        </div>
      </header>
      {body?<div className="content" id="content-start" tabIndex={-1}>{body}</div>:
        <div className="content" id="content-start" tabIndex={-1} dangerouslySetInnerHTML={{__html:html}}/>}
      <Directory/>
    </main>
    <nav className="mobilebar" aria-label="Mobile navigation">{[...core,dash].map(item=>nav(item,true))}<div id="mobile-tutor"/></nav>
  </div>;
}

const node=document.getElementById("root");
if(!node)throw new Error("Missing course container");
const app=createRoot(node);
let revision=0;
function draw(props:Page){
  const account=window.CAD_CLOUD?.currentUser()?.id||"";
  const current=++revision;
  flushSync(()=>app.render(<>
    <Shell key={current} {...props}/>
    <Tutor key={account} account={account} route={props.route} revision={current} lessons={props.lessons} completed={props.completed}/>
  </>));
}
declare global {interface Window {CAD_UI:typeof draw}}
window.CAD_UI=draw;
