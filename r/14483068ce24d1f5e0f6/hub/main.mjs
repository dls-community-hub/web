import {calculatorLabels,gearWords} from './copy.mjs';
import {heroLocale} from './ui.mjs';
import {$,all,el,hub,words,name,text,esc,loc,art,image,ico,head,bar,arrow,ready,reveal} from './ui.mjs';
// Start loading economy views immediately, independently of other sections.
let panels;
import('./views.mjs').then(m=>{panels=m;schedule()}).catch(error=>{
 console.error('Hub panels',error);gate.notify('panels',false);
});

const body=document.body, home=$('#home'),menu=$('#catalog-menu'),catalog=$('#catalog'),inner=$('#catalog-body'),nav=$('.app>.nav');
const go=key=>$('[data-go="'+key+'"]',nav).click();
const jump=id=>$('#catalog-modules [data-module="'+id+'"]')?.click();
const shortcuts=el('div','d5-home'),directory=el('div','d5-menu');
shortcuts.dataset.dlsOriginal='';directory.dataset.dlsOriginal='';
home.prepend(shortcuts);menu.prepend(directory);
const homeLabel=el('span','d5-home-label');homeLabel.dataset.dlsOriginal='';
const navHome=$('[data-go=home]',nav);
const oldLabel=el('span','d5-old-label');
for(const n of [...navHome.childNodes])if(n.nodeType===3)oldLabel.append(n);
navHome.append(oldLabel,homeLabel);
const utility=el('div','d5-utility');
utility.dataset.dlsOriginal='';home.append(utility);
const search=()=>`<button type="button" class="d5-find" data-d5="search">${ico('search')}<span>${esc(words().search)}</span></button>`;
function quick(key,visual,icon,title){
 return `<button class="d5-card" ${[...title].length>8?'data-compact':''} type="button" data-d5="${key}">${visual}<span>${ico(icon)}<b>${esc(title)}</b>${arrow}</span></button>`;
}
// Calculator controls use explicit option values. Only replace the captions,
// never the value, profile input or the name of a game item.
let watchedRows,controlsLocale,labels;
const rowChanges=new MutationObserver(updateLabels);
function updateLabels(){
 const module=catalog.dataset.moduleView;
 const rows=catalog.hidden?null:module==='stats'?$('#stat-rows',inner):module==='effectExtras'?$('#extras-list',inner):null;
 if(rows!==watchedRows){
  rowChanges.disconnect();watchedRows=rows;
  if(rows)rowChanges.observe(rows,{childList:true});
 }
 if(catalog.hidden||!['stats','craft','workshop','vip','formation','expedition','effectExtras','armaments'].includes(module))return;
 if(controlsLocale!==hub.id){controlsLocale=hub.id;labels=calculatorLabels(hub.id)}
 const t=labels;
 function set(node,value){
  if(!node||!value)return;
  node.dataset.dlsOriginal='';
  if(node.textContent!==value)node.textContent=value;
 }
 function options(selector,choices){
  for(const item of all(selector+' option[value]',inner))set(item,choices[item.value]);
 }
 if(module==='armaments'){
  const gear=gearWords(hub.id);
  options('#hero-gear-catalog select[name=gear-slot]',[null,...gear.items]);
  set($('#hero-gear-catalog .calc-heading strong',inner),gear.heading);
  const detail=$('#hero-gear-catalog',inner);
  options('#hero-gear-catalog select[name=gear-quality]',[null,...gear.grades]);
  set($('[data-gear-slot-title]',inner),gear.slot);
  const grade=$('[name=gear-quality]',inner);
  if(grade)set($('[data-gear-grade]',inner),gear.grades[Number(grade.value)-1]);
  const choice=$('[name=gear-slot]',detail||inner);
  if(choice)set($('[data-gear-caption]',detail),gear.items[Number(choice.value)-1]);
  const last=history.state?.hx;
  if(detail&&last?.fromGear&&last.returnTitle&&!$('[data-hero-return]',detail)){
   const link=el('button','direct outline');
   link.type='button';link.dataset.heroReturn='';link.dataset.dlsOriginal='';
   link.style.cssText='width:100%;min-height:44px;margin-block:12px 0;white-space:normal';
   link.textContent=last.returnTitle;
   link.onclick=()=>history.back();
   $('summary',detail).after(link);
  }
 }else if(module==='stats'){
  for(const opt of all('select[data-stats=kind] option',inner))set(opt,t[opt.value]);
  const list=$('#stat-preset',inner);
  if(!list)return;
  for(const item of list.options){
   if(item.value==='custom'){set(item,t.custom);continue}
   const raw=item.dataset.hubMetric??hub.originalOption(item);
   const label=t.metrics.get(raw.replace(/ \(%\)$/,''));
   if(label){
    item.dataset.hubMetric=raw;
    set(item,label+(raw.endsWith(' (%)')?' (%)':''));
   }
  }
  all('optgroup',list).forEach((group,i)=>{
   const name=t.groups[i];
   if(name){group.dataset.dlsOriginal='';if(group.label!==name)group.label=name}
  });
 }else if(module==='craft'){
  options('#cat-form select[name=mode]',t);
  set($('[data-tool=craft][data-page=fit]',inner),hub.id==='en'?'Enhance and forge':text('Усиление и ковка'));
 }else if(module==='workshop'){
  set($('[data-tool=workshop][data-page=transport]',inner),t.transport);
  set($('#workshop-transport h3',inner),t.transport);
 }else if(module==='formation'){
  set($('#formation-filter option[value=all]',inner),t.skills);
 }else if(module==='vip'){
  options('[name=vipInput]',{total:t.total,within:t.within});
  options('[name=vipStockMode]',{total:t.stock,items:t.items});
 }else if(module==='expedition'){
  for(const opt of all('#exp-route option',inner)){
   const count=opt.dataset.hubStages??hub.originalOption(opt).match(/\d+/)?.[0];
   if(count){opt.dataset.hubStages=count;set(opt,t.route.replace('#',count))}
  }
 }else if(module==='effectExtras'){
  for(const row of all('[data-extra-effect^="commander-set-"]',inner)){
   const match=/^commander-set-(\d+)-(\d+)$/.exec(row.dataset.extraEffect);
   if(!match)continue;
   let hint=$('[data-set-threshold]',row);
   if(!hint){hint=el('small','');hint.dataset.setThreshold='';row.append(hint)}
   set(hint,t.threshold+' · '+match[2]);
  }
  // Correct the inflection in display text only. Keep the record IDs intact.
  for(const node of all('[data-extra-effect^="commander-set-"] strong,#effect-extras-back + .block h2,#verified-source .effect-gear strong',inner)){
   if(node.textContent==='Комплект экипировки · 3 предметов')node.textContent='Комплект экипировки · 3 предмета';
  }
 }
}


