import {db,hub,game,$,all,tx,art,bdi,esc,heroName,portrait,bindRoster,roster,ensure,supported,readLevel,saveLevel,get} from './shared.mjs';
import variants from './progress-data.mjs';
import {hints} from './progress-copy.mjs';

let training;
// On a cold deep link the deferred editor can arrive after the module.
export function bindTraining(){
 const original=training;
 training=bindRoster();
 training.edit=editRoster;
 training.resolve=resolve;
 training.linked=(id,slot)=>{
  const card=db?.heroes[id];
  if(!card)return false;
  return slot.awakening?card.center===slot.id:card.slots.includes(slot.id);
 };
 training.partial=()=>tx().incomplete;
 training.paint=paintLevels;
 training.locked=locked;
 training.view=(id,g)=>{
  const levels=effective(get(id),g);
  return levels===g.levels?g:{...g,levels};
 };
 // The native editor can already exist before this module loads.
 const entries=roster();
 for(const [id,card] of entries)paintLevels(get(id),training.get(id),card);
 if(training!==original&&entries.size)training.refresh();
}
const copy=()=>hints(hub.id);
const max=id=>db.skills[id].text.length;
const ids=h=>db.heroes[h.id];
const ordinary=h=>ids(h).slots.filter(id=>supported(h,id));
const manual=h=>ids(h).slots.filter(id=>!supported(h,id)&&readLevel(h,id)<max(id));
function full(h,g){
 const levels=effective(h,g);
 return ordinary(h).every(i=>levels?.[i]>=max(i))&&!manual(h).length;
}
const missing=h=>manual(h).map(i=>game(db.skills[i].name)+' → '+max(i)).join(' · ');
const canWake=h=>!manual(h).length;
const ready=(h,g)=>!!g?.awake&&full(h,g);

// Never serialize the maximums. Keep a stable object per ID so the matcher's
// identity test distinguishes saved skills from hypothetical upgrade previews.
const maxima=new Map();
function locked(h,g){
 const {center}=ids(h);
 if(!center)return false;
 return supported(h,center)?!!g?.awake:!!readLevel(h,center,null);
}
export function isAwake(h){return locked(h,training.get(h.id))}
function effective(h,g){
 if(!g||!locked(h,g))return g?.levels;
 if(!maxima.has(h.id)){
  const values=Object.fromEntries(ordinary(h).map(id=>[id,max(id)]));
  maxima.set(h.id,Object.freeze(values));
 }
 return maxima.get(h.id);
}
export function lockHint(h){
 const t=copy();
 return tx().skills+' · '+t.awake+' · '+t.restore;
}
function paintLevels(h,g,card){
 const levels=effective(h,g),on=levels!==g.levels;
 const inputs=all('.hp-my-levels select',card);
 for(const input of inputs){
  input.value=String(levels?.[input.dataset.hpSkill]??'');
  input.disabled=on;
 }
 let note=$('[data-awake-hint]',card);
 if(!on||!inputs.length){note?.remove();return}
 if(!note){
  note=document.createElement('p');
  note.dataset.awakeHint='';
  note.dataset.dlsOriginal='';
  note.className='fine';
  note.setAttribute('role','status');
  $('.hp-my-levels',card).after(note);
 }
 note.textContent=lockHint(h);
}
function editRoster(h,g,card,changedAwake){
 if(!changedAwake)return;
 const box=$('input[type=checkbox]',card);
 if(!box)return;
 const denied=box.checked&&!canWake(h);
 if(denied)g.awake=box.checked=false;
 paintLevels(h,g,card);
 let note=$('[data-missing]',card);
 if(!denied){note?.remove();return}
 if(!note){note=document.createElement('p');note.dataset.missing='';note.setAttribute('role','status');box.parentElement.after(note)}
 note.textContent=copy().manual+' · '+missing(h);
 return note.textContent;
}

