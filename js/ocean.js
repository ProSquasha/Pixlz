// Pixlz — the Ocean while you are in it: who lives where, how the new creatures move and look, brine pools that burn,
// and great whites that ram the hulls of passing ships
import {BID,TS,SOLID,MOB} from './data.js';
import {shade} from './util.js';
import {G,msg,hurtPlayer,spawnMob,moveEnt,part,addItem} from './entities.js';
import {sfx} from './music.js';

const wet=(W,x,y)=>{const v=W.liq(x,y);return (v&15)&&!SOLID[W.get(x,y)]};
const pick=t=>{let tot=0;for(const e of t)tot+=e[1];let r=Math.random()*tot;for(const e of t){r-=e[1];if(r<=0)return e[0]}return t[0][0]};

// ---- who lives where: by biome in the sunlit zone, then by depth below it ----
const SUNLIT=[
 [['reef_wrasse',3],['parrotfish',2.2],['sardine',.8],['cod',1],['sea_turtle',.6],['crab',1],['blue_crab',.8],['hermit_crab',.8],['conch',.3],['stingray',.5],['nurse_shark',.3],['jellyfish',.5]],
 [['sea_turtle',1.5],['sardine',.8],['seabass',1.5],['parrotfish',1],['crab',.6],['hermit_crab',.6],['conch',.8],['flounder',.8]],
 [['crab',1.2],['blue_crab',1.4],['hermit_crab',1.2],['conch',1],['flounder',2],['stingray',1.3],['nurse_shark',.6],['cod',1.2],['mackerel',.8]],
 [['seabass',2.5],['mackerel',2],['sardine',.8],['sea_turtle',.4],['krill',.4],['blue_crab',.5],['parrotfish',.6]],
 [['crab',1.5],['reef_wrasse',1],['jellyfish',1.2],['shark',.3]],
 [['mackerel',2],['tuna',.6],['jellyfish',1],['seabass',1]],
 [['sardine',2.5],['sea_turtle',1],['jellyfish',2],['mackerel',1.5]],
 [['krill',2],['tuna',1.5],['swordfish',.6],['jellyfish',1.5],['great_white',.35],['whale',.3],['sardine',1.5]]];
const TWILIGHT=[['lanternfish',3],['hatchetfish',2],['jellyfish',1],['swordfish',.4]];
const MIDNIGHT=[['anglerfish',2],['lanternfish',1.5],['hatchetfish',1.5],['jellyfish',.6]];
const CAP={whale:1,great_white:1,krill:3,shark:2,sea_turtle:3,nurse_shark:2,stingray:3,conch:3,iguana:4,frigatebird:3,tropicbird:3};
const FLOOR=new Set(['crab','blue_crab','hermit_crab','conch','flounder','stingray','nurse_shark']);
const SEA=new Set(['blue_crab','hermit_crab','conch','flounder','stingray','nurse_shark','iguana','frigatebird','tropicbird','krill','whale','great_white','sea_turtle','crab','jellyfish','shark','cod','seabass','tuna','swordfish','sardine','mackerel','reef_wrasse','parrotfish','lanternfish','hatchetfish','anglerfish']);

