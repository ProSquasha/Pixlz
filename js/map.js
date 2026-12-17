// Pixlz — the world map (M): only what you've explored shows, with an arrow for every player in their shirt colour.
import {B,WL,TS} from './data.js';
import {G,texCol} from './entities.js';

const CELL=4;// the explored mask is kept in 4x4-tile cells
const CH=128;// the map is drawn in 128x128-tile pieces, cached

// ---------- coordinates: X from the world spawn (east is +), Y is height above sea level ----------
export function coords(tx,ty){const W=G.world;if(!W)return{x:0,y:0};return{x:tx-Math.floor((W.spawn.x+6)/TS),y:W.seaLevel-ty}}

// ---------- what you've seen ----------
function mask(W){const cw=Math.ceil(W.w/CELL),ch=Math.ceil(W.h/CELL);if(!W.seen||W.seen.length!==cw*ch)W.seen=new Uint8Array(cw*ch);return W.seen}
const dirty=new Set();
function reveal(W,x,y,r){const m=mask(W),cw=Math.ceil(W.w/CELL),ch=Math.ceil(W.h/CELL),cx=Math.floor(x/CELL),cy=Math.floor(y/CELL),R=Math.ceil(r/CELL);
 for(let j=-R;j<=R;j++){const yy=cy+j;if(yy<0||yy>=ch)continue;const span=Math.floor(Math.sqrt(Math.max(0,R*R-j*j)));
  for(let i=-span;i<=span;i++){const xx=cx+i;if(xx<0||xx>=cw)continue;const k=yy*cw+xx;if(!m[k]){m[k]=1;dirty.add(Math.floor(xx*CELL/CH)+','+Math.floor(yy*CELL/CH))}}}}
// every few ticks, the area around each player becomes known (wider on the surface, where you can see far)
export function mapTick(){const W=G.world;if(!W||G.tick%10)return;
 for(const q of[G.player,...(G.remotes||[])]){if(!q||q.dead)continue;const tx=Math.floor((q.x+6)/TS),ty=Math.floor((q.y+20)/TS),s=W.surf[Math.max(0,Math.min(W.w-1,tx))];
  reveal(W,tx,ty,ty<s+4?34:22)}
 if(open&&G.tick%30===0)redraw()}

// a guest keeps their own map in their character save: packed as runs, so it stays small
export function packSeen(W){const m=W&&W.seen;if(!m)return'';const out=[];let v=0,n=0;for(let i=0;i<m.length;i++){if(m[i]===v)n++;else{out.push(n);v=m[i];n=1}}out.push(n);return out.join(',')}
export function unpackSeen(W,s){if(!W||!s||typeof s!=='string')return;const m=mask(W);let i=0,v=0;for(const t of s.split(',')){let n=+t|0;if(v)m.fill(1,i,Math.min(m.length,i+n));i+=n;v^=1;if(i>=m.length)break}cache.clear()}

// ---------- colours ----------
let COL=null,WCOL=null;
const hex=h=>{h=(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h.slice(0,6),16)||0;return[n>>16&255,n>>8&255,n&255]};
function colours(){if(COL)return;COL=B.map((b,i)=>{if(!i)return null;if(b.k&&/leaves/.test(b.k))return hex(texCol(i));return hex(texCol(i))});
 WCOL=WL.map(w=>{if(!w)return null;const t=w.tx||[];const c=hex(typeof t[1]==='string'&&t[1][0]==='#'?t[1]:'#444');return c.map(v=>v*.55|0)})}

// ---------- drawing ----------
const cache=new Map();
function piece(W,px,py){const key=px+','+py;let c=cache.get(key);if(c&&!dirty.has(key))return c;dirty.delete(key);colours();
 if(!c){c=document.createElement('canvas');c.width=CH;c.height=CH;cache.set(key,c)}const g=c.getContext('2d'),img=g.createImageData(CH,CH),d=img.data,m=mask(W),cw=Math.ceil(W.w/CELL);
 for(let y=0;y<CH;y++){const ty=py*CH+y;if(ty>=W.h)break;for(let x=0;x<CH;x++){const tx=px*CH+x;if(tx>=W.w)break;if(!m[Math.floor(ty/CELL)*cw+Math.floor(tx/CELL)])continue;
   const i=ty*W.w+tx,o=(y*CH+x)*4;let col;const id=W.fg[i],lq=W.lq[i];
   if(id&&B[id]&&(B[id].solid!==false||B[id].leaf))col=COL[id];
   else if(lq&15)col=lq&16?[226,106,26]:[42,90,184];
   else if(id&&COL[id])col=COL[id];
   else if(W.bg[i])col=WCOL[W.bg[i]]||[40,36,44];
   else{const s=W.surf[tx];col=ty<s?[122+(ty/s*30|0),176,232]:[20,18,26]}
   if(!col)col=[90,90,90];d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=255}}
 g.putImageData(img,0,0);return c}

let open=false,el=null,cv=null,view={x:0,y:0,s:2},drag=null,hover=null;
export const mapOpen=()=>open;
export function toggleMap(v){open=v!==undefined?v:!open;if(!el)build();el.style.display=open?'':'none';
 if(open){const p=G.player;cache.clear();view.x=(p.x+6)/TS;view.y=(p.y+20)/TS;resize();redraw()}}