// Interface captions only. Leave item names and game descriptions to the locale API.
function captions(){
 if(!localeId)return;
 const t=words();
 function label(node,value){
  if(!node)return;
  node.dataset.dlsOriginal='';
  if(node.textContent!==value)node.textContent=value;
 }
 for(const [key,caption] of [['craft',t.craft],['radar-progress',t.radar]]){
  for(const title of all('[data-module="'+key+'"] strong'))label(title,caption);
  const option=$('#hub-filter option[value="'+key+'"]');
  if(option)label(option,caption);
 }
 label($('#radar-progress .section-banner h1'),t.radar);
 for(const title of all('a.home-link[href*="top-commander"] strong'))label(title,t.commander);
 updateLabels();
 const h=$('#catalog-title');
 if(catalog.dataset.moduleView==='craft'&&h&&h.textContent!==t.craft)h.textContent=t.craft;
 for(const tag of all('#hub-results [data-workshop]')){
  const quality=tag.dataset.workshop;
  label(tag,[t.craft,t.dismantle,quality&&text(quality)].filter(Boolean).join(' · '));
 }
}
const menuLabels=new MutationObserver(captions);
for(const n of ['#catalog-modules','#hub-results'])menuLabels.observe($(n),{childList:true});
function renderEntrances(){
 const t=words();
 homeLabel.textContent=t.home;
 const beast=window.DLS.images['hub:art-v3:beasts:86'];
 shortcuts.innerHTML=`<h1 class="d5-word" dir="ltr">DLS HUB</h1>${search()}
 <div class="d5-city">${art('base')}</div><div class="d5-cards">
 ${quick('heroes',art('scout'),'group',text('Герои'))}
 ${quick('beasts',image(beast),'paw',text('Звери'))}
 ${quick('shelter',art('fort'),'base',t.shelter)}
 ${quick('events',art('events'),'calendar',text('События'))}</div>`;
 utility.innerHTML=bar('editor','req',text('Редактор'));
 directory.innerHTML=head(text('Каталог'))+search()+`<h2 class="d5-title">${esc(t.shelter)}</h2>
 <div class="d5-quick">${[['buildings','base','Строительство'],['research','tech','Исследования'],['troops','group','Войска'],['t6plan','target',t.path]].map(([k,i,l])=>bar(k,i,text(l))).join('')}</div>
 <h2 class="d5-title">${loc('События')}</h2>${eventEntries('catalog')}
 <h2 class="d5-title">${loc('Все разделы')}</h2>`;
 for(const [id,title] of [['search','Поиск'],['catalog-order','Каталог']]){
  const host=$('#'+id);if(!host)continue;
  let h=$('.d5-common-title',host);
  if(!h){h=el('div','d5-common-title');host.prepend(h)}
  h.innerHTML=head(text(title));
 }
}
function eventEntries(from){
 return `<div class="d5-events"><a class="d5-bar" href="/web/top-commander/?from=${from}">${ico('tier')}<span>${esc(words().commander)}</span>${arrow}</a>
 <a class="d5-bar" href="/web/event-calendar/">${ico('calendar')}<span>${loc('Календарь событий')}</span>${arrow}</a>${bar('points','calc',text('Очки событий'))}</div>`;
}
function events(){
 const d=el('dialog','d5-dialog',`<div><header><h2>${loc('События')}</h2><button type="button" data-d5="close" aria-label="${loc('Закрыть')}">×</button></header>${eventEntries('home')}</div>`);
 d.dataset.dlsOriginal='';body.append(d);
 d.onclose=()=>d.remove();
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('a,button'))d.close()});
 d.showModal();
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-d5]');if(!target)return;
 const k=target.dataset.d5;
 if(k==='search'){
  go('search');
  const input=$('#hub-query');input.focus({preventScroll:true});
  if(input.value)input.select();return;
 }
 if(k==='back'){$('#dls-back')?.click();return}
 if(k==='heroes'){$('[data-heroes-nav]',nav).click();return}
 if(k==='shelter'){go('catalog-menu');return}
 if(k==='events'){events();return}
 if(k==='editor'){go('editor');return}
 if(k==='points'){jump('events');return}
 if(['beasts','buildings','research','troops','t6plan'].includes(k))jump(k);
});
const special=new Set(['buildings','research','troops','t6plan']);
const gate=window.DLSViews;
const heroTools=()=>[...new URLSearchParams(location.hash.split('?')[1]).keys()].some(k=>['formationSkill','anchor','source','fromDirectory'].includes(k));
function revealRoute(view,key){
 if(!localeId)return;
 const deps=[];
 let shown=!!view;
 const route=location.hash.split('?')[0];
 if(view===catalog){
  shown=!!key&&inner.childElementCount>0;
  if(special.has(key)){
   deps.push('panels',key);
   const board=$('.d5-board[data-kind="'+key+'"]',inner);
   // The original troop filter can legitimately return an empty result.
   shown=!!(board&&board.childElementCount&&board.dataset.locale===hub.id)||
    (key==='troops'&&!$('#cat-record',inner)&&!!$('.catalog-pick',inner));
  }
 }
 if(key==='heroes'||key==='hero-pair'){
  const tools=key==='heroes'&&heroTools();
  if(!tools){
   deps.push('heroes','hero-style','hero-types','hero-entry','hero-types-css');
   const box=$(key==='heroes'?'.hx-book':'.hx-duo',view);
   shown=!!box&&box.dataset.locale===hub.id&&box.dataset.shownPath===location.hash&&gate.loaded('hero-style')&&gate.loaded('hero-types-css');
  }else shown=shown&&!$('.hx-book',view);
 }
 if(key==='beasts'||key==='beast-pair'||key==='beast-recommend'){
  deps.push('beast-boot','beast-css',key);
  shown=shown&&gate.loaded('beast-css');
  if(key==='beasts')shown=shown&&!!$('.bz',inner)&&!inner.hasAttribute('data-bz-loading');
  if(key==='beast-pair')shown=shown&&!!$('.eq [data-role]',view);
  if(key==='beast-recommend')shown=shown&&view.dataset.trainLocale===hub.id;
 }
 if(key==='editor'){deps.push('editor','editor-css');shown=gate.loaded('editor')&&gate.loaded('editor-css')&&!!$('#ce-templates button',view)}
 if(key==='search')shown=!!$('#hub-query',view)&&!!$('.d5-common-title',view);
 if(key==='home')shown=!!$('.d5-home .d5-find',view);
 if(key==='catalog-menu')shown=!!$('.d5-menu .d5-quick',view);
 const hashIsCurrent=view!==catalog||route==='#catalog/'+key||route.startsWith('#catalog/'+key+'/');
 const theme=$('#hub-theme');
 if(theme.dataset.failed)deps.push('shared');
 gate.publish(key,shown&&hashIsCurrent&&theme.media==='all'&&!!theme.sheet&&document.documentElement.dataset.dlsLocaleState==='ready',deps);
}
// Only real navigation intent starts these downloads. The browser's module map
// shares them with dynamic imports, including dictionaries used by both tools.
const warmed=new Set();
function preload(base,paths){
 const fragment=document.createDocumentFragment();
 for(const file of paths){
  const href=base+file+'.mjs';
  if(warmed.has(href))continue;
  warmed.add(href);
  const link=document.createElement('link');link.rel='modulepreload';link.href=href;
  fragment.append(link);
 }
 if(fragment.childNodes.length)document.head.append(fragment);
}
function prepareHero(){
 if(!gate.heroStyle){
  const style=document.createElement('link');
  style.rel='stylesheet';style.href='/web/r/14483068ce24d1f5e0f6/heroes/style.css';style.dataset.hubResource='hero-style';
  gate.heroStyle=new Promise(resolve=>{
   style.onload=()=>resolve(true);style.onerror=()=>resolve(false);
  });
  document.head.append(style);
 }
 preload('/web/r/14483068ce24d1f5e0f6/heroes/',['shared','catalog','pair','ui','index-data','game/'+heroLocale(hub.id)]);
 preload('/web/r/14483068ce24d1f5e0f6/beast-pair/',['messages','equipment-copy','beasts/copy']);
}
function prepareBeast(){
 preload('/web/r/14483068ce24d1f5e0f6/beast-pair/',['core','data','model','stats-data','messages','beasts/copy','board']);
}
document.addEventListener('pointerdown',e=>{
 const n=e.target.closest('[data-d5],[data-heroes-nav],[data-module]');
 if(!n||e.button!==0)return;
 const target=n.dataset.d5||n.dataset.module;
 if(target==='heroes'||n.hasAttribute('data-heroes-nav'))prepareHero();
 if(target==='beasts')prepareBeast();
},{passive:true,capture:true});

