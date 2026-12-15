import {showChipPreview} from './chip-preview.mjs';
import previewLabels from './chip-copy.mjs';
import {catalog} from './core.mjs';
import {compose,statValue,getUpgradeOptions,PERCENT_FIELDS} from './model.mjs';
import {sockets,circuit,glyph} from './board.mjs';

const parts = ['','lArm','rArm','lLeg','rLeg','brain','spine'];
const types = ['','fires','water','grass','physical'];
const image = file => `<img class="eq-icon" src="/web/beast-pair/icons/${file}.webp" alt="">`;
const roles = ['leader','a','b'];
const fresh = id => ({id:String(id),level:'1',stage:'1',potential:{},chips:[],emptySlots:[]});
const rows = [
  [527,'combo','Комбо'],[514,'atk','АТК'],[524,'hp','ОЗ'],[519,'def','ЗАЩ'],
  [528,'crit'],[529,'counter'],[530,'comboDmg'],[531,'critDmg'],[532,'counterDmg'],
  [534,'reduceCombo'],[535,'reduceCrit'],[536,'reduceCounter'],[585,'elementReduction']
];
// Only the labels and order of the chip overview live here. compose provides
// the effects before sets. Keep the original model's unit and fixed-value path.
const options = new Map();
function upgrades(id) {
  if(!id)return null;
  if(!options.has(id))options.set(id,getUpgradeOptions(id));
  return options.get(id);
}
const available=(id,slot)=>upgrades(id)?.chips.find(([n])=>n===slot)?.[1]||[];
const lookup=(id,slot,c)=>available(id,slot).find(([n])=>n===c?.id)?.[1];
const findChip=(p,slot)=>p.chips.find(c=>lookup(p.id,slot,c));
const missing=p=>!!p.id && sockets.some(([s])=>!p.emptySlots.includes(s)&&!findChip(p,s));
const normalize=p=>({
  ...fresh(p.id),level:String(p.level),stage:String(p.stage),potential:{...p.potential},
  chips:(p.chips||[]).map(c=>({id:String(c.id),rank:String(c.rank)})),
  emptySlots:sockets.map(([s])=>s).filter(s=>Array.isArray(p.emptySlots)&&p.emptySlots.includes(s))
});
const starGroups=row=>{
  const result=new Map();
  for(const [rank,[star]] of Object.entries(row?.[4]||{})){
    if(!result.has(star)) result.set(star,[]);
    result.get(star).push(rank);
  }
  return result;
};

