import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const origin="https://pinalworkforce1-del.github.io",youth="https://start.levelupcareers.org",unknown="https://untrusted.example";
const uid="00000000-0000-4000-8000-000000000001",room="levelup-interview-pilot-00000000-0000-4000-8000-000000000002";
const token=read("supabase/functions/levelup-live-interview-token/index.ts"),feedback=read("supabase/functions/levelup-interview-feedback-lab/index.ts"),page=read("public/career-tree-next/ready-2-work/live-interview-pilot.html"),plaza=read("src/OpportunityPlaza.tsx");
assert.match(plaza,/live-interview-pilot\.html\?source=virtual-career-center/);
assert.match(plaza,/window\.location\.assign\(JACQUELINE_URL\)/);
assert.match(page,/source_module:sourceModule/);
const ts=await import("typescript").catch(()=>null),strip=(await import("node:module")).stripTypeScriptTypes;
function compile(s){const raw=s.replace(/^import .*;\s*$/gm,"");return ts?ts.transpileModule(raw,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText:strip(raw)}
function edge(source,fetcher){
 let handler;vm.runInNewContext(compile(source),{Deno:{env:{get:k=>k==="SUPABASE_URL"?"https://backend.example":"test-value"},serve:fn=>{handler=fn}},Response,Request,URL,Headers,Set,console,crypto:{randomUUID:()=>room.replace("levelup-interview-pilot-","")},fetch:fetcher,AccessToken:class{addGrant(){} async toJwt(){return "test-jwt"}},RoomAgentDispatch:class{},RoomConfiguration:class{}});
 assert.equal(typeof handler,"function");return handler;
}
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});
const request=(o,body,auth=true)=>new Request("https://edge.example",{method:"POST",headers:{origin:o,"Content-Type":"application/json",...(auth?{authorization:"Bearer test"}:{})},body:JSON.stringify(body)});
let calls=[];
const tokenHandler=edge(token,async(url,opt={})=>{
 url=String(url);let body=opt.body?JSON.parse(opt.body):null;calls.push({url,body,method:opt.method});
 if(url.endsWith("/auth/v1/user"))return json({id:uid,is_anonymous:false});
 if(url.endsWith("/rpc/levelup_interview_reserve"))return json({ok:true,remaining:1,maximum_seconds:900});
 if(url.includes("levelup_interview_sessions?")&&opt.method==="PATCH")return new Response(null,{status:204});
 if(url.includes("levelup_interview_sessions?")&&url.includes("select=status,")){assert.ok(url.includes(uid)&&url.includes("source_module"));return json([{status:"completed",source_module:"virtual-career-center",transcript_json:[]}])}
 if(url.includes("/rest/v1/profiles?"))return json([{display_name:"Test participant"}]);
 throw Error("Unexpected mocked request: "+url);
});
const feedbackHandler=edge(feedback,async(url)=>{
 url=String(url);
 if(url.endsWith("/auth/v1/user"))return json({id:uid,is_anonymous:false});
 if(url.includes("/rest/v1/levelup_interview_sessions?")){
  assert.ok(url.includes(uid),"feedback lookup must be scoped to authenticated participant");
  return json([{id:"test-session",status:"completed",ending_reason:"completed",ended_at:"2027-01-01",evidence_complete:true,feedback_ready:true,feedback_json:{source:"nova_ai",overview:"Mock cached report"}}]);
 }
 throw Error("Unexpected feedback request: "+url);
});
for(const handler of [tokenHandler,feedbackHandler]){
 for(const o of [origin,youth]){
  const r=await handler(new Request("https://edge.example",{method:"OPTIONS",headers:{origin:o}}));assert.equal(r.status,204);assert.equal(r.headers.get("access-control-allow-origin"),o);
  const unauth=await handler(request(o,{mode:"pilot"},false));assert.equal(unauth.status,401);
 }
 const denied=await handler(new Request("https://edge.example",{method:"OPTIONS",headers:{origin:unknown}}));assert.equal(denied.status,403);
 const blocked=await handler(request(unknown,{mode:"pilot"}));assert.equal(blocked.status,403);assert.equal(blocked.headers.get("access-control-allow-origin"),null);
}
for(const [source,o] of [["interview-intelligence",origin],["interview-arena",origin],["virtual-career-center",youth]]){
 calls=[];const r=await tokenHandler(request(o,{mode:"pilot",occupation:"first_job",source_module:source}));assert.equal(r.status,201);assert.equal(r.headers.get("access-control-allow-origin"),o);
 const reserve=calls.find(c=>c.url.includes("levelup_interview_reserve"));assert.equal(reserve.body.p_participant,uid);assert.equal("source_module" in reserve.body,false,"allowance remains shared");
 const write=calls.find(c=>c.method==="PATCH"&&c.body?.source_module);assert.equal(write.body.source_module,source);assert.equal(write.body.required_questions.length,5);
}
const status=await tokenHandler(request(youth,{mode:"session_status",room_name:room}));assert.equal(status.status,200);assert.equal((await status.json()).source_module,"virtual-career-center");
for(const o of [origin,youth]){
 const cached=await feedbackHandler(request(o,{mode:"live",room_name:room}));assert.equal(cached.status,200);assert.equal(cached.headers.get("access-control-allow-origin"),o);assert.equal((await cached.json()).source,"nova_ai");
}
const script=page.slice(page.indexOf("const sourceParam="),page.indexOf("function state(message"));
assert.ok(script.startsWith("const sourceParam="));
for(const o of [origin,youth])for(const source of ["virtual-career-center","interview-arena","ready2work"]){
 const els={},$=key=>els[key]??=(key==="placeholder"?{querySelector:()=>({textContent:""})}:{textContent:"",hidden:true});
 const loc=new URL(o+"/Level_Up_Portal/career-tree-next/ready-2-work/live-interview-pilot.html?source="+source);
 let clientTouched=false;
 const context={URL,URLSearchParams,location:loc,document:{title:""},$,console,client:{from(){clientTouched=true;throw Error("must not write module_progress for VCC")}}};
 vm.runInNewContext(script+"\nglobalThis.originSource=sourceModule;globalThis.credit=recordArenaCompletion;",context);
 assert.equal(context.originSource,source==="ready2work"?"interview-intelligence":source);
 if(source==="virtual-career-center"){
  const back=new URL(els.interviewOriginReturn.href);assert.equal(back.origin,o);assert.equal(back.pathname,"/Level_Up_Portal/");assert.equal(back.searchParams.get("plaza"),"virtual-career-center");assert.equal(back.searchParams.get("view"),"city");assert.match(els.interviewOriginNotice.textContent,/does not award Learning Points/);
 }
 await context.credit({user:{id:uid}},room,{source_module:"virtual-career-center",status:"completed",feedback_ready:true,evidence_complete:true,ending_reason:"completed"});
 assert.equal(clientTouched,false,"VCC interview must not award Arena credit even when reviewed in Arena");
}
console.log("Jacqueline: all three sources, shared allowance, exact approved origins, participant-scoped feedback, back navigation and no VCC Arena credit passed using mocks.");
