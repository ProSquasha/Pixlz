// Pixlz — rendering: sky, parallax, chunked tiles, liquids, entities, lighting
import {B,BID,WL,IT,TS,CHUNK,SOLID,PLAT,OPAQUE,MOB,UGVAR,UGFLAV} from './data.js';
import {drawBoats,drawOar} from './boats.js';
import {atlas,wallAtlas,atlasXY,wallXY,VAR,itemIcon} from './textures.js';
import {G} from './entities.js';
import {LAVA} from './world.js';
import {ugDraw,ugGlow,ugAt} from './undergrowth.js';
import {drawFlares} from './diving.js';
import {hash2,clamp,lerp,makeNoise} from './util.js';
import {drawBackdrop,drawUnderwater} from './backdrop.js';
import {WX,drawWeather,drawBolt,drawCaveDrips,swayAt,setView,drawSand} from './weather.js';
import {drawFishing} from './fishing.js';
import {leafLook,leafSnow,drawGround,drawFallingLeaves} from './seasonfx.js';
import {drawFireOverlays} from './fire.js';
import {bloodTick,drawBlood} from './blood.js';
// plants and leaves are drawn every frame so they can sway in the wind
const DYN=new Uint8Array(1024);for(const b of B)if(b.deco==='floor'||b.leaf)DYN[b.id]=1;
const chunks=new Map();let lightCv=null,lightCx=null,lightImg=null,lightVer=-1;const LUT=new Uint8Array(256);for(let i=0;i<256;i++)LUT[i]=Math.round(255*(1-Math.pow(i/255,.75)));
const PN=makeNoise(777);
export const cam={x:0,y:0,z:1.5,sx:0,sy:0};
export function resetChunks(){for(const v of chunks.values())POOL.push(v.cv);chunks.clear()}
function drawTileInto(c,x,y,px,py){const W=G.world;c.clearRect(px,py,TS,TS);if(x<0||y<0||x>=W.w||y>=W.h)return;const i=y*W.w+x,id=W.fg[i],wl=W.bg[i];
 if(wl&&!OPAQUE[id]){const v=(hash2(x,y,3)*VAR)|0,[sx,sy]=wallXY(wl,v);c.drawImage(wallAtlas,sx,sy,TS,TS,px,py,TS,TS)}
 if(id&&!DYN[id]){const b=B[id];const v=b.fence?fenceMask(W,x,y):(b.station||b.chest||b.bed||b.door)?0:(hash2(x,y)*VAR)|0,[sx,sy]=atlasXY(id,v);c.drawImage(atlas,sx,sy,TS,TS,px,py,TS,TS);
  if(OPAQUE[id]){c.fillStyle='rgba(0,0,0,.32)';if(!OPAQUE[W.get(x,y-1)])c.fillRect(px,py,TS,1);if(!OPAQUE[W.get(x,y+1)])c.fillRect(px,py+TS-1,TS,1);if(!OPAQUE[W.get(x-1,y)])c.fillRect(px,py,1,TS);if(!OPAQUE[W.get(x+1,y)])c.fillRect(px+TS-1,py,1,TS)}}
 fenceTop(c,W,x,y,px,py)}
const POOL=[],DEADW=['rgba(50,52,46,.92)','rgba(108,110,98,.7)'];
// fences connect to fences and solid blocks beside them, and stand half a block taller than their tile
function fenceMask(W,x,y){const L=W.get(x-1,y),R=W.get(x+1,y);return((B[L].fence||OPAQUE[L])?1:0)|((B[R].fence||OPAQUE[R])?2:0)}
function fenceTop(c,W,x,y,px,py){const id=W.get(x,y+1);if(!B[id].fence||OPAQUE[W.get(x,y)])return;const m=(B[W.get(x-1,y+1)].fence?1:0)|(B[W.get(x+1,y+1)].fence?2:0),a='#b0804a',d='#8a6236',l='#c4945a';
 const R=(col,X,Y,w,h)=>{c.fillStyle=col;c.fillRect(px+X,py+Y,w,h)};
 if(m&1){R(d,0,13,7,3);R(a,0,13,7,2)}if(m&2){R(d,9,13,7,3);R(a,9,13,7,2)}
 R(d,5,8,6,8);R(a,6,9,4,7);R(l,6,9,1,7);R('#d4a46a',6,8,4,1)}
function renderChunk(cx,cy){const key=cx+','+cy;let e=chunks.get(key);
 if(!e){let cv=POOL.pop();if(!cv){cv=document.createElement('canvas');cv.width=cv.height=CHUNK*TS}e={cv,c:cv.getContext('2d')};chunks.set(key,e);
  if(chunks.size>MAXC){for(const[k,v]of chunks){if(!v.seen&&k!==key){chunks.delete(k);POOL.push(v.cv);break}}if(chunks.size>MAXC){const k0=chunks.keys().next().value;if(k0!==key){POOL.push(chunks.get(k0).cv);chunks.delete(k0)}}}}
 const c=e.c,x0=cx*CHUNK,y0=cy*CHUNK;for(let ty=0;ty<CHUNK;ty++)for(let tx=0;tx<CHUNK;tx++)drawTileInto(c,x0+tx,y0+ty,tx*TS,ty*TS);return e}
