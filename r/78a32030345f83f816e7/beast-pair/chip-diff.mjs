// A slot is undefined until specified. null is an explicitly vacant socket.
import {compose,project,MODEL_FIELDS,PERCENT_FIELDS,getUpgradeOptions} from './model.mjs';
import {summarizeChanges} from './readout.mjs';

const valid=(chip,items)=>chip===null || !!items.get(String(chip?.id))?.[4]?.[chip?.rank]
  && /^\d+$/.test(String(chip.rank));
const scaled=(key,value)=>PERCENT_FIELDS.has(key)?value/10:value;
const difference=(key,left,right)=>({
  before:scaled(key,left),after:scaled(key,right),delta:scaled(key,right-left)
});

export function compareChip({leader,support,side,slot,current,replacement,ratio,tech={}}) {
  if(!leader?.id||!support?.id||+leader.id===+support.id||!['leader','support'].includes(side))
    return {error:'pair'};
  const onSupport=side==='support', wearer=onSupport?support:leader;
  const choices=getUpgradeOptions(wearer.id)?.chips.find(([n])=>n===slot)?.[1];
  if(!choices)return {error:'socket'};
  const items=new Map(choices);
  const previous=wearer.chips?.find(c=>items.has(String(c.id)));
  const known=previous!==undefined||wearer.emptySlots?.includes(slot);
  // Never take a guessed baseline over an installed chip or a marked vacancy.
  const start=known?(previous??null):current;
  if(start===undefined)return {error:'unspecified'};
  if(!valid(start,items)||!valid(replacement,items))return {error:'socket'};
  const withChip=chip=>{
    const chips=(wearer.chips||[]).filter(c=>c!==previous);
    const emptySlots=(wearer.emptySlots||[]).filter(s=>s!==slot);
    if(chip)chips.push({id:chip.id,rank:chip.rank});else emptySlots.push(slot);
    return {...wearer,chips,emptySlots};
  };
  const a=withChip(start), b=withChip(replacement);
  // Feed full builds into the same selector, including support research and sets.
  const flow=project(onSupport?a:support,onSupport?b:support,ratio,tech);
  if(!flow.rows)return {error:flow.A.error||flow.B.error};
  const L=compose(onSupport?leader:a,tech), R=onSupport?L:compose(b,tech);
  if(L.error||R.error)return {error:L.error||R.error};
  const before=onSupport?flow.A:L,after=onSupport?flow.B:R;
  const pair={},contribution={},own={};
  for(const k of Object.keys(MODEL_FIELDS)){
    const transfer=flow.rows[k];
    // Percent text is rounded separately by the client. Only the internal
    // integer is added to the leader's raw property (PetProInfo.AddValue).
    const percent=PERCENT_FIELDS.has(k);
    const x=percent?transfer.internalA:transfer.inheritA,y=percent?transfer.internalB:transfer.inheritB;
    if(transfer.delta===null)return {error:'ratio'};
    if(x===null||y===null)return {error:'overflow'};
    pair[k]=difference(k,L.stats[k]+x,R.stats[k]+y);
    own[k]=difference(k,before.stats[k],after.stats[k]);
    contribution[k]={before:transfer.inheritA,after:transfer.inheritB,delta:transfer.delta};
  }
  const key=s=>[s.id,s.count,s.rank].join('/');
  const minus=(xs,ys)=>xs.filter(x=>!ys.some(y=>key(x)===key(y)));
  const sets={gain:minus(after.activeSets,before.activeSets),loss:minus(before.activeSets,after.activeSets),
    kept:before.activeSets.filter(x=>after.activeSets.some(y=>key(x)===key(y)))};
  return {pair,own,contribution,sets,changes:summarizeChanges(pair)};
}
