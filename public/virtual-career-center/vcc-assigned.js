/* Same-origin Level Up assignment connection; no tokens or participant data are passed into the workshop. */
(()=>{
 if(window.parent===window)return;
 const sections=[...document.querySelectorAll("[data-section]")];
 if(!sections.length)return;
 const total=sections.length,max=(1<<total)-1;
 const soft=sections[0].classList.contains("section");
 let connected=false,mask=0,savedMask=0,completed=false,pending=false,error="",banner,status,finish,retry,assignmentId="";
 function send(data){window.parent.postMessage(data,location.origin)}
 function ready(){send({type:"levelup-vcc-ready"})}
 function view(){const active=sections.findIndex(s=>soft?s.classList.contains("active"):!s.hidden);if(active>=0)mask|=1<<active}
 function update(){
  if(!banner)return;
  const count=mask.toString(2).replace(/0/g,"").length;
  status.textContent=error||(completed?"Completed · saved to Level Up":count+" of "+total+" sections explored"+(savedMask===mask?" · saved to Level Up":" · saving…"));
  finish.disabled=!connected||pending||completed||mask!==max;
  finish.textContent=completed?"Workshop completed":pending?"Saving completion…":"Mark workshop complete";
  retry.hidden=!error;
 }
 function transmit(complete=false){if(!connected)return;view();send({type:"levelup-vcc-progress",assignmentId,mask,complete});update()}
 function mount(){
  if(banner)return;
  banner=document.createElement("aside");banner.setAttribute("aria-label","Assigned workshop");
  banner.style.cssText="position:sticky;top:0;z-index:1000;background:#112743;color:#eaf6ff;border-bottom:1px solid #62cbe4;padding:10px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;font:600 14px system-ui,sans-serif";
  const title=document.createElement("strong");title.textContent="Assigned workshop";status=document.createElement("span");status.setAttribute("role","status");status.style.flex="1";
  finish=document.createElement("button");finish.type="button";finish.style.cssText="background:#e2f7ff;color:#103048;border:0;border-radius:7px;padding:8px 12px;font:700 13px system-ui;cursor:pointer";
  finish.onclick=()=>{pending=true;error="";transmit(true)};
  retry=document.createElement("button");retry.type="button";retry.textContent="Retry save";retry.onclick=()=>{error="";transmit(false)};
  banner.append(title,status,finish,retry);document.body.prepend(banner);
 }
 window.addEventListener("message",e=>{
  if(e.origin!==location.origin||e.source!==window.parent)return;
  const d=e.data;
  if(d?.type==="levelup-vcc-init"){
   if(!d.assignmentId)return;
   if(assignmentId&&assignmentId!==d.assignmentId){mask=0;savedMask=0;completed=false;pending=false}
   const first=!connected;assignmentId=d.assignmentId;connected=true;mask|=Number(d.mask)||0;savedMask|=Number(d.mask)||0;completed=!!d.completed;
   mount();window.dispatchEvent(new CustomEvent("levelup-vcc-restore",{detail:{mask}}));view();update();if(first||mask!==savedMask)transmit();
  }else if(d?.type==="levelup-vcc-saved"&&d.assignmentId===assignmentId){
   mask|=Number(d.mask)||0;savedMask|=Number(d.mask)||0;completed=completed||!!d.completed;if(d.completeRequest)pending=false;error="";update();
  }else if(d?.type==="levelup-vcc-error"&&d.assignmentId===assignmentId){
   if(d.completeRequest)pending=false;error=d.message||"Could not save. Please retry.";update();
  }else if(d?.type==="levelup-vcc-unavailable"&&connected){
   connected=false;pending=false;error="Assignment is no longer available. Reopen from your portal.";update();
  }
 });
 new MutationObserver(()=>{if(!connected)return;const before=mask;view();if(mask!==before)transmit()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:soft?["class"]:["hidden"]});
 ready();setInterval(()=>{if(!connected)ready()},2000);
 window.addEventListener("online",()=>{if(connected&&mask!==savedMask)transmit()});
})();
