// Pixlz — diving: how long your air lasts and how deep your suit can take you, flares, air pumps that feed hoses and
// pump the sea out of a sealed room, beacons, and the compass that finds them
import {BID,B,TS,IT,SOLID} from './data.js';
import {G,msg,hurtPlayer} from './entities.js';
import {sfx} from './music.js';

// ---- the suit ----
// the helmet holds the air; the depth you can take is set by the weakest piece of the suit you are wearing
const dv=s=>s&&IT[s.k]&&IT[s.k].dive;
export function airMax(p){const h=dv(p.armor[0]);return Math.round((h&&h.air?h.air:600)*(p.armor[3]&&p.armor[3].k==='pearl_charm'?1.6:1))}
export function safeDepth(p){const a=[0,1,2].map(i=>dv(p.armor[i]));if(a.every(Boolean))return Math.min(...a.map(d=>d.depth));return 40}
G.airMax=airMax;G.safeDepth=safeDepth;

let pressWarn=0;
function pressure(p){const W=G.world;if(!W.obio||!p.headWater||p.noclip)return;const d=Math.floor((p.y+p.h/2)/TS)-W.seaLevel,safe=safeDepth(p);if(d<=safe)return;
 if(G.tick%60===0){hurtPlayer(4+Math.floor((d-safe)/10)*2,null);G.shake=Math.max(G.shake||0,3);if(G.tick-pressWarn>480){pressWarn=G.tick;msg(safe>40?`The pressure is crushing you! Your suit is only good to ${safe} m`:'The pressure is crushing you! You need a full dive suit to go below 40 m','#f88')}}}

// ---- flares: thrown, they sink slowly and burn red for half a minute, in water or out ----
export function useFlare(p,mw){const s=p.inv[p.sel];if(!s||s.k!=='flare')return false;const cx=p.x+p.w/2,cy=p.y+10,dx=mw.x-cx,dy=mw.y-cy,d=Math.hypot(dx,dy)||1;
 (G.flares=G.flares||[]).push({x:cx,y:cy,vx:dx/d*5.5,vy:dy/d*5.5-1,life:1800});s.n--;if(!s.n)p.inv[p.sel]=null;sfx('ignite');return true}
G.useFlare=useFlare;
function flaresTick(){const W=G.world,F=G.flares;if(!F)return;for(let i=F.length-1;i>=0;i--){const f=F[i];if(--f.life<=0){F.splice(i,1);continue}
 const tx=Math.floor(f.x/TS),ty=Math.floor(f.y/TS),wet=W.liq(tx,ty)&15;
 if(f.stuck){}else{if(wet){f.vx*=.92;f.vy+=(.35-f.vy)*.08}else f.vy=Math.min(f.vy+.25,8);
  const nx=f.x+f.vx,ny=f.y+f.vy;if(SOLID[W.get(Math.floor(nx/TS),Math.floor(ny/TS))]){if(SOLID[W.get(Math.floor(nx/TS),ty)])f.vx=0;if(f.vy>0&&SOLID[W.get(tx,Math.floor(ny/TS))])f.stuck=1;f.vy=0}else{f.x=nx;f.y=ny}}
 if(G.tick%3===0)G.parts.push({x:f.x,y:f.y-2,vx:(Math.random()-.5)*.6,vy:wet?-.6:-.4-Math.random()*.4,c:Math.random()<.5?'#ff7a5a':'#ffd0a0',life:18,g:wet?-.01:.02})}}
export function drawFlares(ctx){for(const f of G.flares||[]){ctx.fillStyle='#a01a10';ctx.fillRect(Math.round(f.x)-1,Math.round(f.y)-3,3,5);ctx.fillStyle=f.life%8<4?'#ffe0c0':'#ff6a4a';ctx.fillRect(Math.round(f.x)-1,Math.round(f.y)-4,3,2)}}
export function diveLights(L,rx,ry,rw,rh){for(const f of G.flares||[]){const fx=Math.floor(f.x/TS)-rx,fy=Math.floor(f.y/TS)-ry,fade=Math.min(1,f.life/240),R=11,v0=1.2*fade;
  for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const x=fx+dx,y=fy+dy;if(x<0||y<0||x>=rw||y>=rh)continue;const v=v0*(1-Math.hypot(dx,dy)/R);if(v>L[y*rw+x])L[y*rw+x]=v}}}

