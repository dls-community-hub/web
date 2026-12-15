import {copy} from './copy.mjs';
import names from './names.mjs';
export const $=(q,p=document)=>p.querySelector(q);
export const all=(q,p=document)=>[...p.querySelectorAll(q)];
export const hub=window.DLSLocale;
export const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export const text=s=>hub.text(s);
export const name=s=>names[hub.id]?.[s]||hub.gameAlias(s)||text(s);
export const words=()=>copy(hub.id);
export const loc=(s)=>esc(text(s));
export const original=p=>hub.originalOption(p);
export const num=v=>Number(v).toLocaleString(hub.tag);
export function el(tag,cls,content=''){
 const n=document.createElement(tag);n.className=cls;n.innerHTML=content;return n;
}
export const image=(p,cls='')=>`<img class="${cls}" src="${esc(p)}" alt="" decoding="async" draggable="false">`;
export const art=n=>image('/web/hub/art/'+n+'.webp');
export const opt=(rows,current)=>rows.map(([id,t])=>`<option value="${esc(id)}" ${String(id)===String(current)?'selected':''}>${esc(t)}</option>`).join('');
export const originalText=(k,cls='')=>`<span data-dls-original class="${cls}">${esc(k)}</span>`;
const symbols={
 search:'<circle cx="16" cy="16" r="11"/><path d="m25 25 10 10"/>',
 base:'<path d="M3 14 20 4l17 10H3Zm1 22h32M6 31h28M9 18v10m7-10v10m8-10v10m7-10v10"/>',
 calendar:'<rect x="4" y="8" width="32" height="28" rx="3"/><path d="M12 4v9M28 4v9M5 17h30M11 23h3m5 0h3m5 0h2M11 29h3m5 0h3"/>',
 build:'<path d="M7 35V14h8v21m0 0V5h12v30m0-16h7v16M3 35h34M20 11h2m-2 6h2m-2 6h2"/>',
 req:'<path d="M13 7H7v29h26V7h-6M14 4h12v7H14zM12 22l5 5 11-11"/>',
 clock:'<circle cx="20" cy="20" r="16"/><path d="M20 10v11l7 5"/>',
 chart:'<path d="M4 34h32M8 27v-6h4v6M18 27V14h4v13M28 27V6h4v21" stroke-width="4"/>',
 military:'<path d="m4 4 7 2 22 25-2 2L6 11ZM24 35l11-11M36 4l-7 2-7 8 4 4 8-7Zm-22 18-8 9 3 3 9-8M5 24l11 11"/>',
 group:'<g stroke="none" fill="currentColor"><circle cx="20" cy="10" r="6"/><circle cx="6.5" cy="15" r="4.5"/><circle cx="33.5" cy="15" r="4.5"/><path d="M10 33v-5a10 10 0 0120 0v5zm-9-2v-4q0-8 10-6-4 4-3 10zm38 0v-4q0-8-10-6 4 4 3 10z"/></g>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="5" cy="16" rx="4" ry="6"/><ellipse cx="15" cy="10" rx="4" ry="6"/><ellipse cx="25" cy="10" rx="4" ry="6"/><ellipse cx="35" cy="16" rx="4" ry="6"/><path d="M8 29Q20 6 32 29q4 11-12 6Q4 40 8 29"/></g>',
 target:'<circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="3"/><path d="M20 2v9m0 18v9M2 20h9m18 0h9"/>',
 tier:'<path d="m6 15 14-9 14 9M6 25l14-9 14 9M6 35l14-9 14 9" stroke-width="5"/>',
 box:'<path d="m3 12 17-8 17 8-17 8zM3 12v17l17 8 17-8V12M20 20v17M12 8l17 8v8"/>',
 calc:'<rect x="6" y="3" width="28" height="34" rx="3"/><path d="M12 10h16M13 18h1m5 0h1m6 0h1m-14 6h1m5 0h1m6 0h1m-14 6h1m5 0h1m6 0h1" stroke-width="4"/>',
 tech:'<path d="m10 11 6-6 12 12-6 6zM12 6l3-3M24 22l4 4M5 36h30M7 31h14M16 33q-14-14-1-18M30 16q8 14-7 19"/>',
 crystal:'<path d="m2 18 10-6 4 18zm12-6 9-9 5 12-9 19zM28 19l9-3-5 13-9 6z" fill="#38b6dc" stroke="#9be5f5" stroke-width="2"/>'
};
export const ico=id=>`<svg viewBox="0 0 40 40" class="d5-icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${symbols[id]||symbols.target}</svg>`;
export const arrow='<i aria-hidden="true" class="d5-tip"></i>';
export const bar=(k,icon,label)=>`<button type="button" data-dls-original class="d5-bar" data-d5="${k}">${ico(icon)}<span>${esc(label)}</span>${arrow}</button>`;
export const back=()=>`<button data-dls-original type="button" class="d5-back" data-d5="back" aria-label="${loc('‹ Назад')}">${image('/web/beast-pair/beasts/back.webp')}</button>`;
export const head=title=>`<div class="d5-head" data-dls-original>${back()}<h1>${esc(title)}</h1></div>`;
export function fold(k,icon,label,host){
 const d=el('details','d5-fold',`<summary data-dls-original>${icon.startsWith('<')?icon:ico(icon)}<span>${esc(label)}</span>${arrow}</summary><div class="d5-inside"></div>`);
 d.dataset.fold=k;host.append(d);return d.lastElementChild;
}
export function paintLabels(root=document){
 const ui=words();
 for(const span of all('[data-d5-label]',root)){
  const k=span.dataset.d5Label;
  span.textContent=ui[k]||name(k);
 }
}
export function reveal(n){
 if(!n)return;
 for(let p=n;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 n.scrollIntoView({block:'start'});
}
export function ready(fn){
 const paint=()=>{if(document.documentElement.dataset.dlsLocaleState==='ready')fn()};
 document.addEventListener('dls:localechange',()=>queueMicrotask(fn));
 if(document.documentElement.dataset.dlsLocaleState==='ready')paint();
 else{
  const ob=new MutationObserver(()=>{if(document.documentElement.dataset.dlsLocaleState==='ready'){ob.disconnect();paint()}});
  ob.observe(document.documentElement,{attributes:true,attributeFilter:['data-dls-locale-state']});
 }
}

const localized=new Set('ru en ar es vi zh it pt de fr ja ko th tr id zh-hans'.split(' '));
export const heroLocale=id=>localized.has(id)?id:'ru';
