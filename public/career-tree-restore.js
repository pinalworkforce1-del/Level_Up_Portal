/* Restore Career Tree v1 projections before module UI initialization.
   Never assign unowned browser records to a different participant. */
(function(root){
'use strict';
const LEGACY='level-up-career-skill-tree-v1',NEXT='level-up-career-tree-next-v1',GEO='level-up-career-tree-geography-v1',OWNER='level-up-career-tree-owner-v1';
const modules=['discover-me','explore-careers'];
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const array=x=>Array.isArray(x)?x:[];
const timestamp=x=>Date.parse(x||'')||0;
const rowTime=r=>timestamp(r?.journey_state?.updated_at||r?.updated_at);
const payload=r=>r?.journey_state?.contract==='career-tree/v1'?object(r.journey_state.data):{};
const reflectKey=r=>r?.code&&r?.geographyKey&&r?.savedAt?String(r.geographyKey)+'|'+String(r.code):null;
function reflections(rows){const out={};for(const r of array(rows)){const k=reflectKey(r);if(k&&(!out[k]||timestamp(r.savedAt)>timestamp(out[k].savedAt)))out[k]=r;}return out;}
function answers(d){return Object.fromEntries(Object.entries(object(d.answers)).filter(([k,v])=>/^([1-9]|[12][0-9]|30)$/.test(k)&&Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=5));}
function meaningful(id,r){const d=payload(r);return id==='discover-me'?Object.keys(answers(d)).length>0||r?.is_complete: id==='explore-careers'?array(d.saved_careers).length>0||Object.keys(reflections(d.occupation_reflections)).length>0||Object.values(object(d.preferences)).some(Boolean):false;}
function merge(id,cloud,local){
 if(!meaningful(id,local))return cloud||null;
 if(!meaningful(id,cloud))return local;
 const c=payload(cloud),l=payload(local);
 if(id==='discover-me'){
   if(cloud.is_complete&&!local.is_complete)return cloud;
   if(local.is_complete&&!cloud.is_complete)return local;
   // Completed results are authoritative; only a newer completed retake can replace them.
   if(cloud.is_complete&&local.is_complete)return timestamp(l.completion_timestamp)>timestamp(c.completion_timestamp)?local:cloud;
   const cn=Object.keys(answers(c)).length,ln=Object.keys(answers(l)).length;
   return ln>cn?local:cn>ln?cloud:rowTime(local)>rowTime(cloud)?local:cloud;
 }
 const newer=rowTime(local)>rowTime(cloud)?local:cloud;
 const d={...payload(newer)},both=reflections([...array(c.occupation_reflections),...array(l.occupation_reflections)]);
 d.occupation_reflections=Object.values(both);
 // Preserve prior saved careers when recovering a completed snapshot from an empty session.
 d.saved_careers=array(d.saved_careers).slice(0,5);
 if(!d.saved_careers.length&&newer===cloud&&array(l.occupation_reflections).length&&!array(c.occupation_reflections).length)d.saved_careers=array(l.saved_careers).slice(0,5);
 const complete=d.occupation_reflections.length>0||Boolean(cloud.is_complete||local.is_complete);
 d.progress={...object(d.progress),status:complete?'complete':d.saved_careers.length?'in_progress':'not_started',careers_saved:d.saved_careers.length,occupations_reflected:d.occupation_reflections.length};
 const dates=[cloud.completed_at,local.completed_at,...d.occupation_reflections.map(x=>x.savedAt)].filter(Boolean).sort();
 return {...newer,is_complete:complete,completed_at:complete?dates[0]||null:null,journey_state:{...newer.journey_state,data:d}};
}
function project(legacy,next,id,row){
 const d=payload(row);
 if(!meaningful(id,row))return;
 if(id==='discover-me'){
  const a=answers(d),complete=Boolean(row.is_complete);
  legacy.interest={answers:a,scores:object(d.riasec_scores),top:array(d.top_3).slice(0,3),complete,page:complete?4:Math.min(4,Math.floor(Object.keys(a).length/6)),completedAt:d.completion_timestamp||row.completed_at||null};
 }else{
  const p=object(d.preferences),g=object(d.geography),saved=array(d.saved_careers).slice(0,5),rs=reflections(d.occupation_reflections);
  next.exploreCareers={activity:p.activity||'',prep:p.preparation||'',environment:p.environment||'',people:p.people||'',geography:g.key||'',saved,reflections:rs,updatedAt:row.updated_at||null};
  legacy.alignment={...object(legacy.alignment),style:p.activity||'',training:p.preparation||'',environment:p.environment||'',people:p.people||'',geography:g.key||'',geographyLabel:g.label||'',selected:saved,explorations:rs};
 }
}
function read(k){try{return object(JSON.parse(localStorage.getItem(k)||'{}'))}catch{return {};}}
function write(k,v){localStorage.setItem(k,JSON.stringify(v));}
async function restore(sync){
 const active=sync.session();if(!active)return {ok:false,reason:'signed-out'};
 const user=active.user.id,oldOwner=localStorage.getItem(OWNER);
 const legacy=read(LEGACY),next=read(NEXT);
 // Store the original projection before changing it; account-scoped mirror is trusted.
 if(oldOwner!==user){
   if(Object.keys(legacy).length||Object.keys(next).length){
     const key='level-up-career-tree-preserved-v1:'+(oldOwner||'unverified');
     if(!localStorage.getItem(key))write(key,{legacy,next,geography:localStorage.getItem(GEO)});
   }
   delete legacy.interest;delete legacy.alignment;delete next.exploreCareers;
 }
 const reads=await Promise.all(modules.map(async id=>[id,await sync.readCloud(id)]));
 if(sync.session()?.user?.id!==user)return {ok:false,reason:'account-changed'};
 const selected={},recovery=[];
 for(const [id,remote] of reads){
  const mirror=root.LevelUpOfflineProgress?.get(id);
  const local=mirror&&mirror.user_id===user?mirror:null;
  const chosen=merge(id,remote.row,local);
  selected[id]=chosen;
  if(chosen)project(legacy,next,id,chosen);
  // An account-scoped completed local mirror may repair a missing or regressed cloud row.
  if(remote.ok&&meaningful(id,chosen)&&(JSON.stringify(payload(chosen))!==JSON.stringify(payload(remote.row))||chosen.is_complete!==remote.row?.is_complete))recovery.push({id,row:chosen});
 }
 write(LEGACY,legacy);write(NEXT,next);localStorage.setItem(OWNER,user);
 if(next.exploreCareers?.geography)localStorage.setItem(GEO,next.exploreCareers.geography);else if(oldOwner!==user)localStorage.removeItem(GEO);
 return {ok:true,online:reads.every(([,v])=>v.ok),selected,recovery};
}
root.CareerTreeRestore={restore,merge,project,meaningful,payload,reflectKey,reflections,answers,OWNER};
})(typeof window!=='undefined'?window:globalThis);