// Public event documents keep their own CSS, controls and calculators. One live
// same-origin document per tool; the address bar remains a working direct link.
const eventHost=$('#hub-event'),eventDocs=new Map();
let activeEvent=null;
function failEvent(slot){
 if(eventDocs.get(slot.path)!==slot)return;
 slot.error=true;
 if(slot===activeEvent)schedule();
}
function attachEvent(url){
 const path=url.pathname;
 const frame=el('iframe','hub-event-frame');
 frame.title=path==='/web/top-commander/'?words().commander:text('Календарь событий');
 frame.dataset.hubChild='';frame.src=url.href;
 const slot={frame,path,ready:false,error:false,locale:hub.id,href:url.href};
 eventDocs.set(path,slot);
 const current=()=>eventDocs.get(path)===slot&&frame.isConnected;
 frame.addEventListener('hub:child',e=>{
  if(!current())return;
  if(e.detail==='back'&&slot===activeEvent){history.back();return}
  if(e.detail==='error')failEvent(slot);
  if(e.detail==='ready'){
   slot.ready=true;slot.error=false;
   if(slot===activeEvent)schedule();
  }
 });
 frame.addEventListener('error',()=>failEvent(slot));
 frame.addEventListener('load',()=>{
  if(!current())return;
  const child=frame.contentWindow,doc=frame.contentDocument;
  if(!doc?.body?.hasAttribute('data-event-page'))return failEvent(slot);
  doc.addEventListener('click',e=>{
   if(!current()||slot!==activeEvent)return;
   const a=e.target.closest('a[href]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)return;
   if(a.getAttribute('href').startsWith('#')){
    e.preventDefault();
    const before=child.location.href;
    child.history.replaceState(child.history.state,'',a.href);
    child.dispatchEvent(new child.HashChangeEvent('hashchange',{oldURL:before,newURL:child.location.href}));
    doc.getElementById(a.hash.slice(1))?.scrollIntoView();
    return;
   }
   if(a.origin===location.origin&&a.pathname==='/web/'&&!a.search&&a.hash==='#catalog-menu'){
    e.preventDefault();go('catalog-menu');return;
   }
   if(!a.target)a.target='_top';
  },true);
  // Keep the shared language preference in sync without recreating the form.
  doc.addEventListener('dls:localechange',()=>{
   if(!current()||slot!==activeEvent)return;
   slot.locale=child.DLSLocale.id;
   const pref=doc.querySelector('[data-dls-locale-option][aria-pressed=true]')?.dataset.dlsLocaleOption;
   const button=pref&&$('[data-dls-locale-option="'+pref+'"]');
   if(button&&button.getAttribute('aria-pressed')!=='true')button.click();
  });
  const updateURL=()=>{
   if(!current()||slot!==activeEvent||child.location.pathname!==path)return;
   if(path==='/web/event-calendar/'||child.location.hash){
    slot.href=child.location.href;
    if(location.href!==slot.href)history.replaceState(history.state,'',slot.href);
   }
  };
  child.navigation?.addEventListener('currententrychange',updateURL);
  doc.addEventListener('input',()=>queueMicrotask(updateURL));
  doc.addEventListener('click',()=>queueMicrotask(updateURL));
 });
 eventHost.append(frame);
 return slot;
}
function discardEvent(slot){
 eventDocs.delete(slot.path);slot.frame.remove();
}
function openEvent(url,reset=false){
 let slot=eventDocs.get(url.pathname);
 if(slot&&(reset||slot.error||slot.locale!==hub.id||
      (url.searchParams.has('heroUpgrade')||new URL(slot.href).searchParams.has('heroUpgrade'))||
      (url.pathname==='/web/event-calendar/'&&new URL(slot.href).search!==url.search))){
  discardEvent(slot);slot=null;
 }
 activeEvent=slot||attachEvent(url);
 for(const item of eventDocs.values())item.frame.hidden=item!==activeEvent;
 for(const view of all('.app>main>[data-view]'))view.hidden=view!==eventHost;
 for(const btn of all('button',nav))btn.removeAttribute('aria-current');
 window.scrollTo(0,0);schedule();
}
function leaveEvent(){
 if(!activeEvent)return;
 const origin=activeEvent.origin;
 activeEvent=null;eventHost.hidden=true;
 if(origin)origin.hidden=false;
 schedule();
}
function presentEvent(){
 const slot=activeEvent;if(!slot)return;
 body.classList.add('d5-app');body.dataset.d5Page='hub-event';
 // The header remains interactive while a document is loading. If the user
 // changes language there, do not reveal a response for the previous language.
 const localized=document.documentElement.dataset.dlsLocaleState==='ready';
 if(localized&&slot.locale!==hub.id){
  const origin=slot.origin;
  openEvent(new URL(location.href));activeEvent.origin=origin;return;
 }
 gate.publish(slot.path,localized&&slot.ready&&!slot.error,[],slot.error);
}
gate.retry=()=>{
 if(!activeEvent)return false;
 const origin=activeEvent.origin;
 openEvent(new URL(location.href),true);activeEvent.origin=origin;return true;
};
document.addEventListener('click',e=>{
 if(e.button||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const a=e.target.closest('a[href]');if(!a||a.target||a.hasAttribute('download'))return;
 const dest=new URL(a.href);
 if(dest.origin!==location.origin||!['/web/top-commander/','/web/event-calendar/'].includes(dest.pathname))return;
 e.preventDefault();
 const origin=$('.app>main>[data-view]:not([hidden])');
 rememberOrigin(origin);
 history.pushState({hubEvent8:origin?.id||'home',return8:location.href},'',dest.href);
 openEvent(dest);activeEvent.origin=origin;
});
// Scope list positions to the entry that launched the next route. The original
// router resets the document on hashchange even after native scroll restoration.
function rememberOrigin(view){
 if(view!==home&&view!==menu)return;
 history.replaceState({...history.state,hubScroll9:{id:view.id,y:scrollY,href:location.href}},'');
}
document.addEventListener('click',e=>{
 if(activeEvent||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 if(e.target.closest('#home button,#catalog-menu button,.app>.nav button'))
  rememberOrigin(!home.hidden?home:!menu.hidden?menu:null);
},true);
let pendingPosition;
function restorePosition(){
 const spot=pendingPosition;
 if(!spot||location.href!==spot.href||history.state?.hubScroll9?.href!==spot.href)return;
 const view=document.getElementById(spot.id);
 if(!view||view.hidden||body.dataset.d5Page!==spot.id)return;
 window.scrollTo({top:spot.y,behavior:'instant'});
}
window.addEventListener('popstate',()=>{
 const spot=history.state?.hubScroll9;
 pendingPosition=spot?.href===location.href?spot:null;
 if(pendingPosition){
  const entry=pendingPosition;
  requestAnimationFrame(()=>{
   if(entry!==pendingPosition)return;
   restorePosition();
   requestAnimationFrame(()=>{if(entry===pendingPosition)pendingPosition=null});
  });
 }
 if(history.state?.hubEvent8&&['/web/top-commander/','/web/event-calendar/'].includes(location.pathname)){
  openEvent(new URL(location.href));activeEvent.origin=document.getElementById(history.state.hubEvent8);
 }else if(activeEvent){
  leaveEvent();
  if(!location.hash)home.hidden=false;
 }
},true);
window.addEventListener('hashchange',e=>{if(activeEvent)e.stopImmediatePropagation()},true);
// A tab opened from a tool has a cross-path parent. The original hash-only
// fallback would take it to Home, so follow the entry created below instead.
document.addEventListener('click',e=>{
 if(!history.state?.hubParentEvent9||!e.target.closest('#dls-back')||document.querySelector('dialog[open]'))return;
 e.stopImmediatePropagation();e.preventDefault();history.back();
},true);
nav.addEventListener('click',e=>{
 if(!activeEvent)return;
 const dest=e.target.closest('button')?.dataset.go;
 if(!dest)return;
 e.stopImmediatePropagation();e.preventDefault();
 const previous=location.href;
 // Keep this document (including its stage, search and scroll) in history.
 leaveEvent();
 history.pushState({hubParentEvent9:previous},'','/web/#'+dest);
 window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:previous,newURL:location.href}));
},true);