let MAXC=40;
function patch(idx){const W=G.world,x=idx%W.w,y=(idx/W.w)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0)continue;const e=chunks.get((X>>5)+','+(Y>>5));if(e)drawTileInto(e.c,X,Y,(X&31)*TS,(Y&31)*TS)}}
const SKY=[[0,['#f2a46e','#7aa6e0']],[.05,['#6aaaf0','#c4e4ff']],[.45,['#5a9ae8','#c4e2ff']],[.5,['#e8784a','#4a4a80']],[.56,['#141a3a','#2a2e5a']],[.94,['#0a0e22','#1a2048']],[1,['#f2a46e','#7aa6e0']]];
function mix(a,b,t){const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);const r=lerp(pa>>16,pb>>16,t)|0,g=lerp(pa>>8&255,pb>>8&255,t)|0,bl=lerp(pa&255,pb&255,t)|0;return`rgb(${r},${g},${bl})`}
function skyCols(t){for(let i=0;i<SKY.length-1;i++){const[a,ca]=SKY[i],[b,cb]=SKY[i+1];if(t>=a&&t<=b){const f=(t-a)/(b-a);return[mix(ca[0],cb[0],f),mix(ca[1],cb[1],f)]}}return SKY[0][1]}
export function dayLight(){const t=G.time;const s=Math.sin(t*Math.PI*2);return clamp(clamp(.22+s*1.4,.22,1)*(1-WX.d*.7)+WX.flash*.6,.15,1)}
export function draw(ctx,W_,H_,dpr,hover,showLight){// a frame that went wrong mustn't leave the canvas blending to white forever
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.filter='none';const W=G.world,p=G.player,z=cam.z,t=G.time,day=dayLight();
 const vw=W_/z,vh=H_/z,left=cam.x-vw/2,top=cam.y-vh/2;
 // sky + biome backdrop (pixel art, see backdrop.js)
 ctx.setTransform(dpr,0,0,dpr,0,0);const[sc0,sc1]=skyCols(t);
 const ptx=clamp(Math.floor(cam.x/TS),0,W.w-1),surfY=W.surf[ptx]*TS,under=clamp((cam.y-surfY-200)/500,0,1);
 if(under<1){drawBackdrop(ctx,W_,H_,{z,t,day:Math.min(1,day),sc0,sc1,bio:W.biome[ptx],camx:cam.x,vOff:(cam.y-surfY)*.25});drawSand(ctx,W_,H_,'back',(1-under)*day)}
 {const seaPx=(W.seaLevel*TS-cam.y)*z+H_/2;if((W.obio||W.biome[ptx]===0)&&seaPx<H_&&under<1)drawUnderwater(ctx,W_,H_,{z,camx:cam.x,camy:cam.y,sea:W.seaLevel,seaPx,bio:W.obio?W.obio[ptx]:0,day:Math.min(1,day),t:G.tick})}
 if(under>0){ctx.fillStyle=`rgba(14,10,8,${under})`;ctx.fillRect(0,0,W_,H_)}
 // world
 ctx.setTransform(dpr*z,0,0,dpr*z,Math.round(dpr*(W_/2-cam.x*z+cam.sx)),Math.round(dpr*(H_/2-cam.y*z+cam.sy)));ctx.imageSmoothingEnabled=false;
 const cx0=Math.floor(left/(CHUNK*TS)),cx1=Math.floor((left+vw)/(CHUNK*TS)),cy0=Math.floor(top/(CHUNK*TS)),cy1=Math.floor((top+vh)/(CHUNK*TS));
 const DT=W.dirtyT;if(DT.length){if(DT.length>4000){for(const k of chunks.keys())chunks.get(k).stale=1;}else{const seen=new Set();for(const i of DT){if(seen.has(i))continue;seen.add(i);patch(i)}}W.dirtyT=[]}
 for(const v of chunks.values())v.seen=0;let built=0;
 for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){if(cy<0||cx<0||cx*CHUNK>=W.w||cy*CHUNK>=W.h)continue;let e=chunks.get(cx+','+cy);if(!e||(e.stale&&built<2)){e=renderChunk(cx,cy);e.stale=0;built++}e.seen=1;ctx.drawImage(e.cv,cx*CHUNK*TS,cy*CHUNK*TS)}
 MAXC=Math.max(24,(cx1-cx0+3)*(cy1-cy0+3)+6);
 if(!built){outer:for(let ring=1;ring<=1;ring++)for(let cy=cy0-ring;cy<=cy1+ring;cy++)for(let cx=cx0-ring;cx<=cx1+ring;cx++){if(cy<0||cx<0||cx*CHUNK>=W.w||cy*CHUNK>=W.h)continue;const e=chunks.get(cx+','+cy);if(e){e.seen=1;if(!e.stale)continue}if(cx>=cx0&&cx<=cx1&&cy>=cy0&&cy<=cy1)continue;const n=renderChunk(cx,cy);n.stale=0;n.seen=1;break outer}}
 const tx0=Math.max(0,Math.floor(left/TS)),tx1=Math.min(W.w-1,Math.ceil((left+vw)/TS)),ty0=Math.max(0,Math.floor(top/TS)),ty1=Math.min(W.h-1,Math.ceil((top+vh)/TS));
 drawGround(ctx,W,tx0,tx1,ty0,ty1);
 // swaying plants and leaves
 for(let ty=ty0;ty<=ty1;ty++){const row=ty*W.w;for(let tx=tx0;tx<=tx1;tx++){const id=W.fg[row+tx];if(!DYN[id])continue;const b=B[id],v=(hash2(tx,ty)*VAR)|0,[sx,sy]=atlasXY(id,v),X=tx*TS,Y=ty*TS;
  const sw=b.kelp||b.id===BID.seagrass?Math.round(Math.sin(G.tick*.035+tx*.9-ty*.45)*1.6):ty<W.skyH[tx]?swayAt(tx,ty,b.leaf):0;
  if(b.leaf){const lk=leafLook(W,id,v,tx,ty);if(lk)ctx.drawImage(lk,X+sw,Y);else ctx.drawImage(atlas,sx,sy,TS,TS,X+sw,Y,TS,TS);if(!lk)leafSnow(ctx,W,tx,ty,X+sw,Y)}
  else if(!sw)ctx.drawImage(atlas,sx,sy,TS,TS,X,Y,TS,TS);
  else for(let k=0;k<4;k++)ctx.drawImage(atlas,sx,sy+k*4,TS,4,X+Math.round(sw*(4-k)/4),Y+k*4,TS,4)}}
 drawFallingLeaves(ctx,W,tx0,tx1,ty0,ty1);
 // liquids
 const UGv=(W.under||[]).filter(U=>U.x1>=tx0&&U.x0<=tx1&&U.y1>=ty0&&U.y0<=ty1),OT=W.obio?oceanTint(W):null;
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const v=W.lq[ty*W.w+tx];if(!v)continue;const l=v&15;const lava=v&LAVA;const above=ty>0&&(W.lq[(ty-1)*W.w+tx]&15);const h=above?TS:Math.max(2,l/8*TS);const ugm=!lava&&UGv.length&&UGv.some(U=>tx>=U.x0&&tx<=U.x1&&ty>=U.y0&&ty<=U.y1),murk=!lava&&(ugm||W.biome[tx]===7&&ty<W.surf[tx]+12),fw=ugm?((U=>U&&(U.dead?DEADW:UGFLAV[U.fl]&&UGFLAV[U.fl].water))(UGv.find(U=>tx>=U.x0&&tx<=U.x1&&ty>=U.y0&&ty<=U.y1))||null):null;
  const sl=v&32;ctx.fillStyle=lava?'#ff6a1a':sl?'rgba(214,232,244,.9)':fw?fw[0]:murk?'rgba(62,92,44,.82)':OT?OT[tx]:'rgba(48,110,210,.62)';if(lava)ctx.fillRect(tx*TS-.6,ty*TS+TS-h-(above?.6:0),TS+1.2,h+(above?1.2:.6));else ctx.fillRect(tx*TS,ty*TS+TS-h,TS,h);if(!above){ctx.fillStyle=lava?'#ffc040':sl?'rgba(250,252,255,.9)':fw?fw[1]:murk?'rgba(140,168,96,.7)':'rgba(170,215,255,.6)';ctx.fillRect(tx*TS,ty*TS+TS-h,TS,1.5)}}
 // drops
 drawFireOverlays(ctx,tx0,ty0,tx1,ty1);
 for(const d of G.drops){const ic=itemIcon(d.k),ch=IT[d.k]&&IT[d.k].chroma;if(ch)ctx.filter=`hue-rotate(${G.tick*5%360}deg) saturate(1.3)`;ctx.drawImage(ic,d.x-2,d.y-3+Math.sin(G.tick*.08+d.x)*1.2,12,12);if(ch)ctx.filter='none'}
 // a stolen snack, clutched in a gull's feet (or under it while it eats)
 for(const m of G.mobs){if(!m.loot||m.dead||!IT[m.loot])continue;const ic=itemIcon(m.loot),f=m.st==='feast';ctx.drawImage(ic,m.x+m.w/2-5+(f?m.face*4:0),m.y+m.h-(f?7:3),10,10)}
 // blood on the ground and walls, then mobs
 drawShips(ctx);drawFlares(ctx);bloodTick();drawBlood(ctx,tx0,ty0,tx1,ty1,false);
 drawShadows(ctx,tx0,tx1);for(const m of G.mobs)drawMob(ctx,m);ugDraw(ctx,tx0,ty0,tx1,ty1);
 drawChuteFade(ctx);if(!p.dead){if(p.mount){ctx.save();ctx.beginPath();ctx.rect(p.x-40,p.y-60,p.w+80,(p.mount.y+8)-(p.y-60));ctx.clip();drawPlayer(ctx,p,hover);ctx.restore()}else if(p.riding){ctx.save();ctx.beginPath();ctx.rect(p.x-40,p.y-60,p.w+80,(p.riding.y+3)-(p.y-60));ctx.clip();drawPlayer(ctx,p,hover);ctx.restore()}else drawPlayer(ctx,p,hover)}drawBoats(ctx);if(p.riding&&!p.dead)drawOar(ctx,p);
 for(const r of G.remotes||[]){if(r.dead)continue;drawPlayer(ctx,r,null);ctx.font='bold 9px sans-serif';ctx.textAlign='center';const nm=r.name||'Friend',tw=ctx.measureText(nm).width+6;ctx.fillStyle='rgba(10,8,20,.65)';ctx.fillRect(Math.round(r.x+6-tw/2),Math.round(r.y-15),tw,11);ctx.fillStyle='#cfe8ff';ctx.fillText(nm,Math.round(r.x+6),Math.round(r.y-6));ctx.textAlign='left'}
 // projectiles
 for(const q of G.proj){if(q.t==='arrow'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle='#7a5a3a';ctx.fillRect(-8,-.5,12,1.5);ctx.fillStyle='#ccc';ctx.fillRect(4,-1,3,2.5);ctx.fillStyle='#fff';ctx.fillRect(-9,-1.5,3,3);ctx.restore()}
  else if(q.t==='fireball'){ctx.fillStyle='#ff7a1a';ctx.fillRect(q.x-4,q.y-4,8,8);ctx.fillStyle='#ffe070';ctx.fillRect(q.x-2,q.y-2,4,4)}
  else if(q.t==='boomerang'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.spin);ctx.fillStyle='#c8a46a';ctx.fillRect(-6,-1.5,7,3);ctx.fillRect(-1.5,-6,3,7);ctx.fillStyle='#c87838';ctx.fillRect(-1,-1,2,2);ctx.restore()}
  else if(q.t==='skybolt'){ctx.fillStyle='rgba(122,232,255,.35)';ctx.beginPath();ctx.arc(q.x,q.y,5,0,7);ctx.fill();ctx.fillStyle='#bff6ff';ctx.fillRect(q.x-2,q.y-2,4,4);ctx.fillStyle='#ffffff';ctx.fillRect(q.x-1,q.y-1,2,2)}
  else if(q.t==='feather'){ctx.fillStyle='#e8f0ff';ctx.fillRect(q.x-4,q.y-1,8,2)}
  else if(q.t==='ball'){drawBall(ctx,q)}
  else if(q.t==='minibomb'){ctx.fillStyle='#3e3a34';ctx.fillRect(q.x-3,q.y-3,6,6);ctx.fillStyle=(G.tick>>2)%2?'#ffd040':'#ff6a1a';ctx.fillRect(q.x+1,q.y-5,2,2)}
  else if(q.t==='molotov'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.spin||G.tick*.3);ctx.drawImage(itemIcon('molotov'),-6,-6,12,12);ctx.restore()}
  else if(q.t==='rootspike'){if(G.drawSpike)G.drawSpike(ctx,q)}
  else if(q.t==='bomb'){ctx.fillStyle='#2a2a32';ctx.fillRect(q.x-4,q.y-4,8,8);ctx.fillStyle=(G.tick>>2)%2?'#ffd040':'#ff6a1a';ctx.fillRect(q.x+2,q.y-6,2,2)}}
 // particles
 ctx.font='8px "Pixelify Sans",monospace';ctx.textAlign='center';for(const q of G.parts){if(q.smoke){const f=q.life/q.max;ctx.globalAlpha=Math.min(.55,f*.8);ctx.fillStyle=q.c;const s=q.s*(1+(1-f)*2.4);ctx.fillRect(q.x-s/2,q.y-s/2,s,s);ctx.globalAlpha=1;continue}if(q.flash){ctx.fillStyle=q.c;ctx.globalAlpha=q.life/4;ctx.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s);ctx.globalAlpha=1;continue}if(q.text){ctx.globalAlpha=Math.min(1,q.life/20);ctx.fillStyle='#000';ctx.fillText(q.text,q.x+.6,q.y+.6);ctx.fillStyle=q.c;ctx.fillText(q.text,q.x,q.y);ctx.globalAlpha=1;continue}ctx.fillStyle=q.c;ctx.fillRect(q.x-1,q.y-1,2,2)}
 drawFishing(ctx);for(const r of G.remotes||[])if(!r.dead&&r.fishing)drawFishing(ctx,r);
 // what the other player is mining
 for(const r of G.remotes||[]){const mi=r.mi;if(!mi||r.dead)continue;const s=Math.floor(mi[2]*5);ctx.fillStyle='rgba(0,0,0,.55)';const cr=[[7,7,2,2],[4,5,4,1],[9,9,1,4],[2,10,5,1],[11,3,1,5],[5,12,6,1],[12,11,3,1]];for(let i=0;i<=s*1.4&&i<cr.length;i++){const c=cr[i];ctx.fillRect(mi[0]*TS+c[0],mi[1]*TS+c[1],c[2],c[3])}}
 // rain and snow
 setView(left,top,vw,vh);drawWeather(ctx);
 // cursor + mining
 if(hover&&!p.dead){const{x:hx,y:hy,ok}=hover;ctx.strokeStyle=ok?'rgba(255,255,255,.7)':'rgba(255,90,90,.5)';ctx.lineWidth=1/z*1.5;ctx.strokeRect(hx*TS+.5,hy*TS+.5,TS-1,TS-1);
  if(p.mine.p>0&&p.mine.x===hx&&p.mine.y===hy){const s=Math.floor(p.mine.p*5);ctx.fillStyle='rgba(0,0,0,.55)';const cr=[[7,7,2,2],[4,5,4,1],[9,9,1,4],[2,10,5,1],[11,3,1,5],[5,12,6,1],[12,11,3,1]];for(let i=0;i<=s*1.4&&i<cr.length;i++){const c=cr[i];ctx.fillRect(hx*TS+c[0],hy*TS+c[1],c[2],c[3])}}}
 // lighting
 if(showLight){const rx=tx0-2,ry=ty0-2,rw=tx1-tx0+5,rh=ty1-ty0+5;  const LR=G._lightRegion;if(LR&&W.light){const lw=LR.rw,lh=LR.rh;if(!lightCv||lightCv.width!==lw||lightCv.height!==lh){lightCv=document.createElement('canvas');lightCv.width=lw;lightCv.height=lh;lightCx=lightCv.getContext('2d');lightImg=lightCx.createImageData(lw,lh);lightVer=-1}
   if(lightVer!==G._lightVer){lightVer=G._lightVer;const d=lightImg.data,Lb=W.light;for(let i=0;i<lw*lh;i++){const v=Lb[i];const a=v>=1?0:v<=0?255:LUT[(v*255)|0];const o=i*4;d[o]=4;d[o+1]=3;d[o+2]=8;d[o+3]=a}lightCx.putImageData(lightImg,0,0)}
   ctx.imageSmoothingEnabled=true;ctx.drawImage(lightCv,LR.rx*TS,LR.ry*TS,lw*TS,lh*TS);ctx.imageSmoothingEnabled=false}}
 // coloured glow from fairy jars, and the fairies themselves, laid over the lighting
 ctx.globalCompositeOperation='lighter';try{
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const b=B[W.fg[ty*W.w+tx]];if(!b||!b.jarCol)continue;const X=tx*TS+8,Y=ty*TS+10,f=.85+.15*Math.sin(G.tick*.07+tx);const g=ctx.createRadialGradient(X,Y,1,X,Y,TS*4.5);g.addColorStop(0,b.jarCol+'99');g.addColorStop(.35,b.jarCol+'3a');g.addColorStop(1,b.jarCol+'00');ctx.globalAlpha=f;ctx.fillStyle=g;ctx.fillRect(X-TS*4.5,Y-TS*4.5,TS*9,TS*9);ctx.globalAlpha=1;ctx.fillStyle=b.jarCol;ctx.fillRect(X-1,Y-1,2,2)}
 // tinted torches: a soft wash of their colour around the flame
 const tglow=(X,Y,col,R,a)=>{const g=ctx.createRadialGradient(X,Y,1,X,Y,R);g.addColorStop(0,col+'66');g.addColorStop(.4,col+'26');g.addColorStop(1,col+'00');ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(X-R,Y-R,R*2,R*2);ctx.globalAlpha=1};
 for(let ty=ty0-6;ty<=ty1+6;ty++)for(let tx=tx0-6;tx<=tx1+6;tx++){if(tx<0||ty<0||tx>=W.w||ty>=W.h)continue;const b=B[W.fg[ty*W.w+tx]];if(!b||!b.tint)continue;tglow(tx*TS+8,ty*TS+5,b.tint,TS*5.5*b.light,.9+.1*Math.sin(G.tick*.11+tx*3))}
 // fireflies: drifting lights in jungle caves, and over jungles and swamps after dark
 {const p=G.player,ptx=Math.max(0,Math.min(W.w-1,Math.floor((p.x+6)/TS))),pb=W.biome[ptx],pty=(p.y+20)/TS,under=pty>W.surf[ptx]+6&&pty<(W.layers&&W.layers.slate||1e9),dark=(G.playerLight==null?1:G.playerLight)<.55;
  // in the Undergrowth the air is full of drifting orange spores instead
  const ug=W.under&&W.under.length&&ugAt(W,ptx,Math.floor(pty),4),F=G.flies||(G.flies=[]),want=ug||pb===5&&under||((pb===5||pb===7)&&!under&&dark);
  if(want&&F.length<(ug?70:36)&&G.tick%(ug?1:3)===0){const X=ptx+Math.floor((Math.random()-.5)*50),Y=Math.floor(pty+(Math.random()-.5)*30);if(X>0&&Y>0&&X<W.w&&Y<W.h&&!W.get(X,Y)&&!W.liq(X,Y))F.push({x:X*TS+8,y:Y*TS+8,t:0,life:300+Math.random()*400,ph:Math.random()*7,sp:ug?1:0,rgb:ug?(h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)).join(','))(UGFLAV[ug.fl||0].g):null})}
  for(let i=F.length-1;i>=0;i--){const f=F[i];f.t++;f.x+=Math.sin(f.t*.03+f.ph)*.35;f.y+=Math.cos(f.t*.023+f.ph*1.3)*.25;if(f.t>f.life||(!want&&Math.random()<.02)){F.splice(i,1);continue}
   const a=Math.min(1,f.t/40,(f.life-f.t)/40)*(.55+.45*Math.sin(f.t*.12+f.ph));const col=f.sp?(f.rgb||'255,160,70'):'220,255,120';if(f.sp){f.y-=.06}const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.sp?4:6);g.addColorStop(0,`rgba(${col},${.55*a})`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.fillRect(f.x-6,f.y-6,12,12);ctx.fillStyle=f.sp?`rgba(${f.rgb||'255,220,170'},${a})`:`rgba(250,255,200,${a})`;ctx.fillRect(f.x-.75,f.y-.75,f.sp?1:1.5,f.sp?1:1.5)}}
 for(const p of [G.player,...(G.remotes||[])]){for(const h of[p.inv[p.sel],p.armor&&p.armor[4]]){const tb=h&&!p.dead&&(!p.headWater||h.k.startsWith('fairy_jar_'))&&B[BID[h.k]];if(tb&&(tb.tint||tb.jarCol))tglow(p.x+p.w/2+p.face*8,p.y+(h===p.inv[p.sel]?14:18),tb.tint||tb.jarCol,TS*5.5*Math.min(1,tb.light),.9)}}
 ugGlow(ctx);
 // gunshots glow through the dark
 for(const q of G.proj)if(q.t==='ball')drawBall(ctx,q);
 drawBlood(ctx,tx0,ty0,tx1,ty1,true);
 for(const m of G.mobs){if(m.type!=='fairy'||m.dead)continue;const col=['#7ad0ff','#8ef09a','#ffe680','#ffa0dc'][m.var||0],X=m.x+m.w/2,Y=m.y+4;const g=ctx.createRadialGradient(X,Y,0,X,Y,14);g.addColorStop(0,col+'aa');g.addColorStop(1,col+'00');ctx.fillStyle=g;ctx.fillRect(X-14,Y-14,28,28)}
 }catch(e){console.error(e)}finally{ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1}
 drawBolt(ctx);drawCaveDrips(ctx);drawEdgeFog(ctx,tx0,tx1,ty0,ty1);
 // statue eyes in the ruins glow through the darkness once the urns are lit
 for(const R2 of W.ruins){if(R2.state<1)continue;const[hx,hy]=R2.head;if(W.get(hx,hy)!==BID.statue_head_lit)continue;if(hx<tx0-2||hx>tx1+2||hy<ty0-2||hy>ty1+2)continue;const X=hx*TS,Y=hy*TS,f=.6+.4*Math.sin(G.tick*.12);ctx.fillStyle='#ff3020';ctx.fillRect(X+5,Y+7,2,1);ctx.fillRect(X+9,Y+7,2,1);ctx.globalAlpha=.3*f;ctx.fillRect(X+3,Y+5,10,5);ctx.globalAlpha=1}
 // eyes that shine through the dark
 for(const m of G.mobs){if(m.type!=='missing'||m.dead||m.state==='sob'||m.state==='pace')continue;const f=m.face,crawl=m.h<20,sc=m.state==='scream';let ex=m.x+m.w/2+(crawl?f*12:0),ey=m.y+(m.so||0)+4;
  // getting up: the eyes follow the head as it lifts and rises
  if(m.state==='rise'){const k=1-Math.max(0,m.cd)/170;if(k<.45){const u=k/.45;if(u<=.55)continue;ex+=f*2.5;ey=m.y+(m.so||0)+26-u*5+3}else{const u=(k-.45)/.55,e=u*u*(3-2*u);ey+=Math.round((1-e)*18)}}ctx.fillStyle=m.state==='pace'?'#c8242c':'#ff3a40';ctx.save();ctx.translate(ex,ey+(sc?-1:0));ctx.scale(f,1);ctx.fillRect(1,0,1.4,1.4);ctx.fillRect(-2,0,1.4,1.4);if(m.state!=='pace'){ctx.globalAlpha=.35;ctx.fillRect(-3,-1,7,3.4);ctx.globalAlpha=1}ctx.restore()}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 drawSand(ctx,W_,H_,'front',1-under);
 drawPlayerMarkers(ctx,W_,H_,z);
 if(WX.flash>.02){ctx.fillStyle=`rgba(235,240,255,${(WX.flash*.45).toFixed(3)})`;ctx.fillRect(0,0,W_,H_)}}
