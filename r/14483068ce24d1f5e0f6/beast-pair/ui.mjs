import {equipment} from './equipment.mjs';
import equipmentCopy from './equipment-copy.mjs';
import {summarizeChanges} from './readout.mjs';
import {catalog,source,build,compare,inherit} from './core.mjs';
import {getShortlist} from './shortlist.mjs';
import {FIELD_CASE} from './field-case.mjs';
import {MODEL_FIELDS,PERCENT_FIELDS,elementNames,researchGroups,inheritanceTiers,getUpgradeOptions,compose,project} from './model.mjs';
import labels from './labels.mjs';
import messages from './messages.mjs';

const key = 'dls.beast-pair.roster.v1';
const slotKeys = ['leader','a','b'];
const esc = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isPct = k => PERCENT_FIELDS.has(k);
const option = (value,text) => `<option value="${esc(value)}">${esc(text)}</option>`;
const isolate = value => `<bdi dir="ltr">${esc(value)}</bdi>`;
const errorKeys = {'potential-prerequisite':'prereq', potential:'badPot', break:'badLevel', chip:'badChip',
  'chip-slot':'badSlot','chip-type':'badType',research:'badTech',overflow:'overflow'};

export function mount(root, hub) {
  let lang, t, fmt, rounded, arrow;
  let roster = [], demo = false, mode = 'guide', shortRows = [], showAll = false;
  let comparison = '', guide = '', message = '';
  const tech = {};
  try {
    const x = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(x)) roster = x.filter(a => build(a,'support')).slice(0,31);
  } catch {}
  const $ = s => root.querySelector(s);
  const all = s => [...root.querySelectorAll(s)];
  const num = x => x == null ? '—' : fmt.format(x);
  const plus = x => x>0 ? '+'+num(x) : num(x);
  const cell = (k,x) => x==null ? '—' : isPct(k) ? rounded.format(x)+'%' : num(x);
  const diff = (k,x) => x==null ? '—' : isPct(k) ? (x>0?'+':'')+rounded.format(x)+' '+t.pp : plus(x);
  const ratio = () => $('[data-inheritance]').value==='custom' ? $('[data-custom]').value : $('[data-inheritance]').value;
  const goal = () => $('[data-goal]').value;
  // Do not use general UI translations for names or skill descriptions.
  const name = b => hub.gameAlias(b.name) || (lang==='en' && catalog.find(v=>v.id===b.id)?.en) || b.name;
  const game = s => `<bdi lang="ru" dir="ltr" data-bp-original>${esc(s).replace(/\n/g,'<br>')}</bdi>`;
  const beast = b => `<bdi lang="${name(b)===b.name?'ru':hub.tag}" data-bp-name>${esc(name(b))}</bdi>`;
  const photo = id => `<img alt="" width="44" height="44" src="/web/art-verified/beast/${Number(id)}.webp">`;
  const status = m => `<p role="status">${esc(m)}</p>`;
  const notice = k => { message=k; $('[data-note]').textContent=t[k]||''; };
  const error = code => errorKeys[code] || 'badBuild';
  const levelInput = attr => `<input ${attr} type="number" inputmode="numeric" min="1" max="100" step="1" value="1">`;

  function stageText(stages,i) {
    const tier=stages[i][0], group=stages.map((r,j)=>r[0]===tier?j:-1).filter(x=>x>=0);
    return tier ? t.stage+' '+tier+(group.length>1?' · '+(group.indexOf(i)+1)+'/'+group.length:'') : t.baseStage;
  }
  const stageOptions = stages => stages.map((_,i)=>option(i+1,stageText(stages,i))).join('');

  const rig=equipment({root,hub,esc,beast,name,option,stageOptions,tech,error,ratio,cell,diff,
    changed(beastChanged){
      demo=false;markStale();
      if(beastChanged)drawTech();
      drawRoster();
    },
    compare(ready){
      setMode('compare');
      if(ready)submit();
      else {
        const el=$('[data-modify="b"]');
        $('.bp-settings').scrollIntoView({block:'start'});
        el.focus({preventScroll:true});
      }
    }
  });
  const {get,set}=rig;
  function form() {
    const stats = Object.keys(MODEL_FIELDS).map(k=>option(k,t[k])).join('');
    const tiers = inheritanceTiers.map((x,i)=>option(x,(i?t.support+' '+i:t.locked)+' · '+x+'%')).join('');
    rig.resetDialog();
    root.innerHTML = `
    <form class="bp-form" novalidate>
    ${rig.template(t)}
    <section class="bp-settings">
    <div class="bp-tabs" role="group" aria-label="${t.mode}">
      <button type="button" data-view-mode="guide">${t.find}</button>
      <button type="button" data-view-mode="compare">${t.manual}</button>
    </div>
    <p class="bp-note" data-mode-help></p>
    <div data-replace>
      <div class="eq-versus">
        <button type="button" data-modify="a"></button>
        <button type="button" data-modify="b"></button>
      </div>
      <button type="button" data-copy>${t.copy}</button>
    </div>
      <div class="bp-wide">
        <label>${t.goal}<select data-goal>${stats}</select></label>
        <label>${t.transfer}<select data-inheritance>${tiers}${option('custom',t.custom)}</select></label>
        <label data-custom-label hidden>${t.screen} (%)<input data-custom inputmode="decimal" placeholder="70" dir="ltr"></label>
        <p class="bp-note bp-inherit-help">${t.ratioHelp}</p>
        <details class="bp-extra"><summary>${t.research} <small data-tech-status></small></summary>
        <p class="bp-note">${t.techHelp}</p><div data-tech></div></details>
      </div>
      <div class="bp-actions"><button type="submit" class="bp-primary" data-manual-submit>${t.compareSupport}</button>
        <button type="button" data-example>${t.example}</button><button type="button" data-field-case>${t.screens}</button></div>
    </section></form>
    <p class="bp-note" data-note role="status"></p>
    <section class="bp-extra bp-guide" data-guide aria-labelledby="bp-guide-title">
      <h3 id="bp-guide-title">${t.search}</h3>
      <label>${t.scope}<select data-guide-scope>${option('catalog',t.all)}${option('saved',t.savedOnly)}</select></label>
      <div class="bp-fields" data-guide-catalog><label>${t.level}${levelInput('data-guide-level')}</label>
      <label>${t.stage}<select data-guide-stage>${stageOptions(catalog[0].stages)}</select></label></div>
      <p class="bp-note" data-guide-catalog>${t.candidateHelp}</p>
      <details class="bp-guide-options"><summary>${t.filters}</summary>
        <label>${t.guard}<select data-guide-guard>${option('',t.noGuard)}${stats}</select></label>
        <label data-guide-limit-box hidden>${t.limit}<span data-guide-unit></span><input data-guide-limit type="number" min="0" value="0" inputmode="decimal"></label>
        <label>${t.skill} <bdi>(RU)</bdi><input data-guide-skill type="search" dir="auto" maxlength="70" placeholder="${esc(t.skillHint)}"></label>
        <label data-guide-side-box hidden class="bp-guide-checkbox"><input data-guide-side type="checkbox">${t.side}</label>
      </details>
      <button type="button" class="bp-primary" data-guide-run>${t.run}</button>
      <div data-guide-result aria-live="polite"></div>
    </section>
    <div data-result aria-live="polite"></div>
    <details class="bp-extra"><summary>${t.my}</summary><label>${t.sort}<select data-metric>${stats}</select></label><div data-roster></div></details>
    <details class="bp-extra"><summary>${t.verify}</summary>
      <label>${t.source}<select data-mode>${option('property',t.property)}${option('chip',t.chipsOnly)}${option('observed',t.observed)}</select></label>
      <label data-ratio-label>${t.transfer} (%)<input data-ratio inputmode="decimal" dir="ltr" value="70"></label>
      <div class="bp-fields"><label>${t.current}<input data-bonus-a inputmode="numeric" dir="ltr" placeholder="—"></label>
      <label>${t.candidate}<input data-bonus-b inputmode="numeric" dir="ltr" placeholder="—"></label></div>
      <p data-chip-result aria-live="polite"></p><p class="bp-note" data-chip-help></p>
    </details><p class="bp-note bp-source"><span>${t.notice} </span><bdi>${esc(source)}</bdi></p>`;
    $('[data-guide-level]').value='100';
    $('[data-guide-stage]').value=String(catalog[0].stages.length);
  }

  function setMode(next) {
    mode=next;
    for (const tab of all('[data-view-mode]')) tab.setAttribute('aria-pressed',String(tab.dataset.viewMode===mode));
    $('[data-replace]').hidden=$('[data-manual-submit]').hidden=mode==='guide';
    $('[data-guide]').hidden=mode==='compare';
    $('[data-result]').hidden=mode==='guide';
    $('[data-mode-help]').textContent=mode==='guide'?t.helpFind:t.helpManual;
  }

  function drawTech() {
    const e=new Set(['a','b'].map(k=>getUpgradeOptions(get(k).id)?.element).filter(Boolean));
    for (const id of Object.keys(elementNames))e.add(Number(id));
    $('[data-tech]').innerHTML=[...e].map(el=>`<details><summary>${game(elementNames[el])}</summary><div class="bp-fields">
      ${researchGroups.filter(x=>x.element===el).map(g=>`<label>${t[g.field]} ${g.tier}<select data-tech-id="${g.id}">
       ${option(0,'0 · '+t.unlearned)}${g.levels.map(l=>option(l,l)).join('')}</select></label>`).join('')}</div></details>`).join('');
    for (const el of all('[data-tech-id]')) el.value=String(tech[el.dataset.techId]||0);
    techStatus();
  }
  function techStatus() { $('[data-tech-status]').textContent='· '+(Object.values(tech).some(Number)?t.included:t.noBuff); }
  function persist(){try{localStorage.setItem(key,JSON.stringify(roster));return true;}catch{return false;}}
  function drawRoster(){
    const metric=$('[data-metric]').value;
    const r=roster.filter(v=>String(v.id)!==get('leader').id).map(v=>compose(v,tech)).filter(v=>!v.error)
      .sort((a,b)=>b.stats[metric]-a.stats[metric]||name(a).localeCompare(name(b),hub.tag));
    const active=roster.find(v=>String(v.id)===String(get('leader').id));
    const lead=active&&build(active,'leader');
    const header=`<p class="bp-note"><strong>${t.my} · ${num(roster.length)}</strong></p>`;
    const main=lead?`<ul class="bp-rank"><li data-roster-leader><strong>${beast(lead)}</strong> · ${t.leader} · ${t.level} ${num(lead.level)}
      <div><button type="button" data-drop="${lead.id}">${t.remove}</button></div></li></ul>`:'';
    $('[data-roster]').innerHTML=header+main+(r.length?`<p class="bp-note">${t.ranking}</p><ul class="bp-rank">${r.map(b=>`
      <li><strong>${beast(b)}</strong> · ${isolate(cell(metric,isPct(metric)?b.stats[metric]/10:b.stats[metric]))}
      <div><button type="button" data-pick="a" data-id="${b.id}">${t.current}</button>
      <button type="button" data-pick="b" data-id="${b.id}">${t.candidate}</button>
      <button type="button" data-drop="${b.id}">${t.remove}</button></div></li>`).join('')}</ul>`:lead?'':`<p class="bp-note">${t.empty}</p>`);
  }

  function details(b,label) {
    const entry=s=>`<li><strong>${s.name?game(s.name):t.skills+' '+s.slot} · ${s.level?t.level+' '+s.level:t.locked}</strong>
      ${s.level?`<p>${s.desc?game(s.desc):t.noDesc}</p>`:''}</li>`;
    return `<details class="bp-extra"><summary>${label} · ${beast(b)}</summary><ul class="bp-skill">${b.skills.map(entry).join('')}
      ${b.special?`<li><strong>${t.specialSkill}</strong><p>${t.checkSkill}</p></li>${entry(b.special)}`:''}</ul></details>`;
  }
  function setList(b) {
    return `<strong>${beast(b)}</strong>`+(b.activeSets.length?`<ul>${b.activeSets.map(x=>`
      <li>${game(x.name)} · ${t.chips} × ${x.count} · ${x.star}★${x.conditional?' · '+t.conditional:''}</li>`).join('')}</ul>`:`<p>${t.noSet}</p>`);
  }
  function drawComparison() {
    comparison='active';
    const result=$('[data-result]'), l=get('leader'), a=get('a'), b=get('b'), r=compare({leader:l,a,b});
    if(!r){result.innerHTML=status(t.badPair);return;}
    const pr=project(a,b,ratio(),tech);
    if(!pr.rows){
      result.innerHTML=status([pr.A.error?t.current+' · '+t[error(pr.A.error)]:'',pr.B.error?t.candidate+' · '+t[error(pr.B.error)]:''].join(' '));
      return;
    }
    const focus=goal(),g=pr.rows[focus],same=pr.A.id===pr.B.id;
    if(g.delta===null){result.innerHTML=status(t.badRatio);return;}
    const title=ratio()==0?t.locked:g.delta===0?t.equal:g.delta>0?t.better:t.worse;
    const impacts=summarizeChanges(pr.rows,focus);
    const card=(label,keys,tone)=>`<div class="bp-impact ${tone}"><b>${label}</b>
      ${keys.length?`<ul>${keys.slice(0,3).map(k=>`<li><span>${t[k]}</span><strong>${isolate(diff(k,pr.rows[k].delta))}</strong></li>`).join('')}</ul>`:`<p>${t.none}</p>`}
      ${keys.length>3?`<small>${t.more} +${keys.length-3}</small>`:''}</div>`;
    notice(demo==='field'?'field':demo?'demo':'');
    const checked=demo==='field'?`<details class="bp-extra" data-check><summary>${t.check}</summary><p class="bp-note">${t.reconstructed}</p>
      <table><thead><tr><th>${t.stat}</th><th>${t.inGame}</th><th>Hub</th></tr></thead><tbody>
      ${Object.entries(FIELD_CASE.observed).map(([k,v])=>`<tr><th scope="row">${t[k]}</th><td>${isolate(cell(k,v))}</td><td>${isolate(cell(k,pr.rows[k].inheritA))}</td></tr>`).join('')}</tbody></table></details>`:'';
    result.innerHTML=`<div data-pair-summary>
      <div class="bp-verdict"><p class="bp-kicker">${t.summary}</p><h3 tabindex="-1">${title}</h3>
      <div class="bp-matchup"><span>${photo(a.id)}${beast(r.a)}</span><span aria-label="${t.replace}">${arrow}</span><span>${photo(b.id)}${beast(r.b)}</span></div>
      <strong>${t[focus]} · ${isolate(cell(focus,g.inheritA))} ${arrow} ${isolate(cell(focus,g.inheritB))} (${isolate(diff(focus,g.delta))})</strong>
      <p class="bp-note">${t.leader} · ${beast(r.leader)} · ${same?t.same:t.switchOnly}</p></div>
      ${rig.hasUnknown('a','b')?`<p class="eq-hint">${t.incomplete}</p>`: ''}
      <div class="bp-impacts">${card(t.gain,impacts.gain,'bp-gain')}${card(t.lose,impacts.loss,'bp-lose')}</div>
      <p class="bp-note">${t.notice}</p>
      <details class="bp-extra" data-full-stats><summary>${t.stats} (${Object.keys(pr.rows).length})</summary>
      <table><thead><tr><th>${t.toLeader}</th><th>${t.current}</th><th>${t.candidate}</th><th>${t.change}</th></tr></thead><tbody>
      ${Object.entries(pr.rows).map(([k,v])=>`<tr><th scope="row">${t[k]}</th><td data-label="${t.current}">${isolate(cell(k,v.inheritA))}</td>
        <td data-label="${t.candidate}">${isolate(cell(k,v.inheritB))}</td>
        <td data-label="${t.change}" class="${v.delta>0?'bp-up':v.delta<0?'bp-down':''}">${isolate(diff(k,v.delta))}</td></tr>`).join('')}</tbody></table></details>
      ${checked}${details(r.a,t.skills+' · '+t.current)}${details(r.b,t.skills+' · '+t.candidate)}${details(r.leader,t.skills+' · '+t.leader)}
      <details class="bp-extra"><summary>${t.sets}</summary>${setList(pr.A)}${setList(pr.B)}</details></div>`;
  }

  function clearShortlist() {
    if (guide) { guide='changed'; shortRows=[]; $('[data-guide-result]').innerHTML=status(t.changed); }
  }
  function markStale() {
    clearShortlist();
    if(comparison){ comparison=''; $('[data-result]').replaceChildren(); notice('changed'); }
    else if (message && message!=='changed') notice('');
  }
  function guideControls() {
    const fromCatalog=$('[data-guide-scope]').value==='catalog';
    for (const el of all('[data-guide-catalog]'))el.hidden=!fromCatalog;
    const guard=$('[data-guide-guard]').value;
    $('[data-guide-limit-box]').hidden=!guard;
    $('[data-guide-limit]').step=isPct(guard)?'0.1':'1';
    $('[data-guide-unit]').textContent=isPct(guard)?' ('+t.pp+')':'';
    $('[data-guide-side-box]').hidden=!$('[data-guide-skill]').value.trim();
  }
  function renderShortlist() {
    guide='active';
    const shortResult=$('[data-guide-result]'),scope=$('[data-guide-scope]').value,lv=$('[data-guide-level]').value,stage=$('[data-guide-stage]').value;
    const focus=goal(),guardField=$('[data-guide-guard]').value;
    const guard=guardField?{field:guardField,maxLoss:$('[data-guide-limit]').value}:null;
    if(scope==='catalog'&&(!/^\d+$/.test(lv)||Number(lv)<1||Number(lv)>100)){
      shortRows=[]; shortResult.innerHTML=status(t.badLevel); return;
    }
    const candidates=scope==='catalog'?catalog.map(x=>({id:x.id,level:lv,stage})):roster;
    const query=$('[data-guide-skill]').value.trim(),side=$('[data-guide-side]').checked;
    const res=getShortlist({leader:get('leader'),current:get('a'),candidates,goal:focus,guard,skillQuery:query,includeSidegrades:side,ratio:ratio(),tech});
    shortRows=res.rows;
    const failures={baseline:t.baseline,locked:t.zero,ratio:t.badRatio,guard:t.badGuard,'no-candidates':t.noList};
    if(!['none','found'].includes(res.status)){shortResult.innerHTML=status(failures[res.status]||t.review);return;}
    const counts=[[t.tested,res.tested],[t.blocked,res.blocked],[t.skipped,res.skipped],[t.miss,res.skillMiss],[t.tie,res.tiedTop>1?res.tiedTop:0]]
      .filter(([,v],i)=>i===0||v).map(([s,n])=>s+' '+num(n)).join(' · ');
    if(res.status==='none'){
      shortResult.innerHTML=`<h3>${t.noMatch}</h3><p>${res.blocked?t.blockedMsg:query?t.skillMiss:t.noGain}</p><p class="bp-note">${counts}</p>`;
      return;
    }
    const shown=showAll?res.rows:res.rows.slice(0,3);
    shortResult.innerHTML=`<h3>${t.variants} · ${t[focus]}</h3><p class="bp-note">${counts}</p>
      <ul class="bp-rank">${shown.map((row,i)=>{
        const gains=Object.entries(row.changes).filter(([k,v])=>k!==focus&&v.delta>0).slice(0,2);
        const losses=Object.entries(row.changes).filter(([k,v])=>k!==focus&&v.delta<0);
        const lines=vals=>vals.map(([k,v])=>t[k]+' '+isolate(diff(k,v.delta))).join(', ');
        const id=Number(row.candidate.id);
        return `<li><div class="bp-rank-name">${photo(id)}<strong>${beast({id,name:row.name})}</strong></div>
          <div class="${row.focus.delta>0?'bp-up':row.focus.delta<0?'bp-down':''}">${t[focus]} ${isolate(diff(focus,row.focus.delta))}</div>
          ${row.matchingSkills.length?`<div class="bp-note">${t.unlocked} · ${row.matchingSkills.slice(0,2).map(x=>x.name?game(x.name):t.skills+' '+x.slot).join(', ')}</div>`:''}
          ${guard?`<div>${t[guard.field]} ${isolate(diff(guard.field,row.protectedStat.delta))} (${t.within})</div>`:''}
          ${gains.length?`<div class="bp-note">${t.extra} · ${lines(gains)}</div>`:''}
          <div class="bp-note">${losses.length?t.lose+' · '+lines(losses.slice(0,2))+(losses.length>2?' (+'+(losses.length-2)+')':''):t.noLoss}</div>
          <button type="button" data-guide-take="${i}">${t.full}</button></li>`;
      }).join('')}</ul>
      ${!showAll&&res.rows.length>3?`<button type="button" data-guide-all>${t.showAll} (${res.rows.length})</button>`:''}
      <p class="bp-note">${t.notice}</p>`;
  }

  function chip() {
    const m=$('[data-mode]').value,rr=$('[data-ratio]').value;
    $('[data-ratio-label]').hidden=m==='observed';
    const a=inherit($('[data-bonus-a]').value,rr,m),b=inherit($('[data-bonus-b]').value,rr,m);
    $('[data-chip-result]').innerHTML=`${t.current} ${isolate(num(a))} · ${t.candidate} ${isolate(num(b))} · ${t.diff} ${isolate(a===null||b===null?'—':plus(b-a))}`;
    $('[data-chip-help]').textContent=m==='observed'?t.observedHelp:m==='property'?t.propertyHelp:t.chipHelp;
  }
  function reveal(section) {
    const el=$(section+' h3')||$(section+' [role=status]');
    if(el){el.tabIndex=-1;el.focus({preventScroll:true});(el.closest('.bp-verdict') || el).scrollIntoView({block:'start'});}
  }
  function submit() {
    if(mode==='guide'&&rig.hasUnknown('a'))notice('incomplete');
    if(mode==='guide'){showAll=false;renderShortlist();reveal('[data-guide-result]');}
    else{drawComparison();reveal('[data-result]');}
  }
  function example(fieldCase) {
    const presets=fieldCase?[FIELD_CASE.leader,FIELD_CASE.current,FIELD_CASE.alternate]:
      [86,84,21].map(id=>({id,level:100,stage:21}));
    slotKeys.forEach((k,i)=>set(k,presets[i].chips?presets[i]:{...presets[i],emptySlots:[1,2,3,4,5,6]}));
    for(const k of Object.keys(tech))delete tech[k];
    if(fieldCase)Object.assign(tech,FIELD_CASE.tech);
    $('[data-inheritance]').value=String(fieldCase?FIELD_CASE.ratio:70);
    $('[data-custom-label]').hidden=true;
    $('[data-goal]').value=fieldCase?'combo':'atk';
    demo=fieldCase?'field':true;
    markStale();drawTech();drawRoster();
    if(fieldCase){setMode('compare');rig.field();}
    else rig.edit('leader','level',false);
    notice(fieldCase?'field':'demo');
    if(!fieldCase)submit();
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn||!root.contains(btn))return;
    const d=btn.dataset;
    if('viewMode' in d)setMode(d.viewMode);
    else if('guideRun' in d)submit();
    else if('guideAll' in d){showAll=true;renderShortlist();}
    else if('guideTake' in d) {
      const row=shortRows[Number(d.guideTake)];
      if(row){set('b',row.candidate);rig.render();demo=false;drawTech();setMode('compare');submit();}
    } else if(d.save) {
      const p=get(d.save),c=compose(p,tech);
      if(c.error){notice(error(c.error));return;}
      roster=roster.filter(x=>String(x.id)!==p.id);
      roster.push(p);clearShortlist();notice(persist()?'saved':'temporary');drawRoster();
    } else if(d.pick) {
      const r=roster.find(x=>String(x.id)===d.id);
      if(r){set(d.pick,r);demo=false;drawTech();markStale();if(d.pick==='b')setMode('compare');rig.edit(d.pick,'level');}
    } else if(d.drop) {
      roster=roster.filter(x=>String(x.id)!==d.drop);clearShortlist();notice(persist()?'removed':'tempRemoved');drawRoster();
    } else if('copy' in d) {
      const a=get('a'); if(!a.id){notice('chooseFirst');return;}
      set('b',a);demo=false;drawTech();markStale();
      rig.edit('b','chips');
    } else if('fieldCase' in d || 'example' in d)example('fieldCase' in d);
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(!el.closest('.bp-form'))return;
    if(el.matches('[data-tech-id]')){tech[el.dataset.techId]=Number(el.value);techStatus();rig.updatePanel();}
    if(el.matches('[data-inheritance]'))$('[data-custom-label]').hidden=el.value!=='custom';
    drawRoster();
  });
  root.addEventListener('input',e=>{
    const el=e.target;
    if(el.closest('.bp-form')){rig.input(el);demo=false;markStale();}
    else if(el.closest('[data-guide]')){guideControls();clearShortlist();}
    else if(el.matches('[data-metric]'))drawRoster();
    else if(el.matches('[data-mode],[data-ratio],[data-bonus-a],[data-bonus-b]'))chip();
  });
  root.addEventListener('submit',e=>{e.preventDefault();submit();});

  // Only view state is transient. The original roster format and storage key stay intact.
  const controls=['goal','inheritance','custom','guide-scope','guide-level','guide-stage','guide-guard',
    'guide-limit','guide-skill','metric','mode','ratio','bonus-a','bonus-b'];
  function localize() {
    const next=hub.id;
    if(next===lang)return;
    const values=lang?controls.map(k=>$('[data-'+k+']').value):[];
    const side=$('[data-guide-side]')?.checked;
    const expanded=all('details').map(d=>d.open);
    const previous=message;
    lang=next;
    t={...labels[lang],...messages[lang],...equipmentCopy[lang]};
    arrow=document.documentElement.dir==='rtl'?'←':'→';
    fmt=new Intl.NumberFormat(hub.tag,{maximumFractionDigits:3});
    rounded=new Intl.NumberFormat(hub.tag,{minimumFractionDigits:1,maximumFractionDigits:1});
    form();
    rig.render();
    values.forEach((v,i)=>{$('[data-'+controls[i]+']').value=v;});
    $('[data-guide-side]').checked=!!side;
    $('[data-custom-label]').hidden=$('[data-inheritance]').value!=='custom';
    setMode(mode);drawRoster();drawTech();guideControls();chip();
    if(guide==='active')renderShortlist();else if(guide)clearShortlist();
    if(comparison)drawComparison();
    notice(previous);
    all('details').forEach((d,i)=>{if(expanded[i])d.open=true;});
  }
  localize();
  return {localize,fromCatalog(id){
    if(!catalog.some(b=>b.id===id))return;
    const saved=roster.find(p=>Number(p.id)===id);
    rig.fromCatalog(String(id),saved&&!compose(saved).error?saved:null);
  }};
}
