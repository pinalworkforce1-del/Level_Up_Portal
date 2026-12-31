/* Immersive scene 3 and scene 16 use the same validated wage and savings model as Classic. */
(function(){
'use strict';
const fmt=v=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(v);
const esc=htmlText;
let lmi=null;
window.showNativeIncome=function(){
 let d=Income.normalizeScenario(state.incomeScenario)||Income.newScenario('',Income.preferredGeography(localStorage)),status='idle';
 const modes=[['own','I’m currently working'],['occupation','I’m exploring employment'],['example','I’d like to use an example']];
 const opts=()=>Income.GROUPS.map(g=>'<optgroup label="'+esc(g.label)+'">'+g.keys.map(k=>'<option value="'+k+'" '+(d.geo===k?'selected':'')+'>'+esc(Income.LABELS[k])+'</option>').join('')+'</optgroup>').join('');
 const roles=()=>Income.ROLES.map(r=>'<option value="'+r.id+'" '+(d.role===r.id?'selected':'')+'>'+esc(r.label)+'</option>').join('');
 function baseline(reset){
  if(d.mode!=='occupation')return;const b=lmi?Income.entryWage(lmi,d.geo,d.role):null;d.benchmark=b;if(reset||d.wage==='')d.wage=b?b.wage:'';
 }
 function load(){
  if(status==='loading')return;status='loading';draw();
  Income.loadLmi().then(data=>{lmi=data;status='ready';if(modal.classList.contains('show')&&$('#mmIncome')&&d.mode==='occupation'){baseline(false);draw()}}).catch(()=>{status='error';if(modal.classList.contains('show')&&$('#mmIncome')&&d.mode==='occupation')draw()});
 }
 function benchmark(){
  if(d.mode!=='occupation')return '';
  if(d.benchmark)return '<div class="result"><strong>'+fmt(d.benchmark.wage)+'/hour</strong> · '+esc(d.benchmark.label)+'<p class="mini">Lightcast '+esc(d.benchmark.datarun)+' · 25th-percentile employee wage for '+esc(d.benchmark.occupationTitle)+'. '+(d.benchmark.fallback?'Statewide fallback. ':'')+(Income.roleFor(d.role)?.groupEstimate?'Broader occupation group estimate. ':'')+'You may adjust this planning wage.</p></div>';
  return '<p class="mini">'+(status==='loading'?'Loading local wage estimates…':status==='error'?'Wage data unavailable; enter a hypothetical wage or retry.':d.geo&&d.role?'No usable wage available; enter a hypothetical estimate.':'Choose a county or state and occupation.')+'</p>'+(status==='error'?'<button class="choice" id="mmRetryLmi">Retry wage data</button>':'');
 }
 function update(){
  const w=$('#mmWage'),h=$('#mmHours');if(w)d.wage=w.value;if(h)d.hours=h.value;
  const n=Income.calculate(d.wage,d.hours),out=$('#mmPayEstimate'),save=$('#mmSaveIncome');
  if(out)out.innerHTML=n?'<div class="result">Monthly gross pay: <strong>'+money(n.gross)+'</strong><br>Illustrative take-home (85%): <strong>'+money(n.take)+'</strong></div>':'<p class="mini">Enter valid hourly wage and weekly hours.</p>';
  if(save)save.disabled=!Income.normalizeScenario(d);
 }
 function draw(){
  const modeButtons=modes.map(([k,label])=>'<button class="choice '+(d.mode===k?'selected':'')+'" data-income-mode="'+k+'">'+esc(label)+'</button>').join('');
  openModal('<div id="mmIncome"><h2>Explore a starting paycheck</h2><p>Choose a local employment scenario, your own pay, or a fictional example.</p><div class="choices">'+modeButtons+'</div>'+(d.mode?'<div style="margin-top:14px">'+(d.mode==='occupation'?'<div class="calcgrid"><label>County or state<select id="mmGeo"><option value="">Choose geography</option>'+opts()+'</select></label><label>Occupation<select id="mmRole"><option value="">Choose occupation</option>'+roles()+'</select></label></div>'+benchmark():'')+'<div class="calcgrid"><label>Hourly wage ($)<input id="mmWage" type="number" min="1" max="250" step=".01" value="'+esc(d.wage)+'"></label><label>Hours per week<input id="mmHours" type="number" min="1" max="80" step=".5" value="'+esc(d.hours)+'"></label></div><div id="mmPayEstimate"></div><button class="action" id="mmSaveIncome">Save starting paycheck</button><p class="mini">Saved wage and hours carry into the final calculator. Actual earnings and deductions vary.</p></div>':'')+'<button class="choice" id="mmIncomeClose">Back to scene</button></div>');
  card.querySelectorAll('[data-income-mode]').forEach(b=>b.onclick=()=>{const k=b.dataset.incomeMode;if(d.mode===k)return;const saved=Income.normalizeScenario(state.incomeScenario);d=saved?.mode===k?{...saved}:Income.newScenario(k,d.geo||Income.preferredGeography(localStorage));if(k==='occupation'&&lmi)baseline(false);draw();if(k==='occupation'&&!lmi&&status!=='loading')load()});
  if($('#mmGeo'))$('#mmGeo').onchange=e=>{d.geo=e.target.value;baseline(true);draw()};
  if($('#mmRole'))$('#mmRole').onchange=e=>{d.role=e.target.value;baseline(true);draw()};
  if($('#mmRetryLmi'))$('#mmRetryLmi').onclick=load;
  if($('#mmWage'))$('#mmWage').oninput=update;if($('#mmHours'))$('#mmHours').oninput=update;
  if($('#mmSaveIncome'))$('#mmSaveIncome').onclick=()=>{update();const n=Income.normalizeScenario(d);if(!n)return;if(!Income.sameScenario(n,state.incomeScenario)){state.incomeScenario=n;state.incomeRevision=(state.incomeRevision||0)+1}award('start',50);closeModal();setContinue()};
  $('#mmIncomeClose').onclick=closeModal;
  if(d.mode)update();
 }
 draw();if(d.mode==='occupation'&&!lmi)load();
};
window.showCalculator=function(){
 const initial=Income.calculatorDefaults(state.incomeScenario,state.incomeRevision,state.lastSavings),saved=Income.normalizeScenario(state.incomeScenario);
 const moves=['Set aside part of my paycheck for savings','Reduce one convenience expense','Cancel an unused subscription','Pay more than the minimum on debt when I can','Start or build an emergency fund'];
 let selected=moves.includes(state.moneyMove)?state.moneyMove:'',result=initial.calcResult;
 openModal('<h2>My Money Move</h2><p>'+(saved?'Starting paycheck: <strong>'+esc(Income.label(saved))+'</strong> · '+fmt(saved.wage)+'/hour × '+saved.hours+' hours/week.':'Choose a fictional example or enter your own wage and hours.')+' Adjust either value to explore another scenario. Take-home (85%) and savings (10%) are illustrations, not requirements.</p>'+(saved?'<button class="choice" id="mmRestoreWage">Use saved paycheck</button>':'')+'<div class="calcgrid"><label>Hourly wage ($)<input id="wage" type="number" min="1" max="250" step=".01" value="'+esc(initial.wage)+'"></label><label>Hours per week<input id="hours" type="number" min="1" max="80" step=".5" value="'+esc(initial.hours)+'"></label></div><button class="action" id="calcBtn">Calculate my 10%</button><div id="calcOut"></div><h3>One money move this week</h3><div class="choices">'+moves.map(x=>'<button class="choice '+(selected===x?'selected':'')+'" data-h="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div><label class="ownlabel">Or write your own<input id="ownMove" maxlength="140" value="'+esc(selected?'':state.moneyMove)+'" placeholder="My money move this week…"></label><button class="action" id="finishModule">Complete Money Moves</button><p class="mini">Actual take-home pay depends on taxes, benefits, withholding, and other deductions.</p>');
 const sync=()=>{$('#finishModule').disabled=!result||!($('#ownMove').value.trim()||selected)};
 function calculate(){const n=Income.calculate($('#wage').value,$('#hours').value);result=n?{...n,incomeRevision:Number(state.incomeRevision||0)}:null;
  $('#calcOut').innerHTML=n?'<div class="result">Monthly gross: <strong>'+money(n.gross)+'</strong><br>Estimated take-home: <strong>'+money(n.take)+'</strong><br>10% savings example: <strong>'+money(n.save)+'/month</strong><div class="years">'+[2,4,6].map(y=>'<div class="year">'+y+' years<strong>'+money(n.save*y*12)+'</strong></div>').join('')+'</div></div>':'<div class="result warn">Enter valid wage and hours.</div>';sync();
 }
 $('#wage').oninput=$('#hours').oninput=()=>{result=null;$('#calcOut').innerHTML='<p class="mini">Calculate again to update the estimate.</p>';sync()};
 $('#calcBtn').onclick=calculate;if($('#mmRestoreWage'))$('#mmRestoreWage').onclick=()=>{$('#wage').value=saved.wage;$('#hours').value=saved.hours;calculate()};
 card.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{selected=b.dataset.h;$('#ownMove').value='';card.querySelectorAll('[data-h]').forEach(x=>x.classList.toggle('selected',x===b));sync()});
 $('#ownMove').oninput=sync;
 $('#finishModule').onclick=()=>{
  if($('#finishModule').disabled||!result)return;
  const move=$('#ownMove').value.trim()||selected;if(!move)return;
  $('#finishModule').disabled=true;$('#finishModule').textContent='Completing Money Moves…';
  state.moneyMove=move;state.lastSavings=result;state.finished=true;state.completedAt=state.completedAt||new Date().toISOString();state.reviewed=[...new Set([...state.reviewed,15])];
  if(!state.done.has('calculator')){state.done.add('calculator');state.xp+=125}
  persist();hud();renderHotspots();showCompletionSummary();
 };
 calculate();
};
})();
