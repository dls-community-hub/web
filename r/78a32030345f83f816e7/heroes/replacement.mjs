import {$,all,hub,owned,db,tx,get,game,verified,ordered,portrait,heroName,ico,esc,bdi,options,popup} from './shared.mjs';
import {trainingView} from './progress.mjs';
import {hints} from './progress-copy.mjs';
import variants from './progress-data.mjs';
import {labels} from './guide-copy.mjs';
import {words} from './replacement-copy.mjs';
import {changes} from './replacement-core.mjs';

export function replacementButton(){
 return `<button type="button" class="hx-bar hg-open" data-act="replace" aria-haspopup="dialog">${ico('swap')}${esc(words(hub.id).action)}<i class="hx-arrow"></i></button>`;
}
const name=id=>bdi(heroName(get(id)));
const ranksOf=item=>db.heroes[item.id].slots.map(k=>item.ranks[k]||'—').join(' / ');
const picture=id=>portrait(get(id)).replace('decoding="async"','decoding="sync"');
const skill=id=>bdi(game(db.skills[id].name));
const directions=['lead','assist'];
const fallback=()=>verified?'':'<small class="hg-source">RU</small> ';

// Preview state lives only in this tab. Nothing here edits the native form,
// saved pair book, raw levels, breakthrough marks or awakening checkbox.
let draft;
export function openReplacement(original,preferred){
 const t=tx(),w=words(hub.id),now=labels(hub.id).now,tips=hints(hub.id);
 const tr=owned.training;
 const key=original.join('/');
 if(draft?.key!==key)draft={key,current:original.slice(),slot:0,picks:[0,0],levels:new Map()};
 const model=draft;
 const heroes=ordered().map(h=>({h,label:heroName(h),has:!!tr.get(h.id)}));
 const sort=new Intl.Collator(document.documentElement.lang||'ru');
 heroes.sort((a,b)=>sort.compare(a.label,b.label)||a.h.id-b.h.id);
 const digit=new Intl.NumberFormat(document.documentElement.lang||'ru',{maximumFractionDigits:6,numberingSystem:'latn'});
 const num=value=>digit.format(Math.abs(value));
 const roles=[t.leader,t.buddy];
 const details=(item,ability)=>{
  const v=variants[item.id]?.[ability.id];
  const spec=v&&item.done.includes(ability.id)?v.spec:db.skills[ability.id].text[ability.level-1];
  return fallback()+bdi(game(spec)||ability.text);
 };
 function source(item,id){
  const rank=item.skills.find(e=>e.id===id);
  const badge=item.done.includes(id)?tips.breaks:rank?.awake?tips.awake:t.level+' '+(rank?.level||item.ranks[id]||'—');
  return `${skill(id)} <small>· ${esc(badge)}</small>`;
 }
 function entry(id,slot){
  const v=trainingView(get(id));
  const item=tr.replacement(id,directions[slot],model.levels.get(id));
  return {...item,done:v.done,awakened:v.awake,slot};
 }
 function pick(attr,title,id,except){
  const group=has=>heroes.filter(o=>o.has===has&&o.h.id!==except)
    .map(({h,label})=>`<option value="${h.id}" ${h.id===id?'selected':''}>${esc(label)}</option>`).join('');
  const mine=group(true),other=group(false);
  return `<label class="rx-choice"><span>${esc(title)}</span><select ${attr}>
    <option value="">${esc(t.pick)}</option>
    ${mine?`<optgroup label="${esc(t.owned)}">${mine}</optgroup><optgroup label="${esc(t.heroes)}">${other}</optgroup>`:other}
   </select></label>`;
 }
 function card(item,title){
  const {id,awakened,done}=item;
  const fromBook=item.saved&&!item.gaps.length;
  return `<div class="rx-card" data-rx-id="${id}">
    <strong>${esc(title)}</strong>${picture(id)}${name(id)}
    <bdi class="rx-ranks" dir="ltr">${ranksOf(item)}</bdi>
    ${fromBook?`<small>${esc(t.from)}</small>`:''}
    ${awakened?`<small>${esc(tips.awake)}</small>`:''}
    ${done.length?`<small>${esc(tips.breaks)} · ${done.length}</small>`:''}
   </div>`;
 }
 function gaps(item){
  const {id,gaps,ranks}=item;
  if(!gaps.length&&!Object.keys(ranks).length)return `<p class="rx-notice" role="status">${name(id)} · ${esc(w.unsupported)}</p>`;
  if(!gaps.length)return '';
  const missing=gaps.filter(([k])=>!ranks[k]);
  return `<details class="rx-entry" data-form="${id}" open>
   <summary>${name(id)} · ${esc(missing.length?w.missing:t.skills)}${missing.length?' ('+missing.length+')':''}</summary>
   <p>${esc(w.trial)}</p>
   ${gaps.map(([k,levels])=>`<label>${skill(k)}<select data-level="${k}" data-owner="${id}">${options(['',...levels],ranks[k]||'',v=>v||'—')}</select></label>`).join('')}
   </details>`;
 }
 function condition({condition:c,hero,side}){
  const blocked=!!c.blocked.length;
  const skillData=hero.skills.find(a=>a.id===c.id);
  const headline=blocked?(side==='loss'?now:side==='gain'?w.after:roles[hero.slot]):w.conditional;
  const lines=blocked?c.blocked:[c.text,c.trigger].filter(Boolean);
  const translated=lines.map(line=>hub.text(line));
  const exact=hub.id==='ru'||translated.every(x=>!/[а-яё]/iu.test(x));
  return `<article data-effect="${c.id}" data-active="${!blocked}">
   <strong>${esc(headline)} · ${name(hero.id)}</strong>
   <p>${source(hero,c.id)}</p>
   ${exact?translated.map(line=>`<p>${bdi(line)}</p>`).join(''):`<p>${details(hero,skillData)}</p>`}
   </article>`;
 }
 function results(before,after,partner){
  const rows=changes(before,after,partner,preferred);
  const percent=e=>e?'+'+num(e.value)+'%':'—';
  let hasDash=false;
  function render(row){
   if(row.condition)return condition(row);
   const {metric,a,b,delta,fixed}=row;
   const label=esc(t[metric])+' · '+esc(t[before.context.type]);
   const keep=fixed||before.id===after.id;
   const origin=(item,e,title)=>e?`<p><strong>${esc(title)}</strong> · ${name(item.id)} · ${source(item,e.id)}</p>`:'';
   if(delta===null)hasDash=true;
   const value=keep?percent(a):percent(a)+' → '+percent(b);
   const change=delta===null?'':`<b class="rx-delta"><bdi dir="ltr">${delta>0?'+':delta<0?'−':''}${num(delta)}</bdi> ${esc(w.pp)}</b>`;
   return `<details class="rx-line" data-metric="${metric}" data-fixed="${fixed}" data-delta="${delta??''}" data-start="${a?.value??''}" data-end="${b?.value??''}">
    <summary><span>${label}</span><span class="rx-num"><bdi dir="ltr">${value}</bdi>${change}</span></summary>
    ${fixed?origin(partner,a,roles[partner.slot]):origin(before,a,keep?roles[before.slot]:now)+(keep?'':origin(after,b,w.after))}
   </details>`;
  }
  // Show equal contributions from the swapped slot apart from the fixed hero.
  const fixed=row=>row.fixed||row.hero===partner;
  const shared=rows.same.filter(row=>!fixed(row));
  const stable=rows.same.filter(fixed);
  function unchanged(){
   const a=shared.length?`<p class="rx-fixed">${esc(roles[before.slot])}</p>`+shared.map(render).join(''):'';
   const b=`<p class="rx-fixed">${esc(roles[partner.slot])} · ${name(partner.id)} <bdi dir="ltr">${ranksOf(partner)}</bdi></p>`;
   return a+b+stable.map(render).join('');
  }
  const groups=['gain','loss','same'].map(k=>`<section class="rx-group" data-group="${k}">
    <h3>${esc(w[k])}</h3>
    ${k==='same'?unchanged():rows[k].map(render).join('')||`<p>${esc(w.none)}</p>`}
   </section>`).join('');
  const unique=before.id===after.id?[before,partner]:[before,after,partner];
  const sources=unique.map(item=>`<details class="rx-evidence" data-hero="${item.id}">
    <summary>${name(item.id)}</summary>
    ${item.skills.map(a=>`<strong>${source(item,a.id)}</strong><p>${details(item,a)}</p>`).join('')}
   </details>`).join('');
  return `<div data-rx-results>${groups}${hasDash?`<p class="rx-note">${esc(w.absent)}</p>`:''}
   ${rows.blocked.length?`<section class="rx-group" data-group="blocked"><h3>${esc(w.blocked)}</h3>${rows.blocked.map(render).join('')}</section>`:''}
   <h3>${esc(t.skills)}</h3>${sources}</div>`;
 }
 function markup(){
  const {slot,current,picks}=model;
  const setup=original.some(id=>!id)?`<div class="rx-base"><h3>${esc(w.build)}</h3>${current.map((id,i)=>pick('data-base="'+i+'"',roles[i],id,current[1-i])).join('')}</div>`:'';
  if(current.some(id=>!id))return setup;
  const before=entry(current[slot],slot),partner=entry(current[1-slot],1-slot);
  const context=before.context;
  let html=setup+`<div class="rx-context">${esc(context.squad.map(k=>t[k]).join(' + '))} · ${esc(t[context.mode])}</div>
   <div class="rx-roles" role="group" aria-label="${esc(w.slot)}">
    <h3>${esc(w.slot)}</h3>
    ${current.map((id,i)=>`<button type="button" data-rx-slot="${i}" aria-pressed="${i===slot}">${picture(id)}<span>${esc(roles[i])}${name(id)}</span></button>`).join('')}
   </div>`+pick('data-candidate',w.candidate,picks[slot],partner.id);
  const after=picks[slot]?entry(picks[slot],slot):null;
  html+='<div class="rx-body">';
  if(after)html+=`<div class="rx-cards">${card(before,now)}${card(after,w.after)}</div>`;
  const unique=after&&after.id!==before.id?[after,before,partner]:[before,partner];
  const sources=unique.map(gaps).join('');
  const hasValues=unique.every(v=>Object.keys(v.ranks).length);
  if(sources)html+=`<div class="rx-levels">${sources}</div>`;
  for(const item of unique)if(item.incomplete?.length)
   html+='<p class="rx-notice" role="status" data-incomplete="'+item.incomplete.join(' ')+'">'+name(item.id)+' · '+esc(t.incomplete)+' · '+item.incomplete.join(', ')+'</p>';
  if(after&&hasValues){
   if(unique.some(v=>v.gaps.some(([id])=>!v.ranks[id])))html+=`<p class="rx-note">${esc(w.partial)}</p>`;
   html+=results(before,after,partner);
  }
  return html+'</div>';
 }
 popup(`<div class="rx-top"><h2 id="rx-title">${esc(w.title)}</h2></div><div class="rx-main"></div>`,dialog=>{
  dialog.classList.add('rx');
  dialog.setAttribute('aria-labelledby','rx-title');
  const close=$('[data-close]',dialog);
  $('.rx-top',dialog).prepend(close);
  close.setAttribute('aria-label',t.back);
  close.innerHTML='<img src="/web/beast-pair/beasts/back.webp" alt="">';
  const main=$('.rx-main',dialog);
  const draw=(focus='',keep=false)=>{
   const old=focus?$(focus,main):null;
   const y=old?.getBoundingClientRect().top;
   const collapsed=keep?all('[data-form]:not([open])',main).map(el=>el.dataset.form):[];
   const content=document.createElement('template');
   content.innerHTML=markup();
   // Retain the slot portraits and the candidate menu during a comparison.
   const body=$('.rx-body',main);
   if(body&&(keep||focus==='[data-candidate]'))body.replaceWith($('.rx-body',content.content));
   else main.replaceChildren(content.content);
   for(const id of collapsed){const d=$('[data-form="'+id+'"]',main);if(d)d.open=false}
   const next=focus&&$(focus,main);
   if(next){
    next.focus({preventScroll:true});
    if(y!=null)dialog.scrollTop+=next.getBoundingClientRect().top-y;
   }
  };
  draw();
  main.onclick=event=>{
   const slot=event.target.closest('button[data-rx-slot]');
   if(!slot)return;
   model.slot=+slot.dataset.rxSlot;
   draw('[data-rx-slot="'+model.slot+'"]');
  };
  main.onchange=({target})=>{
   const d=target.dataset,value=+target.value;
   if(d.base!=null){
    model.current[+d.base]=value;
    for(const i of [0,1])if(model.picks[i]===model.current[1-i])model.picks[i]=0;
    draw('[data-base="'+d.base+'"]');
   }else if(d.candidate!=null){
    model.picks[model.slot]=value;
    draw('[data-candidate]');
   }else if(d.level){
    const temp=model.levels.get(+d.owner)||{};
    temp[d.level]=value;model.levels.set(+d.owner,temp);
    draw('[data-level="'+d.level+'"]',true);
   }
  };
  // A same-document history entry keeps Back local to the preview.
  const href=location.href,token=crypto.randomUUID();
  history.pushState({...history.state,rxPreview:token},'');
  const pop=()=>{if(dialog.open)dialog.close()};
  window.addEventListener('popstate',pop);
  dialog.addEventListener('close',()=>{
   window.removeEventListener('popstate',pop);
   if(location.href===href&&history.state?.rxPreview===token)history.back();
  },{once:true});
 });
}
