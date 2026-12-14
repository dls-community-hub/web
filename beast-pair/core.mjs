import data from './data.mjs';
export const source=data.source;
export const catalog=data.beasts;
const byId=new Map(catalog.map(x=>[x.id,x]));
const integer=(x,min,max)=>/^\d+$/.test(String(x).trim())&&Number(x)>=min&&Number(x)<=max?Number(x):null;
const packed=([atk,def,hp])=>({atk,def,hp});
export function build(input,role){
 if(!input||!['leader','support'].includes(role))return null;
 const b=byId.get(integer(input.id,1,10000)); if(!b)return null;
 const l=integer(input.level,1,b.levels.length), stage=integer(input.stage,1,b.stages.length);
 if(l===null||stage===null)return null;
 const [tier,leader,support]=b.stages[stage-1];
 const list=role==='leader'?leader:support;
 const s=(group,level,slot)=>({group,level,slot,...(level?data.skills[group+':'+level]:null)});
 return {id:b.id,name:b.name,type:b.type,stage,tier,level:l,base:packed(b.levels[l-1]),skills:list.map(x=>s(...x)),special:role==='leader'&&b.special.length?s(...b.special,5):null};
}
export function compare({leader,a,b}){
 const L=build(leader,'leader'),A=build(a,'support'),B=build(b,'support');
 if(!L||!A||!B||L.id===A.id||L.id===B.id)return null;
 return {leader:L,a:A,b:B,delta:Object.fromEntries(Object.keys(A.base).map(k=>[k,B.base[k]-A.base[k]]))};
}
export function inherit(value,ratio,mode='chip'){
 const v=integer(value,0,9999999);
 if(v===null)return null;
 if(mode==='observed')return v;
 if(!['chip','property'].includes(mode))return null;
 const s=String(ratio).trim().replace(',','.');
 if(!/^\d{1,2}(?:\.\d)?$/.test(s)||Number(s)>70)return null;
 const scaled=v*Math.round(Number(s)*10);
 if(mode==='property'){
   // v1.63.0 ARM client: support value (an already assembled property) × per-mille ratio, then signed integer truncation.
   return scaled<=0x7fffffff ? Math.trunc(scaled/1000) : null;
 }
 return scaled/1000;
}
export function compareRoster(leaderId,roster,metric){
 if(!['atk','def','hp'].includes(metric)||!Array.isArray(roster))return [];
 return roster.map(x=>build(x,'support')).filter(x=>x&&x.id!==Number(leaderId)).sort((a,b)=>b.base[metric]-a.base[metric]||a.name.localeCompare(b.name,'ru'));
}