function oceanSpawn(){const W=G.world,p=G.player;if(p.dead)return;
 const near=G.mobs.filter(m=>SEA.has(m.type)&&!m.tame&&Math.abs(m.x-p.x)<90*TS&&Math.abs(m.y-p.y)<70*TS);if(near.length>=16)return;
 const ptx=Math.floor(p.x/TS),pty=Math.floor(p.y/TS);
 for(let a=0;a<6;a++){const tx=ptx+Math.round((Math.random()-.5)*110);if(tx<4||tx>=W.w-4||Math.abs(tx-ptx)<24)continue;const sea=W.seaLevel,f=W.surf[tx];
  // crabs on island beaches
  if(f<sea){const t=pick([['crab',1],['hermit_crab',1],['iguana',1.2],['frigatebird',.6],['tropicbird',.6]]);if(near.filter(m=>m.type===t).length>=(CAP[t]||4))continue;
   if(MOB[t].bird){const m=spawnMob(t,tx*TS,(sea-14-Math.floor(Math.random()*10))*TS);if(m){m.st='fly';m.vx=(Math.random()<.5?-1:1)*1.2}return}
   if(!W.get(tx,f-1)||!SOLID[W.get(tx,f-1)]){spawnMob(t,tx*TS+2,f*TS-MOB[t].h-1);return}continue}
  // somewhere in the water within reach of where you are
  const y0=Math.max(sea+2,pty-40),y1=Math.min(f-1,pty+40);if(y1<=y0)continue;const ty=y0+Math.floor(Math.random()*(y1-y0));if(!wet(W,tx,ty))continue;
  const d=ty-sea,b=W.obio[tx]||0;let type=pick(d<60?SUNLIT[b]:d<160?(b>=6?TWILIGHT.concat([['krill',1],['whale',.15]]):b===5?TWILIGHT.concat([['great_white',.2]]):TWILIGHT):MIDNIGHT);
  if(CAP[type]!=null&&near.filter(m=>m.type===type).length>=CAP[type])continue;
  let y=ty;if(FLOOR.has(type)){if(!wet(W,tx,f-1))continue;y=(f*TS-MOB[type].h-1)/TS}
  if(type==='whale'){// room to swim: deep water ahead and behind
   let ok=true;for(let k=-26;k<=26;k+=4)if(W.surf[Math.max(0,Math.min(W.w-1,tx+k))]-sea<40)ok=false;if(!ok)continue;y=sea+14+Math.floor(Math.random()*Math.min(30,f-sea-30))}
  const m=spawnMob(type,tx*TS+2,y*TS+2);if(!m)return;
  if(MOB[type].fish){const big=type==='tuna'||type==='swordfish'||type==='anglerfish';m.size=(big?(b===7?1:.8):.7)+Math.random()*(big?.6:.6);m.hp=Math.round(m.hp*m.size)}
  if(type==='whale'){m.dep=y*TS;m.vx=(Math.random()<.5?-1:1)*MOB.whale.spd;m.face=Math.sign(m.vx);m.surfT=600+Math.floor(Math.random()*1800);
   // a calf keeps close to its mother
   if(Math.random()<.5){const k=spawnMob('whale',m.x+m.w*.2,m.y+m.h+TS);if(k){k.calf=1;k.w=150;k.h=44;k.mom=m;k.vx=m.vx;k.face=m.face}}}
  // sardines and krill come in schools
  if(type==='sardine'){for(let k=0;k<2;k++){const s=spawnMob('sardine',tx*TS+(Math.random()-.5)*48,y*TS+(Math.random()-.5)*32);if(s){s.size=.6+Math.random()*.3}}}
  return}}