// colours only bred fish have: golden, ghostly and midnight
const FISHVAR={1:['#e8b030','#fff0b0','#a86a10'],2:['#e8e4ec','#ffd8e4','#b8a8c0'],3:['#3a3a8a','#58d0c0','#1e1e4a']};
// co-op: a friend off screen shows as a little head on the edge, pointing their way, with how many blocks away they are
function drawPlayerMarkers(ctx,W_,H_,z){const p=G.player;if(!p)return;
 for(const r of G.remotes||[]){if(r.dead&&!r.name)continue;const wx=r.x+6,wy=r.y+14,sx=W_/2+(wx-cam.x)*z+cam.sx,sy=H_/2+(wy-cam.y)*z+cam.sy;if(sx>-10&&sx<W_+10&&sy>-30&&sy<H_+10)continue;
  const cx=W_/2,cy=H_/2,dx=sx-cx,dy=sy-cy,m=26,k=Math.min((cx-m)/Math.abs(dx||1e-6),(cy-m-10)/Math.abs(dy||1e-6)),X=cx+dx*k,Y=cy+dy*k,a=Math.atan2(dy,dx);
  ctx.save();ctx.translate(Math.round(X),Math.round(Y));
  ctx.save();ctx.rotate(a);ctx.fillStyle='rgba(207,232,255,.9)';ctx.beginPath();ctx.moveTo(21,0);ctx.lineTo(13,-6);ctx.lineTo(13,6);ctx.closePath();ctx.fill();ctx.restore();
  ctx.fillStyle='rgba(10,8,20,.7)';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();ctx.strokeStyle=r.shirt||'#cfe8ff';ctx.lineWidth=1.5;ctx.stroke();
  ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite('head',BASEPAL,'h'),-8,-9,16,16);
  const d=Math.round(Math.hypot(wx-(p.x+6),wy-(p.y+14))/TS),t=`${d} blocks`;ctx.font='bold 9px sans-serif';ctx.textAlign='center';const tw=ctx.measureText(t).width+6;
  const ty=Y>H_-40?-24:24;ctx.fillStyle='rgba(10,8,20,.7)';ctx.fillRect(-tw/2,ty-8,tw,11);ctx.fillStyle='#cfe8ff';ctx.fillText(t,0,ty+1);if(r.name){ctx.fillStyle='rgba(207,232,255,.8)';ctx.fillText(r.name,0,ty+(ty>0?12:-11))}
  ctx.textAlign='left';ctx.restore()}}
// ---------- characters ----------
function R(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
const PX2=2; // one sprite pixel = 2 world units, same chunk as block textures
const SPR={
 head:["..kkkkk.",".khhhhhk",".khhsssk",".khssepk",".kSsssSk","..kkskk."],
 torso:[".kTtttTk",".kTtttTk",".kTtttTk",".kTttTTk",".kBbbbBk",".kLllLLk"],
 leg:["klLk","klLk","klLk","klLk","klLk","kbBk","kbbBk","kkkkk"],
 arm:["tT","tT","tT","tT","sS"],
 helm:["..kkkkk.",".kcaaabk",".kabkkkk",".kbk....",],
 hair:[]};
const BASEPAL={k:null,h:'#6a4426',H:'#4a2e18',s:'#f2c494',S:'#cf9866',e:'#ffffff',p:'#24204a',t:'#3f86d8',T:'#2b5ea6',b:'#7a5230',B:'#4e3420',l:'#3e4062',L:'#2a2a46'};
const sprCache=new Map();
function sprite(name,pal,key){const k=name+key;let cv=sprCache.get(k);if(cv)return cv;const m=SPR[name],w=Math.max(...m.map(r=>r.length));cv=document.createElement('canvas');cv.width=w*PX2;cv.height=m.length*PX2;const c=cv.getContext('2d');
 for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++){const ch=m[y][x];if(ch==='.')continue;if(pal[ch]===null)continue;c.fillStyle=pal[ch]||'#f0f';c.fillRect(x*PX2,y*PX2,PX2,PX2)}sprCache.set(k,cv);return cv}
function tierPal(col){return{a:col,b:shade2(col,.7),c:shade2(col,1.3)}}
// handle point (in 16px icon space) and the direction from handle to head, per tool shape
const GRIP={grappler:{h:[3,13],a:-0.79},rod:{h:[2,13],a:-0.95},hoe:{h:[2.5,13.5],a:-1.02},pick:{h:[2.5,12.5],a:-0.9},axe:{h:[2.5,9.5],a:-0.57},sword:{h:[3,13],a:-0.79},hammer:{h:[12,11],a:-2.29},mallet:{h:[14.5,14.5],a:-2.36}};
function drawCanopy(ctx,cx,cy,a,open,tilt,anchor){const w=4+18*open,h=2+9*open;
 if(anchor){ctx.strokeStyle=`rgba(232,226,210,${.85*a})`;ctx.lineWidth=.6;ctx.beginPath();for(const s of[-1,-.45,.45,1]){ctx.moveTo(cx+s*w*Math.cos(tilt),cy+2+s*w*Math.sin(tilt));ctx.lineTo(anchor.x+s*3,anchor.y)}ctx.stroke()}
 ctx.save();ctx.globalAlpha*=a;ctx.translate(cx,cy);ctx.rotate(tilt);
 for(let i=0;i<6;i++){const a0=Math.PI+i*Math.PI/6;ctx.fillStyle=i%2?'#f0ece0':'#d8483a';ctx.beginPath();ctx.moveTo(0,2);ctx.ellipse(0,2,w,h,0,a0,a0+Math.PI/6+.02);ctx.closePath();ctx.fill()}
 ctx.fillStyle='rgba(60,20,20,.35)';ctx.fillRect(-w,1,2*w,1.5);ctx.restore()}
