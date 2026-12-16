// Pixlz — weather: clear / light rain / heavy rain / thunderstorm (snow, snowstorm, blizzard in cold biomes)
import {B,TS,SOLID} from './data.js';
import {G,zoneAt,hurtPlayer,hurtMob,addText} from './entities.js';
import {sfx,setWeatherAudio} from './music.js';
import {clamp,lerp} from './util.js';

// type: 0 clear, 1 light, 2 heavy, 3 storm
const PRESET=[
 {p:0,   w:.08,d:0,  c:.22},
 {p:.32, w:.22,d:.12,c:.65},
 {p:.68, w:.58,d:.3, c:.88},
 {p:1,   w:1,  d:.48,c:1}];
export const WX={bgBolt:null,cdrips:[],type:0,timer:60*60*5,p:0,w:.08,d:0,c:.22,dir:1,wind:0,gust:0,flash:0,bolt:null,boltCD:300,thunder:[],drops:[],splash:[]};
G.wx=WX;
export const NAMES=[['',''],['Light rain','Light snow'],['Heavy rain','Snowstorm'],['Thunderstorm','Blizzard']];
export const isCold=b=>b===4||b===6;
export function weatherState(){return{type:WX.type,timer:WX.timer,dir:WX.dir}}
export function loadWeather(o){if(!o)return;WX.type=o.type|0;WX.timer=o.timer||3600;WX.dir=o.dir||1;const P=PRESET[WX.type];WX.p=P.p;WX.w=P.w;WX.d=P.d;WX.c=P.c}
export function setWeather(type,secs){WX.type=type;WX.timer=Math.round((secs||180)*60)}

function nextType(t){const r=Math.random();
 if(t===0)return r<.58?1:r<.88?2:3;
 if(t===1)return r<.6?0:2;
 if(t===2)return r<.45?1:r<.75?3:0;
 return r<.7?2:1}
function duration(t){return t===0?(4+Math.random()*7)*3600:t===3?(1.5+Math.random()*2)*3600:(2+Math.random()*3)*3600}

// exposed: nothing solid or leafy above this tile (used for shelter and sound)
export function covered(tx,ty,up){const W=G.world;for(let y=ty-1;y>=Math.max(0,ty-(up||14));y--){const id=W.get(tx,y);if(SOLID[id]||B[id].leaf)return true}return false}

export function updateWeather(){const W=G.world,p=G.player;
 if(--WX.timer<=0){WX.type=nextType(WX.type);WX.timer=Math.round(duration(WX.type));if(WX.type>=2&&Math.random()<.5)WX.dir*=-1}
 const P=PRESET[WX.type],k=1/600;
 WX.p+=(P.p-WX.p)*k*1.4;WX.w+=(P.w-WX.w)*k;WX.d+=(P.d-WX.d)*k;WX.c+=(P.c-WX.c)*k*1.6;
 // gusty wind, always blowing one way
 const t=G.tick;WX.gust=.65+.35*Math.sin(t*.011)+.18*Math.sin(t*.037+1.7);WX.wind=WX.dir*WX.w*WX.gust;
 if(WX.flash>0)WX.flash*=.86;if(WX.flash<.01)WX.flash=0;
 if(WX.bolt&&--WX.bolt.life<=0)WX.bolt=null;
 const ptx=clamp(Math.floor((p.x+6)/TS),0,W.w-1),cold=isCold(W.biome[ptx]),zone=zoneAt(ptx,Math.floor((p.y+20)/TS));
 // lightning, only in warm storms
 // lightning: almost always far off in the backdrop; now and then a real strike lands in the world, rarely close by
 if(WX.bgBolt&&--WX.bgBolt.life<=0)WX.bgBolt=null;
 if(WX.type===3&&WX.p>.7&&!cold&&--WX.boltCD<=0){WX.boltCD=150+Math.random()*420;const r=Math.random();
  if(r<.88)farStrike();else{const near=Math.random()<.18;const off=near?(Math.random()-.5)*16:(14+Math.random()*50)*(Math.random()<.5?-1:1);strike(ptx+Math.round(off))}}
 for(let i=WX.thunder.length-1;i>=0;i--){const q=WX.thunder[i];if(--q.t<=0){sfx('thunder',q.v);WX.thunder.splice(i,1)}}
 updateDrops(W);updateCaveDrips(W,p);
 // ambience
 const outside=zone==='surface'||zone==='sky',roof=outside&&covered(ptx,Math.floor(p.y/TS),10);
 const ex=outside?(roof?.45:1):zone==='cave'?.12:0;
 if(G.tick%4===0)setWeatherAudio(cold?0:WX.p*ex,(cold?Math.min(1,WX.w*1.25):WX.w)*ex,roof||!outside)}

