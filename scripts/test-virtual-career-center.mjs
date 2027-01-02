import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";
const root=new URL("../",import.meta.url);
const read=p=>readFileSync(new URL(p,root),"utf8");
const assets=JSON.parse(read("scripts/virtual-career-center-assets.json"));
const paths=new Set(assets.files.map(x=>x.path));
assert.equal(paths.size,108);
const hero=readFileSync(new URL('public/virtual-career-center/soft-skills-hero.webp',root));
assert.equal(hero.subarray(0,4).toString(),'RIFF');
assert.equal(hero.subarray(8,12).toString(),'WEBP');
for(const name of ["lobby-classic.webp","lobby-immersive.webp"]){
  const img=readFileSync(new URL("public/virtual-career-center/"+name,root));
  assert.ok(img.length>100000);
  assert.equal(img.subarray(0,4).toString(),"RIFF");
  assert.equal(img.subarray(8,12).toString(),"WEBP");
}
for(const name of ["resume-101.html","interviews-101.html","soft-skills-101.html"]){
  const html=read("public/virtual-career-center/"+name);
  assert.match(html,/data-vcc-return/);
  assert.match(html,/\.\/vcc-return\.js/);
  assert.doesNotMatch(html,/<script src="\/(?:workshop-media|guest-rosie|assigned-workshop)/);
  assert.doesNotMatch(html,/(?:src|poster|href)="\/assets\//);
  for(const m of html.matchAll(/\.\/(assets\/[\w./-]+\.(?:mp4|png|jpg|webp|vtt))/g)) assert.ok(paths.has(m[1]),name+": missing "+m[1]);
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(m[1],{filename:name});
  if(name==="soft-skills-101.html") {
    for(const m of html.matchAll(/data-narration="([^"]+)"/g)) assert.ok(paths.has("assets/softskills101/"+m[1]+".mp4"));
    assert.doesNotMatch(html,/localStorage\./);
  }
}
new Script(read("public/virtual-career-center/vcc-return.js"));
new Script(read("public/virtual-career-center/vcc-assigned.js"));
for(const name of ["resume-101.html","interviews-101.html","soft-skills-101.html"]){const html=read("public/virtual-career-center/"+name);assert.match(html,/vcc-assigned\.js/);assert.match(html,/levelup-vcc-restore/);}
assert.match(read("src/workshopAssignments.tsx"),/participant_progress/);
assert.match(read("src/OpportunityPlaza.tsx"),/event\.source!==frame/);
assert.match(read("src/OpportunityPlaza.tsx"),/title: "Virtual Career Center"/);
assert.match(read("src/OpportunityPlaza.tsx"),/event\.source === workshopFrame\.current\?\.contentWindow/);
assert.match(read("src/App.tsx"),/plaza === "virtual-career-center" \? "resource"/);
const plaza=read("src/OpportunityPlaza.tsx");
assert.match(plaza,/alternateWorld \? "lobby-classic\.webp" : "lobby-immersive\.webp"/);
assert.match(plaza,/onClick=\{\(\) => setScreen\("workshops"\)\}/);
assert.match(plaza,/if \(workshop\) \{ setScreen\("workshops"\); return; \}/);
assert.match(plaza,/if \(workshopList\) \{ setScreen\("resource"\);/);
assert.match(plaza,/type === "levelup-vcc-return"\) setScreen\("workshops"\)/);
assert.match(plaza,/workshopList \? <section className="lu-vcc-workshops"/);
console.log("Virtual Career Center lobby artwork, navigation, assignment bridge, and workshop assets passed.");


/* Career Exploration uses the same Career Tree modules from both entrances. */
assert.match(plaza,/title: "Workshops"[^\n]*classic: \[17, 18\]/);
assert.match(plaza,/title: "Mock Interview"[^\n]*classic: \[86, 18\]/);
assert.match(plaza,/title: "AI Career Coach"[^\n]*classic: \[17, 70\]/);
assert.match(plaza,/title: "Career Exploration"[^\n]*classic: \[84, 77\]/);
assert.match(plaza,/title: "Workshops"[^\n]*immersive: \[16, 24\]/);
assert.match(plaza,/title: "Mock Interview"[^\n]*immersive: \[86, 24\]/);
assert.match(plaza,/station\.id === "exploration" \?/);
assert.match(plaza,/onClick=\{\(\) => setScreen\("lab"\)\} aria-label="Enter Career Exploration"/);
assert.match(plaza,/if \(lab\) \{ setScreen\("resource"\);/);
for(const href of ["discover-me/","explore-careers/","work-life-plan/"]){
 assert.ok(plaza.includes('href: "'+href+'"'));
}
assert.match(plaza,/href=\{CAREER_BASE \+ href \+ "\?careerFrom=plaza"\}/);
const portal=read("src/App.tsx");
assert.match(portal,/plaza === "career-lab" \|\| plaza === "career-exploration"/);
assert.match(portal,/\["career-lab", "career-exploration", "arcade", "virtual-career-center"\]/);
const entryScript=new Script(read("public/career-tree-entry-context.js"));
const {createContext}=await import("node:vm");
for(const origin of ["https://start.levelupcareers.org","https://pinalworkforce1-del.github.io"]){
 const root=origin+"/Level_Up_Portal/";
 for(const context of ["plaza","city",null,"external"]){
  const returnLink={href:"../",textContent:"← Career Tree Map"};
  const nextLink={href:"../explore-careers/",getAttribute:()=> "../explore-careers/"};
  const externalLink={href:"https://example.com/",getAttribute:()=> "https://example.com/"};
  const frameReturn={href:"index.html#tree",textContent:"← Return to Career Tree"};
  const loc=new URL(root+"career-tree-next/discover-me/"+(context?"?careerFrom="+context:""));
  class Frame{
   contentWindow={location:new URL(root+"career-skill-tree/life-plan-completion.html")};
   contentDocument={querySelectorAll:()=>[frameReturn]};
   addEventListener(){}
  }
  const window={location:loc};
  const document={currentScript:{src:root+"career-tree-entry-context.js"},baseURI:loc.href,querySelectorAll:s=>s==="a[data-career-return]"?[returnLink]:[nextLink,externalLink],getElementById:()=>new Frame()};
  entryScript.runInContext(createContext({URL,URLSearchParams,window,document,HTMLIFrameElement:Frame}));
  if(context==="plaza"||context==="city"){
   const expected=new URL(root);expected.searchParams.set("view","city");
   if(context==="plaza")expected.searchParams.set("plaza","career-exploration");
   assert.equal(returnLink.href,expected.href);
   assert.equal(frameReturn.href,expected.href);
   assert.equal(frameReturn.target,"_top");
   assert.match(returnLink.textContent,context==="plaza"?/Career Exploration/:/Opportunity City/);
   assert.equal(new URL(nextLink.href).searchParams.get("careerFrom"),context);
   assert.equal(externalLink.href,"https://example.com/");
  }else{
   assert.equal(returnLink.href,"../");
   assert.equal(frameReturn.href,"index.html#tree");
   assert.equal(nextLink.href,"../explore-careers/");
  }
 }
}
console.log("Career Exploration: both portal origins, shared activity links, legacy entry alias, safe return links and iframe navigation passed.");

await import("./test-vcc-jacqueline.mjs");
