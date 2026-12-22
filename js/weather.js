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
export const WX={gt:0,dt:0,dtimer:60*60*4,dz:0,sand:0,sandP:[],bgBolt:null,cdrips:[],type:0,timer:60*60*5,p:0,w:.08,d:0,c:.22,dir:1,wind:0,gust:0,flash:0,bolt:null,boltCD:300,thunder:[],drops:[],splash:[]};
G.wx=WX;
export const NAMES=[['',''],['Light rain','Light snow'],['Heavy rain','Snowstorm'],['Thunderstorm','Blizzard']];
import {snowy,sw} from './seasons.js';
export const isCold=b=>snowy(b);
export function weatherState(){return{type:WX.gt,timer:WX.timer,dir:WX.dir,dt:WX.dt,dtimer:WX.dtimer}}
export function loadWeather(o){if(!o)return;const was=WX.gt,first=!WX.loaded;WX.loaded=1;WX.gt=WX.type=o.type|0;WX.timer=o.timer||3600;WX.dir=o.dir||1;if(o.dt!=null){WX.dt=o.dt|0;WX.dtimer=o.dtimer||3600}
 // jump straight to the new weather only when it actually changes (a friend's game resends it every couple of seconds)
 if(first||was!==WX.gt){const P=PRESET[WX.type];WX.p=P.p;WX.w=P.w;WX.d=P.d;WX.c=P.c}}
export function setWeather(type,secs){WX.gt=WX.type=type;WX.timer=Math.round((secs||180)*60)}
// deserts keep their own weather: mostly clear, now and then a sandstorm, and only rarely rain or a thunderstorm, which
// comes only while the rest of the world is dry. 0 clear, 1 rain, 2 thunderstorm, 3 sandstorm
const DPRESET=[{p:0,w:.1,d:0,c:.12},{p:.36,w:.26,d:.14,c:.72},{p:1,w:1,d:.48,c:1},{p:0,w:1,d:.42,c:.8}],DMAP=[0,1,3,0];
export const DNAMES=['','Desert rain','Desert thunderstorm','Sandstorm'];
function nextDesert(){const r=Math.random(),dryElse=WX.gt===0,sp=sw('spring'),su=sw('summer');
 if(dryElse&&r<.02+.03*sp)return 2;if(dryElse&&r<.08+.1*sp)return 1;if(r<.3+.12*su)return 3;return 0}
function dDuration(t){return t===0?(4+Math.random()*6)*3600:(1.5+Math.random()*1.5)*3600}
export function setDesertWeather(t,secs){WX.dt=t;WX.dtimer=Math.round((secs||180)*60)}
G.setDesertWeather=setDesertWeather;

function nextType(t){let r=Math.random();const W=G.world,p=G.player,b=W&&p?W.biome[clamp(Math.floor((p.x+6)/TS),0,W.w-1)]:-1;
 // mountains: blizzard after blizzard in winter, and gentler, rarer snow in summer
 if(b===6&&sw('winter')>.5&&r<.45)return t>=2?3:2;if(b===6&&sw('summer')>.5)r=Math.min(.999,r*.6);
 if(t===0)return r<.58?1:r<.88?2:3;
 if(t===1)return r<.6?0:2;
 if(t===2)return r<.45?1:r<.75?3:0;
 return r<.7?2:1}
function duration(t){return t===0?(4+Math.random()*7)*3600:t===3?(1.5+Math.random()*2)*3600:(2+Math.random()*3)*3600}

// exposed: nothing solid or leafy above this tile (used for shelter and sound)
export function covered(tx,ty,up){const W=G.world;for(let y=ty-1;y>=Math.max(0,ty-(up||14));y--){const id=W.get(tx,y);if(SOLID[id]||B[id].leaf)return true}return false}

export function updateWeather(){const W=G.world,p=G.player;
 if(--WX.timer<=0){WX.gt=nextType(WX.gt);WX.timer=Math.round(duration(WX.gt));if(WX.gt>=2&&Math.random()<.5)WX.dir*=-1}
 // rain can't start in the desert while it's raining elsewhere
 if(--WX.dtimer<=0||((WX.dt===1||WX.dt===2)&&WX.gt!==0&&WX.dz<.05)){WX.dt=nextDesert();WX.dtimer=Math.round(dDuration(WX.dt));if(WX.dt===3&&Math.random()<.5)WX.dir*=-1}
 // how far into the desert's own weather we are: fades as you walk in and out
 {const bx=clamp(Math.floor((p.x+6)/TS),0,W.w-1),inD=!W.obio&&W.biome[bx]===3&&p.y<(W.surf[bx]+40)*TS;WX.dz+=((inD?1:0)-WX.dz)*.012}
 const G0=PRESET[WX.gt],D0=DPRESET[WX.dt],z=WX.dz,P={p:lerp(G0.p,D0.p,z),w:lerp(G0.w,D0.w,z),d:lerp(G0.d,D0.d,z),c:lerp(G0.c,D0.c,z)},k=1/600;
 WX.type=z>.5?DMAP[WX.dt]:WX.gt;WX.sand+=((WX.dt===3?z:0)-WX.sand)*.008;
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
 const desertWet=sw('spring')>.5;
 for(const d of D){const tx=Math.floor(d.x/TS),bb=W.biome[clamp(tx,0,W.w-1)],cold=isCold(bb);d.cold=cold;
  // the desert has its own weather: no rain falls on it unless it's the desert's turn, and in the desert's rain the
  // lands beside it stay dry
  const dRain=WX.dt===1||WX.dt===2;if(!W.obio&&(bb===3?!dRain:(WX.dz>.5&&WX.gt===0))){respawn(d,true);d.y=-1e9;continue}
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
// sandstorms: a brown haze swallows the distant dunes and darkens the sky, and sand streams past on the wind
export function drawSand(ctx,W_,H_,layer,k){const s=WX.sand*k;if(s<.02)return;
 if(layer==='back'){const g=ctx.createLinearGradient(0,0,0,H_);g.addColorStop(0,`rgba(96,64,34,${(.55*s).toFixed(3)})`);g.addColorStop(.6,`rgba(176,128,72,${(.62*s).toFixed(3)})`);g.addColorStop(1,`rgba(196,150,92,${(.7*s).toFixed(3)})`);ctx.fillStyle=g;ctx.fillRect(0,0,W_,H_);return}
 ctx.fillStyle=`rgba(190,142,84,${(.26*s).toFixed(3)})`;ctx.fillRect(0,0,W_,H_);
 const P=WX.sandP,want=Math.round(260*s*Math.min(2,W_*H_/(1200*760)));while(P.length<want)P.push({x:Math.random()*W_,y:Math.random()*H_,l:6+Math.random()*26,v:6+Math.random()*10,a:.25+Math.random()*.5,ph:Math.random()*6});if(P.length>want)P.length=want;
 const dir=WX.dir||1;for(const q of P){q.x+=dir*q.v*(.6+.4*WX.gust);q.y+=Math.sin(G.tick*.05+q.ph)*.6+.3;if(q.x>W_+40)q.x=-40;if(q.x<-40)q.x=W_+40;if(q.y>H_)q.y=0;
  ctx.fillStyle=`rgba(${q.a>.5?'226,190,130':'168,120,66'},${(q.a*s).toFixed(3)})`;ctx.fillRect(Math.round(q.x),Math.round(q.y),Math.round(q.l),1)}}
