(() => {
  'use strict';

  const SUPABASE_URL = 'https://dnijrzotfyvmmnmueknk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_qSEo4iczJBozMaSIvTKisw_BsJy-iPc';
  const AUTH_KEY = 'sb-dnijrzotfyvmmnmueknk-auth-token';
  const CONTRACT = 'career-tree/v1';
  const MODULE_IDS = new Set(['discover-me', 'explore-careers', 'work-life-plan', 'my-path-forward', 'career-quest:electrician']);

  function session() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const current = parsed?.currentSession || parsed?.session || parsed;
      if (!current?.access_token || !current?.user?.id) return null;
      return current;
    } catch (_) {
      return null;
    }
  }

  const protectedModules = new Set(['discover-me','explore-careers']);
  const pendingWrites = new Map();
  let ready = Promise.resolve({ok:true});
  let owner = session()?.user?.id || null;
  function envelope(moduleId, data, updatedAt) {
    return {
      schema_version: 1,
      write_protocol: 2,
      contract: CONTRACT,
      experience: moduleId,
      updated_at: updatedAt,
      data: data || {}
    };
  }

  function localRow(moduleId, journeyState, options) {
    const now = options.updatedAt || new Date().toISOString();
    return window.LevelUpOfflineProgress?.save(moduleId, journeyState, {
      xp: Math.max(0, Number(options.xp || 0) || 0),
      isComplete: Boolean(options.isComplete),
      completedAt: options.isComplete ? (options.completedAt || now) : null,
      updatedAt: now
    }) || {
      module_id: moduleId,
      journey_state: journeyState,
      xp: Math.max(0, Number(options.xp || 0) || 0),
      is_complete: Boolean(options.isComplete),
      completed_at: options.isComplete ? (options.completedAt || now) : null,
      updated_at: now,
      pending: true
    };
  }

  async function readCloud(moduleId) {
    const active=session();
    if(!MODULE_IDS.has(moduleId)||!navigator.onLine||!active)return {ok:false,row:null};
    try{
      const url=new URL(SUPABASE_URL+'/rest/v1/module_progress');
      url.searchParams.set('select','module_id,journey_state,xp,is_complete,updated_at,completed_at');
      url.searchParams.set('user_id','eq.'+active.user.id);
      url.searchParams.set('module_id','eq.'+moduleId);
      const response=await fetch(url,{cache:'no-store',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+active.access_token}});
      if(!response.ok||session()?.user?.id!==active.user.id)return {ok:false,row:null};
      const rows=await response.json();
      return {ok:Array.isArray(rows),row:Array.isArray(rows)?rows[0]||null:null};
    }catch{return {ok:false,row:null};}
  }
  async function load(moduleId){return (await readCloud(moduleId)).row;}
  async function push(row) {
    if(!row||!MODULE_IDS.has(row.module_id)||!navigator.onLine)return {synced:false,reason:'offline'};
    const active=session(),id=row.module_id;
    if(!active||active.user.id!==owner||(row.user_id&&row.user_id!==owner))return {synced:false,reason:'account-changed'};
    let remote=null;
    if(protectedModules.has(id)){
      const current=await readCloud(id);
      if(!current.ok)return {synced:false,reason:'cloud-read-failed'};
      remote=current.row;
      const helper=window.CareerTreeRestore;
      if(!helper||!helper.meaningful(id,row))return {synced:false,reason:'empty-draft'};
      row=helper.merge(id,remote,row);
      if(remote&&JSON.stringify(helper.payload(row))===JSON.stringify(helper.payload(remote))&&row.is_complete===remote.is_complete){
        return {synced:true,reason:'already-current'};
      }
      // A stale client may not replace a record changed after its last read.
    }
    if(session()?.user?.id!==owner)return {synced:false,reason:'account-changed'};
    const payload={user_id:owner,module_id:id,journey_state:{...row.journey_state,write_protocol:2},xp:Math.max(0,Number(row.xp||0)||0),is_complete:Boolean(row.is_complete),updated_at:row.updated_at||new Date().toISOString(),completed_at:row.is_complete?(row.completed_at||row.updated_at||new Date().toISOString()):null};
    try{
      const url=new URL(SUPABASE_URL+'/rest/v1/module_progress');
      const cas=protectedModules.has(id)&&remote;
      if(cas){url.searchParams.set('user_id','eq.'+owner);url.searchParams.set('module_id','eq.'+id);url.searchParams.set('updated_at','eq.'+remote.updated_at);}
      else url.searchParams.set('on_conflict','user_id,module_id');
      const response=await fetch(url,{method:cas?'PATCH':'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+active.access_token,'Content-Type':'application/json',Prefer:cas?'return=representation':protectedModules.has(id)?'resolution=ignore-duplicates,return=representation':'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(payload)});
      if(!response.ok)return {synced:false,reason:'http-'+response.status};
      if(protectedModules.has(id)){
        const rows=await response.json();
        if(!Array.isArray(rows)||rows.length!==1)return {synced:false,reason:'cloud-conflict'};
      }
      return {synced:true};
    }catch{return {synced:false,reason:'network-error'};}
  }
  function enqueue(row){
    const id=row.module_id;
    const previous=pendingWrites.get(id)||Promise.resolve();
    const task=previous.catch(()=>{}).then(async()=>{
      const result=await push(row);
      const latest=window.LevelUpOfflineProgress?.get(id);
      if(result.synced&&session()?.user?.id===owner&&latest?.updated_at===row.updated_at)window.LevelUpOfflineProgress?.markSynced(id);
      return result;
    });
    pendingWrites.set(id,task);
    task.finally(()=>{if(pendingWrites.get(id)===task)pendingWrites.delete(id);});
    return task;
  }
  async function save(moduleId,data,options={}){
    if(!MODULE_IDS.has(moduleId))throw new Error('Unknown Career Tree module id: '+moduleId);
    const restored=await ready;
    if(!restored.ok||session()?.user?.id!==owner)return {synced:false,reason:'restore-or-account'};
    const updatedAt=options.updatedAt||new Date().toISOString();
    const journeyState=envelope(moduleId,data,updatedAt);
    if(protectedModules.has(moduleId)){
      const candidate={journey_state:journeyState,is_complete:Boolean(options.isComplete)};
      const helper=window.CareerTreeRestore;
      if(!helper?.meaningful(moduleId,candidate))return {synced:false,reason:'empty-draft'};
      const baseline=restored.selected?.[moduleId];
      // Preserve the last completed assessment during a retake; partial retake stays browser-local.
      if(moduleId==='discover-me'&&baseline?.is_complete&&!options.isComplete)return {synced:false,reason:'retake-in-progress'};
    }
    const row=localRow(moduleId,journeyState,{...options,updatedAt});
    const result=await enqueue(row);
    try{window.dispatchEvent(new CustomEvent('career-tree-cloud-sync',{detail:{moduleId,...result}}));}catch{}
    return {row,...result};
  }
  async function flush() {
    const restored=await ready;
    if (!restored.ok || !navigator.onLine || session()?.user?.id!==owner) return [];
    const pending = (window.LevelUpOfflineProgress?.list?.() || []).filter(row => row?.pending && MODULE_IDS.has(row.module_id));
    const results = [];
    for (const row of pending) results.push({ moduleId: row.module_id, ...(await enqueue(row)) });
    return results;
  }

  window.LevelUpCareerTreeSync = { contract: CONTRACT, moduleIds: [...MODULE_IDS], save, load, flush, session, readCloud, get ready(){return ready;} };
  if(window.CareerTreeRestore){ready=Promise.resolve(window.LevelUpCareerTreeAuth?.ready).then(()=>window.CareerTreeRestore.restore(window.LevelUpCareerTreeSync)).catch(()=>({ok:false,reason:'restore-failed'}));}
  void ready.then(async result=>{if(!result.ok)return;for(const item of result.recovery||[]){await save(item.id,window.CareerTreeRestore.payload(item.row),{isComplete:item.row.is_complete,completedAt:item.row.completed_at,updatedAt:item.row.updated_at});}});
  window.addEventListener('online', () => { void flush(); });
  if (navigator.onLine) void flush();
})();
