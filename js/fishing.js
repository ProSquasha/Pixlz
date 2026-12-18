// Pixlz — fishing: cast with right click, hook a bite with right click, then click fast to reel it in
import {TS,IT} from './data.js';
import {G,msg,depleteFish} from './entities.js';
import {LAVA} from './world.js';
import {sfx} from './music.js';
const isWater=(W,x,y)=>{const l=W.liq(x,y);return(l&15)&&!(l&LAVA)};
// a rod works from the main hand or the off-hand
export const mainRod=p=>{const s=p.inv&&p.inv[p.sel];return !!(s&&IT[s.k]&&IT[s.k].tool==='rod')};
const offRod=p=>{const o=p.armor&&p.armor[4];return !!(o&&IT[o.k]&&IT[o.k].tool==='rod')};
export const rodTip=p=>mainRod(p)||!offRod(p)?{x:p.x+p.w/2+p.face*15,y:p.y+(p.crawl?2:-9)}:{x:p.x+p.w/2+p.face*14,y:p.y+(p.crawl?6:-6)};
export const holdingRod=p=>mainRod(p)||offRod(p);
function stop(p,why){const F=p.fishing;if(!F)return;if(F.fish){F.fish.hooked=false;F.fish.lure=null;F.fish.cd=300}if(F.lured){F.lured.lure=null;F.lured.cd=300}p.fishing=null;if(why)msg(why,'#cfd8e8')}
export function fishClick(p,mw){const F=p.fishing;
 if(!F){const t=rodTip(p),dx=mw.x-t.x,dy=mw.y-t.y,l=Math.hypot(dx,dy)||1,sp=Math.min(9,2.5+l/30);p.fishing={st:'fly',x:t.x,y:t.y,vx:dx/l*sp,vy:dy/l*sp-2,t:0};sfx('cast');p.useT=10;p.useDur=10;return}
 if(F.st==='bite'){const f=F.lured;F.st='reel';F.fish=f;F.lured=null;f.hooked=true;f.lure=null;const t=rodTip(p);F.D=Math.hypot(f.x-t.x,f.y-t.y);F.max=F.D+7*TS;F.ang=Math.atan2(f.y-t.y,f.x-t.x);F.surge=0;sfx('splash');msg(`Hooked a ${f.d.n.toLowerCase()}! Click fast to reel it in`,'#9fe0ff');return}
 if(F.st==='reel'){F.D-=10;F.pulled=8;sfx('reel');return}
 stop(p)}
// where a landed fish should come down: at least 2-3 blocks back from the water, on the player's dry side
function landSpot(p,hookX){const W=G.world,pc=p.x+p.w/2,wd=Math.sign(hookX-pc)||p.face||1,fy=Math.floor((p.y+p.h-2)/TS);
 const wetCol=x=>{for(let y=fy-2;y<=fy+2;y++)if(isWater(W,x,y))return true;return false};
 let best=pc-wd*2.5*TS;for(let k=2;k<=8;k++){const x=Math.floor((pc-wd*(k+.5)*TS)/TS);if(W.solid(x,fy-1)&&W.solid(x,fy-2))break;let ok=true;for(let j=-2;j<=2;j++)if(wetCol(x+j))ok=false;if(k>=2&&ok&&!wetCol(x)){best=(x+.5)*TS;break}}
 return best}
