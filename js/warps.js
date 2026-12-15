// Pixlz — warp pillars: wake one by right clicking it, then travel between any two that are awake
import {TS,BID,B} from './data.js';
import {G,msg,part} from './entities.js';
import {sfx} from './music.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list=()=>{const W=G.world;return W.warps||(W.warps=[])};
const baseOf=(W,tx,ty)=>B[W.get(tx,ty)].warp===2?ty+1:ty;
const find=(x,y)=>list().find(w=>w.x===x&&w.y===y);
let box=null,here=null;
export const warpsOpen=()=>!!box&&!box.classList.contains('hidden');
export function closeWarps(){if(box)box.classList.add('hidden')}

function glow(x,y){for(let i=0;i<16;i++)part(x*TS+8,(y-1)*TS+8+Math.random()*16,i%2?'#ffe070':'#fff6c0',2.4,30)}
export function warpClick(p,tx,ty){const W=G.world,y=baseOf(W,tx,ty);
 if(!B[W.get(tx,y)].lit){W.set(tx,y,BID.warp_pillar_lit);W.set(tx,y-1,BID.warp_pillar_top_lit);
  const inCastle=(W.castles||[]).some(C=>Math.abs(C.x-tx)<=C.hw+3&&Math.abs(C.y-y)<12);
  const n=list().length+1;list().push({x:tx,y,name:(inCastle?'Sky Castle ':'Warp Pillar ')+n});glow(tx,y);sfx('ignite');
  msg(list().length>1?'The engravings glow. Right click a glowing pillar to warp':'The engravings glow. Find a second warp pillar to travel between them','#ffe070');return true}
 if(!find(tx,y))list().push({x:tx,y,name:'Warp Pillar '+(list().length+1)});
 openWarps(tx,y);return true}

// when a pillar is broken or moved, it forgets its name and its place in the list
export function forgetWarp(tx,ty){const W=G.world,L=list(),i=L.findIndex(w=>w.x===tx&&w.y===ty);if(i>=0)L.splice(i,1)}

export function placePillar(p,s,tx,ty){const W=G.world;if(!W.solid(tx,ty+1))return false;if(W.get(tx,ty)||W.get(tx,ty-1))return false;
 W.set(tx,ty,BID.warp_pillar);W.set(tx,ty-1,BID.warp_pillar_top);s.n--;if(!s.n)p.inv[p.sel]=null;sfx('place');return true}

function openWarps(x,y){here=find(x,y);if(!box){box=document.createElement('div');box.id='beds';box.className='hidden';document.body.appendChild(box);
  box.addEventListener('mousedown',e=>{e.stopPropagation();const b=e.target.closest('[data-warp]');if(b){warpTo(+b.dataset.warp);return}
   if(e.target.closest('[data-wsave]')){rename();return}if(e.target.closest('[data-bx]'))closeWarps()});
  box.addEventListener('keydown',e=>{if(e.target.tagName!=='INPUT')return;e.stopPropagation();if(e.key==='Enter'){rename();e.target.blur()}if(e.key==='Escape'){e.target.blur();closeWarps()}})}
 box.classList.remove('hidden');render()}
function rename(){const inp=box.querySelector('#wname');if(!inp||!here)return;const v=inp.value.trim().slice(0,28);if(v){here.name=v;sfx('click');msg('Pillar renamed to '+v,'#ffe070')}render()}
function render(){const W=G.world,L=list().filter(w=>B[W.get(w.x,w.y)].lit),p=G.player,px=(p.x+6)/TS,py=(p.y+20)/TS;
 const rows=L.map((w,i)=>{const me=w===here,dx=Math.round(w.x-px),dy=Math.round(w.y-py),dist=Math.round(Math.hypot(dx,dy));
  const where=w.y<W.skyZ?'Sky':w.y<=W.surf[w.x]+2?'Surface':`${w.y-W.surf[w.x]} blocks underground`,dir=`${dist} blocks ${Math.abs(dx)>=Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'down':'up')}`;
  return`<div class="bedrow${me?' on':''}"><b>${esc(w.name)}</b><span>${esc(where)}${me?'':' · '+esc(dir)}</span>${me?'<em>You are here</em>':`<button data-warp="${list().indexOf(w)}">Warp</button>`}</div>`}).join('');
 box.innerHTML=`<div class=cx-top><h1>Warp Pillars</h1><button class=cx-x data-bx aria-label="Close">✕</button></div><div class=cx-body>
 ${here?`<div class=wrename><label for=wname>This pillar's name</label><input id=wname maxlength=28 value="${esc(here.name)}"><button data-wsave>Save</button></div>`:''}
 ${rows}${L.length<2?'<p class=mut>Only one pillar is awake. Find another warp pillar and right click it to travel between them.</p>':''}</div>`}
function warpTo(i){const W=G.world,w=list()[i],p=G.player;if(!w)return;
 if(!B[W.get(w.x,w.y)].lit){list().splice(i,1);msg('That pillar is gone','#ffb070');render();return}
 const ox=p.x+p.w/2,oy=p.y+p.h/2;for(let k=0;k<14;k++)part(ox,oy,k%2?'#ffe070':'#fff6c0',3,28);
 p.riding=null;p.x=w.x*TS+TS/2-p.w/2;p.y=(w.y+1)*TS-p.h;p.vx=p.vy=0;p.fallStart=p.y;p.chute=null;closeWarps();glow(w.x,w.y);sfx('ignite');msg('Warped to '+w.name,'#ffe070')}
