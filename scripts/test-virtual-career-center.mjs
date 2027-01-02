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

await import("./test-vcc-jacqueline.mjs");