// ---- how they move ----
G.oceanAI=(m,p,W,inW,dist,mx,my)=>{const ai=m.d.ai;
 if(ai==='krill'){// a drifting cloud that scatters when you swim through it
  if(inW){const fl=dist<3*TS;m.vx+=((fl?Math.sign(mx-(p.x+p.w/2))*1.2:Math.sin(m.t*.008+m.ph)*.35)-m.vx)*.04;m.vy+=((fl?Math.sign(my-(p.y+p.h/2))*.8:Math.sin(m.t*.011+m.ph*2)*.2)-m.vy)*.04;if(W.liq(Math.floor(mx/TS),Math.floor((m.y-4)/TS))===0&&m.vy<0)m.vy=.3}else{m.vy=Math.min(m.vy+.3,6)}
  m.face=1;moveEnt(m,false);return true}
 if(ai==='whale'&&m.calf&&m.mom&&!m.mom.dead&&G.mobs.includes(m.mom)){const mo=m.mom,tx=mo.x+mo.w*.5-m.w*.5-mo.face*mo.w*.15,ty=mo.y+mo.h*.75;m.vx+=((tx-m.x)*.01-m.vx)*.05;m.vy+=((ty-m.y)*.01-m.vy)*.05;m.vx=Math.max(-1.6,Math.min(1.6,m.vx));m.face=Math.abs(m.vx)>.15?Math.sign(m.vx):mo.face;m.x+=m.vx;m.y+=m.vy;
  if(mo.st==='blow'&&m.y<W.seaLevel*TS+TS&&m.t%9===0)G.parts.push({x:m.x+m.w/2+m.face*m.w*.22,y:m.y-2,vx:(Math.random()-.5),vy:-2.5-Math.random()*1.5,c:'#e8f4ff',life:24,g:.12});return true}
 if(ai==='whale'){// cruises slowly at depth, now and then rising to breathe and blow at the surface, then diving again
  const sea=W.seaLevel*TS;m.surfT=(m.surfT||1200)-1;if(!m.st)m.st='cruise';
  if(m.st==='cruise'&&m.surfT<=0)m.st='rise';
  let ty=m.st==='rise'||m.st==='blow'?sea-m.h*.3:m.dep||sea+20*TS;
  // keep clear of the floor and turn away from shallows and the world's edges
  const ahead=Math.floor((mx+m.face*(m.w/2+6*TS))/TS),fa=W.surf[Math.max(0,Math.min(W.w-1,ahead))]*TS;
  if(fa-(sea)<22*TS||ahead<30||ahead>W.w-30){m.vx=-m.vx;m.face=Math.sign(m.vx)||1}
  const floor=Math.min(W.surf[Math.max(0,Math.min(W.w-1,Math.floor(m.x/TS)))],W.surf[Math.max(0,Math.min(W.w-1,Math.floor((m.x+m.w)/TS)))])*TS;ty=Math.min(ty,floor-m.h-3*TS);
  const tgt=m.d.spd*(m.face||1);m.vx+=(tgt-m.vx)*.01;m.vy+=((ty-m.y)*.004-m.vy)*.05;m.vy=Math.max(-.7,Math.min(.7,m.vy));
  if(m.st==='rise'&&m.y<=sea-m.h*.3+6){m.st='blow';m.blowT=150;sfx('splash')}
  if(m.st==='blow'){m.blowT--;if(m.blowT%6===0){const hx=mx+m.face*m.w*.22;for(let k=0;k<4;k++)G.parts.push({x:hx+(Math.random()-.5)*6,y:m.y-2,vx:(Math.random()-.5)*1.4,vy:-3.5-Math.random()*2.5,c:'#e8f4ff',life:30+Math.random()*20,g:.12})}if(m.blowT<=0){m.st='cruise';m.surfT=1800+Math.floor(Math.random()*2400);m.dep=sea+(14+Math.random()*40)*TS}}
  m.x+=m.vx;m.y+=m.vy;return true}
 if(ai==='turtle'){// paddles slowly through the shallows, coming up for air now and then
  if(inW){const sea=W.seaLevel*TS;m.airT=(m.airT??(900+Math.random()*900))-1;let ty=m.goY??my;if(m.t%200===0||m.goY==null)m.goY=ty=sea+(3+Math.random()*12)*TS;if(m.airT<0){ty=sea-4;if(my<sea+6){m.airT=1200+Math.random()*1200;m.goY=null}}
   const fl=dist<4*TS&&m.hurtT>0;if(m.t%300===0||m.hitWall)m.dir=-(m.dir||1);if(!m.dir)m.dir=Math.random()<.5?-1:1;m.vx+=(m.dir*(fl?1.4:m.d.spd)-m.vx)*.03;m.vy+=(Math.max(-.6,Math.min(.6,(ty-my)*.02))-m.vy)*.05}
  else{m.vy=Math.min(m.vy+.35,8);m.vx*=.9}
  if(m.hurtT>0)m.hurtT--;m.face=Math.sign(m.vx)||m.face;moveEnt(m,false);return true}
 if(ai==='crab'&&m.d.lizard){// an iguana: walks the beach and won't go into the sea; one that falls in paddles to the surface and back to shore
  if(inW){const top=W.liq(Math.floor(mx/TS),Math.floor((m.y-2)/TS))&15;m.vy+=((top?-1.2:-.2)-m.vy)*.1;if(!m.home){let best=null;for(let d=1;d<60&&!best;d++)for(const sd of[-1,1]){const x=Math.floor(mx/TS)+d*sd;if(W.surf[x]<W.seaLevel){best=sd;break}}m.home=best||m.dir||1}m.vx+=(m.home*.9-m.vx)*.05;m.face=Math.sign(m.vx)||m.face;moveEnt(m,true);return true}
  m.home=0;m.vy=Math.min(m.vy+.4,9);if(!m.dir||m.t%(120+(m.ph*20|0))===0)m.dir=Math.random()<.5?-1:1;
  const scared=dist<3.5*TS;let dir=scared?(Math.sign(mx-(p.x+p.w/2))||1):m.dir;const ax=Math.floor((mx+dir*(m.w/2+4))/TS),ay=Math.floor((m.y+m.h+2)/TS);
  if((W.liq(ax,ay)&15)||(W.liq(ax,ay-1)&15)||(!SOLID[W.get(ax,ay)]&&!SOLID[W.get(ax,ay+1)])){dir=-dir;m.dir=dir}
  if(m.hitWall&&m.ground)m.vy=-4;m.vx=dir*(scared?2:(m.t%90<50?m.d.spd:0));m.face=Math.sign(m.vx)||m.face||1;moveEnt(m,true);return true}
 if(ai==='crab'){// scuttles sideways along the floor or the beach; runs from you, and pinches if cornered
  m.vy=Math.min(m.vy+(inW?.15:.4),inW?2:9);if(!m.dir||m.t%(120+(m.ph*20|0))===0)m.dir=Math.random()<.5?-1:1;if(m.hitWall)m.dir=-m.dir;
  const scared=dist<3.5*TS&&!m.d.slow;const sp=scared?(m.d.lizard?2:1.5):(m.t%90<50?m.d.spd:0);m.vx=(scared?Math.sign(mx-(p.x+p.w/2))||1:m.dir)*sp;m.face=m.d.lizard||m.d.slow?(Math.sign(m.vx)||m.face||1):1;
  if(scared&&m.d.dmg>0&&dist<1.2*TS&&!(m.cd>0)&&!p.dead&&!p.noclip){hurtPlayer(m.d.dmg,m);m.cd=60}
  moveEnt(m,true);return true}
  // a great white that senses a ship above goes for its hull
 if(m.type==='great_white'&&p.ship&&inW&&!(m.ramCD>0)){const s=p.ship,bx=s.x+s.w*TS/2,by=s.y+s.h*TS+TS;if(Math.abs(bx-mx)<40*TS){const dx=bx-mx,dy=by-my,dd=Math.hypot(dx,dy)||1;m.vx+=(dx/dd*1.9-m.vx)*.04;m.vy+=(dy/dd*1.9-m.vy)*.04;m.face=Math.sign(m.vx)||m.face;moveEnt(m,false);return true}}
 if(ai==='bottom'){// flounders, stingrays and nurse sharks keep to the floor: resting, gliding a little, darting off if you come close
  if(!inW){m.vy=Math.min(m.vy+.35,8);m.vx*=.9;moveEnt(m,false);return true}
  const fx=Math.floor(mx/TS),floor=W.surf[Math.max(0,Math.min(W.w-1,fx))]*TS;let ty=floor-m.h-(m.d.flat?0:2);
  if(!m.dir)m.dir=Math.random()<.5?-1:1;if(m.t%(240+(m.ph*30|0))===0)m.rest=Math.random()<(m.d.rest?.7:.4);if(m.hitWall)m.dir=-m.dir;
  let sp=m.rest?0:m.d.spd;const close=dist<3*TS&&!p.dead&&!p.noclip&&p.inWater;
  if(m.type==='nurse_shark'&&m.aggro&&!p.dead&&p.inWater&&dist<20*TS){sp=1.6;m.dir=Math.sign(p.x-m.x)||1;ty=Math.min(ty,p.y)}
  else if(close&&m.type!=='nurse_shark'){m.rest=false;m.dir=Math.sign(mx-(p.x+p.w/2))||1;sp=m.d.spd*3.5;ty-=TS}
  m.vx+=(m.dir*sp-m.vx)*.05;m.vy+=((ty-m.y)*.03-m.vy)*.1;m.face=Math.sign(m.vx)||m.face||1;
  // a stingray's barb, if you blunder into one
  if(m.d.sting&&!(m.cd>0)&&!p.dead&&!p.noclip&&p.x<m.x+m.w&&p.x+p.w>m.x&&p.y<m.y+m.h&&p.y+p.h>m.y){hurtPlayer(m.d.dmg,m);m.cd=90;m.dir=-m.dir;m.rest=false}
  if(m.type==='nurse_shark'&&m.aggro&&!(m.cd>0)&&dist<2*TS){hurtPlayer(m.d.dmg,m);m.cd=60}
  moveEnt(m,false);return true}
 return false};

