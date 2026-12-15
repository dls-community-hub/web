import d from './stats-data.mjs';
import {build,inherit} from './core.mjs';
export const MODEL_FIELDS={atk:'Атака',def:'Защита',hp:'Здоровье',combo:'Рейтинг комбо',crit:'Рейтинг крита',counter:'Рейтинг контратаки',comboDmg:'Урон комбо',critDmg:'Критический урон',counterDmg:'Урон контратаки',reduceCombo:'Снижение урона комбо',reduceCrit:'Снижение крит. урона',reduceCounter:'Снижение урона контратаки',elementReduction:'Элементальное снижение'};
export const PERCENT_FIELDS=new Set(['comboDmg','critDmg','counterDmg','reduceCombo','reduceCrit','reduceCounter','elementReduction']);
const statMap={1:'atk',2:'def',3:'hp',101:'combo',102:'crit',103:'counter',104:'comboDmg',105:'critDmg',106:'counterDmg',108:'reduceCombo',109:'reduceCrit',110:'reduceCounter',120:'elementReduction'};
const mapping=new Map();
for(const [id,types] of Object.entries(d.props))for(const [type,element,unit] of types)mapping.set(type,[statMap[id],element,Number(id)<100&&unit===2]);
export const chipSlots=d.slots;
export const elementNames=d.types;
const inRange=(v,l,h)=>/^\d+$/.test(String(v).trim())&&Number(v)>=l&&Number(v)<=h;
const validRecord=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)!==null;
const errors=error=>({error});
export function statValue(base,perEffect,fixedEffect,addPer=0){
 const p=base*(1000+addPer);
 if(!Number.isInteger(p)||Math.abs(p)>2147483647)return null;
 const r=Math.trunc(p/1000)+fixedEffect.reduce((x,y)=>x+y,0);
 return perEffect.reduce((total,v)=>{
  const n=base*v;
  return total===null||!Number.isInteger(n)||Math.abs(n)>2147483647?null:total+Math.trunc(n/1000);
 },r);
}
export function getUpgradeOptions(id){
 const entry=d.beasts[id];if(!entry)return null;
 const [element,template,,breaks]=entry;
 return {element,breaks:Object.entries(breaks).map(([n,row])=>[Number(n),row[0]]),potential:d.potential[template]||[],
 chips:Object.keys(d.slots).map(slot=>[Number(slot),Object.entries(d.chips).filter(([,r])=>r[1]===element&&r[2]===Number(slot)&&Object.keys(r[4]).length).sort(([,a],[,b])=>a[5]-b[5]||a[0].localeCompare(b[0],'ru'))])};
}
export function activateSets(tiers,equippedRanks){
 return Object.entries(tiers).sort(([a],[b])=>a-b).flatMap(([count,rr])=>{
  const found=Object.entries(rr).filter(([rank])=>equippedRanks.filter(x=>x>=Number(rank)).length>=Number(count)).sort(([a],[b])=>b-a)[0];
  return found?[[Number(count),Number(found[0]),found[1]]]:[];
 });
}
const techIdsByType={};
for(const [i,[buff,values]] of Object.entries(d.tech)){
 if(buff===547)continue;
 const m=mapping.get(buff);if(!m)continue;
 const [field,el]=m;
 (techIdsByType[buff]??=[]).push({id:i,field,element:el,levels:Object.keys(values).map(Number).sort((a,b)=>a-b)});
}
export const researchGroups=Object.values(techIdsByType).flatMap(a=>a.sort((a,b)=>a.id-b.id).map((r,i)=>({...r,tier:i+1})));
const supTech=Object.entries(d.tech).filter(([,r])=>r[0]===547).sort(([a],[b])=>a-b);
export const inheritanceTiers=Array.from({length:supTech.length+1},(_,n)=>supTech.slice(0,n).reduce((sum,[,r])=>sum+r[1][1],0)/10);
export function compose(p,tech={}){
 const v=build(p,'support'); if(!v)return errors('build');
 const {id,level,stage}=v;const [element,template,classes,breaks]=d.beasts[id];
 let pot=p.potential??{}, chips=p.chips??[];
 if(!validRecord(pot)||!Array.isArray(chips)||chips.length>6||!validRecord(tech))return errors('inputs');
 const minBreak=Object.keys(breaks).map(Number).filter(x=>x<level).at(-1)??0;
 const br=p.breakAt===undefined?minBreak:Number(p.breakAt);
 if(!Number.isInteger(br)||br<minBreak||br>level||br!==0&&!breaks[br])return errors('break');
 const resultBySource={class:classes[stage],break:br?breaks[br][1]:[],potential:[],research:[],chips:[],sets:[]};
 const pByGroup=new Map((d.potential[template]||[]).map(x=>[String(x[0]),x[3]]));
 for(const [group,rank] of Object.entries(pot)){
  const rows=pByGroup.get(group);if(!rows||!inRange(rank,0,rows.length))return errors('potential');
  if(Number(rank)===0)continue;
  const [req,effects]=rows[Number(rank)-1];
  for(const condition of req){
   const g=Math.floor(condition/1000),n=condition%1000;
   if(Number(pot[g]??0)<n)return errors('potential-prerequisite');
  }
  resultBySource.potential.push(...effects);
 }
 const equipped=new Map(), ranksBySuit={};
 for(const c of chips){
  const def=d.chips[c?.id], rank=Number(c?.rank), star=def?.[4][rank];
  if(!def||!star)return errors('chip');
  if(def[1]!==element)return errors('chip-type');
  if(equipped.has(def[2]))return errors('chip-slot');
  equipped.set(def[2],c.id);
  resultBySource.chips.push(...star[2]);
  if(def[3])(ranksBySuit[def[3]]??=[]).push(rank);
 }
 const activeSets=[];
 for(const [s,ranks] of Object.entries(ranksBySuit)){
  const rows=d.suits[s];if(!rows)continue;
  for(const [count,rank,[star,effects,conditional]] of activateSets(rows[1],ranks)){
   resultBySource.sets.push(...effects);
   activeSets.push({id:Number(s),name:rows[0],count,rank,star,conditional});
  }
 }
 for(const [id,v] of Object.entries(tech)){
  const r=d.tech[id];
  if(!r||r[0]===547||!inRange(v,0,99)||Number(v)!==0&&r[1][v]===undefined)return errors('research');
  if(Number(v)!==0)resultBySource.research.push([r[0],r[1][v]]);
 }
 const buckets=Object.fromEntries(Object.keys(MODEL_FIELDS).map(k=>[k,{percent:[],fixed:[]}]));
 for(const effects of Object.values(resultBySource))for(const [id,v] of effects){
  const m=mapping.get(id);if(!m||m[1]&&m[1]!==element)continue;
  buckets[m[0]][m[2]?'percent':'fixed'].push(v);
 }
 const stats=Object.fromEntries(Object.entries(buckets).map(([k,b])=>[k,statValue(v.base[k]??0,b.percent,b.fixed)]));
 if(Object.values(stats).includes(null))return errors('overflow');
 return {...v,stats,activeSets,breakAt:br,sources:resultBySource};
}
// PetProInfo.get_InheritValueText uses the screen’s percentage path (product / 10000, then F1).
// Keep the inner raw inherited property separate; do not round each component.
export function formatSupportPercentage(value,ratio){
 if(!Number.isInteger(value)||value<0)return null;
 const amount=inherit(value,ratio,'chip');
 if(amount===null)return null;
 return Math.round(amount)/10;
}
export function project(a,b,ratio,tech={}){
 const A=compose(a,tech),B=compose(b,tech);
 if(A.error||B.error)return {A,B,rows:null};
 return {A,B,rows:Object.fromEntries(Object.keys(MODEL_FIELDS).map(k=>{
  const x=A.stats[k],y=B.stats[k],pct=PERCENT_FIELDS.has(k);
  const tx=inherit(x,ratio,'property'),ty=inherit(y,ratio,'property');
  const ix=pct?formatSupportPercentage(x,ratio):tx,iy=pct?formatSupportPercentage(y,ratio):ty;
  const row={current:x,candidate:y,inheritA:ix,inheritB:iy,delta:ix===null||iy===null?null:(pct?Math.round((iy-ix)*10)/10:iy-ix)};
  if(pct){row.internalA=tx;row.internalB=ty;}
  return [k,row];
 }))};
}
