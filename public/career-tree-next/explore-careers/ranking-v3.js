/* Explore Careers QA: pure scoring helpers, no storage or progression writes. */
(function(root){
"use strict";
const letters=new Set(["R","I","A","S","E","C"]);
const text=v=>String(v??"").trim().toLowerCase();
const hasNumber=v=>v!==null&&v!==undefined&&String(v).trim()!==""&&Number.isFinite(Number(v));
const codes=m=>[...new Set((Array.isArray(m.interests)?m.interests:[]).filter(x=>letters.has(x)))].slice(0,3);
function education(v){v=text(v);if(/doctoral|professional degree|master/.test(v))return 4;if(/bachelor/.test(v))return 3;if(/associate|postsecondary|some college|certificate/.test(v))return 2;if(/no formal|high school/.test(v))return 1;return null;}
function training(v){v=text(v);if(/long.term|apprentice|internship|residency/.test(v))return 3;if(/moderate.term/.test(v))return 2;if(/short.term|^none$|not required/.test(v))return 1;return null;}
function experience(v){v=text(v);if(/^none$|^no (related |prior |work )?experience|not required/.test(v))return 1;if(/5 years or more|five years or more|5 or more/.test(v))return 4;if(/less than 5 years|less than five years|[1-9]|experience/.test(v))return 3;return null;}
function preparation(m,preference){
 const dims=[education(m.typicalEducation),training(m.typicalOjt),experience(m.workExperience)];
 const known=dims.filter(x=>x!==null),rank=known.length?Math.max(...known):null,unknown=dims.includes(null);
 const target={short:1,mid:2,long:4}[preference]||null;
 const needsExperience=dims[2]!==null&&dims[2]>1;
 let label,fit=null;
 if(!target){label=needsExperience?"Prior experience typically needed":unknown?"Preparation details incomplete":rank===1?"Shorter preparation":rank===2?"Further training or education":"Longer preparation";}
 else if(rank!==null&&rank>target){label=needsExperience?"Prior experience typically needed":"Beyond your current preparation preference";fit=rank-target===1?.35:rank-target===2?.15:0;}
 else if(unknown){label="Preparation details incomplete";fit=null;}
 else{label=needsExperience?"Within selected range; prior experience needed":"Within selected preparation range";fit=1;}
 return {rank,unknown,needsExperience,label,fit};
}
function score(m,s,hints={}){
 const a=codes(m),scores=s.interest?.scores||{},weights=[.55,.30,.15];
 const hasAssessment=s.interest?.complete===true&&[...letters].every(k=>hasNumber(scores[k])&&Number(scores[k])>=0&&Number(scores[k])<=20);
 const hasActivity=letters.has(s.activity);
 const valid=hasAssessment&&a.length>0;
 const interest=valid?a.reduce((n,k,i)=>n+Math.max(0,Math.min(20,Number(scores[k])))/20*weights[i],0)/weights.slice(0,a.length).reduce((x,y)=>x+y,0):null;
 const activity=letters.has(s.activity)&&a.length?([1,.7,.4][a.indexOf(s.activity)]??0):null;
 const prep=preparation(m,s.prep);
 // Title-based hints are weak signals, never definitive occupation requirements.
 const hint=(map,key)=>key&&key!=="open"&&Array.isArray(map?.[key])?(map[key].some(v=>text(m.title).includes(v))?1:.35):null;
 // Neutral or low-confidence evidence must not inflate a score by shrinking its denominator.
 const parts=[];
 if(hasAssessment)parts.push([interest??.25,40]);
 // Freeplay: the preferred activity replaces the unavailable O*NET weight.
 if(hasActivity)parts.push([activity??.15,hasAssessment?25:65]);
 if(["short","mid","long"].includes(s.prep))parts.push([prep.fit??.25,25]);
 for(const [v,w] of [[hint(hints.environment,s.environment),5],[hint(hints.people,s.people),5]])if(v!==null)parts.push([v,w]);
 const total=parts.reduce((n,[,w])=>n+w,0);
 const fit=total?parts.reduce((n,[v,w])=>n+v*w,0)/total:null;
 const alignmentBasis=hasAssessment?"onet":hasActivity?"activity":"preferences_only";
 const interestLabel=hasAssessment?(interest===null?"Interest alignment unavailable":interest>=.75?"Strong interest alignment":interest>=.55?"Moderate interest alignment":"Lower interest alignment"):hasActivity?(activity===null?"Activity alignment unavailable":activity===1?"Primary activity match":activity>0?"Related activity match":"Outside preferred activity"):"Choose an activity or complete Discover Me to assess alignment";
 return {fit,interest,activity,prep,interestLabel,alignmentBasis};
}
function summary(m){return [m.typicalEducation,m.typicalOjt&&text(m.typicalOjt)!=="none"?"Training: "+m.typicalOjt:"",m.workExperience&&text(m.workExperience)!=="none"?"Prior experience: "+m.workExperience:""].filter(Boolean).join(" • ")||"Preparation details unavailable";}
function compare(a,b){return (b.fit??-1)-(a.fit??-1)||(b.openings??0)-(a.openings??0)||String(a.title).localeCompare(String(b.title));}
function wageFlag(m,geo,year){const floor=year===2026?(geo==="az"||["pinal","coconino","apache","navajo","gila"].includes(geo)?15.15:geo==="nm"||["chaves","curry","de-baca","eddy","guadalupe","harding","lea","lincoln","otero","quay","roosevelt","union"].includes(geo)?12:null):null;const v=[m.entryHourly,m.medianHourly,m.experiencedHourly];return v.some(x=>hasNumber(x)&&Number(x)<0)||(v.every(hasNumber)&&!(+v[0]<=+v[1]&&+v[1]<=+v[2]))?"Wage data needs source review":floor!==null&&v.some(x=>hasNumber(x)&&Number(x)<floor)?"Some estimates are below the 2026 state minimum wage benchmark; verify before relying on them.":"";}
root.ExploreCareersQA={score,preparation,summary,compare,wageFlag,hasNumber};
})(typeof window!=="undefined"?window:globalThis);