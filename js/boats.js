// Pixlz — canoes: placed on water, paddled while seated, stood on like a raft
import {TS,SOLID,IT,B} from './data.js';
import {G,msg,dropItem,addItem,setCrawl} from './entities.js';
import {LAVA} from './world.js';
import {sfx} from './music.js';
import {itemIcon} from './textures.js';

const BW=48,BH=12;
const wet=(W,x,y)=>{const v=W.liq(x,y);return(v&15)>0&&!(v&LAVA)};
const LIGHTS=new Set(['torch','blue_torch','flame_torch','lantern','glowshroom','fairy_jar_blue','fairy_jar_green','fairy_jar_yellow','fairy_jar_pink']);
export const boats=()=>G.boats||(G.boats=[]);

// the water surface (in pixels) under a column, searching near a given height
function surfaceAt(W,px,py){const tx=Math.floor(px/TS);let y=Math.floor(py/TS)-3;for(let k=0;k<10;k++,y++){if(wet(W,tx,y)&&!wet(W,tx,y-1)&&!SOLID[W.get(tx,y-1)])return y*TS;}return null}
const mouseOn=(b,mw)=>mw.x>=b.x-2&&mw.x<=b.x+BW+2&&mw.y>=b.y-10&&mw.y<=b.y+BH+4;
const near=(p,b)=>Math.hypot(b.x+BW/2-(p.x+p.w/2),b.y-(p.y+p.h/2))<6*TS;

export function placeBoat(p,mw){const s=p.inv[p.sel];if(!s||s.k!=='canoe')return false;const W=G.world;
 const sy=surfaceAt(W,mw.x,mw.y);if(sy==null){msg('Place the canoe on open water','#ccc');return true}
 if(Math.hypot(mw.x-(p.x+p.w/2),sy-(p.y+p.h/2))>7*TS){msg('Too far away','#ccc');return true}
 const x0=Math.round(mw.x-BW/2),ty=sy/TS;for(let x=x0;x<x0+BW;x+=8){const tx=Math.floor(x/TS);if(!wet(W,tx,ty)||SOLID[W.get(tx,ty-1)]){msg('Not enough open water here','#ccc');return true}}
 boats().push({x:x0,y:sy-BH+8,dir:p.face||1,vx:0,vy:0,light:null,mine:0});s.n--;if(!s.n)p.inv[p.sel]=null;sfx('splash');return true}

// right click: mount a light on the bow, or climb in
export function boatClick(p,mw){if(p.riding)return true;for(const b of boats()){if(!mouseOn(b,mw)||!near(p,b))continue;const s=p.inv[p.sel];
  if(s&&LIGHTS.has(s.k)){const bowX=b.dir>0?b.x+BW-16:b.x;if(mw.x>=bowX-2&&mw.x<=bowX+18){if(b.light){msg('There is already a light on the bow','#ccc');return true}b.light=s.k;s.n--;if(!s.n)p.inv[p.sel]=null;sfx('place');return true}}
  p.riding=b;if(p.crawl)setCrawl(p,false);p.vx=0;p.vy=0;p.chute=null;sfx('splash');msg('Paddle with A and D. Press W or Space to stand up','#9fe0ff');return true}
 return false}

// seated: the only thing to do is paddle
export function rideStep(p,input){const b=p.riding;if(!b||!boats().includes(b)){p.riding=null;return false}
 const k=input.keys;if(input.jump){p.riding=null;p.y=b.y-p.h;p.vy=-3.5;p.x=b.x+BW/2-p.w/2;return false}
 const go=(k.KeyD?1:0)-(k.KeyA?1:0);if(go){b.vx+=go*.09;b.vx=Math.max(-2,Math.min(2,b.vx));if(go!==b.dir){b.dir=go}p.paddle=(p.paddle||0)+.18;if(Math.floor(p.paddle*2)%6===0&&G.tick%20===0)sfx('splash')}
 p.face=b.dir;p.x=b.x+BW/2-p.w/2;p.y=b.y-p.h+20;p.vx=b.vx;p.vy=0;p.ground=true;p.climb=false;p.fallStart=p.y;p.inWater=false;return true}