// ---- how they look ----
// whales are built cell by cell, chunky like the rest of the world: a long dark back, a pale grooved throat, a
// flipper, and flukes that rise and fall
const WSPR={};
function whaleSprite(gw,gh,fr){const key=gw+'_'+fr;if(WSPR[key])return WSPR[key];const cell=4,cv=document.createElement('canvas');cv.width=gw*cell;cv.height=gh*cell;const c=cv.getContext('2d');
 const ph=Math.sin(fr/6*Math.PI*2),grid=new Array(gw*gh).fill(null),C=.46;
 const nose=t=>t>.84?Math.max(.2,Math.sqrt(1-Math.pow((t-.84)/.17,2))):1,top=t=>C-.38*nose(t)*Math.sqrt(Math.max(0,1-Math.pow((t-.6)/.62,2))),bot=t=>C+.4*Math.max(.45,nose(t))*Math.sqrt(Math.max(0,1-Math.pow((t-.58)/.62,2)));
 for(let gx=0;gx<gw;gx++){const u=(gx+.5)/gw,sway=u<.3?ph*(.3-u)*.9:0;
  for(let gy=0;gy<gh;gy++){const v=(gy+.5)/gh-sway;let col=null;
   if(u>=.17){const t=(u-.17)/.83,a=top(t),b=bot(t);if(v>=a&&v<=b){const f=(v-a)/(b-a);col=f<.32?'#34445a':f<.62?'#4a5c74':(t>.32&&f>.68?'#c4ccd6':'#5a6c84');if(col==='#c4ccd6'&&gx%3===0&&t<.95)col='#9aa4b0'}}
   else if(u>=.07){if(Math.abs(v-C)<.06+(.17-u)*.1)col='#3e4e64'}
   else{const sd=(.07-u)/.07;if(Math.abs(v-C)<.06+sd*.32&&!(Math.abs(v-C)<sd*.12&&u<.03))col='#34445a'}
   if(!col&&u>.5&&u<.66){const fx=(u-.5)/.16,b=bot((u-.17)/.83);if(v>b&&v<b+.24*(1-fx)&&v>b+.05*(fx*2-1))col='#3e4e64'}
   grid[gy*gw+gx]=col}}
 const at=(x,y)=>x>=0&&y>=0&&x<gw&&y<gh?grid[y*gw+x]:null;
 for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){const col=at(gx,gy);if(!col)continue;const edge=!at(gx-1,gy)||!at(gx+1,gy)||!at(gx,gy-1)||!at(gx,gy+1);c.fillStyle=edge?'#232c38':col;c.fillRect(gx*cell,gy*cell,cell,cell)}
 const ex=Math.round(gw*.86),ey=Math.round(gh*(C+.06));c.fillStyle='#0a0e14';c.fillRect(ex*cell,ey*cell,cell,cell);c.fillStyle='#8aa0b8';c.fillRect(ex*cell,ey*cell,cell/2,cell/2);
 c.fillStyle='#232c38';for(let gx=Math.round(gw*.7);gx<gw-1;gx++)c.fillRect(gx*cell,Math.round(gh*(C+.13))*cell,cell,cell/2);
 c.fillRect(Math.round(gw*.74)*cell,Math.round(gh*(C-.33))*cell,cell,cell/2);
 c.fillStyle='#a8b0b8';for(const[a,b]of[[.8,-.28],[.83,-.25],[.66,-.33],[.9,-.18],[.5,-.36]]){const x=Math.round(gw*a),y=Math.ceil(gh*(C+b));if(at(x,y)&&at(x,y)!=='#232c38')c.fillRect(x*cell,y*cell,cell,cell)}
 return WSPR[key]=cv}
