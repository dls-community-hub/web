import {db,game,hub,tx,esc,bdi,tag,heroName,art,portrait,ordered,verified,supported,popup,$,all} from './shared.mjs';
import {trainingView} from './progress.mjs';
import variants from './progress-data.mjs';
import {hints} from './progress-copy.mjs';
import {labels} from './guide-copy.mjs';
import facts from './facts.mjs';

const words=()=>labels(hub.id);
const numbers=(h,ranks)=>`<bdi dir="ltr">${db.heroes[h.id].slots.map(id=>ranks[id]||'—').join(' / ')}</bdi>`;
const text=(spec,fallback)=>bdi(game(spec)||fallback||'—');
const source=()=>verified?'':'<small class="hg-source">RU</small> ';
const enhanced=v=>text(v.spec,v.ru);
const title=id=>text(db.skills[id].name);
const forward=()=>hub.id==='ar'?'←':'→';

function titleBar(dialog,label){
 dialog.setAttribute('aria-label',label);
 const bar=document.createElement('div');
 bar.className='hg-top';
 const heading=$('h2',dialog);
 heading.before(bar);
 bar.append(heading,$('[data-close]',dialog));
 dialog.style.setProperty('--heading',(bar.offsetHeight+6)+'px');
}
export function compareButton(h){
 return variants[h.id]?`<button type="button" class="hx-bar hg-open" data-act="compare" aria-haspopup="dialog">${esc(words().compare)}<i class="hx-arrow"></i></button>`:'';
}

const attributes={1003:'attack',1033:'attack',1042:'attack',1045:'attack',
 1006:'hp',1043:'hp',1099:'hp',1018:'defense',1053:'defense',1069:'defense'};
function primary(p,t,w){
 if(attributes[p])return t[attributes[p]];
 if([1016,1017,1047].includes(p))return w.factor;
 return (facts.stats[hub.id]||facts.stats.ru)[p]||'';
}
function preview(h,id,view){
 const d=db.heroes[h.id],isFinal=id===d.center,upgrade=variants[h.id][id];
 const prev=facts.replace[h.id],finalBefore=isFinal&&prev&&view.done.includes(prev);
 const replaced=prev===id&&view.awake;
 const slot=replaced?d.center:id;
 const rank=isFinal||replaced?Number(view.awake):view.ranks[id];
 const before=rank?db.skills[slot].text[rank-1]:null;
 const current=finalBefore?enhanced(variants[h.id][prev]):before?text(before):'—';
 const t=tx(),w=words(),stat=primary(facts.preview[id],t,w);
 const prior=facts.scope[id],restriction=({1000:()=>tag(204),1001:()=>t.garrison,1014:()=>t.rally})[prior]?.();
 const summary=stat?`<strong>${!verified&&facts.stats.ru[facts.preview[id]]?source():''}${esc(stat)}</strong><bdi dir="ltr" class="hg-values">${esc(before?.[1]||'—')} → ${esc(upgrade.spec[1])}</bdi>`:'';
 const change=restriction?`<small>${bdi(restriction)} ${forward()} ${esc(w.freed)}</small>`:'';
 return {summary,change,current,after:enhanced(upgrade),rank};
}
export function compare(h){
 const t=tx(),w=words(),tips=hints(hub.id),d=db.heroes[h.id],v=trainingView(h);
 const allIds=[...d.slots,d.center],missing=d.slots.filter(k=>!v.done.includes(k));
 // Keep comparable squad stats together. The order does not rank the options.
 const category=k=>attributes[facts.preview[k]]?0:1;
 const cards=allIds.filter(k=>!v.done.includes(k)).sort((a,b)=>category(a)-category(b)),final=missing.length===0;
 const allowed=k=>v.available&&(k!==d.center||final);
 const needs=d.slots.filter(k=>v.ranks[k]<db.skills[k].text.length);
 const info=k=>{
  const item=preview(h,k,v);
  return `<section class="hg-change" data-change="${k}" aria-live="polite">
   <h3>${title(k)}</h3>
   <p><b>${esc(w.now)}${item.rank?' · '+esc(t.level)+' '+item.rank:''}</b> ${source()}${item.current}</p>
   <p><b>${esc(w.after)}</b> ${source()}${item.after}</p>
  </section>`;
 };
 const names=ids=>ids.map(title).join(' · ');
 const grid=cards.filter(k=>k!==d.center||final).map(k=>{
  const item=preview(h,k,v);
  return `<button type="button" data-option="${k}" data-ready="${allowed(k)}" aria-pressed="${cards[0]===k}">
   ${art(db.skills[k].art)} <span>${title(k)}</span>${item.summary}${item.change}${item.summary?'':`<strong>${esc(w.change)}</strong>`}
  </button>`;
 }).join('');
 const pending=needs.map(k=>`${title(k)} <bdi dir="ltr">${v.ranks[k]||'—'} → ${db.skills[k].text.length}</bdi>`).join(' · ');
 popup(`<article class="hg hg-compare">
  <h2>${esc(w.compare)}</h2>
  <header>${portrait(h)}<div><b>${bdi(heroName(h))}</b> · <bdi dir="ltr">${v.done.length}/${allIds.length}</bdi><br>${numbers(h,v.ranks)} · ${bdi(tag(h.classId))}</div></header>
  ${!v.available?`<p class="hg-need">${esc(tips.wake)} ${pending}</p>`:''}
  ${!cards.length?'':`<p>${esc(w.cost)}</p><h3>${esc(v.available?w.open:w.after)}</h3>
   <div class="hg-grid">${grid}</div>
   <div data-explain>${info(cards[0])}</div>`}
  ${final?'':`<details class="hg-lock"><summary>${title(d.center)} · ${esc(w.need)} · ${esc(t.breaks)} <bdi dir="ltr">${missing.length}</bdi></summary><p>${esc(tips.first)} ${names(missing)}</p>${info(d.center)}</details>`}
  ${v.done.length?`<details class="hg-done" ${!cards.length?'open':''}><summary>✓ ${esc(t.saved)} · ${v.done.length}</summary>${v.done.map(k=>`<p><b>${title(k)}</b> ${source()}${enhanced(variants[h.id][k])}</p>`).join('')}</details>`:''}
 </article>`,dialog=>{
  titleBar(dialog,w.compare);
  for(const button of all('[data-option]',dialog))button.onclick=()=>{
   for(const item of all('[data-option]',dialog))item.setAttribute('aria-pressed',String(item===button));
   const details=$('[data-explain]',dialog);
   details.innerHTML=info(+button.dataset.option);
   details.scrollIntoView({block:'nearest'});
  };
 });
}

