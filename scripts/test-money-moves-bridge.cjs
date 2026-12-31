const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const dir=path.join(__dirname,'../public/money-moves');
const source=f=>fs.readFileSync(path.join(dir,f),'utf8');
const inline=[...source('classic-course-v1.html').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim()).join('\n');
const tick=()=>new Promise(r=>setImmediate(r));
function surface(shared,origin='https://test.invalid'){
 const els=new Map(),handlers={},windowEvents={},classes=new Set();
 const elem=id=>{if(!els.has(id)){
  const a={},cl=new Set();els.set(id,{id,style:{},dataset:{},hidden:false,disabled:false,open:false,innerHTML:'',textContent:'',value:'',classList:{add:(...v)=>v.forEach(x=>cl.add(x)),remove:(...v)=>v.forEach(x=>cl.delete(x)),contains:x=>cl.has(x),toggle:(x,b)=>b===undefined?(cl.has(x)?(cl.delete(x),false):(cl.add(x),true)):(b?cl.add(x):cl.delete(x),b)},addEventListener(){},removeEventListener(){},focus(){},scrollIntoView(){},pause(){},play:async()=>{},load(){},remove(){this.removed=true},showModal(){this.open=true},close(){this.open=false},setAttribute(k,v){a[k]=v},getAttribute:k=>a[k]??null,removeAttribute:k=>delete a[k],hasAttribute:k=>Object.hasOwn(a,k),querySelectorAll:()=>[],querySelector:()=>null,appendChild(c){this.child=c;return c},append(){},replaceChildren(c){this.child=c},closest:()=>null});
 }return els.get(id)};
 const ctx=vm.createContext({console,Intl,Math,Date,URL,TextEncoder,AbortSignal,JSON,Number,Map,Set,Object,Array,Promise,crypto:{randomUUID:crypto.randomUUID},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},scrollTo(){},scrollY:0,location:{origin,href:origin+'/money-moves/',hash:'',reload(){}},localStorage:{getItem:k=>shared.get(k)||null,setItem:(k,v)=>shared.set(k,v)},document:{getElementById:elem,querySelector:s=>elem(s.replace(/^#/,'')),querySelectorAll:()=>[],activeElement:null,addEventListener:(name,fn)=>handlers[name]=fn,createElement:t=>{const e=elem(t+'-'+crypto.randomUUID());if(t==='iframe')e.contentWindow={};return e},body:{classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k)},appendChild(){}}},addEventListener:(ev,fn)=>{(windowEvents[ev]||=[]).push(fn)},fetch:async()=>({ok:false,status:503,json:async()=>({})})});
 ctx.window=ctx;ctx.globalThis=ctx;
 const run=s=>vm.runInContext(s,ctx);
 return {ctx,run,elem,handlers,windowEvents,emit:(e,m)=>{for(const f of windowEvents[e]||[])f(m)}};
}
const origin='https://test.invalid';
async function boot(seed){
 const shared=new Map([['level-up-home-world-v1','alternate'],['levelup-money-moves-classic-hosted-review-v1','{"finished":true,"xp":1100}'],['level-up-money-moves-v1','{"finished":true,"xp":9999}']]);
 const host=surface(shared,origin);let remote=seed,saves=0;
 host.ctx.MoneyMovesCloud={userId:()=> 'qa-user',load:async()=>({signedIn:true,state:remote,profile:{display_name:'QA Learner'}}),save:async(s)=>{remote=s;saves++}};
 host.ctx.LevelUpOfflineProgress={get:()=>null,currentUserId:()=> 'qa-user',save(){},markSynced(){}};
 for(const f of ['money-moves-income-v1.js','mm-shared-progress-v1.js','app.js','mm-native-income-v1.js','mm-classic-host-v1.js'])host.run(source(f));
 await tick();await tick();
 function connect(){
  const iframe=host.elem('mm-frame-host').child;assert(iframe?.src.includes('classic-course-v1.html'));
  const child=surface(shared,origin);child.ctx.location.hash='#'+iframe.src.split('#')[1];
  const parent={postMessage:m=>host.emit('message',{origin,source:iframe.contentWindow,data:structuredClone(m)})};child.ctx.parent=parent;
  iframe.contentWindow.postMessage=m=>child.emit('message',{origin,source:parent,data:structuredClone(m)});
  child.run(source('money-moves-income-v1.js'));child.run(inline);
  return child
 }
 return {host,connect,remote:()=>remote,saves:()=>saves,shared}
}
(async()=>{
 const a=await boot({scene:2,xp:0,done:['enter'],finished:false});
 let c=a.connect();assert.equal(c.run('st.scene'),2);assert.equal(c.run('st.xp'),0);assert(c.elem('main').innerHTML.includes('Choose your starting paycheck'));
 c.run("chooseIncomeMode('own')");c.elem('incomeWage').value='21.25';c.elem('incomeHours').value='30';c.run('saveIncome()');
 assert.equal(a.host.run('state.xp'),50);assert.equal(a.host.run('state.incomeScenario.wage'),21.25);
 assert.equal(a.host.run('state.incomeScenario.hours'),30);
 a.host.elem('mm-mode-immersive').onclick();await tick();assert.equal(a.host.run('MMClassic.active()'),false);
 a.host.elem('mm-mode-classic').onclick();await tick();c=a.connect();assert.equal(c.run('st.xp'),50);assert.equal(c.run('st.incomeScenario.wage'),21.25);
 c.run('save()');assert.equal(a.host.run('state.xp'),50);
 // The official native PDF functions, rather than the previous sample certificate, serve the Classic completion.
 const done=['enter','start','richLeft','richRight','freedom','boss','tenpct','credit','minimum','mirage','emergency','timeline','reputation','career','habits','commitments'];
 const z=await boot({scene:15,furthest:15,xp:975,done,reviewed:Array.from({length:15},(_,i)=>i),finished:false,incomeScenario:{mode:'occupation',geo:'pinal',role:'cashier',wage:18.75,hours:30},incomeRevision:1,triggers:['Food delivery','Online shopping'],career:'Healthcare',leaveHabit:'Impulse spending',buildHabit:'Save consistently',commitments:['Save consistently','Use credit wisely']});
 c=z.connect();
 assert.equal(c.run('draft.wage'),18.75);assert.equal(c.run('draft.hours'),30);
 c.elem('wage').value='18.75';c.elem('hours').value='30';c.elem('ownMove').value='Save a little';
 const action=(act,val='')=>c.handlers.click({target:{closest:()=>({dataset:{act,val},disabled:false})}});
 action('calculate');action('finish');
 assert.equal(z.host.run('state.xp'),1100);assert(z.host.run('state.finished'));
 let summary,cert;z.host.ctx.downloadSummaryPdf=s=>{summary=s};z.host.ctx.downloadWorkReadyCertificate=(n,s)=>{cert={n,s}};
 action('downloadSummary');await tick();assert.equal(summary.wage,18.75);action('certificate');await tick();assert.equal(cert.n,'QA Learner');assert.equal(cert.s.xp,1100);
 const pdf=z.host.run('makeSummaryPdfBytes(getMoneyMovesSummary())');const certPdf=z.host.run("makeWorkReadyCertificateBytes('QA Learner',getMoneyMovesSummary())");
 assert.equal(Buffer.from(pdf).subarray(0,4).toString(),'%PDF');assert.equal(Buffer.from(certPdf).subarray(0,4).toString(),'%PDF');
 await z.host.run('syncCloud()');assert(z.remote().finished);assert.equal(z.remote().xp,1100);assert.equal(z.remote().accountId,'qa-user');
 z.host.elem('mm-mode-immersive').onclick();await tick();assert.equal(z.host.run('state.xp'),1100);z.host.elem('mm-mode-classic').onclick();await tick();c=z.connect();assert.equal(c.run('st.finished'),true);assert.equal(c.run('st.xp'),1100);
 console.log('PASS: actual host + Classic script message bridge in simulated DOM, account-scoped record, mode switch, shared saved wage, official native PDF bytes and completion sync.');
})().catch(e=>{console.error(e);process.exitCode=1});
