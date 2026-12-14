import {load,hub,$} from './shared.mjs';
import {paintCatalog,clearCatalog} from './catalog.mjs';
import {bindTraining} from './progress.mjs';
import {paintPair,clearPair} from './pair.mjs';
const gate=window.DLSViews,styled=gate.heroStyle;
let epoch=0;
async function sync(){
 const id=++epoch,route=location.hash;
 const current=()=>id===epoch&&route===location.hash;
 const catalog=/^#catalog\/heroes(?:[/?]|$)/.test(location.hash),pair=location.hash==='#hero-pair';
 $('.hx-dialog')?.close();
 if(!catalog)clearCatalog();
 if(!pair)clearPair();
 if(!catalog&&!pair)return;
 if(catalog&&/[?&](formationSkill|anchor|source|fromDirectory)=/.test(route)){
  clearCatalog();gate.notify('tools');return;
 }
 try{
  const [loaded,ready]=await Promise.all([load(),styled]);
  if(!loaded||!ready||!current())return;
  if(!gate.loaded('hero-types')||!gate.loaded('hero-entry'))return;
  bindTraining();
  if(catalog){
   paintCatalog();const box=$('.hx-book');if(box)box.dataset.locale=hub.id;
  }else paintPair();
  const screen=$(catalog?'.hx-book':'.hx-duo');
  if(screen)screen.dataset.shownPath=route;
  gate.notify('hero-ready');
 }catch(error){
  if(!current())return;
  clearCatalog();clearPair();console.error('heroes',error);gate.notify('heroes',false);
 }
}
window.addEventListener('hashchange',sync);
window.addEventListener('dls:catalog-route',sync);
document.addEventListener('dls:localechange',sync);
if(!gate.loaded('hero-entry'))document.querySelector('[data-hub-resource=hero-entry]')?.addEventListener('load',sync,{once:true});
sync();
