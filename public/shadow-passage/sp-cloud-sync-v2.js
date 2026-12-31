/* Account-scoped saves to the existing shadow-passage module_progress row. */
(() => {
'use strict';
const URL='https://dnijrzotfyvmmnmueknk.supabase.co', KEY='sb_publishable_qSEo4iczJBozMaSIvTKisw_BsJy-iPc', AUTH='sb-dnijrzotfyvmmnmueknk-auth-token', MODULE='shadow-passage',P=window.ShadowPassageProgress;
const client=window.supabase?.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
let queue=Promise.resolve(),lastIssued=0;
function storedSession(){try{const r=JSON.parse(localStorage.getItem(AUTH)||'null');return r?.currentSession||r?.session||r}catch{return null}}
const currentUser=()=>storedSession()?.user?.id||null;
const matches=id=>!!id&&currentUser()===id;
const read=async id=>{const {data,error}=await client.from('module_progress').select('journey_state,xp,is_complete,updated_at,completed_at').eq('user_id',id).eq('module_id',MODULE).maybeSingle();if(error)throw error;return data||null};
const scopedKey=id=>'level-up-shadow-passage-v2:'+id;
function local(id){if(!matches(id))return null;try{return JSON.parse(localStorage.getItem(scopedKey(id))||'null')}catch{return null}}
function mirror(id,state,now,pending=true){
 if(!matches(id))return false;
 try{localStorage.setItem(scopedKey(id),JSON.stringify(state))}catch{}
 if(window.LevelUpOfflineProgress?.currentUserId()===id)window.LevelUpOfflineProgress.save(MODULE,state,{xp:state.xp,isComplete:state.finished,completedAt:state.completionDate,updatedAt:now,pending});
 return true;
}
async function load(){
 const id=currentUser();if(!id)return {signedIn:false};
 let online=false,row=null;
 try{if(!client)throw Error('client unavailable');const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session||data.session.user.id!==id)return {signedIn:false};row=await read(id);online=true}catch{}
 if(!matches(id))return {signedIn:false};
 const cached=local(id),mirrorRow=window.LevelUpOfflineProgress?.currentUserId()===id?window.LevelUpOfflineProgress.get(MODULE):null;
 // No import of unscoped legacy browser state: it may belong to another participant.
 const offline=mirrorRow&&(!mirrorRow.user_id||mirrorRow.user_id===id)?P.fromRow(mirrorRow):null;
 if(!online&&!cached&&!offline)return {signedIn:true,userId:id,unavailable:true};
 const state=P.mergeCloud(P.mergeCloud(P.fromRow(row),cached),offline);
 const remote=P.fromRow(row);
 const changed=JSON.stringify(P.normalize(state))!==JSON.stringify(P.normalize(remote));
 return {signedIn:true,userId:id,state,online,needsSync:!!mirrorRow?.pending||!!(row&&changed)||(!row&&!!(cached||offline))};
}
function save(id,value){
 if(!matches(id))return Promise.resolve({synced:false});
 const now=new Date(lastIssued=Math.max(Date.now(),lastIssued+1)).toISOString(),state=P.normalize({...value,updatedAt:now});
 if(state.finished&&!state.completionDate)state.completionDate=now;
 mirror(id,state,now);
 const run=async()=>{
  if(!client||!matches(id))return {synced:false,state};
  try{
   const {data,error}=await client.auth.getSession();if(error||data.session?.user?.id!==id||!matches(id))return {synced:false,state};
   const row=await read(id);if(!matches(id))return {synced:false,state};
   const merged=P.mergeCloud(state,P.fromRow(row),true);merged.updatedAt=now;
   if(merged.finished&&!merged.completionDate)merged.completionDate=now;
   const {error:writeError}=await client.from('module_progress').upsert({user_id:id,module_id:MODULE,journey_state:merged,xp:merged.xp,is_complete:merged.finished,updated_at:now,completed_at:merged.finished?merged.completionDate:null},{onConflict:'user_id,module_id'});
   if(writeError)throw writeError;
   if(matches(id)&&local(id)?.updatedAt===now)mirror(id,merged,now,false);
   return {synced:true,state:merged};
  }catch{return {synced:false,state}}
 };
 queue=queue.then(run,run);return queue;
}
window.ShadowPassageCloud={load,save,currentUser,matches};
})();
