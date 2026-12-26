import {calculate, categories, convert, format, parseInput} from './core.js';
const $ = s => document.querySelector(s);
const storageKey = 'unicalc.v1';
const defaults = {theme:'system',history:[],favorites:[],unitFavorites:[],category:'length',from:'m',to:'km',input:'1'};
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)||'{}'); } catch { saved = {}; }
const state = {...defaults,...(saved && typeof saved === 'object' ? saved : {})};
state.theme = ['light','dark','system'].includes(state.theme) ? state.theme : 'system';
state.history = Array.isArray(state.history) ? state.history.filter(h => typeof h?.expression === 'string' && h.expression.length <= 160 && /^[\deE+*/().%\-]+$/.test(h.expression) && Number.isFinite(h.result) && Number.isFinite(h.time)).slice(0,100) : [];
state.favorites = Array.isArray(state.favorites) ? state.favorites.filter(p => categories.some(c => c.id===p?.category && c.units.some(u=>u.id===p.from) && c.units.some(u=>u.id===p.to))) : [];
state.unitFavorites = Array.isArray(state.unitFavorites) ? state.unitFavorites.filter(v=>typeof v==='string') : [];
if (!categories.some(c=>c.id===state.category && c.units.some(u=>u.id===state.from) && c.units.some(u=>u.id===state.to))) Object.assign(state,{category:'length',from:'m',to:'km'});
state.input=typeof state.input==='string' && state.input.length<160 ? state.input : '1';
let storageWarning=false;
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{if(!storageWarning){storageWarning=true;toast('Хранилище недоступно: данные сохраняются только до закрытия');}}}
let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2800);}
const media=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){const dark=state.theme==='dark'||state.theme==='system'&&media.matches;document.documentElement.dataset.theme=dark?'dark':'light';$('meta[name="theme-color"]').content=dark?'#151a16':'#f6f7f2';document.querySelectorAll('[data-theme]').forEach(b=>{b.classList.toggle('selected',b.dataset.theme===state.theme);b.setAttribute('aria-pressed',String(b.dataset.theme===state.theme));});}
if(media.addEventListener)media.addEventListener('change',applyTheme);else media.addListener(applyTheme);
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{state.theme=b.dataset.theme;applyTheme();persist();});
applyTheme();
const headings={calculator:['НА КАЖДЫЙ ДЕНЬ','Всё сходится','От маленьких подсчётов<br>до больших планов.'],converter:['ПОНЯТНО НА ЛЮБОМ ЯЗЫКЕ ЕДИНИЦ','В другую меру','Знакомые величины.<br>Новые возможности.'],settings:['ВАШ ЛИЧНЫЙ UNICALC','Как вам удобно','Всё нужное.<br>Ничего лишнего.']};
let view='calculator';document.body.dataset.view=view;
function showView(name){if(!headings[name])return;view=name;document.body.dataset.view=name;document.querySelectorAll('.view').forEach(el=>{el.hidden=el.id!==name;el.classList.toggle('active',el.id===name);});document.querySelectorAll('.nav-item').forEach(b=>{b.classList.toggle('active',b.dataset.view===name);if(b.dataset.view===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('#page-eyebrow').textContent=headings[name][0];$('#page-title').innerHTML=headings[name][1]+'<span>.</span>';$('#page-description').innerHTML=headings[name][2];window.scrollTo({top:0,behavior:'instant'});}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));
let expression='',lastResult=0,finished=false,validResult=true;
const readable=s=>s.replace(/\*/g,' × ').replace(/\//g,' ÷ ').replace(/\+/g,' + ').replace(/-/g,'−').replace(/\./g,',');
function renderCalculator(forceError=false){$('#expression').textContent=expression?readable(expression):'0';$('#expression').scrollLeft=$('#expression').scrollWidth;$('#calc-error').textContent='';
 if(!expression){lastResult=0;validResult=true;$('#result').textContent='0';}
 else{try{lastResult=calculate(expression);validResult=true;$('#result').textContent=format(lastResult);}catch(error){validResult=false;const match=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i);$('#result').textContent=forceError?'—':match?readable(match[0]):'—';if(forceError)$('#calc-error').textContent=error.message;}}
 $('#result').classList.toggle('compact',$('#result').textContent.length>12);
}
function press(key){
 if(key==='clear'){expression='';finished=false;renderCalculator();return;}
 if(key==='back'){expression=expression.slice(0,-1);finished=false;renderCalculator();return;}
 if(key==='='){
   if(!expression)return;
   try{const n=calculate(expression);if(!finished){state.history.unshift({expression,result:n,time:Date.now()});state.history=state.history.slice(0,100);persist();renderHistory();}lastResult=n;finished=true;renderCalculator(true);}
   catch{renderCalculator(true);}return;
 }
 if(key==='sign'){
   if(finished){expression=String(-lastResult);finished=false;}
   else{const match=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i);
    if(match){let start=match.index;const prev=expression[start-1],before=expression[start-2];if(prev==='-'&&(start===1||/[+*/(\-]/.test(before))){expression=expression.slice(0,start-1)+match[0];}else expression=expression.slice(0,start)+'-'+match[0];}
    else if(expression.endsWith('-') && (expression.length===1||/[+*/(]/.test(expression.at(-2))))expression=expression.slice(0,-1);
    else expression+='-';
   }renderCalculator();return;
 }
 if(finished){expression=/^[+*/%\-]$/.test(key)?String(lastResult):'';finished=false;}
 if(expression.length>=150){toast('Выражение слишком длинное');return;}
 if(/^[0-9.]$/.test(key)){
   if(expression.endsWith('%')||expression.endsWith(')'))return;
   const chunk=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i)?.[0]||'';
   if(key==='.'&&chunk.includes('.'))return;
   if(chunk.replace(/[^\d]/g,'').length>=16){toast('Не более 16 цифр в одном числе');return;}
   if(key==='.'&&!chunk)expression+='0';
   if(chunk==='0'&&key!=='.')expression=expression.slice(0,-1);
   expression+=key;
 }else if(/^[+*/\-]$/.test(key)){
   if(!expression){if(key==='-')expression='-';else return;}
   else if(/[+*/\-]$/.test(expression)){
     if(key==='-'&& !expression.endsWith('-'))expression+='-';
     else expression=expression.replace(/[+*/\-]+$/,key);
   }else if(!expression.endsWith('('))expression+=key;
 }else if(key==='%'){if(/[\d)]$/.test(expression))expression+='%';}
 else if(key==='('){if(!expression||/[+*/(\-]$/.test(expression))expression+='(';}
 else if(key===')'){if(/[\d%)]$/.test(expression))expression+=')';}
 renderCalculator();
}
document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>press(b.dataset.key));
document.addEventListener('keydown',e=>{if(view!=='calculator'||$('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;let key=e.key;if(key==='Enter'||key==='=')key='=';else if(key==='Backspace')key='back';else if(key==='Escape'||key==='Delete')key='clear';else if(key===',')key='.';else if(!/^[\d.+*/%()\-]$/.test(key))return;e.preventDefault();press(key);});
async function copy(text){try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);else{const input=document.createElement('textarea');input.value=text;input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();input.setSelectionRange(0,input.value.length);const copied=document.execCommand('copy');input.remove();if(!copied)throw new Error();}toast('Скопировано');}catch{toast('Не удалось скопировать. Проверьте разрешения браузера');}}
$('#copy-result').onclick=()=>{if(validResult)copy(String(lastResult).replace('.',','));else toast('Сначала завершите вычисление');};
$('#transfer').onclick=()=>{if(!validResult){toast('Сначала завершите вычисление');return;}state.input=String(lastResult);$('#convert-input').value=state.input;renderConversion();persist();showView('converter');toast('Результат перенесён');};
function renderHistory(){for(const selector of ['#history-list','#mobile-history-list']){const list=$(selector);list.replaceChildren();if(!state.history.length){list.innerHTML='<div class="empty-history"><span class="empty-symbol"><svg><use href="#i-history"/></svg></span><h3>Здесь появятся ваши расчёты</h3><p>Нажмите «=», и мы сохраним результат.<br>К нему всегда можно вернуться.</p></div>';continue;}state.history.forEach(h=>{const b=document.createElement('button');b.className='history-item';b.title='Вернуть результат в калькулятор';const exp=document.createElement('span');exp.className='history-expression';exp.textContent=readable(h.expression)+' =';const n=document.createElement('span');n.className='history-result';n.textContent=format(h.result);const time=document.createElement('span');time.className='history-time';time.textContent=new Date(h.time).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});b.append(exp,time,n);b.onclick=()=>{expression=String(h.result);finished=true;renderCalculator();if($('#history-dialog').open)$('#history-dialog').close();showView('calculator');};list.append(b);});}}
$('#open-history').onclick=()=>$('#history-dialog').showModal();
const current=()=>categories.find(c=>c.id===state.category);
let converted=null;
function pairIndex(){return state.favorites.findIndex(p=>p.category===state.category&&p.from===state.from&&p.to===state.to);}
function renderConversion(){const cat=current(),from=cat.units.find(u=>u.id===state.from),to=cat.units.find(u=>u.id===state.to);$('#from-unit').textContent=from.name+' · '+from.symbol;$('#to-unit').textContent=to.name+' · '+to.symbol;$('#category-symbol').textContent=cat.icon;$('#category-name').textContent=cat.name;$('#category-note').textContent=cat.note;$('#favorite-pair').setAttribute('aria-pressed',String(pairIndex()!==-1));$('#favorite-pair').setAttribute('aria-label',pairIndex()!==-1?'Убрать пару из избранного':'Добавить пару в избранное');$('#convert-error').textContent='';converted=null;
 try{if(!$('#convert-input').value.trim()){$('#convert-output').textContent='—';}else{converted=convert(parseInput($('#convert-input').value),cat.id,from.id,to.id);$('#convert-output').textContent=format(converted);}}
 catch(error){$('#convert-output').textContent='—';$('#convert-error').textContent=error.message;}
 try{$('#conversion-rate').textContent='1 '+from.symbol+' ≈ '+format(convert(1,cat.id,from.id,to.id))+' '+to.symbol;}catch{$('#conversion-rate').textContent='Формула зависит от выбранных единиц';}
 document.querySelectorAll('.category-btn').forEach(b=>{b.classList.toggle('selected',b.dataset.category===cat.id);b.setAttribute('aria-pressed',String(b.dataset.category===cat.id));});
}
const grid=$('#category-grid');categories.forEach(cat=>{const b=document.createElement('button');b.className='category-btn';b.dataset.category=cat.id;const icon=document.createElement('span');icon.textContent=cat.icon;b.append(icon,document.createTextNode(cat.name));b.onclick=()=>{if(state.category!==cat.id){state.category=cat.id;state.from=cat.units[0].id;state.to=cat.units[1].id;}renderConversion();persist();renderFavorites();};grid.append(b);});
$('#convert-input').value=state.input;$('#convert-input').addEventListener('input',()=>{state.input=$('#convert-input').value;renderConversion();persist();});
$('#swap-units').onclick=()=>{[state.from,state.to]=[state.to,state.from];if(converted!==null){state.input=String(Number(converted.toPrecision(15)));$('#convert-input').value=state.input;}renderConversion();persist();};
$('#copy-conversion').onclick=()=>{if(converted!==null)copy(String(Number(converted.toPrecision(15))).replace('.',','));else toast('Введите корректное значение');};
$('#favorite-pair').onclick=()=>{const i=pairIndex();if(i===-1)state.favorites.push({category:state.category,from:state.from,to:state.to});else state.favorites.splice(i,1);persist();renderConversion();renderFavorites();};
function renderFavorites(){const list=$('#favorites-list');list.replaceChildren();if(!state.favorites.length){list.innerHTML='<p>Нажмите ☆, чтобы сохранить любимую пару единиц.</p>';return;}state.favorites.forEach(p=>{const c=categories.find(c=>c.id===p.category);const b=document.createElement('button');b.className='favorite-row';b.textContent=c.units.find(u=>u.id===p.from).symbol+' → '+c.units.find(u=>u.id===p.to).symbol;const s=document.createElement('span');s.textContent=c.name;b.append(s);b.onclick=()=>{Object.assign(state,p);renderConversion();persist();};list.append(b);});}
let picking='from',onlyFavorites=false;
function openPicker(side){picking=side;onlyFavorites=false;$('#unit-search').value='';$('#unit-dialog-title').textContent=(side==='from'?'Из какой единицы':'В какую единицу')+' · '+current().name;renderPicker();$('#unit-dialog').showModal();$('#unit-search').focus();}
$('#from-unit').onclick=()=>openPicker('from');$('#to-unit').onclick=()=>openPicker('to');
function renderPicker(){const list=$('#unit-list'),cat=current(),query=$('#unit-search').value.trim().toLocaleLowerCase('ru');list.replaceChildren();$('#all-units').classList.toggle('selected',!onlyFavorites);$('#favorite-units').classList.toggle('selected',onlyFavorites);const units=cat.units.filter(u=>(!onlyFavorites||state.unitFavorites.includes(cat.id+':'+u.id))&&(u.name+' '+u.symbol+' '+u.id).toLocaleLowerCase('ru').includes(query));if(!units.length){list.innerHTML='<p class="no-results">'+(onlyFavorites?'Добавьте единицы звёздочкой в списке «Все единицы».':'Единицы не найдены. Попробуйте другое название.')+'</p>';return;}units.forEach(u=>{const row=document.createElement('div');row.className='unit-row';const b=document.createElement('button');b.className='unit-choice';b.classList.toggle('selected',state[picking]===u.id);b.textContent=u.name;const small=document.createElement('small');small.textContent=u.symbol;b.append(small);b.onclick=()=>{state[picking]=u.id;renderConversion();persist();$('#unit-dialog').close();};const star=document.createElement('button');star.className='icon-btn';const id=cat.id+':'+u.id;star.setAttribute('aria-pressed',String(state.unitFavorites.includes(id)));star.setAttribute('aria-label',(state.unitFavorites.includes(id)?'Убрать из избранного: ':'В избранное: ')+u.name);star.innerHTML='<svg><use href="#i-star"/></svg>';star.onclick=()=>{const i=state.unitFavorites.indexOf(id);if(i===-1)state.unitFavorites.push(id);else state.unitFavorites.splice(i,1);persist();renderPicker();};row.append(b,star);list.append(row);});}
$('#unit-search').oninput=renderPicker;$('#all-units').onclick=()=>{onlyFavorites=false;renderPicker();};$('#favorite-units').onclick=()=>{onlyFavorites=true;renderPicker();};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.close).close());document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();}));
renderCalculator();renderHistory();renderFavorites();renderConversion();
let offlineReady=false;
function offlineStatus(){const text=offlineReady?(navigator.onLine?'Готов к офлайн':'Офлайн · всё работает'):(navigator.onLine?'Подготовка офлайн':'Офлайн не подготовлен');$('#offline-text').textContent=text;}
$('#offline-state').onclick=()=>toast(offlineReady?'Все файлы сохранены для работы без интернета':window.isSecureContext?'Офлайн-файлы ещё не сохранены. Оставьте приложение открытым.':'Для офлайн-режима нужен HTTPS или localhost');
window.addEventListener('online',offlineStatus);window.addEventListener('offline',offlineStatus);
if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;offlineStatus();}).catch(()=>{$('#offline-text').textContent='Офлайн недоступен';});}else $('#offline-text').textContent='Нужен HTTPS для офлайн';
let installEvent;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('#install-button').hidden=false;});$('#install-button').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('#install-button').hidden=true;}};
