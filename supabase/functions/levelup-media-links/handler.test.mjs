import test from "node:test";
import assert from "node:assert/strict";
import {catalog} from "./catalog.mjs";
import {handleMediaRequest,normalizeEndpoint,mediaObjectUrl} from "./handler.mjs";
const site="https://pinalworkforce1-del.github.io";
const req=(body,props={})=>new Request("https://example.invalid/levelup-media",{method:"POST",headers:{origin:site,authorization:"Bearer dummy","content-type":"application/json"},body:JSON.stringify(body),...props});
const deps=()=>({authenticate:async()=>({id:"test-user",is_anonymous:false}),exists:async()=>true,sign:async k=>"https://signed.invalid/"+k,now:()=>0});
test("only 17 catalog lessons; all keys below private Resume District prefix",()=>{
  assert.equal(Object.keys(catalog).length,17);
  for(const item of Object.values(catalog))for(const k of [item.video,item.captions,item.image,...Object.values(item.contextImages)].filter(Boolean))assert.ok(k.startsWith("classic/resume-district/"));
});
test("valid learner receives only scoped links; response uncached",async()=>{
  const r=await handleMediaRequest(req({lessonId:"RD_06"}),deps());
  assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");const b=await r.json();
  assert.match(b.videoUrl,/RD_06_explore-your-experience.mp4$/);assert.match(b.captionsUrl,/RD_06_explore-your-experience.en-US.vtt$/);assert.equal(Object.keys(b.contextImages).length,5);assert.equal(b.expiresIn,900);assert.equal(b.expiresAt,"1970-01-01T00:15:00.000Z");
});
test("anonymous, absent, and invalid users never sign",async()=>{
  for(const d of [{...deps(),authenticate:async()=>null},{...deps(),authenticate:async()=>({id:"guest",is_anonymous:true})}]){
    d.sign=()=>assert.fail("must not sign");assert.equal((await handleMediaRequest(req({lessonId:"RD_01"}),d)).status,401);
  }
  assert.equal((await handleMediaRequest(req({lessonId:"RD_01"},{headers:{origin:site}}),deps())).status,401);
});
test("unknown lesson, injected path and alternate operation rejected",async()=>{
  const d={...deps(),sign:()=>assert.fail("must not sign")};
  for(const body of [{lessonId:"../private"}, {lessonId:"constructor"}, {lessonId:"RD_18"}, {lessonId:"RD_01",method:"PUT"}, {lessonId:"RD_01",key:"private"}])assert.equal((await handleMediaRequest(req(body),d)).status,400);
});
test("unknown origin rejected, valid preflight accepted",async()=>{
  const r=await handleMediaRequest(req({lessonId:"RD_01"},{headers:{origin:"https://attacker.invalid",authorization:"Bearer dummy"}}),deps());
  assert.equal(r.status,403);assert.equal(r.headers.get("access-control-allow-origin"),null);
  const opt=await handleMediaRequest(new Request("https://example.invalid",{method:"OPTIONS",headers:{origin:site}}),deps());
  assert.equal(opt.status,204);assert.equal(opt.headers.get("access-control-allow-origin"),site);
});
test("unavailable media fails closed",async()=>{
  assert.equal((await handleMediaRequest(req({lessonId:"RD_01"}),{...deps(),exists:async()=>false,sign:()=>assert.fail("must not sign")})).status,502);
});
test("endpoint validation rejects credentials and non-R2 hosts",()=>{
  const base="https://"+"1".repeat(32)+".r2.cloudflarestorage.com";
  assert.equal(normalizeEndpoint(base+"/levelup-media"),base);
  assert.equal(mediaObjectUrl(base,catalog.RD_01.video).href,base+"/levelup-media/classic/resume-district/videos/RD_01_what-is-a-resume.mp4");
  for(const x of ["https://example.com","http://"+base.slice(8),base+"/other",base+"?query=1",base+":444"])assert.throws(()=>normalizeEndpoint(x));
});
