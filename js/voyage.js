// Pixlz — the voyage: the arrival cutscene when you sail out of the fog into the Ocean, the fog lifting when you come
// home, and "Sail Around", which takes a ship blocked by land around to the far side
import {TS,SOLID} from './data.js';
import {G,msg,spawnMob,hitSolid} from './entities.js';
import {cam} from './render.js';
import {sfx} from './music.js';

const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
const aboard=s=>[G.player,...(G.remotes||[]),...G.mobs].filter(e=>e&&(e.onShip===s||e.atHelm===s||e.ship===s));

// ---- arrival: out of the fog and into the Shallows ----
export function startArrival(ship){const W=G.world,p=G.player;
 const c={t:0,dur:560,mode:'arrive',ship,jumps:[],x1:ship?ship.x:p.x};
 if(ship){const dx=6*TS-ship.x;for(const e of aboard(ship)){e.x+=dx}ship.x+=dx;ship.vx=0}
 c.camX0=Math.max(4*TS,ship?ship.x:p.x-60*TS);G.cine=c;sfx('splash')}
export function startReturn(){G.cine={t:0,dur:150,mode:'return',jumps:[]}}

export function cineActive(){return !!(G.cine||G.fade)}
export function skipCine(){if(G.cine&&G.cine.mode==='arrive'&&G.cine.t>5)G.cine.t=G.cine.dur-1}

export function cineTick(){const c=G.cine,W=G.world,p=G.player;
 if(G.fade){const f=G.fade;f.t++;if(f.t===f.dur>>1&&f.mid)f.mid();if(f.t>=f.dur)G.fade=null}
 if(!c)return;c.t++;const k=ease(c.t/c.dur);const hud=document.getElementById('hud');if(hud)hud.style.visibility=c.mode==='arrive'&&c.t<c.dur?'hidden':'';
 if(c.mode==='arrive'){
  // the ship sails in from the fog; without one, the view drifts in over the water to where you wait in your canoe
  if(c.ship&&G.ships.includes(c.ship)){const s=c.ship,tx=6*TS+(c.x1-6*TS)*ease(Math.min(1,c.t/(c.dur*.85))),dx=tx-s.x;for(const e of aboard(s))e.x+=dx;s.x=tx;s.vx=0}
  else{const tx=c.camX0+(p.x-c.camX0)*ease(Math.min(1,c.t/(c.dur*.8)));cam.x=tx;cam.y=p.y-10}
  // a few gulls overhead, and fish leaping ahead of you
  if(c.t===40)for(let i=0;i<3;i++){const m=spawnMob('seagull',cam.x+120+i*40,(W.seaLevel-9-i*2)*TS);if(m){m.st='fly';m.vx=1.4}}
  if([150,230,300,345,420].includes(c.t)){const n=c.t===300?3:1;for(let i=0;i<n;i++)c.jumps.push({x:cam.x+80+Math.random()*220+i*14,y:W.seaLevel*TS,vx:(Math.random()<.5?-1:1)*(1+Math.random()*.6),vy:-5-Math.random()*1.5,big:Math.random()<.3})}}
 for(let i=c.jumps.length-1;i>=0;i--){const j=c.jumps[i];j.x+=j.vx;j.y+=j.vy;j.vy+=.22;
  if(j.vy>0&&j.y>=W.seaLevel*TS){for(let q=0;q<10;q++)G.parts.push({x:j.x,y:W.seaLevel*TS,vx:(Math.random()-.5)*2.4,vy:-1.5-Math.random()*2.5,c:q%2?'#e8f6ff':'#9ad0f0',life:26,g:.18});sfx('plop');c.jumps.splice(i,1)}
  else if(j.y<W.seaLevel*TS&&!j.splashed){j.splashed=1;for(let q=0;q<6;q++)G.parts.push({x:j.x,y:W.seaLevel*TS,vx:(Math.random()-.5)*1.6,vy:-1-Math.random()*2,c:'#e8f6ff',life:20,g:.18})}}
 if(c.t>=c.dur){G.cine=null;if(hud)hud.style.visibility='';if(c.mode==='arrive')msg('The fog thins, and open water stretches ahead. You have reached the Ocean.','#cfe8ff');else msg('The fog parts on familiar water. You are back on the Shore.','#cfe8ff')}}

