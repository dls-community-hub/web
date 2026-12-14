(() => {
  const home=document.getElementById('home');
  if(!home||home.querySelector('[data-hub-share]'))return;
  const direct=location.origin+'/web/';
  const title='DLS Hub';
  // Telegram’s share URL only opens a recipient chooser, never sends a message itself.
  const telegramShare='https://t.me/share/url?'+new URLSearchParams({url:direct,text:title});
  const root=document.createElement('div');
  root.className='home-links dls-share-app';
  root.dataset.hubShare='';
  root.innerHTML='<button type="button" class="home-link dls-share-trigger"><span><strong>Поделиться приложением</strong><small>Отправить прямую ссылку на DLS Hub</small></span><span aria-hidden="true"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 10.5 15.5 6.5M8.5 13.5l7 4"/><circle cx="6" cy="12" r="2.7"/><circle cx="18" cy="5" r="2.7"/><circle cx="18" cy="19" r="2.7"/></svg></span></button><div data-hub-share-fallback hidden><label>Ссылка на приложение<input type="url" readonly inputmode="none" spellcheck="false"></label></div><p role="status" aria-live="polite"></p>';
  (home.querySelector('#dls-event-calendar-entry')||home).insertAdjacentElement(home.querySelector('#dls-event-calendar-entry')?'afterend':'beforeend',root);
  const button=root.querySelector('button');
  const status=root.querySelector('[role=status]');
  const fallback=root.querySelector('[data-hub-share-fallback]');
  const input=fallback.querySelector('input');
  input.value=direct;
  input.addEventListener('click',()=>input.select());
  let busy=false;
  button.addEventListener('click',async()=>{
    if(busy)return;
    busy=true;
    status.textContent='';
    fallback.hidden=true;
    try{
      const tg=window.Telegram?.WebApp;
      if(tg?.initData&&typeof tg.openTelegramLink==='function'){
        try{tg.openTelegramLink(telegramShare);return;}catch{}
      }
      if(typeof navigator.share==='function'){
        try{await navigator.share({title,url:direct});return;}
        catch(error){if(error?.name==='AbortError')return;}
      }
      if(typeof navigator.clipboard?.writeText==='function'){
        try{await navigator.clipboard.writeText(direct);status.textContent='Ссылка скопирована.';return;}catch{}
      }
      fallback.hidden=false;
      status.textContent='Скопируй выделенную ссылку.';
      input.focus({preventScroll:true});
      input.select();
    }finally{busy=false;}
  });
})();
