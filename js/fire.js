// Pixlz — campfires, and furnaces and forges that burn fuel.
// A campfire burns down through three stages (blazing, low, embers) and goes out; feed it to keep it going,
// relight a dead one with a flint and steel. Furnaces and forges only work while lit: right click them with fuel.
import {B,BID,IT,TS} from './data.js';
import {G,msg,part,addText} from './entities.js';
import {sfx} from './music.js';

// how long each fuel burns, in ticks (60 a second)
export function fuelValue(k){if(!k||!IT[k])return 0;if(k.endsWith('_log'))return 1800;if(IT[k].plank)return 600;
 return{plant_fiber:240,stick:300,dry_grass:240,hay:600,gel:900,blue_gel:900,flame_gel:2400,coal:3600,charcoal:3600,bio_oil:10800}[k]||0}
const FORGE_OK=new Set(['coal','charcoal','bio_oil']);
const CAMP=['campfire','campfire_embers','campfire_low','campfire_lit'];// out, then by how much is left
const CAP={campfire:18000,furnace:36000,forge:36000};
const kindOf=id=>{const k=B[id]&&B[id].k;if(!k)return null;if(k.startsWith('campfire'))return'campfire';if(k==='furnace'||k==='forge')return k;return null};
const fuelMap=()=>{const W=G.world;if(!W.fuel)W.fuel=new Map();return W.fuel};
export const fuelAt=i=>fuelMap().get(i)||0;
function stageFor(t){return t<=0?0:t<2400?1:t<7200?2:3}
function setStage(i){const W=G.world,x=i%W.w,y=(i/W.w)|0,id=W.get(x,y);if(kindOf(id)!=='campfire')return;const want=BID[CAMP[stageFor(fuelAt(i))]];if(id!==want)W.set(x,y,want)}

// right click a campfire, furnace or forge with fuel, or a dead campfire with a flint and steel
export function fireClick(p,tx,ty){const W=G.world,id=W.get(tx,ty),kind=kindOf(id);if(!kind)return false;const s=p.inv[p.sel],i=ty*W.w+tx,F=fuelMap();
 if(kind==='campfire'&&s&&s.k==='flint_and_steel'){if(fuelAt(i)>0){msg('It is already burning','#ccc');return true}
  F.set(i,3600);setStage(i);sfx('ignite');for(let k=0;k<8;k++)part(tx*TS+8,ty*TS+12,k%2?'#ffd040':'#ff7a20',2,24);msg('The campfire catches','#ffb060');netFuel(i,3600,1);return true}
 const v=s?fuelValue(s.k):0;if(!v){if(kind!=='campfire'||!s)showFuel(kind,i);return kind!=='campfire'?true:false}
 if(kind==='forge'&&!FORGE_OK.has(s.k)){msg('A forge only burns coal, charcoal or bio-oil','#ffb070');return true}
 if(kind==='campfire'&&fuelAt(i)<=0){msg('The fire is out. Relight it with a flint and steel','#ffb070');return true}
 const cur=fuelAt(i);if(cur>=CAP[kind]-60){msg('It is burning as hot as it can','#ccc');return true}
 F.set(i,Math.min(CAP[kind],cur+v));s.n--;if(!s.n)p.inv[p.sel]=null;sfx(s.k==='bio_oil'?'ignite':'place');for(let k=0;k<6;k++)part(tx*TS+8,ty*TS+10,k%2?'#ffd040':'#ff7a20',2,20);
 if(!cur&&kind!=='campfire')msg(`The ${kind} is lit`,'#ffb060');setStage(i);netFuel(i,v,0);return true}
function showFuel(kind,i){const t=fuelAt(i);msg(t>0?`${kind[0].toUpperCase()+kind.slice(1)}: ${fmt(t)} of fuel left. Add more with logs, coal, charcoal, gel${kind==='forge'?'':' or plant matter'}`:(kind==='forge'?'The forge is cold: light it with coal, charcoal or bio-oil':'The furnace is cold: right click it with fuel to light it'),'#ffd090')}
export const fmt=t=>{const s=Math.ceil(t/60);return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};

// a placed campfire comes lit, with the fuel it was made with
export function onPlaceCamp(i){fuelMap().set(i,9000);setStage(i);netFuel(i,9000,2)}

// every second: everything burning loses a second of fuel; campfires change stage as they burn down
export function fireTick(){const W=G.world;if(!W)return;const F=fuelMap(),host=!(G.net&&G.net.client);
 if(G.tick%60===0){for(const[i,t]of F){const x=i%W.w,y=(i/W.w)|0;if(!kindOf(W.get(x,y))){F.delete(i);continue}if(!host)continue;const n=t-60;if(n<=0){F.delete(i);setStage(i);if(W.get(x,y)!==BID.campfire&&kindOf(W.get(x,y))!=='campfire'){}}else{F.set(i,n);setStage(i)}}}
 // sparks and smoke off fires near the player
 const p=G.player;if(!p||G.tick%4)return;for(const[i,t]of F){const x=i%W.w,y=(i/W.w)|0;if(Math.abs(x*TS-p.x)>40*TS||Math.abs(y*TS-p.y)>25*TS)continue;const k=kindOf(W.get(x,y)),st=k==='campfire'?stageFor(t):3;
  if(st>=2&&Math.random()<(st===3?.6:.3))G.parts.push({x:x*TS+4+Math.random()*8,y:y*TS+8,vx:(Math.random()-.5)*.3,vy:-.5-Math.random()*.6,c:Math.random()<.5?'#ffb030':'#ff6a20',life:22,g:-.005});
  if(Math.random()<(st===1?.25:.15))G.parts.push({x:x*TS+6+Math.random()*4,y:y*TS+(k==='campfire'?4:-2),vx:(Math.random()-.5)*.2,vy:-.35,c:'rgba(90,86,90,.5)',life:70,g:-.002})}}

