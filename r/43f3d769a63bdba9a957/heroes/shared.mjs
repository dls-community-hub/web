import {words} from './ui.mjs';

export const hub = window.DLSLocale;
export const $ = (s,node=document)=>node.querySelector(s);
export const all = (s,node=document)=>[...node.querySelectorAll(s)];
export const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const list=window.DLS.roster.heroes;
const nativeOrder=list.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru'));
export const get=id=>list.find(h=>h.id===Number(id));
export const pair=$('#hero-pair');
export let owned=$('#hp-my-heroes');
export function bindRoster(){owned=$('#hp-my-heroes');return owned.training}
export const tx=()=>words(hub);
export const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{M}\p{N}]/gu,'');
export const base='#catalog/heroes';
const table=path=>import('./'+path+'.mjs').then(m=>m.default);
import {heroLocale} from '../hub/ui.mjs';
const dicts=new Map();
export let db,lang,verified;
export async function load(){
 const requested=hub.id, key=heroLocale(requested);
 const [data,messages]=await Promise.all([db||table('index-data'),dicts.get(key)||table('game/'+key)]);
 dicts.set(key,messages);
 if(requested!==hub.id)return false;
 db=data;lang=messages;verified=key===requested;
 return true;
}
export function game(spec){
 const [k,...args]=Array.isArray(spec)?spec:[spec];
 const src=lang[k]||'';
 const phrase=src.replace(/\{(\d+)\}/g,(_,i)=>args[i-1]??'—');
 if(verified)return phrase;
 return hub.gameAlias(phrase)||hub.effectAlias(phrase)||phrase;
}
export function heroName(h){
 const suffix=h.name.split(' · ')[1];
 const rarity=['','Обычный','Редкий','Эпический','Легендарный'][h.quality];
 const translated=suffix&&(hub.gameAlias(suffix)||hub.alias(suffix)||(hub.id!=='ru'&&rarity&&hub.alias(rarity))||suffix);
 return game(db.heroes[h.id].name)+(suffix?' · '+translated:'');
}
export const art=(file,cls='')=>file?`<img class="${cls}" src="/web/r/43f3d769a63bdba9a957/heroes/art/${file}.webp" decoding="async" draggable="false" alt="">`:'';
export const bdi=s=>`<bdi dir="auto">${esc(s)}</bdi>`;
export const portrait=h=>art(db.heroes[h.id].face,'hx-avatar');
export function tag(id){return game(db.tags[id].name)}
export const change=el=>el.dispatchEvent(new Event('change',{bubbles:true}));
export const remember=patch=>history.replaceState({...history.state,hx:{...history.state?.hx,...patch}},'');
export const state=()=>history.state?.hx||{};
export function navigate(url,payload,replace=false) {
 const from=location.href;
 history[replace?'replaceState':'pushState']({hx:payload},'',url);
 window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:from,newURL:location.href}));
}
export function back(fallback=base){
 if(state().parent||history.state?.dlsFromSearch||history.state?.dlsCatalogParent!=null)history.back();
 else navigate(fallback,{},true);
}
export function matches(h,q){
 return !q||[heroName(h),h.name,h.nameEn].some(s=>normalize(s).includes(normalize(q)));
}
export function ordered(){
 return list.slice().sort((a,b)=>db.heroes[a.id].priority-db.heroes[b.id].priority||a.id-b.id);
}
// The editor is the authority for RC3's in-memory roster, including storage-disabled sessions.
export function roster(){
 const missing=new Set(all('.hp-my-add select option',owned).map(q=>Number(q.value)));
 const cards=all('.hp-my-list .hp-my-card',owned);
 return new Map(nativeOrder.filter(h=>!missing.has(h.id)).map((h,i)=>[h.id,cards[i]]));
}
export function ensure(h){
 let card=roster().get(h.id);
 if(card)return card;
 const select=$('.hp-my-add select',owned);
 select.value=String(h.id);
 if(!select.value)return;
 const y=scrollY;
 change(select);$('.hp-my-add button',owned).click();
 window.scrollTo(0,y);
 return roster().get(h.id);
}
const memo=new Map();
const metaKey=h=>'dls.hero.profile.v1.'+h.id;
export function record(h){
 if(memo.has(h.id))return memo.get(h.id);
 try{const v=JSON.parse(localStorage.getItem(metaKey(h)));if(v&&typeof v==='object'&&!Array.isArray(v))return v}catch{}
 return {};
}
export function keep(h,delta){
 const v={...record(h),...delta};
 memo.set(h.id,v);
 try{localStorage.setItem(metaKey(h),JSON.stringify(v));return true}catch{return false}
}
export const supported=(h,sid)=>h.skills.some(s=>s.id===sid);
function control(h,sid,card){
 if(!card)return null;
 if(db.heroes[h.id].center===sid)return $('input[type=checkbox]',card);
 const index=h.skills.filter(s=>!s.awakening&&s.levels.some(p=>!p.enhanced&&p.level>=1&&p.level<=5&&p.text)).findIndex(s=>s.id===sid);
 return all('.hp-my-levels select',card)[index];
}
export function readLevel(h,sid,card=roster().get(h.id)){
 if(!supported(h,sid))return Number(record(h)['s'+sid])||0;
 const field=control(h,sid,card);
 return field?.type==='checkbox'?Number(field.checked):Number(field?.value||0);
}
export function saveLevel(h,sid,n){
 if(!supported(h,sid))return keep(h,{['s'+sid]:n});
 const card=ensure(h),field=control(h,sid,card);
 if(!field)throw Error('No RC3 control');
 if(field.disabled)return false;
 if(field.type==='checkbox')field.checked=Boolean(n);
 else field.value=n?String(n):'';
 change(field);
 if(readLevel(h,sid)!==n)throw Error('Unsupported hero level');
 try{
  const item=JSON.parse(localStorage.getItem('dls-my-heroes-v1'))?.[h.id];
  return !!item&&(field.type==='checkbox'?Number(item.awake):Number(item.levels?.[sid]||0))===n;
 }catch{return false}
}
const shapes={
 heroes:'<circle cx="24" cy="12" r="7"/><circle cx="8" cy="18" r="5"/><circle cx="40" cy="18" r="5"/><path d="M13 38v-5a11 11 0 0 1 22 0v5zm-12-2v-4a8 8 0 0 1 12-7Q9 29 10 36zm46 0v-4a8 8 0 0 0-12-7q4 4 3 11z"/>',
 skills:'<path d="M3 45 18 14l-1 11L33 2l-5 16L45 5 32 24l11-4-20 13 5 1zm7-7 10-7 8-10-11 11z" fill-rule="evenodd"/>',
 talents:'<g fill="none" stroke="currentColor" stroke-width="3.3"><path d="m9 33 12-18m6 0 12 18"/><circle cx="8" cy="37" r="5"/><circle cx="24" cy="10" r="5"/><circle cx="40" cy="37" r="5"/></g>',
 squad:'<path d="m19 21 10-10q9-8 15 0 4 7-4 14l-7 6q-7 5-13 0m9-5L19 37q-9 8-15 0-4-7 4-14l7-6q7-5 13 0" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/>',
 eye:'<path d="M2 24Q23-6 46 24 23 54 2 24M17 24a7 7 0 1 0 14 0 7 7 0 1 0-14 0" fill-rule="evenodd"/>',
 battle:'<path d="m3 3 10 3 23 25 5-5 3 3-5 6 6 6-4 4-6-7-5 6-4-4 5-5L6 13zm42 0-10 3-10 11 6 6 11-10zM16 26l-5 5-5-5-3 3 5 6-6 6 4 4 6-7 5 6 4-4-5-5 6-5z"/>',
 swap:'<path d="M5 16h36l-9-9m9 9-9 8M43 32H7l9-8m-9 8 9 9" stroke="currentColor" fill="none" stroke-width="4" stroke-linejoin="round"/>',
 search:'<circle cx="19" cy="19" r="13" fill="none" stroke="currentColor" stroke-width="4"/><path d="m29 29 12 12" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
 filters:'<path d="M4 12h36M4 24h26M4 36h18" stroke="currentColor" stroke-width="4"/><path d="M40 18l6 8h-4v14h-4V26h-4z"/>'
};
export const ico=n=>`<svg viewBox="0 0 48 48" class="hx-icon" aria-hidden="true" fill="currentColor">${shapes[n]}</svg>`;
export function head(type,title,icon){
 const t=tx();
 return `<div class="hx-ribbon"><button data-act="back" aria-label="${esc(t.back)}" type="button"><img alt="" src="/web/beast-pair/beasts/back.webp"></button><strong dir="ltr">DLS HUB Heroes</strong></div>
 <h1 class="hx-title" data-screen="${type}">${icon||ico(type)}<span>${esc(title||t[type])}</span></h1>`;
}
export function options(values,picked,label=v=>v){
 return values.map(id=>`<option value="${esc(id)}" ${String(id)===String(picked)?'selected':''}>${esc(label(id))}</option>`).join('');
}
export function popup(content,events){
 const d=document.createElement('dialog'),t=tx();
 d.className='hx hx-dialog';d.dataset.dlsOriginal='';
 d.innerHTML=`<div class="hx-sheet"><button class="hx-close" data-close aria-label="${esc(t.close)}" type="button">×</button>${content}</div>`;
 document.body.append(d);
 $('[data-close]',d).onclick=()=>d.close();
 d.addEventListener('close',()=>d.remove(),{once:true});
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 d.showModal();events(d);
}