export function updateBoats(input,mw){const W=G.world,p=G.player;if(!W)return;const L=boats();
 for(let i=L.length-1;i>=0;i--){const b=L[i];const cx=b.x+BW/2;const sy=surfaceAt(W,cx,b.y+BH);
  if(sy!=null){const want=sy-BH+8+Math.sin(G.tick*.05+b.x*.01)*.6;b.vy=0;b.y+=(want-b.y)*.2;
   // stop at the shore: the bow needs open water ahead
   if(b.vx){const fx=b.vx>0?b.x+BW+b.vx+1:b.x+b.vx-1,ftx=Math.floor(fx/TS),ty=sy/TS;if(!wet(W,ftx,ty)||SOLID[W.get(ftx,ty-1)]||SOLID[W.get(ftx,ty)])b.vx=0}
   b.x+=b.vx;b.vx*=.97;if(Math.abs(b.vx)<.02)b.vx=0}
  else{b.vy=Math.min((b.vy||0)+.4,8);const ny=b.y+b.vy,ty=Math.floor((ny+BH)/TS);let hit=false;for(let x=b.x+2;x<b.x+BW-2;x+=8)if(SOLID[W.get(Math.floor(x/TS),ty)])hit=true;if(hit){b.y=ty*TS-BH;b.vy=0;b.vx*=.5}else b.y=ny;b.x+=b.vx;b.vx*=.9}
  if(b.mine>0&&!(input.mouseL&&mouseOn(b,mw)))b.mine=Math.max(0,b.mine-2)}
 // standing on a canoe
 if(!p.riding&&!p.dead&&p.vy>=0)for(const b of L){const feet=p.y+p.h;if(p.x+p.w>b.x+3&&p.x<b.x+BW-3&&feet>=b.y-2&&feet<=b.y+10){p.y=b.y-p.h;p.vy=0;p.ground=true;p.fallStart=p.y;p.x+=b.vx;break}}}

// chop it loose with an axe to pick it back up
export function mineBoat(p,input,mw){if(!input.mouseL)return false;const s=p.inv[p.sel],it=s&&IT[s.k];for(const b of boats()){if(!mouseOn(b,mw)||!near(p,b))continue;
  if(!it||it.tool!=='axe'){if(G.tick%45===0)msg('Use an axe to take the canoe apart','#ccc');return true}
  b.mine+=1+(it.spd||1)*.5;if(G.tick%12===0)sfx('dig',1);if(b.mine>=50){const L=boats();L.splice(L.indexOf(b),1);if(p.riding===b)p.riding=null;const left=addItem(p,'canoe',1);if(left)dropItem(b.x+BW/2,b.y-8,'canoe',1);if(b.light)dropItem(b.x+BW/2,b.y-8,b.light,1);sfx('pickup')}return true}
 return false}

export function drawBoats(ctx){const L=boats();if(!L.length)return;
 for(const b of L){ctx.save();ctx.translate(Math.round(b.x+BW/2),Math.round(b.y));ctx.scale(b.dir,1);
  const W2=BW/2,dk='#5e3a1c',md='#8a5a30',lt='#b07a48';
  for(let j=0;j<BH-2;j++){const ins=Math.round(j*j/9);ctx.fillStyle=j<2?lt:j>BH-5?dk:md;ctx.fillRect(-W2+ins,j+2,BW-ins*2,1)}
  ctx.fillStyle=lt;ctx.fillRect(-W2,1,BW,2);ctx.fillStyle=dk;ctx.fillRect(-W2,3,BW,1);
  ctx.fillStyle=md;ctx.fillRect(W2-3,-2,3,4);ctx.fillRect(-W2,-1,3,3);ctx.fillStyle=lt;ctx.fillRect(W2-3,-2,3,1);
  ctx.fillStyle=dk;for(let x=-W2+8;x<W2-6;x+=10)ctx.fillRect(x,4,1,5);
  if(b.light){ctx.fillStyle=dk;ctx.fillRect(W2-8,-6,2,8);ctx.save();ctx.scale(b.dir,1);ctx.drawImage(itemIcon(b.light),b.dir*(W2-7)-6,-17,12,12);ctx.restore()}
  if(b.mine>0){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(-12,-14,24,3);ctx.fillStyle='#e8d070';ctx.fillRect(-12,-14,24*Math.min(1,b.mine/50),3)}
  ctx.restore()}}

// oar in the seated player's hands
export function drawOar(ctx,p){const b=p.riding;if(!b)return;const a=Math.sin(p.paddle||0)*.5,cx=p.x+p.w/2+b.dir*3,cy=p.y+18;ctx.save();ctx.translate(cx,cy);ctx.rotate(b.dir*(.9+a));ctx.fillStyle='#8a6236';ctx.fillRect(-1,-10,2,26);ctx.fillStyle='#b0804a';ctx.fillRect(-2.5,12,5,8);ctx.restore()}

// light from a bow lamp, added to the frame's light map
export function boatLights(L,rx,ry,rw,rh){for(const b of boats()){if(!b.light)continue;const bx=Math.floor((b.dir>0?b.x+BW-8:b.x+8)/TS)-rx,by=Math.floor((b.y-8)/TS)-ry,s=b.light==='glowshroom'?.7:b.light==='flame_torch'?1.7:b.light==='blue_torch'?.7:1,r=b.light==='glowshroom'?6:b.light==='flame_torch'?14:8.5;
  const R=Math.ceil(r);for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const x=bx+dx,y=by+dy;if(x<0||y<0||x>=rw||y>=rh)continue;const v=s*(1-Math.hypot(dx,dy)/r);if(v>L[y*rw+x])L[y*rw+x]=v}}}
export const boatSave=()=>boats().map(b=>({x:b.x,y:b.y,dir:b.dir,light:b.light||null}));
export function boatLoad(a){G.boats=(a||[]).map(b=>({x:b.x,y:b.y,dir:b.dir||1,vx:0,vy:0,light:b.light||null,mine:0}))}
