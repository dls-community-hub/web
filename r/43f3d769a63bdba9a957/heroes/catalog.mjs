import {fileCards,fileName,fileMatches,fileCard,inspectRecord} from './preview.mjs';
import {gearWords} from '../hub/copy.mjs';
import {compare,compareButton,talentHint} from './guide.mjs';
import {commit,isAwake,lockHint,awakening,shortcut,hasProgress,progressView,selectedEffect} from './progress.mjs';
import {$,all,db,tx,esc,art,ico,head,game,bdi,portrait,heroName,tag,matches,ordered,list,get,roster,base,back,readLevel,supported,record,keep,options,popup,remember,state,navigate,hub} from './shared.mjs';
const catalog=$('#catalog'),native=$('#catalog-body');
let box,current,selected,expanded=false;
// File-only cards are visible in the catalog but have no ownership or calculation data.
const additions=fileCards.filter(card=>!get(card.id));
const catalogHero=id=>get(id)||additions.find(h=>h.id===Number(id));
const details=()=>catalog.classList.contains('hx-details');
const grid=()=>box?.querySelector('.hx-grid');
const filters=()=>({q:$('[data-query]',box)?.value??state().q??'',kind:$('[data-kind]',box)?.value??state().kind??'',role:$('[data-role-filter]',box)?.value??state().role??'',only:state().only||false});
function checkpoint(){
 clearTimeout(scrollSave);
 const p={...filters(),id:current?.id,offset:grid()?.scrollTop??state().offset??0,y:scrollY,filters:!!state().filters};
 remember(p);return p;
}
const next=(url,other={})=>{const old=checkpoint();navigate(url,{...old,y:0,parent:location.hash,...other})};
const squadLink=()=>`<button type="button" data-act="squad" class="hx-cta">${ico('squad')}${esc(tx().squad)}</button>`;
function card(h){
 const d=db.heroes[h.id],profile=record(h),t=tx();
 const stars=Number(profile.stars)||0,lv=Number(profile.level)||0;
 return `<div class="hx-scene ${d.full?'hx-full':''}">
  <div class="hx-portrait">${art(d.full,"hx-bg-image")}${art(d.face,"hx-figure")}</div><div class="hx-id">
  <div class="hx-roles">${h.tags.map(id=>`<button type="button" data-act="roles" aria-label="${esc(tag(id))}" title="${esc(tag(id))}">${art(db.tags[id].icon)}</button>`).join('')}</div>
  <h2>${heroName(h).split(' · ').map((part,i)=>i?`<small>${bdi(part)}</small>`:bdi(part)).join('')}</h2>
  <button type="button" class="hx-stars" data-act="profile" aria-label="${esc(t.stars)} · ${stars||esc(t.unknown)}"><span dir="ltr">${'★'.repeat(stars)}<i>${'☆'.repeat(6-stars)}</i></span></button>
  <button type="button" class="hx-level" data-act="profile"><small>${esc(t.level)}</small><b>${lv||'—'}</b></button></div>
  <div class="hx-double"><button type="button" data-act="skills">${ico('skills')}${esc(t.skills)}</button>
  ${h.tags.some(b=>db.branches[b])?`<button type="button" data-act="talents">${ico('talents')}${esc(t.talents)}</button>`:''}</div>
 </div>
 <button type="button" class="hx-bar hx-equipment" data-act="equipment">${art('eq0')}${esc(gearWords(hub.id).title)}<i class="hx-arrow"></i></button>
 ${shortcut(h)}${compareButton(h)}
 <div class="hx-legend">${h.tags.map(id=>bdi(tag(id))).join(' · ')}</div>
 ${[...d.slots,d.center].some(id=>id&&!supported(h,id))?`<p class="hx-receipt" data-extra-skills>${esc(t.excluded)}</p>`:''}
 ${squadLink()}<button type="button" data-act="owned" class="hx-bar">${ico('heroes')}${esc(t.owned)}<span class="hx-arrow"></span></button>
 <button type="button" data-act="detail" class="hx-bar" aria-expanded="${details()}">${esc(t.details)}<span class="hx-arrow"></span></button>`;
}
// A filtered first match is the displayed hero, including when no portrait was tapped.
// Replace this entry only. Keep input focus, the parent's back link and the grid state.
function linkSelection(){
 const href=current?base+'/'+current.id:base;
 if(location.hash===href)return;
 box.dataset.shownPath=href;
 const stateNow=history.state||{};
 const {dlsCatalogTarget,...entry}=stateNow;
 history.replaceState({...entry,hx:{...state(),...filters(),id:current?.id,details:false,offset:0,syncTools:true}},'',href);
}
// One button per hero in this tab. Reuse it only for the same portrait URL.
// Do not keep the detached grid or its controls alive between visits.
const portraits=new Map();
let faces,scrollSave;
// A tap may need a larger asset than the grid. Keep the correct face in
// the card while that request runs. A late load only affects its own node.
function previewFace(h){
 const thumb=portraits.get(h.id)?.button.querySelector('img');
 const full=box?.querySelector('.hx-current .hx-portrait .hx-figure:last-child');
 if(!thumb?.naturalWidth||!full||(full.complete&&full.naturalWidth))return;
 if(full.previousElementSibling?.classList.contains('hx-preview-face'))return;
 const preview=thumb.cloneNode();
 preview.className='hx-figure hx-preview-face';
 full.before(preview);
 if(full.decode)full.decode().then(()=>preview.remove(),()=>{});
 else full.addEventListener('load',()=>preview.remove(),{once:true});
}
function faceButton(h,active,owned){
 const file=h.reference?null:db.heroes[h.id].face+'.webp';
 const url=h.reference?h.portrait:'/web/r/43f3d769a63bdba9a957/heroes/grid/'+file;
 let item=portraits.get(h.id);
 if(item?.url!==url){
  const button=document.createElement('button');
  button.type='button';button.className='hx-face';button.dataset.hid=h.id;
  if(h.reference)button.dataset.reference='';
  const img=document.createElement('img');
  img.className='hx-avatar';img.alt='';img.draggable=false;
  img.dataset.face=url;
  // Small grid assets only. Keep both the button and its loaded image alive.
  img.decoding='sync';
  img.onload=()=>{
   button.classList.add('hx-ready');
   if(current?.id===h.id&&button.isConnected)previewFace(h);
  };
  img.onerror=()=>{
   img.onerror=null;
   img.src=h.reference?h.thumbnail:'/web/r/43f3d769a63bdba9a957/heroes/art/'+file;
  };
  button.append(img);
  item={button,url};portraits.set(h.id,item);
 }
 const {button}=item;
 button.title=h.reference?fileName(h):heroName(h);button.setAttribute('aria-label',button.title);
 button.setAttribute('aria-pressed',String(active));
 const badge=button.querySelector('i');
 if(owned&&!badge)button.insertAdjacentHTML('beforeend','<i>★</i>');
 if(!owned)badge?.remove();
 return button;
}
function showFace(img,visible=false){
 const url=img.dataset.face;
 if(!url)return;
 img.fetchPriority=visible?'high':'auto';
 img.src=url;delete img.dataset.face;
 // Ask for decoding before the row comes on screen. Nothing waits for this.
 img.decode?.().catch(()=>{});
}
function observeFaces(el){
 faces?.disconnect();
 const pending=el.querySelectorAll('[data-face]');
 if(!pending.length)return;
 // The grid has four columns and two visible rows. On restored routes use
 // the actual scroll offset, including a partially visible third row.
 const first=el.querySelector('.hx-face'),pitch=first.offsetHeight+parseFloat(getComputedStyle(el).rowGap);
 const start=pitch?4*Math.max(0,Math.floor((el.scrollTop-6)/pitch)):0;
 const end=pitch?4*Math.ceil((el.scrollTop+el.clientHeight-12)/pitch):8;
 // Keep three rows in reach in each direction, even on wide devices.
 const ahead=Math.round((pitch||80)*3);
 for(let i=start;i<Math.max(end,start+8)&&i<el.children.length;i++){
  const img=el.children[i].querySelector('[data-face]');
  if(img)showFace(img,true);
 }
 if(!window.IntersectionObserver){
  const near=()=>{
   const y=el.getBoundingClientRect();
   for(const img of el.querySelectorAll('[data-face]')){
    const r=img.getBoundingClientRect();
    if(r.top<y.bottom+ahead&&r.bottom>y.top-ahead)showFace(img);
   }
  };
  near();el.addEventListener('scroll',near,{passive:true});
  faces={disconnect:()=>el.removeEventListener('scroll',near)};
  return;
 }
 faces=new IntersectionObserver((entries,observer)=>{
  if(observer!==faces)return;
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting||!el.contains(target))continue;
   showFace(target);observer.unobserve(target);
  }
 },{root:el,rootMargin:ahead+'px 0px'});
 for(const img of pending)if(img.dataset.face)faces.observe(img);
}

