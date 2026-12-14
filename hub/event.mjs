import {$,all,hub,name,words,loc,text,original,esc,el,image,ico,art,num,bar,arrow,reveal,ready} from './ui.mjs';

const form=$('#planner'),shell=$('main');
// A standalone event may be opened directly from a Hub URL. A new
// browser tab has no Hub predecessor and keeps the original fallback link.
if(window===top&&!history.state?.hubEvent8){
 const back=$('a.back',shell);
 back?.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const nav=window.navigation,prev=nav?.entries()[nav.currentEntry.index-1];
  if(!prev?.url)return;
  const url=new URL(prev.url);
  if(url.origin===location.origin&&url.pathname==='/web/'){e.preventDefault();history.back()}
 });
}
function skin(){
 document.body.classList.add('d5-event');
 const back=$('a.back',shell);
 back.classList.add('d5-back');back.dataset.dlsOriginal='';
 back.setAttribute('aria-label',text('‹ Назад'));
 if(!$('img',back))back.innerHTML=image('/web/beast-pair/beasts/back.webp');
 const h=$('main>header h1');
 h.dataset.dlsOriginal='';
 h.textContent=form?words().commander:text('Календарь событий');
 document.body.dataset.d5Locale=hub.id;
}
function commander(phases){
 const tabs=all('.phase',form),goal=$('#planner-goal'),hq=form.elements.hq;
 const board=el('section','d5-command');board.dataset.dlsOriginal='';
 form.before(board);
 let active=tabs.findIndex(p=>'#'+p.id===location.hash);
 if(active<0)active=0;
 function paint(){
  const ui=words(),band=Object.keys(phases[active].thresholdsByHQ).map(Number).sort((a,b)=>b-a).find(k=>k<=+hq.value);
  const thresholds=hq.validity.valid&&band?phases[active].thresholdsByHQ[band]:[];
  // Read the planner's own output before localizing it. This includes shared stock,
  // linked upgrades and all reward rules. No secondary points calculation.
  const detail=original($('.phase-detail',tabs[active]));
  const parsed=detail.match(/(\d+)\/(\d+)(?: · до следующего ([\d\s]+) очк\.)?/u);
  const have=parsed?+parsed[1]:null;
  const next=have!=null&&+parsed[2]===thresholds.length&&thresholds.length?
   (parsed[3]?num(Number(parsed[3].replace(/\s/g,''))):have===thresholds.length?ui.done:'—'):'—';
  const title=$('summary>span',tabs[active]).textContent;
  const points=$('summary>small',tabs[active]).textContent;
  const status=$('#score-label').textContent;
  const content=`<div class="d5-tabs d5-phases">${phases.map((_,i)=>`<button type="button" data-phase="${i}" aria-pressed="${active===i}">${loc('Этап')} ${i+1}</button>`).join('')}</div>
   <div class="d5-phase-caption"><strong>${esc(title)}</strong><button type="button" data-cmd="hq" aria-label="${loc('Уровень штаба')}">${loc('Штаб')} ${esc(hq.value||'—')} ⌄</button></div>
   <div class="d5-chests" aria-live="polite">${thresholds.map((value,i)=>`<div class="d5-chest" data-target="${value}" data-state="${i<have?'reached':i===have?'next':'later'}"><div class="d5-hex"><span>${art('chest'+(i+1))}</span></div><i></i><b dir="auto">${num(value)}</b></div>`).join('')}</div>
   <div class="d5-gap" role="status">${ico('box')}<div>${esc(ui.chest)}<strong data-remaining>${esc(next)}</strong></div><small>${esc(status)} · ${esc(points)}</small></div>
   ${bar('stock','req',ui.have)}
   <p class="d6-hint">${esc(ui.stockHelp)}</p>
   <button type="button" class="d5-gold" data-cmd="plan">${ico('calc')}${esc(ui.planStage)}</button>`;
  if(board.lastPaint===content)return;
  const previous=document.activeElement?.closest('[data-phase]')?.dataset.phase;
  board.innerHTML=content;board.lastPaint=content;
  if(previous!==undefined)$('[data-phase="'+previous+'"]',board)?.focus({preventScroll:true});
 }
 function activate(index){
  if(index<0||index>=tabs.length)return;
  active=index;
  for(let k=0;k<tabs.length;k++)tabs[k].open=k===active;
  paint();
 }
 board.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.phase!=null)activate(+b.dataset.phase);
  if(b.dataset.cmd==='hq'){reveal(goal);hq.focus({preventScroll:true});hq.select()}
  if(b.dataset.d5==='stock')reveal($('#stocks-title'));
  if(b.dataset.cmd==='plan'){activate(active);reveal(tabs[active])}
 };
 for(const [index,tab] of tabs.entries())tab.addEventListener('toggle',()=>{if(tab.open){active=index;paint()}});
 const syncHash=()=>{
  const i=tabs.findIndex(tab=>'#'+tab.id===location.hash);
  if(i!==-1){activate(i);requestAnimationFrame(()=>reveal(tabs[i]))}
 };
 const observer=new MutationObserver(()=>paint());
 for(const el of all('.phase-detail,.phase summary,#score-label',form))observer.observe(el,{subtree:true,childList:true,characterData:true});
 window.addEventListener('hashchange',syncHash);
 form.addEventListener('input',()=>queueMicrotask(paint));
 document.addEventListener('dls:localechange',()=>requestAnimationFrame(paint));
 paint();syncHash();
}
ready(skin);
if(form){
 const {phases}=await import('/web/top-commander/commander-data.mjs');
 function attach(){
  if(all('#phases .phase-detail').length!==phases.length||!$('.phase-detail')?.textContent)return;
  observer.disconnect();commander(phases);
 }
 const observer=new MutationObserver(attach);observer.observe(form,{childList:true,subtree:true});attach();
}
