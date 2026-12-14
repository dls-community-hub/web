const el=id=>document.getElementById(id);
const localZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
const views = ['today', 'week', 'all', 'alliance'];
const buttons = Array.from(document.querySelectorAll('[data-view]'));
const search = el('event-search');
const zoneSelect = el('zone');
const previous = el('previous');
const next = el('next');
let view = 'week';
let selectedWeek = null;
let schedule;
let loadStatus = 'loading';
let attempt = 0;

function validWeek(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T12:00:00Z');
  const year = date.getUTCFullYear();
  return year >= 1 && year < 9999 && date.toISOString().slice(0, 10) === value ? value : null;
}

function restoreState() {
  const params = new URLSearchParams(location.search);
  const mode = params.get('view');
  view = views.includes(mode) ? mode : 'week';
  selectedWeek = validWeek(params.get('week') || '');
  search.value = params.get('q') || '';
  zoneSelect.value = params.get('zone') === 'UTC' ? 'UTC' : 'local';
}

function saveState() {
  const url = new URL(location.href);
  const fields = {
    view: view === 'week' ? '' : view,
    week: selectedWeek,
    q: search.value,
    zone: zoneSelect.value === 'UTC' ? 'UTC' : '',
  };
  for (const [key, value] of Object.entries(fields)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function changeState() {
  saveState();
  render();
}

function zone() {
  return zoneSelect.value === 'UTC' ? 'UTC' : localZone;
}
const dateLocale=()=>window.DLSLocale?.tag||'ru';
const dateFormat=(date,year)=>new Intl.DateTimeFormat(dateLocale(),{day:'numeric',month:'short',year,timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
const displayRange=()=>new Intl.DateTimeFormat(dateLocale(),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const dayTimestamp=x=>new Date(x+'T12:00:00Z');
const instantFormat=(date,zone)=>new Intl.DateTimeFormat(dateLocale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:zone}).format(new Date(date));
function element(tag,txt,cls){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e;}
function card(x,zone){
 const d=element('article','','card');const head=element('div','','meta');
 head.append(element('span',x.type,'type'),element('span',schedule.labelStatus(x.proof),'badge '+x.proof));
 const title=element('h3',x.title);title.dataset.dlsGameTitle='';
 d.append(head,title);
 if(x.start){
  const [a,b]=schedule.eventDays(x,zone);
  const str=x.start.length===10
   ? displayRange().formatRange(dayTimestamp(a),dayTimestamp(b))
   : instantFormat(x.start,zone)+' – '+instantFormat(Date.parse(x.end)-60_000,zone);
  d.append(element('p',str,'date'));
 }
 d.append(element('p',x.detail));
 if(x.thresholds){
  const details=element('details');details.append(element('summary','Пороги командных наград'));
  const nums=x.thresholds.map(n=>n.toLocaleString('ru')).join(' · ');
  details.append(element('p',nums+' очков'));
  d.append(details);
 }
 if(x.url){const a=element('a','Открыть страницу события','link');a.href=x.url;a.rel='noopener noreferrer';d.append(a);}
 return d;
}
function group(title,rows,zone,empty){
 const s=element('section');s.append(element('h2',title));
 if(!rows.length&&empty)s.append(element('p',empty,'hint'));
 else for(const x of rows)s.append(card(x,zone));
 return s;
}
function renderLoadStatus(region) {
 const notice = element('section', '', 'card calendar-status');
 if (loadStatus === 'error') {
  notice.append(element('h2', 'Не удалось загрузить события'),
    element('p', 'Проверь подключение и попробуй ещё раз.'));
  const retry = element('button', 'Повторить', 'link');
  retry.type = 'button';
  retry.addEventListener('click', loadSchedule);
  notice.append(retry);
 } else {
  notice.append(element('p', 'Загружаем события…'));
 }
 region.replaceChildren(notice);
}

async function loadSchedule() {
 loadStatus = 'loading';
 render();
 const url = new URL('./data.mjs', import.meta.url);
 if (attempt) url.searchParams.set('retry', Date.now() + '-' + attempt);
 attempt++;
 try {
  const data = await import(url.href);
  if (!Array.isArray(data.seed)) throw new TypeError('Calendar data is missing');
  schedule = data;
  loadStatus = 'ready';
 } catch {
  loadStatus = 'error';
 }
 render();
}

function render(){
 const region=el('results');
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.view===view));
 el('filters').hidden=view==='alliance';
 previous.hidden=next.hidden=view!=='week';
 previous.disabled=next.disabled=loadStatus!=='ready';
 region.setAttribute('aria-busy',String(view!=='alliance'&&loadStatus==='loading'));
 if(view==='alliance'){
  const d=element('section','','card');const a=element('a','Открыть кабинет альянса','link');a.href='https://t.me/DLS_HUBbot?startapp';a.target='_blank';a.rel='noopener noreferrer';a.append(' · Telegram ↗');
  d.append(element('h2','События моего альянса'),element('p','Сборы и ответы участников доступны в закрытом кабинете. Здесь личные данные не показываются.'),a);
  region.replaceChildren(d);return;
 }
 if(loadStatus!=='ready'){
  el('range').textContent=view==='all'?'Любая дата':view==='today'?'Сегодня':
   selectedWeek?'Неделя с '+dateFormat(selectedWeek,'numeric'):'Неделя';
  renderLoadStatus(region);return;
 }
 const timeZone=zone();
 const {addDays,dayKey,weekStart,selectEvents,seed}=schedule;
 const today=dayKey(Date.now(),timeZone);
 const currentWeek=weekStart(today);
 const first=selectedWeek?weekStart(selectedWeek):currentWeek;
 const last=addDays(first,6);
 if(view==='week'&&selectedWeek!==first){
  selectedWeek=first;
  saveState();
 }
 previous.disabled=first<=addDays(currentWeek,-52*7);
 next.disabled=first>=addDays(currentWeek,52*7);
 const rangeLabel=first.slice(0,4)===last.slice(0,4)
  ?dateFormat(first)+' – '+dateFormat(last)
  :dateFormat(first,'numeric')+' – '+dateFormat(last,'numeric');
 el('range').textContent=view==='week'?rangeLabel:view==='today'?dateFormat(today):'Любая дата';
 const r=selectEvents(seed,{view,day:view==='today'?today:first,zone:timeZone,query:search.value});
 const fragment=document.createDocumentFragment();
 const searching=Boolean(search.value.trim());
 const empty=!r.dated.length&&!r.otherDates.length&&!r.undated.length;
 if(searching&&empty){
  const clear=element('button','Сбросить поиск','link');clear.type='button';
  clear.addEventListener('click',()=>{search.value='';changeState();search.focus()});
  const message=group('По запросу ничего не найдено',[],timeZone,'Попробуй другое название.');
  message.append(clear);
  if(view!=='all'){
   const broader=element('button','Искать по всем датам','link');broader.type='button';
   broader.addEventListener('click',()=>{view='all';changeState();search.focus()});message.append(broader);
  }
  fragment.append(message);
 }else{
  const heading=view==='all'?'События с датами':view==='today'?'Сегодня':first===currentWeek?'На этой неделе':'Неделя '+rangeLabel;
  if(r.dated.length||!searching)fragment.append(group(heading,r.dated,timeZone,'В этот период нет событий с подтверждённой датой.'));
  if(r.otherDates.length)fragment.append(group('События вне выбранного периода',r.otherDates,timeZone));
  if(r.undated.length)fragment.append(group('Без подтверждённой даты',r.undated,timeZone));
 }
 region.replaceChildren(fragment);
}
for(const button of buttons)button.addEventListener('click',()=>{
 view=button.dataset.view;
 changeState();
});
zoneSelect.addEventListener('change',changeState);
search.addEventListener('input',changeState);
for(const [button,direction] of [[previous,-1],[next,1]]){
 button.addEventListener('click',()=>{
  if(button.disabled||!schedule)return;
  const start=selectedWeek||schedule.weekStart(schedule.dayKey(Date.now(),zone()));
  selectedWeek=schedule.addDays(start,direction*7);
  changeState();
 });
}
window.addEventListener('popstate',()=>{
 restoreState();
 render();
});
document.addEventListener('dls:localechange',render);
restoreState();
void loadSchedule();
