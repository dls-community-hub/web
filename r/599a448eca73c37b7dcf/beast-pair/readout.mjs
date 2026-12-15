export function summarizeChanges(changes, goal){
 const pairs=Object.entries(changes);
 const focus=pairs.findIndex(([k])=>k===goal);
 if(focus>0)pairs.unshift(pairs.splice(focus,1)[0]);
 const any={gain:[],loss:[],same:0,missing:0};
 for(const [k,row] of pairs){
  const d=row?.delta;
  if(!Number.isFinite(d))any.missing++;
  else if(d>0)any.gain.push(k);
  else if(d<0)any.loss.push(k);
  else any.same++;
 }
 return any;
}
