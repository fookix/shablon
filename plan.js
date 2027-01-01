'use strict';
(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const NS='http://www.w3.org/2000/svg',svg=$('#plan'),stage=$('#stage'),pointsHost=$('#points');
const state={w:500,h:360,ceiling:270,items:[],sel:1,next:7,light:true,add:false};
const markerNodes=new Map(),beamNodes=new Map();
const kinds={n:{label:'Узкий',angle:36,flux:400},w:{label:'Широкий',angle:60,flux:600}};
const nf=new Intl.NumberFormat('ru-RU'),decimal=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:2});
const met=cm=>decimal.format(cm/100),dash=v=>nf.format(v);
const initial=()=>[{id:1,x:100,y:90,k:'n'},{id:2,x:250,y:90,k:'w'},{id:3,x:400,y:90,k:'n'},{id:4,x:100,y:270,k:'n'},{id:5,x:250,y:270,k:'w'},{id:6,x:400,y:270,k:'n'}];
state.items=initial();
const mode=(m)=>{state.add=m;stage.classList.toggle('adding',m);$('#add').setAttribute('aria-pressed',String(m));$('#add span').textContent=m?'Отменить добавление':'Добавить точку';svg.setAttribute('tabindex',m?'0':'-1');};
const tell=t=>$('#msg').textContent=t;
function node(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs||{}))e.setAttribute(k,v);if(parent)parent.append(e);return e}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),snap=x=>Math.round(x/5)*5;
function roomPoint(x,y){return [clamp(snap(x),10,state.w-10),clamp(snap(y),10,state.h-10)]}
const pos=(x,y)=>new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse());
const selected=()=>state.items.find(i=>i.id===state.sel);
const used=(x,y,id)=>state.items.some(i=>i.id!==id&&i.x===x&&i.y===y);
function diameter(i){return 2*(state.ceiling-80)*Math.tan(kinds[i.k].angle*Math.PI/360)}
function vacant(x,y,id){let a=roomPoint(x,y);if(!used(a[0],a[1],id))return a;for(let radius=5;radius<=Math.max(state.w,state.h);radius+=5){for(const [dx,dy] of [[radius,0],[-radius,0],[0,radius],[0,-radius],[radius,radius],[-radius,radius],[radius,-radius],[-radius,-radius]]){const o=roomPoint(x+dx,y+dy);if(!used(o[0],o[1],id))return o}}return null}
function move(i,x,y,announce=false){let [a,b]=roomPoint(x,y);if(used(a,b,i.id)){if(announce)tell('Это место занято другой точкой.');return} if(i.x===a&&i.y===b){if(announce)tell('Точка уже на границе поля.');return}
 i.x=a;i.y=b;draw();if(announce)tell('Точка '+i.id+': X '+met(a)+' м, Y '+met(b)+' м.')}
function addAt(x,y){if(state.items.length>=18){tell('В учебном эскизе не больше 18 точек.');mode(false);return}
 const a=vacant(x,y);if(!a)return;const item={id:state.next++,x:a[0],y:a[1],k:'n'};state.items.push(item);state.sel=item.id;mode(false);draw();tell('Добавлена точка '+item.id+'. Меняйте тип и координаты в штампе.');markerNodes.get(item.id)?.focus({preventScroll:true});}
