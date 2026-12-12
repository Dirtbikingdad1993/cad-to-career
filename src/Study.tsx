import {useState} from "react";

export type Lesson = {
  id: number
  slug: string
  title: string
  unit: string
  practice: string
  practiceOnly?: boolean
}
export type Catalog = {lessons: Lesson[], minutes: number[], completed: number[]}

const terms: [string,string,number][] = [
  ["CAD","Computer-aided design. You describe a part with geometry, measurements and relationships that you can inspect and edit.",1],
  ["Dimension","A measured or specified size, location or angle. A 60 mm width describes size. A hole center 12 mm from an edge describes location.",1],
  ["Design intent","The behavior you want when the design changes. For a wider plate, the far hole may need to stay 12 mm from the right edge.",1],
  ["Sketch","A flat collection of lines, curves and relationships. A closed rectangular sketch can define the base of a solid.",1],
  ["Model","A digital representation of the object. A technical drawing can show several views of the same model.",1],
  ["Native file","The editable project in its original application. A FreeCAD FCStd file can preserve the sketches and features you need for a revision.",2],
  ["DXF","Drawing exchange format. Reopen the exported drawing and measure a known edge to confirm its scale.",2],
  ["STEP","A format for exchanging geometry between CAD applications. A recipient may get a solid without your original feature history.",2],
  ["STL","A triangular surface mesh. Confirm the import units and a known length before using it in a slicer.",2],
  ["Revision","A labeled design change. Save plate_rev02.FCStd separately from revision 01 and describe what changed.",2],
  ["Unit","The amount represented by one drawing unit. One inch is exactly 25.4 mm.",3],
  ["Origin","The zero reference. In the lab (0, 0) is where the X and Y axes meet.",3],
  ["Coordinates","Ordered distances along the axes. From the lab origin, (30, 12) means 30 mm right and 12 mm up.",3],
  ["Orthographic views","Flat projections from different directions. A front view and a top view share width. Use both to describe depth and height.",3],
  ["Scale","The ratio of printed size to model size. A 100 mm edge at 1:2 prints 50 mm long, with a dimension of 100 mm.",3],
  ["Diameter and radius","Diameter spans the circle through its center. Radius goes from center to edge. For Ø8 mm enter a 4 mm radius.",4],
  ["Constraint","A rule such as horizontal, equal or coincident. Constrain two circles to equal size when a diameter edit should change both.",4],
  ["Coincident","Two points occupy the same location. Use this to close a tiny gap between line endpoints.",4],
  ["Degrees of freedom","The independent ways geometry can still move. Fixing the radius of a free circle leaves its center free in X and Y.",4],
  ["Tolerance","The allowed variation. A length of 20 ±0.1 mm is within size limits from 19.9 to 20.1 mm.",25]
];

function SearchBox({value, set, label}: {value:string, set:(s:string)=>void, label:string}){
  return <div className="study-filter">
    <label className="field">{label}<input type="search" value={value} onChange={e=>set(e.target.value)}/></label>
    <button type="button" className="btn" disabled={!value} onClick={()=>set("")}>Clear</button>
  </div>
}

export function Glossary({lessons,lesson}:{lessons:Lesson[],lesson:number}){
  const [q,set]=useState("");
  const [topic,choose]=useState(lesson);
  const filtered=terms.filter(([title,body,id])=>(!topic||id===topic)&&(title+" "+body).toLowerCase().includes(q.trim().toLowerCase()));
  return <>
    <a href="#/courses">← All lessons</a>
    <h1>CAD glossary</h1>
    <SearchBox label="Find a term or example" value={q} set={set}/>
    <label className="field">Show terms for
      <select value={topic} onChange={e=>choose(Number(e.target.value))}>
        <option value={0}>All topics</option>
        {Array.from(new Set(terms.map(t=>t[2]))).map(id=><option key={id} value={id}>{id} · {lessons[id-1].title}</option>)}
      </select>
    </label>
    <p role="status">{filtered.length} {filtered.length===1?"term":"terms"} found</p>
    {topic>0&&<a className="btn primary" href={"#/learn/lesson-"+topic}>Return to lesson {topic}</a>}
    <dl className="terms-list">
      {filtered.map(([term,description,id])=><div key={term} className="panel">
        <dt>{term}</dt><dd>{description}<p><a href={"#/learn/lesson-"+id}>Lesson {id} · {lessons[id-1].title}</a></p></dd>
      </div>)}
    </dl>
  </>
}

export function Courses({lessons,minutes,completed}:Catalog){
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("all");
  const core=lessons.filter(l=>!l.practiceOnly).length;
  const visible=lessons.filter(l=>{
    if(filter==="core"&&l.practiceOnly||filter==="practice"&&!l.practiceOnly||filter==="remaining"&&completed.includes(l.id))return false;
    return [l.id,l.title,l.unit,l.practice].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const remaining=lessons.find(l=>!completed.includes(l.id));
  const done=lessons.filter(l=>completed.includes(l.id)).length;
  return <>
    <div className="eyebrow">STRUCTURED CURRICULUM</div><h1>CAD learning paths</h1>
    <p className="muted">Start with the {core} core lessons for the certificate. The other {lessons.length-core} lessons are optional practice. Each lesson includes a worked example and a knowledge check.</p>
    <progress className="progress-track" value={done} max={lessons.length} aria-label="Lessons completed"/>
    <p className="smalltext muted">{done} of {lessons.length} lessons recorded in your workspace</p>
    {remaining&&<a className="btn primary" href={"#/learn/"+remaining.slug}>{done?"Continue":"Start"} · {remaining.title}</a>}
    <nav className="study-links" aria-label="Learning shortcuts">
      <a href="#/workshop/placement">Find my starting point</a><a href="#/glossary">CAD glossary</a>
      <a href="#/workshop/drills">8 drawing challenges</a><a href="#/workshop/desktop">Desktop guide &amp; files</a>
      <a href="#/careers">6 career paths</a><a href="/resources/technical-references.html">Technical references</a>
    </nav>
    <SearchBox value={query} set={setQuery} label="Search lessons, tools or exercises"/>
    <label className="field">Show lessons
      <select value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="all">All lessons</option><option value="remaining">Still to do</option>
        <option value="core">Certificate curriculum</option><option value="practice">Additional practice</option>
      </select>
    </label>
    <p role="status">{visible.length?visible.length+" of "+lessons.length+" lessons":"No lessons match. Try a shorter search or show all lessons."}</p>
    {Array.from(new Set(visible.map(l=>l.unit))).map(unit=>{
      const rows=visible.filter(l=>l.unit===unit);
      return <section key={unit}>
        <div className="sectionhead"><div><div className="eyebrow">COURSE MODULE</div><h2>{unit}</h2>
          <span className="muted smalltext">About {rows.reduce((t,l)=>t+minutes[l.id-1],0)} min for these lessons</span>
        </div></div>
        <div className="list">{rows.map(l=><a className="listitem" key={l.id} href={"#/learn/"+l.slug}>
          <div className="step">{l.id}</div><div className="listcontent"><strong>{l.title}</strong><p>{l.practice}</p>
          <span className="smalltext muted">{l.practiceOnly?"Additional practice":"Core curriculum"} · {minutes[l.id-1]} min</span></div>
          <span className={"badge "+(completed.includes(l.id)?"done":"")}>{completed.includes(l.id)?"Confirmed":"Start"}</span>
        </a>)}</div>
      </section>
    })}
  </>
}