export function drawChuteFade(ctx){for(const f of G.chuteFade||[]){const o=Math.min(1,f.t/10);drawCanopy(ctx,f.x,f.y,f.a,o*(1-.15*(1-f.a)),f.tilt,null)}}
export function drawPlayerSprite(c,p,armor,heldK,swing,walk,face){const ac=s=>armor[s]?IT[armor[s].k].col:null;
 const body=Object.assign({},BASEPAL);if(ac(1)){const t=tierPal(ac(1));body.t=t.a;body.T=t.b}if(ac(2)){const t=tierPal(ac(2));body.l=t.a;body.L=t.b}
 if(!ac(1)&&p.shirt){body.t=p.shirt;body.T=shade2(p.shirt,.72)}// the shirt colour picked for co-op
 const key=(ac(1)||'')+(ac(2)||'')+(ac(1)?'':p.shirt||'');const back=Object.assign({},body,{t:body.T,T:shade2(body.T,.8),s:body.S});
 c.save();c.translate(Math.round(p.x+p.w/2),Math.round(p.y+(p.so||0)));c.scale(face,1);c.translate(-8,0);
 const moving=Math.abs(p.vx)>.3&&p.ground!==false,fr=moving?Math.floor(walk/2.2)%4:0,air=p.ground===false&&!p.climb;
 const st=[0,1,0,-1][fr],lift=fr===1||fr===3?1:0;
 const legBack=sprite('leg',back,'b'+key),legFront=sprite('leg',body,'f'+key);
 // back arm
 const shoulder=[9,13];
 // prone (crawling): both arms reach out ahead, paddling as you move
 const pr=p.prone,paddle=pr&&Math.abs(p.vx)>.2?Math.sin(walk*.45)*.35:0;
 // something in the off-hand is held out in front with the back arm
 const offK=!pr&&!p.climb&&!p.riding&&armor[4]&&armor[4].k,offA=offK?-.8+(moving?-st*.08:0)+(air?-.15:0):0;
 c.save();c.translate(shoulder[0],shoulder[1]);c.rotate(pr?-3.2+paddle:p.climb?swing+.6:offK?offA:(air?-.4:(moving?-st*.35:.15)));c.drawImage(sprite('arm',back,'b'+key),-2,-1);c.restore();
 // worn gear on the back
 const eqk=armor[3]&&armor[3].k;
 if(eqk==='backpack'){c.fillStyle='#4a2e16';c.fillRect(0,12,6,13);c.fillStyle='#7a5230';c.fillRect(1,13,5,11);c.fillStyle='#93663c';c.fillRect(1,13,5,2);c.fillStyle='#5a3a1e';c.fillRect(1,17,5,1);c.fillStyle='#e8c050';c.fillRect(3,19,2,1);c.fillStyle='#5a3a1e';c.fillRect(1,22,5,1)}
 else if(eqk&&IT[eqk].shield&&!p.blocking){const sc=IT[eqk].col;c.fillStyle='#2a2028';c.fillRect(-1,13,7,12);c.fillStyle=sc;c.fillRect(0,14,5,10);c.fillStyle=shade2(sc,.7);c.fillRect(0,22,5,2);c.fillStyle='#fff4c0';c.fillRect(2,17,1,3)}
 else if(eqk==='parachute'&&!p.chute){c.fillStyle='#38402a';c.fillRect(1,13,5,10);c.fillStyle='#5e6a44';c.fillRect(2,14,4,8);c.fillStyle='#c8483a';c.fillRect(2,21,4,1);c.fillStyle='#d8d0b8';c.fillRect(3,16,2,1)}
 // legs
 const ly=24;
 c.drawImage(legBack,2*PX2+(air?-2:-st*PX2),ly-(lift&&st<0?PX2:0));
 c.drawImage(legFront,3*PX2+(air?2:st*PX2),ly-(lift&&st>0?PX2:0));
 const dv=i=>armor[i]&&IT[armor[i].k]&&IT[armor[i].k].dive;
 if(dv(2)){for(const[lx,up]of[[2*PX2+(air?-2:-st*PX2),lift&&st<0],[3*PX2+(air?2:st*PX2),lift&&st>0]]){const by=ly+10-(up?PX2:0);c.fillStyle='#202226';c.fillRect(lx,by,10,6);c.fillStyle='#4a4e56';c.fillRect(lx+1,by+1,8,3);c.fillStyle=IT[armor[2].k].col;c.fillRect(lx+1,by+1,8,1);c.fillStyle='#16181a';c.fillRect(lx-1,by+5,12,1)}}
 // torso, head
 c.drawImage(sprite('torso',body,'t'+key),0,12);
 if(dv(1)){const mc=IT[armor[1].k].col;c.fillStyle='#2a2a2e';c.fillRect(8,16,6,6);c.fillStyle='#4a4e56';c.fillRect(9,17,4,4);c.fillStyle='#6a6e76';c.fillRect(9,17,4,1);c.fillStyle='#2a1e14';c.fillRect(1,22,14,2);c.fillStyle=mc;c.fillRect(7,22,3,2)}
 if(pr){c.save();c.translate(8,7);c.rotate(-Math.PI/2);c.translate(-8,-7)}// head lifted to look ahead while crawling
 c.drawImage(sprite('head',body,'h'),0,0);
 if(dv(0)||dv(1))diveCollar(c,IT[(dv(0)?armor[0]:armor[1]).k].col);
 if(dv(0))diveHelmet(c,IT[armor[0].k].col);else if(armor[0]&&IT[armor[0].k].turban)drawTurban(c,ac(0));else if(ac(0))c.drawImage(sprite('helm',Object.assign({k:BASEPAL.k},tierPal(ac(0))),'m'+ac(0)),0,-2);
 if(pr)c.restore();
 if(offK){const it=IT[offK],hx=shoulder[0]-9*Math.sin(offA),hy=shoulder[1]+9*Math.cos(offA);
  if(it&&it.tool==='rod'&&!(heldK&&IT[heldK]&&IT[heldK].tool==='rod')){c.strokeStyle='#7a5230';c.lineWidth=1.5;c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+6,-6);c.stroke()}
  else if(it&&it.tool!=='rod')c.drawImage(itemIcon(offK),Math.round(hx-4),Math.round(hy-5),10,10)}
 // front arm + held item
 c.save();c.translate(shoulder[0],shoulder[1]);c.rotate(pr?-3.08-paddle+(swing+.15)*.35:swing);
 if(heldK){const it=IT[heldK],ic=itemIcon(heldK),hx=0,hy=9;if(it&&it.chroma)c.filter=`hue-rotate(${G.tick*5%360}deg) saturate(1.3)`;
  if(it&&it.type==='tool'&&it.tool==='bow'){c.save();c.translate(hx,hy+1);c.rotate(-Math.PI/2);c.drawImage(ic,-12,-12,24,24);c.restore()}
  else if(it&&it.type==='gun'){c.save();c.translate(hx,hy);c.rotate(Math.PI/2+(p.recoilT>0?-p.recoilT*.03:0));const sc=1.6;c.drawImage(ic,-it.hold[0]*sc,-it.hold[1]*sc,16*sc,16*sc);
   if(p.gun&&p.gun.mode==='reload'){const pr=1-p.gun.t/p.gun.T,o=Math.sin(pr*Math.PI*6)*4;c.fillStyle='#d8d0bc';c.fillRect(12*sc-it.hold[0]*sc+o,-1.5,10,1.2)}c.restore()}
  else if(it&&(it.type==='tool'||it.type==='grapple'||it.type==='shiphammer')&&GRIP[it.icon.shape]){const g=GRIP[it.icon.shape];c.save();c.translate(hx,hy);c.rotate(Math.PI/2-g.a);c.drawImage(ic,-g.h[0]*1.6,-g.h[1]*1.6,16*1.6,16*1.6);c.restore()}
  else{c.drawImage(ic,hx-5,hy-3,10,10)}}
 c.drawImage(sprite('arm',body,'f'+key),-2,-1);
 c.restore();c.restore()}
// the old diving dress: a round metal helmet with a grated glass port at the front and a small one at the side, a
// bolted collar over the shoulders, weights on the chest and lead-soled boots
const DIVEH=["....vv....","..kkkkkk..",".kLLMMMMk.","kLMMMkkkkk","kMgMMkgGgk","kMMMMkGGGk","kmMMMkgGgk",".kmMMkkkk.","..kkkkkk.."];
// a Nomad turban: cloth wound round the head, with a tail hanging down the back
// cloth wound snugly round the top of the head, folds running across it, the brow left bare, and the loose end hanging
// down the back of the neck
const TURB=["...kkkkk.","..kcaacak",".kcabaabk","kaabaabk.","kbbabbk..","kak......","kbk......","kak......",".k......."];
function drawTurban(c,col){const P={k:shade2(col,.45),a:col,b:shade2(col,.78),c:shade2(col,1.1)};for(let r=0;r<TURB.length;r++)for(let q=0;q<9;q++){const ch=TURB[r][q];if(ch==='.')continue;c.fillStyle=P[ch];c.fillRect(-2+q*2,-4+r*2,2,2)}}
function diveHelmet(c,col){const P={k:'#1e1610',M:col,L:shade2(col,1.25),m:shade2(col,.7),g:'#6a9ab8',G:'#22262a',v:shade2(col,.6)};
 for(let r=0;r<DIVEH.length;r++)for(let q=0;q<10;q++){const ch=DIVEH[r][q];if(ch==='.')continue;c.fillStyle=P[ch];c.fillRect(-2+q*2,-5+r*2,2,2)}
 c.fillStyle='#cfe8f4';c.fillRect(11,3,1,1);c.fillStyle=P.m;c.fillRect(1,3,1,1);c.fillRect(1,9,1,1)}
function diveCollar(c,col){c.fillStyle='#1e1610';c.fillRect(-1,11,18,4);c.fillStyle=shade2(col,.85);c.fillRect(0,12,16,2);c.fillStyle='#f0e0a8';for(const x of[1,5,10,14])c.fillRect(x,12,1,1)}
function shade2(c,f=.72){if(c[0]!=='#')return c;const n=parseInt(c.slice(1),16);const k=v=>Math.max(0,Math.min(255,Math.round(v*f)));return`rgb(${k(n>>16)},${k(n>>8&255)},${k(n&255)})`}
function drawPlayer(ctx,p,hover){const s=p.inv[p.sel];const it=s?IT[s.k]:null;let swing=-.15;
 if(p.blocking){const a=p.blockA;swing=(p.face>0?a:Math.PI-a)-Math.PI/2}
 else if(p.fishing&&it&&it.tool==='rod'&&p.useT<=0){swing=-2.35+(p.fishing.st==='reel'?Math.sin(G.tick*.5)*.1:0)}
 else if(p.useT>0){const ph=1-p.useT/p.useDur;swing=it&&it.type==='tool'&&it.tool!=='bow'?(-3.0+ph*2.7):(-1.2+ph*.6)}
 else if(it&&it.type==='gun'&&p.gun&&p.gun.mode==='reload'){swing=.35+Math.sin((1-p.gun.t/p.gun.T)*Math.PI*6)*.06}
 else if(it&&(it.tool==='bow'||it.type==='gun')&&(p.remote?p.aim!=null:G.mouseW)){const a=p.remote?p.aim:Math.atan2(G.mouseW.y-(p.y+13),G.mouseW.x-(p.x+p.w/2));swing=(p.face>0?a:Math.PI-a)-Math.PI/2}
 else if(it&&it.type==='tool')swing=-.6;
 if(p.climb)swing=-2.7+Math.sin(p.y*.2)*.35;
 if(p.inv0>0&&(p.inv0>>2)%2)ctx.globalAlpha=.5;
 if(p.crawl){// lying prone: the standing sprite turned on its side, head toward where you face
  ctx.save();ctx.translate(Math.round(p.x+p.w/2),Math.round(p.y+p.h/2-2));ctx.rotate(p.face>0?Math.PI/2:-Math.PI/2);drawPlayerSprite(ctx,{x:-6,y:-20,w:12,so:0,prone:1,vx:p.vx,ground:true,shirt:p.shirt},p.armor,s?s.k:null,swing,p.walk,p.face);ctx.restore()}
 else{if(p.chute){const o=Math.min(1,p.chute.t/10);drawCanopy(ctx,p.x+p.w/2,p.y-12-o*16,1,o,Math.sin(G.tick*.05)*.05+p.vx*.03,{x:p.x+p.w/2,y:p.y+15})}drawPlayerSprite(ctx,p,p.armor,s?s.k:null,swing,p.walk,p.face)}ctx.globalAlpha=1;
 if(p.blocking&&p.armor[3]){const sc=IT[p.armor[3].k].col,a=p.blockA,cx=p.x+p.w/2+Math.cos(a)*11,cy=p.y+16+Math.sin(a)*11;ctx.save();ctx.translate(cx,cy);ctx.rotate(a);
  ctx.fillStyle='#2a2028';ctx.fillRect(-3,-10,6,20);ctx.fillStyle=sc;ctx.fillRect(-2,-9,4,18);ctx.fillStyle=shade2(sc,.7);ctx.fillRect(1,-9,1,18);ctx.fillStyle='#fff4c0';ctx.fillRect(-1,-2,2,4);ctx.restore()}
 if(p.jarHold>20){const f=(p.jarHold-20)/160;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(p.x-4,p.y-9,20,3);ctx.fillStyle='#9fe0ff';ctx.fillRect(p.x-4,p.y-9,20*f,3)}
 if(p.gun&&p.gun.mode==='reload'){const f=1-p.gun.t/p.gun.T;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(p.x-4,p.y-9,20,3);ctx.fillStyle='#e8d070';ctx.fillRect(p.x-4,p.y-9,20*f,3)}}
