(() => {
 const app=document.querySelector('.app');
 const header=app?.querySelector('header');
 if(!header)return;
 const tg=window.Telegram?.WebApp;
 let native=Boolean(tg?.initData&&tg.BackButton&&(!tg.isVersionAtLeast||tg.isVersionAtLeast('6.1')));
 const fallback=document.createElement('button');
 fallback.id='dls-back';fallback.type='button';fallback.hidden=true;fallback.textContent='‹ Назад';
 header.after(fallback);
 const currentSection=()=>app.querySelector('[data-view]:not([hidden])')?.id||'home';
 const picker=()=>document.querySelector('#dls-picker[open]');
 const entryNavigation=window.navigation;
 const hubURL=location.origin+location.pathname+location.search;
 const stateKey='__dlsBack';
 const run=Date.now().toString(36)+Math.random().toString(36).slice(2);
 let depth=0,lastHash=location.hash;
 function mark(){
  if(entryNavigation?.currentEntry)return;
  const state=history.state,own=state?.[stateKey];
  if(own?.run===run)depth=own.depth;
  else if(location.hash!==lastHash)depth++;
  lastHash=location.hash;
  if(own?.run!==run)history.replaceState({...state,[stateKey]:{run,depth}},'');
 }
 function hasPrevious(){
  if(currentSection()==='home')return false;
  const index=entryNavigation?.currentEntry?.index;
  if(Number.isInteger(index)&&index>=0){
   const prev=entryNavigation.entries()[index-1];
   return Boolean(prev?.sameDocument&&prev.url?.split('#')[0]===hubURL);
  }
  return Boolean(depth>0||history.state?.dlsHeroDetail);
 }
 function parentAction(){
  const here=currentSection();
  if(here==='home')return null;
  const button=app.querySelector('[data-view]:not([hidden]) .return-to-heroes,[data-view]:not([hidden]) .return-to-decor,[data-view]:not([hidden]) #effect-extras-back');
  if(button)return ()=>button.click();
  return ()=>location.replace(here==='catalog-menu'||here==='search'||here==='editor'?'#home':'#catalog-menu');
 }
 function sync(){
  const allowed=Boolean(picker()||hasPrevious()||parentAction());
  fallback.hidden=native||!allowed;
  if(native)try{if(allowed)tg.BackButton.show();else tg.BackButton.hide()}
  catch{native=false;fallback.hidden=!allowed}
 }
 let pending=false;
 function back(){
  const modal=picker();
  if(modal){modal.close();sync();return true}
  if(document.querySelector('dialog[open]'))return false;
  if(pending)return false;
  if(hasPrevious()){pending=true;history.back();setTimeout(()=>{pending=false},400);return true}
  const action=parentAction();
  if(action){action();return true}
  return false;
 }
 mark();
 if(native)try{tg.BackButton.onClick(back)}catch{native=false}
 fallback.addEventListener('click',back);
 function moved(){pending=false;mark();sync()}
 window.addEventListener('popstate',moved);
 window.addEventListener('hashchange',moved);
 window.addEventListener('dls:catalog-route',moved);
 entryNavigation?.addEventListener('currententrychange',sync);
 const observer=new MutationObserver(sync);
 for(const el of app.querySelectorAll('[data-view]'))observer.observe(el,{attributes:true,attributeFilter:['hidden']});
 const observePicker=()=>{const el=document.querySelector('#dls-picker');if(el){observer.observe(el,{attributes:true,attributeFilter:['open']});sync()}};
 observePicker();
 document.addEventListener('DOMContentLoaded',observePicker,{once:true});
 sync();
 let touch=null;
 const disallowed=e=>{
  if(!(e instanceof Element))return true;
  if(e.closest('input,textarea,select,[contenteditable],[data-order-id],dialog:not(#dls-picker)'))return true;
  for(let x=e;x&&x!==document.body;x=x.parentElement){
   if(x.scrollWidth>x.clientWidth+4&&/(auto|scroll)/.test(getComputedStyle(x).overflowX))return true;
  }
  return false;
 };
 document.addEventListener('touchstart',e=>{
  touch=null;
  if(native||e.touches.length!==1||disallowed(e.target)||!(picker()||hasPrevious()||parentAction()))return;
  const t=e.touches[0];
  if(t.clientX<14||t.clientX>48)return;
  touch={x:t.clientX,y:t.clientY,id:t.identifier,at:performance.now(),locked:false,screen:currentSection()};
 },{passive:true});
 document.addEventListener('touchmove',e=>{
  if(!touch)return;
  if(e.touches.length!==1){touch=null;return}
  const t=e.touches[0],dx=t.clientX-touch.x,dy=Math.abs(t.clientY-touch.y);
  if(t.identifier!==touch.id||dx< -10||(!touch.locked&&dy>12&&dx<dy*1.45)){touch=null;return}
  if(dx>14&&dx>dy*1.45)touch.locked=true;
  if(touch.locked&&e.cancelable)e.preventDefault();
 },{passive:false});
 document.addEventListener('touchend',e=>{
  if(!touch)return;
  const start=touch;touch=null;
  const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);
  if(!t||!start.locked||start.screen!==currentSection()||performance.now()-start.at>850)return;
  const dx=t.clientX-start.x,dy=Math.abs(t.clientY-start.y);
  if(dx>=84&&dx>=dy*1.7){if(e.cancelable)e.preventDefault();back()}
 },{passive:false});
 document.addEventListener('touchcancel',()=>{touch=null},{passive:true});
})();
