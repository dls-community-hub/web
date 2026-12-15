// Separate, read-only content. This module never registers heroes or accesses profiles.
import {bdi,esc,hub,tx,normalize} from './shared.mjs';
import {previews,terms,records,descriptions,fragments} from './preview-data.mjs';
import {previewLabels,noteText} from './preview-copy.mjs';

const img=(name,w,h)=>`<img alt="" draggable="false" width="${w}" height="${h}" src="/web/r/43f3d769a63bdba9a957/heroes/preview/${name}.webp">`;
const name=k=>terms[hub.id]?.[k]||terms.en[k];
const text=k=>`<bdi lang="${terms[hub.id]?.[k]?hub.id:'en'}" dir="auto">${esc(name(k))}</bdi>`;
const tag=n=>`<bdi dir="ltr">${esc(n)}</bdi>`;
// The same ID selects the grid cell and its read-only content. Never use these rows in the roster.
export const fileCards=previews.map(row=>({
 id:row.id,reference:row,
 aliases:[...new Set([String(row.id),...Object.values(terms).map(dict=>dict[row.name]).filter(Boolean)].map(normalize))],
 thumbnail:'/web/r/43f3d769a63bdba9a957/heroes/preview/'+row.thumb+'.webp',
 portrait:'/web/r/43f3d769a63bdba9a957/heroes/preview/'+row.portrait+'.webp'
}));
export const fileName=h=>name(h.reference.name);
export const fileMatches=(h,q)=>!q||h.aliases.some(term=>term.includes(normalize(q)));
const labels=()=>noteText(hub.id);
const fmt=v=>new Intl.NumberFormat(hub.id==='zh'?'zh-Hant':hub.id).format(v);
const bits=(template,args)=>esc(template).replace(/\{(\d+)\}/g,(_,key)=>'<b>'+tag(args[key-1])+'</b>');
const baseRows=g=>records.filter(r=>r.group===g);
const showList=arr=>arr.join(' · ');
const evidence=(vals,f,label)=>vals.length?`<p><span>${esc(label)}</span> ${tag(showList(vals.map(f)))}</p>`:'';
function report(r,special){
 const rows=special?baseRows(r.group):[r];
 const notices=rows.map(x=>x.status.length?'StatusTarget → '+x.status.join(', '):x.statusType.length?'StatusTargetType → '+x.statusType.map(v=>v.join(', ')).join(' / '):'');
 const head=r.root===11277?'exclusive_relics':'hero_enhance';
 const chain=[1127,r.root,...(r.group!==r.root?[r.group]:[])].join(' → ');
 return `<div class="hv-refs" dir="ltr" hidden>
  <p>${tag(head+' · '+chain)}</p>
  <p>${tag(r.name)} · ${tag(r.desc)}</p>
  ${rows.map((x,i)=>`<p>skills_group[${x.group}, Lv ${x.lv}]</p>
  <p>skills → ${tag(showList(x.acts))}</p>
  ${evidence(x.buff,n=>n,'Buff →')}${evidence(x.trigger,n=>n,'TriggerBuff →')}
  ${notices[i]?`<p>${tag(notices[i])}</p>`:''}
  ${x.group===112751&&x.lv===1?'<p>11275121 · ActionValue → 11275111</p><p>SkillValue [1, 50, 1000, 0]</p>':''}`).join('')}
  ${r.root===11277?'<p>CostItem 55015 · CostNum [50, 90, 140, 220]</p>':''}
 </div>`;
}
function facts(r,special,u,t){
 const n=labels(),l=hub.id,boost=r.group!==r.root;
 const official=descriptions[l]||descriptions.en;
 const isCaption=[11271,11275,11277].includes(r.root);
 const caption=r.root===11271?n.shot:r.root===11275?(n.stack+(boost?' '+n.finisher:'')):r.root===11277?n.item:official[r.desc];
 const note=r.root===11271?n.extra:r.group===112741||r.root===11277?n.shock:'';
 const blocked=r.status.length||r.statusType.length;
 const title=boost?u.boost:n.base;
 const condition=l==='ru'&&r.root===11273?(boost?'ЗАЩ теперь действует и вне гарнизона. Снижение урона от стрелков по-прежнему требует гарнизона.':'Оба бонуса действуют в гарнизоне.'):'';
 return `<div aria-live="polite" data-active-record="${r.group}" data-lv="${r.lv}">
  <h4>${esc(title)}${special?' · '+esc(u.power)+' · '+tag(fmt(r.power)):' · '+esc(t.level)+' '+tag(r.lv)}</h4>
  <p class="hv-effect" lang="${isCaption||descriptions[l]?l:'en'}" dir="auto">${bits(caption,r.params)}</p>
  ${condition?`<p class="hv-context">${esc(condition)}</p>`:''}
  ${blocked?`<div class="hv-warning">${note?`<strong>${esc(note)}</strong> `:''}${esc(n.missing)}</div>`:''}
 </div>
 <button type="button" class="hv-source" data-source-ref aria-expanded="false">${esc(n.links)} · ${tag('ID '+r.group)}</button>${report(r,special)}`;
}
export function inspectRecord(btn){
 const pane=btn.closest('.hv-data');
 if(!pane)return;
 if(btn.hasAttribute('data-source-ref')){
  const ref=pane.querySelector('.hv-refs');
  ref.hidden=!ref.hidden;btn.setAttribute('aria-expanded',String(!ref.hidden));return;
 }
 const group=Number(btn.dataset.levelRef),level=Number(btn.dataset.recordLevel);
 const r=records.find(v=>v.group===group&&v.lv===level&&v.root===Number(pane.dataset.ownerGroup));
 if(!r)return;
 for(const tab of pane.querySelectorAll('[data-level-ref]'))tab.setAttribute('aria-pressed',String(tab===btn));
 pane.querySelector('.hv-record').innerHTML=facts(r,r.root===11275,previewLabels(hub.id),tx());
}
function skillRow(s,u,t,relic=false){
 const n=labels(),group=s.id,all=baseRows(group),special=!!s.contexts,basic=special?all.slice(0,1):all;
 const boost=s.enhancedId?baseRows(s.enhancedId)[0]:null;
 const levelChoice=(row,label,power)=>`<button type="button" data-level-ref="${row.group}" data-record-level="${row.lv}" aria-pressed="${row===basic[0]}" aria-label="${esc(label)}${power?' · '+esc(fmt(row.power)):''}">${power?`<span>${tag(row.lv)}</span><strong>${tag(fmt(row.power))}</strong>`:esc(label)}</button>`;
 const controls=special?`<p class="hv-raw">${esc(u.raw)}</p><div class="hv-options">${levelChoice(basic[0],n.base,false)}${levelChoice(boost,u.boost,false)}</div>`:
  `<div class="hv-info">${esc(relic?u.special:u.power)}</div>
  <div class="hv-values" style="--hv-cols:${basic.length}">${basic.map(x=>levelChoice(x,t.level+' '+x.lv,true)).join('')}</div>
  ${boost?`<button type="button" class="hv-boost" data-level-ref="${boost.group}" data-record-level="${boost.lv}" aria-pressed="false"><span>${esc(u.boost)} · ${esc(t.level)} ${tag(boost.lv)}</span><b>${tag(fmt(boost.power))}</b></button><p class="hv-sub">${esc(n.only5)}</p>`:''}`;
 const range=special?'':`<span class="hv-range">${tag(basic[0].lv+'–'+basic.at(-1).lv)}</span>`;
 return `<details data-ref="${group}"${relic?' class="hv-item"':''}><summary>${relic?'<span class="hv-placeholder" aria-hidden="true">?</span>':img(s.icon,149,149)}
 <span class="hv-skill">${text(s.key)}${relic?`<small>${esc(u.special)}</small>`:''}</span>${range}</summary>
 <div class="hv-more hv-data" data-owner-group="${group}">${controls}<div class="hv-record">${facts(basic[0],special,u,t)}</div></div></details>`;
}
function fragment(row,u){
 const id=row.id===1126?51126:51127,dict=fragments[hub.id]||fragments.en;
 return `<div class="hv-fg" lang="${fragments[hub.id]?hub.id:'en'}"><h4>${bdi(dict['item_name'+id])}<span>${tag('ID '+id)}</span></h4><p>${bdi(dict['item_des'+id])}</p></div>`;
}
function goals(row,u,t){
 const g=row.goals;
 const pair=(label,val)=>`<li><span>${esc(label)}</span>${val?`<strong>${tag(val)}</strong>`:''}</li>`;
 return `<section class="hv-goals"><h3>${text('storybook_title')}</h3><div class="hv-box">
  <p>${esc(u.goals)}</p><ul>
  ${pair(t.heroLevel,g.level)}${pair(u.rank,g.stars+' ★')}<li><span>${esc(u.raises)}</span><span class="hv-targets">${g.raises.map(v=>`<strong>${tag(v)}</strong>`).join('')}</span></li>
  ${g.awake?pair(u.awaken):''}${g.special?pair(u.special,g.special):''}${g.all?pair(u.all):''}
  </ul></div></section>`;
}
export function fileCard(row){
 const u=previewLabels(hub.id),t=tx();
 const n=labels();
 const skills=row.skills.length?`<div class="hv-box hv-list"><div class="hv-level">${esc(t.level)}</div>${row.skills.map(s=>skillRow(s,u,t)).join('')}</div>`:
 `<div class="hv-empty"><b>${esc(u.unknown)}</b><p class="hv-muted">${esc(n.owner)}</p></div>`;
 const relic=row.relic?`<div class="hv-box hv-list hv-item-list">${skillRow(row.relic,u,t,true)}</div>`:'';
 return `<article class="hv-page" data-file-card="${row.id}">
  <div class="hv-hero" data-ref-id="${row.id}"><div><span class="hv-id" dir="ltr">ID ${row.id}</span><h2 aria-live="polite">${text(row.name)}</h2></div>${img(row.portrait,203,149)}</div>
  <div class="hv-notice" role="note"><span aria-hidden="true">!</span><p>${esc(u.notice)}</p></div>
  <section class="hv-skills"><h3>${esc(t.skills)}</h3>${skills}</section>${relic}${fragment(row,u)}${goals(row,u,t)}<p class="hv-cycle">${esc(row.skills.length?n.daisy:n.cycle)}</p>
 </article>`;
}
