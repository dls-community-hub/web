import {catalog,build} from '../core.mjs';
import {getUpgradeOptions,elementNames} from '../model.mjs';
import {sockets,circuit,glyph} from '../board.mjs';
import messages from '../messages.mjs';
import copy from './copy.mjs';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const elements=['','fires','water','grass','physical'];
const parts=['','lArm','rArm','lLeg','rLeg','brain','spine'];
const rootPath='#catalog/beasts';
const listPath=rootPath+'?view=list';
const hub=window.DLSLocale;
const record=id=>catalog.find(b=>String(b.id)===String(id));
const types=new Map();
function element(b){
  if(!types.has(b.id))types.set(b.id,getUpgradeOptions(b.id).element);
  return types.get(b.id);
}
const name=b=>hub.gameAlias(b.name)||(hub.id==='en'&&b.en)||b.name;
const game=s=>`<bdi dir="auto">${esc(hub.gameAlias(s)||s)}</bdi>`;
const image=src=>`<img alt="" draggable="false" src="${src}">`;
const icon=n=>image('/web/beast-pair/icons/'+n+'.webp');
const asset=n=>image('/web/beast-pair/beasts/'+n+'.webp');
const head=b=>`<span class="bz-portrait">${image('/web/art-verified/beast/'+b.id+'.webp')}</span>`;
const chev=`<i class="bz-chevron">${asset('next')}</i>`;
const topBar=title=>`<div class="bz-bar"><button type="button" data-bz="back" aria-label="${esc(hub.text('‹ Назад'))}">${asset('back')}</button><h1>${esc(title)}</h1></div>`;
const entry=(b,extra=false)=>`<button class="bz-tile bz-person" type="button" data-bz-id="${b.id}">
  ${head(b)}<span><bdi>${esc(name(b))}</bdi>${extra?`<small>${icon(elements[element(b)])}${game(b.type)}</small>`:''}</span>${chev}</button>`;
const lang=()=>({...messages[hub.id],...copy[hub.id]});
const persist=values=>history.replaceState({...history.state,dlsBeasts:{...history.state?.dlsBeasts,...values}},'');
function text(s){return String(s||'').normalize('NFKC').toLocaleLowerCase(hub.tag).replaceAll('ё','е').replace(/[^\p{L}\p{M}\p{N}]/gu,'')}
function startPage(t){
  const action=(key,picture,extra='')=>`<button class="bz-tile bz-action${key==='pair'?' bp-entry':''}" type="button" data-bz="${key}" ${extra}>
    <i class="bz-symbol">${asset(picture)}</i><span>${esc(t[key])}</span>${chev}</button>`;
  return topBar(t.section)+`<div class="bz-actions">${action('catalog','book')}
    ${action('pair','link','data-module="beast-pair"')}
    <div class="br-entry">${action('train','grow','data-module="beast-recommend"')}</div>
    </div><div class="bz-divider"><h2>${esc(hub.text('Каталог'))}</h2></div>
    <div class="bz-cards">${[86,52].map(id=>entry(record(id))).join('')}</div><div class="bz-tail"></div>`;
}

