const PORTAL='https://pinalworkforce1-del.github.io/Level_Up_Portal/';
const SUPABASE_URL='https://dnijrzotfyvmmnmueknk.supabase.co',SUPABASE_KEY='sb_publishable_qSEo4iczJBozMaSIvTKisw_BsJy-iPc',MODULE_ID='first-day-challenge',STORAGE_KEY='level-up-first-day-challenge-v1';
const scenes=[
 {n:1,title:'ENTER THE FIRST DAY CHALLENGE',img:'image2.webp',media:'media1.mp4',spots:[['Enter the First Day Challenge',72,38,14,26,'go',2]]},
 {n:2,title:'YOUR FIRST SHIFT UNLOCKED',img:'image4.webp',media:'media2.mp4',spots:[['Begin your first shift',64,50,14,29,'go',3]]},
 {n:3,title:'THE NIGHT BEFORE: YOUR CHOICE',img:'image5.webp',media:'media3.mp4',spots:[['Explore going to the movies',2,52,25,32,'branch',19]]},
 {n:4,title:'CHOICES HAVE CONSEQUENCES',img:'image5.webp',media:'media4.mp4',spots:[['Movie path explored',2,52,25,32,'complete',19],['Choose responsibility',76,52,22,32,'go',5]]},
 {n:5,title:'PREPARE YOUR LOADOUT',img:'image6.webp',media:'media5.mp4',spots:[['Uniform',62,44,18,14,'info','uniform'],['Name badge',61,57,18,8,'info','badge'],['Non-slip shoes',66,64,19,14,'info','shoes'],['Work essentials',70,80,18,11,'info','essentials'],['Build your readiness plan',78,13,17,22,'lesson','loadoutPlan']]},
 {n:6,title:'THE ROUTE TO READY',img:'image7.webp',media:'media6.mp4',spots:[['Clock Tower bonus',88,1.5,9,20,'branch',21],['Protect your arrival plan',57,15,19,23,'lesson','route']]},
 {n:7,title:'MORNING CHOICE',img:'image8.webp',media:'media7.mp4',spots:[['Explore the cost of being late',1.5,48,28,35,'branch',20],['Late path explored',1.5,48,28,35,'complete',20],['Protect your first impression',72,48,26,35,'lesson','punctuality']]},
 {n:8,title:'WELCOME TO THE TEAM',img:'image9.webp',media:'media8.mp4',spots:[['Explore orientation',7,8,21,24,'lesson','orientation'],['Meet your team',74,10,20,26,'lesson','team']]},
 {n:9,title:'TEAM CONNECTIONS',img:'image10.webp',media:'media9.mp4',spots:[['Build a professional connection',62,18,25,38,'lesson','connections']]},
 {n:10,title:'LUNCH RUSH',img:'image11.webp',media:'media10.mp4',spots:[['Handle the rush',40,38,27,31,'lesson','rush']]},
 {n:11,title:'ASKING FOR HELP',img:'image12.webp',media:'media11.mp4',spots:[['Ask for help',46,28,30,37,'lesson','help']]},
 {n:12,title:'TEAMWORK MAKES THE DREAM WORK',img:'image13.webp',media:'media12.mp4',spots:[['Choose your teamwork path',63,38,23,34,'lesson','teamwork']]},
 {n:13,title:'HANDLE THE MOMENT',img:'image14.webp',media:'media13.mp4',spots:[['Respond to the customer',62,24,25,39,'lesson','customer']]},
 {n:14,title:'INITIATIVE ACTIVATED',img:'image15.webp',media:'media14.mp4',spots:[['Choose initiative',8,17,32,52,'lesson','initiative']]},
 {n:15,title:'THE GOSSIP MONSTER',img:'image16.webp',media:'media15.mp4',spots:[['Protect workplace trust',52,20,22,47,'lesson','gossip']]},
 {n:16,title:'FEEDBACK BUILDS GROWTH',img:'image17.webp',media:'media16.mp4',spots:[['Practice receiving feedback',60,20,25,47,'lesson','feedback']]},
 {n:17,title:'DAY COMPLETE',img:'image18.webp',media:'media17.mp4',spots:[['Review your first-day growth',76,66,19,24,'lesson','growth']]},
 {n:18,title:'YOUR FUTURE AWAITS',img:'image19.webp',media:'media18.mp4',spots:[['Continue to The First 30',74,66,20,23,'reflection','reflection']]},
 {n:19,title:'HIDDEN LESSON: CONSEQUENCE MONSTER',img:'image20.webp',media:'media19.mp4',hidden:true,returnTo:4,spots:[['Missed communication',82,18,14,43,'info','missedCommunication'],['Loss of trust',55,66,10,18,'info','lostTrust'],['Recovery decision',74,66,12,18,'lesson','missedShiftRecovery'],['Return to the decision',82,87,15,9,'nextstate',4]]},
 {n:20,title:'HIDDEN LESSON: ARRIVING LATE',img:'image21.webp',media:'media20.mp4',hidden:true,returnTo:7,spots:[['First impression',53,67,11,19,'info','firstImpression'],['Loss of trust',64,67,11,19,'info','lateTrust'],['Team impact',75,67,11,19,'info','teamImpact'],['Harder road',86,67,11,19,'info','harderRoad'],['Recovery decision',39,29,22,28,'lesson','lateRecovery'],['Return to the morning choice',76,87,21,9,'return',7]]},
 {n:21,title:'HIDDEN Learning Points: THE CLOCK TOWER',img:'image22.webp',media:'media21.mp4',hidden:true,returnTo:6,spots:[['Begin the Clock Tower challenge',34,1.5,32,28,'lesson','clocktower'],['Return to your route',77,87,18,9,'return',6]]}
];
const lessons={
 loadoutPlan:['Build Your Readiness Plan','Your uniform is ready, but your usual ride says they may be late. What is the strongest preparation step?',['Wait and see whether the ride arrives before making another plan','Arrange an alternate ride. If public transportation is your backup, confirm the schedule, walking time, required departure time, and expected arrival time so you can still arrive early.','Plan to contact the employer only after the shift begins'],1,'A backup plan must be usable, not just available. Confirm who or what will get you there, when you must leave, how long each part takes, and whether the plan preserves your arrival buffer.'],
 route:['Protect Your Arrival Plan','Your usual ride cancels before your shift. What is your strongest next move?',['Wait and hope your ride becomes available again','Switch to the backup transportation option you planned. If it may change your arrival time, notify work early.','Say nothing and arrive whenever you can'],1,'A dependable arrival plan includes a backup transportation option, the timing for that option, and early communication if your arrival may be affected.'],
 punctuality:['Protect Your First Impression','You arrive ten minutes early for your restaurant shift, but your supervisor is still helping with opening tasks. What is the strongest response?',['Wait near the entrance scrolling through your phone until someone comes to get you','Check in with the shift lead or available manager, let them know you arrived, and wait attentively','Leave to run a quick errand and come back at the scheduled start time'],1,'Arriving early is only part of the impression. Checking in professionally and staying ready shows that you are prepared to begin.'],
 missedShiftRecovery:['Recover Professionally','You wake up after your shift has already started. What is the strongest next step?',['Contact the supervisor immediately, take responsibility, and ask what action is appropriate','Wait until the end of the day so you have time to think of an explanation','Send a vague message saying something came up'],0,'You cannot undo the missed shift, but prompt, honest communication and accountability give you the best chance to begin repairing trust.'],
 lateRecovery:['Respond Before the Problem Grows','Despite using your backup plan, an unexpected road closure may make you late. What should you do?',['Contact the employer early, explain briefly, give a realistic arrival time, and keep them updated if it changes','Wait until the scheduled start time because the delay is not your fault','Send “running late” without an estimated arrival time'],0,'Early, specific communication helps the workplace adjust. It does not erase the delay, but it demonstrates responsibility.'],
 orientation:['Orientation Intel','What is the best use of orientation?',['Learn expectations, safety practices, and who to ask for help','Stay quiet so nobody notices you','Assume every workplace operates the same way'],0,'Orientation is your first source of workplace-specific information. Listen, take notes, and clarify what is unclear.'],
 team:['Meet the Team','A coworker introduces themselves. What builds the strongest connection?',['Ignore them and focus only on the task','Greet them, learn their name, and listen','Tell them how your last workplace did everything'],1,'Professional relationships begin with respect, curiosity, and dependable follow-through.'],
 connections:['Professional Connections','A coworker tells Alex, “If the register gets slammed later, give me a shout and I can help.” What response best builds a professional connection?',['Thanks—I appreciate it. Let me know if I can help you too.','I have my own work to worry about.','I only ask supervisors for help.'],0,'Professional connections grow through small moments of respect and reciprocity. Acknowledge the offer, communicate clearly, and be willing to support teammates too.'],
 rush:['Stay Focused Under Pressure','Orders are stacking up. What should you do first?',['Rush every task and hope for the best','Pause, confirm priorities, and work accurately','Walk away until it slows down'],1,'Focus protects quality. Confirm priorities, communicate, and work steadily instead of letting urgency create mistakes.'],
 help:['The Question Monster','You do not understand a task. What is the professional move?',['Guess so nobody knows','Ask a focused question and confirm the answer','Avoid the task'],1,'Asking early prevents avoidable mistakes and shows that you care about doing the work correctly.'],
 teamwork:['Teamwork Choice','A coworker needs help with a shared deadline. What builds trust?',['Help when you can and communicate about your own responsibilities','Say it is not your job','Wait for a manager to notice'],0,'Teamwork is shared effort with clear communication—not silently taking on everything.'],
 customer:['Stay Calm With Customers','A customer says their order is wrong. What should you do first?',['Listen, acknowledge the concern, and verify what happened','Argue that the order is correct','Ignore them until they calm down'],0,'Calm listening creates room to solve the problem without escalating it.'],
 initiative:['Initiative Activated','You finish your assigned task early. What is your best next move?',['Hide until the shift ends','Ask what else would be useful and take appropriate action','Start changing procedures without asking'],1,'Initiative means noticing useful next steps while respecting priorities, roles, and safety.'],
 gossip:['Protect Workplace Trust','Coworkers begin gossiping about someone. What should you do?',['Add a story so you fit in','Stay focused, avoid spreading it, and redirect when appropriate','Post about it later'],1,'Professional boundaries protect trust, relationships, and your own reputation.'],
 feedback:['Growth Mindset','A supervisor gives you corrective feedback. What response helps you grow?',['Listen, ask for clarity, and apply it','Explain why none of it is your fault','Ignore it unless they repeat it'],0,'You do not have to feel comfortable with every correction. Listening and applying useful feedback shows professionalism.'],
 growth:['First-Day Growth Check','Which statement best describes success on a first day?',['Knowing everything immediately','Showing up prepared, learning, communicating, and improving','Never asking for help'],1,'A successful first day is not perfection. It is preparation, effort, awareness, and willingness to learn.']
};
const infoCards={
 uniform:['Uniform','Dress requirements can support safety, identification, and a consistent professional image. Confirm expectations before your first shift.','👕'],
 badge:['Name badge','A name badge helps customers and coworkers identify you. Keep it clean, visible, and ready before you leave home.','▣'],
 shoes:['Non-slip shoes','The right footwear protects you and others. Workplace dress rules often exist for safety—not simply appearance.','👟'],
 essentials:['Work essentials','Pack only what supports the shift: identification, required documents, water if permitted, a pen, and any approved work items.','🎒'],
 missedCommunication:['Missed communication','Not showing up without contacting the employer turns one absence into a larger trust problem. Communicate as soon as you know there is an issue.','📱'],
 lostTrust:['Loss of trust','Coworkers and supervisors plan around your commitment. When you disappear, other people absorb the work and future opportunities may narrow.','🤝'],
 firstImpression:['Poor first impression','The first days give supervisors limited evidence about you. Punctuality and communication quickly become part of that evidence.','◉'],
 lateTrust:['Loss of trust','Reliability grows when your actions match what you agreed to do. Repeated lateness makes others uncertain that they can count on you.','🤝'],
 teamImpact:['Disrupted team dynamic','When one person is late, someone else may cover a station, delay a break, or begin training without them.','👥'],
 harderRoad:['Harder road ahead','A weak start is not always permanent, but rebuilding credibility requires consistent follow-through over time.','↗']
};
const hiddenParent={19:3,20:7,21:6};
const progressAdapter=FDCProgress.make(scenes,lessons);
const accountId=getStoredSession()?.user?.id||null;
const initial={current:1,xp:0,completed:[],explored:[],answers:{},muted:false,startedAt:new Date().toISOString(),savedAt:new Date().toISOString(),complete:false,completedAt:null};
let saved=loadLocal(),current=saved.current,xp=saved.xp,unlocked=false,muted=saved.muted,completed=new Set(saved.completed),explored=new Set(saved.explored),answers=saved.answers||{},returning=false,participantName='Participant',cloud={status:'local',user:null,token:null},cloudReady=false,syncTimer=null;
const $=s=>document.querySelector(s), stage=$('#stage'), video=$('#narration');
function freshState(){return JSON.parse(JSON.stringify({...initial,startedAt:new Date().toISOString(),savedAt:new Date().toISOString()}))}
function loadLocal(){
 const empty={...freshState(),savedAt:'1970-01-01T00:00:00.000Z',accountId};
 try{
  const scoped=JSON.parse(localStorage.getItem(STORAGE_KEY+':'+(accountId||'guest'))||'null');
  const legacy=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
  const owned=legacy&&Object.hasOwn(legacy,'accountId')&&legacy.accountId===accountId?legacy:null;
  const offline=JSON.parse(localStorage.getItem('level-up-offline-progress-v2:'+(accountId||'anonymous'))||'{}')?.[MODULE_ID];
  const cached=progressAdapter.mergeCloud(scoped,owned);
  const combined=progressAdapter.mergeCloud(cached,offline?.user_id===accountId?offline.journey_state:null);
  return progressAdapter.normalize({...empty,...combined,accountId});
 }catch(_){return empty}
}
let revision=0,syncInFlight=null,lastSyncedRevision=-1;
function snapshot(){return progressAdapter.normalize({...saved,accountId,current,xp,completed:[...completed],explored:[...explored],answers,muted,startedAt:saved.startedAt,savedAt:saved.savedAt,complete:completed.has('reflection')||saved.complete===true,completedAt:saved.completedAt||null})}
function cacheState(state,pending=true){
 if((getStoredSession()?.user?.id||null)!==accountId)return false;
 let ok=true;try{localStorage.setItem(STORAGE_KEY+':'+(accountId||'guest'),JSON.stringify(state))}catch(_){ok=false}
 const mirror=window.LevelUpOfflineProgress;
 if(mirror&&mirror.currentUserId()===accountId)try{mirror.save(MODULE_ID,state,{xp:state.xp,isComplete:state.complete,completedAt:state.completedAt||null,pending});ok=true}catch(_){}
 return ok
}
function persist(){if((getStoredSession()?.user?.id||null)!==accountId)return;saved=snapshot();saved.savedAt=new Date().toISOString();revision++;cacheState(saved);if(cloudReady)scheduleCloudSync()}
function restore(next){saved=progressAdapter.normalize({...freshState(),...next,accountId});current=saved.current||1;xp=saved.xp||0;muted=Boolean(saved.muted);completed=new Set(saved.completed||[]);explored=new Set(saved.explored||[]);answers=saved.answers||{}}
function scene(){return scenes.find(s=>s.n===current)}
function render(){if(window.FDCClassic?.active())return;const s=scene(),progress=s.hidden?hiddenParent[s.n]:s.n;unlocked=false;video.pause();video.style.visibility='hidden';stage.classList.remove('narrating');$('#sceneImage').src=`assets/images/${s.img}`;video.src=`assets/media/${s.media}`;video.muted=muted;$('#sceneTitle').textContent=s.title;$('#sceneCount').textContent=s.hidden?`BONUS LESSON · SCENE ${progress} PATH`:`SCENE ${s.n} OF 18`;$('#progressFill').style.width=`${progress/18*100}%`;$('#xp').textContent=`${xp} Learning Points`;$('#hotspots').innerHTML='';$('#gate').hidden=true;$('#play').hidden=true;$('#skip').hidden=false;$('#skip').disabled=true;$('#continue').disabled=true;$('#back').disabled=current===1;$('#status').textContent=returning?'Continue exploring':'Narration starting';if(cloudReady)persist();window.scrollTo(0,0);if(returning){returning=false;setTimeout(unlock,80)}else{setTimeout(()=>start(true),180)}}
function setNarrationButton(mode='play'){const b=$('#play'),icon=b?.querySelector('.control-icon'),label=b?.querySelector('span:last-child');if(!b)return;b.hidden=false;b.disabled=false;if(icon)icon.textContent=mode==='pause'?'⏸':'▶';if(label)label.textContent=mode==='pause'?'Pause narration':'Play narration';b.setAttribute('aria-label',mode==='pause'?'Pause narration':'Play narration')}
function start(auto=false){if(window.FDCClassic?.active())return;unlocked=false;if(!video.getAttribute('src'))video.src=`assets/media/${scene().media}`;video.style.visibility='visible';stage.classList.add('narrating');$('#hotspots').innerHTML='';$('#gate').hidden=true;setNarrationButton('pause');$('#skip').hidden=false;$('#skip').disabled=false;$('#status').textContent='Narration playing';video.currentTime=0;video.play().catch(()=>{stage.classList.remove('narrating');video.style.visibility='hidden';$('#skip').hidden=false;$('#skip').disabled=true;setNarrationButton('play');$('#status').textContent=auto?'Select play once to enable narration':'Select play to begin'})}
function requiredDone(s){return s.spots.filter(h=>!['complete','return','go','nextstate','branch'].includes(h[5])).every(h=>h[5]==='lesson'?completed.has(h[6]):explored.has(`${s.n}-${h[0]}`))}
function canContinue(s){return !s.hidden&&![1,2,3,4,18].includes(s.n)&&requiredDone(s)}
function unlock(){if(window.FDCClassic?.active()||unlocked)return;unlocked=true;video.pause();video.style.visibility='hidden';stage.classList.remove('narrating');setNarrationButton('play');$('#skip').hidden=false;$('#skip').disabled=true;$('#gate').hidden=true;$('#status').textContent='Explore the scene';showSpots();const s=scene();$('#continue').disabled=!canContinue(s)}
function showSpots(){if(window.FDCClassic?.active())return;const s=scene(),box=$('#hotspots');box.innerHTML='';let visible=s.spots;if(s.n===7){visible=completed.has('branch-20')?s.spots.filter(h=>h[5]!=='branch'):s.spots.filter(h=>h[5]==='branch')}visible.forEach(h=>{if(['return','nextstate'].includes(h[5])&&!requiredDone(s))return;const key=`${s.n}-${h[0]}`,done=h[5]==='complete'||explored.has(key),b=document.createElement('button');b.className=`hotspot kind-${h[5]}`+(done?' done':'')+(h[5]==='complete'?' locked':'');b.setAttribute('aria-label',h[0]);b.style.cssText=`left:${h[1]}%;top:${h[2]}%;width:${h[3]}%;height:${h[4]}%`;b.innerHTML=`<span>${h[0]}</span>`;if(h[5]!=='complete'&&!(done&&h[5]==='branch'))b.onclick=()=>activate(h,key,b);box.appendChild(b)});const required=s.spots.filter(h=>['info','lesson'].includes(h[5])),done=required.filter(h=>h[5]==='lesson'?completed.has(h[6]):explored.has(`${s.n}-${h[0]}`)).length;if(required.length>1){const c=document.createElement('div');c.className='explore-count';c.textContent=`${done} of ${required.length} explored`;box.appendChild(c)}persist()}
function activate(h,key,b){if(h[5]!=='complete')explored.add(key);b.classList.add('done');if(['go','branch','return','nextstate'].includes(h[5])){if(h[5]==='branch'&&!completed.has(`branch-${h[6]}`)){award(25,`branch-${h[6]}`);completed.add(`branch-${h[6]}`)}persist();setTimeout(()=>go(h[6],{returning:h[5]==='return'}),250);return}if(h[5]==='info')openInfo(h[6]);if(h[5]==='lesson')openLesson(h[6],key);if(h[5]==='reflection'&&scene().n===18){completeAndLaunchFirst30();return}if(h[5]==='reflection')$('#reflectionDialog').showModal();showSpots();$('#continue').disabled=!canContinue(scene())}
function openInfo(id){const c=infoCards[id];$('#dialogTitle').textContent=c[0];$('#dialogBody').innerHTML=`<div class="info-card"><div class="info-icon">${c[2]}</div><div><h3>Why it matters</h3><p>${c[1]}</p><span class="earned">Explored ✓</span></div></div>`;$('#dialogContinue').textContent='Keep exploring';$('#dialogContinue').disabled=false;$('#dialogContinue').onclick=()=>{$('#lessonDialog').close();showSpots();$('#continue').disabled=!canContinue(scene())};$('#keepExploring').hidden=true;$('#lessonDialog').showModal()}
function openLesson(id,key){if(id==='clocktower'){openClockTower();return}const l=lessons[id];$('#dialogTitle').textContent=l[0];$('#dialogBody').innerHTML=`<p>${l[1]}</p><div class="scenario">${l[2].map((x,i)=>`<button data-choice="${i}">${x}</button>`).join('')}</div><div id="feedback"></div>`;$('#keepExploring').hidden=true;$('#dialogContinue').textContent='Keep exploring';$('#dialogContinue').disabled=true;$('#dialogContinue').onclick=()=>{$('#lessonDialog').close();showSpots();$('#continue').disabled=!canContinue(scene())};$('#lessonDialog').showModal();$('#dialogBody').querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{const right=+b.dataset.choice===l[3];if(!completed.has(id))answers[id]=l[2][+b.dataset.choice];b.classList.add(right?'choice-right':'choice-review');$('#feedback').innerHTML=`<div class="feedback"><b>${right?'Strong choice':'Think it through'}</b><p>${l[4]}</p>${!completed.has(id)?'<span class="earned">+'+(right?25:10)+' Learning Points earned</span>':''}</div>`;if(!completed.has(id)){award(right?25:10,id);completed.add(id)};$('#dialogBody').querySelectorAll('[data-choice]').forEach(x=>x.disabled=true);$('#dialogContinue').disabled=false;showSpots();$('#continue').disabled=!canContinue(scene())})}
function openClockTower(){const rounds=[
 ['Work backward','Your shift begins at 8:00. Travel takes 35 minutes, walking from the stop takes 10, and you want a 15-minute buffer. When should you leave?',['7:00','7:15','7:35'],0,'Working backward protects the full travel time and the arrival buffer.'],
 ['Prepare tonight','Which action most reduces morning uncertainty?',['Choose clothes, pack essentials, confirm the route, and set an alarm','Leave everything near the door after waking up','Plan only the fastest route and assume it will run on time'],0,'Moving decisions to the night before gives you more room to respond when something changes.'],
 ['The bus is delayed','Your bus is unexpectedly delayed. What is the strongest response?',['Wait silently because the delay is outside your control','Check the backup route and communicate early if your arrival may change','Contact the employer only after the shift starts'],1,'Use the backup plan first, then communicate early and specifically when the workplace may be affected.'],
 ['Protect the buffer','Which choice best protects tomorrow morning?',['Prepare breakfast and work items tonight, then keep the planned departure time','Sleep later and remove the arrival buffer','Add errands to the trip because you are already leaving early'],0,'A buffer is protection for the unexpected—not spare time to fill with additional stops.']
];let i=0;$('#dialogTitle').textContent='The Clock Tower Challenge';$('#keepExploring').hidden=true;function draw(){const r=rounds[i];$('#dialogContinue').disabled=true;$('#dialogContinue').textContent=i===rounds.length-1?'Complete Clock Tower Challenge':'Next round →';$('#dialogBody').innerHTML=`<div class="round-progress">${rounds.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div><h3>Round ${i+1}: ${r[0]}</h3><p>${r[1]}</p><div class="scenario">${r[2].map((x,j)=>`<button data-choice="${j}">${x}</button>`).join('')}</div><div id="feedback"></div>`;$('#dialogBody').querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{const right=+b.dataset.choice===r[3];b.classList.add(right?'choice-right':'choice-review');$('#dialogBody').querySelector(`[data-choice="${r[3]}"]`).classList.add('choice-right');$('#feedback').innerHTML=`<div class="feedback"><b>${right?'Strong choice':'Review the strongest response'}</b><p>${r[4]}</p><span class="feedback-note">Take a moment to review, then continue when you are ready.</span></div>`;$('#dialogBody').querySelectorAll('[data-choice]').forEach(x=>x.disabled=true);$('#dialogContinue').disabled=false});$('#dialogContinue').onclick=()=>{if(i<rounds.length-1){i++;draw();return}if(!completed.has('clocktower')){award(40,'clocktower');completed.add('clocktower')}answers.clocktower='Four time-management rounds completed';$('#dialogBody').innerHTML=`<div class="feedback completion"><h3>Clock Tower illuminated!</h3><p>You worked backward, prepared ahead, used a backup plan, and protected your time buffer.</p><span class="earned">+40 bonus Learning Points</span></div>`;$('#dialogContinue').disabled=false;$('#dialogContinue').textContent='Return to your route';$('#dialogContinue').onclick=()=>{$('#lessonDialog').close();showSpots();$('#continue').disabled=!canContinue(scene())}}}draw();$('#lessonDialog').showModal()}
function award(n,id){if(completed.has(id))return;saved.awards={...(saved.awards||{}),[id]:n};xp+=n;$('#xp').textContent=`${xp} Learning Points`}
function go(n,options={}){if(window.FDCClassic?.active())return;current=n;returning=!!options.returning;persist();render()}
async function completeAndLaunchFirst30(){
  video.pause();
  if(!completed.has('reflection')){
    award(50,'reflection');
    completed.add('reflection');
    answers.reflection={replacedBy:'first30',completedVia:'scene18-handoff'};
    saved.completedAt=new Date().toISOString();
  }
  persist();
  $('#status').textContent='First Day Challenge complete — opening The First 30…';
  try{if(cloudReady&&cloud?.user&&typeof syncCloud==='function')await syncCloud()}catch(_error){}
  const next=new URL('../first30/',location.href);
  next.searchParams.set('from','first-day-challenge');
  location.href=next.toString();
}
video.onended=unlock;$('#play').onclick=()=>{const narrating=stage.classList.contains('narrating')&&!video.ended;if(narrating&&!video.paused){video.pause();setNarrationButton('play');$('#status').textContent='Narration paused';return}if(narrating&&video.paused&&video.currentTime>0){video.play().then(()=>{setNarrationButton('pause');$('#status').textContent='Narration playing'}).catch(()=>{});return}start(false)};$('#skip').onclick=()=>{video.pause();video.removeAttribute('src');video.load();video.style.visibility='hidden';unlock()};$('#audioToggle').onclick=()=>{muted=!muted;video.muted=muted;$('#audioToggle').innerHTML=muted?'<span class="control-icon">🔇</span><span>Audio off</span>':'<span class="control-icon">🔊</span><span>Audio on</span>';$('#audioToggle').setAttribute('aria-label',muted?'Unmute narration':'Mute narration');persist()};$('#replay').onclick=()=>start(false);$('#back').onclick=()=>go(scene().hidden?scene().returnTo:Math.max(1,current-1),{returning:scene().hidden});$('#continue').onclick=()=>go(Math.min(18,current+1));
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('#keepExploring').onclick=()=>$('#lessonDialog').close();$('#dialogContinue').onclick=()=>{$('#lessonDialog').close();if(current<18)go(current+1)};
const skills=['Preparing the night before','Arriving on time and ready','Asking questions','Communicating professionally','Working with coworkers','Staying calm with customers','Receiving feedback','Avoiding gossip','Taking initiative'];$('#skillChoices').innerHTML=skills.map(x=>`<label><input type="checkbox" name="skills" value="${x}">${x}</label>`).join('');$('#skillChoices').onchange=e=>{const c=[...document.querySelectorAll('[name=skills]:checked')];if(c.length>2)e.target.checked=false};
document.querySelectorAll('.nova-tip').forEach(b=>b.onclick=()=>{$('#novaTipText').textContent='Name the obstacle, identify the action you control, and include a backup. Example: “If my ride cancels, I will take the earlier bus and contact my supervisor before my shift if I may be delayed.”';$('#novaDialog').showModal()});$('#closeNova').onclick=()=>$('#novaDialog').close();
$('#reflectionForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),chosen=f.getAll('skills');if(!chosen.length){alert('Choose at least one skill.');return}answers.reflection=Object.fromEntries(f.entries());answers.reflection.skills=chosen;if(!completed.has('reflection')){award(50,'reflection');completed.add('reflection');saved.completedAt=new Date().toISOString()}persist();buildSummary();$('#reflectionDialog').close();$('#summaryDialog').showModal()};
function buildSummary(){const r=answers.reflection;$('#summaryBody').innerHTML=`<div class="summary-card"><h3>${participantName}'s First-Day Readiness Review</h3><p>Completed ${new Date(saved.completedAt||Date.now()).toLocaleDateString()}</p></div><div class="summary-card"><h3>Progress</h3><p><b>${xp} Learning Points earned</b> · ${completed.size-1} learning activities completed · ${[19,20,21].filter(n=>completed.has('branch-'+n)).length} bonus lessons explored</p></div><div class="summary-card"><h3>Skills I will use</h3><p>${r.skills.join(' · ')}</p></div><div class="summary-card"><h3>Challenge and plan</h3><p><b>${r.barrier}</b><br>${r.plan}</p></div><div class="summary-card"><h3>My First-Day Trust Plan</h3><p><b>I will arrive:</b> ${r.arrive}<br><b>When unsure:</b> ${r.unsure}<br><b>I will support my team by:</b> ${r.team}<br><b>If I make a mistake:</b> ${r.mistake}<br><b>Before my next shift:</b> ${r.nextshift}</p></div><div class="summary-card"><h3>Confidence and coaching</h3><p><b>Confidence:</b> ${r.confidence}<br><b>Practice with my career coach:</b> ${r.coach}</p></div><div class="summary-card"><h3>Practice captured</h3><p>${Object.keys(answers).filter(k=>k!=='reflection').map(k=>lessons[k]?.[0]).filter(Boolean).join(' · ')||'No optional practice activities completed.'}</p></div>`}
$('#returnFinal').onclick=()=>{location.href=PORTAL+'?completed=first-day-challenge'};
function getStoredSession(){
 try{
  const p=JSON.parse(localStorage.getItem('sb-dnijrzotfyvmmnmueknk-auth-token')||'null'),local=p?.currentSession||p?.session||p;
  const bridge=JSON.parse(sessionStorage.getItem('level-up-supabase-session-v1')||'null');
  if(local?.access_token&&local?.user?.id)return local;
  if(bridge?.access_token&&bridge?.user?.id)return bridge;
 }catch(_){}return null
}
function requestHeaders(session){return {apikey:SUPABASE_KEY,Authorization:`Bearer ${session.access_token}`}}
async function fetchRemote(session){
 const res=await fetch(`${SUPABASE_URL}/rest/v1/module_progress?select=journey_state,xp,is_complete,completed_at,started_at,updated_at&user_id=eq.${encodeURIComponent(session.user.id)}&module_id=eq.${MODULE_ID}`,{headers:requestHeaders(session),cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('Progress read failed');
 const rows=await res.json(),row=rows[0];if(!row)return null;
 const j=row.journey_state&&typeof row.journey_state==='object'?row.journey_state:{};
 return {...j,xp:Math.max(Number(j.xp)||0,Number(row.xp)||0),complete:j.complete===true||row.is_complete===true,completedAt:j.completedAt||row.completed_at||null,startedAt:j.startedAt||row.started_at,savedAt:j.savedAt||row.updated_at,accountId};
}
async function initCloud(){
 const session=getStoredSession();
 if(!session?.access_token||!accountId||session.user.id!==accountId){cloudReady=true;cloud.status='local';return}
 cloud={status:'syncing',user:session.user,token:session.access_token};
 participantName=session.user.user_metadata?.display_name||session.user.user_metadata?.full_name||participantName;
 try{
  const remote=await fetchRemote(session);
  if(getStoredSession()?.user?.id!==accountId)return;
  restore(progressAdapter.mergeCloud(saved,remote));cloud.status='synced';cacheState(saved);
 }catch(_){cloud.status='offline'}
 cloudReady=true;scheduleCloudSync()
}
function scheduleCloudSync(){if(!cloudReady||!accountId)return;clearTimeout(syncTimer);syncTimer=setTimeout(syncCloud,700)}
async function syncCloud(){
 if(syncInFlight){await syncInFlight;if(cloud.status==='synced'&&revision>lastSyncedRevision)return syncCloud();return cloud.status==='synced'}
 const session=getStoredSession();if(!session?.access_token||session.user?.id!==accountId||!accountId)return false;
 const startedRevision=revision;
 syncInFlight=(async()=>{
  cloud={status:'syncing',user:session.user,token:session.access_token};
  try{
   const remote=await fetchRemote(session);if(getStoredSession()?.user?.id!==accountId)throw Error('Account changed');
   const merged=progressAdapter.mergeCloud(snapshot(),remote,true);
   restore(merged);saved.savedAt=new Date().toISOString();cacheState(saved);$('#xp').textContent=`${xp} Learning Points`;
   const sendingRevision=revision,state=snapshot();
   const body={user_id:accountId,module_id:MODULE_ID,journey_state:state,xp:state.xp,is_complete:state.complete,started_at:state.startedAt,completed_at:state.complete?(state.completedAt||new Date().toISOString()):null,updated_at:new Date().toISOString()};
   const res=await fetch(`${SUPABASE_URL}/rest/v1/module_progress?on_conflict=user_id,module_id`,{method:'POST',headers:{...requestHeaders(session),'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
   if(!res.ok)throw Error('Progress write failed');
   cloud.status='synced';lastSyncedRevision=sendingRevision;
   if(revision===sendingRevision&&getStoredSession()?.user?.id===accountId){cacheState(saved,false);window.LevelUpOfflineProgress?.markSynced(MODULE_ID)}
   return true
  }catch(_){cloud.status='offline';return false}
 })();
 try{return await syncInFlight}finally{syncInFlight=null;if(revision!==startedRevision)scheduleCloudSync()}
}
window.addEventListener('online',()=>{if(cloudReady)scheduleCloudSync()});