export function equipment({root,hub,esc,beast,name,option,stageOptions,changed,compare,tech,error,ratio,cell,diff}) {
  const $=s=>root.querySelector(s);
  const state=Object.fromEntries(roles.map(k=>[k,fresh('')]));
  const memory=Object.fromEntries(roles.map(k=>[k,new Map()]));
  const position={leader:5,a:5,b:5};
  let t,active='leader',tab='level',draft,more=false,fmt;
  const get=k=>normalize(state[k]);
  function set(k,build){
    const prev=state[k];
    if(prev.id)memory[k].set(prev.id,prev);
    state[k]=normalize(build);
  }
  const role=k=>k==='leader'?t.primary:k==='a'?t.support:t.candidate;
  const animal=p=>catalog.find(b=>b.id===Number(p.id));
  const chipName=row=>hub.gameAlias(row[0])||row[0];
  const quality=row=>row[5]===2?t.rare:row[5]===3?t.elite:t.legend;
  const level=p=>{
    if(!p.level)return '—';
    const label=hub.text('Ур. '+p.level);
    return label.length>7?p.level:label;
  };
  function head(p) {
    if(!p.id)return '<span class="eq-head eq-blank" aria-hidden="true"><i>+</i></span>';
    const tier=animal(p).stages[p.stage-1]?.[0];
    return `<span class="eq-head" aria-hidden="true"><i><img src="/web/art-verified/beast/${Number(p.id)}.webp" alt="">
      <bdi><span class="eq-full">${esc(level(p))}</span><span class="eq-compact">${esc(p.level||'—')}</span></bdi>${image(types[upgrades(p.id).element])}
      ${tier===13?'<span class="eq-grade">'+image('class-13')+'</span>':''}</i></span>`;
  }
  function roleButton(k) {
    const p=state[k];
    return `<button type="button" class="eq-card" data-role="${k}" aria-pressed="${active===k}">
      ${head(p)}<span><em>${role(k)}</em><strong>${p.id?beast(animal(p)):t.pick}</strong></span></button>`;
  }
  function cardRow(){
    $('[data-cards]').innerHTML=roleButton('leader')+roleButton(active==='b'?'b':'a');
    for(const k of ['a','b']){
      const el=$('[data-modify="'+k+'"]'), p=state[k];
      el.innerHTML=`${head(p)}<span>${role(k)}<strong>${p.id?beast(animal(p)):t.pick}</strong></span>${glyph('pen')}`;
    }
  }
  function template(messages) {
    t=messages;
    fmt=new Intl.NumberFormat(hub.tag,{useGrouping:'always',maximumFractionDigits:3});
    return `<section class="eq" aria-label="${t.title}">
      <div class="eq-top"><button type="button" data-eq-back aria-label="${t.back}">${glyph('back')}</button>
        <b dir="ltr">DLS HUB</b><i>/</i><span>${t.heading}</span></div>
      <div class="eq-deck" data-cards></div>
      <div class="eq-tabs" role="group" aria-label="${t.gear}">
        ${['level','potential','chips'].map(k=>`<button data-surface="${k}" type="button">${glyph(k)}<span>${t[k]}</span></button>`).join('')}
      </div>
      <div class="eq-face"></div><aside class="eq-panel"></aside>
    </section>
    <div class="eq-return" hidden><button type="button" data-modify="current">${t.current} · ${t.support}</button></div>
    <dialog class="eq-dialog" aria-labelledby="eq-title"></dialog>`;
  }
  function edit(k,surface=tab,scroll=true) {
    active=k;tab=surface;more=false;
    render();
    if(scroll)top();
  }
  function top(){ $('.eq').scrollIntoView({block:'start'}); }
  function picker(k) {
    const modal=$('.eq-dialog');
    const group=catalog.slice().sort((a,b)=>name(a).localeCompare(name(b),hub.tag));
    modal.innerHTML=`${title(role(k)+' · '+t.beast)}
      <div class="eq-list">${group.map(b=>`<button type="button" data-animal="${b.id}" data-for="${k}" aria-pressed="${String(b.id)===state[k].id}">
        <img src="/web/art-verified/beast/${b.id}.webp" alt="">${beast(b)}</button>`).join('')}</div>`;
    modal.showModal();
    modal.scrollTop=0;
  }
  const title=text=>`<div class="eq-dialog-title"><h3 id="eq-title">${esc(text)}</h3>
    <button type="button" data-dismiss aria-label="${esc(hub.text('Закрыть'))}">×</button></div>`;

  function slotIcon(slot,row){
    // The supplied crossed-swords motif is used only with water/combo chips.
    // All other families use the client position image, not an invented suit.
    // Water, ungrouped or the Tide/Current suit pairs from stats-data.
    const combo=row?.[1]===2 && [0,9,10,39,40].includes(row[3]);
    return `<span class="eq-medal ${combo?'eq-water':''}">${image(combo?'combo-water':'slot-'+slot)}</span>`;
  }
  function description(chip,row,empty){
    if(!row)return empty?t.vacant:t.unknown;
    return chipName(row)+' · '+quality(row)+' · '+row[4][chip.rank][0]+'★ · '+t.step+' '+chip.rank;
  }
  function socket(p,slot,x,y){
    const chip=findChip(p,slot),row=lookup(p.id,slot,chip),empty=p.emptySlots.includes(slot);
    const selected=position[active]===slot;
    const desc=t[parts[slot]]+' · '+description(chip,row,empty);
    const star=row?.[4][chip?.rank]?.[0];
    return `<button type="button" class="eq-socket" data-socket="${slot}" data-state="${row?'set':empty?'empty':'unknown'}"
      aria-label="${esc(desc)}" aria-pressed="${selected}" title="${esc(desc)}" style="left:${50+x/6}%;top:${(290+y)/6}%">
        <span class="eq-rim">${slotIcon(slot,row)}</span>
        <span class="eq-star" aria-hidden="true">${row?(star?'★'.repeat(star):'0★'):empty?'−':'?'}</span>
        ${selected?`<i>${glyph('pen')}</i>`:''}</button>`;
  }
  function board(p){
    return `<div class="eq-board" dir="ltr">${circuit}
      <button type="button" class="eq-center" data-swap aria-label="${esc(p.id?t.edit+' · '+name(animal(p)):t.pick)}">${head(p)}</button>
      ${sockets.map(([slot,x,y])=>socket(p,slot,x,y)).join('')}</div>`;
  }
  function stepper(row,c) {
    const groups=starGroups(row);
    const stars=[...groups.keys()], star=row?.[4]?.[c?.rank]?.[0], ranks=groups.get(star)||[];
    const idx=stars.indexOf(star);
    return `<div class="eq-step"><span>${t.stars}</span>
      <button type="button" data-star="-1" aria-label="${t.stars} −" ${idx<=0?'disabled':''}>−</button>
      <button type="button" data-steps ${ranks.length<2?'disabled':''} aria-label="${t.rank}" class="eq-digit">
        ${star??'—'}${ranks.length>1?`<small dir="ltr">${ranks.map(r=>r===c.rank?'●':'○').join(' ')}</small>`:''}</button>
      <button type="button" data-star="1" aria-label="${t.stars} +" ${idx<0||idx===stars.length-1?'disabled':''}>+</button></div>`;
  }
  function steps(row,c,opened){
    const ranks=starGroups(row).get(row?.[4]?.[c?.rank]?.[0])||[];
    if(ranks.length<2)return '';
    return `<div data-substeps ${opened?'':'hidden'}><span>${t.step}</span>${ranks.map((r,i)=>`<button type="button" data-rank="${r}" aria-pressed="${r===c.rank}">${i+1}/${ranks.length}</button>`).join('')}</div>`;
  }
  function stat(label,value) {
    return `<div class="eq-stat"><span>${label}</span><bdi dir="ltr">${value}</bdi></div>`;
  }
  function bonuses(p) {
    const view=compose({...p,potential:{}});
    if(view.error)return `<p>${t[error(view.error)]}</p>`;
    const summary=[];
    for(const [id,key,short] of rows){
      const values=view.sources.chips.filter(([type])=>type===id).map(([,v])=>v);
      if(!values.length)continue;
      const total=statValue(0,[],values);
      const text=fmt.format(PERCENT_FIELDS.has(key)?total/10:total)+(PERCENT_FIELDS.has(key)?'%':'');
      summary.push(stat(hub.id==='ru'&&short?short:t[key],'+'+text));
    }
    return `<div class="eq-bonus"><button type="button" class="eq-headline" data-more aria-expanded="${more}" ${summary.length<=3?'disabled':''}>${t.bonuses}
      ${summary.length>3?'<i></i>':''}</button>
      <div data-bonus-list>${summary.length?summary.slice(0,more?undefined:3).join(''):stat(t.noBuff,'—')}</div>
      ${missing(p)?`<p class="eq-hint">${t.incomplete}</p>`:''}</div>`;
  }
  const launch=()=>`<button type="button" class="cs-launch" data-chip-preview aria-haspopup="dialog"><span aria-hidden="true">⇄</span> ${previewLabels[hub.id].preview}</button>`;
  function preview(){
    const slot=position[active],p=get(active),chip=findChip(p,slot),empty=p.emptySlots.includes(slot);
    const helper=active==='b'?'b':'a';
    const leader=get('leader'),support=get(helper);
    const fromPicker=!!draft;
    let proposal;
    if(draft?.chip&&(draft.chip.id!==chip?.id||draft.chip.rank!==chip?.rank))proposal={...draft.chip};
    if(draft?.empty&&!empty)proposal=null;
    if(fromPicker)close();
    if(!leader.id||!support.id||leader.id===support.id){
      const modal=$('.eq-dialog');
      modal.innerHTML=title(previewLabels[hub.id].preview)+
        '<p class="cs-prerequisite" role="status">'+esc(previewLabels[hub.id].pair)+'</p>';
      modal.showModal();
      return;
    }
    const partial=[leader,support].some((b,i)=>sockets.some(([n])=>
      !(n===slot&&i===Number(active!=='leader'))&&!b.emptySlots.includes(n)&&!findChip(b,n)));
    showChipPreview({root,hub,t,esc,leader,support,side:active==='leader'?'leader':'support',slot,part:parts[slot],
      options:available(p.id,slot),chip,empty,proposal,tech,ratio:ratio(),partial,name:b=>name(animal(b)),
      icon:slotIcon,quality,stepper,steps,moveRank,cell,diff,error,
      returnTo:()=>$(fromPicker?'[data-socket="'+slot+'"]':'.eq-panel [data-chip-preview]')});
  }
  function panel(p){
    const slot=position[active], c=findChip(p,slot),row=lookup(p.id,slot,c);
    const label=description(c,row,p.emptySlots.includes(slot));
    return `<div class="eq-headline">${t.selected}<i class="eq-grille"></i></div>
      <button type="button" class="eq-chip" data-change-chip aria-label="${esc(t[parts[slot]]+' · '+label)}" title="${esc(label)}">
        <span>${t.chip}</span>${row?slotIcon(slot,row):`<b>${label}</b>`}<i></i></button>
      ${stepper(row,c)}${steps(row,c,false)}${launch()}${bonuses(p)}`;
  }
  function openChip(slot) {
    position[active]=slot;
    if(!state[active].id){picker(active);return;}
    const p=state[active], chip=findChip(p,slot);
    draft={slot,chip:chip?{...chip}:null,empty:p.emptySlots.includes(slot)};
    render();
    const modal=$('.eq-dialog');
    modal.innerHTML=title(t[parts[slot]])+launch()+`<div class="eq-options"></div><div class="eq-commit"></div>`;
    drawChoices();
    modal.showModal();
    modal.scrollTop=0;
  }
  function drawChoices() {
    const {slot,chip,empty}=draft,p=state[active],row=lookup(p.id,slot,chip);
    const list=$('.eq-options');
    list.innerHTML=`<div class="eq-off">${['unknown','vacant'].map((v,i)=>`<button type="button" data-clear="${v}" aria-pressed="${!chip&&!!i===empty}">${i?'−':'?'} ${t[v]}</button>`).join('')}</div>
      ${available(p.id,slot).map(([id,r])=>`<button type="button" data-chip-id="${id}" aria-pressed="${chip?.id===id}">
        ${slotIcon(slot,r)}<span><bdi>${esc(chipName(r))}</bdi><small>${quality(r)}</small></span></button>`).join('')}`;
    $('.eq-commit').innerHTML=`<strong><bdi>${esc(row?chipName(row):empty?t.vacant:t.unknown)}</bdi></strong>
      ${stepper(row,chip)}${steps(row,chip,true)}
      <button class="eq-gold" type="button" data-commit>${t.apply}</button>`;
  }
  function moveRank(c,row,d){
    if(!row)return;
    if(d.rank&&row[4][d.rank])c.rank=d.rank;
    if(d.star){
      const groups=starGroups(row), stars=[...groups.keys()];
      const next=stars[stars.indexOf(row[4][c.rank][0])+Number(d.star)];
      if(!groups.has(next))return;
      c.rank=groups.get(next)[0];
    }
  }
  function updateStep(d){
    const p=state[active], slot=position[active], c=draft?draft.chip:findChip(p,slot);
    const row=lookup(p.id,slot,c);
    if(!row)return;
    moveRank(c,row,d);
    if(draft)drawChoices();
    else{changed();render();}
  }
  function levelForm(p) {
    return `<div class="eq-fields">
      <button class="eq-beast" type="button" data-swap>${head(p)}<strong>${beast(animal(p))}</strong>${glyph('pen')}</button>
      <div class="bp-fields"><label>${t.level}<input type="number" name="${active}-level" inputmode="numeric" min="1" max="100" step="1" value="${esc(p.level)}"></label>
      <label>${t.stage}<select name="${active}-stage">${stageOptions(animal(p).stages)}</select></label></div>
      <button type="button" data-save="${active}">${t.save}</button></div>`;
  }
  function potentialForm(p){
    return `<div class="eq-fields eq-pot">${upgrades(p.id).potential.map(([seq,type,label,data])=>{
      const branch=type===1?t.basic:(type===2?t.advanced:t.special)+' '+esc(label[0]?.replace('-',''));
      const levels=Array.from({length:data.length},(_,i)=>option(i+1,i+1)).join('');
      return `<label>${branch}<select data-pot="${seq}">${option(0,'0 · '+t.locked)}${levels}</select></label>`;
    }).join('')}</div>`;
  }
  const cta=()=>`<button type="button" class="eq-gold" data-compare-support>${t.compareSupport}</button>`;
  function updatePanel(){
    const p=state[active], pane=$('.eq-panel');
    if(!p.id){
      pane.innerHTML=`<div class="eq-headline">${t.title}</div><p>${t.helpFind}</p>
        <button type="button" data-example>${t.example}</button><button type="button" data-field-case>${t.screens}</button>`;
    }else if(tab==='chips'){
      pane.innerHTML=panel(p)+cta();
    }else{
      const view=compose(p,tech);
      pane.innerHTML=`<div class="eq-headline">${role(active)}</div>
        <div class="eq-info">${view.error?`<p role="status">${t[error(view.error)]}</p>`:
          ['atk','def','hp'].map(k=>stat(t[k],fmt.format(view.stats[k]))).join('')}</div>
        ${tab==='potential'?`<p>${t.gearHelp}</p>`:''}
        <button type="button" data-advance>${tab==='level'?t.potential:t.chips} ›</button>`+cta();
    }
  }
  function render(){
    const p=state[active], face=$('.eq-face');
    cardRow();
    $('.eq').dataset.section=tab;
    $('.eq-return').hidden=active!=='b';
    for(const b of root.querySelectorAll('[data-surface]'))b.setAttribute('aria-pressed',String(tab===b.dataset.surface));
    if(!p.id&&tab!=='chips'){
      face.innerHTML=`<button type="button" data-swap class="eq-first">${head(p)}${t.pick}</button>`;
    }else if(tab==='chips')face.innerHTML=board(p);
    else if(tab==='potential'){
      face.innerHTML=potentialForm(p);
      for(const n of face.querySelectorAll('[data-pot]'))n.value=p.potential[n.dataset.pot]||'0';
    }else{
      face.innerHTML=levelForm(p);
      face.querySelector('select').value=p.stage;
    }
    updatePanel();
  }
  function input(el) {
    const p=state[active];
    if(el.dataset.pot){
      if(Number(el.value))p.potential[el.dataset.pot]=el.value;
      else delete p.potential[el.dataset.pot];
    }else if(el.name===active+'-level')p.level=el.value;
    else if(el.name===active+'-stage')p.stage=el.value;
    else return false;
    cardRow();
    const button=$('.eq-beast');
    if(button)button.querySelector('.eq-head').outerHTML=head(p);
    updatePanel();return true;
  }
  function close(){
    $('.eq-dialog').close();draft=null;
  }
  function click(btn){
    const d=btn.dataset;
    if('chipPreview' in d)preview();
    else if('eqBack' in d)document.querySelector('[data-bp-back]').click();
    else if('swap' in d)picker(active);
    else if(d.role){
      if(active===d.role||!state[d.role].id)picker(d.role);
      else edit(d.role);
    }else if(d.modify){
      const k=d.modify==='current'?'a':d.modify;
      if(!state[k].id)picker(k);
      else edit(k,d.modify==='current'?tab:'level');
    }else if(d.animal){
      const k=d.for;
      close();
      if(d.animal!==state[k].id){
        set(k,memory[k].get(d.animal)||fresh(d.animal));
        changed(true);
      }
      edit(k,k==='b'&&active!=='b'?'level':tab);
    }else if(d.surface)edit(active,d.surface);
    else if('advance' in d)edit(active,tab==='level'?'potential':'chips');
    else if(d.socket||'changeChip' in d)openChip(Number(d.socket)||position[active]);
    else if(d.chipId){
      if(draft.chip?.id!==d.chipId){
        const row=lookup(state[active].id,draft.slot,{id:d.chipId});
        draft.chip={id:d.chipId,rank:Object.keys(row[4])[0]};draft.empty=false;
        drawChoices();
      }
    }else if(d.clear){
      draft.chip=null;draft.empty=d.clear==='vacant';drawChoices();
    }else if('commit' in d){
      const p=state[active],{slot,chip,empty}=draft;
      p.chips=p.chips.filter(c=>!lookup(p.id,slot,c));
      p.emptySlots=p.emptySlots.filter(n=>n!==slot);
      if(chip)p.chips.push(chip);
      if(empty)p.emptySlots.push(slot);
      close();changed();render();
      $('[data-socket="'+slot+'"]').focus({preventScroll:true});
    }else if('dismiss' in d)close();
    else if(d.rank||d.star){
      const scope=draft?'.eq-commit':'.eq-panel';
      updateStep(d);
      const next=$(scope+' [data-'+(d.rank?'rank':'star')+'="'+(d.rank||d.star)+'"]');
      if(d.rank&&next)next.parentElement.hidden=false;
      next?.focus({preventScroll:true});
    }else if('steps' in d){
      const el=btn.closest('.eq-step').nextElementSibling;
      if(el?.matches('[data-substeps]'))el.hidden=!el.hidden;
    }else if('more' in d){more=!more;updatePanel();}
    else if('compareSupport' in d){
      const slot=['leader','a'].find(k=>!state[k].id);
      if(slot)picker(slot);else compare(Boolean(state.b.id));
    }
  }
  root.addEventListener('cancel',e=>{if(e.target.matches('.eq-dialog'))draft=null;},true);
  root.addEventListener('click',e=>{
    if(e.target.closest('.cs-preview'))return;
    if(e.target.matches('.eq-dialog')){
      const r=e.target.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    }
    const btn=e.target.closest('button');
    if(btn&&root.contains(btn))click(btn);
  });
  return {template,get,set,edit,render,input,updatePanel,top,
    fromCatalog(id,saved){
      const role=['leader','a'].find(k=>state[k].id===id)||'leader';
      if(state[role].id!==id){
        set(role,memory[role].get(id)||saved||fresh(id));
        changed(true);
      }
      edit(role,'chips');
    },
    hasUnknown:(...keys)=>keys.some(k=>missing(state[k])),
    field:()=>{position.leader=position.a=5;edit('leader','chips');},
    resetDialog:()=>{draft=null;}};
}
