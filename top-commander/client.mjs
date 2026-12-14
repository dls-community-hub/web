import {readUpgrade} from './hero-event.mjs';
import {commitDraft,loadDraft,onDraftChanged} from './draft-store.mjs';
import {phases} from './commander-data.mjs';
import {stockLabels,cleanDraft,summarize,max,staminaPerElixir} from './commander-model.mjs';
const backLink = document.querySelector('a.back');
const nav = window.navigation;
const currentEntry = nav?.currentEntry;
const previousEntry = currentEntry && nav.entries().findLast(entry =>
  entry.index < currentEntry.index && !entry.sameDocument
);
const previousUrl = previousEntry?.url && new URL(previousEntry.url);
const previousHub = previousUrl?.origin === location.origin && previousUrl.pathname === '/web/';
const referrer = document.referrer && new URL(document.referrer);
const fromHub = referrer?.origin === location.origin && referrer.pathname === '/web/';
const from = new URLSearchParams(location.search).get('from');

if (previousHub) {
  backLink.href = previousUrl.href;
} else if (!previousEntry && fromHub && history.length > 1) {
  if (from === 'home') backLink.href = '/web/#home';
  if (from === 'catalog') backLink.href = '/web/#catalog-menu';
}

let returning = false;
function returnToHub() {
  if (returning) return;
  returning = true;
  if (!previousHub) {
    location.assign(backLink.href);
    return;
  }

  const traversal = nav.traverseTo(previousEntry.key);
  void traversal.finished.catch(() => {});
  void traversal.committed.catch(() => location.assign(backLink.href));
}

backLink.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  returnToHub();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) returning = false;
});

const tg = window.Telegram?.WebApp;
if (tg?.initData && tg.BackButton) {
  tg.BackButton.onClick(returnToHub);
  tg.BackButton.show();
}

const f=document.querySelector('#planner');
const num=new Intl.NumberFormat('ru');const fmt=n=>num.format(n);
const mk=(tag,txt,attrs={})=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;Object.assign(el,attrs);return el};
const draftStatus = document.querySelector('#draft-status');
const draftAlert = document.querySelector('#draft-alert');
const loadSavedDraft = document.querySelector('#load-saved-draft');
const unsavedAlert = 'Черновик не сохранён';
const lostOnClose = 'Изменения видны в этой вкладке и пропадут при закрытии или обновлении.';
let revision;
let saveSequence = 0;
let hasUnsavedChanges = false;
let queuedDraft;
let saving = false;

function showDraftStatus(message, { alert = '', canReload = false } = {}) {
  if (draftStatus.textContent !== message) draftStatus.textContent = message;
  draftAlert.textContent = alert;
  draftAlert.hidden = !alert;
  loadSavedDraft.hidden = !canReload;
}

function showDraftConflict() {
  const nextStep = hasUnsavedChanges
    ? 'Текущий ввод остался в этой вкладке. Он пропадёт, если закрыть вкладку или загрузить сохранённый черновик.'
    : 'Загрузи сохранённый черновик, чтобы продолжить.';
  showDraftStatus('Другая вкладка изменила сохранённый черновик. ' + nextStep, {
    alert: hasUnsavedChanges ? unsavedAlert : 'Черновик изменён',
    canReload: true,
  });
}

async function flushDraftSaves() {
  if (saving) return;
  saving = true;
  try {
    while (queuedDraft) {
      const { draft, sequence } = queuedDraft;
      queuedDraft = undefined;
      try {
        if (revision === undefined) throw new Error('Draft was not loaded');
        const committed = await commitDraft(revision, draft);
        if (!committed) {
          queuedDraft = undefined;
          showDraftConflict();
          return;
        }
        revision = committed.revision;
        if (sequence === saveSequence) {
          hasUnsavedChanges = false;
          showDraftStatus('Черновик сохранён на этом устройстве.');
        }
      } catch {
        if (sequence === saveSequence) {
          showDraftStatus('Не удалось сохранить черновик. ' + lostOnClose, { alert: unsavedAlert });
        }
      }
    }
  } finally {
    saving = false;
  }
}

loadSavedDraft.addEventListener('click', () => location.reload());
onDraftChanged(changedRevision => {
  if (revision !== undefined && changedRevision > revision) showDraftConflict();
});

