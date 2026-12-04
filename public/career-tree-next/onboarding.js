(()=> {
  "use strict";
  const dialog=document.getElementById("journeyOnboarding");
  const region=document.getElementById("journeyRegion");
  const resources=document.getElementById("journeyResources");
  const frame=document.getElementById("journeyFrame");
  const wrap=document.getElementById("journeyFrameWrap");
  const formLink=document.getElementById("journeyFormLink");
  const registration=document.getElementById("journeyRegistration");
  const programs={
    pinal:{name:"RISE — Pinal",form:"https://forms.cloud.microsoft/r/3YtnVLcUxa"},
    coconino:{name:"EXPLO — Coconino",form:"https://forms.cloud.microsoft/r/LinEvS5w8i"},
    neaz:{name:"EXPLO — Northeastern Arizona",form:"https://forms.cloud.microsoft/r/PPzF5k4NEe"},
    ufo:{name:"UFO — Eastern New Mexico",form:"https://forms.cloud.microsoft/r/emA5uQwKz0"}
  };
  let opener=null;
  function resetFrame(){wrap.hidden=true;frame.removeAttribute("src");}
  function render(){
    resetFrame();
    const program=programs[region.value];
    resources.hidden=!program;
    if(!program)return;
    document.getElementById("journeyProgram").textContent="Meet your "+program.name+" team, watch the orientation video and submit your interest form.";
    formLink.href=program.form;
    const nm=region.value==="ufo";
    document.getElementById("journeyRegistrationTitle").textContent=nm?"2. New Mexico Workforce Connection":"2. Arizona Job Connection (AJC)";
    registration.href=nm?"https://www.jobs.state.nm.us/":"https://www.azjobconnection.gov/";
  }
  function preselect(){
    if(region.value)return;
    let county="";
    try{county=localStorage.getItem("level-up-pending-county")||"";}catch{}
    if(county==="Pinal")region.value="pinal";
    else if(county==="UFO - Eastern New Mexico")region.value="ufo";
    // Northern covers two distinct programs; do not guess which one.
  }
  document.querySelectorAll("[data-onboarding-open]").forEach(button=>button.addEventListener("click",()=>{
    opener=button;preselect();render();dialog.showModal();region.focus();
  }));
  region.addEventListener("change",render);
  document.getElementById("journeyEmbed").addEventListener("click",()=>{
    const program=programs[region.value];
    if(!program)return;
    frame.src=program.form+"?embed=true";wrap.hidden=false;
  });
  ["journeyClose","journeyContinue"].forEach(id=>document.getElementById(id).addEventListener("click",()=>dialog.close()));
  dialog.addEventListener("close",()=>{resetFrame();opener?.focus();});
})();