function farStrike(){const pts=[];let x=.1+Math.random()*.8,y=-.02;const end=.4+Math.random()*.12;pts.push([x,y]);while(y<end){y+=.025+Math.random()*.035;x+=(Math.random()-.5)*.025;pts.push([x,Math.min(y,end)])}
 const forks=[];for(let i=2;i<pts.length-2;i+=2)if(Math.random()<.4){let[fx,fy]=pts[i];const f=[[fx,fy]],d=Math.random()<.5?-1:1;for(let j=0;j<2+Math.random()*3;j++){fx+=d*(.006+Math.random()*.012);fy+=.02+Math.random()*.02;f.push([fx,fy])}forks.push(f)}
 const dist=Math.random();WX.bgBolt={pts,forks,life:10+Math.random()*6,b:.6+(1-dist)*.4};WX.flash=Math.max(WX.flash,.22+(1-dist)*.25);
 WX.thunder.push({t:Math.round(70+dist*200),v:.3+(1-dist)*.45})}
function strike(tx){const W=G.world;if(tx<2||tx>W.w-3)return;let ty=0;while(ty<W.h-1&&!SOLID[W.get(tx,ty)]&&!(W.liq(tx,ty)&15))ty++;
 const gx=tx*TS+8,gy=ty*TS,pts=[];let x=gx+(Math.random()-.5)*60,y=gy-420;pts.push([x,y]);
 while(y<gy){y+=10+Math.random()*16;x+=(Math.random()-.5)*16+(gx-x)*.18;pts.push([x,Math.min(y,gy)])}pts[pts.length-1]=[gx,gy];
 const forks=[];for(let i=2;i<pts.length-3;i+=3)if(Math.random()<.35){let[fx,fy]=pts[i];const f=[[fx,fy]],d=Math.random()<.5?-1:1;for(let j=0;j<3+Math.random()*3;j++){fx+=d*(6+Math.random()*10);fy+=8+Math.random()*10;f.push([fx,fy])}forks.push(f)}
 WX.bolt={pts,forks,life:14};WX.flash=1;G.shake=Math.max(G.shake||0,3);
 const p=G.player,dist=Math.hypot(p.x+6-gx,p.y+20-gy)/TS;
 WX.thunder.push({t:Math.round(4+dist*1.6),v:clamp(1.25-dist/70,.25,1.25)});
 if(dist<2.6)hurtPlayer(26,null);
 for(const m of G.mobs)if(!m.dead&&Math.hypot(m.x+m.w/2-gx,m.y+m.h/2-gy)<3*TS)hurtMob(m,40,0);
 for(let i=0;i<14;i++)G.parts.push({wx:1,x:gx,y:gy-2,vx:(Math.random()-.5)*4,vy:-Math.random()*3,c:i%2?'#fff6c0':'#ffd040',life:20+Math.random()*15,g:.15})}

