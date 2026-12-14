import {phases} from './commander-data.mjs';
import {cleanDraft,max,stockLabels} from './commander-model.mjs';
import {peekDraft} from './draft-store.mjs';

const preset=102200;
const firstPhase=222000;
const reserveKey='dls-commander-chest-reserve-v1';
const hqBands=[25,21,17,1];
const fmt=new Intl.NumberFormat('ru').format;
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const number=v=>v===null||v===undefined||v===''?null:count(Number(v))?Number(v):null;

export function forecastChest(target,actual,raw,reserve={}){
 const {goal}=target;
 const gap=actual===null?null:Math.max(0,goal-actual);
 const result={gap,points:0,rows:[],stocks:[],issues:[]};
 if(gap===0)return result;
 const phaseIndex=target.phase-firstPhase,phase=phases[phaseIndex];
 const thresholds=phase?.thresholdsByHQ[target.hq];
 if(target.preset!==preset||!thresholds||thresholds[target.position]!==goal){
  result.issues.push('Нужен план фаз для выбранного набора и порога. Сохранённый план с общим запасом использует набор 1.');
  return result;
 }
 if(!raw||typeof raw!=='object'){
  result.issues.push('Сохрани количества действий и общий запас в плане «Главного командира».');
  return result;
 }
 const hq=number(raw.hq);
 if(!hq||hq>25){
  result.issues.push('Укажи уровень штаба в плане «Главного командира».');
  return result;
 }
 if(hqBands.find(k=>hq>=k)!==target.hq){
  result.issues.push('В плане указан штаб '+hq+'. У цели выбрана группа от '+target.hq+'. Выбери сундук для своего штаба.');
  return result;
 }
 const draft=cleanDraft(raw),otherUse={};
 for(const [i,p] of phases.entries()){
  if(i===phaseIndex)continue;
  for(const a of p.actions){
   if(a.stock)otherUse[a.stock]=(otherUse[a.stock]||0)+(draft.alloc[i][a.id]??0);
  }
 }
 const budgets=new Map();
 for(const a of phase.actions){
  const requested=draft.alloc[phaseIndex][a.id]??0;
  if(!requested)continue;
  const row={name:a.name,quantityLabel:a.quantityLabel,requested,used:0,points:0,verified:false,issue:''};
  result.rows.push(row);
  if(!Number.isSafeInteger(a.points)||a.points<=0||!Number.isSafeInteger(a.unit)||a.unit<=0){
   row.issue='Не подтверждено начисление очков для этой фазы.';
   continue;
  }
  if(!a.stock||!Object.hasOwn(stockLabels,a.stock)){
   row.issue='Для действия нет подтверждённого расхода из общего запаса.';
   continue;
  }
  if(!budgets.has(a.stock)){
   const total=draft.stocks[a.stock],held=reserve[a.stock]??0,other=otherUse[a.stock]??0;
   const free=total===null?null:Math.max(0,total-held-other);
   budgets.set(a.stock,{key:a.stock,total,held,other,free,left:free});
  }
  const stock=budgets.get(a.stock);
  if(stock.left===null){
   row.issue='Не указан запас: '+stockLabels[a.stock]+'.';
   continue;
  }
  row.verified=true;
  const needed=Math.floor(requested/a.unit)*a.unit;
  const beforeReserve=Math.max(0,stock.total-stock.other-(stock.free-stock.left));
  row.used=Math.floor(Math.min(stock.left,needed)/a.unit)*a.unit;
  row.points=row.used/a.unit*a.points;
  stock.left-=row.used;
  result.points+=row.points;
  if(row.used<needed)row.issue=stock.held&&beforeReserve>=needed?'Часть запаса оставлена в резерве.':'Свободного запаса меньше плана.';
  else if(row.used<requested)row.issue='Учтены только полные порции действия.';
 }
 for(const [id,qty] of Object.entries(raw.alloc?.[phaseIndex]??{})){
  if(number(qty)>0&&!phase.actions.some(a=>a.id===id))result.issues.push('В сохранённом плане есть действие без подтверждённого правила выбранной фазы.');
 }
 if(phaseIndex===1&&draft.heroUpgrade&&!draft.alloc[phaseIndex][draft.heroUpgrade.action])result.issues.push('Перенесённое улучшение героя: для личных фрагментов нет общего запаса.');
 if(!result.rows.length&&!result.issues.length)result.issues.push('Добавь действия в эту фазу в плане «Главного командира».');
 result.stocks=[...budgets.values()];
 return result;
}

const el=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});
const button=(text,click)=>Object.assign(el('button',text),{type:'button',className:'direct outline',onclick:click});

