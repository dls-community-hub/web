// Manual comparison reports individual bonuses, not additive squad totals.
// A missing match is unknown, never a numerical zero. Keep separate clauses
// separate whenever the matcher returns multiple sources for one stat.
export function changes(before,after,partner,preferred){
 const rows={gain:[],loss:[],same:[],blocked:[]};
 const metrics=Object.keys(before.stats).sort((a,b)=>Number(b===preferred)-Number(a===preferred));
 for(const metric of metrics){
  const left=[...before.stats[metric]],right=[...after.stats[metric]];
  const push=(a,b,fixed=false)=>{
   const delta=a&&b?Math.round((b.value-a.value)*1e6)/1e6:null;
   const key=delta===0?'same':!a||delta>0?'gain':'loss';
   rows[key].push({metric,a,b,delta,fixed});
  };
  // Cancel like-for-like values first. Only one remaining pair has an
  // unambiguous numeric delta, regardless of the order of skill descriptions.
  for(let i=0;i<left.length;){
   const j=right.findIndex(other=>other.value===left[i].value);
   if(j<0)i++;
   else push(left.splice(i,1)[0],right.splice(j,1)[0]);
  }
  if(left.length===1&&right.length===1)push(left[0],right[0]);
  else {
   for(const a of left)push(a,null);
   for(const b of right)push(null,b);
  }
  for(const a of partner.stats[metric])push(a,a,true);
 }
 function explain(hero,side){
  for(const condition of hero.conditions){
   rows[condition.blocked.length?'blocked':side].push({hero,condition,side});
  }
 }
 if(before.id===after.id)explain(before,'same');
 else {explain(before,'loss');explain(after,'gain')}
 explain(partner,'same');
 return rows;
}
