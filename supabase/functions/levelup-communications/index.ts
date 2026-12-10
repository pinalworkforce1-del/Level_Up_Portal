import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "https://esm.sh/@supabase/supabase-js@2.45.4";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const PORTAL="https://pinalworkforce1-del.github.io/Level_Up_Portal/";
const FROM="Level Up Career Services <admin@levelupcareers.org>";
const origins=new Set(["https://coach.levelupcareers.org","https://pinalworkforce1-del.github.io"]);
type EmailTemplate={group:string,label:string,subject:string,heading:string,body:string,cta:string,url?:string,secondary?:boolean,steps?:string[][],regionForm?:boolean};
const templates:Record<string,EmailTemplate>={
  "wex": {
    "group": "Getting started",
    "label": "Welcome — WEX Preparation",
    "subject": "Get ready for your work experience with Level Up",
    "heading": "Your next opportunity starts here.",
    "body": "Prepare for your Work Experience (WEX) through seven activities in Opportunity City. Complete them in the order shown on your map. Completing these activities does not guarantee a placement.",
    "cta": "ENTER OPPORTUNITY CITY",
    "url": "https://pinalworkforce1-del.github.io/Level_Up_Portal/",
    "steps": [
      [
        "Choose your experience",
        "Where available, choose Immersive for stories and interactive environments or Classic for a more direct activity-focused experience. You can switch without restarting your saved progress."
      ],
      [
        "Discovery",
        "Identify your interests, strengths and skills."
      ],
      [
        "Resume District",
        "Build a professional résumé."
      ],
      [
        "Confidence Checkpoint",
        "Build confidence in your abilities."
      ],
      [
        "Interview Arena",
        "Practice interview skills."
      ],
      [
        "First Day Challenge",
        "Prepare for expectations at work."
      ],
      [
        "Shadow Passage",
        "Practice workplace decisions."
      ],
      [
        "Money Moves",
        "Build practical money habits."
      ]
    ],
    "regionForm": false
  },
  "career_start": {
    "group": "Getting started",
    "label": "Career Tree — Start Here & Freeplay",
    "subject": "Your career journey starts here",
    "heading": "Discover your potential.",
    "body": "Start with your local orientation and interest form, then complete Discover Me and explore Career Tree at your own pace.",
    "cta": "OPEN CAREER TREE",
    "url": "https://start.levelupcareers.org/",
    "steps": [
      [
        "Orientation video and Interest Form",
        "Open Start Here on Career Tree, select your local program and watch the orientation video and submit the Interest Form."
      ],
      [
        "Choose your experience",
        "Where available, choose Immersive for stories and interactive environments or Classic for a more direct activity-focused experience. You can switch without restarting your saved progress."
      ],
      [
        "Discover Me",
        "Complete the O*NET Mini Interest Profiler, then complete your Mind Map / My Path Forward reflection if available."
      ],
      [
        "Explore Careers",
        "Connect interests and preferences with career possibilities."
      ],
      [
        "Work + Life Plan",
        "Explore wages, costs and your future goals."
      ],
      [
        "Career Quest",
        "Practice workplace readiness and success skills."
      ]
    ],
    "regionForm": true
  },
  "career_guided": {
    "group": "Coach-directed assignments",
    "label": "Career Tree — Coach-Guided Journey",
    "subject": "Your coach-guided career journey",
    "heading": "One step at a time.",
    "body": "Your coach recommends completing the activities below in order. You may still explore the freeplay destinations at any time.",
    "cta": "BEGIN YOUR CAREER JOURNEY",
    "url": "https://start.levelupcareers.org/",
    "steps": [
      [
        "Orientation video and Interest Form",
        "Open Start Here on Career Tree, select your local program and watch the orientation video and submit the Interest Form."
      ],
      [
        "Choose your experience",
        "Where available, choose Immersive for stories and interactive environments or Classic for a more direct activity-focused experience. You can switch without restarting your saved progress."
      ],
      [
        "Discover Me",
        "Complete the O*NET Mini Interest Profiler, then complete your Mind Map / My Path Forward reflection if available."
      ],
      [
        "Explore Careers",
        "Connect interests and preferences with career possibilities."
      ],
      [
        "Work + Life Plan",
        "Explore wages, costs and your future goals."
      ],
      [
        "Career Quest",
        "Practice workplace readiness and success skills."
      ]
    ],
    "regionForm": true
  },
  "next": {
    "group": "Coach-directed assignments",
    "label": "Your Next Level Up Activity",
    "subject": "Your next Level Up activity",
    "heading": "Keep building your skills.",
    "body": "Your coach has shared your next activity in the personal message below. Follow your coach’s instructions and save your progress.",
    "cta": "OPEN LEVEL UP",
    "url": "https://start.levelupcareers.org/",
    "steps": [],
    "regionForm": false
  },
  "appointment": {
    "group": "Engagement",
    "label": "Coach Appointment Reminder",
    "subject": "Your Career Coach appointment",
    "heading": "Let's talk about your future.",
    "body": "Review the appointment details in your coach’s message. Bring your questions and let your coach know if you need to reschedule.",
    "cta": "OPEN CAREER TREE",
    "url": "https://start.levelupcareers.org/",
    "steps": [],
    "regionForm": false
  },
  "followup": {
    "group": "Engagement",
    "label": "Keep Leveling Up",
    "subject": "Keep leveling up!",
    "heading": "Small steps. Real progress.",
    "body": "Return to your learning journey and continue your activities. Your coach is here to support you.",
    "cta": "CONTINUE LEVEL UP",
    "url": "https://pinalworkforce1-del.github.io/Level_Up_Portal/",
    "steps": [],
    "regionForm": false
  },
  "reengage": {
    "group": "Engagement",
    "label": "Let's Reconnect",
    "subject": "Let's reconnect with Level Up",
    "heading": "Your journey is still yours.",
    "body": "We would love to reconnect and help you identify your next step. Reply to your coach if you would like to talk.",
    "cta": "RETURN TO LEVEL UP",
    "url": "https://start.levelupcareers.org/",
    "steps": [],
    "regionForm": false
  },
  "wex_complete": {
    "group": "Recognition",
    "label": "Congratulations — WEX Preparation Complete",
    "subject": "Congratulations on completing WEX preparation!",
    "heading": "Celebrate your achievement.",
    "body": "You have completed the Opportunity City WEX preparation activities. Talk with your coach about your next step and any placement requirements.",
    "cta": "VIEW YOUR JOURNEY",
    "url": "https://pinalworkforce1-del.github.io/Level_Up_Portal/",
    "steps": [],
    "regionForm": false
  },
  "career_milestone": {
    "group": "Recognition",
    "label": "Congratulations — Career Exploration Milestone",
    "subject": "Celebrate your career exploration progress",
    "heading": "You're moving forward.",
    "body": "You've taken another step toward understanding your career possibilities. Review your progress and discuss your next steps with your coach.",
    "cta": "OPEN CAREER TREE",
    "url": "https://start.levelupcareers.org/",
    "steps": [],
    "regionForm": false
  },
  "resume": {
    "group": "Recognition",
    "label": "Your Résumé Is Ready",
    "subject": "Your résumé is ready to review",
    "heading": "Show what you bring.",
    "body": "Review your résumé with your coach, make any needed updates and prepare to share it with employers when you're ready.",
    "cta": "OPEN LEVEL UP",
    "url": "https://pinalworkforce1-del.github.io/Level_Up_Portal/",
    "steps": [],
    "regionForm": false
  },
  "personal": {
    "group": "General communications",
    "label": "A Message From Your Coach",
    "subject": "A message from your Career Coach",
    "heading": "A message from your coach",
    "body": "",
    "cta": "OPEN LEVEL UP",
    "url": "https://start.levelupcareers.org/",
    "steps": [],
    "regionForm": false
  },
  "ready2work": {
    "group": "Workplace readiness & success",
    "label": "Let's Get Ready 2 Work!",
    "subject": "Let's Get Ready 2 Work!",
    "heading": "Your next opportunity awaits.",
    "body": "Build your employment readiness skills in Career Quest. Complete the three Ready 2 Work experiences.",
    "cta": "OPEN CAREER QUEST",
    "url": "https://start.levelupcareers.org/",
    "steps": [
      [
        "Choose your experience",
        "Where available, choose Immersive for stories and interactive environments or Classic for a more direct activity-focused experience. You can switch without restarting your saved progress."
      ],
      [
        "Soft Skills Synergy",
        "Practice communication, teamwork and workplace decisions."
      ],
      [
        "Resume Rise",
        "Build and refine your résumé."
      ],
      [
        "Interview Intelligence",
        "Practice answering interview questions with confidence."
      ]
    ],
    "regionForm": false
  },
  "first30": {
    "group": "Workplace readiness & success",
    "label": "Start Strong — The First 30",
    "subject": "Start strong in your new opportunity",
    "heading": "Start strong. Build trust. Succeed.",
    "body": "Whether you are beginning a Work Experience (WEX) or a new job, explore The First 30 in Career Quest. Practice reliability, communication, feedback and building trust during ten workplace checkpoints.",
    "cta": "OPEN CAREER QUEST",
    "url": "https://start.levelupcareers.org/",
    "steps": [
      [
        "The First 30",
        "Develop habits that support success in work experience and employment."
      ]
    ],
    "regionForm": false
  },
  "quest": {
    "group": "Workplace readiness & success",
    "label": "Career Quest — Workplace Success",
    "subject": "Your workplace success journey",
    "heading": "Prepare for work. Succeed at work.",
    "body": "Explore Ready 2 Work and The First 30. Build confidence before starting a job or WEX and develop habits for success once you begin.",
    "cta": "OPEN CAREER QUEST",
    "url": "https://start.levelupcareers.org/",
    "steps": [
      [
        "Choose your experience",
        "Where available, choose Immersive for stories and interactive environments or Classic for a more direct activity-focused experience. You can switch without restarting your saved progress."
      ],
      [
        "Soft Skills Synergy",
        "Practice communication, teamwork and workplace decisions."
      ],
      [
        "Resume Rise",
        "Build and refine your résumé."
      ],
      [
        "Interview Intelligence",
        "Practice answering interview questions with confidence."
      ],
      [
        "The First 30",
        "Practice workplace habits for a successful start in WEX or employment."
      ]
    ],
    "regionForm": false
  }
};
type TemplateKey=keyof typeof templates;
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const clean=(v:unknown,max:number)=>typeof v==="string"?v.trim().slice(0,max):"";
const emailOk=(v:string)=>v.length<=254&&/^[^\s@<>,";]+@[^\s@<>,";]+\.[^\s@<>,";]+$/.test(v)&&!/[\r\n]/.test(v);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const digest=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))),x=>x.toString(16).padStart(2,"0")).join("");
function render(t:EmailTemplate,name:string,note:string,coach:string,reply:string,region:any){
 const greeting=name?"Hi "+name+",":"Hello,";
 const footer="Completing Level Up activities does not guarantee program eligibility, enrollment, placement, services or funding.";
 const url=t.url||PORTAL;
 const steps=t.steps||[];
 const form=t.regionForm?String(region.interest_url):'';
 const text=[greeting,t.heading,t.body,...steps.map(x=>x[0]+": "+x[1]),note,"Thank you,\n"+coach+"\nCareer Coach\n"+reply,t.cta+": "+url,form?"LOCAL ORIENTATION & INTEREST FORM: "+form:"",footer,"If you no longer wish to receive follow-up communications, please reply to your Career Coach."].filter(Boolean).join("\n\n");
 const button=(label:string,link:string)=>'<table role="presentation" align="center" cellspacing="0" cellpadding="0"><tr><td bgcolor="#087f82" style="border-radius:6px"><a href="'+esc(link)+'" style="display:inline-block;padding:16px 24px;color:#fff;text-decoration:none;font-weight:bold">'+esc(label)+'</a></td></tr></table>';
 const stepHtml=steps.map(x=>'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:12px"><tr><td style="padding:14px;background:#edf6f6;border-radius:8px;border-left:4px solid #087f82"><strong style="color:#123c52">'+esc(x[0])+'</strong><p style="margin:6px 0 0;line-height:1.5">'+esc(x[1])+'</p></td></tr></table>').join("");
 const html='<!doctype html><html lang="en"><body style="margin:0;background:#eef2f6;font-family:Arial,sans-serif;color:#182d45"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff"><tr><td align="center" style="background:#101d40;color:#fff;padding:28px 22px"><p style="font-weight:bold;color:#60d9d0;letter-spacing:2px">LEVEL UP • '+esc(t.group.toUpperCase())+'</p><h1 style="font-size:28px;color:#fff">'+esc(t.heading)+'</h1></td></tr><tr><td style="padding:24px;line-height:1.65;font-size:15px"><p>'+esc(greeting)+'</p>'+(t.body?'<p>'+esc(t.body)+'</p>':'')+stepHtml+(note?'<p style="padding:14px;background:#f1f5f9;border-radius:8px">'+esc(note).replace(/\n/g,"<br>")+'</p>':'')+button(t.cta,url)+'<p style="font-size:12px;color:#526174;overflow-wrap:anywhere">Or open: <a href="'+esc(url)+'" style="color:#087f82">'+esc(url)+'</a></p>'+(form?button('LOCAL ORIENTATION & INTEREST FORM',form)+'<p style="font-size:12px;color:#526174">'+esc(region.label)+'</p>':'')+'<p>Thank you,<br><strong>'+esc(coach)+'</strong><br>Career Coach<br>'+esc(reply)+'</p></td></tr><tr><td style="padding:20px;background:#e7edf3;font-size:12px;line-height:1.6;color:#526174">LEVEL UP | Participant Communications<br>'+esc(footer)+'<br>If you no longer wish to receive follow-up communications, please reply to your Career Coach.</td></tr></table></td></tr></table></body></html>';
 return {html,text};
}

function enabled(coach:string,r:any){return /^[^@\s]+@eckerd\.org$/i.test(coach)&&r.participant_send_enabled===true&&Deno.env.get("LEVELUP_COMMS_PARTICIPANT_SEND_ENABLED")!=="false";}
async function resolvePerson(key:string){
 if(!/^(auth|fac):[0-9a-f-]{36}$/i.test(key)||!uuid.test(key.slice(key.indexOf(":")+1)))return null;
 const id=key.split(":")[1];
 if(key.startsWith("auth:")){
  const {data,error}=await db.from("profiles").select("user_id,display_name,email,county,role").eq("user_id",id).maybeSingle();
  if(error)throw error;if(!data||data.role!=="participant")return null;
  const {data:linked,error:le}=await db.from("facilitated_participants").select("county").eq("auth_user_id",id);
  if(le)throw le;
  const counties=[...new Set([data.county,...(linked||[]).map(x=>x.county)].filter(Boolean))];
  if(counties.length!==1)return null;
  return {...data,county:counties[0]};
 }
 const {data,error}=await db.from("facilitated_participants").select("id,display_name,email,county,auth_user_id").eq("id",id).maybeSingle();
 if(error)throw error;if(!data)return null;
 if(data.auth_user_id)return await resolvePerson("auth:"+data.auth_user_id);
 return data.county?data:null;
}
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin","Access-Control-Allow-Origin":origins.has(origin)?origin:"https://coach.levelupcareers.org","Access-Control-Allow-Headers":"content-type, authorization, apikey, x-levelup-staff-token","Access-Control-Allow-Methods":"POST, OPTIONS"};
 const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!origins.has(origin))return reply({error:"Origin not allowed"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
 const token=req.headers.get("x-levelup-staff-token")||"";
 if(!token||token.length>512)return reply({error:"Staff session required"},401);
 const {data:session,error:se}=await db.from("levelup_staff_sessions").select("staff_id,expires_at,revoked_at").eq("token_hash",await digest(token)).maybeSingle();
 if(se||!session||session.revoked_at||!Number.isFinite(Date.parse(session.expires_at))||Date.parse(session.expires_at)<=Date.now())return reply({error:"Staff session expired"},401);
 const {data:staff,error:ae}=await db.from("levelup_staff_directory").select("id,email_normalized,display_name,role,enabled,county_scope").eq("id",session.staff_id).maybeSingle();
 if(ae||!staff?.enabled||!["coach","admin"].includes(staff.role)||!emailOk(staff.email_normalized))return reply({error:"Coach View access required"},403);
 const coach=staff.email_normalized.toLowerCase(),coachName=clean(staff.display_name,120)||"Your Career Coach";
 const {data:regions,error:re}=await db.from("levelup_comms_regions").select("region_key,credential_scope,label,interest_url,participant_send_enabled").eq("enabled",true);
 if(re)return reply({error:"Regional profiles unavailable"},503);
 const allowed=(regions||[]).filter(r=>staff.county_scope===null||r.credential_scope===staff.county_scope);
 if(!allowed.length)return reply({error:"No authorized regional profiles"},403);
 const raw=await req.text();if(raw.length>16000)return reply({error:"Request too large"},413);
 const b=JSON.parse(raw);
 if(b.action==="alert_preference"){
 if(typeof b.enabled!=="boolean")return reply({error:"Choose an alert preference"},400);
 const {error}=await db.from("levelup_coach_alert_preferences").upsert({staff_id:staff.id,enabled:b.enabled,updated_at:new Date().toISOString()},{onConflict:"staff_id"});
 if(error)return reply({error:"Alert preference could not be saved"},503);
 return reply({alert_enabled:b.enabled});
 }
 if(b.action==="config"){
 const {data:pref,error:pe}=await db.from("levelup_coach_alert_preferences").select("enabled").eq("staff_id",staff.id).maybeSingle();
 if(pe)return reply({error:"Alert preferences unavailable"},503);
 return reply({alert_enabled:pref?.enabled!==false,alert_eligible:/^[^@\s]+@eckerd\.org$/i.test(coach),templates:Object.entries(templates).map(([key,t])=>({key,label:t.label,subject:t.subject,group:t.group})),regions:allowed.map(r=>({key:r.region_key,label:r.label,scope:r.credential_scope,participant_send_enabled:enabled(coach,r)})),coach_email:coach,test_email:coach,from:FROM});}
 if(b.action==="history"){
 const {data,error}=await db.from("levelup_comms_log").select("id,region_key,recipient_email,intended_recipient_email,subject,template_key,mode,status,created_at").eq("staff_id",staff.id).in("region_key",allowed.map(r=>r.region_key)).order("created_at",{ascending:false}).limit(50);
 return error?reply({error:"History unavailable"},503):reply({history:data});
 }
 if(b.action==="participants"){
 // Roster intentionally contains only scoped participant names and keys, never progress evidence.
 const scopes=[...new Set(allowed.map(r=>r.credential_scope))];
 const [a,f]=await Promise.all([db.from("profiles").select("user_id,display_name,county").eq("role","participant").in("county",scopes).limit(500),db.from("facilitated_participants").select("id,display_name,county,auth_user_id").in("county",scopes).is("auth_user_id",null).limit(500)]);
 if(a.error||f.error)return reply({error:"Participant list unavailable"},503);
 return reply({participants:[...(a.data||[]).map(x=>({key:"auth:"+x.user_id,name:x.display_name||"Participant",scope:x.county})),...(f.data||[]).map(x=>({key:"fac:"+x.id,name:x.display_name||"Participant",scope:x.county}))]});
 }
 if(b.action!=="preview"&&b.action!=="send")return reply({error:"Unsupported action"},400);
 const region=allowed.find(r=>r.region_key===b.region_key);
 if(!region)return reply({error:"Select an authorized regional profile"},403);
 const key=clean(b.template,50);
 if(!Object.prototype.hasOwnProperty.call(templates,key))return reply({error:"Select an approved template"},400);
 const t=templates[key],person=clean(b.person_key,45);
 let name=clean(b.name,120),to=clean(b.email,254).toLowerCase();
 if(person){
  const j=await resolvePerson(person);
  if(!j||j.county!==region.credential_scope)return reply({error:"Participant is not available in the selected region"},403);
  name=clean(j.display_name,120);to=clean(j.email,254).toLowerCase();
 }
 if(!emailOk(to))return reply({error:"Enter a valid participant email"},400);
 const subject=clean(b.subject,150)||t.subject,note=clean(b.note,2000);
 if(/[\r\n]/.test(subject))return reply({error:"Invalid subject"},400);
 if(["personal","next"].includes(key)&&!note)return reply({error:"Enter your personal message or activity instructions."},400);
 const mode=b.mode==="participant"?"participant":"test";
 if(mode==="participant"&&!enabled(coach,region))return reply({error:"Participant sending is not enabled for this profile"},403);
 const dest=mode==="test"?coach:to;
 const finalSubject=mode==="test"?"[TEST] "+subject:subject;
 const {html,text}=render(t,name,note,coachName,coach,region);
 const previewId=await digest(JSON.stringify([staff.id,coach,region.region_key,person,to,dest,key,finalSubject,html,mode]));
 if(b.action==="preview")return reply({html,subject:finalSubject,to:dest,intended_recipient:to,reply_to:coach,preview_id:previewId,mode});
 if(b.confirmed!==true||b.preview_id!==previewId||!uuid.test(clean(b.request_id,36)))return reply({error:"Preview and confirm the current email before sending"},400);
 const apiKey=Deno.env.get("RESEND_LEVELUP_COMMS_API_KEY");
 if(!apiKey)return reply({error:"Email sending is not configured (MAIL_KEY_MISSING)."},503);
 const id=b.request_id;
 const {data:reservation,error:reserveError}=await db.rpc("reserve_levelup_comms",{p_id:id,p_staff:staff.id,p_coach:coach,p_region:region.region_key,p_person:person||null,p_to:dest,p_intended:to,p_template:key,p_subject:finalSubject,p_mode:mode});
 if(reserveError)return reply({error:"Send reservation unavailable. No email submitted."},503);
 if(reservation!=="reserved")return reply({error:reservation==="duplicate"?"This request was already submitted. Check history.":reservation==="forbidden"?"Sending is not authorized.":"Pilot sending limit reached."},409);
 let status="unknown",providerId:null|string=null;
 try{
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json","Idempotency-Key":"levelup-comms/"+id},body:JSON.stringify({from:FROM,to:[dest],reply_to:coach,subject:finalSubject,html,text,tags:[{name:"type",value:"levelup_coach_comms"},{name:"mode",value:mode},{name:"region",value:region.region_key}]}),signal:AbortSignal.timeout(12000)});
 const result=await response.json().catch(()=>({}));
 if(response.ok&&typeof result.id==="string"){status="accepted";providerId=result.id;}else if(response.status>=400&&response.status<500&&response.status!==429)status="failed";
 }catch(_){}
 const {error:updateError}=await db.from("levelup_comms_log").update({status,provider_id:providerId,updated_at:new Date().toISOString()}).eq("id",id).eq("staff_id",staff.id);
 if(updateError)return reply({status:"unknown",error:"Send outcome could not be recorded. Do not retry until checked."},502);
 return reply({status,id,...(status==="failed"?{error:"Email could not be sent. Contact your administrator."}:status==="unknown"?{error:"Email submission outcome unknown. Check history before retrying."}:{})},status==="accepted"?200:502);
 }catch(_){return reply({error:"Communication request could not be processed"},400);}
});