// A condition is established by the node's actual buff or skill trigger,
// not by the name of its branch (e.g. siege tree, incoming counter damage).
function scope(code,t,w){
 if(code===705)return w.counter;
 if([811,-1001,-1030,-119].includes(code))return t.garrison;
 if([813,-1000,-116].includes(code))return tag(204);
 if([426,-1014].includes(code))return t.rally;
 if([401,402,403,404,406,407,411,-1009].includes(code))return tag(202);
 if([408,415,420,910,911,-112].includes(code))return tag(302);
 if([501,502,503,551,552,553,554,601,602,603,651,652,653,654].includes(code))
  return [t.field,t.infantry,t.cavalry,t.ranged,t.engineering][code%50]+' · '+w.own;
 if(code===-1013)return w.mixed;
 
 if([-100,-122,803].includes(code))return w.attack;
 if(code===-103)return w.cast;
 if([-104,833,834].includes(code))return w.enter;
 if(code===-110)return w.hit;
 if([-121,908].includes(code))return w.hit+' · '+t.skills;
 if(code===-1021)return t.field+' · '+w.own;
 return w.own;
}
export function talentHint(branch,node){
 const code=facts.nodes[branch][node.id],w=words(),t=tx();
 const max=node.effects.length,unit=facts.pure[branch+'/'+node.id];
 const where=unit?w.only+' · '+tag(unit):scope(code,t,w);
 const battle=[500,550,600,650,501,502,503,551,552,553,554,601,602,603,651,652,653,654,
  705,702,802,803,804,827,828,829,830,833,834,835,908,909,-100,-122,-103,-104,-110,-121,-1003,-1013,-1017,-117,-118].includes(code);
 return `<aside class="hg-hint" data-talent-key="${branch}/${node.id}">
  <b>${battle?esc(t.field)+' · ':''}${esc(where)}</b>
  <p>${source()}${esc(t.level)} ${max}/${max} · ${node.effects[max-1].map(spec=>text(spec)).join(' ')}</p>
 </aside>`;
}

