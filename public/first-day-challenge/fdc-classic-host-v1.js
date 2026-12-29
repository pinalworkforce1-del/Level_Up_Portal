/* Same origin: the Immersive app remains the only account/progress writer. */
(function(){
'use strict';
const channel='levelup-fdc-classic-v1',worldKey='level-up-home-world-v1';
let classic=false,frame=null,nonce='',seq=0,initialized=false,booted=false,busy=false,flushPending=null;
const by=id=>document.getElementById(id);
const status=t=>{by('fdc-view-status').textContent=t};
const syncStatus=()=>cloud.status==='synced'?'Saved to Level Up':cloud.status==='syncing'?'Saving progress…':cloud.status==='offline'?'Saved on this device · cloud unavailable':'Saved on this device';
const send=(type,data={})=>frame?.contentWindow?.postMessage({channel,nonce,type,...data},location.origin);
function buttons(){
 for(const id of ['fdc-mode-immersive','fdc-mode-classic','fdc-mode-city'])by(id).disabled=!booted||busy;
 by('fdc-mode-immersive').setAttribute('aria-pressed',String(!classic));
 by('fdc-mode-classic').setAttribute('aria-pressed',String(classic));
}
function preference(){try{return localStorage.getItem(worldKey)==='alternate'}catch{return false}}
function selectMode(next,remember=true){
 if(remember)try{localStorage.setItem(worldKey,next?'alternate':'original')}catch{}
 classic=next;buttons();
 document.body.classList.toggle('fdc-classic-mode',classic);
 by('fdc-native-header').hidden=classic;by('fdc-native-main').hidden=classic;by('fdc-frame-host').hidden=!classic;
 if(classic){
  video.pause();stage.classList.remove('narrating');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  initialized=false;seq=0;nonce=crypto.randomUUID();frame=document.createElement('iframe');
  frame.title='First Day Challenge Classic';frame.allow='autoplay; fullscreen';frame.src='./classic-course-v1.html#'+nonce;
  by('fdc-frame-host').replaceChildren(frame);status('Loading shared learning progress…');
  const f=frame;setTimeout(()=>{if(frame===f&&!initialized)status('Classic did not load. Switch to Immersive and back to retry.')},12000);
 }else{
  frame?.remove();frame=null;initialized=false;render();status(syncStatus());
 }
}
function accept(m){
 if(!Number.isSafeInteger(m.seq)||m.seq<=seq)return false;
 seq=m.seq;const next=progressAdapter.mergeClassic(snapshot(),m.snapshot);restore(next);persist();return true;
}
async function flushFrame(){
 if(!classic||!frame||!initialized)return true;
 return new Promise(resolve=>{
  const timer=setTimeout(()=>{flushPending=null;resolve(false)},2000);
  flushPending=ok=>{clearTimeout(timer);flushPending=null;resolve(ok)};
  send('flush');
 });
}
async function act(action){
 if(!booted||busy)return;busy=true;buttons();
 try{
  if(!(await flushFrame())){status('Still saving the current activity. Try again.');return}
  if(action==='immersive'){selectMode(false);return}
  if(action==='classic'){selectMode(true);return}
  if(action==='first30'&&!completed.has('reflection')){status('Complete First Day Challenge before continuing.');return}
  status('Saving progress…');persist();clearTimeout(syncTimer);await syncCloud();
  if(action==='first30'){const next=new URL('../first30/',location.href);next.searchParams.set('from','first-day-challenge');location.href=next.toString()}
  else location.href=PORTAL+(completed.has('reflection')?'?completed=first-day-challenge':'');
 }finally{busy=false;buttons()}
}
window.addEventListener('message',e=>{
 if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow)return;
 const m=e.data;if(!m||m.channel!==channel||m.nonce!==nonce)return;
 if(m.type==='ready'&&!initialized){initialized=true;send('init',{snapshot:progressAdapter.snapshot(snapshot())});status(syncStatus())}
 else if(initialized&&(m.type==='save'||m.type==='flushed')){const accepted=accept(m);if(m.type==='flushed'&&flushPending)flushPending(accepted);status(syncStatus())}
 else if(initialized&&m.type==='first30')act('first30');
});
window.addEventListener('storage',e=>{if(e.key==='sb-dnijrzotfyvmmnmueknk-auth-token'&&getStoredSession()?.user?.id!==accountId)location.reload()});
window.FDCClassic={
 active:()=>classic,
 start:async()=>{
  classic=preference();buttons();
  // Avoid starting the Immersive narration behind the Classic frame.
  if(classic){by('fdc-native-header').hidden=true;by('fdc-native-main').hidden=true}
  try{await initCloud()}catch(_){cloud.status='offline';cloudReady=true}
  booted=true;selectMode(classic,false);
  by('fdc-mode-immersive').onclick=()=>{if(classic)act('immersive')};
  by('fdc-mode-classic').onclick=()=>{if(!classic)act('classic')};
  by('fdc-mode-city').onclick=()=>act('city');
  setInterval(()=>{if(booted&&!busy&&(!classic||initialized)){status(syncStatus());if(classic&&initialized)send('status',{text:syncStatus()})}},1500);
 }
};
window.FDCClassic.start();
})();
