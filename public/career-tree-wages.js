/* One wage resolver for Career Tree. Raw county records are never modified. */
(function(root){
  'use strict';
  const keys=['entryHourly','medianHourly','experiencedHourly'];
  const az=new Set(['pinal','apache','coconino','gila','navajo']);
  const nm=new Set(['chaves','curry','de-baca','eddy','guadalupe','harding','lea','lincoln','otero','quay','roosevelt','union']);
  function complete(m){return keys.every(k=>typeof m?.[k]==='number'&&Number.isFinite(m[k])&&m[k]>0)&&m.entryHourly<=m.medianHourly&&m.medianHourly<=m.experiencedHourly;}
  function resolve(data,key,soc){
    const geo=data?.geographies?.[key],local=geo?.occupations?.[soc]||{};
    const base={...local,wageGeographyKey:key,wageSourceLabel:geo?.sourceLabel||'',wageFallback:false,wageNote:''};
    if(complete(local))return base;
    const state=az.has(key)?'az':nm.has(key)?'nm':null;
    const broader=state&&data?.geographies?.[state], wages=broader?.occupations?.[soc];
    if(geo?.sourcePopulation==='Employees'&&broader?.sourcePopulation==='Employees'&&complete(wages)){
      const note='Local wage estimates are incomplete or unavailable. '+broader.label+' statewide wage estimates are used for planning and may differ from local pay. Employment, openings and growth remain local.';
      return {...base,...Object.fromEntries(keys.map(k=>[k,wages[k]])),averageHourly:wages.averageHourly,wageGeographyKey:state,wageSourceLabel:broader.sourceLabel,wageFallback:true,wageNote:note};
    }
    return {...base,wageNote:'A complete wage range is unavailable. Verify local pay before relying on these estimates.'};
  }
  root.CareerTreeWages={complete,resolve};
})(typeof window==='undefined'?globalThis:window);
