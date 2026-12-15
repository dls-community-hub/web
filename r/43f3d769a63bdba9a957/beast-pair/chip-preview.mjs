import {inherit} from './core.mjs';
import {compareChip} from './chip-diff.mjs';
import {PERCENT_FIELDS} from './model.mjs';
import {parameters,translations} from './chip-text.mjs';
import copy from './chip-copy.mjs';

export function showChipPreview({root,hub,t,esc,leader,support,side,slot,part,options,
  chip,empty,proposal,tech,ratio,partial,name,icon,quality,stepper,steps,moveRank,cell,diff,error,returnTo}) {
  const dialog=document.createElement('dialog');
  const u=copy[hub.id], words=translations[hub.id], choices=new Map(options);
  const label=(id,row)=>words?.[0][id]||hub.gameAlias(row[0])||row[0];
  const fmt=new Intl.NumberFormat(hub.tag,{maximumFractionDigits:1});
  const pct=inherit(1,ratio,'property')===null?'—':fmt.format(Number(String(ratio).trim().replace(',','.')))+'%';
  const old=chip?{...chip}:empty?null:undefined;
  const trial={current:old,replacement:proposal};
  const supportSide=side==='support';
  const rtl=document.documentElement.dir==='rtl',arrow=rtl?'←':'→';
  const bdi=x=>'<bdi dir="ltr">'+esc(x)+'</bdi>';
  const $=q=>dialog.querySelector(q);
  const role=(p,k)=>`<div class="cs-pet" data-active="${k===side}">
    <img alt="" src="/web/art-verified/beast/${Number(p.id)}.webp" width="38" height="38">
    <span><small>${k==='leader'?t.primary:t.support}</small><bdi>${esc(name(p))}</bdi></span></div>`;
  const title=k=>k==='current'?t.current:t.candidate;
  function editor(k) {
    const c=trial[k],r=choices.get(c?.id), canEdit=k==='replacement'||old===undefined;
    const text=r?label(c.id,r):c===null?t.vacant:u.select;
    const info=r?`<small>${quality(r)} · ${bdi(r[4][c.rank][0]+'★')} · ${t.step} ${c.rank}</small>`:'';
    const content=`${icon(slot,r)}<span><small>${title(k)}</small><bdi>${esc(text)}</bdi>${info}</span>`;
    if(!canEdit)return `<div class="cs-choice">${content}</div>`;
    return `<button type="button" class="cs-choice" data-open="${k}" aria-controls="cs-${k}" aria-expanded="${c===undefined}">
      ${content}<i aria-hidden="true">⌄</i></button>
      <div class="cs-options" id="cs-${k}" ${c===undefined?'':'hidden'}>
        <button type="button" data-choice="" aria-pressed="${c===null}">− ${t.vacant}</button>
        ${options.map(([id,row])=>`<button type="button" data-choice="${id}" aria-pressed="${c?.id===id}">
          ${icon(slot,row)}<span><bdi>${esc(label(id,row))}</bdi><small>${quality(row)}</small></span></button>`).join('')}
      </div>
      ${r?`<div class="cs-rank">${stepper(r,c)}${steps(r,c,true)}</div>`:''}`;
  }
  function line(k,v) {
    const tone=v.delta>0?'gain':v.delta<0?'loss':'same';
    return `<div class="cs-line" data-stat="${k}" data-tone="${tone}" data-delta="${v.delta}">
      <span>${t[k]}</span><strong>${bdi(diff(k,v.delta))}</strong>
      <div>${bdi(cell(k,v.before))} ${arrow} ${bdi(cell(k,v.after))}</div></div>`;
  }
  function group(title,rows,keys,kind){
    return keys.length?`<section data-group="${kind}"><h4>${title}</h4>${keys.map(k=>line(k,rows[k])).join('')}</section>`:'';
  }
  function setEffects(sets){
    const shown=Object.entries(sets).flatMap(([state,rows])=>rows.map(row=>({state,row})));
    const text=({state,row},conditional)=>{
      const tag={gain:u.then,loss:u.before,kept:u.kept}[state];
      const key=[row.id,row.count,row.rank].join('/');
      const name=words?.[1][row.id]||hub.gameAlias(row.name)||row.name;
      const args=parameters[key],dict=words||translations.ru;
      const desc=conditional&&args?dict[2][args[0]].map(x=>typeof x==='number'?args[x]:x).join(''):'';
      return `<div class="cs-set" data-set="${key}" data-status="${state}">
        <small>${tag}</small> <bdi>${esc(name)}</bdi> ${bdi('×'+row.count+' · '+row.star+'★')}
        ${desc?`<p lang="${words?hub.tag:'ru'}" dir="auto">${words?'':'(RU) '}${esc(desc)}</p>`:''}</div>`;
    };
    const changed=shown.filter(x=>x.state!=='kept'),conditional=shown.filter(x=>x.row.conditional);
    return (changed.length?`<section class="cs-sets"><h4>${t.sets}</h4>${changed.map(x=>text(x,false)).join('')}</section>`:'')+
      (conditional.length?`<details class="cs-conditions"><summary>${u.conditions} (${conditional.length})</summary>
        <p>${t.conditional}</p>${conditional.map(x=>text(x,true)).join('')}</details>`:'');
  }
  function results() {
    if(trial.current===undefined||trial.replacement===undefined)return '';
    const res=compareChip({leader,support,side,slot,tech,ratio,...trial});
    if(res.error){
      const problem={pair:u.pair,socket:u.invalid,ratio:t.badRatio,unspecified:u.ask}[res.error]||t[error(res.error)];
      return `<p class="cs-caution" role="alert">${esc(problem)}</p>`;
    }
    const {pair,contribution,own,changes:{gain,loss},sets}=res;
    const all=Object.keys(pair),affected=all.filter(k=>own[k].delta||contribution[k].delta);
    const same=all.filter(k=>pair[k].delta===0);
    const heading=`<div class="cs-head"><b>${u.total}</b><span>${u.before} ${arrow} ${u.then}</span></div>`;
    const zero=`<div class="cs-zero">${u.noChange} · ${bdi('Δ 0')}</div>`;
    const received=supportSide?`<section data-group="contribution"><h4>${t.toLeader} · ${bdi(pct)}</h4>
      ${affected.length?affected.map(k=>line(k,contribution[k])).join(''):bdi('Δ 0')}
      ${affected.some(k=>PERCENT_FIELDS.has(k))?`<p>${u.round}</p>`:''}</section>
      ${affected.length?`<details data-source><summary>${t.support} · ${t.change}</summary>${affected.map(k=>line(k,own[k])).join('')}</details>`:''}`:'';
    return heading+(!gain.length&&!loss.length?zero:'')+
      group(t.gain,pair,gain,'gain')+group(t.lose,pair,loss,'loss')+received+setEffects(sets)+
      (same.length?`<details data-same><summary>${same.length===all.length?t.stats:u.noChange} (${same.length})</summary>${same.map(k=>line(k,pair[k])).join('')}</details>`:'');
  }

  dialog.className='eq-dialog cs-preview';
  dialog.setAttribute('aria-labelledby','cs-title');
  dialog.setAttribute('data-dls-original','');
  dialog.innerHTML=`<div class="eq-dialog-title"><h3 id="cs-title">${u.preview}</h3>
    <button type="button" data-cs-close autofocus aria-label="${esc(hub.text('Закрыть'))}">×</button></div>
    <div class="cs-body">
      <div class="cs-pets">${role(leader,'leader')}${role(support,'support')}</div>
      <div class="cs-meta"><b>${t[part]}</b><span>${t.transfer} · ${bdi(pct)}</span></div>
      <p class="cs-only">${u.trial}</p>
      ${partial?`<p class="cs-caution">${t.incomplete}</p>`:''}
      ${old===undefined?`<p data-ask class="cs-caution">${u.ask}</p>`:''}
      <div data-edit="current">${editor('current')}</div>
      <div data-edit="replacement" ${old===undefined?'hidden':''}>${editor('replacement')}</div>
      <div class="cs-results" aria-live="polite" aria-atomic="true">${results()}</div>
    </div>`;
  root.append(dialog);
  const body=$('.cs-body'), href=location.href, scroll=window.scrollY, token=crypto.randomUUID();
  const back=()=>dialog.close();
  history.pushState({...history.state,chipPreview:token},'');
  window.addEventListener('popstate',back);
  dialog.addEventListener('close',()=>{
    window.removeEventListener('popstate',back);
    dialog.remove();
    if(location.href!==href)return;
    if(history.state?.chipPreview===token)history.back();
    returnTo()?.focus({preventScroll:true});
    window.scrollTo({top:scroll,behavior:'instant'});
  },{once:true});
  dialog.addEventListener('click',e=>{
    if(e.target===dialog){
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back();
    }
    const button=e.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if('csClose' in d)return back();
    const box=button.closest('[data-edit]');
    if(!box)return;
    const which=box.dataset.edit;
    if('open' in d){
      const list=box.querySelector('.cs-options');
      list.hidden=!list.hidden;button.setAttribute('aria-expanded',String(!list.hidden));
      if(!list.hidden)body.scrollTop+=button.getBoundingClientRect().top-body.getBoundingClientRect().top-6;
      return;
    }
    let focus='[data-open]';
    if('choice' in d){
      const id=d.choice;
      if(id&&!choices.has(id))return;
      const same=trial.current?.id===id?trial.current:null;
      trial[which]=id?{id,rank:trial[which]?.id===id?trial[which].rank:same?.rank||Object.keys(choices.get(id)[4])[0]}:null;
    }else if(d.star||d.rank){
      const c=trial[which];
      moveRank(c,choices.get(c?.id),d);
      focus=d.star?`[data-star="${d.star}"]`:`[data-rank="${d.rank}"]`;
    }else if('steps' in d){
      const sub=box.querySelector('[data-substeps]');if(sub)sub.hidden=!sub.hidden;
      return;
    }else return;
    box.innerHTML=editor(which);
    if(which==='current'){
      $('[data-ask]').hidden=true;
      $('[data-edit="replacement"]').hidden=false;
    }
    $('.cs-results').innerHTML=results();
    const target=box.querySelector(focus);
    (target&&!target.disabled?target:box.querySelector('[data-open]'))?.focus({preventScroll:true});
    if('choice' in d)body.scrollTop=0;
  });
  dialog.showModal();
}
