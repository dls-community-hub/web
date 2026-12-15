import {buildMessage,makeExport,styles,templates} from './shared.mjs';
const $=id=>document.getElementById('ce-'+id);
const fields=$('fields'), selector=$('templates'), preview=$('preview'), mode=$('mode'), hint=$('mode-hint');
const plainBtn=$('copy-plain'), richBtn=$('copy-game'), manual=$('manual'), manualWrap=$('manual-wrap'), status=$('status');
const drafts={rally:{},recruit:{},notice:{}};
let template='rally';
let generation=0;
const jump=()=>$('preview-heading').focus();
$('jump-preview').addEventListener('click',jump);
$('jump-sticky').addEventListener('click',jump);
for(const [key,t] of Object.entries(templates)){
 const b=document.createElement('button');
 b.type='button';b.className='ce-template';b.dataset.template=key;
 const n=document.createElement('strong');n.textContent=t.name;
 const d=document.createElement('span');d.textContent=t.short;
 b.append(n,d);b.addEventListener('click',()=>{if(template!==key){template=key;drawFields();update();}});
 selector.append(b);
}
for(const [key,s] of Object.entries(styles)){
 const option=document.createElement('option');option.value=key;option.textContent=s.name+(s.experimental?' · тест':'');
 mode.append(option);
}
function drawFields(){
 for(const b of selector.children)b.setAttribute('aria-pressed',b.dataset.template===template?'true':'false');
 const frag=document.createDocumentFragment();
 for(const [key,label,placeholder,max,kind,required] of templates[template].fields){
  const l=document.createElement('label');l.textContent=label+(required?' *':'');
  const inp=document.createElement(kind==='textarea'?'textarea':'input');
  if(kind==='textarea')inp.rows=3;else inp.type=kind;
  inp.name=key;inp.placeholder=placeholder;inp.maxLength=max;inp.value=drafts[template][key]??'';inp.required=required;
  l.append(inp);frag.append(l);
 }
 fields.replaceChildren(frag);
}
function update(){
 generation++;status.textContent='';manualWrap.hidden=true;manual.value='';
 const text=buildMessage(template,drafts[template]), choice=mode.value, out=makeExport(text,choice);
 preview.dataset.ceMode=text&&!out.blocked?choice:'plain';
 preview.classList.toggle('empty',!text);preview.textContent=text||'Заполни первое поле, и здесь появится сообщение.';
 $('jump-sticky').hidden=!text;
 $('preview-style').textContent=choice==='plain'||out.blocked?'Обычный текст':styles[choice].name+' · экспериментальное оформление';
 plainBtn.disabled=!text;richBtn.hidden=choice==='plain';richBtn.disabled=!out.value;
 hint.textContent=choice==='plain'?'Обычный текст копируется без команд.':out.blocked
   ?'В тексте есть угловые скобки. Скопируй его без оформления.'
   :'Оформление экспериментальное и применяется ко всему сообщению. В игре сначала проверь в личке.';
}
fields.addEventListener('submit',event=>event.preventDefault());
fields.addEventListener('input',event=>{const target=event.target;if(target.name){drafts[template][target.name]=target.value;update();}});
mode.addEventListener('change',update);
async function copy(format){
 const next=++generation,value=makeExport(buildMessage(template,drafts[template]),format).value;
 if(!value)return;
 try{await navigator.clipboard.writeText(value);if(next===generation)status.textContent='Скопировано. Вставь в чат игры.';}
 catch{if(next!==generation)return;manualWrap.hidden=false;manual.value=value;manual.focus();manual.select();status.textContent='Автокопирование недоступно. Текст выделен для ручного копирования.';}
}
plainBtn.addEventListener('click',()=>copy('plain'));richBtn.addEventListener('click',()=>copy(mode.value));
drawFields();update();

if(new URL(location.href).searchParams.get('tgWebAppStartParam')==='chat_editor'&&!location.hash)location.hash='editor';

const oldDraft=document.getElementById('ce-legacy-draft');
const hideOldDraft=()=>{if(oldDraft)oldDraft.hidden=true};
document.getElementById('ce-close-draft')?.addEventListener('click',hideOldDraft);
document.querySelectorAll('nav [data-go=editor]').forEach(x=>x.addEventListener('click',hideOldDraft));
window.addEventListener('hashchange',()=>{if(location.hash!=='#editor')hideOldDraft()});
document.getElementById('to-editor')?.addEventListener('click',()=>{
  if(oldDraft){
    oldDraft.hidden=false;
    requestAnimationFrame(()=>oldDraft.scrollIntoView({block:'start'}));
  }
});
