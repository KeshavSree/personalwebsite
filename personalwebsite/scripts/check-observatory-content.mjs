import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const app=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url);
const cache=new Map();
function load(filename){
  if(cache.has(filename))return cache.get(filename).exports;
  if(filename.endsWith('.json'))return JSON.parse(readFileSync(filename,'utf8'));
  const module={exports:{}};cache.set(filename,module);
  const code=ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const localRequire=id=>{
    if(!id.startsWith('.')&&!id.startsWith('@/'))return require(id);
    let path=id.startsWith('@/')?resolve(app,'src',id.slice(2)):resolve(dirname(filename),id);
    if(!/\.(json|tsx?)$/.test(path))path+=existsSync(path+'.tsx')?'.tsx':'.ts';
    return load(path);
  };
  new Function('require','module','exports',code)(localRequire,module,module.exports);
  return module.exports;
}
const {default:Content,ObservatoryInvolvementDetails,ObservatoryProjectDetails}=load(resolve(app,'src/app/monument/ObservatoryContent.tsx'));
const {palaceChapters,palaceDestination,palaceSectionFromHash}=load(resolve(app,'src/app/monument/ObservatoryNavigation.ts'));
const read=name=>JSON.parse(readFileSync(resolve(app,`src/data/${name}.json`),'utf8'));
const {getInvolvements}=load(resolve(app,'src/data/involvementData.ts'));
const work=read('work'),projects=read('projects'),involvement=read('involvement'),about=read('about');
const authored={
  work:work.flatMap(job=>[job.role,job.company,`${job.startDate} - ${job.endDate}`,job.summary]),
  projects:projects.flatMap(project=>[project.title,project.date,...project.description.split(/\n\s*\n/),project.tools,...(project.awards?[project.awards]:[])]),
  involvement:involvement.flatMap(item=>[item.title,item.role,item.summary,...[item.date,item.whatIsIt,item.whatsMyRole].filter(Boolean),...(item.howItShapedMe??[]),...(item.highlights??[]),...(item.contributions??[]).flatMap(c=>[c.area,c.detail])]),
  about:[about.bio,about.education.institution,about.education.year,about.education.degree,...about.classes,...about.qa.flatMap(item=>[item.q,item.a])],
};
for(const job of work){
  const impactNumbers=job.highlights.join(' ').match(/\d[\d,]*(?:\.\d+)?(?:[kKmM])?(?:\+|%)?/g)??[];
  for(const number of impactNumbers)assert.ok(job.summary.includes(number),`${job.role}: impact number missing from summary: ${number}`);
}
const normalize=value=>value.replace(/<\/?(?:strong|em)>/g,'').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\s+/g,' ').trim();
const escape=value=>renderToStaticMarkup(React.createElement('span',null,value)).replace(/^<span>|<\/span>$/g,'');
for(const [index,chapter] of palaceChapters.entries()){
  const listHtml=renderToStaticMarkup(React.createElement(Content,{section:chapter.id}));
  const detailHtml=chapter.id==='projects'?projects.map(project=>renderToStaticMarkup(React.createElement(ObservatoryProjectDetails,{project}))).join(''):chapter.id==='involvement'?getInvolvements().map(item=>renderToStaticMarkup(React.createElement(ObservatoryInvolvementDetails,{item}))).join(''):'';
  const html=normalize(listHtml+detailHtml);
  for(const text of authored[chapter.id])assert.ok(html.includes(normalize(escape(text))),`${chapter.id}: authored text missing or changed: ${text}`);
  if(chapter.id==='work'){assert.equal((html.match(/<article /g)??[]).length,work.length);assert.ok(!html.includes('<ul>'),'Work entries should use one summary paragraph, not bullets');}
  if(chapter.id==='projects'){
    for(const project of projects)assert.ok(listHtml.includes(`#projects/${project.id}`),'Project detail link missing');
    assert.ok(!listHtml.includes('<iframe')&&!listHtml.includes('Tools:'),'Project media and tools must appear only in details');
  }
  if(chapter.id==='involvement'){
    assert.ok(!listHtml.includes('<details'),'Involvement should navigate into a detail view');
    for(const item of involvement)assert.ok(listHtml.includes(`#involvement/${item.slug}`),'Detail navigation link missing');
    for(const item of involvement){assert.ok(html.includes(encodeURIComponent(item.logo))||html.includes(item.logo),'Organization logo missing');assert.ok(readFileSync(resolve(app,'public',item.logo.slice(1))).length>0,'Logo asset missing');}
  }
  assert.equal(palaceDestination(chapter.id),index*Math.PI/2);
  assert.equal(palaceSectionFromHash(`#${chapter.id}`),chapter.id);
  console.log(`PASS: ${chapter.title}: ${authored[chapter.id].length} verbatim text fields and position ${index+1}.`);
}
assert.equal(palaceSectionFromHash('#involvement/purdue-stack'),'involvement');
assert.equal(palaceSectionFromHash('#projects/redub'),'projects');
assert.equal(palaceDestination(null),null);
assert.equal(palaceSectionFromHash(''),null);
assert.equal(palaceSectionFromHash('#experience'),'work');
console.log('PASS: Home and legacy experience links resolve correctly.');