let requested=false,localeId;
function sync(){
 requested=false;
 if(activeEvent){presentEvent();return}
 const view=$('.app>main>[data-view]:not([hidden])')||$('[data-view]:not([hidden])');
 if(!view)return;
 const key=view===catalog?catalog.dataset.moduleView:view.id;
 const custom=['heroes','beasts','hero-pair','beast-pair'].includes(key);
 body.classList.toggle('d5-app',!custom||(key==='heroes'&&heroTools()));
 body.dataset.d5Page=key||'home';
 captions();
 if(!catalog.hidden&&special.has(key)){
  try{panels?.present(key,inner)}catch(error){
   console.error('Hub route',error);gate.notify(key,false);
  }
 }else panels?.clearPanel();
 revealRoute(view,key);
 if(key==='armaments'&&!document.documentElement.matches('[data-hub-start],[data-hub-wait]')){
  const detail=$('#hero-gear-catalog[data-focus-gear]',inner);
  if(detail){
   delete detail.dataset.focusGear;
   const href=location.href;
   requestAnimationFrame(()=>{
    if(!detail.isConnected||!detail.open||location.href!==href)return;
    $('summary',detail)?.focus({preventScroll:true});
    detail.scrollIntoView({block:'start',behavior:'instant'});
   });
  }
 }
 restorePosition();
}
function schedule(){
 if(requested)return;
 requested=true;queueMicrotask(sync);
}
const observer=new MutationObserver(schedule);
observer.observe(inner,{childList:true});
for(const section of all('[data-view]'))observer.observe(section,{attributes:true,attributeFilter:['hidden','data-module-view']});
window.addEventListener('hashchange',()=>{schedule();restorePosition()});
window.addEventListener('dls:catalog-route',schedule);
window.addEventListener('pageshow',schedule);
window.addEventListener('hub:view-state',schedule);
ready(()=>{
 if(localeId===hub.id)return;
 const first=localeId==null;
 localeId=hub.id;
 renderEntrances();sync();body.dataset.d5Locale=localeId;
 if(first)window.dispatchEvent(new Event('hub:ready'));
 if(first&&(!home.hidden||!menu.hidden||!$('#search').hidden)&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
  window.scrollTo(0,0);
 }
});

// Load the hero interface only on its two routes.
{
  let pending;
  function heroes() {
    if (!/^#(?:catalog\/heroes(?:[/?]|$)|hero-pair$)/.test(location.hash)) return;
    prepareHero();
    pending ??= import('../heroes/main.mjs').catch(error => {
      pending = null;
      console.error('heroes', error);gate.notify('heroes',false);
    });
  }
  const prepare=()=>{
   if(/^#catalog\/beasts(?:[/?]|$)/.test(location.hash))prepareBeast();
   if(location.hash==='#beast-pair'){
    prepareBeast();preload('/web/r/14483068ce24d1f5e0f6/beast-pair/',['equipment','equipment-copy','shortlist','field-case','readout']);
   }
   heroes();
  };
  window.addEventListener('dls:catalog-route',prepare);
  window.addEventListener('hashchange',prepare);
  prepare();
}
