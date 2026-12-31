/* Same-origin bridge: the trusted module host is the sole progress and certificate writer. */
(function(){
'use strict';
const channel='levelup-money-moves-classic-v1',worldKey='level-up-home-world-v1';
const by=id=>document.getElementById(id);
let classic=false,frame=null,nonce='',seq=0,initialized=false,booted=false,busy=false,flushPending=null;
const status=t=>{by('mm-view-status').textContent=t};
const syncStatus=()=>cloudStatus==='synced'?'Saved to Level Up':cloudStatus==='syncing'?'Saving progress…':cloudStatus==='offline'?'Saved on this device · cloud unavailable':'Saved on this device';
const send=(type,data={})=>frame?.contentWindow?.postMessage({channel,nonce,type,...data},location.origin);
function controls(){
 for(const id of ['mm-mode-immersive','mm-mode-classic','mm-mode-city'])by(id).disabled=!booted||busy;
 by('mm-mode-immersive').setAttribute('aria-pressed',String(!classic));
 by('mm-mode-classic').setAttribute('aria-pressed',String(classic));
}
function preferClassic(){try{return localStorage.getItem(worldKey)==='alternate'}catch{return false}}
function selectMode(next,remember=true){
 if(remember)try{localStorage.setItem(worldKey,next?'alternate':'original')}catch{}
 classic=next;controls();document.body.classList.toggle('mm-classic-mode',classic);
 for(const id of ['mm-native-header','mm-native-main','note'])by(id).hidden=classic;
 by('mm-frame-host').hidden=!classic;
 if(classic){
  vid.pause();playing=false;stage.classList.remove('narrating');closeModal();
  initialized=false;seq=0;nonce=crypto.randomUUID();
  frame=document.createElement('iframe');frame.title='Money Moves Classic';frame.allow='autoplay; fullscreen';
  frame.src='./classic-course-v1.html#'+nonce;
  by('mm-frame-host').replaceChildren(frame);status('Loading shared learning progress…');
  const f=frame;setTimeout(()=>{if(frame===f&&!initialized)status('Classic did not load. Switch to Immersive and back to retry.')},12000);
 }else{frame?.remove();frame=null;initialized=false;render(false);status(syncStatus())}
}
function accept(m){
 if(!ownsAccount()||!Number.isSafeInteger(m.seq)||m.seq<=seq||m.snapshot?.version!==1)return false;
 seq=m.seq;
 const before=snapshot(),next=progressAdapter.mergeClassic(before,m.snapshot);
 if(JSON.stringify(before)!==JSON.stringify(next)){hydrate(next);persist();hud()}
 return true;
}
function flushFrame(){
 if(!classic||!frame||!initialized)return Promise.resolve(true);
 return new Promise(resolve=>{
  const timer=setTimeout(()=>{flushPending=null;resolve(false)},2500);
  flushPending=ok=>{clearTimeout(timer);flushPending=null;resolve(ok)};send('flush')
 });
}
async function act(action,name=''){
 if(!booted||busy||!ownsAccount())return;
 busy=true;controls();
 try{
  if(!await flushFrame()){status('Finish saving the current activity before switching.');return}
  if(action==='immersive'){selectMode(false);return}
  if(action==='classic'){selectMode(true);return}
  if(action==='city'){
   status('Saving progress…');persist();clearTimeout(saveTimer);await syncCloud();location.href='../';return
  }
  if(!state.finished)return;
  if(action==='summary')downloadSummaryPdf(getMoneyMovesSummary());
  if(action==='certificate'){
   const recipient=state.participantName||String(name||'').trim().slice(0,60);
   if(recipient)downloadWorkReadyCertificate(recipient,getMoneyMovesSummary());
  }
 }finally{busy=false;controls();status(syncStatus())}
}
window.addEventListener('message',e=>{
 if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow||!ownsAccount())return;
 const m=e.data;if(!m||m.channel!==channel||m.nonce!==nonce)return;
 if(m.type==='ready'&&!initialized){initialized=true;send('init',{snapshot:snapshot(),participantName:state.participantName});status(syncStatus())}
 else if(initialized&&(m.type==='save'||m.type==='flushed')){const ok=accept(m);if(m.type==='flushed'&&flushPending)flushPending(ok);status(syncStatus())}
 else if(initialized&&m.type==='flushBlocked'){if(flushPending)flushPending(false)}
 else if(initialized&&m.type==='summary')act('summary');
 else if(initialized&&m.type==='certificate')act('certificate',m.name);
 else if(initialized&&m.type==='city')act('city');
});
window.MMClassic={active:()=>classic,leave:()=>act('city'),start:async()=>{
 classic=preferClassic();controls();
 try{await bootstrap()}catch{cloudReady=true;cloudStatus='offline'}
 if(!ownsAccount()){location.reload();return}
 booted=true;selectMode(classic,false);
 by('mm-mode-immersive').onclick=()=>{if(classic)act('immersive')};
 by('mm-mode-classic').onclick=()=>{if(!classic)act('classic')};
 by('mm-mode-city').onclick=()=>act('city');
 document.addEventListener('click',e=>{const link=e.target.closest?.('#card a[href="../"]');if(link){e.preventDefault();act('city')}});
 setInterval(()=>{if(booted&&!busy&&(!classic||initialized)){status(syncStatus());if(classic&&initialized)send('status',{text:syncStatus()})}},1500);
}};
window.MMClassic.start();
})();
