(()=>{
  "use strict";
  const key="level-up-home-world-v1";
  const map=document.getElementById("careerTreeMapImage");
  const shell=map.closest(".map-shell");
  const selector=document.getElementById("careerEnvironment");
  const classicSrc="assets/career-tree-classic.webp";
  const originalSrc=map.getAttribute("src");
  const originalAlt=map.alt;
  const originalFallback="../career-skill-tree/assets/career-tree-map.webp";
  let classicReady=false;
  let active="original";
  function preference(){try{return localStorage.getItem(key)==="alternate"?"alternate":"original"}catch{return "original"}}
  function apply(next,persist=false){
    if(next==="alternate"&&!classicReady)return;
    active=next;
    shell.classList.toggle("classic-environment",active==="alternate");
    map.alt=active==="alternate"?"Classic Career Tree map: Start Here, Discover Me, Explore Careers, Work + Life Plan, Career Quest. Explore in any order.":originalAlt;
    map.src=active==="alternate"?classicSrc:originalSrc;
    selector.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.environment===active)));
    if(persist){try{localStorage.setItem(key,active)}catch{}}
  }
  selector.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{if(active!==b.dataset.environment)apply(b.dataset.environment,true)}));
  map.addEventListener("error",()=>{
    if(active==="alternate"){
      classicReady=false;selector.hidden=true;
      apply("original");
    }
  });
  const probe=new Image();
  probe.onload=()=>{classicReady=true;selector.hidden=false;apply(preference())};
  probe.onerror=()=>{selector.hidden=true};
  probe.src=classicSrc;
  window.addEventListener("storage",e=>{if(e.key===key&&classicReady)apply(preference())});
  window.addEventListener("pageshow",()=>{if(classicReady&&preference()!==active)apply(preference())});
})();