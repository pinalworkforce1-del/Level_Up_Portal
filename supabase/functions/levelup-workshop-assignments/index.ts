import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
const base=Deno.env.get("SUPABASE_URL")!;
const db=createClient(base,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-levelup-staff-token","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
const workshops=["resume","interviews","soft-skills"];
const uuid=(s:unknown)=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const fields="id,participant_id,workshop,due_date,assigned_at,section_mask,started_at,last_activity_at,completed_at";
async function list(ids:string[]){
 const rows:any[]=[];
 for(let i=0;i<ids.length;i+=100){
  const {data,error}=await db.from("levelup_workshop_assignments").select(fields).in("participant_id",ids.slice(i,i+100)).is("cancelled_at",null);
  if(error)throw error;rows.push(...(data||[]));
 }
 return rows;
}
function validDue(date:unknown){
 if(date===null||date===undefined||date==="")return true;
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const t=new Date(date+"T00:00:00Z");return !isNaN(t.valueOf())&&t.toISOString().slice(0,10)===date;
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const b=await req.json().catch(()=>null);
  if(!b||typeof b!=="object")return json({error:"Invalid request"},400);
  const action=String(b.action||"");
  const auth=req.headers.get("Authorization")||"";
  if(["participant_list","participant_progress"].includes(action)){
   if(!auth.startsWith("Bearer "))return json({error:"Sign in first"},401);
   const {data:{user},error}=await db.auth.getUser(auth.slice(7));
   if(error||!user)return json({error:"Sign in first"},401);
   const {data:profile,error:profileError}=await db.from("profiles").select("role").eq("user_id",user.id).maybeSingle();
   if(profileError)throw profileError;
   if(!profile||profile.role!=="participant")return json({assignments:[]});
   if(action==="participant_list")return json({assignments:await list([user.id])});
   if(!uuid(b.assignment_id)||!Number.isInteger(b.mask)||b.mask<0||b.mask>255||typeof b.complete!=="boolean")return json({error:"Invalid progress"},400);
   const {data,error:saveError}=await db.rpc("levelup_workshop_progress",{p_id:user.id,p_assignment:b.assignment_id,p_mask:b.mask,p_complete:b.complete});
   if(saveError)return json({error:"Progress could not be saved. Visit every section before completing."},400);
   if(!data?.length)return json({error:"This assignment is no longer available."},404);
   const a=data[0];return json({assignment:Object.fromEntries(fields.split(",").map(k=>[k,a[k]]))});
  }
  if(!["staff_board","staff_list","staff_assign","staff_remove"].includes(action))return json({error:"Unknown action"},400);
  const staff=req.headers.get("X-Levelup-Staff-Token");
  if(!staff&&!auth.startsWith("Bearer "))return json({error:"Coach access required"},401);
  const headers:Record<string,string>={"Content-Type":"application/json"};
  if(staff)headers["X-Levelup-Staff-Token"]=staff;else headers.Authorization=auth;
  const res=await fetch(base+"/functions/v1/levelup-facilitated",{method:"POST",headers,body:JSON.stringify({action:"coach_roster"})});
  if(!res.ok)return json({error:"Coach access or area scope could not be verified"},403);
  const roster=await res.json();
  if(!["coach","admin"].includes(roster.coach?.role)||!roster.coach?.email)return json({error:"Coach access required"},403);
  const ids:string[]=[...new Set<string>((roster.participants||[]).filter((p:any)=>p.role==="participant"&&uuid(p.auth_user_id)&&p.person_key==="auth:"+p.auth_user_id&&!String(p.email||"").endsWith("@levelup.local")).map((p:any)=>p.auth_user_id))];
  if(action==="staff_board")return json({assignments:await list(ids)});
  if(!uuid(b.participant_id)||!ids.includes(b.participant_id))return json({error:"Participant is outside your authorized roster or has no linked portal account."},403);
  if(action==="staff_list")return json({assignments:await list([b.participant_id])});
  if(action==="staff_assign"){
   if(!Array.isArray(b.workshops)||b.workshops.length<1||b.workshops.length>3||b.workshops.some((w:unknown)=>!workshops.includes(String(w)))||!validDue(b.due_date))return json({error:"Select valid workshops and completion date."},400);
   const {error}=await db.rpc("levelup_workshop_assign",{p_id:b.participant_id,p_workshops:[...new Set(b.workshops)],p_due:b.due_date||null,p_actor:roster.coach.email});
   if(error)throw error;
  }else{
   if(!workshops.includes(b.workshop))return json({error:"Unknown workshop"},400);
   const {error}=await db.from("levelup_workshop_assignments").update({cancelled_at:new Date().toISOString()}).eq("participant_id",b.participant_id).eq("workshop",b.workshop).is("cancelled_at",null);
   if(error)throw error;
  }
  return json({assignments:await list([b.participant_id])});
 }catch(err){console.error("VCC assignment request failed",err instanceof Error?err.message:"database error");return json({error:"Workshop assignments are temporarily unavailable."},500)}
});