export function attachChestStock(host,target,actual){
 const output=el('div'),settings=el('div');
 output.setAttribute('role','status');
 const plan=el('a','Открыть план «Главного командира»');
 plan.href='/web/top-commander/';
 const summary=el('p','В плане оставь действия, которые ещё предстоят. Резерв и действия других фаз уменьшают доступный запас. Для Пустошей берётся только выносливость на счётчике.');
 summary.className='fine';
 host.append(el('h4','Хватит ли запаса до сундука?'),summary,plan,settings,output);
 let draft,reserve,loadSequence=0;
 function readReserve(){
  const saved=JSON.parse(localStorage.getItem(reserveKey)||'{}');
  if(!saved||typeof saved!=='object'||Array.isArray(saved))throw Error('Резерв недоступен.');
  const good={};
  for(const [k,v] of Object.entries(saved)){
   if(!Object.hasOwn(stockLabels,k)||!count(v))throw Error('Резерв недоступен.');
   good[k]=v;
  }
  return good;
 }
 function draw(){
  const f=forecastChest(target,actual,draft,reserve);
  output.replaceChildren(el('p',actual===null?'Фактические очки ещё не сохранены.':'Фактические очки — '+fmt(actual)+'.'));
  if(f.gap===0){output.append(el('p','Цель уже достигнута.'));settings.replaceChildren();return}
  if(f.gap!==null)output.append(el('p','Сейчас до сундука — '+fmt(f.gap)+' очков.'));
  if(f.rows.some(r=>r.verified)){
   output.append(el('p','Очки по доступным действиям — '+fmt(f.points)+'.'));
   if(f.gap!==null){
    const left=Math.max(0,f.gap-f.points);
    output.append(el('strong',left?'По рассчитанным действиям останется '+fmt(left)+' очков.':'Рассчитанных действий хватит до сундука.'));
   }
  }else output.append(el('p','Прогнозные очки пока не рассчитаны.'));
  for(const issue of f.issues)output.append(el('p',issue));
  if(f.rows.length){
   const list=el('ul');list.className='chest-stock-actions';
   for(const r of f.rows){
    const item=el('li'),name=el('strong',r.name);
    const unit=r.quantityLabel?' ('+r.quantityLabel.toLowerCase()+')':'';
    const note=r.verified?'Можно выполнить '+fmt(r.used)+' из '+fmt(r.requested)+unit+' · '+fmt(r.points)+' очков.':'Запланировано '+fmt(r.requested)+unit+'.';
    item.append(name,el('p',note+(r.issue?' '+r.issue:'')));list.append(item);
   }
   output.append(list);
  }
  const open=settings.querySelector('details')?.open;
  settings.replaceChildren();
  if(!f.stocks.length)return;
  const details=el('details');details.open=Boolean(open);
  details.append(el('summary','Резерв общего запаса'));
  for(const s of f.stocks){
   const label=el('label',stockLabels[s.key]),input=el('input');
   Object.assign(input,{type:'number',min:'0',max:String(max),step:'1',inputMode:'numeric',value:String(s.held)});
   input.setAttribute('aria-label','Резерв — '+stockLabels[s.key]);
   const note=el('small',s.total===null?'Запас не указан.':'В черновике '+fmt(s.total)+' · в других фазах '+fmt(s.other)+' · доступно '+fmt(s.free));
   input.onchange=()=>{
    const held=number(input.value===''?'0':input.value);
    if(held===null||input.validity.badInput){note.textContent='Укажи целый резерв от 0 до '+fmt(max)+'.';return}
    try{
     const current=readReserve();
     current[s.key]=held;
     localStorage.setItem(reserveKey,JSON.stringify(current));
     reserve=current;
     draw();
     settings.querySelectorAll('input')[f.stocks.indexOf(s)]?.focus({preventScroll:true});
    }catch{note.textContent='Не удалось сохранить резерв. Расчёт использует прежний резерв.'}
   };
   label.append(input,note);details.append(label);
  }
  settings.append(details);
 }
 async function load(){
  const sequence=++loadSequence;
  settings.replaceChildren();
  output.textContent='Читаем план и запас…';
  try{
   const saved=await peekDraft();
   if(sequence!==loadSequence||!host.isConnected)return;
   draft=saved;
   reserve=readReserve();
   draw();
  }catch(error){
   if(sequence!==loadSequence||!host.isConnected)return;
   settings.replaceChildren();
   output.textContent=error?.message==='Резерв недоступен.'?'Не удалось прочитать сохранённый резерв.':'Не удалось прочитать сохранённый черновик.';
  }
 }
 const refresh=button('Обновить из плана',load);
 host.insertBefore(refresh,settings);
 if(actual!==null&&actual>=target.goal){draw();refresh.hidden=true;return}
 void load();
 // Refresh is explicit here. The forecast never commits the commander draft.
}