export function updateFishing(){const p=G.player,F=p&&p.fishing,W=G.world;if(!F)return;if(p.dead||!holdingRod(p)){stop(p);return}F.t++;const t=rodTip(p);
 if(F.st==='fly'){F.vy+=.25;F.x+=F.vx;F.y+=F.vy;const tx=Math.floor(F.x/TS),ty=Math.floor(F.y/TS);
  if(isWater(W,tx,ty)){let top=ty;while(top>0&&isWater(W,tx,top-1))top--;F.st='wait';F.y=top*TS+3;F.tx=tx;F.ty=top;sfx('plop');for(let i=0;i<5;i++)G.parts.push({x:F.x,y:F.y,vx:(Math.random()-.5)*1.5,vy:-Math.random()*1.5,c:'rgba(190,220,255,.8)',life:16,g:.15})}
  else if(W.solid(tx,ty)||Math.hypot(F.x-t.x,F.y-t.y)>18*TS){F.st='ground';F.vx=F.vy=0}}
 else if(F.st==='wait'||F.st==='bite'){const lw=W.liq(F.tx,F.ty);if(!isWater(W,F.tx,F.ty)){stop(p);return}F.bob=Math.sin(F.t*.08)*1;
  if(Math.hypot(F.x-t.x,F.y-t.y)>22*TS){stop(p,'The line went slack');return}
  // depth counts for less than distance across, so fish lurking on the bottom of a deep pool still come up for the bait
  if(!F.lured&&F.t%30===0){let best=9*TS;for(const m of G.mobs){if(!m.d.fish||m.d.fry||m.hooked||m.dead||m.landed||m.cd>0||m.lure||m.tame)continue;const d2=Math.hypot(m.x+m.w/2-F.x,(m.y-F.y)*.4);if(d2<best){best=d2;F.lured=m}}if(F.lured){F.lured.lure=F;F.biteT=150+Math.floor(Math.random()*330);if(G.netClaim)G.netClaim(F.lured)}}
  if(F.lured){const m=F.lured;if(m.dead||!G.mobs.includes(m)){F.lured=null;F.st='wait';return}
   if(F.st==='wait'&&--F.biteT<=0){F.st='bite';F.win=m.d.wary?32:55;sfx('plop');for(let i=0;i<6;i++)G.parts.push({x:F.x,y:F.y,vx:(Math.random()-.5)*2,vy:-Math.random()*2,c:'rgba(190,220,255,.9)',life:18,g:.15})}
   else if(F.st==='bite'&&--F.win<=0){m.lure=null;m.cd=420;F.lured=null;F.st='wait';msg('It got away... wait for another bite','#cfd8e8')}}}
 else if(F.st==='reel'){const f=F.fish;if(!f||f.dead){stop(p);return}const sz=f.size||1;if(F.pulled>0)F.pulled--;
  if(--F.surge<=0)F.surge=Math.random()<.02?40:0;F.D+=f.d.str*.2*sz*(F.surge>0?2.2:1);F.ang+=Math.sin(F.t*.05)*.004;
  const fx=t.x+Math.cos(F.ang)*F.D,fy=Math.max(t.y,t.y+Math.sin(F.ang)*F.D);f.x=fx-f.w/2;f.y=fy-f.h/2;f.face=Math.cos(F.ang)>0?1:-1;F.x=fx;F.y=fy;
  if(F.t%5===0)G.parts.push({x:fx,y:fy-2,vx:(Math.random()-.5),vy:-Math.random(),c:'rgba(190,220,255,.7)',life:12,g:.12});
  const tx=Math.floor(fx/TS),ty=Math.floor(fy/TS);
  if(F.D>F.max){stop(p,'Snap! The line broke and the fish got away');sfx('snap');return}
  if(F.D<20||(!isWater(W,tx,ty)&&!isWater(W,tx,ty-1))){f.hooked=false;const L=landSpot(p,fx);f.x=p.x+p.w/2-f.w/2;f.y=p.y+4;f.vy=-5.2;f.vx=Math.max(-7,Math.min(7,(L-(p.x+p.w/2))/11));f.landed=1;f.t=0;p.fishing=null;sfx('splash');depleteFish(f.x,.2);
   msg(`Landed a ${sz>=1.25?'big ':sz<.85?'small ':''}${f.d.n.toLowerCase()}! Finish it off`,'#9fe0ff')}}}
export function drawFishing(ctx,pp){const p=pp||G.player,F=p&&p.fishing;if(!F)return;const t=rodTip(p),bx=F.x,by=F.y+(F.bob||0)+(F.st==='bite'?3:0);
 ctx.strokeStyle='rgba(235,235,235,.75)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(t.x,t.y);const sag=F.st==='reel'?2:10;ctx.quadraticCurveTo((t.x+bx)/2,(t.y+by)/2+sag,bx,by);ctx.stroke();
 if(F.st!=='reel'){ctx.fillStyle='#e83030';ctx.fillRect(bx-1.5,by-2,3,2);ctx.fillStyle='#ffffff';ctx.fillRect(bx-1.5,by,3,1.5)}
 else if(!G.noBars&&!p.remote&&F.max){const f=F.fish,pr=Math.max(0,Math.min(1,1-(F.D-20)/(F.max-20)));ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(p.x-10,p.y-12,32,4);ctx.fillStyle=F.D>F.max-2*TS?'#ff6a5a':'#7ad0ff';ctx.fillRect(p.x-10,p.y-12,32*pr,4)}}
