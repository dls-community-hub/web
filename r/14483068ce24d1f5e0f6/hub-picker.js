(() => {
  const root = document.documentElement;
  const viewport = window.visualViewport;
  const virtualKeyboard = navigator.virtualKeyboard;
  const touch = matchMedia('(any-pointer: coarse)');
  const nav = document.querySelector('.app > .nav');
  const results = document.getElementById('hub-results');
  const resultActions = '#hub-results button, #decor-results button, #extras-list button, #results :is(a,button), #dls-picker .dp-option';
  let width = 0, restingHeight = 0, keyboardOpen = false, frame = 0;

  function isEditing() {
    const field = document.activeElement;
    if (!field?.getClientRects().length || field.matches(':disabled, [readonly], [inputmode="none"]')) return false;
    return field.isContentEditable || field.matches('textarea, input:is(:not([type]), [type="text"], [type="search"], [type="number"], [type="tel"], [type="url"], [type="email"], [type="password"])');
  }

  function update() {
    frame = 0;
    if (viewport && Math.abs(viewport.scale - 1) > 0.02) return;
    const top = Math.max(0, viewport?.offsetTop ?? 0);
    const telegram = window.Telegram?.WebApp;
    const telegramHeight = telegram?.initData && telegram.viewportHeight > 0 ? telegram.viewportHeight : Infinity;
    const keyboardRect = virtualKeyboard?.boundingRect;
    const overlays = keyboardRect?.height > 0 && keyboardRect.top > top;
    const bottom = Math.max(top, Math.min(top + (viewport?.height ?? innerHeight), innerHeight, telegramHeight,
      overlays ? keyboardRect.top : Infinity));
    const height = bottom - top;
    if (innerWidth !== width) {
      width = innerWidth;
      restingHeight = height;
    }
    const tracking = touch.matches && (isEditing() || keyboardOpen);
    if (!tracking || height > restingHeight) restingHeight = height;
    // A touch keyboard changes the visible geometry. Ordinary focus and browser chrome are not enough.
    keyboardOpen = tracking && (overlays || restingHeight - height >= 96);
    root.classList.toggle('dls-keyboard-open', keyboardOpen);
    root.style.setProperty('--dls-viewport-top', top + 'px');
    root.style.setProperty('--dls-viewport-height', height + 'px');
    root.style.setProperty('--dls-viewport-inset', (innerHeight - bottom) + 'px');
    if (results?.getClientRects().length && touch.matches) {
      const limit = keyboardOpen || !nav ? bottom : Math.min(bottom, nav.getBoundingClientRect().top);
      results.style.setProperty('--dls-results-height', Math.max(84, limit - results.getBoundingClientRect().top - 6) + 'px');
    }
  }

  function requestUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  for (const name of ['resize', 'scroll', 'hashchange', 'pageshow', 'dls:catalog-route']) {
    window.addEventListener(name, requestUpdate, { passive: true });
  }
  for (const name of ['resize', 'scroll']) viewport?.addEventListener(name, requestUpdate, { passive: true });
  virtualKeyboard?.addEventListener('geometrychange', requestUpdate);
  window.Telegram?.WebApp?.onEvent?.('viewportChanged', requestUpdate);
  touch.addEventListener('change', requestUpdate);
  document.addEventListener('focusin', requestUpdate);
  document.addEventListener('focusout', requestUpdate);
  document.addEventListener('mousedown', event => {
    // Keep the tapped result in place through click. Touch scrolling still starts normally.
    if (event.button === 0 && keyboardOpen && document.activeElement?.type === 'search' &&
        event.target.closest(resultActions)) event.preventDefault();
  }, true);
  if (results) {
    const observer = new ResizeObserver(requestUpdate);
    for (const part of document.querySelectorAll('.hub-search-controls, #hub-status')) observer.observe(part);
  }
  update();
})();