// precipitation particles live in world space around the camera
let view={l:0,t:0,w:800,h:600};export function setView(l,t,w,h){view={l,t,w,h}}
// where a drop lands: sky islands only block drops that are up among them; below them, the ground does
function groundY(W,tx,y){let g=y>W.skyZ*TS?W.skyH2[tx]:W.skyH[tx];if(y>W.skyZ*TS){let k=0;while(g>1&&(W.liq(tx,g-1)&15)&&k++<200)g--}return g*TS} // rain stops at the water's surface
// new drops come in through the edges the wind blows them across: mostly the top in calm weather,
// mostly the upwind side in a storm or blizzard, so the screen fills evenly instead of bunching in a corner
function respawn(d,top){const v=view;d.ph=Math.random()*6.28;
 if(!top){d.x=v.l+Math.random()*v.w;d.y=v.t+Math.random()*v.h;return}
 const vx=d.vx||WX.wind*4,vy=d.vy||3,side=Math.abs(vx)*v.h,down=vy*v.w;
 if(Math.random()<side/(side+down)){d.x=vx>0?v.l-8-Math.random()*20:v.l+v.w+8+Math.random()*20;d.y=v.t-10+Math.random()*(v.h+10)}
 else{d.x=v.l-20+Math.random()*(v.w+40);d.y=v.t-8-Math.random()*24}}
function updateDrops(W){const want=Math.round(WX.p*1300*clamp(view.w*view.h/(900*500),.4,2.2)),D=WX.drops;
 while(D.length<want){const d={x:0,y:0,ph:0};respawn(d,false);D.push(d)}if(D.length>want)D.length=want;
 const v=view;
 for(const d of D){const tx=Math.floor(d.x/TS),cold=isCold(W.biome[clamp(tx,0,W.w-1)]);d.cold=cold;
  let vx,vy;if(cold){vy=1.1+WX.w*2.6;vx=WX.wind*(1.2+WX.w*9)+Math.sin(G.tick*.05+d.ph)*.35*(1-WX.w)}else{vy=6.5+WX.w*3;vx=WX.wind*(1+WX.w*11)}
  d.vx=vx;d.vy=vy;d.x+=vx;d.y+=vy;
  const gy=groundY(W,clamp(tx,0,W.w-1),d.y);
  if(d.y>=gy){if(!cold&&d.y-vy<gy&&WX.splash.length<120&&Math.random()<.35)WX.splash.push({x:d.x,y:gy-1,life:8});respawn(d,true);continue}
  if(d.y>v.t+v.h+20||d.x<v.l-60||d.x>v.l+v.w+60)respawn(d,true)}
 for(let i=WX.splash.length-1;i>=0;i--)if(--WX.splash[i].life<=0)WX.splash.splice(i,1)}

// in storms, water seeps through into caves that sit close under the surface
function updateCaveDrips(W,p){const D=WX.cdrips,storm=WX.type===3&&WX.p>.5;
 if(storm&&G.tick%24===0&&D.length<8&&Math.random()<.6){const v=view;for(let k=0;k<4;k++){const tx=Math.floor((v.l+Math.random()*v.w)/TS);if(tx<1||tx>=W.w-1)continue;const s0=W.surf[tx];
   const y0=Math.max(s0+3,Math.floor(v.t/TS)),y1=Math.min(s0+34,Math.floor((v.t+v.h)/TS),W.h-2),c=[];for(let ty=y0;ty<=y1;ty++)if(!W.get(tx,ty)&&SOLID[W.get(tx,ty-1)]&&!(W.liq(tx,ty)&15))c.push(ty);
   if(!c.length)continue;const ty=c[Math.floor(Math.random()*c.length)];if(Math.random()<(ty-s0)/45)continue;
   D.push({x:tx*TS+3+Math.random()*10,y:ty*TS,vy:0,hang:40+Math.random()*80,s:0});break}}
 for(let i=D.length-1;i>=0;i--){const d=D[i];if(d.hang>0){d.hang--;d.s=Math.min(1,d.s+.02);continue}d.vy=Math.min(d.vy+.22,6);d.y+=d.vy;
  const tx=Math.floor(d.x/TS),ty=Math.floor(d.y/TS);if(SOLID[W.get(tx,ty)]||(W.liq(tx,ty)&15)){const gy=(W.liq(tx,ty)&15)&&!SOLID[W.get(tx,ty)]?d.y:ty*TS;
   for(let j=0;j<3;j++)G.parts.push({wx:1,x:d.x,y:gy-1,vx:(Math.random()-.5)*1.2,vy:-Math.random()*1.2,c:'rgba(150,190,240,.8)',life:10,g:.15});
   if(Math.abs(d.x-p.x)<18*TS&&Math.abs(d.y-p.y)<12*TS)sfx('drip',1-Math.hypot(d.x-p.x,d.y-p.y)/(20*TS));D.splice(i,1)}else if(d.y>view.t+view.h+200)D.splice(i,1)}}
