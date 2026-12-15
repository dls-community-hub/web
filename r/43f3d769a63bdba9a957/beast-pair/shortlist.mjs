import {build,inherit} from './core.mjs';
import {MODEL_FIELDS,PERCENT_FIELDS,compose,project} from './model.mjs';
const compareText=new Intl.Collator('ru');
const clean=s=>String(s??'').toLowerCase().replaceAll('ё','е').trim().replace(/\s+/g,' ');
const empty=(status,reason)=>({status,reason,rows:[],tested:0,skipped:0,blocked:0,tiedOrWeaker:0});
const allowed=k=>typeof k==='string'&&Object.hasOwn(MODEL_FIELDS,k);
export function getShortlist({leader,current,candidates,ratio,goal,guard,skillQuery='',includeSidegrades=false,tech={}}){
 const anchor=build(leader,'leader'), from=compose(current,tech);
 if(!anchor||from.error||anchor.id===from.id) return empty('baseline',from.error);
 if(inherit(1,ratio,'property')===null)return empty('ratio');
 if(Number(String(ratio).replace(',','.'))===0)return empty('locked');
 if(!allowed(goal))return empty('goal');
 if(!Array.isArray(candidates)||!candidates.length)return empty('no-candidates');
 let budget=0;
 if(guard){
  const s=String(guard.maxLoss??'').trim().replace(',','.');
  if(!allowed(guard.field)||guard.field===goal||!/^\d{1,7}(?:\.\d)?$/.test(s)||!PERCENT_FIELDS.has(guard.field)&&s.includes('.'))return empty('guard');
  budget=Number(s);
 }
 let tested=0,skipped=0,blocked=0,tiedOrWeaker=0,skillMiss=0;
 const search=clean(skillQuery).slice(0,70);
 const rows=[];
 for(const p of candidates){
  if(Number(p?.id)===anchor.id)continue;
  const out=project(current,p,ratio,tech);
  if(!out.rows||out.rows[goal].delta===null){skipped++;continue;}
  tested++;
  const focus=out.rows[goal], protectedStat=guard?out.rows[guard.field]:null;
  const matchingSkills=search?out.B.skills.filter(x=>x.level>0&&x.desc&&clean(x.name+' '+x.desc).includes(search)):[];
  if(search&&!matchingSkills.length){skillMiss++;continue;}
  if(focus.delta<=0&&!(search&&includeSidegrades)){tiedOrWeaker++;continue;}
  if(protectedStat&&(protectedStat.delta===null||protectedStat.delta< -budget)){blocked++;continue;}
  rows.push({candidate:p,name:out.B.name,focus,protectedStat,changes:out.rows,matchingSkills});
 }
 rows.sort((a,b)=>b.focus.delta-a.focus.delta||(b.protectedStat?.delta||0)-(a.protectedStat?.delta||0)||compareText.compare(a.name,b.name)||Number(a.candidate.id)-Number(b.candidate.id));
 return {status:rows.length?'found':'none',rows,tested,skipped,blocked,tiedOrWeaker,skillMiss,tiedTop:rows.filter(r=>r.focus.delta===rows[0]?.focus.delta).length};
}