// drawn over the finished frame, in screen pixels
export function drawCine(ctx,VW,VH){const c=G.cine;
 if(c){const t=c.t,sx=x=>(x-cam.x)*cam.z+VW/2,sy=y=>(y-cam.y)*cam.z+VH/2;
  // leaping fish
  for(const j of c.jumps){const X=sx(j.x),Y=sy(j.y),a=Math.atan2(j.vy,j.vx),z=cam.z*(j.big?1.5:1);ctx.save();ctx.translate(X,Y);ctx.rotate(a);ctx.scale(z,z);ctx.fillStyle='#9aa8b8';ctx.beginPath();ctx.ellipse(0,0,6,2.6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e8eef4';ctx.fillRect(-4,0,9,1.5);ctx.fillStyle='#6a7888';ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-9,-3);ctx.lineTo(-9,3);ctx.fill();ctx.fillStyle='#101418';ctx.fillRect(3,-1,1,1);ctx.restore()}
  // the fog, thick at first and lifting
  const fog=c.mode==='arrive'?1-ease((t-40)/260):1-ease(t/c.dur);if(fog>0){ctx.fillStyle=`rgba(206,214,222,${fog})`;ctx.fillRect(0,0,VW,VH)}
  if(c.mode==='arrive'){
   // letterbox, and the name of the place you have reached
   const lb=Math.round(Math.min(VH*.09,70)*ease(Math.min(t/40,(c.dur-t)/40)));ctx.fillStyle='#000';ctx.fillRect(0,0,VW,lb);ctx.fillRect(0,VH-lb,VW,lb);
   const ta=Math.max(0,Math.min(1,(t-250)/50,(c.dur-30-t)/50));if(ta>0){ctx.save();ctx.globalAlpha=ta;ctx.textAlign='center';ctx.fillStyle='rgba(0,0,0,.35)';ctx.font='bold 46px Georgia,serif';ctx.fillText('The Shallows',VW/2+2,VH*.3+2);ctx.fillStyle='#f4f8fc';ctx.fillText('The Shallows',VW/2,VH*.3);ctx.font='italic 18px Georgia,serif';ctx.fillStyle='#dce8f2';ctx.fillText('The Ocean',VW/2,VH*.3+30);ctx.restore()}
   if(t>30){ctx.save();ctx.globalAlpha=.6;ctx.font='12px sans-serif';ctx.textAlign='right';ctx.fillStyle='#ccc';ctx.fillText('Press any key to skip',VW-16,VH-Math.max(lb,8)-8);ctx.restore()}}}
 if(G.fade){const f=G.fade,a=Math.max(0,1-Math.abs(f.t-f.dur/2)/(f.dur/2)*1.15);ctx.fillStyle=`rgba(0,0,0,${Math.min(1,a*1.3)})`;ctx.fillRect(0,0,VW,VH);
  if(f.text&&a>.6){ctx.save();ctx.globalAlpha=Math.min(1,(a-.6)*3);ctx.textAlign='center';ctx.font='italic 20px Georgia,serif';ctx.fillStyle='#e8eef4';ctx.fillText(f.text,VW/2,VH/2);ctx.restore()}}}

// ---- Sail Around: blocked by land, the ship goes around it and waits on the far side ----
function clearAt(s,X){// X in tiles: room for the whole ship there, with a little water around it, and the floor below the keel
 const W=G.world,y0=s.y,bot=Math.ceil((s.y+s.h*TS)/TS);if(X<4||X+s.w>W.w-4)return false;
 if(hitSolid((X-2)*TS,y0,(s.w+4)*TS,s.h*TS-2))return false;for(let x=X-2;x<X+s.w+2;x++)if(W.surf[x]<=bot)return false;return true}
export function sailAroundAsk(s,dir){if(!G.dimAsk||G.cine||G.fade)return;if((s.askT||0)>G.tick)return;s.askT=G.tick+600;
 const x0=Math.round(s.x/TS);let X=null;for(let d=s.w+2;d<420;d++){const c=dir>0?x0+d:x0-d;if(clearAt(s,c)){X=c;break}}
 if(X===null){msg('Land blocks the way, and there is no water to sail around it','#ccc');return}
 G.dimAsk(`Land blocks the way. Sail around it? (${Math.abs(X-x0)} m ${dir>0?'east':'west'})`,'Sail Around','Not yet',()=>{G.fade={t:0,dur:110,text:'You sail around…',mid:()=>{const dx=X*TS-s.x;for(const e of aboard(s))e.x+=dx;s.x+=dx;s.vx=0;s.dir=dir;sfx('splash')}};
  setTimeout(()=>msg('You sail around and wait on the far side','#cfe8ff'),1900)})}
G.sailAroundAsk=sailAroundAsk;
