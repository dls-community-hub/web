export const commanderDraftKey='dls-top-commander-v1';
export const fragmentRates={4:['9-1',10000],3:['9-2',2000],2:['9-3',600]};
export function readUpgrade(x){
 const [action,rate]=Object.hasOwn(fragmentRates,x?.quality)?fragmentRates[x.quality]:[];
 if(!action||!Number.isSafeInteger(x?.id)||x.id<1||!Number.isInteger(x.current)||x.current<1||x.current>4||x.next!==x.current+1||!Number.isSafeInteger(x.cost)||x.cost<1||x.cost>1e6||typeof x.hero!=='string'||!x.hero.trim())return null;
 return {hero:x.hero.trim().slice(0,90),skill:typeof x.skill==='string'?x.skill.trim().slice(0,120):'',id:x.id,current:x.current,next:x.next,cost:x.cost,quality:x.quality,action,points:x.cost*rate};
}
export function upgradeTransfer(x,quality,budget){
 if(!Number.isSafeInteger(budget)||!x||budget<x.cost)return null;
 return readUpgrade({...x,skill:x.name,quality});
}
export function addUpgrade(current,x){
 const v=readUpgrade(x);if(!v)return null;
 const old=readUpgrade(current?.heroUpgrade);
 if(old){if(old.hero===v.hero&&old.id===v.id&&old.current===v.current&&old.quality===v.quality&&old.cost===v.cost)return current;return null;}
 return {...current,heroUpgrade:v};
}