export const fieldTitle=()=>tx().ranged+' '+forward()+' '+(hub.id==='ru'?'Поле':tx().field);
// Only data-backed field examples: the rage skill, positive unconditional
// squad buffs, and direct/conditional multi-target hits. Trigger-only
// garrison, gathering and rally effects never qualify as field bonuses.
function fieldSkills(h,view){
 const {slots,center}=db.heroes[h.id],over=view.awake&&facts.replace[h.id];
 const ids=slots.filter(k=>k!==over);
 if(view.awake&&center)ids.push(center);
 return ids.map(id=>{
  const active=view.done.includes(id)?id:id===center&&view.done.includes(over)?over:0;
  const change=active&&variants[h.id]?.[active];
  const rank=id===center?1:view.ranks[id];
  const row=change?change.row:id;
  const roles=facts.role[row]||[];
  const rage=(id===center?over:id)===facts.rage[h.id];
  if(!roles.length&&!rage)return;
  const description=change?enhanced(change):text(db.skills[id].text[(rank||1)-1]);
  return {id,rank,description,roles,rage,active,row};
 }).filter(Boolean);
}
export function fieldGuide(pair,canPick,pick){
 const w=words(),t=tx(),caption=fieldTitle();
 const groups={area:w.area,boost:w.boost,guard:tag(303),ally:tag(304),rage:t.rage,leader:tag(104),extra:tag(105)};
 const buckets=new Map(Object.keys(groups).map(key=>[key,[]]));
 const selected=pair.map(s=>s.id),free=selected.findIndex(id=>!id);
 const pool=ordered();
 const lead=pair.map((s,k)=>{
  const h=pool.find(h=>h.id===s.id);
  return h?`<header data-current="${h.id}">${portrait(h)}<div>${esc(k?t.buddy:t.leader)} · <b>${bdi(heroName(h))}</b><br>${numbers(h,trainingView(h).ranks)}</div></header>`:'';
 }).join('');
 for(const h of pool){
  if(h.classId!==103&&h.classId!==104&&!facts.ally.includes(h.id))continue;
  const view=trainingView(h),items=fieldSkills(h,view);
  if(!items.length)continue;
  const roles=['area','ally','boost','guard'].filter(k=>items.some(s=>s.roles.includes(k)));
  const mainRole=roles[0]==='boost'&&roles.includes('guard')&&!items.some(s=>s.roles.includes('rangedAttack'))?'guard':roles[0];
  const key=h.classId===104?'leader':h.classId!==103?'extra':mainRole||'rage';
  const main=items.find(s=>s.roles.includes(mainRole))||items[0];
  const reason=s=>{
   const grade=s.active?t.breaks:s.rank?t.level+' '+s.rank:w.example+' · '+t.level+' 1';
   return `<section data-effect="${s.row}"><b>${title(s.id)}</b> · ${esc(grade)}
   ${supported(h,s.id)?'':`<small>${esc(t.excluded)}</small>`}
   <p>${source()}${s.description}</p></section>`;
  };
  const label=key==='extra'?w.boost:roles.map(k=>groups[k]).join(' · ')||t.rage;
  const chosen=selected.includes(h.id);
  const add=free!==-1&&!chosen&&canPick(h);
  buckets.get(key).push(`<details data-unit="${h.id}" ${chosen?'open':''}>
   <summary><span class="hg-face">${portrait(h).replace('<img ','<img loading="lazy" ')}</span>
   <span>${bdi(heroName(h))}${chosen?' · ✓':''}<small>${esc(label)} · ${title(main.id)}</small></span></summary>
   ${reason(main)}${items.filter(s=>s!==main).map(reason).join('')}
   ${add?`<button type="button" data-fill="${h.id}">${esc(t.pick)} · ${esc(free?t.buddy:t.leader)}</button>`:''}
  </details>`);
 }
 const parts=[...buckets].filter(([,entries])=>entries.length);
 popup(`<article class="hg hg-field"><h2>${esc(caption)}</h2>${lead}
  <p>${esc(w.roles)}</p>
  <div class="hg-jump">${parts.map(([k,rows])=>`<button type="button" data-jump="${k}">${esc(groups[k])} · ${rows.length}</button>`).join('')}</div>
  ${parts.map(([k,rows])=>`<section data-group="${k}"><h3 tabindex="-1">${esc(groups[k])} · ${rows.length} <small>${bdi(k==='leader'?t.special+' · '+tag(104):k==='extra'?w.boost+' · '+tag(304):tag(103))}</small></h3>${rows.join('')}</section>`).join('')}
 </article>`,dialog=>{
  titleBar(dialog,caption);
  for(const button of all('[data-jump]',dialog))button.onclick=()=>{
   const heading=$(`[data-group="${button.dataset.jump}"] h3`,dialog);
   heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});
  };
  for(const button of all('[data-fill]',dialog))button.onclick=()=>{
   dialog.close();pick(+button.dataset.fill,free);
  };
 });
}
