const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const dir=fs.existsSync(path.join(__dirname,'money-moves-income-v1.js'))?__dirname:path.join(__dirname,'../public/money-moves');
vm.runInThisContext(fs.readFileSync(path.join(dir,'money-moves-income-v1.js'),'utf8'));
const I=globalThis.MoneyMovesIncome;
const KEY='levelup-money-moves-classic-hosted-review-v1';
const fixture={sourceStatus:'loaded',datarun:'2026.4',catalog:{},geographies:{}};
for(const r of I.ROLES)fixture.catalog[r.soc]={title:r.soc==='35-3023'?'Fast Food and Counter Workers':r.label};
for(const [k,label] of Object.entries(I.LABELS)){
 const g={sourcePopulation:'Employees',sourceLabel:'Lightcast 2026.4 • Employees • '+label,occupations:{}};
 for(const r of I.ROLES)g.occupations[r.soc]={entryHourly:k==='az'?16.25:k==='nm'?15.5:18.5};
 fixture.geographies[k]=g;
}
fixture.geographies.pinal.occupations['31-1131'].entryHourly='Insf. Data';
fixture.geographies.az.occupations['37-2011'].entryHourly=null;
fixture.geographies.pinal.occupations['37-2011'].entryHourly=null;
assert.deepEqual(I.calculate(20,30),{wage:20,hours:30,gross:2600,take:2210,save:221});
assert.equal(I.calculate('',40),null);
assert.equal(I.calculate(20,0),null);
assert.equal(I.entryWage(fixture,'pinal','cna').geo,'az');
assert.equal(I.entryWage(fixture,'pinal','cna').wage,16.25);
assert.equal(I.entryWage(fixture,'pinal','custodial'),null);
assert.equal(I.roleFor('barista').groupEstimate,true);
assert.equal(I.preferredGeography({getItem:k=>k==='level-up-career-skill-tree-v1'?'{"alignment":{"geography":"coconino"}}':null}),'coconino');
assert.equal(I.preferredGeography({getItem:()=>null}),'');
const legacy={version:1,scene:2,furthest:15,reviewed:[0,1],done:['start','pick:Gamer'],xp:50,startingPoint:'Gamer',finished:false};
const storage=new Map([[KEY,JSON.stringify(legacy)]]);
const elements={};
function element(id){
 if(!elements[id])elements[id]={id,innerHTML:'',textContent:'',hidden:false,disabled:false,value:'',style:{},dataset:{},classList:{toggle(){}},addEventListener(){},removeAttribute(){},getAttribute(){return null},querySelectorAll(){return []},focus(){},scrollIntoView(){},pause(){},load(){},open:false};
 return elements[id];
}
const handlers={};
const ctx=vm.createContext({
 console,Intl,Math,Date,URL,AbortSignal,JSON,Number,Map,Set,Object,Array,Promise,
 setTimeout(){return 0},clearTimeout(){},scrollTo(){},scrollY:0,addEventListener(){},
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
 document:{getElementById:element,activeElement:null,querySelectorAll:()=>[],addEventListener:(name,fn)=>{handlers[name]=fn}},
 fetch:async()=>({ok:true,json:async()=>fixture})
});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(dir,'money-moves-income-v1.js'),'utf8'),ctx);
const html=fs.readFileSync(path.join(dir,'classic-media-test.html'),'utf8');
const inline=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim()).join('\n');
vm.runInContext(inline,ctx);
const run=code=>vm.runInContext(code,ctx);
const state=()=>JSON.parse(storage.get(KEY));
const select=(mode)=>run('chooseIncomeMode('+JSON.stringify(mode)+')');
const edit=(w,h)=>{element('incomeWage').value=String(w);element('incomeHours').value=String(h);run('updateIncomeInputs()')};
const change=(id,value)=>handlers.change({target:{id,value}});
const action=(act,val='')=>handlers.click({target:{closest:()=>({disabled:false,dataset:{act,val}})}});
(async()=>{
 assert(element('main').innerHTML.includes('Choose your starting paycheck'));
 select('own');edit(20,30);
 assert(element('incomeEstimate').innerHTML.includes('$2,600'));
 assert(element('incomeEstimate').innerHTML.includes('$2,210'));
 run('saveIncome()');
 assert.deepEqual([state().incomeScenario.mode,state().incomeScenario.wage,state().incomeScenario.hours],['own',20,30]);
 assert.equal(state().xp,50);assert(state().done.includes('pick:Gamer'));
 select('occupation');await new Promise(r=>setImmediate(r));
 change('incomeGeo','pinal');change('incomeRole','cna');
 assert(run('draft.income.wage')===16.25);
 assert(run('incomeBenchmarkNote(draft.income)').includes('statewide estimate'));
 change('incomeRole','custodial');assert.equal(run('draft.income.wage'),'');
 assert(run('incomeBenchmarkNote(draft.income)').includes('not available'));
 change('incomeRole','barista');assert.equal(run('draft.income.wage'),18.5);
 assert(run('incomeBenchmarkNote(draft.income)').includes('not a barista-specific wage'));
 edit(19.75,32);run('saveIncome()');
 assert.equal(state().incomeScenario.benchmark.wage,18.5);
 assert.equal(state().incomeScenario.wage,19.75);
 run('initDraft()');assert.equal(run('draft.income.wage'),19.75);
 select('example');assert.equal(run('draft.income.wage'),16);assert.equal(run('draft.income.hours'),40);
 edit(17.5,25);run('saveIncome()');assert.equal(state().xp,50);
 run('go(15)');assert.equal(run('draft.wage'),17.5);assert.equal(run('draft.hours'),25);
 element('wage').value='17.5';element('hours').value='25';element('ownMove').value='Save a small amount when possible';
 action('calculate');assert(element('calcOut').innerHTML.includes('$1,896'));
 action('finish');assert.equal(state().xp,175);assert(state().finished);assert(state().lastSavings);
 run('go(2)');edit(21,31);run('saveIncome()');assert.equal(state().xp,175);assert.equal(state().lastSavings.wage,17.5);
 run('go(15)');assert(run('summary()').includes('Starting paycheck updated'));
 action('editCalc');assert.equal(run('draft.wage'),21);assert.equal(run('draft.hours'),31);assert.equal(run('draft.calcValid'),false);
 assert.equal(I.calculatorDefaults(null,0,{wage:12,hours:20}).wage,12);
 console.log('PASS: income model, all 3 options, manual wage, Lightcast fallback and suppression, legacy points, activity persistence, savings carry-forward and completed snapshot preservation.');
})().catch(e=>{console.error(e);process.exitCode=1});