// lit furnaces and forges glow; campfires light up through their block
export function fireLights(L,rx,ry,rw,rh){const W=G.world;if(!W||!W.fuel)return;for(const[i,t]of W.fuel){const x=i%W.w,y=(i/W.w)|0;if(x<rx-6||y<ry-6||x>rx+rw+6||y>ry+rh+6)continue;const k=kindOf(W.get(x,y));if(k!=='furnace'&&k!=='forge')continue;
  const R=k==='forge'?6.5:5.5,v=.9,qx=x-rx,qy=y-ry;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const X=qx+dx,Y=qy+dy;if(X<0||Y<0||X>=rw||Y>=rh)continue;const u=v*(1-Math.hypot(dx,dy)/R);if(u>L[Y*rw+X])L[Y*rw+X]=u}}}
// furnaces and forges count for crafting only while lit
export function stationLit(x,y){const W=G.world,id=W.get(x,y),k=kindOf(id);if(k!=='furnace'&&k!=='forge')return true;return fuelAt(y*W.w+x)>0}

// warmth: standing near a fire keeps the cold off (embers only a little)
export function campfireHeat(p){const W=G.world;if(!W||!W.fuel)return 0;const cx=(p.x+p.w/2)/TS,cy=(p.y+p.h/2)/TS;let best=0;
 for(const[i,t]of W.fuel){const x=i%W.w,y=(i/W.w)|0,k=kindOf(W.get(x,y));if(!k)continue;const st=k==='campfire'?stageFor(t):3,r=st===3?5:st===2?4:2.5,d=Math.hypot(x+.5-cx,y+.5-cy);if(d<r){const h=st===1?.4:1;if(h>best)best=h}}return best}

// the HUD line: what's burning near you, and for how long
export function nearFire(p){const W=G.world;if(!W||!W.fuel||!p)return null;const cx=(p.x+p.w/2)/TS,cy=(p.y+p.h/2)/TS;let best=null,bd=6;
 for(const[i,t]of W.fuel){const x=i%W.w,y=(i/W.w)|0,k=kindOf(W.get(x,y)),d=Math.hypot(x+.5-cx,y+.5-cy);if(k&&d<bd){bd=d;best={k,t,st:k==='campfire'?['Out','Embers','Burning low','Blazing'][stageFor(t)]:'Lit'}}}return best}

// co-op: the host keeps the fuel; guests ask it to add fuel or light, and get the list back
function netFuel(i,add,light){const N=G.net;if(N&&N.client&&N.send)N.send({t:'fuel',i,add,light})}
export function hostFuel(o){const W=G.world,F=fuelMap();if(typeof o.i!=='number'||!kindOf(W.get(o.i%W.w,(o.i/W.w)|0)))return;const k=kindOf(W.get(o.i%W.w,(o.i/W.w)|0));
 if(o.light===2){if(!(F.get(o.i)>0))F.set(o.i,9000)}else if(o.light){if(!(F.get(o.i)>0))F.set(o.i,3600)}else if(F.get(o.i)>0||k!=='campfire')F.set(o.i,Math.min(CAP[k],(F.get(o.i)||0)+Math.max(0,Math.min(10800,+o.add||0))));setStage(o.i)}
export function fuelPack(cx,cy){const W=G.world,a=[];if(!W.fuel)return a;for(const[i,t]of W.fuel){const x=i%W.w,y=(i/W.w)|0;if(Math.abs(x-cx)<70&&Math.abs(y-cy)<50)a.push([i,t])}return a}
export function fuelApply(a){const F=fuelMap();F.clear();for(const[i,t]of a||[])F.set(i,t)}

// lit furnaces and forges: flames flicker in the mouth
export function drawFireOverlays(ctx,tx0,ty0,tx1,ty1){const W=G.world;if(!W||!W.fuel)return;for(const[i,t]of W.fuel){const x=i%W.w,y=(i/W.w)|0;if(x<tx0-1||x>tx1+1||y<ty0-1||y>ty1+1)continue;const k=kindOf(W.get(x,y));if(k!=='furnace'&&k!=='forge')continue;
  const X=x*TS,Y=y*TS,f=Math.sin(G.tick*.3+i)*1,g=Math.sin(G.tick*.47+i*3);ctx.fillStyle=k==='forge'?'#ff5a1a':'#ff8a2a';ctx.fillRect(X+(k==='forge'?4:5),Y+(k==='forge'?9:10)-Math.max(0,f),k==='forge'?8:6,(k==='forge'?4:3)+Math.max(0,f));
  ctx.fillStyle='#ffd040';ctx.fillRect(X+(k==='forge'?5:6)+Math.round(g),Y+(k==='forge'?10:11),k==='forge'?5:4,2);ctx.fillStyle='#fff4b0';ctx.fillRect(X+7,Y+(k==='forge'?11:12),2,1)}}
