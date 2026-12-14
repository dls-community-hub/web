import {readUpgrade} from './hero-event.mjs';
import {phases} from './commander-data.mjs';
export const stockLabels={speed:'Ускорения, минут',roulette:'Вращения рулетки удачи',elite:'Элитные чипы отточки',uncommon:'Необычные компоненты отточки',arrows:'Стрелы',files:'Изысканные файлы героя',stamina:'Выносливость в Пустошах',tickets:'Магические билеты',cards:'Карты арсенала'};
export const staminaPerElixir=15;
export const max=1e9;
const n=v=>v===null||v===undefined||v===''?null:Number.isSafeInteger(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
export function cleanDraft(d={}){
 return {goal:n(d?.goal)||null,hq:Math.min(25,Math.max(1,n(d?.hq)||25)),
 elixirs:n(d?.elixirs),heroUpgrade:readUpgrade(d?.heroUpgrade),
 stocks:Object.fromEntries(Object.keys(stockLabels).map(k=>[k,n(d?.stocks?.[k])])),
 alloc:phases.map((p,i)=>Object.fromEntries(p.actions.flatMap(a=>{const q=n(d?.alloc?.[i]?.[a.id]);return q?[[a.id,q]]:[]})))};
}
export function summarize(d){
 d=cleanDraft(d); const hq=[25,21,17,1].find(k=>d.hq>=k);
 const stocks=Object.fromEntries(Object.entries(d.stocks).map(([k,qty])=>[k,{qty,used:0,left:qty}]));
 const restored=(d.elixirs??0)*staminaPerElixir;
 if(restored){stocks.stamina.qty=(stocks.stamina.qty??0)+restored;stocks.stamina.left=stocks.stamina.qty;}
 const upgrade=d.heroUpgrade, upgradeConflict=Boolean(upgrade&&d.alloc[1][upgrade.action]);
 const out=phases.map((p,i)=>{
  const manual=p.actions.reduce((total,a)=>{
   const qty=d.alloc[i][a.id]??0;
   if(a.stock)stocks[a.stock].used+=qty;
   return total+Math.floor(qty/a.unit)*a.points;
  },0);
  const score=manual+(i===1&&upgrade&&!upgradeConflict?upgrade.points:0);
  const thresholds=p.thresholdsByHQ[hq]??[];
  const chests=thresholds.filter(t=>t<=score).length;
  return {score,chests,maximum:thresholds.length,next:chests<thresholds.length?thresholds[chests]-score:null};
 });
 for(const s of Object.values(stocks))if(s.qty!==null)s.left=s.qty-s.used;
 const ready=!upgradeConflict&&Object.values(stocks).every(s=>!s.used||(s.left!==null&&s.left>=0));
 const total=out.reduce((sum,x)=>sum+x.score,0);
 return {total,ready,stocks,restored,upgradeConflict,phases:out,gap:d.goal===null?null:Math.max(0,d.goal-total)};
}