export function commit(h,id,value){
 const d=ids(h);
 if(id!==d.center&&isAwake(h))return false;
 if(id===d.center){
  if(value&&!canWake(h))return false;
  // The separate centers stay in the local profile, outside the matcher.
  // Only their supported ordinary skills use the same temporary maximums.
  if(!supported(h,id)){
   const card=ordinary(h).length?(value?ensure(h):roster().get(h.id)):null;
   const ok=saveLevel(h,id,value);
   if(card){paintLevels(h,training.get(h.id),card);training.refresh()}
   return ok;
  }
 }
 return saveLevel(h,id,value);
}

function picked(h){
 const g=training?.get(h.id),map=variants[h.id];
 if(!map||!g?.breakthroughs?.length||!ready(h,g))return [];
 const {slots,center}=ids(h);
 const set=slots.filter(k=>g.breakthroughs?.includes(k));
 if(set.length===slots.length&&g.breakthroughs?.includes(center))set.push(center);
 return set;
}
// Only saved-team inputs use variants. Do not change the default/manual pool,
// combine two versions of one skill or assign a score to an unparsed effect.
// These five verified DesKey templates join distinct stats or use alternate
// wording. Expand their exact arguments into clauses understood by the existing
// matcher. Never pass damage, shields, proc rates or a duration as a stat.
function metricText({spec:[key,a,b],ru}){
 switch(key){
  case 'skill_des_sp_10963':return `Увеличивает АТК Отряда стрелков на ${a}. Увеличивает СКОР МРШ Отряда стрелков на ${b}.`;
  case 'skill_sp_des11094':return `Если не в гарнизоне и не в сборе, увеличивает АТК Пехотного отряда на ${a}. В гарнизоне увеличивает ОЗ пехоты на ${b}.`;
  case 'skill_sp_des11103':return `Увеличивает ЗАЩ отряда стрелков на ${a}.`;
  case 'skill_sp_des11124':return `Увеличивает АТК отряда всадников на ${a}.`;
  case 'skill_sp_des11184':return `Если не находится в сборе, увеличивает ЗАЩ Отряда стрелков на ${a}.`;
  default:return ru;
 }
}
function resolve(id,levels,forMetric){
 const map=variants[id],g=training.get(id);
 if(!map||!g?.breakthroughs?.length||!db||effective(get(id),g)!==levels)return;
 return Object.fromEntries(picked(get(id)).map(k=>[k,forMetric?metricText(map[k]):map[k].ru]));
}
function effect(h,sid){
 const q=variants[h.id][sid];
 return game(q.spec)||q.ru;
}
export function selectedEffect(h,id){
 return picked(h).includes(id)?effect(h,id):'';
}
export function badge(h){
 const n=picked(h).length;
 return n?'<span class="hx-badge">'+esc(copy().breaks)+' <bdi dir="ltr">'+n+'/5</bdi></span>':'';
}
export function shortcut(h){
 if(!variants[h.id])return '';
 return `<button type="button" class="hx-bar hx-progress-link" data-act="progress"><span>${esc(copy().breaks)}</span><b dir="ltr">${picked(h).length}/5</b><i class="hx-arrow"></i></button>`;
}
export function awakening(h,level){
 const t=copy(),d=ids(h),miss=missing(h);
 const extra=d.slots.some(i=>!supported(h,i));
 const text=extra?d.slots.map(id=>max(id)).join(' / '):t.needs;
 return `<label class="hx-awake"><input type="checkbox" data-awake ${level?'checked':''} ${miss&&!level?'disabled':''} aria-describedby="hx-awake-note">${esc(t.awake)}</label>
 <div id="hx-awake-note" class="hx-help">${extra?esc(tx().skills)+' · ':''}${bdi(text)}${level?`<div>${esc(t.restore)}</div>`:''}${miss?`<div class="hx-warn">${esc(t.manual)} · ${bdi(miss)}</div>`:''}</div>`;
}