(() => {
  const sheet=document.createElement('dialog');
  if(typeof sheet.showModal!=='function')return;
  sheet.id='dls-picker';
  sheet.setAttribute('aria-labelledby','dls-picker-title');
  sheet.innerHTML='<div class="dp-shell"><header class="dp-head"><h2 id="dls-picker-title">Выберите вариант</h2><button class="dp-close" type="button" aria-label="Закрыть">×</button></header><div class="dp-find"><input type="search" aria-label="Поиск по вариантам" aria-controls="dls-picker-options" placeholder="Найти в списке" autocomplete="off"></div><div class="dp-items" id="dls-picker-options"></div></div>';
  const title=sheet.querySelector('h2'), close=sheet.querySelector('.dp-close'), find=sheet.querySelector('.dp-find'), query=find.querySelector('input'), list=sheet.querySelector('.dp-items');
  document.body.append(sheet);
  const isSelect=x=>x instanceof HTMLSelectElement&&!x.multiple&&x.size<2&&!x.matches(':disabled')&&x.options.length>0;
  let current=null;
  const searches = new Map();
  const anonymousSearches = new WeakMap();
  const searchKey = s => {
    const name = s.id || (s.name && s.closest('label[id]')?.id);
    return name ? [s.closest('#catalog')?.dataset.moduleView, name].join('/') : null;
  };
  function rememberSearch() {
    if (!sheet.open || !current || find.hidden) return;
    const key = searchKey(current);
    const state = { query: query.value, scroll: list.scrollTop };
    if (key) searches.set(key, state);
    else anonymousSearches.set(current, state);
  }
  function revealOption(option) {
    if (!option) return;
    const box = list.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < box.top) list.scrollTop -= box.top - row.top;
    else if (row.bottom > box.bottom) list.scrollTop += row.bottom - box.bottom;
  }
  const clean=x=>String(x||'').replace(/\s+/g,' ').trim();
  const norm=x=>clean(x).toLocaleLowerCase().replace(/ё/g,'е');
  const troopTerms=x=>norm(x).replace(/(?:тир\s+|[тt]\s*)(\d+)/g,'t$1').split(' ').filter(Boolean);
  function labelOf(s){
    const explicit=s.getAttribute('aria-label')||s.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.textContent||'').join(' ');
    const label=s.labels?.[0];
    let fallback='';
    if(label){
      const copy=label.cloneNode(true);
      copy.querySelectorAll('select,input,button,.picker-selected').forEach(n=>n.remove());
      fallback=copy.textContent;
    }
    const shown=clean(explicit||fallback);
    return shown&&shown.length<90?shown:'Выберите вариант';
  }
  function render(){
    if(!current)return;
    const needle=norm(query.value);
    const mode=current.dataset.pickerSearch;
    const terms=mode==='troops'?troopTerms(needle):mode==='technology'?needle.split(/[^\p{L}\p{N}]+/u).filter(Boolean):null;
    const f=document.createDocumentFragment();
    let previous=null,count=0;
    for(const [i,o] of Array.from(current.options).entries()){
      const label=o.label;
      const group=o.parentElement.tagName==='OPTGROUP'?o.parentElement:null;
      const i18n=window.DLSLocale, original=i18n?.originalOption(o);
      const haystack=norm([group?.label,label,original,i18n?.gameAlias(original)].filter(Boolean).join(' '));
      const matches=terms?terms.every(term=>haystack.includes(term)):haystack.includes(needle);
      if(o.hidden||group?.hidden||!matches)continue;
      if(group&&group!==previous){
        const g=document.createElement('div');g.className='dp-group';g.textContent=group.label;f.append(g);
      }
      previous=group;
      const b=document.createElement('button');b.type='button';b.className='dp-option';b.dataset.i=String(i);b.disabled=o.disabled||!!group?.disabled;
      if(i===current.selectedIndex)b.setAttribute('aria-current','true');
      const labelNode=document.createElement('span');labelNode.textContent=label;b.append(labelNode);f.append(b);count++;
    }
    if(!count){
      const empty=document.createElement('p');empty.className='dp-empty';empty.setAttribute('role','status');empty.textContent='Ничего не найдено';f.append(empty);
    }
    list.replaceChildren(f);
  }
  function open(s,keyboard){
    if(sheet.open)return;
    current=s;
    title.textContent=labelOf(s);
    find.hidden=!s.hasAttribute('data-picker-search')&&Array.from(s.options).filter(o=>!o.hidden&&!o.parentElement.hidden).length<8;
    query.placeholder=s.dataset.pickerSearch==='troops'?'Название, тип или тир':s.dataset.pickerSearch==='technology'?'Название технологии':'Найти в списке';
    const key=searchKey(s), saved=find.hidden||s.hasAttribute('data-dls-language')?null:key?searches.get(key):anonymousSearches.get(s);
    query.value=saved?.query??'';
    render();
    sheet.showModal();
    document.documentElement.classList.add('dp-open');
    const selected=list.querySelector('[aria-current=true]');
    if(saved)list.scrollTop=saved.scroll;
    else revealOption(selected);
    if(keyboard&&['troops','technology'].includes(s.dataset.pickerSearch))query.focus({preventScroll:true});
    else if(keyboard)(list.querySelector('[aria-current=true]:not(:disabled)')||list.querySelector('button:not(:disabled)')||close).focus({preventScroll:true});
    else close.focus({preventScroll:true});
  }
  const wrappedSelector=[
    '#cat-record', '#t6-add', '#beginner-hq', '#building-variant', '#unit-a', '#unit-b',
    '#arena-rewards select', '#recipe-label select', '#forge-label select',
    'select[name="hqVariant"]', 'select[data-gf="type"]',
    'select[name="scope"]', 'select[name="preset"]', 'select[name="technology"]',
  ].join(',');
  const selector=document.querySelector('link[href="/web/r/14483068ce24d1f5e0f6/hub-mobile.css"]')
    ?wrappedSelector:'#t6-add, #t6-progress select[name="technology"]';
  function reflect(s){
    const text=s?.nextElementSibling;
    if(!text?.classList.contains('picker-selected'))return;
    const value=s.selectedOptions[0]?.label || 'Выбери вариант';
    if(text.textContent!==value)text.textContent=value;
  }
  function wrapSelect(s){
    if(s.parentElement.classList.contains('picker-control')){reflect(s);return}
    const box=document.createElement('span'), text=document.createElement('span');
    box.className='picker-control';text.className='picker-selected';
    text.setAttribute('aria-hidden','true');
    s.before(box);box.append(s,text);reflect(s);
  }
  const enhance=node=>{
    if(!(node instanceof Element))return;
    if(node.matches(selector))wrapSelect(node);
    for(const select of node.querySelectorAll(selector))wrapSelect(select);
  };
  {
    enhance(document.body);
    const observer=new MutationObserver(records=>{
      for(const record of records){
        if(record.target instanceof HTMLSelectElement)reflect(record.target);
        if(record.target instanceof HTMLOptGroupElement)reflect(record.target.closest('select'));
        for(const node of record.addedNodes)enhance(node);
      }
    });
    observer.observe(document.body,{childList:true,subtree:true});
    document.addEventListener('change',event=>{if(event.target instanceof HTMLSelectElement)reflect(event.target)});
    document.addEventListener('input',event=>{if(event.target instanceof HTMLSelectElement)reflect(event.target)});
  }
  document.addEventListener('mousedown',e=>{
    if(e.button===0&&isSelect(e.target))e.preventDefault();
  },true);
  document.addEventListener('click',e=>{
    if(e.button!==0||!isSelect(e.target))return;
    e.preventDefault();
    open(e.target,e.detail===0);
  },true);
  document.addEventListener('keydown',e=>{
    if(!isSelect(e.target)||e.ctrlKey||e.metaKey||![' ','Enter','ArrowDown','ArrowUp','F4'].includes(e.key))return;
    e.preventDefault();
    open(e.target,true);
  },true);
  query.addEventListener('input',()=>{render();list.scrollTop=0;rememberSearch()});
  list.addEventListener('scroll',rememberSearch,{passive:true});
  close.addEventListener('click',()=>sheet.close());
  sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()});
  sheet.addEventListener('close',()=>{
    if(sheet.open)return;
    document.documentElement.classList.remove('dp-open');
    if(current?.isConnected&&!current.matches(':disabled'))current.focus({preventScroll:true});
    current=null;
  });
  list.addEventListener('click',e=>{
    const b=e.target.closest('button[data-i]');
    if(!b||!current||!isSelect(current))return;
    const i=Number(b.dataset.i), s=current,o=s.options[i];
    if(!o||o.disabled||(o.parentElement.tagName==='OPTGROUP'&&o.parentElement.disabled))return;
    rememberSearch();
    sheet.close();
    if(s.selectedIndex===i)return;
    s.selectedIndex=i;
    s.dispatchEvent(new Event('input',{bubbles:true,composed:true}));
    s.dispatchEvent(new Event('change',{bubbles:true}));
  });
  sheet.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&e.target===query&&['troops','technology'].includes(current?.dataset.pickerSearch)){
      e.preventDefault();
      sheet.close();
      return;
    }
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||e.target===query&&['Home','End'].includes(e.key))return;
    const items=Array.from(list.querySelectorAll('button:not(:disabled)'));
    if(!items.length)return;
    e.preventDefault();
    const i=items.indexOf(document.activeElement);
    const j=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?Math.min(i+1,items.length-1):i<0?items.length-1:Math.max(i-1,0);
    items[j].focus({preventScroll:true});
    revealOption(items[j]);
  });
})();
