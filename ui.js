const SVG = (d, vb='0 0 24 24') => '<svg viewBox="'+vb+'" fill="none" aria-hidden="true">'+d+'</svg>';
const icon = {
 top: SVG('<path d="m8 3 4 2 4-2 5 4-3 5-2-1v10H8V11l-2 1-3-5 5-4Z"/><path d="M9 4.5c1 3 5 3 6 0"/>'),
 bottom: SVG('<path d="M8 3h8l4 17H4L8 3Z"/><path d="M8 7h8M9.5 7 8 20m5-13 1 13m1-13 2.5 13"/>'),
 socks: SVG('<path d="M8 3h9v11l-3.8 3c-.1 3.8-5.6 5.5-7.9 2.2-1.6-2.3.1-4.1 2.7-5.4V3Z"/><path d="M8 7h9M8 10h9"/>'),
 gloves: SVG('<path d="M8 13V6a1.5 1.5 0 0 1 3 0v4-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6-2a1.5 1.5 0 0 1 3 0v6a5 5 0 0 1-5 5h-3c-2 0-3-1-4-3l-3-4c-1-2 1-3 3-1Z"/>'),
 mask: SVG('<path d="M5 7c4 2 10 2 14 0v8c-3 3-11 3-14 0V7Z"/><path d="M5 8H3v5l2 2m14-7h2v5l-2 2M8 11h8M8 14h8"/>'),
 avatar: SVG('<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v3"/>'),
 fabric: SVG('<path d="M4 6 12 3l8 3v12l-8 3-8-3V6Z"/><path d="m4 6 8 3 8-3M12 9v12M7.5 10l1.5.6m6 .1 1.5-.6M7.5 15l1.5.6m6 .1 1.5-.6"/>'),
 fit: SVG('<path d="M3 8h18v8H3zM7 8v3m5-3v5m5-5v3"/>'),
 full: SVG('<circle cx="12" cy="4.5" r="2.5"/><path d="m6 11 6-3 6 3m-6-3v7m0 0-3 6m3-6 3 6"/>'),
 face: SVG('<circle cx="12" cy="12" r="7.5"/><path d="M9 11h.1m5.8 0h.1m-6 3c1.6 1.8 4.4 1.8 6 0"/>'),
 arms: SVG('<path d="M3 9l5 2 4-5 4 5 5-2M12 6v13"/>'),
 waist: SVG('<path d="M6 4c1 3 1 5 0 8l-2 7h16l-2-7c-1-3-1-5 0-8M6 12h12"/>'),
 legs: SVG('<path d="M6 3h12l-2 18h-4l-1-12-1 12H6L6 3Z"/>'),
 orbit: SVG('<path d="M20 7a9 9 0 1 0 1 7M20 3v5h-5"/><path d="M8 12h8m-2-2 2 2-2 2"/>'),
 touch: SVG('<path d="M8 13V6a1.6 1.6 0 0 1 3.2 0v7l1.4-1c.9-.5 2-.2 2.7.4l1.6.5c1.4 0 2.6 1 2.6 2.4v1.2c0 3-2 5-5 5h-2.8c-2.4 0-4-1.8-5.1-3.7L4.5 14c-.7-1.5 1-2.8 2.2-1.7L8 13Z"/>')
};
const CATEGORIES=[
 {id:'bottom',name:'Низ',ico:'bottom',caption:'Юбки и шорты'},
 {id:'top',name:'Верх',ico:'top',caption:'Футболки и кофты'},
 {id:'socks',name:'Чулки',ico:'socks',caption:'Чулки и носки'},
 {id:'gloves',name:'Митенки',ico:'gloves',caption:'Руки'},
 {id:'mask',name:'Маски',ico:'mask',caption:'Лицо'},
 {id:'avatar',name:'Персонаж',ico:'avatar',caption:'Внешность'},
 {id:'fabric',name:'Ткань',ico:'fabric',caption:'Материал ткани'},
 {id:'fit',name:'Мерки',ico:'fit',caption:'Рост и посадка'}
];
const OPTIONS={
 top:[['hoodie','Худи'],['tee','Футболка'],['tank','Майка'],['cropTank','Кроп-майка'],['cropTee','Кроп-футболка'],['sweater','Свитер'],['cropJacket','Укороченная кофта'],['cardigan','Кардиган']],
 bottom:[['pleated','Юбка плиссе'],['aline','Юбка-трапеция'],['circle','Юбка-солнце'],['pencil','Юбка-карандаш'],['tiered','Ярусная юбка'],['shorts','Классические шорты'],['sportShorts','Спортивные'],['dolphin','Долфин-шорты'],['denimShorts','Джинсовые'],['bermuda','Бермуды']],
 sock:[['thigh','Высокие чулки'],['knee','До колена'],['calf','До икр'],['ankle','Носочки']],
 sockLayer:[['none','Без слоя'],['cuff','Манжеты'],['ribbed','Гетры'],['solid','Носки поверх']],
 glove:[['none','Без митенок'],['short','Короткие'],['long','Длинные'],['fishnet','Сеточка']],
 mask:[['none','Без маски'],['cloth','Тканевая'],['sport','Спортивная'],['medical','Медицинская']],
 fabric:[['cotton','Хлопок'],['knit','Трикотаж'],['silk','Шёлк'],['denim','Деним']],
 hairstyle:[['swept','Укладка'],['curly','Кудри'],['wavy','Волны']]
};
const OUTFITS=[
 {id:'lavender',title:'Лаванда',note:'Лавандовое худи, плиссе, высокие полосатые чулки с манжетами',colors:['#cbb0e9','#58506a','#f3e5ff'],patch:{top:'hoodie',topColor:'#cbb0e9',bottom:'pleated',bottomColor:'#58506a',sock:'thigh',sockLength:62,sockPattern:'stripes',sockBase:'#aa83d0',sockAccent:'#f3e5ff',sockLayer:'cuff',layerColor:'#f3e5ff',glove:'none',gloveColor:'#a68ac4',mask:'none',maskColor:'#bca8d7',fabric:'knit'}},
 {id:'cloud',title:'Небо',note:'Нежно-голубой кардиган, юбка-солнце, белые чулки',colors:['#bcd5ef','#9ab6dc','#faf3fb'],patch:{top:'cardigan',topColor:'#bcd5ef',bottom:'circle',bottomColor:'#9ab6dc',sock:'thigh',sockLength:60,sockPattern:'top',sockBase:'#faf3fb',sockAccent:'#a1c4e5',sockLayer:'none',layerColor:'#f8f5fb',glove:'short',gloveColor:'#bcd5ef',mask:'none',maskColor:'#a1c4e5',fabric:'silk'}},
 {id:'grunge',title:'Гранж',note:'Тёмная юбка, укороченная кофта, длинные митенки и маска',colors:['#51475c','#35303e','#aa91b6'],patch:{top:'cropJacket',topColor:'#51475c',bottom:'pleated',bottomColor:'#35303e',sock:'thigh',sockLength:65,sockPattern:'top',sockBase:'#40374f',sockAccent:'#aa91b6',sockLayer:'cuff',layerColor:'#51475c',glove:'long',gloveColor:'#35303e',mask:'cloth',maskColor:'#423846',fabric:'denim'}},
 {id:'pink',title:'Пудра',note:'Розовая кроп-майка, долфин-шорты, мягкие слоистые гетры',colors:['#e7a5c1','#a97c99','#ffecf4'],patch:{top:'cropTank',topColor:'#e7a5c1',bottom:'dolphin',bottomColor:'#a97c99',sock:'thigh',sockLength:65,sockPattern:'solid',sockBase:'#f4c5d9',sockAccent:'#fff0f5',sockLayer:'ribbed',layerColor:'#ffecf4',glove:'short',gloveColor:'#e7a5c1',mask:'none',maskColor:'#f4c5d9',fabric:'knit'}}
];
const PATTERNS=[['solid','Однотон'],['top','Две полосы'],['stripes','Полоски'],['stars','Звёзды']];
const PALETTE=['#c7a7e9','#f1abc9','#a9c9e8','#a7c6bd','#f3d6ae','#f8f2f3','#51475c'];
const SKINS=['#f5deca','#efd1b8','#d7ae94','#b98264','#8c5948','#704536','#f3d3c1'];
const HAIRS=['#423747','#2b2933','#765344','#ac775d','#d6af7d','#c7b3df','#d9a1b8'];
const EYES=['#655070','#51424d','#7d90ad','#719c92','#b68767','#ac8bbb','#382c3a'];
const CAMERAS=[['full','Весь образ','full'],['face','Лицо','face'],['arms','Руки','arms'],['waist','Талия','waist'],['legs','Ноги','legs']];
const VIEWS=[['front','Спереди'],['side','Сбоку'],['back','Сзади']];
const MODES=[['cloth','Ткань','touch'],['orbit','Вращение','orbit']];
const S=(x)=>String(x);
const byId=(x)=>document.getElementById(x);
const setText=(el,v)=>{v=String(v);if(el.textContent!==v)el.textContent=v};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function shape(d,detail='',fill='#cdb8e4'){return '<svg viewBox="0 0 48 48" aria-hidden="true" style="--art-fill:'+fill+'"><path d="'+d+'" fill="var(--art-fill)" stroke-linejoin="round"/>'+detail+'</svg>';}
function artwork(key,value){
 const seam=(d)=>'<path d="'+d+'" fill="none" stroke="#9d7abf" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>';
 if(key==='bottom'){
  switch(value){
   case 'pleated':return shape('M15 8h18l6 31c-10 3-20 3-30 0L15 8Z',seam('M15 13h18M18 13l-3 26m6-26-1 27m6-27 1 27m4-27 3 26'));
   case 'aline':return shape('M16 8h16l10 31c-12 4-24 4-36 0L16 8Z',seam('M16 13h16M10 35c9 4 19 4 28 0'));
   case 'circle':return shape('M18 8h12c0 12 11 14 14 29-10 7-30 7-40 0C7 22 18 20 18 8Z',seam('M18 13h12M11 37c4-5 7-8 7-18m10 0c0 10 4 14 8 18'));
   case 'pencil':return shape('M15 7h18l2 13-3 21H16l-3-21 2-13Z',seam('M15 12h18M25 41V29'));
   case 'tiered':return shape('M17 7h14l3 11 5 8 5 13c-13 4-27 4-40 0l5-13 5-8 3-11Z',seam('M13 18c7 3 15 3 22 0M9 27c10 3 20 3 30 0'));
   case 'dolphin':return shape('M13 8h22l6 25c-4 4-10 5-16 2l-1-6-1 6c-6 3-12 2-16-2L13 8Z',seam('M12 13h24M9 29c3 6 8 7 13 5m4 0c5 2 10 1 13-5M24 13v5m-3-4 3 4 3-4'),'#e3b9d2');
   default:{
    let y=value==='bermuda'?40:value==='sportShorts'?32:35;
    return shape('M12 8h24l4 '+(y-8)+'-14 3-2-13-2 13-14-3L12 8Z',seam('M12 13h24M24 13v10M15 17l-3 6m21-6 3 6'+(value==='denimShorts'?'M13 30l8 1m6 0 8-1':'')),value==='denimShorts'?'#b2c4dd':'#cdb8e4');
   }
  }
 }
 if(key==='top'){
  switch(value){
   case 'hoodie':return shape('M17 8c4-7 10-7 14 0l11 5-3 27-9-1-1-21h-10l-1 21-9 1-3-27 11-5Z',seam('M17 8c1 6 3 8 7 10 4-2 6-4 7-10M13 26h22M18 30h12l2 6H16z'));
   case 'tee':return shape('M14 8l6-3c1 4 7 4 8 0l6 3 10 8-6 10-6-4v20H16V22l-6 4-6-10 10-8Z',seam('M19 7c1 5 9 5 10 0M16 37h16'));
   case 'tank':return shape('M15 6h6c-1 6 7 6 6 0h6l-2 12 4 24H13l4-24-2-12Z',seam('M15 37h18'));
   case 'cropTank':return shape('M15 8h6c-1 7 7 7 6 0h6l-3 12 3 11H15l3-11-3-12Z',seam('M15.8 28h16.4M21 8c0 6 6 6 6 0'));
   case 'cropTee':return shape('M14 8l6-3c1 4 7 4 8 0l6 3 10 8-6 10-6-4v10H16V22l-6 4-6-10 10-8Z',seam('M19 7c1 5 9 5 10 0M16 28h16'));
   case 'sweater':return shape('M14 8l7-4h6l7 4 9 10-5 22-7-1V18H17v21l-7 1-5-22 9-10Z',seam('M20 7c1 3 7 3 8 0M18 34h12M18 38h12M8 36l6 1m20 0 6-1'));
   case 'cropJacket':return shape('M15 7l7-3h4l7 3 10 11-5 13-7-2v5H17v-5l-7 2-5-13 10-11Z',seam('M24 6v28M18 7l6 9 6-9M17 25l5-2m4 0 5 2'));
   case 'cardigan':return shape('M16 6l5-3h6l5 3 10 10-3 24-8-1v2H17v-2l-8 1-3-24L16 6Z',seam('M16 6l8 12 8-12M24 18v23M20 26h1m-1 6h1M17 37h14'));
  }
 }
 if(key==='sock'){
  const top=value==='thigh'?3:value==='knee'?8:value==='calf'?14:24;
  return shape('M16 '+top+'h15v23l-6 5c-1 7-11 11-16 4-4-6 1-9 7-12V'+top+'Z',seam('M16 '+(top+4)+'h15M16 '+(top+8)+'h15'));
 }
 if(key==='sockLayer'){
  if(value==='none')return shape('M18 7h13v20l-7 6c-3 6-13 6-15 1-2-4 2-7 6-9L18 7Z',seam('M8 40 40 8'),'#eee8f2');
  if(value==='cuff')return shape('M15 12c5-2 13-2 19 0l-1 12H16l-1-12Z',seam('M16 15h17M16 18h17M16 21h17'));
  if(value==='ribbed')return shape('M15 5h17l-1 36H16L15 5Z',seam('M19 6v34m4-34v34m4-34v34M15 10h17M16 36h15'));
  return shape('M16 22h15v10l-5 6c-6 5-15 2-16-2-1-4 2-6 6-7v-7Z',seam('M16 26h15M16 29h15'));
 }
 if(key==='glove'){
  if(value==='none')return shape('M16 13v-7h4v9-12h4v12-10h4v10-6h4v8h4v11c-3 6-13 7-18 3L8 24l4-3 4 4V13Z',seam('M9 40 39 8'),'#eee8f2');
  return shape('M16 13v-7h4v9-12h4v12-10h4v10-6h4v8h4v11c-3 6-13 7-18 3L8 24l4-3 4 4V13Z',seam(value==='fishnet'?'M15 20l17 16m-19-10 13 13m5-19-14 15m18-8-12 12':value==='long'?'M18 24h15M18 29h15M18 34h15':'M18 32h15'));
 }
 if(key==='mask'){
  const d='M10 13c10 4 18 4 28 0v17c-6 8-22 8-28 0V13Z';
  return shape(d,seam(value==='none'?'M7 39 41 6':value==='sport'?'M10 24c7-4 21-4 28 0':value==='medical'?'M13 20h22M13 25h22M13 30h22':'M13 22h22m-20 7h18'),value==='none'?'#eee8f2':'#cdb8e4');
 }
 if(key==='hairstyle'){
  if(value==='curly')return shape('M10 19c-5-4-4-10 1-12 1-6 7-7 11-3 4-5 10-3 12 0 6-1 10 4 9 8 5 4 2 11-3 13l-2 8-8 4-9-6-9 3-3-9Z',seam('M11 13c4-4 8 0 5 4s-7 0-5-4m9-5c4-4 7 1 4 4s-7 1-4-4m10 2c5-2 7 3 4 6s-6-1-4-6m-8 11c4-3 8 2 4 5s-8-2-4-5'),'#a88abd');
  if(value==='wavy')return shape('M8 21C5 8 14 3 24 3s19 7 17 20c-1 7-4 11-9 14l-2-10c-4 0-6-8-11-6-4 2-4 8-7 10Z',seam('M10 17c7-9 18-10 27-2M10 24c7-8 17-9 28-3M15 9c5-2 10-1 14 2'),'#b198c9');
  return shape('M9 21C5 8 14 3 24 3s18 6 18 17l-3 11-8 3-2-11-12 7-5 6-4-11Z',seam('M11 17c5-9 12-11 23-9M15 25c9-2 16-8 22-13'),'#b5a0cb');
 }
 if(key==='fabric'){
  const d='M7 11c9-7 24-7 34 0l-4 27c-10 5-18-3-30 0V11Z';
  return shape(d,seam(value==='knit'?'M10 17l28 14M10 23l28 14M17 11l-4 25m11-27-4 29m12-27-4 27':value==='silk'?'M9 18c9 6 17-4 29 3M10 30c10 5 17-5 27 0':value==='denim'?'M11 15h26M11 20h26M11 25h26M11 30h26M11 35h24':'M13 15h24M13 22h24M13 29h24'),value==='denim'?'#aec3dd':value==='silk'?'#e3c3dc':'#cdb8e4');
 }
 return icon.top;
}
function node(tag,cls='',html=''){const el=document.createElement(tag);if(cls)el.className=cls;if(html)el.innerHTML=html;return el;}
function button(cls,html,title){const el=node('button',cls,html);el.type='button';if(title)el.title=title;return el;}
function cap(el,key,value){el.dataset.key=key;el.dataset.value=value;el.setAttribute('aria-pressed','false');}
function titleBlock(title,caption=''){const h=node('div','panel-head');const t=node('h3');t.textContent=title;h.append(t);if(caption){const sub=node('span');sub.textContent=caption;h.append(sub)}return h;}
function caption(text){const p=node('p','field-note');p.textContent=text;return p;}
function section(target,title,hint=''){const s=node('section','control-section');if(title)s.append(titleBlock(title,hint));target.append(s);return s;}
function updateRangeVisual(wrap,value){const input=wrap.querySelector('input'), out=wrap.closest('.range-control').querySelector('output');const min=Number(input.min),max=Number(input.max);let n=clamp(Number(value),min,max);if(!Number.isFinite(n))return;input.value=S(n);wrap.style.setProperty('--pct',S((n-min)/(max-min)));out.value=S(n)+' '+input.dataset.unit;out.textContent=out.value;}
function range(target,key,label,min,max,unit,hint,onChange,getState){
 const control=node('div','range-control');const head=node('div','range-heading');const lab=node('label','field-label');const id='range-'+key;lab.setAttribute('for',id);lab.textContent=label;
 const out=node('output');out.setAttribute('for',id);head.append(lab,out);
 const wrap=node('div','range-wrap');const fill=node('span','range-fill'),thumb=node('span','range-thumb');const input=node('input');input.id=id;input.className='range-input';input.type='range';input.min=S(min);input.max=S(max);input.step='1';input.dataset.key=key;input.dataset.unit=unit;input.setAttribute('aria-label',label);wrap.append(fill,thumb,input);
 const limits=node('div','range-limits');limits.innerHTML='<span>'+min+' '+unit+'</span><span>'+max+' '+unit+'</span>';control.append(head,wrap,limits);if(hint)control.append(caption(hint));target.append(control);
 let frame=0,drag=null;
 const cancel=()=>{if(frame){cancelAnimationFrame(frame);frame=0}};
 const change=(v)=>{v=clamp(Math.round(v),min,max);if(Number(input.value)===v && input.dataset.last===S(v))return;updateRangeVisual(wrap,v);input.dataset.last=S(v);onChange({[key]:v});};
 const position=(e)=>{const r=input.getBoundingClientRect();return min+clamp((e.clientX-r.left)/Math.max(r.width,1),0,1)*(max-min)};
 input.addEventListener('input',()=>{cancel();change(Number(input.value));});
 input.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();cancel();input.focus({preventScroll:true});const initial=Number(input.value);const destination=Math.round(position(e));drag={id:e.pointerId,x:e.clientX,moved:false};try{input.setPointerCapture(e.pointerId)}catch{};const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const threshold=(max-min)*13/Math.max(input.getBoundingClientRect().width,1);if(reduced||Math.abs(initial-destination)<=threshold){change(destination);return}const start=performance.now();const tick=(now)=>{const p=Math.min(1,(now-start)/170);change(initial+(destination-initial)*(1-Math.pow(1-p,3)));if(p<1)frame=requestAnimationFrame(tick);else frame=0};frame=requestAnimationFrame(tick)});
 input.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(Math.abs(e.clientX-drag.x)>3||drag.moved){drag.moved=true;cancel();change(position(e))}});
 const end=e=>{if(drag?.id!==e.pointerId)return;if(drag.moved||e.type==='pointercancel')cancel();if(e.type==='pointerup'&&drag.moved)change(position(e));drag=null};
 input.addEventListener('pointerup',end);input.addEventListener('pointercancel',end);input.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null});
 input.addEventListener('keydown',()=>cancel());
 updateRangeVisual(wrap,getState()[key]??min);input.dataset.last=input.value;
}
function color(target,key,label,palette,onChange,getState){
 const line=node('div','color-line');const lab=node('span','field-label');lab.textContent=label;
 const p=node('div','palette');p.setAttribute('role','group');p.setAttribute('aria-label',label);
 const values=palette.slice();
 for(const hex of values){const b=button('swatch','<span style="--swatch:'+hex+'"></span>',label+' '+hex);cap(b,key,hex);b.setAttribute('aria-label',label+' '+hex);b.addEventListener('click',()=>onChange({[key]:hex}));p.append(b)}
 const custom=node('label','swatch custom',SVG('<path d="M12 5v14M5 12h14"/>'));custom.title='Свой цвет';const input=node('input');input.type='color';input.dataset.key=key;input.value=getState()[key]||palette[0];input.setAttribute('aria-label',label+' — свой цвет');input.addEventListener('input',()=>onChange({[key]:input.value}));custom.append(input);p.append(custom);line.append(lab,p);target.append(line);
}
function optionGrid(target,key,opts,onChange){
 const grid=node('div','option-grid');grid.dataset.optionKey=key;grid.setAttribute('role','group');grid.setAttribute('aria-label',({'top':'Верх одежды','bottom':'Низ одежды','sock':'Первый слой чулок','sockLayer':'Второй слой чулок','glove':'Митенки','mask':'Маски','fabric':'Материал','hairstyle':'Причёска'})[key]||key);
 for(const [id,title] of opts){const b=button('option-card','','Выбрать: '+title);cap(b,key,id);const art=node('span','option-art',artwork(key,id));const text=node('small');text.textContent=title;b.append(art,text);b.addEventListener('click',()=>{if(key==='sock'){const len={thigh:62,knee:45,calf:32,ankle:20}[id];onChange({sock:id,sockLength:len});}else onChange({[key]:id});});grid.append(b)}target.append(grid);
}
function patternGrid(target,onChange){const grid=node('div','pattern-grid');for(const [id,title] of PATTERNS){const b=button('','<span class="pattern-box" data-pattern="'+id+'"></span>');const txt=node('span');txt.textContent=title;b.append(txt);cap(b,'sockPattern',id);b.addEventListener('click',()=>onChange({sockPattern:id}));grid.append(b)}target.append(grid);}
const FIT_TEXT={tight:'Тесная',warn:'Плотная',loose:'Свободная',good:'Комфортная'};
export function createUI({state,onChange,onCamera,onReset,onSave,onRotate,onLegacy}){
 let latest=state,category='bottom',timer=0,sceneFailed=false;
 const getState=()=>latest;
 const panel=byId('categoryPanel'), tabs=byId('categoryControls');
 function emit(patch){if(onChange)onChange(patch);}
 const presets=byId('presetControls');if(presets){for(const look of OUTFITS){const b=button('preset-button','',look.note);b.dataset.preset=look.id;b.setAttribute('aria-label',look.title+': '+look.note);b.setAttribute('aria-pressed','false');const sample=node('span','preset-sample');sample.style.setProperty('--p1',look.colors[0]);sample.style.setProperty('--p2',look.colors[1]);sample.style.setProperty('--p3',look.colors[2]);const name=node('span');name.textContent=look.title;b.append(sample,name);b.addEventListener('click',()=>emit({...look.patch}));presets.append(b)}}
 const controls=(id,defs,key,callback)=>{const el=byId(id);el.replaceChildren();for(const [value,title,ico] of defs){const b=button('segment', (ico?icon[ico]:'')+'<span>'+title+'</span>');cap(b,key,value);b.setAttribute('aria-label',title);b.addEventListener('click',()=>callback(value));el.append(b)}};
 controls('cameraControls',CAMERAS,'camera',v=>onCamera?onCamera(v):emit({camera:v}));
 controls('viewControls',VIEWS,'view',v=>onRotate?onRotate(v):emit({view:v}));
 controls('modeControls',MODES,'mode',v=>emit({mode:v}));
 for(const c of CATEGORIES){const b=button('category-tab',icon[c.ico]+'<span>'+c.name+'</span>',c.caption);b.id='tab-'+c.id;b.setAttribute('role','tab');b.setAttribute('aria-selected','false');b.setAttribute('aria-controls','categoryPanel');b.dataset.category=c.id;b.addEventListener('click',()=>select(c.id));b.addEventListener('keydown',e=>{const n=CATEGORIES.findIndex(v=>v.id===c.id);let i=e.key==='ArrowRight'?n+1:e.key==='ArrowLeft'?n-1:e.key==='ArrowDown'?n+4:e.key==='ArrowUp'?n-4:e.key==='Home'?0:e.key==='End'?CATEGORIES.length-1:-1;if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();i=(i+CATEGORIES.length)%CATEGORIES.length;select(CATEGORIES[i].id);byId('tab-'+CATEGORIES[i].id).focus()});tabs.append(b)}
 function select(id){category=id;for(const b of tabs.querySelectorAll('button')){const selected=b.dataset.category===id;b.setAttribute('aria-selected',S(selected));b.tabIndex=selected?0:-1;}panel.setAttribute('aria-labelledby','tab-'+id);renderPanel();update(latest);}
 function renderPanel(){
  panel.replaceChildren();
  if(category==='bottom'||category==='top'){
   panel.append(titleBlock(category==='bottom'?'Юбки и шорты':'Футболки и кофты',OPTIONS[category].length+' вариантов'));optionGrid(panel,category,OPTIONS[category],emit);
   const s=section(panel,'Цвет модели','Выбери свой');color(s,category+'Color','Основной цвет',PALETTE,emit,getState);
   s.append(caption('Ткани реагируют на касание и возвращаются в исходную форму.'));
  }else if(category==='socks'){
   panel.append(titleBlock('Чулки и носки',OPTIONS.sock.length+' варианта'));optionGrid(panel,'sock',OPTIONS.sock,emit);
   const s=section(panel,'Высота и посадка');range(s,'sockLength','Высота чулок',20,80,'см','',emit,getState);
   range(s,'sockFit','Посадка',60,120,'%','Меньшее значение — более тесная условная посадка.',emit,getState);
   const colors=section(panel,'Первый слой','Цвета и рисунок');color(colors,'sockBase','Основа',PALETTE,emit,getState);color(colors,'sockAccent','Акцент',PALETTE,emit,getState);colors.append(titleBlock('Рисунок','4 варианта'));patternGrid(colors,emit);
   const outer=section(panel,'Второй слой','Носки поверх чулок');optionGrid(outer,'sockLayer',OPTIONS.sockLayer,emit);color(outer,'layerColor','Цвет второго слоя',PALETTE,emit,getState);outer.append(caption('Второй слой можно сочетать с любыми чулками и рисунками первого.'));
  }else if(category==='gloves'||category==='mask'){
   const key=category==='gloves'?'glove':'mask';panel.append(titleBlock(category==='gloves'?'Митенки':'Маски',OPTIONS[key].length+' варианта'));optionGrid(panel,key,OPTIONS[key],emit);
   const s=section(panel,'Цвет аксессуара');color(s,key+'Color','Основной цвет',PALETTE,emit,getState);s.append(caption('Одежда и аксессуары реагируют на движение в 3D-сцене.'));
  }else if(category==='avatar'){
   panel.append(titleBlock('Внешность','Своя палитра'));
   color(panel,'skin','Тон кожи',SKINS,emit,getState);color(panel,'hair','Цвет волос',HAIRS,emit,getState);color(panel,'eye','Цвет глаз',EYES,emit,getState);
   const hairStyles=section(panel,'Причёска','3 варианта');optionGrid(hairStyles,'hairstyle',OPTIONS.hairstyle,emit);
   const s=section(panel,'Пропорции');range(s,'height','Рост',145,200,'см','Модель плавно меняет высоту; пропорции условны.',emit,getState);
  }else if(category==='fabric'){
   panel.append(titleBlock('Материал','4 вида'));optionGrid(panel,'fabric',OPTIONS.fabric,emit);
   const descriptions=['Хлопок — мягкий и умеренно подвижный.','Трикотаж — эластичный, мягко возвращается.','Шёлк — лёгкий, быстрее колышется.','Деним — плотный, меньше отклоняется.'];const s=section(panel,'Как ведёт себя ткань');
   for(const desc of descriptions)s.append(caption(desc));s.append(caption('В режиме «Ткань» проведи по одежде или потяни за неё. Это игровая деформация, не физико-инженерный расчёт.'));
  }else if(category==='fit'){
   panel.append(titleBlock('Рост и мерки','Условная модель'));
   range(panel,'height','Рост персонажа',145,200,'см','',emit,getState);range(panel,'sockLength','Высота чулок',20,80,'см','',emit,getState);range(panel,'sockFit','Посадка',60,120,'%','Условный процент регулирует натяжение ткани. Не медицинская шкала.',emit,getState);
   panel.append(caption('Для реальной примерки всегда сверяй сантиметровые мерки с таблицей производителя конкретного изделия.'));
   const link=node('a','','Открыть настоящую таблицу мерок в 2D');link.href='./legacy.html';link.style.fontSize='13px';link.style.fontWeight='750';panel.append(link);
  }
 }
 function update(next){latest=next||latest;
  if(presets)for(const b of presets.querySelectorAll('[data-preset]')){const outfit=OUTFITS.find(x=>x.id===b.dataset.preset);const active=S(Boolean(outfit&&Object.entries(outfit.patch).every(([k,v])=>latest[k]===v)));if(b.getAttribute('aria-pressed')!==active)b.setAttribute('aria-pressed',active)}
  for(const el of document.querySelectorAll('[data-key][data-value]')){const v=latest[el.dataset.key]??(el.dataset.key==='mode'?'cloth':null);const pressed=S(S(v).toLowerCase()===el.dataset.value.toLowerCase());if(el.getAttribute('aria-pressed')!==pressed)el.setAttribute('aria-pressed',pressed)}
  for(const i of panel.querySelectorAll('input[data-key]')){const v=latest[i.dataset.key];if(v===undefined||v===null)continue;if(i.type==='range'){updateRangeVisual(i.parentElement,v);i.dataset.last=S(i.value)}else if(i.type==='color'&&/^#[0-9a-f]{6}$/i.test(v)){if(i.value.toLowerCase()!==v.toLowerCase())i.value=v;const isPreset=[...i.parentElement.parentElement.querySelectorAll('button[data-value]')].some(b=>b.dataset.value.toLowerCase()===v.toLowerCase());i.parentElement.dataset.active=S(!isPreset);i.parentElement.style.setProperty('--custom-value',v);const n=parseInt(v.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;i.parentElement.style.setProperty('--custom-ink',r*.299+g*.587+b*.114>145?'#493858':'#fff');}}
  const mode=latest.mode||'cloth';const compactHint=byId('compactGestureHint');if(compactHint)compactHint.textContent=mode==='orbit'?'Тяни для вращения':'Тяни ткань';if(!sceneFailed)byId('gestureHint').textContent=mode==='orbit'?'Тяни по сцене, чтобы вращать модель. Колёсико мыши или два пальца изменяют масштаб.':'Возьмись за ткань и потяни, чтобы собрать складки. Тяни свободную область для вращения.';
  const value=clamp(Number(latest.sockFit)||100,60,120);const style=value<77?'tight':value<90?'warn':value>108?'loose':'good';
  setText(byId('fitText'),FIT_TEXT[style]);setText(byId('fitPercent'),S(value)+'%');if(byId('fitSummary').dataset.tone!==style){byId('fitSummary').dataset.tone=style;
  byId('fitBadge').innerHTML=style==='tight'||style==='warn'?SVG('<path d="M12 5v9m0 4h.1"/>'):SVG('<path d="m6 12 4 4 8-8"/>');}
  byId('fitIndicator').style.left=S((value-60)/60*100)+'%';
  byId('fitMeter').setAttribute('aria-label','Игровая посадка: '+FIT_TEXT[style]+', '+value+' процентов');
 }
 function toast(msg){const t=byId('toast');t.textContent=msg;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),2300);}
 function showError(message){sceneFailed=true;const err=byId('sceneError');err.hidden=false;byId('sceneErrorMessage').textContent=message||'Не удалось загрузить 3D-графику. Попробуй обновить страницу.';const badge=document.querySelector('.studio-live');if(badge)badge.innerHTML='<span style="background:#c995aa"></span> 3D недоступно';byId('gestureHint').textContent='3D недоступно в этом браузере. Открой прежнюю 2D-версию.';byId('saveBtn').disabled=true;for(const id of ['cameraControls','viewControls','modeControls'])for(const b of byId(id).querySelectorAll('button'))b.disabled=true;}
 byId('resetBtn').addEventListener('click',()=>{onReset?.();toast('Настройки сброшены')});
 byId('saveBtn').addEventListener('click',async()=>{try{await onSave?.()}catch(e){console.warn(e);toast('Не удалось сохранить образ')}});
 if(onLegacy){byId('legacyBtn').addEventListener('click',e=>{e.preventDefault();onLegacy()})}
 const jump=()=>byId('model').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 byId('jumpModel').addEventListener('click',jump);byId('jumpModelBottom').addEventListener('click',jump);
 select(category);
 return {update,showError,toast,notify:toast};
}