function build(){el=document.createElement('div');el.id='mapov';cv=document.createElement('canvas');el.appendChild(cv);const hint=document.createElement('div');hint.className='mh';hint.textContent='Drag to look around · scroll to zoom · M to close';el.appendChild(hint);document.body.appendChild(el);
 const st=document.createElement('style');st.textContent='#mapov{position:fixed;inset:0;z-index:45;background:#0b0a10}#mapov canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;image-rendering:pixelated}#mapov .mh{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);color:#9aa0ae;font:12px sans-serif;pointer-events:none;text-shadow:0 1px 2px #000}';document.head.appendChild(st);
 cv.addEventListener('mousedown',e=>{e.stopPropagation();drag={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y}});
 addEventListener('mousemove',e=>{if(!open)return;const r=cv.getBoundingClientRect();hover={x:e.clientX-r.left,y:e.clientY-r.top};if(drag){view.x=drag.vx-(e.clientX-drag.x)/view.s;view.y=drag.vy-(e.clientY-drag.y)/view.s}redraw()});
 addEventListener('mouseup',()=>{drag=null});
 cv.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,wx=view.x+(mx-cv.width/2)/view.s,wy=view.y+(my-cv.height/2)/view.s;
  view.s=Math.max(.25,Math.min(8,view.s*(e.deltaY<0?1.25:.8)));view.x=wx-(mx-cv.width/2)/view.s;view.y=wy-(my-cv.height/2)/view.s;redraw()},{passive:false});
 addEventListener('resize',()=>{if(open){resize();redraw()}})}
function resize(){cv.width=innerWidth;cv.height=innerHeight}
function redraw(){const W=G.world;if(!open||!W||!cv)return;const g=cv.getContext('2d'),w=cv.width,h=cv.height,s=view.s;g.imageSmoothingEnabled=false;g.clearRect(0,0,w,h);
 const x0=view.x-w/2/s,y0=view.y-h/2/s;const px0=Math.max(0,Math.floor(x0/CH)),px1=Math.min(Math.ceil(W.w/CH)-1,Math.floor((x0+w/s)/CH)),py0=Math.max(0,Math.floor(y0/CH)),py1=Math.min(Math.ceil(W.h/CH)-1,Math.floor((y0+h/s)/CH));
 for(let py=py0;py<=py1;py++)for(let px=px0;px<=px1;px++)g.drawImage(piece(W,px,py),Math.floor((px*CH-x0)*s),Math.floor((py*CH-y0)*s),Math.ceil(CH*s)+1,Math.ceil(CH*s)+1);
 const at=(tx,ty)=>[(tx-x0)*s,(ty-y0)*s];
 // the world spawn and your bed
 {const[sx,sy]=at((W.spawn.x+6)/TS,(W.spawn.y+20)/TS);star(g,sx,sy,6,'#fff6c8');}
 const p=G.player;if(p.spawnBed){const[bx,by]=at(p.spawnBed.x+.5,p.spawnBed.y+.5);g.fillStyle='#000';g.fillRect(bx-5,by-4,10,8);g.fillStyle='#d84a3f';g.fillRect(bx-4,by-3,8,6);g.fillStyle='#fff';g.fillRect(bx-4,by-3,3,3)}
 // everyone, as arrows in their shirt colour
 const all=[{q:p,me:1,name:''},...(G.remotes||[]).map(r=>({q:r,name:r.name}))];
 g.font='bold 12px sans-serif';g.textAlign='center';
 for(const o of all){const q=o.q;if(!q)continue;const[ax,ay]=at((q.x+6)/TS,(q.y+20)/TS),f=q.face||1,c=q.shirt||'#3f86d8';
  g.save();g.translate(ax,ay);g.scale(f,1);g.beginPath();g.moveTo(9,0);g.lineTo(-7,-7);g.lineTo(-3,0);g.lineTo(-7,7);g.closePath();g.lineWidth=3;g.strokeStyle='#000';g.stroke();g.fillStyle=c;g.fill();if(o.me){g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke()}g.restore();
  if(o.name){g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.8)';g.strokeText(o.name,ax,ay-12);g.fillStyle='#fff';g.fillText(o.name,ax,ay-12)}}
 // where the cursor points
 if(hover){const tx=Math.floor(x0+hover.x/s),ty=Math.floor(y0+hover.y/s);if(tx>=0&&ty>=0&&tx<W.w&&ty<W.h){const c=coords(tx,ty),known=mask(W)[Math.floor(ty/CELL)*Math.ceil(W.w/CELL)+Math.floor(tx/CELL)];
  const t=known?`X ${c.x} · Y ${c.y}`:'Unexplored';g.textAlign='left';g.font='12px sans-serif';const tw=g.measureText(t).width;g.fillStyle='rgba(0,0,0,.7)';g.fillRect(hover.x+12,hover.y+10,tw+10,18);g.fillStyle='#e8eaf0';g.fillText(t,hover.x+17,hover.y+23)}}
 // you, in words
 const mc=coords(Math.floor((p.x+6)/TS),Math.floor((p.y+20)/TS));g.textAlign='left';g.font='bold 13px sans-serif';const t=`You: X ${mc.x} · Y ${mc.y}`;g.fillStyle='rgba(0,0,0,.65)';g.fillRect(12,12,g.measureText(t).width+14,24);g.fillStyle='#fff';g.fillText(t,19,29)}
function star(g,x,y,r,c){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,R=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}g.closePath();g.lineWidth=2.5;g.strokeStyle='#000';g.stroke();g.fillStyle=c;g.fill()}