export function drawWeather(ctx){const W=G.world;
 if(!WX.drops.length&&!WX.splash.length)return;
 ctx.fillStyle='rgba(196,218,248,.78)';
 for(const d of WX.drops){if(d.cold)continue;const tx=Math.floor(d.x/TS);if(tx<0||tx>=W.w||d.y>=groundY(W,tx,d.y))continue;
  const sp=Math.hypot(d.vx,d.vy),ux=d.vx/sp,uy=d.vy/sp,n=Math.round(4+WX.w*5);for(let k=0;k<n;k++)ctx.fillRect(Math.round(d.x-ux*k),Math.round(d.y-uy*k),1,1)}
 ctx.fillStyle='rgba(250,252,255,.9)';
 for(const d of WX.drops){if(!d.cold)continue;const tx=Math.floor(d.x/TS);if(tx<0||tx>=W.w||d.y>=groundY(W,tx,d.y))continue;const s=WX.w>.6?1.5:2;ctx.fillRect(Math.round(d.x),Math.round(d.y),s,s);
  if(WX.w>.8){ctx.globalAlpha=.4;ctx.fillRect(Math.round(d.x-d.vx*.6),Math.round(d.y-d.vy*.6),1,1);ctx.globalAlpha=1}}
 ctx.fillStyle='rgba(196,220,250,.7)';for(const s of WX.splash){const r=8-s.life;ctx.fillRect(Math.round(s.x-r*.6),Math.round(s.y-r*.3),1,1);ctx.fillRect(Math.round(s.x+r*.6),Math.round(s.y-r*.3),1,1)}}

export function drawBolt(ctx){const b=WX.bolt;if(!b)return;const a=b.life/14;
 const line=(pts,w,col)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(const q of pts)ctx.lineTo(q[0],q[1]);ctx.stroke()};
 ctx.globalAlpha=a*.5;line(b.pts,5,'#b8c8ff');ctx.globalAlpha=a;line(b.pts,2,'#ffffff');for(const f of b.forks)line(f,1,'#e8eeff');ctx.globalAlpha=1}

// how much a plant or leaf sways right now (pixels), 0 when calm
export function swayAt(x,y,leaf){const a=leaf?Math.max(0,WX.w-.42)/.58*2.2:Math.max(0,WX.w-.3)/.7*4.2;if(a<.05)return 0;
 const s=WX.dir*a*(.55+.45*Math.sin(G.tick*(leaf?.06:.11)+x*.45+y*.3))*WX.gust;return Math.round(s)}
// fraction of the sky that turns grey, and extra darkness, for the backdrop and the lighting
export const skyCover=()=>WX.c,wxDark=()=>WX.d;

// drawn after the lighting so the drops catch a little light even in a dark cave
export function drawCaveDrips(ctx){if(!WX.cdrips.length)return;ctx.fillStyle='rgba(150,195,250,.6)';
 for(const d of WX.cdrips){if(d.hang>0){const s=d.s;ctx.fillRect(Math.round(d.x),d.y,1,Math.max(1,Math.round(s*2)));if(s>.6)ctx.fillRect(Math.round(d.x)-.5,d.y+1,2,1)}else ctx.fillRect(Math.round(d.x),Math.round(d.y),1,2.5)}}