function listPage(t){
  return `${topBar(t.catalog)}<div class="bz-filters">
    <div class="bz-query"><input type="search" autocomplete="off" enterkeyhint="search" dir="auto" data-bz-query
      aria-label="${esc(t.search)}" placeholder="${esc(t.search)}"><button type="button" data-bz="reset">${esc(t.reset)}</button></div>
    <div class="bz-types" role="group" aria-label="${esc(hub.text('Все типы зверей'))}">
      <button type="button" data-element="0">${esc(hub.text('Все'))}</button>
      ${Object.keys(elementNames).map(id=>`<button type="button" data-element="${id}" aria-label="${esc(hub.gameAlias(elementNames[id])||elementNames[id])}">${icon(elements[id])}</button>`).join('')}
    </div><div class="bz-count" role="status"></div></div><div class="bz-cards" data-bz-list></div>`;
}
function fillList(root,filter){
  const host=root.querySelector('[data-bz-list]'), query=text(filter.query);
  const priority=b=>b.id===86?0:b.id===52?1:2;
  const items=catalog.filter(b=>(!filter.type||element(b)===filter.type)&&
    (!query||[name(b),b.name,b.en].some(s=>text(s).includes(query))))
    .sort((a,b)=>priority(a)-priority(b)||name(a).localeCompare(name(b),hub.tag));
  for(const btn of root.querySelectorAll('button[data-element]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.element)===filter.type));
  const label=filter.type?game(elementNames[filter.type]):esc(hub.text('Все типы зверей'));
  root.querySelector('.bz-count').innerHTML=`<span>${label}</span><bdi dir="ltr">${items.length} / ${catalog.length}</bdi>`;
  root.querySelector('[data-bz=reset]').disabled=!filter.query&&!filter.type;
  host.innerHTML=items.map(b=>entry(b,true)).join('')||`<p role="status">${esc(hub.text('Ничего не найдено'))}</p>`;
}

// Keep the game's physical positions even when the labels are read right to left.
function board(b,t){
  const set=getUpgradeOptions(b.id).chips;
  const slots=sockets.filter(([s])=>set.some(([slot,r])=>slot===s&&r.length));
  if(!slots.length)return head(b);
  return `<div class="bz-board" dir="ltr">${circuit.replaceAll('eq-','bz-')}
    <div class="bz-center">${head(b)}</div>
    ${slots.map(([s,x,y])=>`<button type="button" class="bz-slot" data-bz-slot="${s}" aria-pressed="false"
      aria-label="${esc(t[parts[s]])}" title="${esc(t[parts[s]])}" style="left:${50+x/6}%;top:${(290+y)/6}%">
      ${icon('slot-'+s)}</button>`).join('')}</div>`;
}
function cardPage(b,t){
  const data=getUpgradeOptions(b.id);
  const max=data.potential.find(n=>n[1]===1)?.[3].length;
  const first=build({id:b.id,level:1,stage:1},'leader').skills.find(s=>s.level&&s.name);
  const metric=(key,v)=>`<button type="button" data-bz-tool="${key}">
    ${glyph(key)}<span>${esc(t[key])}</span><bdi dir="ltr">${v}</bdi></button>`;
  return topBar(name(b))+`<div class="bz-profile"><div class="bz-side">
    <div class="bz-metrics">${b.levels.length?metric('level','1–'+b.levels.length):''}${max?metric('potential','0–'+max):''}</div>
    <button type="button" class="bz-tile bz-skill" data-bz-tool="skills"><span>${esc(t.skills)}<small>${first?game(first.name):''}</small></span>${chev}</button>
    </div><div class="bz-showcase"><div class="bz-board-title"><b>${esc(t.chips)}</b><span>${icon(elements[data.element])}${game(b.type)}</span></div>
    ${board(b,t)}<div data-compatible hidden></div></div>
    <button type="button" class="bz-pair" data-bz="choose">${esc(t.pair)}</button></div>`;
}
function skills(b,t,stage){
  const view=role=>build({id:b.id,level:1,stage},role);
  return ['leader','support'].map(role=>{
    const group=view(role);
    const available=[...group.skills,group.special].filter(s=>s?.level&&s.name);
    return `<h3>${t[role]}</h3>`+available.map(skill=>`<details class="bz-spell"><summary>${game(skill.name)}
      <bdi>${esc(hub.text('Ур. '+skill.level))}</bdi></summary>
      <p>${skill.desc?game(skill.desc):esc(t.noDesc)}</p></details>`).join('');
  }).join('');
}

// Move existing nodes, retaining their form state, bindings, tables and sources.
function groupTools(host,b){
  const old=host.querySelector('.dossier-data');
  const group=(id,children)=>{
    const block=document.createElement('details');
    block.dataset.bzGroup=id;
    const title=document.createElement('summary');title.setAttribute('data-dls-original','');
    block.append(title,...children.filter(Boolean));return block;
  };
  const plan=group('level',[...old.children].filter(n=>n.matches('h3,#beast-plan-form,#beast-plan-output,#beast-plan-copy,#beast-transfer,.level-reference')));
  const pot=old.querySelector('#beast-potential-details');
  const cls=old.querySelector('#beast-class-panel');
  const chips=host.querySelector('#beast-chip-panel');
  const skillBox=document.createElement('div');skillBox.setAttribute('data-dls-original','');skillBox.className='bz-skill-list';
  const skillGroup=group('skills',[skillBox,cls]);
  const extra=group('details',[...old.children]);
  const container=document.createElement('div');container.className='bz-tools';
  container.append(...[plan,pot,skillGroup,chips,extra].filter(Boolean));
  const panels={level:plan,potential:pot,skills:skillGroup,chips,details:extra};
  let stage=b.stages.length;
  const localize=t=>{
    for(const key of ['level','skills','details'])panels[key].firstElementChild.textContent=t[key];
    const pick=`<label>${esc(t.byClass)}<select data-bz-stage>${b.stages.map(([tier],i)=>{
      const same=b.stages.filter(r=>r[0]===tier).length;
      const step=b.stages.slice(0,i+1).filter(r=>r[0]===tier).length;
      return `<option value="${i+1}" ${i+1===stage?'selected':''}>${tier?t.stage+' '+tier:t.baseStage}${same>1?' · '+step+'/'+same:''}</option>`;
    }).join('')}</select></label>`;
    skillBox.innerHTML=pick+'<div data-spells></div>';
    const draw=()=>{skillBox.querySelector('[data-spells]').innerHTML=skills(b,t,stage)};
    skillBox.querySelector('select').onchange=e=>{stage=Number(e.target.value);draw()};
    draw();
  };
  function focus(key){
    const block=panels[key];
    if(!block)return;
    block.open=true;
    block.firstElementChild.focus({preventScroll:true});
    block.scrollIntoView({block:'start'});
  }
  return {container,panels,localize,focus};
}
function selectSlot(root,b,t,s,tools){
  const pane=root.querySelector('[data-compatible]');
  const button=root.querySelector('[data-bz-slot="'+s+'"]');
  const opened=button.getAttribute('aria-pressed')==='true';
  for(const btn of root.querySelectorAll('[data-bz-slot]'))btn.setAttribute('aria-pressed',String(!opened&&btn===button));
  pane.hidden=opened;
  if(opened)return;
  const items=getUpgradeOptions(b.id).chips.find(([slot])=>slot===s)[1];
  pane.innerHTML=`<h3>${esc(t.forSlot)} · ${esc(t[parts[s]])}</h3>${items.map(([id,row])=>`<button type="button" data-bz-chip="${id}">${game(row[0])}${chev}</button>`).join('')}`;
  const panel=tools.panels.chips;
  const change=(key,value)=>{
    const f=panel.querySelector('#beast-chip-'+key);
    f.value=String(value);f.dispatchEvent(new Event('change',{bubbles:true}));
  };
  pane.onclick=e=>{
    const chip=e.target.closest('[data-bz-chip]');if(!chip)return;
    change('quality','');change('type',element(b));change('slot',s);change('item',chip.dataset.bzChip);
    tools.focus('chips');
    panel.querySelector('#beast-chip-item').scrollIntoView({block:'center'});
  };
  if(pane.getBoundingClientRect().top>innerHeight-140)pane.scrollIntoView({block:'start'});
}


export function show(host){
  const route=location.hash.split('?')[0], query=new URLSearchParams(location.hash.split('?')[1]);
  const saved=history.state?.dlsBeasts||{};
  const fromSearch=history.state?.dlsFromSearch;
  const anchor=history.state?.dlsCatalogTarget?.anchor||query.get('anchor')?.replaceAll('"','');
  const deep=Boolean(anchor||['chip','chipSet','source'].some(k=>query.has(k)));
  const beast=record(route.split('/')[2])||(deep?record(host.querySelector('#cat-record')?.value):null);
  const list=!beast&&query.get('view')==='list';
  const filter={query:String(saved.query||''),type:Number(saved.type)||0};
  const root=document.createElement('div');
  root.className='bz '+(beast?'bz-record':list?'bz-list':'bz-home');
  root.setAttribute('data-dls-original','');
  const tools=beast?groupTools(host,beast):null;
  const sync=()=>{
    const t=lang();
    const slot=root.querySelector('[data-bz-slot][aria-pressed=true]')?.dataset.bzSlot;
    root.innerHTML=beast?cardPage(beast,t):list?listPage(t):startPage(t);
    if(list){
      root.querySelector('input').value=filter.query;
      fillList(root,filter);
    }
    if(tools){
      tools.localize(t);
      if(slot)selectSlot(root,beast,t,+slot,tools);
    }
  };
  sync();
  host.replaceChildren(root,...(tools?[tools.container]:[]));
  if(deep){
    const target=/^#[a-z0-9-]+$/i.test(anchor)?host.querySelector(anchor):null;
    const setField=query.has('chipSet')?host.querySelector('#beast-chip-set')?.closest('label'):null;
    const panel=setField||target||(query.has('source')?host.querySelector('#verified-source'):tools?.panels.chips);
    if(panel){
      for(let n=panel;n&&n!==host;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
      const scroll=()=>{if(panel.isConnected&&!host.closest('[hidden]'))panel.scrollIntoView({block:'start',behavior:'instant'})};
      requestAnimationFrame(scroll);
      if(!document.body.dataset.d5Locale)window.addEventListener('hub:ready',()=>requestAnimationFrame(scroll),{once:true});
    }
  }else if(saved.scroll!=null){
    requestAnimationFrame(()=>{
      if(!root.isConnected||host.parentElement.hidden)return;
      const item=root.querySelector('[data-bz-id="'+Number(saved.id)+'"]');
      const y=item&&saved.offset!=null?scrollY+item.getBoundingClientRect().top-saved.offset:saved.scroll;
      scrollTo(0,y);
      item?.focus({preventScroll:true});
    });
  }
  function refilter(){
    fillList(root,filter);
    persist({...filter,scroll:0,id:null,offset:null});
    scrollTo(0,0);
  }
  root.addEventListener('input',e=>{
    if(!e.target.matches('[data-bz-query]'))return;
    filter.query=e.target.value;
    refilter();
  });
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    const d=btn.dataset;
    if(d.bz==='back'){
      if(saved.origin||fromSearch)history.back();
      else if(beast||list)location.replace(beast?listPath:rootPath);
      else document.getElementById('dls-back')?.click();
    }else if(d.bz==='catalog'||d.bzId){
      const origin=location.hash;
      persist({...filter,scroll:scrollY,id:d.bzId,offset:btn.getBoundingClientRect().top});
      location.hash=d.bzId?rootPath+'/'+d.bzId:listPath;
      persist({origin});
    }else if(d.bz==='pair'||d.bz==='train'){
      // The Hub opens its original module in the bubbling phase.
      persist({scroll:scrollY});
    }else if(d.bz==='reset'){
      filter.type=0;
      root.querySelector('input').value=filter.query='';
      refilter();
    }else if(d.element!==undefined){
      filter.type=Number(d.element);
      refilter();
    }else if(d.bzTool){
      tools.focus(d.bzTool);
    }else if(d.bzSlot){
      selectSlot(root,beast,lang(),+d.bzSlot,tools);
    }else if(d.bz==='choose'){
      // Replace only this intermediate card. App, browser and native Back
      // all reach the same history entry, including its list and scroll anchor.
      if(saved.origin||fromSearch)location.replace('#beast-pair');
      else location.hash='beast-pair';
      persist({pick:beast.id,origin:saved.origin||rootPath});
    }
  });
  return sync;
}
