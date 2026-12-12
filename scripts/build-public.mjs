import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Only these files belong in the public static site. Repository, operational,
// test, and backend files stay outside the deployment output directory.
const files = [
  'index.html', 'graduation.js', 'reviews.js', 'workshop.js', 'resources/workshop/freecad-pad.jpg', 'resources/workshop/freecad-pocket.jpg', 'resources/workshop/librecad-center.jpg', 'resources/workshop/librecad-pattern.jpg', 'resources/workshop/plate-complete.FCStd', 'resources/workshop/plate-complete.dxf', 'resources/workshop/plate-complete.step', 'resources/workshop/plate-complete.stl', 'resources/workshop/plate-start.FCStd', 'resources/workshop/plate-start.dxf', 'drawing-view.js', 'workshop.css', 'practice-feedback.js', 'qr.js', 'social-auth.js', 'portfolio-ui.js', 'app.js', 'assistant.js', 'data.js', 'practice-projects.js', 'expanded-curriculum.js', 'lesson-guides.js', 'cloud-config.js', 'cloud.js',
  'styles.css', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'robots.txt',
  'courses.html', 'cad-units.html', 'cad-dimensioning.html', 'cad-parametric-sketches.html', 'sitemap.xml',
  'privacy.html', 'terms.html', 'support.html', 'support.js', 'funding-config.js', 'verify.html', 'verify.js', 'verify.css',
  'resources/phone-to-desktop-roadmap.md',
  'resources/cad-wordmark.svg', 'resources/mounting-plate.svg', 'resources/technical-references.html',
  ...[1, 2, 3, 4, 5].map(n => `resources/project-${n}-brief.md`),
  'pilot/index.html', 'pilot/app.js', 'pilot/metrics.js', 'pilot/styles.css',
];
const output = 'vercel-output';
rmSync(output, { recursive: true, force: true });
for (const file of files) {
  const destination = join(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(file, destination);
}
await build({
  entryPoints:['src/app.tsx'], bundle:true, minify:true, format:'iife', platform:'browser',
  target:'es2020', jsx:'automatic', legalComments:'inline',
  define:{'process.env.NODE_ENV':'"production"'}, outfile:join(output,'course-ui.js'),
});
cpSync('src/study.css',join(output,'study.css'));
console.log(`Prepared ${files.length+2} public files.`);

import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window = {};
for (const script of ['data','expanded-curriculum','lesson-guides','practice-projects','workshop'])
  runInNewContext(readFileSync(script+'.js','utf8'),{window});
const {lessons, projects} = window.CAD_CONTENT;
const site='https://cad-to-career.vercel.app';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const list=a=>'<ol>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const paths=new Set();
let directory='<h2>CAD workshop</h2><ul><li><a href="/#/workshop/placement">Find my starting point</a></li><li><a href="/#/workshop/drills">Eight drawing challenges</a></li><li><a href="/#/workshop/desktop">Download starter files and reference models</a></li><li><a href="/#/careers">Six career paths</a></li></ul>';
for(const [heading,items] of [['Lessons', lessons],['Assessed projects', projects],['Practice projects',window.CAD_PRACTICE_PROJECTS]]){
  const url=x=>(x.guide?'/learn/':'/projects/')+slug(x.title);
  directory+='<h2>'+heading+'</h2><ol>';
  for(const [i,x] of items.entries()){
    const path=url(x), g=x.guide;
    if(paths.has(path))throw Error('Duplicate URL '+path);
    paths.add(path);
    const link=y=>'<a href="'+url(y)+'">'+esc(y.title)+'</a>';
    directory+='<li>'+link(x)+(g?' · about '+window.CAD_WORKSHOP.minutes[i]+' minutes':'')+'</li>';
    const route=g?'learn/'+x.slug:'projects/'+(x.id||'practice/'+x.slug);
    const prep=g?(window.CAD_WORKSHOP.metadata(x.id)+window.CAD_WORKSHOP.lessonExtra(x.id)).replaceAll('href="#/','href="/#/'):'';
    const body=g?
      '<p>'+esc(g.concept)+'</p><h2>Where it matters</h2><p>'+esc(g.application)+'</p><h2>Example</h2><p>'+esc(g.example)+'</p><h2>Try it</h2>'+list(g.steps)+'<h2>Common mistake</h2><p>'+esc(g.mistake)+'</p><details><summary>'+esc(g.question)+'</summary><p>'+esc(g.answer)+'</p></details>':
      '<p>'+esc(x.brief)+'</p>'+(x.id?'<h2>Skills</h2>'+list(x.skills)+'<h2>Evidence</h2><p>'+esc(x.evidence)+'</p><a href="/resources/project-'+x.id+'-brief.md" download>Download brief</a>':
      '<p>'+esc(x.tools)+' · '+esc(x.hours)+'</p><h2>Requirements</h2>'+list(x.specs)+'<h2>Steps</h2>'+list(x.steps)+'<h2>Deliverables</h2>'+list(x.deliverables)+'<h2>Check your work</h2>'+list(x.checks));
    const dest=join(output,path+'.html');
    mkdirSync(dirname(dest),{recursive:true});
    writeFileSync(dest,`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(x.title)} | CAD to Career</title><meta name="description" content="${esc((g?.concept||x.brief).slice(0,155))}"><link rel="canonical" href="${site+path}"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/workshop.css"><script src="/drawing-view.js" defer></script></head>
<body><main class="content" itemscope itemtype="https://schema.org/LearningResource"><a href="/courses">All courses and projects</a><article class="panel"><p class="eyebrow">${heading} · ${i+1} of ${items.length}</p><h1 itemprop="name">${esc(x.title)}</h1>${prep}${body}<p><a class="btn primary" href="/#/${route}">Start interactive ${g?'lesson':'project'}</a></p></article><nav aria-label="Related material">${i?'Previous · '+link(items[i-1]):''} ${items[i+1]?' Next · '+link(items[i+1]):''}</nav></main></body></html>`);
  }
  directory+='</ol>';
}
writeFileSync(join(output,'courses.html'),readFileSync('courses.html','utf8').replace('<footer',directory+'<footer'));
writeFileSync(join(output,'sitemap.xml'),readFileSync('sitemap.xml','utf8').replace('</urlset>',[...paths].map(x=>'<url><loc>'+site+x+'</loc></url>').join('\n')+'\n</urlset>'));