const initialInputs = new Set(['goal', 'hq'].filter(name => f.elements[name].value !== f.elements[name].defaultValue));
const rememberInput = event => initialInputs.add(event.target.name);
f.addEventListener('input', rememberInput);
let saved;
try {
  const current = await loadDraft();
  revision = current.revision;
  saved = current.draft;
  if (saved !== null) showDraftStatus('Открыт сохранённый черновик.');
} catch {
  showDraftStatus('Не удалось загрузить сохранённый черновик.');
}
f.removeEventListener('input', rememberInput);
const d=cleanDraft(saved);
if (!initialInputs.has('goal')) f.elements.goal.value=d.goal??'';
if (!initialInputs.has('hq')) f.elements.hq.value=d.hq;
const number=value=>mk('input',undefined,{type:'number',min:'0',max:String(max),step:'1',inputMode:'numeric',value:value??'',placeholder:'0'});
const budgets={};
for(const [k,label] of Object.entries(stockLabels)){
 const l=mk('label',k==='stamina'?'На счётчике':label),input=number(d.stocks[k]),status=mk('small','Запас не указан');
 input.setAttribute('aria-label',k==='stamina'?'Выносливость на счётчике':label);l.append(input);if(k!=='stamina')l.append(status);document.querySelector(k==='stamina'?'#stamina-inputs':k==='speed'||k==='arrows'?'#stocks':'#stocks-extra').append(l);budgets[k]={input,status};
}
const bottles=mk('label','Бодрящие эликсиры, шт.'),bottleInput=number(d.elixirs);
bottleInput.setAttribute('aria-label','Бодрящие эликсиры, шт.');bottles.append(bottleInput,mk('small','+'+staminaPerElixir+' выносливости за 1 шт.'));
document.querySelector('#stamina-inputs').append(bottles);
const panels=phases.map((p,i)=>{
 const box=mk('details',undefined,{className:'phase panel',id:'commander-phase-'+(i+1),open:i===0}),summary=mk('summary');
 summary.tabIndex=0;const title=mk('span',(i+1)+'. '+p.name);const tag=mk('small');
 summary.append(title,tag);box.append(summary);
 const detail=mk('p','',{className:'fine phase-detail'});box.append(detail);
 const main=mk('div',undefined,{className:'rows'}),other=mk('details',undefined,{className:'extra'}),otherRows=mk('div',undefined,{className:'rows'});
 other.append(mk('summary','Все действия фазы'),otherRows);
 const rows=p.actions.map(a=>{
  const label=mk('label',undefined,{className:'action'});const meta=mk('span',a.name);const rate=mk('small',fmt(a.points)+' очк. '+(a.unit===1?'за '+(a.stock==='speed'?'минуту':'единицу'):'за '+fmt(a.unit)+' ед.'));
  const value=number(d.alloc[i][a.id]);if(a.id==='19')value.dataset.vehicleMight='';value.setAttribute('aria-label',a.stock==='speed'?'Минуты ускорений':a.name);
  meta.append(rate);label.append(meta,value);
  (a.stock?main:otherRows).append(label);return {id:a.id,value};
 });
 if(main.children.length){box.append(main,other);}else{box.append(otherRows);}
 document.querySelector('#phases').append(box);return {rows,tag,detail,box,summary};
});
const phaseJump=document.querySelector('#phase-jump');
phaseJump.append(new Option('К фазе…',''),...phases.map((phase,i)=>new Option((i+1)+'. '+phase.name,String(i))));
phaseJump.onchange=()=>{
 const selected=phaseJump.value;
 phaseJump.value='';
 if(!selected)return;
 const panel=panels[Number(selected)];
 for(const item of panels)item.box.open=item===panel;
 panel.summary.focus({preventScroll:true});panel.box.scrollIntoView({block:'start'});
};
let link=readUpgrade(d.heroUpgrade);
const linked=mk('section',undefined,{className:'panel',hidden:!link});linked.id='linked-hero-upgrade';
const linkedInfo=mk('p',''),linkedStatus=mk('p','',{className:'fine'});
const remove=mk('button','Убрать улучшение',{type:'button',className:'link-remove'});
linked.append(mk('h2','Прокачка героя · фаза II'),linkedInfo,linkedStatus,remove);
document.querySelector('#phase-title').before(linked);
remove.onclick=()=>{link=null;linked.hidden=true;update(true);};
if(location.search.includes('heroUpgrade=1')&&link)requestAnimationFrame(()=>linked.scrollIntoView({block:'start'}));
function update(save=false){
 const inputs=[...f.querySelectorAll('input')];
 const vehicle=document.querySelector('[data-vehicle-might]');
 const unsupportedVehicle=Number(vehicle?.value)>666666;
 const invalid=inputs.some(i=>i.value!==''&&!i.validity.valid||i.validity.badInput);
 const state={heroUpgrade:link,elixirs:bottleInput.value,goal:f.elements.goal.value,hq:f.elements.hq.value,stocks:Object.fromEntries(Object.entries(budgets).map(([k,x])=>[k,x.input.value])),alloc:panels.map(p=>Object.fromEntries(p.rows.map(v=>[v.id,v.value.value])))};
 if (save) {
   hasUnsavedChanges = true;
   const sequence = ++saveSequence;
   if (invalid) {
     queuedDraft = undefined;
     showDraftStatus('Проверь поля. Текущий ввод ещё не сохранён.', { alert: unsavedAlert });
   } else {
     showDraftStatus('Сохраняем черновик…');
     queuedDraft = { draft: cleanDraft(state), sequence };
     void flushDraftSaves();
   }
 }
 const s=summarize(state);
 if(link){
   linkedInfo.textContent=link.hero+' · '+link.skill+' · ур. '+link.current+' → '+link.next+' · '+fmt(link.cost)+' личных фрагментов';
   linkedStatus.textContent=s.upgradeConflict?'Учтено только ручное количество фрагментов этого качества. Чтобы включить перенос, убери дублирующий ручной ввод.':fmt(link.points)+' очков по плану, если потратить эти фрагменты в фазе II.';
 }
 const stamina=s.stocks.stamina,st=document.querySelector('#stamina-summary');
 st.textContent=stamina.qty===null?'Запас не указан':'Из эликсиров: '+fmt(s.restored)+' · общий запас: '+fmt(stamina.qty)+' · '+(stamina.left<0?'не хватает '+fmt(-stamina.left):'осталось '+fmt(stamina.left));
 st.classList.toggle('warning',stamina.left<0);
 for(const [k,x] of Object.entries(s.stocks)){
  const {status}=budgets[k];status.textContent=x.left===null?(x.used?'Укажи запас: распределено '+fmt(x.used):'Запас не указан'):x.left<0?'Не хватает '+fmt(-x.left):'Осталось '+fmt(x.left);
  status.classList.toggle('warning',x.left<0||(x.used>0&&x.left===null));
 }
 s.phases.forEach((p,i)=>{
  const el=panels[i];el.tag.textContent=fmt(p.score)+' очк.';
  el.detail.textContent=(phases[i].days===2?'2 дня':'1 день')+' по этому набору · Сундуки: '+p.chests+'/'+p.maximum+(p.next===null?'':' · до следующего '+fmt(p.next)+' очк.');
 });
 document.querySelector('#score-label').textContent=invalid||unsupportedVehicle||!s.ready?'ЧЕРНОВИК · ТРЕБУЕТ ПРОВЕРКИ':'ПО ПЛАНУ';
 const score=fmt(s.total)+' очков';
 document.querySelector('#score').textContent=score;
 document.querySelector('#planner-total').textContent=score;
 document.querySelector('#planner-gap').textContent=invalid||unsupportedVehicle||!s.ready?'Проверь ввод и запасы':s.gap===null?'Цель не указана':s.gap?'Не хватает '+fmt(s.gap):'Цель достигнута';
 document.querySelector('#distance').textContent=invalid?'Проверь поля: нужны целые значения в допустимом диапазоне.':unsupportedVehicle?'Для прироста мощи транспорта выше 666 666 нужен лимит с экрана игры. Итог предварительный.':s.upgradeConflict?'Проверь дублирование фрагментов в фазе II.':!s.ready?'Проверь запас: ' + Object.entries(s.stocks).filter(([,v])=>v.used&&(v.left===null||v.left<0)).map(([k])=>stockLabels[k]).join(', ') + '. Итог к цели пока не подтверждён.':s.gap===null?'Укажи цель':s.gap?'До цели не хватает '+fmt(s.gap)+' очков':'Цель достигнута по плану';
}
f.addEventListener('submit',e=>e.preventDefault());f.addEventListener('input',()=>update(true));update(initialInputs.size > 0);
