/* Mode selection and same-origin Classic frame. Native host alone writes progress. */
(()=>{
'use strict';
const channel='levelup-shadow-passage-classic-v1',worldKey='level-up-home-world-v1',by=id=>document.getElementById(id),P=window.ShadowPassageProgress;
let native=null,active=false,booted=false,busy=false,frame=null,nonce='',seq=0,initialized=false,pending=null,cloudStatus='Saved on this device';
const status=t=>{by('sp-view-status').textContent=t};
const send=(type,data={})=>frame?.contentWindow?.postMessage({channel,nonce,type,...data},location.origin);
const matches=()=>!!native?.accountMatches();
function buttons(){for(const id of ['sp-mode-immersive','sp-mode-classic','sp-mode-city'])by(id).disabled=!booted||busy;by('sp-mode-immersive').setAttribute('aria-pressed',String(!active));by('sp-mode-classic').setAttribute('aria-pressed',String(active))}
function choose(next,remember=true){
 if(!matches())return;active=next;
 if(remember)try{localStorage.setItem(worldKey,next?'alternate':'original')}catch{}
 document.body.classList.toggle('sp-classic-mode',active);by('sp-native').hidden=active;by('sp-frame-host').hidden=!active;buttons();
 if(active){
  native.suspend();initialized=false;seq=0;nonce=crypto.randomUUID();frame=document.createElement('iframe');frame.title='Shadow Passage Classic';frame.allow='autoplay; fullscreen';frame.src='./classic-course-v1.html#'+nonce;by('sp-frame-host').replaceChildren(frame);status('Loading shared learning progress…');
  const f=frame;setTimeout(()=>{if(frame===f&&!initialized)status('Classic did not load. Switch to Immersive and back to retry.')},12000);
 }else{frame?.remove();frame=null;initialized=false;native.resume();status(cloudStatus)}
}
function accept(m){if(!matches()||!Number.isSafeInteger(m.seq)||m.seq<=seq||m.snapshot?.version!==1)return false;seq=m.seq;native.acceptClassic(P.mergeClassic(native.snapshot(),m.snapshot));return true}
function flushFrame(){if(!active||!frame||!initialized)return Promise.resolve(true);return new Promise(resolve=>{const timer=setTimeout(()=>{pending=null;resolve(false)},2500);pending=ok=>{clearTimeout(timer);pending=null;resolve(ok)};send('flush')})}
async function act(action){
 if(!booted||busy)return;if(!matches()){location.reload();return}
 busy=true;buttons();
 try{
  if(!(await flushFrame())){status('Finish the current activity, then try again.');return}
  if(action==='immersive'){choose(false);return}if(action==='classic'){choose(true);return}
  status('Saving progress…');native.suspend();await native.flush();if(matches())location.href='../';
 }finally{busy=false;buttons()}
}
window.addEventListener('message',e=>{
 if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow||!matches())return;
 const m=e.data;if(!m||m.channel!==channel||m.nonce!==nonce)return;
 if(m.type==='ready'&&!initialized){initialized=true;send('init',{snapshot:native.snapshot()});status(cloudStatus)}
 else if(initialized&&(m.type==='save'||m.type==='flushed')){const ok=accept(m);if(m.type==='flushed'&&pending)pending(ok)}
 else if(initialized&&m.type==='city')act('city');
});
function checkAccount(){if(booted&&!matches()){native.suspend();frame?.remove();location.reload()}}
window.addEventListener('storage',e=>{if(e.key==='sb-dnijrzotfyvmmnmueknk-auth-token')checkAccount()});window.addEventListener('focus',checkAccount);
window.SPClassic={active:()=>active,ready:()=>booted,city:()=>act('city'),status:t=>{cloudStatus=t;if(booted&&!busy&&(!active||initialized))status(t)},start:async api=>{
 native=api;buttons();let result;
 try{result=await native.initialize()}catch{result={unavailable:true}}
 if(!result?.ok){by('sp-load-message').textContent=result?.unavailable?'Unable to load your saved progress. Return to Level Up or retry.':'Sign in to Level Up to continue your learning.';by('sp-loadgate').hidden=false;return}
 booted=true;by('sp-loadgate').hidden=true;by('sp-modebar').hidden=false;let prefer=false;try{prefer=localStorage.getItem(worldKey)==='alternate'}catch{}
 cloudStatus=result.online?'Saved to Level Up':'Saved on this device · cloud unavailable';
 choose(prefer,false);by('sp-mode-immersive').onclick=()=>{if(active)act('immersive')};by('sp-mode-classic').onclick=()=>{if(!active)act('classic')};by('sp-mode-city').onclick=()=>act('city');
}};
})();
