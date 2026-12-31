/* One activity ledger for Shadow Passage's two presentations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.ShadowPassageProgress=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const AWARDS=Object.freeze({'spending-explore':50,'phantoms-lesson':100,'cycle-lesson':100,'passage-complete':50}),MAX=300,SPEND=['food','gaming','shopping','subscriptions'],EXPLORE=['enter',...SPEND,'same-outcome'];
const array=(a,allowed)=>[...new Set((Array.isArray(a)?a:[]).filter(x=>allowed.includes(x)))];
const validDate=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?x:null;
const stamp=x=>Date.parse(x||'')||0;
const floor=x=>Math.min(MAX,Math.max(0,Math.round(Number(x)||0)));
const count=s=>SPEND.filter(x=>s.explored.includes(x)).length;
const ready=(s,i)=>i===0?s.explored.includes('enter'):i===1?count(s)>=2&&s.completed.includes('spending-explore'):i===2?s.completed.includes('phantoms-lesson'):i===3?s.explored.includes('same-outcome'):i===4?s.completed.includes('cycle-lesson'):s.finished;
const canVisit=(s,i)=>Number.isInteger(i)&&i>=0&&i<6&&Array.from({length:i},(_,j)=>ready(s,j)).every(Boolean);
const add=(a,k)=>{if(!a.includes(k))a.push(k)};
function normalize(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 const s={version:1,scene:0,xp:0,explored:array(r.explored,EXPLORE),completed:array(r.completed,Object.keys(AWARDS)),muted:r.muted===true,finished:r.finished===true||(Array.isArray(r.completed)&&r.completed.includes('passage-complete')),settings:{large:r.settings?.large===true},completionDate:validDate(r.completionDate)||validDate(r.completedAt),updatedAt:validDate(r.updatedAt)||validDate(r.savedAt)};
 // Preserve completion from existing participant records, even if older rows lack activity detail.
 if(s.finished){add(s.explored,'enter');add(s.explored,'same-outcome');for(const id of SPEND){if(count(s)>=2)break;add(s.explored,id)}for(const id of Object.keys(AWARDS))add(s.completed,id)}
 if(count(s)>=2)add(s.completed,'spending-explore');
 s.xp=Math.max(floor(r.xp),s.completed.reduce((n,id)=>n+AWARDS[id],0));
 const requested=Number.isInteger(r.scene)?Math.max(0,Math.min(5,r.scene)):0;
 for(let i=0;i<=requested;i++){if(canVisit(s,i))s.scene=i;else break}
 if(!s.finished)s.completionDate=null;
 return s;
}
function fromRow(row){if(!row)return null;const s=row.journey_state||{};return normalize({...s,xp:Math.max(Number(s.xp)||0,Number(row.xp)||0),finished:!!(s.finished||row.is_complete),completionDate:row.completed_at||s.completionDate||s.completedAt,updatedAt:row.updated_at||s.updatedAt||s.savedAt})}
function earliest(a,b){return !a?b:!b?a:stamp(a)<=stamp(b)?a:b}
function mergeCloud(a,b,preferLocalCursor=false){
 if(!a)return normalize(b);if(!b)return normalize(a);
 const x=normalize(a),y=normalize(b),latest=preferLocalCursor||stamp(x.updatedAt)>=stamp(y.updatedAt)?x:y;
 return normalize({...latest,explored:[...x.explored,...y.explored],completed:[...x.completed,...y.completed],xp:Math.max(x.xp,y.xp),finished:x.finished||y.finished,completionDate:earliest(x.completionDate,y.completionDate),updatedAt:stamp(x.updatedAt)>=stamp(y.updatedAt)?x.updatedAt:y.updatedAt})
}
function mergeClassic(current,snapshot){if(snapshot?.version!==1)return normalize(current);return mergeCloud(snapshot,current,true)}
return Object.freeze({AWARDS,MAX,SPEND,normalize,fromRow,mergeCloud,mergeClassic,canVisit,ready,snapshot:s=>normalize(s)});
});
