import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "https://esm.sh/@supabase/supabase-js@2.45.4";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const esc=(x:string)=>x.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const token=req.headers.get("x-levelup-alert-token")||"";
 if(!/^[0-9a-f]{64}$/.test(token))return json({error:"Forbidden"},403);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,"0")).join("");
 const {data:cfg,error:ce}=await db.from("levelup_coach_alert_config").select("token_hash,enabled").eq("id",true).maybeSingle();
 if(ce||cfg?.enabled!==true||cfg?.token_hash!==hash)return json({error:"Forbidden"},403);
 const key=Deno.env.get("RESEND_LEVELUP_COMMS_API_KEY");
 if(!key)return json({error:"MAIL_KEY_MISSING"},503);
 const {data:rows,error}=await db.rpc("claim_levelup_coach_alerts",{p_token:token});
 if(error)return json({error:"Claim failed"},503);
 const counts:Record<string,number>={};
 for(const n of rows||[]){
 let status="unknown",providerId=null;
 try{
 const {data:targets,error:te}=await db.rpc("levelup_alert_recipient",{p_person:n.person_key});
 if(te)throw Error("Lookup failed");
 const j=targets?.length===1?targets[0]:null;
 if(!j||j.staff_id!==n.staff_id||j.recipient_email!==n.recipient_email||j.credential_scope!==n.credential_scope)status="disabled";
 else{
 // Only authorized organizational inboxes receive the limited participant identifier.
 const rawName=String(j.display_name||"").trim();
 const candidate=rawName.split(/\s+/u)[0]||"";
 const firstName=/^[^@\s]+@eckerd\.org$/i.test(n.recipient_email)&&!rawName.includes(",")&&/^\p{L}[\p{L}\p{M}'’\-]{0,39}$/u.test(candidate)?candidate:"";
 const title=String(n.title).slice(0,160),url="https://coach.levelupcareers.org/";
 const activity=firstName?firstName+" completed "+title:"An assigned participant completed "+title;
 const date=new Intl.DateTimeFormat("en-US",{dateStyle:"long",timeZone:"America/Phoenix"}).format(new Date(n.completed_at));
 const subject="[Level Up] Assigned participant milestone";
 const text="Your participants are leveling up!\n\n"+activity+"\n"+date+"\n\nNo immediate action is required. Visit Coach View whenever you're ready to review progress: "+url+"\nManage your email preferences in Communications Center.";
 const html='<html><body style="margin:0;background:#eef2f6;font-family:Arial,sans-serif;color:#182d45"><table role="presentation" width="100%"><tr><td align="center" style="padding:24px"><table role="presentation" width="100%" style="max-width:600px;background:white"><tr><td style="background:#101d40;color:white;padding:28px;text-align:center"><p style="color:#60d9d0">LEVEL UP • COACH UPDATE</p><h1>Your participants are leveling up!</h1></td></tr><tr><td style="padding:24px"><p>Great news! One of your assigned participants has achieved another milestone.</p><p style="background:#edf6f6;padding:16px"><strong>'+esc(activity)+'</strong><br><span style="font-size:13px;color:#526174">'+esc(date)+'</span></p><p>No immediate action is required. Visit Coach View whenever you are ready to review progress.</p><p><a href="'+url+'" style="display:inline-block;background:#087f82;color:white;padding:14px;text-decoration:none">OPEN COACH VIEW</a></p><p style="font-size:12px;color:#526174">Assigned participant alerts can be turned off in Communications Center.</p></td></tr></table></td></tr></table></body></html>';
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"levelup-coach-alert/"+n.id},body:JSON.stringify({from:"Level Up Career Services <admin@levelupcareers.org>",to:[n.recipient_email],subject,text,html,tags:[{name:"type",value:"levelup_coach_alert"}]}),signal:AbortSignal.timeout(8000)});
 const b=await r.json().catch(()=>({}));
 if(r.ok&&typeof b.id==="string"){status="sent";providerId=b.id;}else if(r.status>=400&&r.status<500&&r.status!==429)status="failed";
 }
 }catch(_){}
 const {error:ue}=await db.from("levelup_coach_alert_queue").update({status,provider_id:providerId,processed_at:new Date().toISOString()}).eq("id",n.id).eq("status","reserved");
 if(ue){counts["record_error"]=(counts["record_error"]||0)+1;continue;}
 counts[status]=(counts[status]||0)+1;
 }
 return json({processed:(rows||[]).length,counts});
});