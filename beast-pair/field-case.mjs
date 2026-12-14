// Reconstruction, not a claim that the invisible loadout fields are known.
const chips=(limbs,other,rank)=>[...Array.from({length:4},(_,i)=>limbs+i),other,other+1].map(id=>({id,rank}));
export const FIELD_CASE={
 leader:{id:86,level:100,stage:21,chips:chips(341,345,3),potential:{10441:427,10442:3,10443:3,10444:3,10445:1,10446:1,10447:3,10448:1,10449:1}},
 current:{id:52,level:100,stage:21,chips:chips(141,145,5),potential:{10201:237}},
 alternate:{id:21,level:100,stage:21},
 tech:{1031:5,1231:10,1391:10,1071:5,1271:10,1431:10,1121:5,1341:10,1481:10},
 ratio:70,
 observed:{atk:3054,def:2960,hp:66391,combo:238,comboDmg:20.3,reduceCrit:13},
 leaderObserved:{atk:5718,def:5581,hp:126070,combo:410,counter:330,comboDmg:350,counterDmg:120,reduceCrit:225}
};
