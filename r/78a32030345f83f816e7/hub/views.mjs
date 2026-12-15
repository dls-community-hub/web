import {$,all,hub,el,head,bar,text,loc,esc,name,words,ico,original,image,art,opt,num,fold,arrow,reveal} from './ui.mjs';
import branches from './branches.mjs';
const D=window.DLS,E=D.economy;
const building=id=>E.buildings.find(x=>x.id===+id);
const research=id=>E.research.find(x=>x.id===+id);
const troop=id=>E.troops.find(x=>x.id===+id);
const unitImage=q=>D.images[q?.art];
const ranks=[...new Set(E.troops.map(t=>t.tier))].sort();
const titleOf=(v,k)=>k==='t6plan'?words().path:text(v);
const troopName=type=>text(E.troopTypes[type]);
function dataLabel(x){
 if(!x)return '—';
 if(/^Открыть T/.test(x.name)){
  const unit=E.troops.find(u=>u.unlock?.[1]===x.id);
  if(unit&&hub.id!=='ru')return 'T'+unit.tier+' · '+troopName(unit.type);
 }
 return name(x.name);
}
const res=n=>`<span class="d5-res">${n.map(art).join('')}</span>`;
function levelPairs(rows){
 return rows.length?`<dl data-dls-original class="d5-values">${rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`:'';
}
function requirements(row,isTech){
 if(!row)return '';
 const req=(row.requires||[]).map(([id,l])=>[isTech?research(id):building(id),l]);
 if(row.building?.length)req.push([building(row.building[0]),row.building[1]]);
 return levelPairs(req.map(([r,l])=>[r&&!r.name.includes('№')?dataLabel(r):text('Постройка без подтверждённого названия'),text('Ур. '+l)]));
}
function pick(kind,caption,rows,key,icon=''){
 return `<label data-dls-original class="d5-choice d5-${kind}">${icon}${icoSelect(rows,key,kind,caption)}${arrow}</label>`;
}
function icoSelect(rows,key,kind,label){
 return `<span>${esc(rows.find(r=>String(r[0])===String(key))?.[1])}</span><select aria-label="${esc(label)}" data-pick="${kind}">${opt(rows,key)}</select>`;
}
function button(host,key,icon,title,fn){
 const temp=el('div','d5-holder',bar(key,icon,title));
 const b=temp.firstElementChild;host.append(b);b.onclick=fn;return b;
}
function swapRecord(id){
 const r=$('#cat-record');if(!r||!id||r.value===String(id))return;
 if(![...r.options].some(o=>+o.value===+id))return;
 r.value=String(id);r.dispatchEvent(new Event('change',{bubbles:true}));
}
function cleanTitle(form){
 if(!form||$('.d5-range',form))return;
 const group=$(':scope>.goal-grid',form),a=group.firstElementChild;
 group.classList.add('d5-range');
 const label=[...a.childNodes].find(n=>n.nodeType===3);
 if(label)label.replaceWith(el('span','d5-current'));
 a.after(el('i','d5-double','<span></span><span></span>'));
}
function cleanHead(v,fn){
 const t=words(),r=v.r;
 cleanTitle(v.f);
 const f=v.f;if(!f)return;
 const field=$('.d5-current',f);
 if(field){field.dataset.dlsOriginal='';field.textContent=text('Сейчас')}
 const from=f.elements.from,to=f.elements.to;
 f.addEventListener('input',fn,{signal:v.abort.signal});
 from.addEventListener('change',()=>{
  if(from.value!==''&&from.validity.valid&&+to.value<=+from.value&&+from.value<+to.max){
   to.value=String(+from.value+1);to.dispatchEvent(new Event('input',{bubbles:true}));
  }
 },{signal:v.abort.signal});
}
function decorate(v){
 const {host,r,f,result,copy,table,kind,id}=v,ui=words();
 host.innerHTML=head(titleOf(({buildings:'Строительство',research:'Исследования',troops:'Войска'})[kind],kind));
 host.dataset.locale=hub.id;
 if(kind==='buildings')makeBuilding(v,ui);
 else if(kind==='research')makeResearch(v,ui);
 else if(kind==='troops')makeTroop(v,ui);
 else makeRoute(v,ui);
 host.addEventListener('change',e=>{
  const s=e.target,k=s.dataset.pick;
  if(k==='record')swapRecord(s.value);
 },{signal:v.abort.signal});
}
function nativeResult(v){
 const {result,copy}=v,feedback=result.nextElementSibling;
 const n=el('div','d5-output');n.append(result);
 if(feedback?.matches('details.block')&&v.kind==='research')n.append(feedback);
 if(copy)n.append(copy);
 return n;
}
function makeBuilding(v,t){
 const {host,r,f,table}=v,x=building(v.id);
 const rows=[...r.options].map(o=>[o.value,+o.value===1000?text('Штаб'):dataLabel(building(o.value))]);
 const stage=el('div','d5-structure',`${art('hq')}${pick('record',text('Здание'),rows,x.id,ico('base'))}`);
 host.append(stage);
 if(!f)return;
 f.classList.add('d5-plan');
 host.append(f);
 $('.d5-disclosures',f)?.remove();
 const panel=el('div','d5-disclosures');
 $('button[type=submit]',f).before(panel);
 const need=fold('needs','req',t.needs,panel);
 const stock=fold('resources',res(['food','wood','steel']),text('Ресурсы'),panel);
 const time=fold('time','clock',text('Время'),panel);
 const live=el('div','d5-requires');need.append(live);
 const variant=v.variant;
 if(variant){
  const label=variant.closest('label'),note=v.note;
  // Keep the variant control with its original handler outside the form, just as in RC4.
  const advanced=el('details','d5-variant',`<summary>${loc('Требования к улучшению')}</summary>`);
  advanced.append(label,note);host.append(advanced);
  const open=button(need,'variant','base',text('Требования к улучшению'),()=>reveal(advanced));
  open.classList.add('d5-small');
 }
 const results=nativeResult(v);panel.parentElement.after(results);
 const btn=$('button[type=submit]',f);btn.dataset.dlsOriginal='';btn.classList.add('d5-gold');
 const paint=()=>{
  const from=f.elements.from,to=f.elements.to;
  const level=from.value!==''&&from.validity.valid?+from.value+1:null;
  const row=x.variants[variant?.value||Object.keys(x.variants)[0]]?.find(q=>q.level===level);
  const reference=level?$('.level-row[data-level="'+level+'"]',table):null;
  const lead=row?`<div class="d5-help" data-dls-original>${loc('Уровень')} ${level}</div>`:'';
  const fallback=from.value!==''&&+from.value===+from.max?text('Уже достигнуто.'):text('Для следующего уровня в этой ветке нет подтверждённых данных.');
  live.innerHTML=row?lead+(requirements(row,false)||`<p>${loc('Без доп. зданий')}</p>`):esc(fallback);
  const resources=row&&Object.entries(row.resources||{}).filter(([,n])=>n>0).map(([key,n])=>[name(E.resources[key]),num(n)]);
  stock.innerHTML=row?lead+(levelPairs(resources)||'—'):esc(fallback);
  time.innerHTML=row?lead:'';
  const duration=reference&&row?.seconds!=null&&$('.level-row-label span:first-of-type',reference);
  if(duration)time.append(duration.cloneNode(true));else time.append(row?'—':fallback);
  btn.textContent=+to.value===level?t.next:text('Рассчитать');
 };
 cleanHead(v,paint);paint();
 f.addEventListener('submit',()=>requestAnimationFrame(()=>{if(!v.result.hasAttribute('data-error'))v.result.scrollIntoView({block:'nearest'})}),{signal:v.abort.signal});
}
function techVisual(x){
 if(branches[x.id]?.[1])return art('tech'+x.id);
 const unit=E.troops.find(t=>t.unlock?.[1]===x.id&&unitImage(t));
 if(unit)return image(unitImage(unit));
 return `<b class="d5-initial">${esc([...dataLabel(x)].slice(0,2).join('').toUpperCase())}</b>`;
}
function researchMap(x,row){
 const req=(row?.requires||[]).filter(p=>research(p[0]));
 const node=(o,px,py,n,central=false)=>`<button type="button" data-tech="${o.id}" aria-label="${esc(dataLabel(o))}" title="${esc(dataLabel(o))}" style="left:${px}%;top:${py}%" class="d5-hex ${central?'d5-selected':''}"><span>${techVisual(o)}</span>${central?'':`<small>${n}</small>`}</button>`;
 if(!req.length||req.length>6)return `<div class="d5-single">${techVisual(x)}<b>${esc(dataLabel(x))}</b></div>`;
 const coords=req.map((_,i)=>{
  const angle=Math.PI*2*i/req.length-Math.PI/2+(req.length===4?Math.PI/4:0);
  return [50+37*Math.cos(angle),50+36*Math.sin(angle)];
 });
 return `<div class="d5-orbit"><svg viewBox="0 0 100 100" aria-hidden="true">${coords.map(([a,b])=>`<line x1="50" y1="50" x2="${a}" y2="${b}"/>`).join('')}</svg>
 ${req.map(([id,l],i)=>node(research(id),...coords[i],l)).join('')}${node(x,50,50,0,true)}</div>`;
}
function makeResearch(v,t){
 const {host,f,table}=v,x=research(v.id),group=branches[x.id][0];
 const rows=E.research.filter(o=>branches[o.id][0]===group).map(o=>[o.id,dataLabel(o)]);
 const nav=el('div','d5-tabs',[[2,t.military,'military'],[1,t.growth,'chart']].map(([id,label,icon])=>`<button type="button" aria-pressed="${group===id}" data-category="${id}" ${[...label].length>9?'data-compact="'+(label.length>12?'long':'short')+'"':''}>${ico(icon)}${esc(label)}</button>`).join(''));
 nav.dataset.dlsOriginal='';
 const map=el('div','d5-map');map.dataset.dlsOriginal='';
 host.append(nav,map);
 const box=el('div','d5-study',pick('record',text('Технология'),rows,x.id,techVisual(x)));
 host.append(box);
 const lv=fold('level','chart',text('Уровень'),box);
 const need=fold('needs','req',text('Требования'),box);
 lv.append(f,nativeResult(v));
 const tab=button(box,'table','tech',t.levels,()=>reveal(table));tab.classList.add('d5-all');
 const paint=()=>{
  const to=f.elements.to,selected=to.validity.valid&&to.value!==''?x.levels.find(a=>a.level===+to.value):null;
  map.innerHTML=researchMap(x,selected);
  need.innerHTML=selected?`<p>${loc('Уровень')} ${selected.level}</p>${requirements(selected,true)||'—'}`:'—';
 };
 nav.onclick=e=>{
  const next=+e.target.closest('[data-category]')?.dataset.category;
  if(!next||next===group)return;
  const preferred=next===2?2015:5001;
  swapRecord(preferred);
 };
 map.onclick=e=>{
  const btn=e.target.closest('[data-tech]');if(!btn)return;
  if(+btn.dataset.tech===x.id)reveal(need);else swapRecord(btn.dataset.tech);
 };
 cleanHead(v,paint);paint();
}
function makeTroop(v,t){
 const {host,f,stats}=v,x=troop(v.id),type=x.type,rank=x.tier;
 const types=Object.keys(E.troopTypes).map(q=>[q,troopName(q)]);
 const units=E.troops.filter(u=>u.type===type);
 const peers=units.filter(u=>u.tier===rank);
 const title=u=>dataLabel(u)+(units.filter(z=>z.name===u.name&&z.tier===u.tier).length>1?' · '+u.id:'');
 const selector=el('div','d5-unit-top',pick('unit',text('Тип войск'),types,type,ico('group'))+`<div class="d5-tabs d5-ranks" dir="ltr">${ranks.map(i=>`<button data-tier="${i}" type="button" aria-pressed="${i===rank}" ${units.some(u=>u.tier===i)?'':'disabled'}>T${i}</button>`).join('')}</div>`);
 host.append(selector);
 selector.dataset.dlsOriginal='';
 selector.onchange=e=>{
  const types=E.troops.filter(u=>u.type===+e.target.value);
  swapRecord((types.find(u=>u.tier===rank)||types[0])?.id);
 };
 selector.onclick=e=>{
  const rank=+e.target.closest('[data-tier]')?.dataset.tier;
  if(rank)swapRecord(units.find(u=>u.tier===rank)?.id);
 };
 const src=unitImage(x);
 const feature=el('div','d5-soldier',`${src?image(src):ico('group')}${pick('record',text('Тип бойца'),peers.map(u=>[u.id,title(u)]),x.id)}`);
 host.append(feature);
 const info=fold('stats','chart',text('Характеристики'),host);
 if(stats)info.append($('ul',stats)||v.statsList);
 const train=fold('train','group',t.prepare,host);
 train.append(f,nativeResult(v));
 const compare=fold('compare','tier',t.compare,host);
 const other=units.find(q=>q.tier===rank+(rank<6?1:-1))||units.find(q=>q.id!==x.id);
 compare.innerHTML=`<label data-dls-original>${esc(title(x))} · T${rank} ↔<select data-compare>${opt(units.filter(q=>q.id!==x.id).map(q=>[q.id,'T'+q.tier+' · '+title(q)]),v.rival||other?.id)}</select></label><div class="d5-grid-table" data-dls-original></div>`;
 const choice=$('select',compare);
 const show=()=>{
  const y=troop(choice.value);if(!y)return;
  v.rival=y.id;
  const keys=[['Атака','attack'],['Защита','defense'],['Здоровье','hp'],['Мощь','power'],['Груз','load']];
  $('.d5-grid-table',compare).innerHTML=`<b></b><b>T${rank}</b><b>T${y.tier}</b>`+keys.map(([l,k])=>`<span>${loc(l)}</span><b>${x[k]!=null?num(x[k]):'—'}</b><b>${y[k]!=null?num(y[k]):'—'}</b>`).join('');
 };
 choice.onchange=show;show();
}
function makeRoute(v,t){
 const {host,r,f,result}=v;
 const targets=[...r.options].map(o=>{
  const id=Number(o.value),unit=E.troops.find(u=>u.unlock?.[1]===id);
  return [id,unit?troopName(unit.type):dataLabel(research(id))];
 });
 const top=el('div','d5-road',`<div class="d5-finish" data-dls-original><div>${loc('Сейчас')}<strong dir="ltr" class="d5-progress"></strong></div><i class="d5-double"><span></span><span></span></i><div>${loc('Цель')}<strong dir="ltr">T6</strong></div></div>${pick('record',text('Ветка исследований'),targets,v.id,ico('group'))}`);
 host.append(top);
 const card=el('div','d5-next',`<h2 data-dls-original>${ico('target')}${esc(t.next)}</h2><div></div>`);
 host.append(card);
 const buildings=fold('buildings','base',t.buildings,host),researchBox=fold('study','tech',text('Исследования'),host);
 const costs=fold('costs','crystal',text('Ресурсы'),host);
 const progress=el('div','d6-study',`<p class="d6-hint" role="status"></p><button type="button" class="d6-mark">${esc(t.markStudy)} ${arrow}</button>`);
 progress.dataset.dlsOriginal='';top.after(progress);
 $('.d6-mark',progress).onclick=()=>{
  const target=$('#t6-add',f);
  if(!target)return;
  reveal(target.closest('label')||target);
  if(!target.disabled)target.focus({preventScroll:true});
 };
 const route=E.t6[v.id],required=new Map();
 // These are the explicit building requirements on research rows. No construction costs are added.
 for(const [id,level] of route){
  const pair=research(id)?.levels.find(r=>r.level===level)?.building;
  if(pair?.length&&building(pair[0]))required.set(pair.join('/'),[dataLabel(building(pair[0])),text('Ур. '+pair[1])]);
 }
 buildings.innerHTML=levelPairs([...required.values()])||'—';
 researchBox.append(f);
 const details=el('details','d5-complete',`<summary data-dls-original>${esc(t.full)}${arrow}</summary>`);
 details.append(nativeResult(v));host.append(details);
 const rerun=()=>f.requestSubmit();
 const paint=()=>{
  const first=$('.t6-next',result),totals=$('.t6-totals',result);
  const next=$(':scope>div',card);next.replaceChildren();costs.replaceChildren();
  if(first){
   const lines=all('p',first);
   const step=lines.length>1?lines[1]:lines[0];
   if(step){
    const row=step.cloneNode(true);
    if(lines.length>1)row.firstElementChild?.remove();
    const title=$('[data-dls-game-title]',row);
    if(title){
     const item=E.research.find(x=>x.name===title.textContent);
     if(item){title.removeAttribute('data-dls-game-title');title.dataset.dlsOriginal='';title.textContent=dataLabel(item)}
    }
    next.append(row);
   }
   if(lines[2])next.append(lines[2].cloneNode(true));
   const res=$('.level-section',first);
   if(res)costs.append(res.cloneNode(true));
   if(totals)costs.append(totals.cloneNode(true));
  }else next.textContent=result.textContent;
  const known=all('.t6-progress-row',f).map(row=>E.troops.find(u=>u.unlock?.[1]===+($('[name=technology]',row)?.value)&&E.troops.find(y=>y.unlock?.[1]===v.id)?.type===u.type)).filter(Boolean);
  const tier=known.sort((a,b)=>b.tier-a.tier)[0]?.tier;
  $('.d5-progress',top).textContent=tier?'T'+tier:'—';
  const count=all('.t6-progress-row [name=technology]',f).filter(q=>q.value).length;
  $('.d6-hint',progress).textContent=[!tier&&t.unknownTier,t.marked+' · '+num(count)].filter(Boolean).join(' ');
  if(result.hasAttribute('data-error'))details.open=true;
  const full=$('[data-t6-all]',result);
  if(full&&details.open)full.open=true;
 };
 f.addEventListener('submit',()=>queueMicrotask(paint),{signal:v.abort.signal});
 f.addEventListener('input',()=>{if(f.checkValidity())rerun();else{$(':scope>div',card).textContent='—';costs.replaceChildren()}},{signal:v.abort.signal});
 details.ontoggle=()=>{if(details.open){const full=$('[data-t6-all]',result);if(full)full.open=true}};
 rerun();
}
let active;
export function clearPanel(){if(active&&!active.host.isConnected){active.abort.abort();active=null}}
export function present(kind,root){
 const r=$('#cat-record',root);
 if(!r)return;
 const id=+r.value;
 if(active?.r===r&&active.host.isConnected){
  if(active.host.dataset.locale!==hub.id){
   const opened=all('[data-fold][open]',active.host).map(q=>q.dataset.fold);
   active.abort.abort();active.abort=new AbortController();
   decorate(active);
   for(const k of opened){const d=$('[data-fold="'+k+'"]',active.host);if(d)d.open=true}
  }
  return;
 }
 clearPanel();
 const standard=window.DLSViews.firstRecord[kind];
 if(location.hash.split('?')[0]==='#catalog/'+kind&&id!==standard&&!location.hash.includes('?')&&[...r.options].some(o=>+o.value===standard)){
  swapRecord(standard);return;
 }
 const f=$('#cat-form',root),entity=$('.dossier-data',root);
 if(!f||!entity)return;
 const stats=kind==='troops'?$('details',entity):null;
 const host=el('div','d5-board');
 const model={id,kind,host,root,r,f,variant:$('#building-variant',root),note:$('#building-variant-note',root),result:$('#cat-output',root),copy:$('#cat-copy',root),table:$('.level-reference',root),stats,statsList:stats&&$('ul',stats),abort:new AbortController()};
 try{
  root.prepend(host);decorate(model);
  active=model;
  host.dataset.kind=kind;
  const pick=r.closest('.catalog-pick');if(pick)pick.classList.add('d5-native');
  stats?.classList.add('d5-native');
  const hq=$('#hq-planner',root);if(hq?.open)requestAnimationFrame(()=>reveal(hq));
  const selector=$('#building-variant',root);
  if(selector)selector.addEventListener('change',()=>requestAnimationFrame(()=>{
   if(root.dataset.hold===kind)reveal($('.d5-variant',root));
  }));
  root.dataset.hold=kind;
 }catch(e){console.error('Hub view',e);throw e}
}