// Capture the server-authored continuous overview at the client shell boundary.
// Details are passed as React nodes but must not load their media in the overview.
let scrollProps;
cache.set(resolve(app,'src/app/monument/ScrollablePortfolio.tsx'),{exports:{__esModule:true,default:props=>{scrollProps=props;return props.overview;}}});
const {default:ScrollableContent}=load(resolve(app,'src/app/monument/ScrollablePortfolioContent.tsx'));
const overviewHtml=normalize(renderToStaticMarkup(React.createElement(ScrollableContent)));
let lastSection=-1;
for(const chapter of palaceChapters){
  const position=overviewHtml.indexOf(`id="${chapter.id}"`);
  assert.ok(position>lastSection,`${chapter.title} should be in the continuous reading order`);
  lastSection=position;
}
for(const text of [...authored.work,...authored.about.filter(text=>text!==about.bio),...projects.flatMap(p=>[p.title,p.date,...p.description.split(/\n\s*\n/)]),...involvement.flatMap(i=>[i.title,i.role,i.summary])]){
  assert.ok(overviewHtml.includes(normalize(escape(text))),`Continuous overview lost authored content: ${text}`);
}
assert.ok(!overviewHtml.includes('<iframe'),'Media should load only when a detail is opened');
assert.ok(!overviewHtml.includes('<nav'),'The overview should not require category navigation');
assert.equal(scrollProps.entries.length,work.length+projects.length+involvement.length);
assert.equal(new Set(scrollProps.entries.map(e=>`${e.section}/${e.slug}`)).size,scrollProps.entries.length);
for(const [section,items] of [['work',work],['projects',projects],['involvement',involvement]]){
  const sectionHtml=overviewHtml.split(`<section id="${section}"`)[1].split('</section>')[0];
  const leading=sectionHtml.split('<div class="scrollfolio-leading-entries">')[1].split('<div class="scrollfolio-extra-entries"')[0];
  assert.equal((leading.match(/<article /g)??[]).length,Math.min(3,items.length),`${section}: preview must contain only the first three entries`);
  assert.equal(sectionHtml.includes('data-expand-list='),items.length>3,`${section}: Show more should appear only for longer catalogs`);
  if(items.length>3){
    const extra=sectionHtml.split('<div class="scrollfolio-extra-entries"')[1];
    assert.equal((extra.match(/<article /g)??[]).length,items.length-3,`${section}: all remaining entries must stay available`);
    assert.ok(extra.includes('data-expanded="false"')&&extra.includes('aria-hidden="true"')&&extra.includes('inert=""'),`${section}: collapsed entries must be hidden from keyboard and screen readers`);
    assert.ok(sectionHtml.includes(`aria-controls="scrollfolio-${section}-extra"`),`${section}: toggle must identify its inline content`);
  }
}
assert.ok(!overviewHtml.includes('data-collapse-list')&&!overviewHtml.includes('scrollfolio-list-back'),'Inline previews should not have a separate full-list mode');
for(const entry of scrollProps.entries){
  assert.ok(overviewHtml.includes(`#${entry.section}/${entry.slug}`),`${entry.title}: detail link missing`);
  assert.ok(renderToStaticMarkup(React.createElement(React.Fragment,null,entry.body)).length>0,`${entry.title}: empty detail`);
}
console.log('PASS: Continuous overview preserves every summary, all four sections, unique detail links and deferred media.');
console.log('PASS: Three-entry previews, conditional Show more controls, and complete additional catalogs.');