const R=(ctx,c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
G.oceanMob=(ctx,m,c,w,h,X)=>{const t=m.t;
 if(m.type==='krill'){const n=Math.round(130+170*((m.left??4)/4));for(let i=0;i<n;i++){const a=i*2.399+m.ph,rr=Math.sqrt(((i*37)%97)/97),px=Math.cos(a+t*.006*(i%3+1))*w*.48*rr+Math.sin(t*.03+i)*2,py=h/2+Math.sin(a+t*.008*(i%4+1))*h*.46*rr;R(ctx,c(i%4?'#f08a8a':'#ffc0b8'),px,py,i%3?2:1,i%3?2:1)}return true}
 if(m.type==='whale'){const fr=Math.floor((m.t+(m.ph||0)*40)/12)%6;ctx.drawImage(whaleSprite(m.calf?75:90,m.calf?22:26,fr),-w/2,0,w,h);return true}
 if(m.type==='great_white'){const sw=Math.sin(t*.1)*2,g=c('#5e6e7c'),d=c('#46525e'),b=c('#eef0f2'),k=w/78;ctx.save();ctx.scale(k,k);
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(39,13);ctx.quadraticCurveTo(34,2,10,3);ctx.quadraticCurveTo(-20,3,-31,11);ctx.lineTo(-31,15);ctx.quadraticCurveTo(-10,21,20,20);ctx.quadraticCurveTo(36,19,39,13);ctx.fill();
  ctx.fillStyle=b;ctx.beginPath();ctx.moveTo(38,15);ctx.quadraticCurveTo(30,22,8,21);ctx.quadraticCurveTo(-16,20,-28,15);ctx.quadraticCurveTo(0,14,38,15);ctx.fill();
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-2,4);ctx.lineTo(4,-10);ctx.lineTo(10,4);ctx.fill();ctx.beginPath();ctx.moveTo(-30,12);ctx.lineTo(-44,-4+sw);ctx.lineTo(-38,12);ctx.lineTo(-42,24+sw);ctx.fill();
  ctx.fillStyle=d;ctx.beginPath();ctx.moveTo(10,17);ctx.lineTo(0,27);ctx.lineTo(16,18);ctx.fill();for(let i=0;i<5;i++)R(ctx,d,18+i*2,9,1,6);
  R(ctx,'#050608',30,9,2,2);ctx.fillStyle='#f8f6f0';for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(24+i*2.2,16);ctx.lineTo(25+i*2.2,18.5);ctx.lineTo(26+i*2.2,16);ctx.fill()}R(ctx,'#3a1414',23,16,14,1);ctx.restore();return true}
 if(m.type==='sea_turtle'){const pd=Math.sin(t*.09)*3,sh=c('#5e7a3a'),sd=c('#3e5a26'),sk=c('#8aa06a'),bl=c('#c8b878');
  ctx.fillStyle=sk;ctx.beginPath();ctx.moveTo(4,6);ctx.lineTo(-2,13+pd);ctx.lineTo(8,8);ctx.fill();ctx.beginPath();ctx.moveTo(-8,8);ctx.lineTo(-13,12-pd*.6);ctx.lineTo(-5,9);ctx.fill();
  ctx.fillStyle=sh;ctx.beginPath();ctx.ellipse(-1,5,12,5,0,Math.PI,0);ctx.fill();R(ctx,bl,-12,5,22,2);
  for(const[a,b]of[[-7,2],[-2,1],[3,2],[-4,4],[1,4],[6,4]])R(ctx,sd,a,b,3,2);
  R(ctx,sk,10,3,5,4);R(ctx,sk,13,2,3,3);R(ctx,'#101410',14,3,1,1);ctx.fillStyle=sk;ctx.beginPath();ctx.moveTo(-12,6);ctx.lineTo(-15,7);ctx.lineTo(-12,8);ctx.fill();return true}
 if(m.type==='blue_crab'||m.type==='hermit_crab'){const lg=Math.sin(t*.4)*(Math.abs(m.vx)>.1?1:0),r=c(m.d.col),d=c(shade(m.d.col,.7)),l=c(shade(m.d.col,1.3));
  for(let i=0;i<3;i++){R(ctx,d,-6+i*2-(i===1?lg:0),6,1,3);R(ctx,d,4-i*2+(i===1?lg:0),6,1,3)}
  if(m.type==='hermit_crab'){ctx.fillStyle=c('#e8d4b0');ctx.beginPath();ctx.arc(0,3,5,Math.PI,0);ctx.fill();R(ctx,c('#c8a878'),-5,3,10,3);R(ctx,c('#a8865a'),-2,-1,4,1);R(ctx,c('#a8865a'),-4,2,8,1);R(ctx,r,3,4,4,3)}else{R(ctx,r,-5,3,10,4);R(ctx,l,-4,3,8,1)}
  R(ctx,'#101010',-2,1,1,2);R(ctx,'#101010',1,1,1,2);R(ctx,r,-8,2,3,2);R(ctx,r,5,2,3,2);return true}
 if(m.type==='conch'){R(ctx,c('#c8a888'),-6,6,12,3);ctx.fillStyle=c('#f0b8a0');ctx.beginPath();ctx.moveTo(-6,8);ctx.lineTo(5,8);ctx.lineTo(1,0);ctx.fill();R(ctx,c('#ffe0c8'),-3,5,6,2);R(ctx,c('#c08070'),-1,2,3,1);R(ctx,c('#c08070'),-3,4,6,1);R(ctx,c('#e88a70'),4,7,3,2);return true}
 if(m.type==='iguana'){const lg=Math.sin(t*.35)*(Math.abs(m.vx)>.1?1:0),g=c('#5aa83a'),d=c('#3a7a28'),l=c('#9ad870');R(ctx,d,-11,4,6,1);R(ctx,d,-15,5,5,1);R(ctx,g,-6,2,13,4);R(ctx,l,-5,5,11,1);for(let i=-4;i<6;i+=2)R(ctx,c('#3a6a20'),i,1,1,1);R(ctx,g,6,1,5,4);R(ctx,c('#f0c040'),7,4,2,2);R(ctx,'#101010',9,2,1,1);R(ctx,d,-4+lg,6,2,2);R(ctx,d,3-lg,6,2,2);return true}
 if(m.type==='stingray'){const fl=Math.sin(t*.12)*1.5,b=c('#7a6a5a'),d=c('#5a4a3c'),l=c('#a8988a');ctx.fillStyle=b;ctx.beginPath();ctx.moveTo(12,4);ctx.lineTo(0,0+fl);ctx.lineTo(-10,4);ctx.lineTo(0,8-fl);ctx.fill();R(ctx,l,-4,3,10,1);R(ctx,d,-24,4,14,1);R(ctx,d,-25,3,2,1);for(const[a,q]of[[2,2],[-3,5],[5,5]])R(ctx,d,a,q,1,1);R(ctx,'#101010',6,3,1,1);return true}
 if(m.type==='nurse_shark'){const sw=Math.sin(t*.06)*1.5,g=c('#9a7a52'),d=c('#7a5c3a'),b=c('#d8c4a0');R(ctx,g,-20,5,38,9);R(ctx,b,-16,12,30,3);R(ctx,g,18,7,8,6);R(ctx,b,18,12,7,2);R(ctx,d,24,12,1,3);R(ctx,d,22,12,1,3);ctx.fillStyle=d;ctx.beginPath();ctx.moveTo(-4,5);ctx.lineTo(0,-1);ctx.lineTo(4,5);ctx.fill();ctx.beginPath();ctx.moveTo(-12,5);ctx.lineTo(-9,1);ctx.lineTo(-6,5);ctx.fill();ctx.beginPath();ctx.moveTo(-20,8);ctx.lineTo(-30,4+sw);ctx.lineTo(-28,12+sw);ctx.fill();ctx.beginPath();ctx.moveTo(4,13);ctx.lineTo(-2,18);ctx.lineTo(8,14);ctx.fill();R(ctx,'#101010',21,8,1,1);return true}
 if(m.type==='crab'){const lg=Math.sin(t*.4)*(Math.abs(m.vx)>.1?1:0),r=c('#d8502a'),d=c('#a8341a'),l=c('#f08050');
  for(let i=0;i<3;i++){R(ctx,d,-6+i*2-(i===1?lg:0),5,1,3);R(ctx,d,4-i*2+(i===1?lg:0),5,1,3)}
  R(ctx,r,-5,2,10,4);R(ctx,l,-4,2,8,1);R(ctx,'#101010',-2,0,1,2);R(ctx,'#101010',1,0,1,2);
  const op=m.cd>40?1:0;R(ctx,r,-8,1-op,3,2);R(ctx,d,-8,3,2,1);R(ctx,r,5,1-op,3,2);R(ctx,d,6,3,2,1);return true}
 return false};