// Chromium limits same-document navigations. A history write per scroll
// frame can exhaust that budget and silently drop the next hero selection.
// checkpoint() still captures the live position before opening a hero or a subview.
function scheduleOffset(el){
 clearTimeout(scrollSave);
 const path=location.hash;
 scrollSave=setTimeout(()=>{
  if(!el.isConnected||catalog.hidden||grid()!==el||location.hash!==path||!path.startsWith(base))return;
  if(el.scrollTop!==(state().offset??0))remember({offset:el.scrollTop});
 },160);
}

function picker(restore){
 const f=filters(),t=tx(),mine=roster();
 const pool=ordered();
 // Keep the regular first row and the original relative order. No unverified role or class.
 if(!f.only&&!f.kind&&!f.role)pool.splice(4,0,...additions);
 const rows=pool.filter(h=>h.reference?fileMatches(h,f.q):(!f.kind||h.classId===+f.kind)&&(!f.role||h.tags.includes(+f.role))&&(!f.only||mine.has(h.id))&&matches(h,f.q));
 const h=rows.find(x=>x.id===current?.id)||rows[0];
 current=h;
 const el=grid();
 const reset=`<button type="button" data-act="clear">${esc(t.reset)}</button>`;
 const buttons=rows.map(p=>faceButton(p,p.id===h.id,mine.has(p.id)));
 if(!buttons.length)el.innerHTML=`<div class="hx-no" role="status">${esc(t.empty)}${reset}</div>`;
 else if(buttons.length!==el.children.length||buttons.some((b,i)=>el.children[i]!==b))el.replaceChildren(...buttons);
 if(restore)restore();else el.scrollTop=0;
 observeFaces(el);
 el.setAttribute('aria-label',t.heroes+' · '+rows.length);
 $('.hx-current',box).innerHTML=h?.reference?fileCard(h.reference):h?card(h):`<button type="button" data-act="owned" class="hx-bar">${ico('heroes')}${esc(t.owned)}</button>`;
 if(h&&!h.reference)previewFace(h);
 $('[data-act=only]',box).setAttribute('aria-pressed',String(f.only));
 $('[data-act=filter]',box).classList.toggle('has',!!(f.kind||f.role));
 $('.hx-found',box).textContent=rows.length+' / '+(list.length+additions.length);
}
function drawCatalog(h){
 const t=tx(),s=state();
 const select=(k,caption,ids,value)=>`<label>${esc(caption)}<select data-${k}>${options(['',...ids],value,i=>i===202?hub.text("Сбор ресурсов"):i?tag(i):t.all)}</select></label>`;
 const types=[...new Set(list.map(x=>x.classId))].sort(),roles=[...new Set(list.flatMap(x=>x.tags).filter(i=>i>=200))].sort();
 const keepGrid=grid()&&box.dataset.locale===hub.id&&
  filters().q===(s.q||'')&&filters().kind===(s.kind||'')&&filters().role===(s.role||'')&&
  !$('.hx-filters',box).hidden===!!s.filters;
 if(!keepGrid)box.innerHTML=head('heroes')+`<div class="hx-find">
 <label>${ico('search')}<input data-query type="search" autocomplete="off" placeholder="${esc(t.search)}" value="${esc(s.q)}" aria-label="${esc(t.search)}"></label>
 <button type="button" data-act="filter" aria-expanded="${!!s.filters}"><span>${esc(t.filters)}</span>${ico('filters')}</button>
 <button data-act="only" type="button" aria-label="${esc(t.from)}" title="${esc(t.from)}">★</button></div>
 <div class="hx-filters" ${s.filters?'':'hidden'}>${select('kind',t.special,types,s.kind)}${select('role-filter',t.tree,roles,s.role)}
 <div class="hx-found"></div><button type="button" data-act="clear">${esc(t.reset)}</button></div>
 <div class="hx-grid" role="group"></div><div class="hx-current"></div>`;
 current=h||catalogHero(s.id);
 const el=grid();
 const restore=()=>{
  if(!el.isConnected)return;
  if(s.offset!=null)el.scrollTop=s.offset;
  else if(h){
   const node=$('[aria-pressed=true]',el);
   if(node)el.scrollTop=node.offsetTop-6;
  }
 };
 picker(restore);
 el.onscroll=()=>scheduleOffset(el);
 const refresh=()=>{
  catalog.classList.remove('hx-details');
  remember({...filters(),offset:0,details:false});
  picker();linkSelection();el.scrollTop=0;remember({id:current?.id});
 };
 $('[data-query]',box).oninput=refresh;
 for(const el of all('.hx-filters select',box))el.onchange=refresh;
}
function equipment(h){
 const gear=gearWords(hub.id);
 box.innerHTML=head('equipment',gear.title,art('eq0','hx-icon'))+`
  <section class="he-panel">
   <h2>${portrait(h)}${bdi(heroName(h))}</h2>
   <p>${esc(gear.note)}</p>
   <div class="he-slots">${window.heroItemDirectory.map((path,index)=>`
    <button type="button" data-gear="${index+1}">
     ${art('eq'+(index+1))}<span>${esc(gear.items[index])}</span><i class="hx-arrow"></i>
    </button>`).join('')}</div>
  </section>`;
}
function edit(h){
 const t=tx(),item=record(h),r=window.DLS.roster,stars=r.heroStars[h.quality];
 const nums=Array.from({length:r.heroXp[h.quality].length},(_,i)=>i+1);
 popup(`<h2>${bdi(heroName(h))}</h2><form class="hx-profile">
 <label>${esc(t.heroLevel)}<select name="level">${options(['',...nums],item.level,n=>n||t.unknown)}</select></label>
 <label>${esc(t.stars)}<select name="stars">${options(['',...stars.map(d=>d.stars)],item.stars,n=>n?'★'.repeat(n):t.unknown)}</select></label>
 <p role="status">${esc(t.local)}</p><button class="hx-cta" type="submit">${esc(t.save)}</button></form>`,d=>{
  const form=$('form',d);
  form.onsubmit=e=>{
   e.preventDefault();const level=+form.elements.level.value,count=+form.elements.stars.value;
   const minimum=stars.find(i=>i.stars===count)?.level||0;
   if(level&&count&&level<minimum){$('[role=status]',d).textContent=t.heroLevel+' ≥ '+minimum;return}
   if(!keep(h,{level,stars:count})){$('[role=status]',d).textContent=t.unknown;return}
   const scroll=grid().scrollTop;picker();grid().scrollTop=scroll;d.close();
  };
 });
}
function drawSkills(h){
 const data=db.heroes[h.id],t=tx(),card=roster().get(h.id);
 const slots=data.center?[...data.slots,data.center]:data.slots;
 const id=selected=slots.includes(selected)?selected:slots[0];
 const center=id===data.center,skill=db.skills[id],level=readLevel(h,id,card),active=level||1;
 const title=game(skill.name);
 const button=(n,i)=>{
  const meta=db.skills[n],v=readLevel(h,n,card);
  return `<button type="button" class="hx-skill hx-s${i+1}" data-skill-id="${n}" aria-label="${esc(game(meta.name))} · ${v||esc(t.unknown)}" aria-pressed="${id===n}" data-known="${!!v}">
   ${art(meta.art)}${i!==4?`<b dir="ltr">${v||'—'}/${meta.text.length}</b>`:''}</button>`;
 };
 const lead=id===data.slots[0]?t.rage:center?t.awake:t.passive;
 const locked=!center&&isAwake(h);
 const toggler=center?awakening(h,level):
 `<div class="hx-step"><span>${esc(t.mine)}</span><button type="button" data-act="minus" ${level&&!locked?'':'disabled'} aria-label="−">−</button>
 <output>${level||'—'}</output><button type="button" data-act="plus" ${locked||level===skill.text.length?'disabled':''} aria-label="+">+</button></div>`;
 const enhanced=selectedEffect(h,id),description=enhanced||game(skill.text[active-1]);
 const rows=h.skills.find(slot=>slot.id===id)?.levels.filter(row=>row.row===id&&row.level===active&&!row.enhanced&&(!row.context||row.context==='battle'));
 const partial=!enhanced&&(rows?.length!==1||!rows[0].text||rows[0].incomplete||!description);
 box.innerHTML=head('skills')+`<div class="hx-stage">
 <div class="hx-bg">${art(data.full,"hx-bg-image")}${art(data.face,"hx-figure")}</div>
 <svg viewBox="0 0 400 475" preserveAspectRatio="none" aria-hidden="true"><path d="M65 98L200 250L337 94M65 378L200 250L332 378"/></svg>
 ${slots.map(button).join('')}</div>
 <div class="hx-panel"><div class="hx-which">${art(skill.art)}<div><h2>${bdi(title)}</h2><div class="hx-kind"><i></i>${esc(lead)}</div></div></div>
 ${toggler}${locked?`<div class="hx-help">${esc(lockHint(h))}</div>`:''}<div class="hx-receipt" role="status" aria-live="polite">${bdi(heroName(h))} · ${esc(supported(h,id)?t.local:t.excluded)}</div></div>
 ${shortcut(h)}${compareButton(h)}
 ${squadLink()}
 <div class="hx-desc"><h3>${level?esc(t.level)+' '+level:esc(t.view)}${enhanced?' · ✓ '+esc(t.breaks):''}</h3><p>${bdi(description)}</p>${partial?`<small data-incomplete="${id}">${esc(t.incomplete)} · ${id}</small>`:''}</div>
 <button type="button" class="hx-bar" data-act="detail">${esc(t.details)}<span class="hx-arrow"></span></button>`;
 const check=$('[data-awake]',box);
 if(check)check.onchange=()=>increment(h,Number(check.checked));
}
function increment(h,value){
 const t=tx(),y=scrollY;
 try{
  const ok=commit(h,selected,value);
  drawSkills(h);
  $('.hx-receipt',box).textContent=(ok?'✓ '+t.saved:t.unknown)+' · '+(supported(h,selected)?t.local:t.excluded);
  window.scrollTo(0,y);
 }catch{$('.hx-receipt',box).textContent=t.unknown}
}
const paint=color=>`style="--glow:var(--${color})"`;
const colors=['sun','red','ice'];
function chart(tagId,picked){
 const nodes=db.branches[tagId],layers=[],coords=new Map();
 for(const n of nodes){
  const depth=n.front.length?1+Math.max(...n.front.map(k=>coords.get(k).depth)):0;
  coords.set(n.id,{depth,n});(layers[depth]??=[]).push(n);
 }
 for(const layer of layers){
  const pos=n=>n.front.reduce((sum,k)=>sum+coords.get(k).x,0)/(n.front.length||1);
  layer.sort((a,b)=>pos(a)-pos(b)||a.id-b.id).forEach((n,j)=>Object.assign(coords.get(n.id),{x:100*(j+0.5)/layer.length,y:(layers.length-1-coords.get(n.id).depth)*68+32}));
 }
 const height=layers.length*68;
 return `<div class="hx-graph" style="height:${height}px"><svg width="100%" height="100%" aria-hidden="true">${nodes.map(n=>{
  const to=coords.get(n.id);
  return n.front.map(f=>`<line x1="${coords.get(f).x}%" y1="${coords.get(f).y}" x2="${to.x}%" y2="${to.y}" data-edge="${f}-${n.id}"/>`).join('')
 }).join('')}</svg>${nodes.map(n=>`<button type="button" style="left:${coords.get(n.id).x}%;top:${coords.get(n.id).y}px" title="${esc(game(n.name))}" data-point="${n.id}" aria-label="${esc(game(n.name))}" aria-pressed="${n.id===picked}">${art(n.art)||n.no}</button>`).join('')}</div>`;
}
function drawTalent(h){
 const t=tx(),tags=h.tags.filter(k=>db.branches[k]?.length);
 const id=tags.includes(state().branch)?state().branch:tags[1]||tags[0];
 // A shortcut to one illustrated, verified talent per branch. Only the full
 // per-branch diagram encodes prerequisites and uses the source edge list.
 const featured=k=>db.branches[k].find(n=>n.art)||db.branches[k][0];
 const nodes=db.branches[id],node=nodes.find(n=>n.id===state().point)||featured(id),c=colors[tags.indexOf(id)];
 const detail=expanded?`<div class="hx-branches">${tags.map((k,i)=>`<button type="button" data-branch="${k}" ${paint(colors[i])} aria-pressed="${k===id}">${bdi(tag(k))}</button>`).join('')}</div>
 ${chart(id,node.id)}
 <div class="hx-panel hx-facts"><h2>${bdi(game(node.name))}</h2>${talentHint(id,node)}
 ${node.front.length?`<div class="hx-parents">${node.front.map(n=>`<button type="button" data-point="${n}">← ${bdi(game(nodes.find(item=>item.id===n).name))}</button>`).join('')}</div>`:''}
 ${node.effects.map((arr,i)=>`<div><strong>${i+1}</strong><span>${arr.map(x=>bdi(game(x))).join('<br>')}</span></div>`).join('')}</div>`:
 `<div class="hx-tree">
 <svg viewBox="0 0 400 500" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="200" cy="270" rx="142" ry="169"/>
 <path d="M200 428 126 364 96 285 63 149" stroke="var(--sun)"/><path d="M200 428V70" stroke="var(--red)"/><path d="M200 428 274 364 304 285 337 149" stroke="var(--ice)"/></svg>
 ${tags.map((k,i)=>`<button type="button" class="hx-orb hx-branch${i}" ${paint(colors[i])} data-branch="${k}" aria-label="${esc(tag(k))}" aria-pressed="${k===id}">${art(db.tags[k].icon)}</button><button type="button" class="hx-orb hx-preview hx-preview${i}" ${paint(colors[i])} data-branch="${k}" data-highlight="${featured(k).id}" aria-label="${esc(game(featured(k).name))}" aria-pressed="${k===id&&featured(k).id===node.id}">${art(featured(k).art)||featured(k).no}</button><span class="hx-tag hx-tag${i}">${bdi(tag(k))}</span>`).join('')}
 <div class="hx-orb hx-orig">${portrait(h)}</div></div>
 <div class="hx-panel hx-branch-pick" ${paint(c)}><div class="hx-which"><span class="hx-orb">${art(node.art||db.tags[id].icon)}</span><h2><small>${bdi(tag(id))}</small>${bdi(game(node.name))}</h2></div>
 ${talentHint(id,node)}<button class="hx-bar" type="button" data-act="expand">${ico('eye')}${esc(t.view)}</button></div>`;
 box.innerHTML=head('talents')+`<div class="hx-tal" ${paint(c)}>${detail}</div>`;
}
function choose(h){
 const old=checkpoint();
 navigate(base+'/'+h.id,{...old,id:h.id,y:0,parent:state().parent||location.hash},!!location.hash.match(/^#catalog\/heroes\/\d+/)&&!!state().parent);
}
function act(e){
 const btn=e.target.closest('button');if(!btn)return;
 const d=btn.dataset,h=current,action=d.act;
 if(d.levelRef||btn.hasAttribute('data-source-ref')){inspectRecord(btn);return}
 if(d.gear){
  const path=window.heroItemDirectory[Number(d.gear)-1];
  // The slot picker is a transient step. Back from the directory restores
  // the original card including its filter, grid offset and page scroll.
  if(path){
   const entry=state().parent;
   if(!entry)history.replaceState({hx:{id:h.id}},'',base+'/'+h.id);
   navigate(path,{parent:entry||base+'/'+h.id,fromGear:h.id,returnTitle:tx().back+" · "+heroName(h)},!!entry);
  }
  return;
 }
 if(d.hid){choose(catalogHero(d.hid));return}
 if(d.skillId){selected=+d.skillId;remember({chosen:selected});drawSkills(h);$('.hx-panel',box).scrollIntoView({block:'nearest'});return}
 if(d.branch){remember({branch:+d.branch,point:+d.highlight||0});drawTalent(h);return}
 if(d.point){remember({point:+d.point});drawTalent(h);$('.hx-facts',box).scrollIntoView({block:'nearest'});return}
 switch(action){
 case 'back':
  if(expanded){expanded=false;remember({expanded:false});drawTalent(h);window.scrollTo(0,0);return}
  back($('.he-panel',box)?base+'/'+h.id:location.hash===base?'#catalog-menu':base);break;
 case 'profile':edit(h);break;
 case 'roles':{
  popup(`<h2>${bdi(heroName(h))}</h2>${h.tags.map(k=>`<div class="hx-term">${art(db.tags[k].icon)}${bdi(tag(k))}</div>`).join('')}`,()=>{});break;
 }
 case 'filter':{
  const panel=$('.hx-filters',box);panel.hidden=!panel.hidden;btn.setAttribute('aria-expanded',String(!panel.hidden));remember({filters:!panel.hidden});break;
 }
 case 'clear':case 'only':
  if(action==='clear'){$('[data-query]',box).value='';all('select',box).forEach(x=>x.value='')}
  remember({only:action==='only'&&!state().only,offset:0,details:false});catalog.classList.remove('hx-details');picker();linkSelection();grid().scrollTop=0;checkpoint();break;
 case 'equipment':case 'skills':case 'talents':next(base+'/'+h.id+'?panel='+action,{chosen:null,branch:null,expanded:false});break;
 case 'compare':compare(h);break;
 case 'progress':next(base+'/'+h.id+'?panel=progress');break;
 case 'minus':case 'plus':increment(h,readLevel(h,selected)+(action==='plus'?1:-1));break;
 case 'expand':expanded=true;remember({expanded:true});drawTalent(h);window.scrollTo(0,0);break;
 case 'squad':case 'owned':next('#hero-pair',{seed:action==='squad'?h.id:null,book:action==='owned'});break;
 case 'detail':
  // The original tools render on route events. Defer refreshing them until they
  // are opened, so a live filter never loses keyboard focus or adds history.
  if(state().syncTools&&!details()){
   const f=checkpoint();
   navigate(base+'/'+h.id,{...state(),...f,details:true,syncTools:false},true);return;
  }
  if(!location.hash.startsWith(base+'/'+h.id)){
   const f=checkpoint();navigate(base+'/'+h.id,{...f,parent:location.hash,details:true});return;
  }
  catalog.classList.toggle('hx-details');btn.setAttribute('aria-expanded',String(details()));
  remember({details:details()});if(details())native.scrollIntoView({block:'start'});break;
 }
}
// Retain the same selection and history for the legacy tools behind Details.
native.addEventListener('click',e=>{
 if(catalog.hidden||!details()||!current||!box?.isConnected)return;
 const button=e.target.closest('[data-pair-from-card],.return-to-heroes');
 if(!button)return;
 e.preventDefault();e.stopPropagation();
 if(button.matches('[data-pair-from-card]'))next('#hero-pair',{seed:current.id});
 else if(state().parent===base)history.back();
 else navigate(base,{...checkpoint(),y:0},true);
},true);
export function paintCatalog(){
 const [path,query]=location.hash.split('?'),params=new URLSearchParams(query);
 const h=get(path.split('/')[2]),s=state();
 // Catalog search serializes both integer IDs and quoted table keys as JSON.
 const paramId=key=>{try{return Number(JSON.parse(params.get(key)))}catch{return 0}};
 const deep=params.has('formationSkill')||params.has('anchor')||params.has('source')||params.has('fromDirectory');
 if(deep){clearCatalog();return}
 if(!box?.isConnected){box=document.createElement('div');box.dataset.dlsOriginal='';box.className='hx hx-book';native.before(box);box.onclick=act}
 catalog.classList.toggle('hx-details',!!s.details&&!!h);
 current=h;
 const mode=params.get('panel');
 if(mode==='equipment'||mode==='progress'||mode==='skills'||mode==='talents'||params.has('skill')||params.has('talent')){
  faces?.disconnect();faces=null;grid()?.replaceChildren();
 }
 expanded=false;
 if(h&&mode==='equipment'){
  equipment(h);
 }else if(h&&mode==='progress'&&hasProgress(h)){
  progressView(box,h,squadLink,compareButton(h));
 }else if(h&&(mode==='skills'||params.has('skill'))){
  selected=Number(s.chosen||paramId('skill'));drawSkills(h)
 }else if(h&&(mode==='talents'||params.has('talent'))&&h.tags.some(k=>db.branches[k])){
  if(params.has('talent')&&!s.branch)remember({branch:paramId('talent'),point:paramId('talentNode'),expanded:true});
  expanded=!!state().expanded;drawTalent(h)
 }else drawCatalog(h||catalogHero(path.split('/')[2]));
 const page=box,paintedPath=location.hash;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(catalog.hidden||!page.isConnected||box!==page||paintedPath!==location.hash)return;
  if(location.hash!==box.dataset.shownPath)return;
  if(s.details)native.scrollIntoView({block:'start'});else window.scrollTo(0,s.y||0);
 }));
}
export function clearCatalog(){clearTimeout(scrollSave);faces?.disconnect();faces=null;grid()?.replaceChildren();box?.remove();box=null;catalog.classList.remove('hx-details')}
