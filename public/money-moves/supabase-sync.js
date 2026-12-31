/* Uses the existing authenticated Money Moves module_progress row; the host owns local caching and merge. */
(() => {
 const SUPABASE_URL='https://dnijrzotfyvmmnmueknk.supabase.co';
 const SUPABASE_KEY='sb_publishable_qSEo4iczJBozMaSIvTKisw_BsJy-iPc';
 const MODULE_ID='money-moves',TOKEN_KEY='sb-dnijrzotfyvmmnmueknk-auth-token';
 const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 function storedSession(){try{const p=JSON.parse(localStorage.getItem(TOKEN_KEY)||'null');return p?.currentSession||p?.session||p}catch{return null}}
 function userId(){return storedSession()?.user?.id||null}
 async function session(expected){
  if(!client||!expected||userId()!==expected)return null;
  const {data,error}=await client.auth.getSession();if(error)throw error;
  if(data.session?.user?.id!==expected||userId()!==expected)throw Error('Account changed');
  return data.session;
 }
 window.MoneyMovesCloud={
  userId,storedSession,
  async load(expected,includeProfile=false){
   const s=await session(expected);if(!s){if(expected)throw Error('Session unavailable');return {signedIn:false,state:null,profile:null}}
   const result=await client.from('module_progress').select('journey_state,xp,is_complete,updated_at,completed_at,started_at').eq('user_id',expected).eq('module_id',MODULE_ID).maybeSingle();
   if(result.error)throw result.error;
   let name=s.user.user_metadata?.display_name||s.user.user_metadata?.full_name||'';
   if(includeProfile){try{const p=await client.from('profiles').select('display_name').eq('user_id',expected).maybeSingle();if(!p.error&&p.data?.display_name)name=p.data.display_name}catch{}}
   if(userId()!==expected)throw Error('Account changed');
   const row=result.data,j=row?.journey_state||{};
   return {signedIn:true,profile:{display_name:name},state:row?{...j,xp:Math.max(Number(j.xp)||0,Number(row.xp)||0),finished:j.finished===true||row.is_complete===true,completedAt:j.completedAt||row.completed_at||null,startedAt:j.startedAt||row.started_at,savedAt:j.savedAt||row.updated_at,accountId:expected}:null};
  },
  async save(state,expected){
   const s=await session(expected);if(!s)throw Error('Session unavailable');
   const now=new Date().toISOString();
   const payload={user_id:expected,module_id:MODULE_ID,journey_state:state,xp:Number(state.xp)||0,is_complete:state.finished===true,started_at:state.startedAt||now,completed_at:state.finished?(state.completedAt||now):null,updated_at:now};
   const {error}=await client.from('module_progress').upsert(payload,{onConflict:'user_id,module_id'});if(error)throw error;
   if(userId()!==expected)throw Error('Account changed');
   return {signedIn:true};
  }
 };
})();
