const title=(label,example)=>['title',label,example,80,'text',true];
const line=(key,label,example,limit=90,type='text')=>[key,label,example,limit,type,false];
const note=(label,example)=>line('note',label,example,600,'textarea');
export const templates=Object.freeze({
 rally:{name:'Сбор',short:'Событие, время, координаты',fields:[
  title('Событие','Помпеи'),line('time','Время и часовой пояс','Например, 18:00 UTC',50),
  line('coord','Координаты','Например, X:123 Y:456',60),note('Что подготовить','Например, подготовьте отряд и подтвердите участие.')
 ],lines:[['time','Время'],['coord','Координаты']],lead:'Сбор: '},
 recruit:{name:'Набор в альянс',short:'Название, условия, контакт',fields:[
  title('Название альянса','Например, GOD'),line('region','Регион или сервер','Например, регион 120',70),
  line('conditions','Условия вступления','Активность на сборах',140),line('contact','Куда писать','Ник в игре или @username',80),
  note('О себе','Например, подскажем новичкам и поможем с развитием.')
 ],lines:[['region','Регион'],['conditions','Условия'],['contact','Связь']],lead:'Набор в альянс '},
 notice:{name:'Объявление',short:'Заголовок и любая новость',fields:[
  title('Заголовок','Например, обновление расписания'),note('Сообщение','Напишите, что нужно знать игрокам.')
 ],lines:[],lead:''}
});
export const styles=Object.freeze({
 plain:{name:'Обычный',tag:'',experimental:false},
 bold:{name:'Жирный',tag:'<B <',experimental:true},
 italic:{name:'Курсив',tag:'<I <',experimental:true},
 bolditalic:{name:'Жирный курсив',tag:'<B <<I <',experimental:true},
 boldunderline:{name:'Жирный с подчёркиванием',tag:'<B <<U < ',experimental:true},
 all:{name:'Жирный курсив с подчёркиванием',tag:'<B <<U <<I < ',experimental:true}
});
export function buildMessage(type,values={}){
 if(!Object.hasOwn(templates,type))return '';
 const tpl=templates[type], cleaned=Object.fromEntries(tpl.fields.map(([key,,,,kind])=>[key,
  String(values[key]??'').replace(/\r\n?/g,'\n').replace(kind==='textarea'?/[\x00-\x08\x0b\x0c\x0e-\x1f]/g:/[\x00-\x1f]+/g,kind==='textarea'?'':' ').trim()
 ]));
 if(!cleaned.title)return '';
 const lines=[tpl.lead+cleaned.title];
 for(const [key,label] of tpl.lines)if(cleaned[key])lines.push(label+': '+cleaned[key]);
 if(cleaned.note)lines.push('',cleaned.note);
 return lines.join('\n');
}
export function makeExport(text,mode){
 const style=Object.hasOwn(styles,mode)?styles[mode]:styles.plain;
 if(!text)return {value:'',blocked:false};
 if(style.experimental&&/[<>]/.test(text))return{value:'',blocked:true};
 return {value:style.tag+text,blocked:false};
}