export function progressView(box,h,squadLink,guide){
 const d=ids(h),t=copy(),labels=tx(),g=training.get(h.id),selected=picked(h);
 const levels=effective(h,g),available=ready(h,g);
 const last=selected.filter(k=>k!==d.center).length===d.slots.length;
 const line=k=>{
  const skill=db.skills[k],on=selected.includes(k),center=k===d.center,locked=!available||(center&&!last);
  const hint=center&&!last&&available?t.first:'';
  return `<section class="hx-boost" data-active="${on}">
   <label><input type="checkbox" data-break="${k}" ${on?'checked':''} ${locked?'disabled':''}>
   ${art(skill.art)}<span>${bdi(game(skill.name))}${center?`<small>${esc(labels.awake)}</small>`:''}</span></label>
   ${hint?`<div class="hx-help">${esc(hint)}</div>`:''}
   <details data-more="${k}"><summary aria-label="${esc(labels.view+' · '+game(skill.name))}">${esc(labels.view)}</summary><p>${bdi(effect(h,k))}</p></details></section>`;
 };
 box.innerHTML=`<div class="hx-ribbon"><button type="button" data-act="back" aria-label="${esc(labels.back)}"><img alt="" src="/web/beast-pair/beasts/back.webp"></button><strong>DLS HUB Heroes</strong></div>
 <div class="hx-advance"><div class="hx-panel">
 <div class="hx-which">${portrait(h)}<div><h2>${bdi(heroName(h))}</h2>
 <div class="hx-grades" dir="ltr">${d.slots.map(id=>levels?.[id]||'—').join(' / ')}</div></div></div>
 ${awakening(h,g?.awake)}<div role="status" class="hx-receipt">${esc(labels.local)}</div></div>
 <h1>${esc(t.breaks)} <b dir="ltr">${selected.length}/5</b></h1>
 <p class="hx-help">${esc(available?t.scope:t.wake)}</p>${guide}
 ${[...d.slots,d.center].map(line).join('')}</div>${squadLink()}`;
 function change(task,key){
  const y=scrollY,open=all('details[open]',box).map(e=>e.dataset.more);
  const ok=task();
  progressView(box,h,squadLink,guide);
  for(const id of open)$(`[data-more="${id}"]`,box).open=true;
  $('.hx-receipt',box).textContent=ok?'✓ '+labels.saved+' · '+labels.local:labels.unknown;
  $(key,box)?.focus({preventScroll:true});window.scrollTo(0,y);
 }
 $('[data-awake]',box).onchange=e=>change(()=>commit(h,d.center,Number(e.target.checked)),'[data-awake]');
 for(const input of all('[data-break]',box))input.onchange=()=>{
  const k=Number(input.dataset.break);
  if(input.disabled||!available||!variants[h.id][k])return;
  change(()=>{
   const next=new Set(selected);
   if(input.checked)next.add(k);
   else{next.delete(k);next.delete(d.center)}
   if(next.size)g.breakthroughs=[...next];else delete g.breakthroughs;
   training.save();
   try{
    const saved=JSON.parse(localStorage.getItem('dls-my-heroes-v1'))?.[h.id];
    return !!saved&&JSON.stringify(saved.breakthroughs)===JSON.stringify(g.breakthroughs);
   }catch{return false}
  },`[data-break="${k}"]`);
 };
}
export const hasProgress=h=>!!variants[h.id];

// The guide reads the very same effective ranks and active marks as the editor.
// Only primitive values leave this module. Never call ensure() during a preview.
export function trainingView(h){
 const stored=training.get(h.id),levels=effective(h,stored),{slots}=ids(h);
 return {ranks:Object.fromEntries(slots.map(id=>[id,supported(h,id)?levels?.[id]||0:readLevel(h,id,null)])),
  awake:isAwake(h),available:ready(h,stored),done:picked(h)};
}