// krill can only be gathered with a bucket: each scoop takes a share of the cloud
G.scoopKrill=(p,tx,ty)=>{const x=tx*TS+8,y=ty*TS+8,m=G.mobs.find(m=>m.type==='krill'&&!m.dead&&x>m.x&&x<m.x+m.w&&y>m.y&&y<m.y+m.h);if(!m)return false;
 if(m.left==null)m.left=4;const n=6+Math.floor(Math.random()*5),left=addItem(p,'krill',n);m.left--;sfx('splash');msg(`You scoop up ${n-left} krill`,'#ffc0b8');
 for(let k=0;k<10;k++)part(x,y,'#f08a8a',2);if(m.left<=0)m.dead=true;return true};

// ---- each tick in the Ocean ----
let brineT=0,brineWarned=0;
export function oceanTick(){const W=G.world,p=G.player;if(!W||!W.obio||!p)return;
 if(!p.dead&&G.tick%30===0)oceanSpawn();
 if(p.dead)return;
 // brine: water so salty that it burns, pooled on the deep floor of the Open Sea
 const x0=Math.floor(p.x/TS),x1=Math.floor((p.x+p.w-1)/TS),y0=Math.floor(p.y/TS),y1=Math.floor((p.y+p.h-1)/TS);let inBrine=false;
 for(let y=y0;y<=y1&&!inBrine;y++)for(let x=x0;x<=x1;x++)if(W.get(x,y)===BID.brine){inBrine=true;break}
 if(inBrine){if(++brineT%30===1){hurtPlayer(3,'brine');if(G.tick-brineWarned>600){brineWarned=G.tick;msg('The brine burns! Get out of the pool','#7ae0c0')}}}else brineT=0;
 // great whites ram the hulls of ships that pass over them
 if(G.ships&&G.ships.length)for(const m of G.mobs){if(m.type!=='great_white'||m.dead)continue;if(m.ramCD>0){m.ramCD--;continue}
  for(const s of G.ships){const bx=s.x+s.w*TS/2,by=s.y+s.h*TS;if(Math.abs(m.x+m.w/2-bx)<s.w*TS/2+8&&m.y<by+2*TS&&m.y+m.h>s.y+s.h*TS*.4){s.hp=Math.max(0,s.hp-8);m.ramCD=150;m.vx=-m.vx*1.5;m.vy=1.5;G.shake=Math.max(G.shake||0,8);sfx('hit');
   for(let k=0;k<8;k++)part(m.x+m.w/2,by-4,'#a07a48',3);if(p.ship===s)msg(`A great white rams the hull! (-8, ${s.hp}/${s.maxHp})`,'#f8a070');break}}}}
