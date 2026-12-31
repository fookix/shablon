'use strict';(()=>{function anime(e,k,ms=320){if(!e||matchMedia('(prefers-reduced-motion: reduce)').matches)return; e.getAnimations().forEach(a=>a.cancel());e.animate(k,{duration:ms,easing:'cubic-bezier(.2,.78,.2,1)'})}
const $r=s=>document.querySelector(s);
const ns='http://www.w3.org/2000/svg', host=$r('#lampDots');
const fmt=n=>n===1?'точка':n>=2&&n<=4?'точки':'точек';
function sync(ev){const {items,preset,w,h}=ev.detail;
 const f=Math.min(316/w,156/h),rw=w*f,rh=h*f,rx=(340-rw)/2,ry=(180-rh)/2;const room=$r('#lampRoom');Object.entries({x:rx,y:ry,width:rw,height:rh}).forEach(([k,v])=>room.setAttribute(k,v));const existing=[...host.querySelectorAll('[data-point]')];const byId=new Map(existing.filter(e=>e.dataset.id).map(e=>[+e.dataset.id,e]));
 const spare=existing.filter(e=>!e.dataset.id);
 for(const [idx,it] of items.entries()){
  let g=byId.get(it.id)||spare.shift();
  let fresh=!g;
  if(!g){g=document.createElementNS(ns,'g');host.append(g)}
  if(!g.querySelector('.lampPoint'))g.innerHTML='<circle r="11" fill="none" stroke="#808080" stroke-width="1.3" vector-effect="non-scaling-stroke"/><image class="lampPoint" x="-8" y="-8" width="16" height="16" href="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAC1UlEQVR42u2d0W3DMAxEIyJrFGiBLtD9h+gCBVKgg7R/RRA0aCSTvCN1+k5s6h6PMg1bPp00NHYeo0KQz0+v3yv/+/z6GAKQJHZVKGMH0ZlhjB2FZwIxdhWdBcaQ8FgQJvGxMQ8Jj3WDSXzsXIaEx7rBJD52jqOK+JfL+9TvX17eSjhhsIo/KzgCiAeEwSS+t+gZMI5CGAziZwkfBeIIhIEUHyV8BIhVCAMhPovw3iBWIJjE94ttRRuT+FgI5wqTQkGI7iWmHLCa/dXE94h9RiuT+FgIxhZ4x3XhEICV7O8k/pE5PaKdZd1m2HX8p6FVsmvHUmQqPdhSdK6W+f9dm2fEcbm8u/UI5wpZNzPZ699WcOTwKD9RE/XKMpb4/rpZd66e8TPHY3SEsWV/5P0X72PPzv0vba1z5qPO4doJZ2V/pjCe5zqqgTF0voisRDnhVmN4CUKWBIZyZCjr6RYFgQMYMhAdgyl/SUpQ9gLMdDmYHcu11ksOUP3300QlqHIj1qUbRcYkB+zoAA0BEAANARAADQHYEwBjJ42KSQ6o6ADGTrZqJ/0LIHujIqYylB3LtdYqQTtfBTG4AB3DMgCtAz5a2M4ZyOBAu7c4dBcCJf6txoayHlIQpif6qK6Csl6uoL4Kmi1D6CeOkcdu+36A91YBzE9x3M12lrdkjoBgiuleZSnxjti1kAwv6VE6oOLkMx15zwE2+4fdu2NP8UMuQztDiJibrZLTOJ79DzlApSim9IR3wp0gRM7FvEh2hbA6h0c1M+8DdoIQLX5aI8a8VQA6aSyKbFU3ZO+ea9EnqAQBsXWxNu8+Fdy82xMCEkTp7eu9IWSCaPMBhwgIUTDafsIkEsIRIFt9xCcLAsvwvElprIHtIL67Azq7ISq5rFrAncQPdUAHN2QkkXWZSNWY9UlzcLJAM5MFBtKhFKUBBYKhNNLV5mgYbOtRicVxFYoeq9HQYB8/ZBCsRW3eg24AAAAASUVORK5CYII=" />';
  g.dataset.point=idx;g.dataset.id=it.id;
  const x=rx+it.x*f,y=ry+it.y*f;
  g.style.transform='translate('+x+'px,'+y+'px)';g.style.opacity='1';
  if(fresh)anime(g,[{opacity:0},{opacity:1}],230);
  byId.delete(it.id);
 }
 for(const g of [...byId.values(),...spare]){if(matchMedia('(prefers-reduced-motion: reduce)').matches){g.remove();continue}g.style.opacity='0';delete g.dataset.id;g.removeAttribute('data-point');g.addEventListener('transitionend',()=>g.remove(),{once:true});setTimeout(()=>{if(!g.dataset.id)g.remove()},450)}
 document.querySelectorAll('[data-count]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.count===preset)));
 const msg=preset===4?'Четыре точки по углам.':preset===6?'Шесть точек в два ряда.':('Ваш план: '+items.length+' '+fmt(items.length)+'.');
 if($r('#lampCount').textContent!==msg)$r('#lampCount').textContent=msg;
 $r('#lampVisual').textContent=msg;
}
document.addEventListener('ploskost:state',sync);document.dispatchEvent(new Event('ploskost:read'));
document.querySelectorAll('[data-count]').forEach(b=>b.addEventListener('click',()=>{$r(+b.dataset.count===4?'#schemeFour':'#schemeSix').click()}));
for(const id of ['schemeFour','schemeSix','schemeUndo','reset','lighting','layout'])$r('#'+id).addEventListener('click',()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('#beams circle').forEach((c,i)=>{c.style.transformBox='fill-box';c.style.transformOrigin='center';c.animate([{transform:'scale(.65)',opacity:.25},{transform:'scale(1)',opacity:1}],{duration:310,delay:Math.min(i*15,75),easing:'cubic-bezier(.17,.79,.17,1)'})})});})();