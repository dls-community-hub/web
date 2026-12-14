const sunkenAliases=['sunken treasure','затонувшие сокровища'];
export const seed=[
 {id:'dune-desert',title:'Дюна: поручения пустыни',type:'Веб-событие',proof:'official',start:'2026-11-18T00:00:00Z',end:'2027-01-17T00:00:00Z',aliases:['dune desert commissions'],detail:'Это сроки веб-события. У отдельных режимов коллаборации в игре могут быть свои даты.',url:'https://dls.igg.com/dune/?tab=events'},
 {id:'pompeii-15',title:'Помпеи: сезон 15',type:'Сезон',proof:'apk',start:'2026-12-06',end:'2027-02-28',aliases:['pompeii помпей'],detail:'Окно сезона, не время матча. Регистрацию и матч своего альянса сверяй в игре.'},
 ...['2026-11-30','2026-12-14','2026-12-28','2027-01-11','2027-01-25'].map((start,i)=>({id:'allstar-'+(24+i),title:'Цикл All-Star',type:'Цикл',proof:'apk',start,end:addDays(start,14),aliases:['all star allstar'],detail:'14-дневный цикл по данным клиента. Доступность для твоего региона не подтверждена.'})),
 {id:'sunken-2026-12-11',series:'sunken',title:'Затонувшее сокровище',type:'Командное событие',proof:'apk',start:'2026-12-11',end:'2026-12-14',aliases:sunkenAliases,detail:'Команда до 4 игроков. По сообщению игрока, в пятницу ищут команду, в выходные набирают очки. Окно рассчитано по 28-дневному циклу; запуск и этапы для твоего региона не подтверждены.',thresholds:[2000,4500,8000,12000,20000,30000,40000,50000]},
 {id:'sunken-treasure',series:'sunken',title:'Затонувшее сокровище',type:'Командное событие',proof:'community',aliases:sunkenAliases,detail:'Команда до 4 игроков. За вращения начисляются очки на всю команду. По сообщению игрока, поиск команды в пятницу, очки в выходные. Эти этапы и даты ещё не подтверждены в игре.'}
];
export const labelStatus=proof=>({official:'Анонс IGG',apk:'Предварительно',community:'Дата не подтверждена'})[proof]??'Дата не подтверждена';
function addDays(day,n){ const d=new Date(day+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
export {addDays};
export function dayKey(value,zone){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value)).map(x=>[x.type,x.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
export function weekStart(day){return addDays(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7));}
const dayOnly=s=>s.length===10;
export function eventDays(item,zone){
 return [dayOnly(item.start)?item.start:dayKey(item.start,zone),dayOnly(item.end)?addDays(item.end,-1):dayKey(Date.parse(item.end)-1,zone)];
}
const fold=s=>s.normalize('NFKC').toLocaleLowerCase('ru').replaceAll('ё','е').trim();
export function selectEvents(rows,{query='',view='week',day,zone}) {
 const terms=fold(query).split(/\s+/).filter(Boolean);
 const picked=rows.filter(row=>terms.every(t=>fold([row.title,...(row.aliases??[])].join(' ')).includes(t)));
 const first=view==='week'?weekStart(day):day, last=view==='week'?addDays(first,6):day;
 const known=picked.filter(row=>row.start&&row.end).sort((a,b)=>a.start.localeCompare(b.start));
 const dated=known.filter(row=>{
   if(view==='all')return true;
   const [a,b]=eventDays(row,zone);return a<=last&&b>=first;
 });
 const visibleIds=new Set(dated.map(x=>x.id));
 const fallbackSeries=new Set(picked.filter(x=>!x.start&&!x.end&&x.series).map(x=>x.series));
 const otherDates=view==='all'?[]:known.filter(row=>{
  if(visibleIds.has(row.id))return false;
  const [start,end]=eventDays(row,zone);
  // Surface known dates for a search, and the upcoming forecast in place of
  // an undated placeholder. Never list these as active in the selected period.
  const upcoming=start>last && end>=day;
  return terms.length>0 || (upcoming && fallbackSeries.has(row.series));
 }).sort((a,b)=>a.start.localeCompare(b.start));
 const visibleSeries=new Set([...dated,...otherDates].map(x=>x.series).filter(Boolean));
 return {dated,otherDates,
  undated:picked.filter(row=>(!row.start||!row.end)&&!visibleSeries.has(row.series))
 };
}
