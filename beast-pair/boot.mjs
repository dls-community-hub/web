import labels from './labels.mjs';

const page = document.querySelector('#beast-pair');
const root = page.querySelector('[data-beast-pair]');
const hub = window.DLSLocale;
let instance, loading, failure, entry=0;
const gate=window.DLSViews;
const language = () => hub?.id || 'ru';
const copy = () => labels[language()] || labels.ru;

function headings() {
  const t = copy();
  for (const el of document.querySelectorAll('[data-bp-title]')) {
    if (el.textContent !== t.title) el.textContent = t.title;
  }
  const subtitle = document.querySelector('[data-bp-sub]');
  const caption = t.find + ' · ' + t.manual;
  if (subtitle && subtitle.textContent !== caption) subtitle.textContent = caption;
  page.querySelector('[data-bp-back]').textContent = t.back;
}
function pending() {
  root.replaceChildren();
  const p = document.createElement('p');
  p.setAttribute('role','status');
  p.textContent = failure ? copy().loadError : copy().loading;
  root.append(p);
  if (failure) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = copy().retry;
    retry.onclick = () => location.reload();
    root.append(retry);
  }
}
function fromCatalog(){
  const id=history.state?.dlsBeasts?.pick;
  if(id && !page.hidden && location.hash==='#beast-pair')instance.fromCatalog(id);
}
async function enter() {
  const id=++entry,hash=location.hash;
  const active=()=>entry===id&&!page.hidden&&location.hash===hash;
  if(page.hidden)return;
  if(instance){fromCatalog();gate.notify('pair-ready');return}
  if(failure)return;
  loading=true;pending();
  try{
    const {mount}=await import('./ui.mjs');
    if(!active())return;
    instance=mount(root,hub);fromCatalog();
    gate.notify('pair-ready');
  }catch(error){
    if(!active())return;
    failure=true;pending();gate.notify('beast-pair',false);console.error('beast-pair',error);
  }finally{if(entry===id)loading=false}
}
function sync() {
  headings();
  if (instance) instance.localize();
  else if (failure || loading) pending();
}
document.addEventListener('dls:localechange', sync);
new MutationObserver(enter).observe(page, {attributes:true, attributeFilter:['hidden']});
// Catalog entries are replaced whenever the user changes records.
const catalog = document.querySelector('#catalog');
new MutationObserver(records => {
  if (records.some(r => [...r.addedNodes].some(n => n.nodeType === 1 &&
      (n.matches('.bp-entry') || n.querySelector('.bp-entry'))))) headings();
}).observe(catalog, {childList:true,subtree:true});
// The shared picker clones labels into a dialog outside the view. Keep the
// selector's already localized options, including original game names, intact.
function protectOptions(e) {
  if (!root.contains(e.target) || !e.target.matches('select')) return;
  const dialog = document.getElementById('dls-picker');
  if (!dialog || dialog.open) return;
  const title = dialog.querySelector('#dls-picker-title');
  const list = dialog.querySelector('#dls-picker-options');
  if (!title || !list) return;
  title.setAttribute('data-dls-original','');
  // Protect only selectable labels. The Hub still translates search, close and empty states.
  const protect = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType === 1 && node.matches('.dp-option')) node.setAttribute('data-dls-original','');
    }
  });
  protect.observe(list, {childList:true});
  const clear = () => {
    protect.disconnect();
    title.removeAttribute('data-dls-original');
  };
  queueMicrotask(() => {
    if (dialog.open) dialog.addEventListener('close', clear, { once:true });
    else clear();
  });
}
window.addEventListener('click', protectOptions, true);
window.addEventListener('keydown', e => {
  if ([' ', 'Enter', 'ArrowDown', 'ArrowUp', 'F4'].includes(e.key)) protectOptions(e);
}, true);
headings();
enter();

// Preserve the built-in calculators. Only the current mount may publish its view.
const body = catalog.querySelector('#catalog-body');
let refresh,request=0,renderBeasts;
const styles=new Promise(resolve=>{
  const sheet=document.querySelector('[data-hub-resource="beast-css"]');
  if(sheet.dataset.hubLoaded)return resolve(sheet.dataset.hubLoaded==='yes');
  sheet.addEventListener('load',()=>resolve(true),{once:true});
  sheet.addEventListener('error',()=>resolve(false),{once:true});
});
function onCatalog() {
  const marker=body.querySelector(':scope > .bp-entry');
  if(catalog.hidden || catalog.dataset.moduleView!=='beasts' || !marker){
    if(body.hasAttribute('data-bz-loading')&&!body.querySelector(':scope > .bz')){
      ++request;body.removeAttribute('aria-busy');delete body.dataset.bzLoading;
    }
    return;
  }
  const token=++request;
  const current=()=>token===request&&!catalog.hidden&&catalog.dataset.moduleView==='beasts'&&marker.parentNode===body;
  refresh=null;
  body.dataset.bzLoading=copy().loading;
  body.setAttribute('aria-busy','true');
  // Mount after the style sheet so anchor and scroll offsets use the final geometry.
  // Reuse the loaded renderer synchronously on subsequent record changes.
  const mount=()=>{if(current())refresh=renderBeasts(body)};
  if(renderBeasts){
    try{mount()}catch(err){gate.notify('beasts',false);console.error('beasts',err)}
    finally{finish()}
    return;
  }
  Promise.all([import('./beasts/index.mjs'),styles]).then(([mod,styled])=>{
    if(!styled)return;
    renderBeasts=mod.show;
    mount();
  }).catch(err=>{
    if(token===request&&!catalog.hidden&&catalog.dataset.moduleView==='beasts'){
      gate.notify('beasts',false);console.error('beasts',err);
    }
  }).finally(finish);
  function finish(){
    if(token!==request)return;
    body.removeAttribute('aria-busy');
    delete body.dataset.bzLoading;
    gate.notify('beasts-ready');
  }
}
new MutationObserver(onCatalog).observe(body,{childList:true});
document.addEventListener('dls:localechange',()=>{
  if(body.querySelector(':scope > .bz'))refresh?.();
});
// Avoid adding a duplicate section to history on either tool's return.
window.addEventListener('hashchange',e=>{
  if(!['#beast-pair','#beast-recommend'].includes(location.hash))return;
  if(new URL(e.oldURL).hash==='#catalog/beasts' && !history.state?.dlsBeasts){
    history.replaceState({...history.state,dlsBeasts:{origin:'#catalog/beasts'}},'');
  }
});
function backToSection(e){
  if(history.state?.dlsBeasts?.origin){
    e.preventDefault();
    e.stopPropagation();
    history.back();
  }
}
page.querySelector('[data-bp-back]').addEventListener('click',backToSection);
document.querySelector('#beast-recommend [data-module=beasts]').addEventListener('click',backToSection);
onCatalog();

// Keep the original recommendation engine and its result markup untouched.
// The section and the tool share one localized heading.
const recommend=document.getElementById('beast-recommend');
async function trainHeading(){
  if(recommend.hidden)return;
  let text;
  try{({default:text}=await import('./beasts/copy.mjs'))}
  catch(error){if(!recommend.hidden)gate.notify('beast-recommend',false);return}
  if(recommend.hidden)return;
  const title=recommend.querySelector('.br-banner h1');
  title.setAttribute('data-dls-original','');
  title.textContent=text[language()].train;
  recommend.dataset.trainLocale=language();
  gate.notify('train-ready');
}
new MutationObserver(trainHeading).observe(recommend,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('dls:localechange',trainHeading);
trainHeading();