function setSelected(id,focus=false){if(!state.items.some(i=>i.id===id))return;state.sel=id;draw();if(focus)markerNodes.get(id)?.focus({preventScroll:true});}
function checkDimensions(){
 let w=$('#width').valueAsNumber,h=$('#length').valueAsNumber,c=$('#height').valueAsNumber;
 const inputs=[$('#width'),$('#length'),$('#height')],valid=inputs.every(e=>e.validity.valid&&Number.isFinite(e.valueAsNumber));
 if(!valid){$('#sizeNote').textContent='Ширина и длина 2–8 м; высота 2,2–4 м. Шаг 0,1 м. План пока не изменён.';return false}
 $('#sizeNote').textContent='';let nw=Math.round(w*100),nh=Math.round(h*100),nc=Math.round(c*100);
 if(nw!==state.w||nh!==state.h){const oldw=state.w,oldh=state.h,old=state.items.slice();state.w=nw;state.h=nh;state.items=[];
  previous=null;$('#schemeUndo').disabled=true;old.forEach(i=>{let p=vacant(i.x*nw/oldw,i.y*nh/oldh);if(p){i.x=p[0];i.y=p[1];state.items.push(i)}});tell('Размер плана изменён; точки сдвинуты пропорционально новым стенам.')}
 state.ceiling=nc;draw(true);return true
}
for(const id of ['width','length','height'])$('#'+id).addEventListener('change',()=>{if(!checkDimensions()){const bad=['width','length','height'].filter(key=>{const e=$('#'+key);return !e.validity.valid||!Number.isFinite(e.valueAsNumber)}),labels={width:'Ширина',length:'Длина',height:'Высота потолка'};const details=bad.map(key=>labels[key]+': '+$('#'+key).min.replace('.',',')+'–'+$('#'+key).max.replace('.',',')+' м, шаг 0,1 м').join('; ');$('#width').value=state.w/100;$('#length').value=state.h/100;$('#height').value=state.ceiling/100;$('#sizeNote').textContent=details+'. Недопустимый размер не применён, восстановлено предыдущее значение.'}});
function measureLine(x1,y1,x2,y2,label,tx,ty){return '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="#b4b1be" stroke-width=".85" fill="none"/><path d="M'+(x1-3)+' '+(y1+3)+'L'+(x1+3)+' '+(y1-3)+'M'+(x2-3)+' '+(y2+3)+'L'+(x2+3)+' '+(y2-3)+'" stroke="#bfbbcd" stroke-width="1.2"/><text x="'+tx+'" y="'+ty+'" text-anchor="middle" class="measure">'+label+'</text>'}
let oldBox='';
function frame(){
 let w=state.w,h=state.h,box=[-70,-54,w+115,h+111].join(' ');
 if(oldBox!==box){svg.setAttribute('viewBox',box);oldBox=box}
 $('#clipRect').setAttribute('width',w);$('#clipRect').setAttribute('height',h);
 $('#walls').innerHTML='<rect x="-5" y="-5" width="'+(w+10)+'" height="'+(h+10)+'" fill="#e1e2cf"/><rect width="'+w+'" height="'+h+'" fill="#2d2b39" stroke="#c3bfd0" stroke-width=".8"/><rect width="'+w+'" height="'+h+'" fill="url(#major)"/>';
 let html='<path d="M0 -8V-24M'+w+' -8V-24M-8 0H-28M-8 '+h+'H-28" stroke="#b4b1be" stroke-width=".75"/>'+measureLine(0,-19,w,-19,met(w)+' м',w/2,-24)+measureLine(-24,0,-24,h,met(h)+' м',-35,h/2);
 html+='<path d="M0 '+(h+26)+'H100M0 '+(h+22)+'V'+(h+30)+'M50 '+(h+22)+'V'+(h+30)+'M100 '+(h+22)+'V'+(h+30)+'" stroke="#e2ddc5" stroke-width="1.2" fill="none"/><text x="50" y="'+(h+43)+'" class="measure" text-anchor="middle">1 м</text><text x="'+w+'" y="'+(h+33)+'" class="measure" text-anchor="end">X → · Y ↓</text>';
 $('#scale').innerHTML=html;updateHit();
}
function updateHit(){
 const m=svg.getScreenCTM();if(!m)return;const sx=Math.hypot(m.a,m.b);
 const hit=Math.max(10,20/sx);svg.style.setProperty('--label-size',Math.max(10,9/sx)+'px');svg.style.setProperty('--plot-text',Math.max(12,10/sx)+'px');markerNodes.forEach(g=>g.querySelector('.hit').setAttribute('r',hit));
}
function publish(){const n=state.items.length,standard=[4,6].includes(n);let desired=[],id=1;
 if(standard)for(const yf of [.25,.75])for(const xf of n===4?[.25,.75]:[.2,.5,.8]){const [x,y]=roomPoint(xf*state.w,yf*state.h);desired.push({x,y,k:n===6&&xf===.5?'w':'n'})}
 const preset=standard&&desired.every(test=>state.items.some(i=>i.x===test.x&&i.y===test.y&&i.k===test.k))?n:null;
 document.dispatchEvent(new CustomEvent('ploskost:state',{detail:{w:state.w,h:state.h,items:state.items.map(v=>({...v})),preset}}));
}
document.addEventListener('ploskost:read',publish);
function draw(reframe=false){
 if(reframe||!oldBox)frame();
 const i=selected();const w=state.w,h=state.h;
 let guides='';
 if(i){guides='<path class="guide selected" d="M0 '+i.y+'H'+i.x+'V0"/><text class="measure sel" x="'+(i.x/2)+'" y="'+(i.y-4)+'" text-anchor="middle">'+met(i.x)+' м</text><text class="measure sel" x="'+(i.x+5)+'" y="'+(i.y/2)+'">'+met(i.y)+' м</text>'}
 $('#dims').innerHTML=guides;
 for(const [id,g] of markerNodes){if(!state.items.some(i=>i.id===id)){g.remove();markerNodes.delete(id);beamNodes.get(id)?.remove();beamNodes.delete(id)}}
 for(const v of state.items){
  if(!markerNodes.has(v.id)){const beam=node('circle',{class:'beam'},$('#beams'));beamNodes.set(v.id,beam);const g=node('g',{class:'point',role:'button',tabindex:'0','data-id':v.id},pointsHost);
   node('circle',{class:'hit',r:20},g);node('circle',{class:'focusRing',r:13,fill:'none',stroke:'transparent'},g);node('circle',{class:'center',r:8},g);node('path',{class:'mark'},g);node('text',{x:11,y:-11},g).textContent=('0'+v.id).slice(-2);markerNodes.set(v.id,g);
   g.addEventListener('focus',()=>{if(state.sel!==v.id)setSelected(v.id)});
   g.addEventListener('keydown',e=>{const d={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];if(d){e.preventDefault();move(v,v.x+d[0],v.y+d[1],true)}else if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(v.id)}else if(e.key==='Delete'){e.preventDefault();setSelected(v.id);removeSelected()}});
  }
  const g=markerNodes.get(v.id),beam=beamNodes.get(v.id),is=v.id===state.sel;
  g.setAttribute('transform','translate('+v.x+' '+v.y+')');g.setAttribute('aria-label','Точка '+v.id+', '+kinds[v.k].label.toLowerCase()+' светильник, X '+met(v.x)+' м, Y '+met(v.y)+' м');g.setAttribute('aria-pressed',String(is));g.classList.toggle('selected',is);
  g.querySelector('.mark').setAttribute('d',v.k==='n'?'M-4 0H4M0-4V4':'M0-4a4 4 0 1 0 0 8 4 4 0 1 0 0-8');
  beam.setAttribute('cx',v.x);beam.setAttribute('cy',v.y);beam.setAttribute('r',diameter(v)/2);beam.dataset.kind=v.k;beam.classList.toggle('active',is);beam.style.display=state.light?'':'none';
 }
 updateHit();
 const options=$('#select'),keys=state.items.map(o=>o.id).join(',');
 if(options.dataset.keys!==keys){options.replaceChildren(...state.items.map(v=>{let op=document.createElement('option');op.value=v.id;op.textContent='№ '+('0'+v.id).slice(-2);return op}));options.dataset.keys=keys}
 options.disabled=!i;options.value=i?String(i.id):'';
 for(const key of ['x','y']){const inp=$('#'+key);inp.disabled=!i;inp.min='.1';inp.max=(key==='x'?w-10:h-10)/100;inp.value=i?i[key]/100:''}
 all('input[name=kind]').forEach(e=>{e.disabled=!i;e.checked=Boolean(i&&e.value===i.k)});$('#remove').disabled=!i;
 let n=state.items.filter(v=>v.k==='n').length,a=state.items.length-n,flux=n*400+a*600;
 $('#area').textContent=decimal.format(w*h/10000)+' м²';let count=state.items.length;$('#countCaption').textContent=count+' '+(count===1?'светильник':count>=2&&count<=4?'светильника':'светильников');
 $('#nCount').textContent=n+' шт.';$('#wCount').textContent=a+' шт.';$('#nFlux').textContent=dash(n*400)+' лм';$('#wFlux').textContent=dash(a*600)+' лм';$('#total').textContent=count+' шт.';$('#flux').textContent=dash(flux)+' лм';
 $('#layout').setAttribute('aria-pressed',String(!state.light));$('#lighting').setAttribute('aria-pressed',String(state.light));
 $('#viewNote').textContent=state.light?'Пятна: условные конусы на высоте 0,8 м от пола, не карта яркости.':'Разметка центров светильников. Расстояния от левой и верхней стен.';
 $('#add').disabled=count>=18;$('#editor').dataset.empty=i?'false':'true';publish();
}
let previous=null;
function swapScheme(n){
 const old=state.items.map(v=>({...v}));
 if(n){previous={items:old,sel:state.sel};state.items=[];let id=1;
 for(const yf of [.25,.75])for(const xf of n===4?[.25,.75]:[.2,.5,.8]){const [x,y]=roomPoint(xf*state.w,yf*state.h);state.items.push({id:id++,x,y,k:n===6&&xf===.5?'w':'n'})}state.sel=1;}
 else if(previous){state.items=previous.items.map(v=>({...v}));state.sel=previous.sel;previous=null;}else return;
 for(const g of markerNodes.values())g.remove();for(const b of beamNodes.values())b.remove();markerNodes.clear();beamNodes.clear();
 state.next=Math.max(0,...state.items.map(v=>v.id))+1;mode(false);draw(true);
 $('#schemeUndo').disabled=!previous;tell(n?'Расставлены '+n+(n===4?' светильника.':' светильников.')+' Можно передвигать каждую точку.':'Предыдущий план восстановлен.');
}
$('#schemeFour').onclick=()=>swapScheme(4);$('#schemeSix').onclick=()=>swapScheme(6);$('#schemeUndo').onclick=()=>swapScheme(0);
let drag=null,down=null;
svg.addEventListener('pointerdown',e=>{
 const g=e.target.closest('.point'),p=pos(e.clientX,e.clientY);
 if(g&&!state.add){let v=state.items.find(x=>x.id===+g.dataset.id);if(!v)return;setSelected(v.id,true);drag={id:e.pointerId,v,dx:v.x-p.x,dy:v.y-p.y,startX:e.clientX,startY:e.clientY,moved:false};svg.setPointerCapture(e.pointerId);e.preventDefault()}
 else if(state.add){down={id:e.pointerId,x:e.clientX,y:e.clientY};}
});
svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<3&&!drag.moved)return;drag.moved=true;const p=pos(e.clientX,e.clientY);move(drag.v,p.x+drag.dx,p.y+drag.dy)});
svg.addEventListener('pointerup',e=>{
 if(drag&&drag.id===e.pointerId){if(drag.moved)tell('Точка '+drag.v.id+' перемещена.');drag=null;return}
 if(down&&down.id===e.pointerId){if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<10){const p=pos(e.clientX,e.clientY);if(p.x>=0&&p.y>=0&&p.x<=state.w&&p.y<=state.h)addAt(p.x,p.y);else tell('Нажмите внутри контура помещения.')}down=null;}
});
for(const evt of ['pointercancel','lostpointercapture'])svg.addEventListener(evt,()=>{drag=null;down=null});
svg.addEventListener('keydown',e=>{if(e.target!==svg)return;if(state.add&&(e.key==='Enter'||e.key===' ')){e.preventDefault();addAt(state.w/2,state.h/2)}if(e.key==='Escape'&&state.add){mode(false);$('#add').focus()}});
$('#add').addEventListener('click',()=>{mode(!state.add);if(state.add){svg.focus({preventScroll:true});tell('Нажмите внутри плана или Enter, чтобы добавить точку в центр.')}else tell('Добавление отменено.')});
$('#reset').addEventListener('click',()=>{previous=null;$('#schemeUndo').disabled=true;state.w=500;state.h=360;state.ceiling=270;state.items=initial();state.sel=1;state.next=7;state.light=true;$('#width').value=5;$('#length').value=3.6;$('#height').value=2.7;mode(false); // markers' event listeners hold original object references; rebuild on reset.
 for(const g of markerNodes.values())g.remove();for(const b of beamNodes.values())b.remove();markerNodes.clear();beamNodes.clear();draw(true);tell('Начальный план восстановлен.')});
