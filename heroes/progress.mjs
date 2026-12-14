import {db,hub,game,$,all,tx,art,bdi,esc,heroName,portrait,bindRoster,supported,readLevel,saveLevel,get} from './shared.mjs';
import variants from './progress-data.mjs';
import {hints} from './progress-copy.mjs';

let training;
// On a cold deep link the deferred editor can arrive after the module.
export function bindTraining(){
 training=bindRoster();
 training.edit=editRoster;
 training.resolve=resolve;
}
const copy=()=>hints(hub.id);
const max=id=>db.skills[id].text.length;
const ids=h=>db.heroes[h.id];
const ordinary=h=>ids(h).slots.filter(id=>supported(h,id));
const manual=h=>ids(h).slots.filter(id=>!supported(h,id)&&readLevel(h,id)<max(id));
const full=(h,g)=>ordinary(h).every(i=>g?.levels[i]>=max(i))&&!manual(h).length;
const missing=h=>manual(h).map(i=>game(db.skills[i].name)+' → '+max(i)).join(' · ');
const canWake=h=>!manual(h).length;
const ready=(h,g)=>!!g?.awake&&full(h,g);

// A single explicit edit updates the existing roster editor before its one save.
// Loading an old, incomplete profile never migrates it or initiates a write.
function editRoster(h,g,card,changedAwake){
 if(!db)return;
 const box=$('input[type=checkbox]',card);
 if(!box)return;
 if(changedAwake&&box.checked){
  g.awake=box.checked=canWake(h);
  const selectors=all('.hp-my-levels select',card);
  const order=h.skills.filter(s=>!s.awakening&&s.levels.some(p=>!p.enhanced&&p.level>=1&&p.level<=5&&p.text));
  if(g.awake)for(const id of ordinary(h)){
   const input=selectors[order.findIndex(x=>x.id===id)];
   if(input&&!(g.levels[id]>=max(id)))input.value=g.levels[id]=max(id);
  }
  let note=$('[data-missing]',card);
  if(!g.awake){
   if(!note){note=document.createElement('p');note.dataset.missing='';note.setAttribute('role','status');box.parentElement.after(note)}
   note.textContent=copy().manual+' · '+missing(h);
   return note.textContent;
  }else note?.remove();
 }else if(g.awake&&!full(h,g))g.awake=box.checked=false;
};

export function commit(h,id,value){
 const d=ids(h);
 if(id===d.center&&value){
  if(!canWake(h))return false;
  // A few center skills only exist in the local profile. Fill roster slots
  // individually in this case, never a sibling outside the matching engine.
  if(!supported(h,id)){
   let ok=true;
   for(const slot of ordinary(h))if(readLevel(h,slot)<max(slot))ok=saveLevel(h,slot,max(slot))&&ok;
   return saveLevel(h,id,value)&&ok;
  }
 }
 const ok=saveLevel(h,id,value);
 if(d.center&&id!==d.center&&!supported(h,id)&&value<max(id)&&supported(h,d.center)&&readLevel(h,d.center)){
  return saveLevel(h,d.center,0)&&ok;
 }
 return ok;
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
 if(!map||!g?.breakthroughs?.length||g.levels!==levels||!db)return;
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
 const fill=level&&d.slots.some(i=>supported(h,i)&&readLevel(h,i)<max(i));
 const text=extra?d.slots.map(id=>max(id)).join(' / '):t.needs;
 return `<label class="hx-awake"><input type="checkbox" data-awake ${level?'checked':''} ${miss&&!level?'disabled':''} aria-describedby="hx-awake-note">${esc(t.awake)}</label>
 <div id="hx-awake-note" class="hx-help">${extra?esc(tx().skills)+' · ':''}${bdi(text)}${miss?`<div class="hx-warn">${esc(t.manual)} · ${bdi(miss)}</div>`:''}</div>
 ${fill&&!miss?`<button type="button" class="hx-bar" data-act="fill">${esc(t.fill)}</button>`:''}`;
}

export function progressView(box,h,squadLink){
 const d=ids(h),t=copy(),labels=tx(),g=training.get(h.id),selected=picked(h);
 const available=ready(h,g);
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
 <div class="hx-grades" dir="ltr">${d.slots.map(id=>g?.levels[id]||'–').join(' / ')}</div></div></div>
 ${awakening(h,g?.awake)}<div role="status" class="hx-receipt">${esc(labels.local)}</div></div>
 <h1>${esc(t.breaks)} <b dir="ltr">${selected.length}/5</b></h1>
 <p class="hx-help">${esc(available?t.scope:t.wake)}</p>
 ${[...d.slots,d.center].map(line).join('')}</div>${squadLink()}`;
 function change(task,key){
  const y=scrollY,open=all('details[open]',box).map(e=>e.dataset.more);
  const ok=task();
  progressView(box,h,squadLink);
  for(const id of open)$(`[data-more="${id}"]`,box).open=true;
  $('.hx-receipt',box).textContent=ok?'✓ '+labels.saved+' · '+labels.local:labels.unknown;
  $(key,box)?.focus({preventScroll:true});window.scrollTo(0,y);
 }
 $('[data-awake]',box).onchange=e=>change(()=>commit(h,d.center,Number(e.target.checked)),'[data-awake]');
 const repair=$('[data-act=fill]',box);
 if(repair)repair.onclick=()=>change(()=>commit(h,d.center,1),'[data-awake]');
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