// a still portrait of a creature for the Index
export function drawMobPortrait(type){const d=MOB[type];if(!d)return'';const c=document.createElement('canvas');c.width=c.height=72;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const m={type,d,x:0,y:0,w:d.w,h:d.h,vx:0,vy:0,face:1,t:30,flash:0,so:0,ground:true,hp:d.hp,maxHp:d.hp,male:true,size:1,var:type==='macaw'?0:1,ph:0,col:['#9a9490','#7a746e'],st:'idle',state:'idle',swim:0};
 const s=Math.min(60/d.w,60/d.h,4);g.translate(36,36);g.scale(s,s);m.x=-d.w/2;m.y=-d.h/2;drawMob(g,m);return c.toDataURL()}
// a creature recoloured by its Undergrowth hall: drawn plain onto a small canvas, then copied across through the colour filter once.
// (a filter left on while drawing many small shapes is very slow in browsers)
// (colour filters are far too slow to run on every creature every frame, so this uses blend modes instead:
//  a 'color' blend keeps each pixel's brightness and swaps in the hall's hue; a dark wash just shades it)
const MOBC=document.createElement('canvas'),MOBX=MOBC.getContext('2d'),MOBM=document.createElement('canvas'),MOBMX=MOBM.getContext('2d');
// gunshot: a glowing yellow teardrop pointing the way it flies (so it tips over as it drops), bright core at the head.
// pistol balls are regular, blunderbuss shot small, matchlock rounds long
const BALLG=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,220,90,.55)');r.addColorStop(.45,'rgba(255,190,50,.18)');r.addColorStop(1,'rgba(255,180,40,0)');g.fillStyle=r;g.fillRect(0,0,32,32);return c})();
// the Ocean's water takes on the colour of each biome, blending gradually across the borders: bright in the
// Shallows, green among the kelp, murky gold-green in the Sargasso, deep blue in the Open Sea
const OCOL=[[60,140,215,.55],[54,128,190,.6],[60,124,200,.58],[40,112,82,.68],[70,120,180,.6],[44,96,180,.64],[70,104,92,.66],[30,76,176,.66]];
function oceanTint(W){if(W._tint)return W._tint;const n=W.w,R=70,acc=OCOL.map(()=>new Float64Array(n+1));for(let x=0;x<n;x++)for(let b=0;b<8;b++)acc[b][x+1]=acc[b][x]+(W.obio[x]===b?1:0);
 const out=new Array(n);for(let x=0;x<n;x++){const l=Math.max(0,x-R),h=Math.min(n,x+R+1),c=[0,0,0,0];for(let b=0;b<8;b++){const wgt=(acc[b][h]-acc[b][l])/(h-l);if(!wgt)continue;for(let k=0;k<4;k++)c[k]+=OCOL[b][k]*wgt}out[x]=`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${c[3].toFixed(2)})`}
 return W._tint=out}
// soft shadows under every creature and player, on the ground or deck below them, fading the higher they are
function drawShadows(ctx,tx0,tx1){const W=G.world,list=[...G.mobs,G.player,...(G.remotes||[])];ctx.fillStyle='#000';
 for(const m of list){if(!m||m.dead||m.ghost||!isFinite(m.x))continue;const cx=m.x+m.w/2;if(cx<tx0*TS-40||cx>tx1*TS+40)continue;if(m.d&&(m.d.ai==='krill'||m.type==='spore_pod'))continue;
  const feet=m.y+m.h,tx=Math.floor(cx/TS);let gy=null;
  for(let k=0;k<8;k++){const ty=Math.floor(feet/TS)+k,id=W.get(tx,ty);if(SOLID[id]||PLAT[id]){gy=ty*TS;if(gy<feet-2)gy=null;else break}}
  if(G.ships)for(const s of G.ships){if(cx<s.x||cx>s.x+s.w*TS)continue;const c=Math.floor((cx-s.x)/TS);for(let cy=0;cy<s.h;cy++){const top=s.y+cy*TS;if(top<feet-2)continue;const id=s.fg[cy*s.w+c];if(SOLID[id]||PLAT[id]){if(gy==null||top<gy)gy=top;break}}}
  if(gy==null)continue;const d=(gy-feet)/TS,a=.3*(1-d/8);if(a<=.02)continue;const rw=Math.max(5,m.w*.55)*(1-d/16);
  ctx.globalAlpha=a;ctx.beginPath();ctx.ellipse(cx,gy-1,rw,Math.max(1.5,rw*.22),0,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}
// a sailing ship, drawn as one piece from its blocks (rebuilt only when it changes)
function drawShips(ctx){for(const s of G.ships||[]){if(!s.cv){const cv=document.createElement('canvas');cv.width=s.w*TS;cv.height=s.h*TS;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
  for(let cy=0;cy<s.h;cy++)for(let cx=0;cx<s.w;cx++){const ci=cy*s.w+cx,wl=s.bg[ci],id=s.fg[ci];if(wl){const[sx,sy]=wallXY(wl,0);c.drawImage(wallAtlas,sx,sy,TS,TS,cx*TS,cy*TS,TS,TS)}
   if(id){const[sx,sy]=atlasXY(id,0);c.drawImage(atlas,sx,sy,TS,TS,cx*TS,cy*TS,TS,TS);if(OPAQUE[id]){c.fillStyle='rgba(0,0,0,.3)';const o=(X,Y)=>X<0||Y<0||X>=s.w||Y>=s.h||!OPAQUE[s.fg[Y*s.w+X]];if(o(cx,cy-1))c.fillRect(cx*TS,cy*TS,TS,1);if(o(cx,cy+1))c.fillRect(cx*TS,cy*TS+TS-1,TS,1);if(o(cx-1,cy))c.fillRect(cx*TS,cy*TS,1,TS);if(o(cx+1,cy))c.fillRect(cx*TS+TS-1,cy*TS,1,TS)}}}
  s.cv=cv}ctx.drawImage(s.cv,Math.round(s.x),Math.round(s.y))}}
// dense fog hides the edges of the world: the Shore's at both ends, and the Ocean's beyond
function drawEdgeFog(ctx,tx0,tx1,ty0,ty1){const W=G.world;if(!W)return;const F=44;const y0=(ty0-2)*TS,hh=(ty1-ty0+4)*TS;
 for(const s of[-1,1]){const edge=s<0?0:W.w*TS,inner=edge-s*F*TS;if(s<0?tx0>F:tx1<W.w-F)continue;if(!W.dim&&W.biome[s<0?1:W.w-2]!==0)continue;
  const g=ctx.createLinearGradient(edge,0,inner,0);g.addColorStop(0,'rgba(214,222,228,.97)');g.addColorStop(.25,'rgba(206,215,222,.8)');g.addColorStop(.6,'rgba(200,210,218,.35)');g.addColorStop(1,'rgba(200,210,218,0)');
  ctx.fillStyle=g;ctx.fillRect(Math.min(edge,inner)-(s<0?TS*4:0),y0,F*TS+TS*4,hh)}}
function drawBall(ctx,q){const k=(q.gun||'').replace('hyper_',''),sz=k==='blunderbuss'||q.pel>1?[4,1.2]:k==='matchlock'?[12,1.8]:[7,1.7],L=sz[0],r=sz[1],a=Math.atan2(q.vy||0,q.vx||1);
 ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a);const gs=L+10;ctx.drawImage(BALLG,-gs*.65,-gs/2,gs,gs);
 ctx.fillStyle='#ffb020';ctx.beginPath();ctx.moveTo(-L,0);ctx.quadraticCurveTo(-L*.35,-r,0,-r);ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);ctx.quadraticCurveTo(-L*.35,r,-L,0);ctx.fill();
 ctx.fillStyle='#fff6b0';ctx.beginPath();ctx.moveTo(-L*.45,0);ctx.quadraticCurveTo(-L*.15,-r*.55,0,-r*.55);ctx.arc(0,0,r*.55,-Math.PI/2,Math.PI/2);ctx.quadraticCurveTo(-L*.15,r*.55,-L*.45,0);ctx.fill();ctx.restore()}
function drawMob(ctx,m){const T=m.fl&&UGFLAV[m.fl]&&UGFLAV[m.fl].mobT;if(!T||(m.v>0&&m.d.fish)||m.d.heart){drawMobRaw(ctx,m);return}
 const S=Math.ceil(Math.max(m.w,m.h)*2+90);if(MOBC.width<S){MOBC.width=MOBC.height=MOBM.width=MOBM.height=S}MOBX.setTransform(1,0,0,1,0,0);MOBX.clearRect(0,0,S,S);MOBX.imageSmoothingEnabled=false;
 const ox=m.x+m.w/2-S/2,oy=m.y+m.h/2-S/2;MOBX.setTransform(1,0,0,1,-ox,-oy);drawMobRaw(MOBX,m);MOBX.setTransform(1,0,0,1,0,0);
 if(T.shade){MOBX.globalCompositeOperation='source-atop';MOBX.fillStyle=T.shade;MOBX.fillRect(0,0,S,S)}
 else{MOBMX.globalCompositeOperation='copy';MOBMX.drawImage(MOBC,0,0);MOBX.globalCompositeOperation='color';MOBX.globalAlpha=T.a;MOBX.fillStyle=T.color;MOBX.fillRect(0,0,S,S);MOBX.globalAlpha=1;MOBX.globalCompositeOperation='destination-in';MOBX.drawImage(MOBM,0,0)}
 MOBX.globalCompositeOperation='source-over';ctx.drawImage(MOBC,0,0,S,S,ox,oy,S,S)}