$('#select').addEventListener('change',()=>setSelected(Number($('#select').value)));
all('input[name=kind]').forEach(e=>e.addEventListener('change',()=>{const i=selected();if(i){i.k=e.value;draw();tell('Точка '+i.id+': '+kinds[i.k].label.toLowerCase()+' светильник.')}}));
for(const key of ['x','y'])$('#'+key).addEventListener('change',()=>{const i=selected(),inp=$('#'+key);if(!i)return;if(!inp.validity.valid||!Number.isFinite(inp.valueAsNumber)){inp.value=i[key]/100;tell('Введите координату с шагом 0,05 м внутри плана.');return}move(i,key==='x'?inp.valueAsNumber*100:i.x,key==='y'?inp.valueAsNumber*100:i.y);inp.value=i[key]/100});
function removeSelected(){const i=selected();if(!i)return;const oldId=i.id;state.items=state.items.filter(x=>x.id!==oldId);state.sel=state.items[0]?.id||0;draw();tell('Точка '+oldId+' удалена.');if(!state.items.length)$('#add').focus();else markerNodes.get(state.sel)?.focus({preventScroll:true})}
$('#remove').addEventListener('click',removeSelected);$('#layout').addEventListener('click',()=>{state.light=false;draw()});$('#lighting').addEventListener('click',()=>{state.light=true;draw()});
function exportSVG(){
 const {w,h,ceiling,items}=state;const width=Math.max(700,w+150),x=(width-w)/2,y=100,tableY=h+y+111,docH=tableY+items.length*26+145,count=items.length;
 const lines=[];const text=(x,y,txt,size=13,weight=400,align='start')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-family="Arial, sans-serif" font-size="'+size+'" font-weight="'+weight+'" fill="#2c2938">'+txt+'</text>';
 lines.push('<svg xmlns="'+NS+'" width="'+width+'" height="'+docH+'" viewBox="0 0 '+width+' '+docH+'"><title>Плоскость: схема потолка</title><desc>Черновой эскиз '+met(w)+' на '+met(h)+' м; условные светильники.</desc><defs><clipPath id="room"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse" x="'+x+'" y="'+y+'"><path d="M50 0H0V50" stroke="#bbb8c5" stroke-width=".6" fill="none"/></pattern></defs><rect width="100%" height="100%" fill="#f5f3e9"/>');
 lines.push(text(24,32,'ПЛОСКОСТЬ / ЭСКИЗ ПОТОЛКА',18,700),text(24,54,'Размер '+met(w)+' × '+met(h)+' м · высота '+met(ceiling)+' м · площадь '+decimal.format(w*h/10000)+' м²'),text(width-20,54,'Лист 01',12,400,'end'));
 lines.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#f0efdf" stroke="#2c2938" stroke-width="4"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#grid)"/>');
 lines.push('<g clip-path="url(#room)">');for(const i of items){lines.push('<circle cx="'+(x+i.x)+'" cy="'+(y+i.y)+'" r="'+diameter(i)/2+'" stroke="'+(i.k==='n'?'#ae8532':'#6c6782')+'" fill="none" stroke-dasharray="4 4" stroke-width="1"/>')}lines.push('</g>');
 for(const i of items){lines.push('<g transform="translate('+(x+i.x)+' '+(y+i.y)+')"><circle r="7" stroke="#2c2938" fill="'+(i.k==='n'?'#f1cb75':'#b8b4c7')+'" stroke-width="1.5"/><path d="'+(i.k==='n'?'M-4 0H4M0-4V4':'M0-4a4 4 0 1 0 0 8 4 4 0 1 0 0-8')+'" stroke="#2c2938" fill="none"/>'+text(10,-9,'№'+i.id,11,700)+'</g>')}
 lines.push('<path d="M'+x+' '+(y-10)+'V'+(y-28)+'M'+(x+w)+' '+(y-10)+'V'+(y-28)+'M'+x+' '+(y-19)+'H'+(x+w)+'M'+(x-12)+' '+y+'H'+(x-28)+'M'+(x-12)+' '+(y+h)+'H'+(x-28)+'M'+(x-22)+' '+y+'V'+(y+h)+'" stroke="#2c2938" stroke-width="1" fill="none"/>',text(x+w/2,y-23,met(w)+' м',13,700,'middle'),text(x-30,y+h/2,met(h)+' м',13,700,'end'));
 lines.push('<path d="M'+x+' '+(y+h+20)+'h100m-100-3v6m100-6v6" stroke="#2c2938" stroke-width="1" fill="none"/>',text(x+50,y+h+37,'1 м',12,400,'middle'),text(24,y+h+61,'Условный контур светового конуса на плоскости 0,8 м над полом.'));
 lines.push(text(24,tableY-25,'ВЕДОМОСТЬ ТОЧЕК',16,700),text(24,tableY,'№',12,700),text(78,tableY,'X, м',12,700),text(180,tableY,'Y, м',12,700),text(285,tableY,'ТИП / УГОЛ',12,700),text(width-25,tableY,'УСЛ. ПОТОК',12,700,'end'));
 for(let j=0;j<items.length;j++){const i=items[j],cy=tableY+27+j*26;lines.push('<path d="M24 '+(cy-17)+'H'+(width-24)+'" stroke="#aaa7b4" stroke-width=".8"/>',text(24,cy,'№ '+i.id),text(78,cy,met(i.x)),text(180,cy,met(i.y)),text(285,cy,kinds[i.k].label+' '+kinds[i.k].angle+'°'),text(width-25,cy,kinds[i.k].flux+' лм',13,400,'end'))}
 const flux=items.reduce((s,i)=>s+kinds[i.k].flux,0),bottom=tableY+items.length*26+25;
 lines.push(text(24,bottom,'Всего '+count+' шт. · '+dash(flux)+' лм (условно)',16,700),text(24,bottom+25,'Координаты X/Y — от левой/верхней стен. Сумма потока, не люксы.',12),text(24,bottom+44,'Углы 36° / 60° и потоки 400 / 600 лм — параметры учебной модели.',12),text(24,bottom+63,'Не проект монтажа, электрики или освещённости. Fookix.',12),'</svg>');
 return lines.join('');
}
$('#download').addEventListener('click',()=>{const file=new Blob([exportSVG()],{type:'image/svg+xml;charset=utf-8'}),u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download='ploskost-plan.svg';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000);$('#exportMsg').textContent='Эскиз SVG подготовлен: план и координаты '+state.items.length+' точек.'});
new ResizeObserver(updateHit).observe(stage);
draw(true);
})();
