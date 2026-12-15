import {openReplacement,replacementButton} from './replacement.mjs';
import {fieldTitle,fieldGuide} from './guide.mjs';
import {badge} from './progress.mjs';
import {copy} from '../hub/copy.mjs';
// Thin input layer. RC3 owns the form, saved roster, explanations and every result.
import {$,all,db,tx,esc,ico,head,bdi,portrait,heroName,matches,ordered,get,roster,back,readLevel,supported,options,popup,state,hub,pair,owned,change} from './shared.mjs';
let type,mode,mine,whole;
const form=()=>$('[data-hp-type-form]',pair),result=()=>$('[data-hp-type-result]',pair);
const tab=k=>$('.tool-tabs [data-pair-mode='+k+']',pair)?.click();
const field=k=>form()?.elements.namedItem(k);
let box,panel='',last,levels;
const ids=()=>['anchor','0'].map(s=>+field(s+'-hero')?.value||0);
function read(){
 if(!form())return [{},{}];
 const [a,b]=ids();
 const items=[a,b].map((id,i)=>{
  const key=i?'0':'anchor';
  return {id,level:field(key+'-level')?.value||'1',awake:field(key+'-awake')?.checked||false};
 });
 return field('side').value==='assist'?items.reverse():items;
}
function set(a,b){
 if(!form())change(type);
 if([a,b].some(p=>p.id&&![...field('anchor-hero').options].some(x=>+x.value===p.id))&&!mine.checked){
  whole.checked=true;change(whole);
 }
 const reverse=!a.id&&b.id;
 field('side').value=reverse?'assist':'lead';
 (reverse?[b,a]:[a,b]).forEach((p,i)=>{
  const key=i?'0':'anchor';
  field(key+'-hero').value=p.id?String(p.id):'';
  if(!mine.checked){
   field(key+'-level').value=p.level||'1';
   field(key+'-awake').checked=!!p.awake;
  }
 });
 for(const i of [1,2])field(i+'-hero').value='';
 form().dispatchEvent(new Event('input'));
 $('[data-hp-suggest-note]',form()).textContent='';
}
function start(h){
 const saved=roster().has(h.id);
 mine.checked=saved;
 type.value=({101:'infantry',102:'cavalry',103:'ranged'})[h.classId]||type.value;
 whole.checked=false;
 change(type);set({id:h.id},{});
}
const levelText=h=>db.heroes[h.id].slots.map(id=>supported(h,id)?readLevel(h,id,levels.get(h.id))||'—':'·').join(' / ');
function savedOutside(hero){
 if(!hero)return '';
 const d=db.heroes[hero.id],local=[...d.slots,d.center].filter(id=>id&&!supported(hero,id));
 const ranks=local.filter(id=>id!==d.center||readLevel(hero,id)).map(id=>readLevel(hero,id));
 if(!ranks.some(Boolean))return '';
 return `<div class="hx-local"><b>${esc(heroName(hero))}</b> · ${esc(copy(hub.id).extraSaved)} <strong dir="ltr">${ranks.map(x=>x||'–').join(' / ')}</strong></div>`;
}
function face(entry,i){
 const t=tx(),hero=get(entry.id),label=i?t.buddy:t.leader;
 const marked=hero&&mine.checked;
 const caption=copy(hub.id).manualRank;
 return `<div class="hx-slot">
 <button type="button" data-slot="${i}" aria-label="${esc(label+' · '+(hero?heroName(hero):t.pick))}" aria-pressed="${!!hero}">
 <strong>${esc(label)}</strong><span class="hx-tile">${hero?portrait(hero):' <b>+</b>'+esc(t.pick)}</span></button>
 ${hero?`<div class="hx-slot-name">${bdi(heroName(hero))}</div>${marked?`<span class="hx-ranks" dir="ltr">${levelText(hero)}</span>${badge(hero)}`:
 `<label>${esc(caption)} <select data-rank="${i}" aria-label="${esc(label+' · '+caption)}">${options([1,2,3,4,5],entry.level)}</select></label>`}`:''}
 </div>`;
}
function choices(caption,key,source){
 const t=tx();
 return `<label>${esc(caption)}<select data-choice="${key}">${options([...source.options].map(o=>o.value),source.value,v=>t[v]||v)}</select></label>`;
}
function draw(){
 const t=tx(),[a,b]=read();
 levels=roster();
 const bar=(k,icon,title)=>`<button type="button" class="hx-bar" data-act="${k}" aria-expanded="${panel===k}">${ico(icon)}<span>${esc(title)}</span><i class="hx-arrow"></i></button>`;
 const config=panel==='combat'&&form()?`<div class="hx-config">${choices(t.troop,'type',type)}${choices(t.combat,'mode',mode)}${choices(t.metric,'metric',field('metric'))}</div>`:'';
 const own=panel==='owned'?`<div class="hx-config">
 <label class="hx-awake"><input type="checkbox" data-only-owned ${mine.checked?'checked':''}>${esc(hub.text('Только мои герои'))}</label>
 <button type="button" data-act="book">${esc(t.owned)} · ${levels.size}</button>
 <p class="hx-count">${esc(copy(hub.id).countHelp)}</p>
 <button type="button" data-act="auto">${esc(t.auto)}</button></div>`:'';
 box.innerHTML=head('squad')+`<div class="hx-slots">${face(a,0)}<button type="button" class="hx-swap" data-act="swap" aria-label="${esc(t.swap)}" ${a.id||b.id?'':'disabled'}>${ico('swap')}</button>${face(b,1)}</div>
 ${savedOutside(get(a.id))}${savedOutside(get(b.id))}
 ${replacementButton()}
 <button class="hx-bar hg-open" data-act="field" type="button" aria-haspopup="dialog">${ico('squad')}${esc(fieldTitle())}<i class="hx-arrow"></i></button>
 <div class="hx-actions">${bar('combat','battle',t.combat)}${config}${bar('owned','heroes',t.from)}${own}</div>
 <button type="button" class="hx-cta" data-act="show">${ico('heroes')}${esc(t.show)}</button>
 <p class="hx-message" role="status"></p>
 <button class="hx-extra" type="button" data-act="more" aria-expanded="${pair.classList.contains('hx-tools')}">${esc(t.manual)} <i class="hx-arrow"></i></button>`;
 box.dataset.locale=hub.id;
}
function select(i){
 const t=tx(),items=read(),existing=items[i];
 const avail=ordered().filter(h=>h.id!==items[1-i].id&&(!mine.checked||levels.has(h.id)));
 popup(`<h2>${esc(i?t.buddy:t.leader)}</h2><div class="hx-find"><label>${ico('search')}<input type="search" aria-label="${esc(t.search)}" placeholder="${esc(t.search)}"></label></div>
 <div class="hx-picks"></div>
 ${existing.id?`<button type="button" data-choose="0" class="hx-reset">${esc(t.reset)}</button>`:''}
 ${mine.checked?`<button type="button" class="hx-bar" data-add>${esc(t.owned)}<span class="hx-arrow"></span></button>`:''}`,d=>{
  const q=$('input',d);
  const show=()=>{
   $('.hx-picks',d).innerHTML=avail.filter(h=>matches(h,q.value)).map(h=>`<button type="button" data-choose="${h.id}" aria-pressed="${existing.id===h.id}">${portrait(h)}${bdi(heroName(h))}${mine.checked?`<small dir="ltr">${levelText(h)}</small>`:''}</button>`).join('')||`<p>${esc(t.empty)}</p>`;
  };
  q.oninput=show;show();
  d.addEventListener('click',e=>{
   if(e.target.closest('[data-add]')){d.close();openTools(true);return}
   const choice=e.target.closest('[data-choose]');if(!choice)return;
   items[i]={id:+choice.dataset.choose,level:existing.level,awake:existing.id===+choice.dataset.choose&&existing.awake};
   set(...items);d.close();draw();
  });
 });
}
function openTools(book){
 pair.classList.add('hx-tools');tab(book?'owned':'manual');
 owned.open=book;
 draw();
 (book?owned:$('.tool-tabs',pair)).scrollIntoView({block:'start'});
}
function submit(auto=false){
 if(!form())change(type);
 tab('owned');
 const [a,b]=read();
 if(auto||(!a.id&&!b.id)){
  if([...roster().values()].filter(card=>all('.hp-my-levels select',card).some(s=>+s.value)).length<2){openTools(true);return}
  $('[data-hp-my-auto]',pair).click();
 }else if(a.id&&b.id){
  form().requestSubmit();
 }else{
  $('[data-hp-suggest]',form()).click();
  const note=$('[data-hp-suggest-note]',form());
  if(result().hidden){$('.hx-message',box).textContent=note.textContent;return}
 }
 draw();
 if(!result().hidden)result().scrollIntoView({block:'start'});
}
function act(e){
 const button=e.target.closest('button');if(!button)return;
 const d=button.dataset,k=d.act;
 if(k==='back'){
  const ret=$('[data-dls-extension-return]',pair);
  if(!state().parent&&ret&&!ret.hidden)ret.click();else back('#home');
  return;
 }
 if(k==='replace'){
  if(!form())change(type);
  openReplacement(read().map(item=>item.id),field('metric').value);return;
 }
 if(k==='field'){
  const items=read();
  fieldGuide(items,h=>h.skills.length&&(!mine.checked||levels.has(h.id)),(id,slot)=>{
   items[slot]={id};
   type.value='ranged';change(type);
   mode.value='field';change(mode);
   set(...items);draw();
  });
  return;
 }
 if(k==='more'){
  if(pair.classList.contains('hx-tools')){
   pair.classList.remove('hx-tools');tab('owned');if(!form())change(type);
   draw();window.scrollTo(0,0);
  }else openTools(false);
  return;
 }
 if(k==='book'){openTools(true);return}
 if(k==='show'||k==='auto'){submit(k==='auto');return}
 if(!form())change(type);
 if(d.slot!=null){select(+d.slot);return}
 if(k==='swap')set(...read().reverse());
 if(k==='combat'||k==='owned')panel=panel===k?'':k;
 draw();
}
function update(e){
 const node=e.target,d=node.dataset,items=read();
 if(d.rank!=null){items[+d.rank].level=node.value;set(...items)}
 if(d.choice==='metric'){field('metric').value=node.value;field('metric').dispatchEvent(new Event('input',{bubbles:true}))}
 if(['mode','type'].includes(d.choice)){
  const el=d.choice==='type'?type:mode;el.value=node.value;change(el);set(...items);
 }
 if(d.onlyOwned!=null){
  mine.checked=node.checked;change(mine);
  set(...items.map(p=>mine.checked&&!roster().has(p.id)?{}:p));
 }
 draw();
}
pair.addEventListener('change',e=>{
 if(box?.isConnected&&!box.contains(e.target)&&!pair.hidden)queueMicrotask(()=>{if(box.isConnected)draw()});
});
pair.addEventListener('click',e=>{
 if(box?.isConnected&&e.target.closest('[data-hp-auto-details], [data-hp-type-demo], [data-hp-suggest], .hp-my-add button,.hp-my-card button, [data-hp-my-auto]'))queueMicrotask(()=>{if(box.isConnected)draw()});
 if(e.target.closest('[data-hp-fix-levels],[data-hp-open-owned]'))openTools(true);
 if(e.target.closest('[data-hp-go-manual]'))openTools(false);
});
export function paintPair(){
 type=$('#hp-troop-type');mode=$('#hp-battle-mode');mine=$('#hp-owned-only');whole=$('#hp-all-roster');
 if(!box?.isConnected){
  box=document.createElement('div');box.className='hx hx-duo';box.dataset.dlsOriginal='';
  pair.prepend(box);box.onclick=act;box.onchange=update;
  panel='';
  if(!form())change(type);
  form().parentElement.classList.add('hx-results');
  if(state().seed){tab('owned');start(get(state().seed))}
  if(state().book||!state().seed&&last==='book'){openTools(true);return}
 }
 draw();
}
export function clearPair(){
 if(!box?.isConnected)return;
 box.remove();pair.classList.remove('hx-tools');last=null;
}
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-hp-open-owned]'))return;
 last='book';if(box?.isConnected)openTools(true);
});