function drawMobRaw(ctx,m){const d=m.d,x=m.x,y=m.y+(m.so||0),f=m.face,fl=m.flash>0;ctx.save();ctx.translate(x+m.w/2,y);ctx.scale(f,1);const w=m.w,h=m.h,X=-w/2;const c=(col)=>fl?'#ffffff':col;
 // kneeling (a zombie eating): the body drops onto its knees, shins folded back behind it
 if(m.baby>0&&!d.fox&&!d.fish){const s=.55+.45*(1-m.baby/(m.babyMax||9000));ctx.translate(0,h*(1-s));ctx.scale(s,s)}
 const kn=m.kneel&&m.h>30;if(kn){R(ctx,c('#3a3a4a'),-9,h-4,8,4);ctx.save();ctx.beginPath();ctx.rect(-30,-30,60,h+30);ctx.clip();ctx.translate(0,10+Math.round(Math.sin(G.tick*.25))*.5)}
 if(G.ugMob&&G.ugMob(ctx,m,c,w,h,X)){}else if(G.oceanMob&&G.oceanMob(ctx,m,c,w,h,X)){}else switch(m.type){
 case'slime':case'lava_slime':case'ice_slime':case'desert_slime':{if(m.quiver)ctx.translate(Math.round(Math.sin(G.tick*1.9)*.7),0);const fd=m.dissolve?Math.max(0,1-m.dissolve/70):1,sq=(m.ground?1:clamp(1+m.vy*.05,.8,1.25))*(m.dissolve?Math.max(.25,1-m.dissolve/90):1),hh=h*sq,ww=w/sq;ctx.fillStyle=c(d.col);ctx.globalAlpha=(m.type==='lava_slime'?1:.85)*fd;ctx.fillRect(-ww/2,h-hh,ww,hh);ctx.fillRect(-ww/2+2,h-hh-2,ww-4,2);ctx.globalAlpha=fd;R(ctx,'rgba(255,255,255,.5)',-ww/2+2,h-hh+1,3,2);R(ctx,'#102010',1,h-hh+4,2,2);R(ctx,'#102010',4,h-hh+4,2,2);ctx.globalAlpha=1;break}
 case'sentinel':{const wf=Math.sin(m.t*.22),cw=c('#f6f9ff'),cs=c('#d6e2f2'),cd2=c('#b6c6de');
  // angel wings: layered feathers that sweep with each beat
  for(const sd of[-1,1]){ctx.save();ctx.translate(sd*5,8);ctx.rotate(sd*(-.35+wf*.45));for(let f=0;f<4;f++){ctx.fillStyle=f%2?cs:cw;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(sd*(13-f*2),-6+f*4);ctx.lineTo(sd*(10-f*2),-3+f*4);ctx.lineTo(0,2+f);ctx.fill()}ctx.restore()}
  // puffy cloud body
  ctx.fillStyle=cd2;ctx.beginPath();ctx.arc(-4,14,5,0,7);ctx.arc(4,14,5,0,7);ctx.arc(0,17,5,0,7);ctx.fill();
  ctx.fillStyle=cs;ctx.beginPath();ctx.arc(-5,10,5,0,7);ctx.arc(5,10,5,0,7);ctx.arc(0,12,6,0,7);ctx.fill();
  ctx.fillStyle=cw;ctx.beginPath();ctx.arc(0,6,6,0,7);ctx.arc(-4,8,4,0,7);ctx.arc(4,8,4,0,7);ctx.fill();
  ctx.strokeStyle=c('#ffe070');ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(0,-2,5,1.6,0,0,7);ctx.stroke();
  ctx.fillStyle='rgba(90,230,255,.35)';ctx.fillRect(-4,4,9,5);ctx.fillStyle=fl?'#fff':'#5ae8ff';ctx.fillRect(-3,5,2,3);ctx.fillRect(2,5,2,3);ctx.fillStyle='#e8ffff';ctx.fillRect(-3,5,1,1);ctx.fillRect(2,5,1,1);break}
 case'fairy':{const P=[['#8ad8ff','#d8f4ff'],['#8ef09a','#dcffe0'],['#ffe680','#fffbe0'],['#ffa0dc','#ffe4f6']][m.var||0],wf=Math.abs(Math.sin(m.t*.5));
  ctx.globalAlpha=.25;ctx.fillStyle=P[0];ctx.beginPath();ctx.arc(0,4,8,0,7);ctx.fill();ctx.globalAlpha=.7;
  for(const sd of[-1,1]){ctx.fillStyle=P[0];ctx.beginPath();ctx.ellipse(sd*(2+3*wf),1,3*wf+.6,4,sd*.5,0,7);ctx.fill();ctx.fillStyle=P[1];ctx.beginPath();ctx.ellipse(sd*(2+2*wf),6,2*wf+.5,2.5,-sd*.5,0,7);ctx.fill()}
  ctx.globalAlpha=1;ctx.fillStyle=P[0];ctx.beginPath();ctx.arc(0,4,2.6,0,7);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,4,1.4,0,7);ctx.fill();break}
 case'golem':{const a=c('#8e9cbc'),dk=c('#5e6c8c'),lt=c('#aebcdc'),ln=c('#454f6c'),st=Math.abs(m.vx)>.2?Math.sin(m.t*.12)*2:0;
  R(ctx,dk,-9+st,26,7,8);R(ctx,dk,2-st,26,7,8);R(ctx,ln,-9+st,33,7,1);R(ctx,ln,2-st,33,7,1);
  R(ctx,a,-11,10,22,17);R(ctx,lt,-11,10,22,2);R(ctx,ln,-11,16,22,1);R(ctx,ln,-11,21,22,1);R(ctx,ln,-3,10,1,6);R(ctx,ln,4,16,1,5);R(ctx,ln,-6,21,1,6);
  R(ctx,c('#ffe070'),-1,17,3,3);ctx.globalAlpha=.3;R(ctx,'#ffe070',-2,16,5,5);ctx.globalAlpha=1;
  R(ctx,dk,-15,11,4,15);R(ctx,a,-15,24,5,5);R(ctx,dk,11,11,4,15);R(ctx,a,10,24,5,5);
  R(ctx,a,-6,0,12,10);R(ctx,lt,-6,0,12,2);R(ctx,ln,-6,7,12,1);R(ctx,dk,-6,9,12,1);
  ctx.globalAlpha=.4;R(ctx,'#ffe060',-4,3,10,4);ctx.globalAlpha=1;R(ctx,fl?'#fff':'#ffe040',-3,4,3,2);R(ctx,fl?'#fff':'#ffe040',2,4,3,2);break}
 case'castaway':{const sk=c('#5e8a86'),skd=c('#46706c'),cl=c('#8a7650'),pn=c('#36464e'),sw=m.swim?Math.sin(m.t*.09):Math.sin(m.t*.15),lean=m.swim?.95:0;
  ctx.save();ctx.translate(0,h/2);ctx.rotate(lean);ctx.translate(0,-h/2);
  R(ctx,pn,-3+sw*1.5,26,3,12);R(ctx,pn,0-sw*1.5,26,3,12);R(ctx,skd,-3+sw*1.5,36,3,2);R(ctx,cl,-4,11,8,15);R(ctx,c('#6a5a3a'),-4,22,8,1);R(ctx,c('#a89060'),-2,13,2,6);R(ctx,sk,-4,24,2,3);R(ctx,sk,3,20,1,4);
  R(ctx,sk,-4,1,9,9);R(ctx,skd,-4,1,9,2);R(ctx,c('#2e4644'),-4,0,7,2);R(ctx,'#ff2a18',2,4,2,2);R(ctx,'#ff2a18',-1,4,1,2);ctx.globalAlpha=.35;R(ctx,'#ff5030',1,3,4,4);ctx.globalAlpha=1;
  if(m.swim){const a=Math.sin(m.t*.07)*1.5;R(ctx,sk,2+a*.3,1,3,12);R(ctx,skd,4+a*.3,1,1,12);R(ctx,sk,-1-a*.3,3,3,10)}else{R(ctx,sk,1,12,10,3);R(ctx,skd,1,14,10,1)}ctx.restore();break}
 case'jellyfish':{const P=[['#f08ac0','#ffc8e4','#c0508a'],['#6ac0f0','#c4ecff','#3a7ac0'],['#f0a04a','#ffd8a0','#c06a20']][m.var||0],pulse=Math.sin(m.t*.035+(m.ph||0));
  const bw=w*(1+pulse*.08),bh=h*.42*(1-pulse*.1);ctx.globalAlpha=.82;
  for(let j=0;j<bh;j++){const t=1-j/bh,hw=Math.max(1,Math.round(bw/2*Math.sqrt(1-t*t)));R(ctx,c(j<2?P[1]:P[0]),-hw,Math.round(j),hw*2,1)}
  R(ctx,c(P[2]),-bw/2,Math.round(bh)-1,bw,1);R(ctx,c(P[1]),-bw/4,2,Math.max(1,bw/5),2);
  const n=Math.max(3,Math.round(w/3.5));for(let k=0;k<n;k++){const tx=-bw/2+1+k*(bw-2)/(n-1);for(let j=0;j<h*.58;j+=1){R(ctx,c(k%2?P[0]:P[2]),Math.round(tx+Math.sin(m.t*.06+k+j*.3)*1.2),Math.round(bh+j),1,1)}}
  ctx.globalAlpha=1;break}
 case'frostbitten':case'stranded':{const fr=m.type==='frostbitten',sk=fr?'#9ac0cc':'#a8a070',cl=fr?'#4a5a7a':'#c8b088',pn=fr?'#2e3a4a':'#6a5a40',lg=Math.sin(m.t*(fr?.09:.22))*(fr?2.5:3.5);
  R(ctx,c(pn),-3+lg*.4,26,3,12);R(ctx,c(pn),0-lg*.4,26,3,12);R(ctx,c(cl),-4,11,8,15);
  if(fr){R(ctx,'#e8f4ff',-4,11,3,2);R(ctx,'#e8f4ff',2,18,2,3);R(ctx,'#e8f4ff',-3,24,4,2)}else{R(ctx,c('#a8906a'),-4,24,2,2);R(ctx,c('#a8906a'),2,22,2,4);R(ctx,c('#a03028'),-4,2,9,2)}
  R(ctx,c(sk),-4,fr?1:3,9,fr?9:7);if(fr){R(ctx,'#e8f4ff',-4,0,9,2);R(ctx,'#cfeaff',-3,2,1,2);R(ctx,'#cfeaff',3,2,1,3)}R(ctx,fr?'#6af':'#200',2,5,2,2);R(ctx,c(sk),1,12,9,3);if(fr)R(ctx,'#cfeaff',8,15,1,2);break}
 case'zombie':case'skeleton':{const sk=m.type==='zombie'?'#7aa060':'#e0dccc',cl=m.type==='zombie'?'#5a4a6a':'#c8c4b4',lg=Math.sin(m.t*.15)*3;
  R(ctx,c(m.type==='zombie'?'#3a3a4a':sk),-3+lg*.4,26,3,12);R(ctx,c(m.type==='zombie'?'#3a3a4a':sk),0-lg*.4,26,3,12);R(ctx,c(cl),-4,11,8,15);if(m.type==='skeleton'){R(ctx,'#888476',-3,14,6,1);R(ctx,'#888476',-3,18,6,1)}
  R(ctx,c(sk),-4,1,9,9);R(ctx,'#200',2,4,2,2);if(m.type==='skeleton')R(ctx,'#200',-1,4,2,2);R(ctx,c(sk),1,12,9,3);break}
 case'deer':{const mv=Math.abs(m.vx)>.3,lg=mv?Math.sin(m.t*(m.st==='flee'||m.st==='charge'?.5:.25))*2.5:0,hd=m.eat?5:0,b=c('#9a6a3e'),dk=c('#6a4626'),lt=c('#d8b888');
  R(ctx,dk,X+3+lg,h-9,2,9);R(ctx,dk,X+7-lg,h-9,2,9);R(ctx,dk,X+15+lg,h-9,2,9);R(ctx,dk,X+18-lg,h-9,2,9);R(ctx,b,X+1,h-17,21,9);R(ctx,lt,X+4,h-10,15,2);R(ctx,c('#ffffff'),X-1,h-17,3,4);
  if(m.eat){// grazing: the neck reaches forward and down, muzzle in the grass
   R(ctx,b,X+19,h-17,5,4);R(ctx,b,X+21,h-14,5,4);R(ctx,b,X+23,h-11,4,3);R(ctx,b,X+25,h-9,5,6);R(ctx,b,X+26,h-4,4,4);R(ctx,c('#3a2a1a'),X+27,h-2,2,2);R(ctx,'#100808',X+28,h-7,1,1);R(ctx,dk,X+23,h-11,2,2);
   if(m.male){const a=c('#d8c8a0');R(ctx,a,X+25,h-14,1,5);R(ctx,a,X+23,h-16,1,3);R(ctx,a,X+23,h-14,3,1);R(ctx,a,X+27,h-15,1,3);R(ctx,a,X+26,h-13,2,1)}
   else{for(const[a2,b2]of[[5,h-15],[10,h-14],[14,h-15]])R(ctx,c('#e8d8b8'),X+a2,b2,1,1)}break}
  R(ctx,b,X+18,h-22+hd,4,8);R(ctx,b,X+19,h-25+hd,7,5);R(ctx,c('#3a2a1a'),X+25,h-23+hd,2,2);R(ctx,'#100808',X+22,h-24+hd,1,1);R(ctx,dk,X+18,h-27+hd,2,3);
  if(m.male){const a=c('#d8c8a0');R(ctx,a,X+19,h-31+hd,1,5);R(ctx,a,X+17,h-34+hd,1,4);R(ctx,a,X+20,h-34+hd,1,3);R(ctx,a,X+18,h-31+hd,3,1);R(ctx,a,X+22,h-32+hd,1,3);R(ctx,a,X+21,h-35+hd,1,3);R(ctx,a,X+23,h-35+hd,1,3)}
  else{for(const[a2,b2]of[[5,h-15],[10,h-14],[14,h-15]])R(ctx,c('#e8d8b8'),X+a2,b2,1,1)}break}
 case'buffalo':{const k=m.w/36,X=-18,h=26;ctx.translate(0,m.h);ctx.scale(k,k);ctx.translate(0,-26);const lg=Math.abs(m.vx)>.2?Math.sin(m.t*(m.st==='charge'?.5:.22))*2:0,hd=m.eat?6:0,br=c('#6a4428'),dk=c('#3e2614'),hr=c('#2a1a10');
  R(ctx,dk,X+4+lg,h-8,4,8);R(ctx,dk,X+10-lg,h-8,4,8);R(ctx,br,X+22+lg,h-8,4,8);R(ctx,br,X+28-lg,h-8,4,8);
  R(ctx,br,X+2,8,30,12);R(ctx,c('#7a5232'),X+4,9,22,3);R(ctx,dk,X+18,2,16,18);R(ctx,c('#4a2e18'),X+20,1,12,6);for(let i=0;i<5;i++)R(ctx,dk,X+18+i*3,19,2,3);
  R(ctx,dk,X,10,3,6);R(ctx,hr,X-1,14,2,5);
  R(ctx,dk,X+30,8+hd,8,10);R(ctx,c('#2e1e12'),X+36,12+hd,3,6);R(ctx,'#0a0604',X+33,11+hd,2,2);R(ctx,c('#d8cca8'),X+29,6+hd,2,3);R(ctx,c('#d8cca8'),X+29,5+hd,4,1);R(ctx,dk,X+31,17+hd,4,4);break}
 case'alligator':{const g=c('#3e5a2e'),d=c('#2c4220'),l=c('#7a8a4a'),lg=Math.abs(m.vx)>.05?Math.sin(m.t*.2)*1.5:0,bite=m.biteT>0;
  R(ctx,d,X+6+lg,h-3,4,3);R(ctx,d,X+24-lg,h-3,4,3);R(ctx,g,X-4,5,12,3);R(ctx,g,X-8,6,6,2);R(ctx,g,X+4,2,26,7);R(ctx,l,X+6,8,22,1);for(let i=0;i<6;i++)R(ctx,d,X+6+i*4,1,2,2);
  R(ctx,g,X+28,3,12,4);R(ctx,g,X+28,bite?9:7,12,bite?2:2);R(ctx,'#e8e0c0',X+31,bite?7:6,1,1);R(ctx,'#e8e0c0',X+35,bite?7:6,1,1);R(ctx,'#e8e0c0',X+38,bite?7:6,1,1);R(ctx,'#d8a020',X+30,2,2,2);R(ctx,'#1a1a10',X+31,2,1,2);if(bite)R(ctx,c('#a83a3a'),X+29,7,10,2);break}
 case'mummy':{const b='#d8ccb0',d='#a89c80',lg=Math.sin(m.t*.09)*2.5;R(ctx,c(d),-3+lg*.4,26,3,12);R(ctx,c(d),0-lg*.4,26,3,12);R(ctx,c(b),-4,11,8,15);for(let k=0;k<5;k++)R(ctx,c(d),-4,13+k*3,8,1);
  R(ctx,c(b),-4,1,9,9);R(ctx,c(d),-4,3,9,1);R(ctx,c(d),-4,7,9,1);R(ctx,'#1a0a08',0,4,5,2);R(ctx,'#ff2a1a',1,4,1,1);R(ctx,'#ff2a1a',3,4,1,1);R(ctx,c(b),1,12,10,3);R(ctx,c(d),5,12,1,3);R(ctx,c(d),8,12,1,3);if(m.t%40<20)R(ctx,c(d),9,15,1,3);break}
 case'rabbit':{const[bc,ec]=m.col||['#d8c8b0','#c8b090'],el=m.hare?6:4;R(ctx,c(bc),X,4,w,6);R(ctx,c(bc),2,0,4,5);R(ctx,c(ec),3,-el,1,el);R(ctx,c(ec),5,-el,1,el);R(ctx,m.col&&m.col[0]==='#2e2a2a'?'#c8b040':'#200',5,2,1,1);R(ctx,c(m.col&&m.col[0]==='#f2f2ee'?'#ffffff':'#f4f0e8'),X,5,2,2);break}
 case'bluegill':case'bass':case'perch':case'gar':case'trout':case'crappie':case'piranha':case'catfish':case'cod':case'seabass':case'tuna':case'swordfish':case'small_fry':case'nibbler':case'longeye':case'striker':case'sardine':case'mackerel':case'reef_wrasse':case'parrotfish':case'lanternfish':case'hatchetfish':case'anglerfish':case'flounder':{const P=m.v?(d.glow?(UGVAR[m.v]&&UGVAR[m.v].pal)||d.pal:FISHVAR[m.v]||d.pal):d.pal,sc=m.size||1;if(m.flee)ctx.globalAlpha=Math.max(0,m.fade);if(m.dark)ctx.globalAlpha=.45;ctx.translate(0,h/2);ctx.scale(sc,sc);ctx.translate(0,-h/2);
  const wig=Math.sin(m.t*(m.landed?.5:.25))*(m.landed?2:1);R(ctx,c(P[0]),X+2,1,w-6,h-2);R(ctx,c(P[0]),X+4,0,w-10,h);R(ctx,c(P[1]),X+3,h-3,w-8,2);R(ctx,c(P[2]),X-1,1+wig*.5,3,h-2);R(ctx,c(P[2]),X+w*.4,-1,w*.3,2);
  R(ctx,c(P[0]),X+w-5,1,3,h-2);R(ctx,'#101010',X+w-5,Math.floor(h/3),1,1);
  if(m.type==='gar'){R(ctx,c(P[0]),X+w-3,h/2-1,5,1.5)}if(m.type==='catfish'){R(ctx,c(P[2]),X+w-3,h-2,4,1);R(ctx,c(P[2]),X+w-3,h-3,3,1)}
  if(m.type==='swordfish'){R(ctx,c('#c8ccd4'),X+w-3,h/2-1,12,1.5);R(ctx,c(P[2]),X+w*.3,-4,w*.25,4)}if(m.type==='tuna'){for(let i=0;i<4;i++)R(ctx,c('#e8c040'),X+4+i*3,h-1,1,1)}
  if(m.type==='piranha'){R(ctx,'#f4f4f0',X+w-4,h-3,1,1);R(ctx,'#f4f4f0',X+w-3,h-3,1,1)}if(m.type==='trout'){R(ctx,c('#d87868'),X+4,h/2,w-10,1)}
  if(m.type==='longeye'){R(ctx,c(P[0]),X+w-3,h/2-1,6,1.5);R(ctx,c(P[1]),X+w-9,-2,5,2);R(ctx,'#101010',X+w-7,-2,2,1)}if(m.type==='striker'){R(ctx,c(P[2]),X+w-5,h-3,6,2);R(ctx,'#f4f4f0',X+w-4,h-4,1,1);R(ctx,'#f4f4f0',X+w-2,h-4,1,1);R(ctx,c(P[2]),X+w*.25,-3,w*.35,3)}if(d.glow&&!m.dark){const gv=m.v&&UGVAR[m.v]?UGVAR[m.v].g:'#ffe0a0';R(ctx,gv,X+3,h/2,w-9,1);R(ctx,'#fff2c0',X+w-6,1,1,1)}break}
 case'sparrow':case'cardinal':case'blue_jay':case'crow':case'vulture':case'hawk':case'eagle':case'snowy_owl':case'barn_owl':case'toucan':case'macaw':case'cockatoo':case'seagull':case'osprey':case'frigatebird':case'tropicbird':{
  if(m.peck>0){const k=m.peck>12?(24-m.peck)/12:m.peck/12;ctx.translate(0,h);ctx.rotate(.55*k);ctx.translate(0,-h)}
  let P=d.pal;if(m.type==='macaw'){P={red:['#d82a2a','#2a5ad0','#f0c020','#d82a2a','#e8e0d0'],yellow:['#f0c020','#2a8ad0','#f8e070','#f0c020','#3a3a3a'],blue:['#2a6ad8','#2a3a8a','#f0c020','#2a6ad8','#2a2a2a'],green:['#3aa040','#d82a2a','#a8d850','#3aa040','#2a2a2a']}[m.v||'red']}
  const sc=m.baby>0?.65:1,fl=m.flap||(!m.ground&&!m.carried);ctx.translate(0,h*(1-sc));ctx.scale(sc,sc);const ww=w,up=fl?Math.sin(m.t*(d.kind==='scav'?.15:.6))>0:false,owl=d.owl;
  R(ctx,c(P[0]),X+1,2,ww-3,h-4);R(ctx,c(P[2]),X+2,h-5,ww-6,2);
  if(d.tail)R(ctx,c(P[1]),X-6,h-5,8,2);else R(ctx,c(P[1]),X-2,h-5,4,2);
  if(fl){if(up)R(ctx,c(P[1]),X+ww*.25,-ww*.25,ww*.45,ww*.3+2);else R(ctx,c(P[1]),X+ww*.25,h-4,ww*.45,ww*.25+1)}else R(ctx,c(P[1]),X+2,3,ww*.55,h-6);
  const hx=X+ww-(owl?ww*.55:5),hs=owl?Math.round(ww*.55):5;R(ctx,c(P[3]),hx,owl?0:-1,hs,owl?h-3:5);if(m.type==='barn_owl')R(ctx,c('#fffaf2'),hx+1,1,hs-2,h-6);
  if(d.crest===1)R(ctx,c(P[0]),hx+1,-3,2,3);if(d.crest===2){R(ctx,c('#f0d030'),hx+1,-5,1,4);R(ctx,c('#f0d030'),hx+2,-4,1,3)}
  if(d.bill){R(ctx,c(P[4]),hx+4,0,6,3);R(ctx,c('#e8d020'),hx+4,0,6,1);R(ctx,'#1a1010',hx+9,1,1,2)}else R(ctx,c(P[4]),hx+hs,owl?h*.35:1,owl?1:2,owl?2:1);
  R(ctx,owl?c(P[5]||'#f0c020'):'#100808',owl?hx+hs-3:hx+3,owl?2:0,owl?2:1,owl?2:1);if(owl)R(ctx,'#100808',hx+hs-2,3,1,1);
  if(!fl&&!m.carried){R(ctx,c('#8a6a3a'),X+ww*.4,h-2,1,2);R(ctx,c('#8a6a3a'),X+ww*.6,h-2,1,2)}
  if(m.tame&&!m.baby)R(ctx,c('#c03030'),X+ww*.5,h-3,2,1);break}
 case'red_fox':case'tundra_fox':case'cream_fox':{const P={red_fox:['#d0602a','#a8481e','#f4ece0','#2a1a14'],tundra_fox:['#eef2f6','#c8d0d8','#ffffff','#7a8088'],cream_fox:['#e8d8b0','#c8b48a','#fff8ea','#8a7458']}[m.type],sc=m.baby>0?.6:1,mv=Math.abs(m.vx)>.15,lg=mv?Math.sin(m.t*.4)*1.5:0,sit=m.sit;ctx.translate(0,h*(1-sc));ctx.scale(sc,sc);
  R(ctx,c(P[3]),X+3+lg,sit?9:8,2,4);R(ctx,c(P[3]),X+13-lg,8,2,4);R(ctx,c(P[0]),X+1,sit?5:3,15,6);R(ctx,c(P[1]),X+3,sit?9:7,11,2);R(ctx,c(P[0]),X-6,sit?7:2,8,4);R(ctx,c(P[2]),X-8,sit?8:3,3,3);R(ctx,c(P[0]),X+13,0,7,6);R(ctx,c(P[2]),X+15,4,5,2);R(ctx,c(P[0]),X+13,-3,2,3);R(ctx,c(P[0]),X+17,-3,2,3);R(ctx,c(P[3]),X+20,2,1,1);R(ctx,m.type==='cream_fox'?'#d82020':'#1a1010',X+17,1,1,1);if(m.tame&&!m.baby){R(ctx,c('#c03030'),X+12,5,2,2)}break}
 case'bat':{if(m.asleep){// asleep: hanging upside down, wings wrapped round it
   const sw=Math.sin(m.t*.03)*.5;R(ctx,c('#2a1a2a'),-3,-2,6,9);R(ctx,c('#3a2a3a'),-2,-1,4,7);R(ctx,c('#1e121e'),-1,-3,1,2);R(ctx,c('#1e121e'),1,-3,1,2);R(ctx,c('#3a2a3a'),-2,6+sw,4,3);R(ctx,c('#2a1a2a'),-3,8+sw,1,1);R(ctx,c('#2a1a2a'),2,8+sw,1,1);break}
  const wf=Math.sin(m.t*.5)*4;R(ctx,c('#3a2a3a'),-3,2,6,6);ctx.fillStyle=c('#2a1a2a');ctx.beginPath();ctx.moveTo(-3,4);ctx.lineTo(-9,1+wf);ctx.lineTo(-6,7);ctx.fill();ctx.beginPath();ctx.moveTo(3,4);ctx.lineTo(9,1+wf);ctx.lineTo(6,7);ctx.fill();R(ctx,'#f44',0,4,1,1);R(ctx,'#f44',2,4,1,1);break}
 case'spider':{R(ctx,c('#2a2228'),-6,3,12,8);R(ctx,c('#3a3036'),4,4,6,6);ctx.strokeStyle=c('#1a1418');ctx.lineWidth=1.2;for(let i=0;i<4;i++){const o=Math.sin(m.t*.3+i)*2;ctx.beginPath();ctx.moveTo(-3+i*3,8);ctx.lineTo(-8+i*5,12+o);ctx.stroke()}R(ctx,'#f33',8,5,1,1);R(ctx,'#f33',8,7,1,1);break}
 case'scorpion':{if(m.shake>0)ctx.translate(Math.round(Math.sin(G.tick*1.7)*.8),0);const sk=m.strike>0?Math.sin((16-m.strike)/16*Math.PI):0;R(ctx,c('#a8743a'),-8,5,14,6);R(ctx,c('#8a5a2a'),-10,0,4,6);R(ctx,c('#8a5a2a'),-10+sk*8,-2-sk*2,6,3);R(ctx,c('#c03a1a'),-6+sk*10,-3-sk*2+sk*4,2,2);R(ctx,c('#8a5a2a'),6,6,4,3);for(let i=0;i<3;i++)R(ctx,c('#6a4a20'),-6+i*4,11,1,2);break}
 case'wolf':{const lg=Math.abs(m.vx)>.2?Math.sin(m.t*.28)*2:0,g=c('#4a4c50'),d=c('#34363a'),l=c('#5e6064');for(const[lx,o]of[[-11,1],[-7,-1],[6,1],[10,-1]])R(ctx,d,lx+o*lg*.5,12,3,7);R(ctx,g,-12,4,22,9);R(ctx,d,-12,10,22,3);for(const[a,b2]of[[-10,3],[-6,2],[-1,3],[3,2],[7,3]])R(ctx,d,a,b2,2,2);R(ctx,l,-8,6,3,1);R(ctx,l,1,7,4,1);R(ctx,g,6,0,9,9);R(ctx,d,5,1,3,8);R(ctx,g,13,4,5,4);R(ctx,d,14,7,4,2);R(ctx,g,7,-3,2,4);R(ctx,g,11,-3,2,4);R(ctx,'#000',11,2,2,2);R(ctx,'#f4f0e0',14,7,1,2);R(ctx,'#f4f0e0',16,7,1,2);R(ctx,d,-17,3,6,3);R(ctx,d,-19,5,3,2);break}
 case'harpy_old':{const wf=Math.sin(m.t*.3)*5;R(ctx,c('#f0c8a0'),-3,0,6,6);R(ctx,c('#5a8ad8'),-4,6,8,10);ctx.fillStyle=c('#7aaaf0');ctx.beginPath();ctx.moveTo(-4,7);ctx.lineTo(-13,2+wf);ctx.lineTo(-6,14);ctx.fill();ctx.beginPath();ctx.moveTo(4,7);ctx.lineTo(13,2+wf);ctx.lineTo(6,14);ctx.fill();R(ctx,c('#d8a040'),-3,16,2,5);R(ctx,c('#d8a040'),1,16,2,5);break}
 case'wraith':{ctx.globalAlpha=.75;R(ctx,c('#4a3a6a'),-7,4,14,20);R(ctx,c('#3a2a5a'),-6,0,12,8);ctx.fillStyle=c('#4a3a6a');for(let i=0;i<4;i++)ctx.fillRect(-7+i*4,24,3,4+Math.sin(m.t*.2+i)*2);R(ctx,'#8af0ff',-2,4,2,2);R(ctx,'#8af0ff',2,4,2,2);ctx.globalAlpha=1;break}
 case'imp':{const wf=Math.sin(m.t*.4)*4;R(ctx,c('#c8302a'),-4,4,8,10);R(ctx,c('#d8402a'),-4,-2,8,7);R(ctx,c('#3a1010'),-4,-4,2,3);R(ctx,c('#3a1010'),2,-4,2,3);R(ctx,'#ffd040',1,0,2,2);ctx.fillStyle=c('#7a1a1a');ctx.beginPath();ctx.moveTo(-3,6);ctx.lineTo(-11,wf);ctx.lineTo(-4,12);ctx.fill();ctx.beginPath();ctx.moveTo(3,6);ctx.lineTo(11,wf);ctx.lineTo(4,12);ctx.fill();break}
 case'goat':{const male=m.male,mv=Math.abs(m.vx)>.2,lg=mv?Math.sin(m.t*(m.st==='charge'?.6:.3))*2:0,stp=m.st==='stomp'?(Math.floor(m.t/7)%2?-3:0):0,wc=c(male?'#e2dccf':'#f2eee6'),dc=c('#b4ab9c'),hc=c('#8a7650');
  if(m.st==='charge')ctx.rotate(.08);
  R(ctx,dc,-9+lg*.5,12,2,6);R(ctx,wc,-6-lg*.5,12,2,6);R(ctx,dc,3-lg*.5,12+stp*.3,2,6);R(ctx,wc,6+lg*.5,12+stp,2,6);
  R(ctx,wc,-11,4,19,8);R(ctx,dc,-11,10,19,2);R(ctx,wc,-13,3,3,3);
  R(ctx,wc,6,-1,6,7);R(ctx,c('#e8e2d6'),11,2,3,4);R(ctx,dc,10,6,2,male?4:2);R(ctx,'#1a1414',9,1,1,1);R(ctx,dc,5,0,2,2);
  if(m.saddle){R(ctx,c('#7a4a24'),-7,2,10,3);R(ctx,c('#9a6234'),-6,1,8,2);R(ctx,c('#c8955a'),-8,1,2,2);R(ctx,c('#5e3a1c'),-3,5,2,6);R(ctx,'#a8aeb6',-3,10,2,2)}
  if(male){R(ctx,hc,6,-4,2,3);R(ctx,hc,3,-6,4,2);R(ctx,hc,1,-5,2,3);R(ctx,hc,1,-2,2,1)}else{R(ctx,hc,7,-3,1,2);R(ctx,hc,6,-4,1,1)}
  break}
 case'missing':{if(m.state==='rise'){// it stops shaking. The head comes up first, then it unfolds, slowly, to its full height
   const pale=c('#e8e4dc'),sh=c('#bdb6aa'),k=1-Math.max(0,m.cd)/170;
   if(k<.45){const u=k/.45,hy=26-u*5;R(ctx,sh,-6,42,12,4);R(ctx,pale,-5,38,10,5);R(ctx,pale,-4,30,8,10);R(ctx,sh,-4,33,8,1);R(ctx,sh,-4,36,8,1);
    R(ctx,pale,-1,hy,8,8);R(ctx,sh,-1,hy+6,8,1);if(u>.55){R(ctx,'#14080a',3,hy+3,2,2);R(ctx,'#14080a',0,hy+3,2,2)}R(ctx,pale,4,30,2,9);R(ctx,pale,6,38,3,3);break}
   const u=(k-.45)/.55,e=u*u*(3-2*u),d=Math.round((1-e)*18);// how far it still has to rise
   R(ctx,sh,-3,30+d*.4,2,16-d*.4);R(ctx,pale,0,30+d*.4,2,16-d*.4);R(ctx,sh,-3,45,3,1);R(ctx,pale,0,45,3,1);
   R(ctx,pale,-3,14+d,5,17);R(ctx,sh,-3,22+d,5,1);R(ctx,sh,-3,25+d,5,1);
   ctx.save();ctx.translate(-1,15+d);ctx.rotate(.05);R(ctx,sh,-1,0,2,17);ctx.restore();ctx.save();ctx.translate(1,15+d);ctx.rotate(-.05);R(ctx,pale,-1,0,2,17);ctx.restore();
   ctx.save();ctx.translate(0,7+d);ctx.rotate((1-e)*.6);R(ctx,pale,-4,-7,8,10);R(ctx,sh,-4,1,8,2);R(ctx,'#14080a',1,-3,2,2);R(ctx,'#14080a',-2,-3,2,2);ctx.restore();break}
  if(m.state==='sob'||m.state==='pace'){// curled up on the ground, face in its hands, shaking
   const pale=c('#e8e4dc'),sh=c('#bdb6aa'),jit=Math.sin(m.t*.9)>.6?1:0,heave=Math.sin(m.t*.12)*1;
   R(ctx,sh,-6,42,12,4);R(ctx,pale,-5,38,10,5);R(ctx,pale,-4,30+heave,8,10);R(ctx,sh,-4,33+heave,8,1);R(ctx,sh,-4,36+heave,8,1);
   R(ctx,pale,1+jit,26+heave,7,8);R(ctx,sh,1+jit,32+heave,7,1);R(ctx,pale,4+jit,30+heave,2,9);R(ctx,pale,6,38,3,3);break}
  if(m.h<20){// on all fours, squeezing through a gap
   const pale=c('#e8e4dc'),sh=c('#bdb6aa'),lg=Math.sin(m.t*.5)*3;R(ctx,pale,-14,4,24,6);R(ctx,sh,-14,8,24,1);R(ctx,pale,9,2,8,8);R(ctx,'#14080a',13,4,2,2);R(ctx,'#14080a',10,4,2,2);
   for(const[x0,ph]of[[-12,0],[-6,2],[4,1],[8,3]]){const o=Math.sin(m.t*.5+ph)*3;R(ctx,ph%2?sh:pale,x0+o,9,2,5)}R(ctx,pale,14+lg*.3,9,3,5);break}
  const ch=m.state==='chase',sc=m.state==='scream',sp=ch?.32:.12,lg=Math.sin(m.t*sp)*(ch?5:3),pale=c('#e8e4dc'),sh=c('#bdb6aa');
  R(ctx,sh,-3+lg*.5,30,2,16);R(ctx,pale,0-lg*.5,30,2,16);R(ctx,sh,-3+lg*.5,45,3,1);R(ctx,pale,0-lg*.5,45,3,1);
  R(ctx,pale,-3,14,5,17);R(ctx,sh,-3,22,5,1);R(ctx,sh,-3,25,5,1);R(ctx,sh,-3,19,5,1);
  const aa=ch?-.2:sc?-1.6:.15+Math.sin(m.t*.05)*.1;ctx.save();ctx.translate(-1,15);ctx.rotate(ch?-1.35:aa);R(ctx,sh,-1,0,2,17);ctx.restore();ctx.save();ctx.translate(1,15);ctx.rotate(ch?-1.5:sc?1.6:-.1);R(ctx,pale,-1,0,2,17);R(ctx,pale,-2,16,3,2);ctx.restore();
  ctx.save();ctx.translate(sc&&m.cd>30?(Math.random()-.5)*1.5:0,7);if(sc)ctx.rotate(-.5-(m.cd>30?Math.random()*.15:0));else if(m.lookUp)ctx.rotate(m.lookUp>0?-.45:.35);R(ctx,pale,-4,-7,8,10);R(ctx,sh,-4,1,8,2);R(ctx,'#14080a',1,-3,2,2);R(ctx,'#14080a',-2,-3,2,2);if(sc){R(ctx,'#14080a',-1,0,3,5)}else R(ctx,'#2a1416',-1,1,3,1);ctx.restore();break}
 case'shark':{const g=c('#4e5e6e'),d=c('#3a4856'),b=c('#dfe4e8'),sw=Math.sin(m.t*.12)*1.5;R(ctx,g,-20,3,36,10);R(ctx,g,-24,5,6,6);R(ctx,b,-16,10,30,4);R(ctx,g,14,4,8,8);R(ctx,b,15,10,7,3);R(ctx,g,20,6,5,5);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-6,3);ctx.lineTo(0,-8);ctx.lineTo(5,3);ctx.fill();ctx.beginPath();ctx.moveTo(-24,8);ctx.lineTo(-34,-2+sw);ctx.lineTo(-30,8);ctx.lineTo(-34,16+sw);ctx.fill();ctx.fillStyle=d;ctx.beginPath();ctx.moveTo(0,12);ctx.lineTo(-6,19);ctx.lineTo(4,13);ctx.fill();for(let i=0;i<3;i++)R(ctx,d,8+i*2,6,1,4);R(ctx,'#000',18,6,2,2);R(ctx,'#8a1a1a',19,6,1,1);ctx.fillStyle='#f4f4f0';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(14+i*2,10);ctx.lineTo(15+i*2,12);ctx.lineTo(16+i*2,10);ctx.fill()}R(ctx,'#2a1010',14,10,10,1);break}}
 if(kn){ctx.restore();const ic=itemIcon('flesh');ctx.drawImage(ic,4,17+Math.round(Math.sin(G.tick*.25)),8,8)}
 ctx.restore();if(m.hp<m.maxHp&&!G.noBars){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(x,m.y-6,m.w,3);ctx.fillStyle='#e84a3a';ctx.fillRect(x,m.y-6,m.w*Math.max(0,m.hp/m.maxHp),3)}}
