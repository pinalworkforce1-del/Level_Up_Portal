import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
export type WorkshopKey = "resume" | "interviews" | "soft-skills";
export type WorkshopScreen = "resume101" | "interview101" | "softskills101";
export type WorkshopAssignment = { id:string; participant_id:string; workshop:WorkshopKey; due_date:string|null; assigned_at:string; section_mask:number; started_at:string|null; last_activity_at:string|null; completed_at:string|null };
export const workshopCatalog: Record<WorkshopKey,{title:string; screen:WorkshopScreen; total:number}> = {
 resume:{title:"Resume 101",screen:"resume101",total:7},
 interviews:{title:"Interview 101",screen:"interview101",total:8},
 "soft-skills":{title:"Soft Skills 101",screen:"softskills101",total:7}
};
export function visitedCount(a:WorkshopAssignment){return a.section_mask.toString(2).replace(/0/g,"").length}
export function dateLabel(value:string){return new Date(value.length===10?value+"T12:00:00":value).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}
export function assignmentStatus(a:WorkshopAssignment){return a.completed_at?"Completed":a.started_at?"In progress":"Assigned"}
async function request(uid:string,body:Record<string,unknown>){
 if(!supabase)throw new Error("Connection unavailable.");
 const {data:{session}}=await supabase.auth.getSession();
 if(!session||session.user.id!==uid)throw new Error("Please sign in again.");
 const res=await fetch(import.meta.env.VITE_SUPABASE_URL+"/functions/v1/levelup-workshop-assignments",{method:"POST",headers:{"Content-Type":"application/json",apikey:import.meta.env.VITE_SUPABASE_ANON_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify(body)});
 const data=await res.json();
 if(!res.ok)throw new Error(data.error||"Workshop progress could not be saved.");
 return data;
}
export function useWorkshopAssignments(uid?:string){
 const [state,setState]=useState<{uid:string;rows:WorkshopAssignment[]}>({uid:"",rows:[]});
 const [error,setError]=useState("");
 const identity=useRef(uid);identity.current=uid;
 const generation=useRef(0);
 const refresh=useCallback(async()=>{
  if(!uid)return;
  const version=++generation.current;
  try{
   const data=await request(uid,{action:"participant_list"});
   if(identity.current===uid&&version===generation.current){setState({uid,rows:data.assignments||[]});setError("")}
  }catch{if(identity.current===uid&&version===generation.current)setError("Assigned workshops could not be loaded. Retry when connected.")}
 },[uid]);
 useEffect(()=>{
  setError("");
  if(!uid){setState({uid:"",rows:[]});return}
  void refresh();
  const timer=window.setInterval(()=>{if(!document.hidden)void refresh()},30000);
  const focus=()=>{void refresh()};
  window.addEventListener("focus",focus);
  window.addEventListener("online",focus);
  return ()=>{generation.current++;clearInterval(timer);window.removeEventListener("focus",focus);window.removeEventListener("online",focus)};
 },[uid,refresh]);
 const save=useCallback(async(id:string,mask:number,complete:boolean)=>{
  if(!uid||identity.current!==uid)throw new Error("Please sign in again.");
  const data=await request(uid,{action:"participant_progress",assignment_id:id,mask,complete});
  const updated:WorkshopAssignment=data.assignment;
  if(identity.current!==uid)throw new Error("Session changed.");
  generation.current++;
  setState(prev=>{
   if(prev.uid!==uid)return prev;
   return {uid,rows:prev.rows.map(a=>a.id===id?{...a,...updated,section_mask:a.section_mask|updated.section_mask,completed_at:updated.completed_at||a.completed_at}:a)};
  });
  return updated;
 },[uid]);
 return {assignments:state.uid===uid?state.rows:[],error,refresh,save};
}
export function AssignedWorkshopNotice({rows,error,onRetry,onOpen}:{rows:WorkshopAssignment[];error:string;onRetry:()=>void;onOpen:(screen:WorkshopScreen)=>void}){
 if(!rows.length&&!error)return null;
 return <section className="lu-assigned-notice" aria-label="My assigned workshops">
  <div className="lu-assigned-heading"><div><h2>My Assigned Workshops</h2><p>Visit your Virtual Career Center to complete workshops assigned by your coach.</p></div><span>{rows.filter(a=>a.completed_at).length} / {rows.length} completed</span></div>
  {error&&<p role="status">{error} <button type="button" onClick={onRetry}>Retry</button></p>}
  <div className="lu-assigned-grid">{rows.map(a=><button type="button" key={a.id} onClick={()=>onOpen(workshopCatalog[a.workshop].screen)}>
   <strong>{workshopCatalog[a.workshop].title}</strong><span>{assignmentStatus(a)} · {visitedCount(a)}/{workshopCatalog[a.workshop].total} sections</span>
   <span>{a.completed_at?"Completed "+dateLabel(a.completed_at):a.due_date?"Due "+dateLabel(a.due_date):"No due date"}</span><progress aria-label={workshopCatalog[a.workshop].title+" sections explored"} value={visitedCount(a)} max={workshopCatalog[a.workshop].total}/><b>{a.completed_at?"Review workshop":a.started_at?"Continue workshop":"Start workshop"} →</b>
  </button>)}</div>
 </section>
}