// ---- air pumps and hoses ----
// a pump standing in air feeds every hose joined to it: a diver touching the hose breathes. A pump under water inside a
// sealed room pumps the water out, from the top down, until the room is dry
const N4=[[1,0],[-1,0],[0,1],[0,-1]];let hoseMsg=0,openMsg=0;
function pumpsTick(p){const W=G.world,cx=Math.floor((p.x+p.w/2)/TS),cy=Math.floor((p.y+p.h/2)/TS),P=BID.air_pump,H=BID.air_hose;
 // pumps near you: draining sealed rooms
 for(let y=cy-30;y<=cy+30;y++)for(let x=cx-45;x<=cx+45;x++){if(W.get(x,y)!==P)continue;if(!(W.liq(x,y)&15))continue;
  const seen=new Set([y*W.w+x]),q=[[x,y]],cells=[];let open=false;
  while(q.length){const[a,b]=q.pop();cells.push([a,b]);if(cells.length>900||b<=W.seaLevel){open=true;break}for(const[dx,dy]of N4){const X=a+dx,Y=b+dy,i=Y*W.w+X;if(seen.has(i)||!W.inb(X,Y))continue;seen.add(i);if(SOLID[W.get(X,Y)])continue;if(W.liq(X,Y)&15)q.push([X,Y])}}
  if(open){if(G.tick-openMsg>900&&Math.abs(x-cx)<12){openMsg=G.tick;msg('The air pump can\'t keep up: this space is open to the sea. Seal it in to pump it dry','#9ac8e8')}continue}
  cells.sort((u,v)=>u[1]-v[1]);for(let k=0;k<Math.min(10,cells.length);k++){const[a,b]=cells[k],i=b*W.w+a;W.lq[i]=0;W.markDirty(a,b)}
  if(G.tick%60===0&&Math.abs(x-cx)<20)sfx('plop')}
 // breathing through a hose
 if(!p.headWater)return;let start=null;for(let dy=-1;dy<=2&&!start;dy++)for(let dx=-1;dx<=1;dx++){const id=W.get(cx+dx,cy+dy);if(id===H||id===P){start=[cx+dx,cy+dy];break}}if(!start)return;
 const seen=new Set([start[1]*W.w+start[0]]),q=[start];let fed=false;
 while(q.length&&seen.size<500){const[a,b]=q.pop();if(W.get(a,b)===P&&!(W.liq(a,b)&15)){fed=true;break}for(const[dx,dy]of N4){const X=a+dx,Y=b+dy,i=Y*W.w+X;if(seen.has(i))continue;const id=W.get(X,Y);if(id!==H&&id!==P)continue;seen.add(i);q.push([X,Y])}}
 if(fed){p.air=Math.min(airMax(p),p.air+60);if(G.tick-hoseMsg>1800){hoseMsg=G.tick;msg('Breathing through the air hose','#9ac8e8')}}}

// ---- beacons and the compass ----
export function compassHud(p){if(!p.inv.some(s=>s&&s.k==='compass')&&!(p.armor[4]&&p.armor[4].k==='compass'))return '';const W=G.world,px=p.x/TS,py=p.y/TS,out=[];
 const dir=(x,y,label)=>{const dx=x-px,dy=y-py,d=Math.round(Math.hypot(dx,dy));const a=Math.atan2(dy,dx),ar='→↘↓↙←↖↑↗'[Math.round(((a+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8];out.push(`${label} ${ar} ${d} m`)};
 let best=null,bd=1e9;for(const[x,y]of W.beacons||[]){const d=Math.hypot(x-px,y-py);if(d<bd&&d>2){bd=d;best=[x,y]}}if(best)dir(best[0]+.5,best[1]+.5,'Beacon');
 const s=(G.ships||[]).find(s=>s!==p.ship);if(s)dir(s.x/TS+s.w/2,s.y/TS,'Ship');else if(!p.ship&&W.anchored&&W.anchored.length){const a=W.anchored[0];dir(a.x0+a.w/2,a.y0,'Ship')}
 if(W.spawn&&!best)dir(W.spawn.x/TS,W.spawn.y/TS,W.obio?'Arrival':'Spawn');return out.join(' · ')}
G.compassHud=compassHud;

// planted giant kelp climbs a block every few seconds until it nears the surface, now and then setting a pod
export function kelpTick(W){const L=W.kelpGrow;if(!L||!L.length)return;for(let i=L.length-1;i>=0;i--){const k=L[i],base=W.get(k.x,k.y);
  if(base!==BID.giant_kelp_seed&&base!==BID.giant_kelp){L.splice(i,1);continue}if(Math.random()<.5)continue;
  const wet=(x,y)=>{const id=W.get(x,y);return (W.liq(x,y)&15)&&(!id||(!SOLID[id]&&!B[id].k.startsWith('giant_kelp')&&id!==BID.kelp_pod&&!B[id].ship))},ty=k.y-k.h-1;
  if(k.h>=k.max||!wet(k.x,ty)||!wet(k.x,ty-1)){if(k.h===0&&!(W.liq(k.x,k.y)&15)){}else L.splice(i,1);continue}
  if(k.h===0)W.set(k.x,k.y,BID.giant_kelp);else W.set(k.x,k.y-k.h,BID.giant_kelp);W.set(k.x,ty,BID.giant_kelp_top);k.h++;
  if(k.h>3&&Math.random()<.1){const sd=Math.random()<.5?-1:1;if(wet(k.x+sd,k.y-k.h+1))W.set(k.x+sd,k.y-k.h+1,BID.kelp_pod)}}}
// thin films of water lying on land dry up: a poured bucket that has spread out evaporates instead of lingering forever
function evaporate(W,p){const cx=Math.floor(p.x/TS),cy=Math.floor(p.y/TS);for(let y=Math.max(1,cy-35);y<Math.min(W.h-1,cy+35);y++)for(let x=Math.max(0,cx-60);x<Math.min(W.w,cx+60);x++){const i=y*W.w+x,v=W.lq[i],l=v&15;if(!l||l>3||(v&16))continue;
  if((W.lq[i-W.w]&15)||!SOLID[W.fg[i+W.w]]||(W.lq[i-1]&15)>4||(W.lq[i+1]&15)>4)continue;if(Math.random()<.35)W.lq[i]=l-1}}
export function diveTick(){const p=G.player,W=G.world;if(!p||!W)return;flaresTick();if(G.tick%200===0)kelpTick(W);if(G.tick%90===45)evaporate(W,p);if(p.dead)return;pressure(p);if(G.tick%20===0)pumpsTick(p)}
