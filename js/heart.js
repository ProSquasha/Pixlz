// Pixlz — the Undergrowth Barrier and the Undergrowth Hearts.
// Between the stone caverns and the slate depths runs a tunnel the width of the world, floored with living roots that
// can't be broken. Each Undergrowth hall hides a Heart, a great glowing seed core hanging from its ceiling. Only fire,
// blasts and gunfire hurt it, and once woken it sends Seekers and Enforcers to defend it. Kill it and the whole hall
// withers and dies. Kill four, and the barrier below withers too, and the way down opens.
import {TS,B,BID,WID,MOB,SOLID,UGFLAV,WITHER} from './data.js';
import {G,spawnMob,hurtPlayer,msg,part,moveEnt,addText,dropItem} from './entities.js';
import {sfx} from './music.js';
import {LAVA} from './world.js';
import {ugAt} from './ugen.js';
import {resetChunks} from './render.js';

const T=v=>Math.floor(v/TS),rnd=(a,b)=>a+Math.random()*(b-a);
const NEED=4;
const UGLIFE=new Set(['nibbler','longeye','striker','lantern_fly','ammonite','glow_moth','trap_jaw','seeker','enforcer']);
// the same colours as the halls above: forest orange, plains, jungle, swamp, and the frozen halls under tundra and mountains
const FLOF={1:5,2:0,4:3,5:1,6:3,7:2};
const V=(k,fl)=>BID[k+'_'+UGFLAV[fl].k]||BID[k];
const BR=fl=>BID['barrier_roots_'+UGFLAV[fl].k]||BID.barrier_roots;
let ROOTS=null;const isRoots=id=>{if(!ROOTS)ROOTS=new Set(B.filter(b=>b.k==='barrier_roots'||b.base==='barrier_roots').map(b=>b.id));return ROOTS.has(id)};
const players=()=>[G.player,...(G.remotes||[])].filter(q=>q&&!q.dead);
const halls=W=>(W.under||[]).filter(U=>!U.lair);
const hurtQ=(q,d,m)=>{const prev=G._tgt;G._tgt=q===G.player?null:q;hurtPlayer(d,m);G._tgt=prev};

// ---------------- the barrier tunnel ----------------
function carveBarrier(W){const yc=W.layers.slate,ST=BID.stone;
 let s=0;for(const ch of String(W.seed||'pixlz'))s=(s*31+ch.charCodeAt(0))%233280;const r=()=>(s=(s*9301+49297)%233280)/233280;
 let nextP=20+Math.floor(r()*40),pillar=0,pw=0;
 for(let x=0;x<W.w;x++){const roof=yc-6-Math.round(1.6*Math.sin(x*.045)+1.2*Math.sin(x*.13+2)+.8*Math.sin(x*.31));
  // each stretch takes after the Undergrowth of the land above it: its walls, moss, roots and glow
  const fl=FLOF[W.biome[x]]||0,R=BR(fl),mw=WID[UGFLAV[fl].wall]||WID.moss_wall||WID.stone_wall,MO=V('moss_block',fl);
  for(let y=roof;y<=yc;y++){const i=y*W.w+x;W.fg[i]=0;W.lq[i]=0;W.bg[i]=mw}
  for(let y=yc+1;y<=yc+3;y++){const i=y*W.w+x;W.fg[i]=R;W.lq[i]=0}
  // keep pools above from pouring straight in
  {const i=(roof-1)*W.w+x;if(W.lq[i]){W.lq[i]=0;W.fg[i]=ST}}
  // now and then a pillar of stone and moss holds the roof up, like a support
  if(!pillar&&x>=nextP&&x<W.w-4){pw=2+(r()<.4?1:0);pillar=pw;nextP=x+pw+25+Math.floor(r()*50)}
  if(pillar){const edge=pillar===pw||pillar===1;for(let y=roof;y<=yc;y++)W.fg[y*W.w+x]=edge?MO:ST;pillar--;continue}
  // roots, bulbs and vines hang from the roof; spore puffs and embers glow on the root floor
  if(SOLID[W.fg[(roof-1)*W.w+x]]){const v=r();const id=v<.2?V('hanging_roots',fl):v<.26?V('root_bulb',fl):v<.36?V('vine',fl):0;if(id)W.fg[roof*W.w+x]=id}
  const f=r();if(f<.07)W.fg[yc*W.w+x]=V('spore_puff',fl);else if(f<.11)W.fg[yc*W.w+x]=V('ember_bloom',fl)}
 W.ugb={y:yc,dead:0,dying:0,k:0,x0:0,th:1};resetChunks()}
// barriers dug before they took on the colours above: re-dress them
function rethemeBarrier(W){const b=W.ugb,yc=b.y,MW=WID.moss_wall;
 for(let x=0;x<W.w;x++){const fl=FLOF[W.biome[x]]||0;if(!fl)continue;const wall=WID[UGFLAV[fl].wall]||MW;
  for(let y=yc-12;y<=yc+4;y++){const i=y*W.w+x,id=W.fg[i];if(isRoots(id))W.fg[i]=BR(fl);else if(id&&WITHER[id]){const base=B[id].base||B[id].k;if(['moss_block','hanging_roots','root_bulb','vine','spore_puff','ember_bloom'].includes(base))W.fg[i]=V(base,fl)}if(W.bg[i]===MW)W.bg[i]=wall}}
 b.th=1;resetChunks()}
const inBand=(W,ty)=>W.ugb&&ty>=W.ugb.y-10&&ty<=W.ugb.y+4;

// ---------------- spawning the Heart's defenders ----------------
function foe(type,x,y,fl){const m=spawnMob(type,x,y);m.fl=fl||0;m.gc=UGFLAV[m.fl].g;m.aggro=true;return m}
function spawnSeekers(W,q,n,fl){for(let k=0;k<n;k++){for(let a=0;a<10;a++){const x=T(q.x)+Math.floor(rnd(-9,10));let y=T(q.y);if(SOLID[W.get(x,y)])continue;let ok=false;for(let j=0;j<40;j++){if(SOLID[W.get(x,y-1)]){ok=true;break}y--}
  if(!ok)y=T(q.y)-10;if(SOLID[W.get(x,y)])continue;const m=foe('seeker',x*TS+1,y*TS,fl);m.emerge=18;for(let i=0;i<8;i++)G.parts.push({x:x*TS+8,y:y*TS+2,vx:(Math.random()-.5)*1.6,vy:Math.random()*1.2,c:i%2?m.gc:'#5a3e22',life:26,g:.05});break}}}
function spawnEnforcers(W,q,n,fl){for(let k=0;k<n;k++){for(let a=0;a<14;a++){const x=T(q.x+6)+Math.round(rnd(3,10))*(Math.random()<.5?-1:1);let y=T(q.y)-4,ok=false;
  for(let j=0;j<14;j++){if(!SOLID[W.get(x,y)]&&!SOLID[W.get(x,y-1)]&&!SOLID[W.get(x,y-2)]&&SOLID[W.get(x,y+1)]&&!(W.liq(x,y)&15)){ok=true;break}y++}
  if(!ok)continue;const m=foe('enforcer',x*TS+8-MOB.enforcer.w/2,(y+1)*TS-MOB.enforcer.h,fl);m.rise=50;break}}}
function count(type,x,y,r){let n=0;for(const m of G.mobs)if(!m.dead&&m.type===type&&m.wither==null&&Math.abs(m.x-x)<r*TS&&Math.abs(m.y-y)<r*TS)n++;return n}

// ---------------- the Heart ----------------
// it hangs from the ceiling near the middle of the hall, on a long tendril of roots if the ceiling is high, so that it
// always hangs within reach of a throw from the floor
function placeHeart(W,U){const hw=Math.max(6,Math.floor((U.x1-U.x0)*.3));let best=null,bs=1e9;
 for(let x=U.cx-hw;x<=U.cx+hw;x++){let y=Math.min(U.cy,U.y1-4);if(SOLID[W.get(x,y)])continue;let c=y,f=y,g=0;
  while(c>U.y0-8&&!SOLID[W.get(x,c-1)]&&g++<60)c--;if(!SOLID[W.get(x,c-1)])continue;g=0;while(f<U.y1+8&&!SOLID[W.get(x,f+1)]&&!(W.liq(x,f+1)&15)&&g++<80)f++;
  let clear=true;for(let dx=-1;dx<=1&&clear;dx++)for(let dy=1;dy<5;dy++)if(SOLID[W.get(x+dx,Math.max(c,f-9)+dy)]){clear=false;break}if(!clear||f-c<8)continue;
  // hang it out in the open, well clear of the walls on both sides and down the whole length of its stem
  const by=Math.max(c+1,f-9);let cl=8,cr=8;for(let y=by;y<by+5;y++){for(let k=1;k<=8;k++){if(SOLID[W.get(x-k,y)]){cl=Math.min(cl,k-1);break}}for(let k=1;k<=8;k++){if(SOLID[W.get(x+k,y)]){cr=Math.min(cr,k-1);break}}}
  let tight=0;for(let y=c;y<by;y++){if(SOLID[W.get(x-1,y)]||SOLID[W.get(x+1,y)])tight++;if(W.get(x,y))tight+=3}
  const wet=(W.liq(x,f+1)&15)?25:0,sc=Math.abs(x-U.cx)*.5+Math.max(0,6-cl)*6+Math.max(0,6-cr)*6+tight*3+wet;if(sc<bs){bs=sc;best={x,c,f}}}
 if(!best){U.heart={x:U.cx,y:U.y0+2,by:U.y0+3,hp:MOB.ug_heart.hp,dead:0};return}
 U.heart={x:best.x,y:best.c,by:Math.max(best.c+1,best.f-9),hp:MOB.ug_heart.hp,dead:0,v:2}}
function heartFor(U){return G.mobs.find(m=>m.type==='ug_heart'&&!m.dead&&m.hall===U)}
function manageHearts(W){if(G.tick%30)return;
 for(const q of players()){const U=ugAt(W,T(q.x+6),T(q.y+20),14);if(!U||U.lair)continue;if(!U.heart||(U.heart.v!==2&&!U.heart.dead&&U.heart.hp>=MOB.ug_heart.hp&&!heartFor(U)))placeHeart(W,U);const H=U.heart;if(H.dead||heartFor(U))continue;
  if(Math.hypot(H.x*TS-q.x,(H.by||H.y)*TS-q.y)>90*TS)continue;
  const d=MOB.ug_heart,by=H.by||H.y+1,m=spawnMob('ug_heart',H.x*TS+8-d.w/2,by*TS+6);m.hall=U;m.ax=m.x;m.ay=m.y;m.stalk=(by-H.y)*TS+6;m.hp=H.hp;m.fl=U.fl||0;m.gc=UGFLAV[m.fl].g;m.face=1;m.aggro=false}}

const nearHeart=(m,q)=>{const U=m.hall;if(U&&q.x>=(U.x0-8)*TS&&q.x<=(U.x1+8)*TS&&q.y>=(U.y0-8)*TS&&q.y<=(U.y1+8)*TS)return true;return Math.hypot(q.x-m.x,q.y-m.y)<45*TS};
function heartAI(m,p,W){m.x=m.ax;m.y=m.ay;m.vx=m.vy=0;m.face=1;if(m.inv>0)m.inv--;
 // keep its stem reaching right up to the ceiling above it
 if(m.stalk==null||m.t%30===0){const cx=Math.floor((m.x+m.w/2)/TS);let y=Math.floor(m.ay/TS)-1,g=0;while(y>0&&!SOLID[W.get(cx,y)]&&g++<100)y--;m.stalk=Math.max(10,m.ay-(y+1)*TS+2)}
 if(m.dieT)return dying(m,W);
 const near=players().filter(q=>nearHeart(m,q));
 // flames licking at it from the ceiling count as fire too
 if(m.t%20===0&&G.fires&&G.fires.size){const x0=T(m.x)-1,x1=T(m.x+m.w)+1,y0=T(m.y)-2,y1=T(m.y+m.h)+1;let hot=false;for(let y=y0;y<=y1&&!hot;y++)for(let x=x0;x<=x1;x++)if(G.fires.has(y*W.w+x)){hot=true;break}if(hot){m.burn=Math.max(m.burn||0,120);G.hitKind='burn';G.heartHurt(m,0,0);G.hitKind=null}}
 if(m.fight&&!near.length){m.fight=0;m.aggro=false}
 if(m.fight&&near.length){const q=near[(Math.random()*near.length)|0],U=m.hall,cx=m.x,cy=m.y,R=U?Math.max(U.x1-U.x0,U.y1-U.y0)/2+10:40;
  m.sT=(m.sT||0)-1;if(m.sT<=0){if(count('seeker',cx,cy,R)<3)spawnSeekers(W,q,3+(Math.random()<.5?1:0),m.fl);m.sT=280+Math.random()*200}
  m.eT=(m.eT||0)-1;if(m.eT<=0){if(count('enforcer',cx,cy,R)<2)spawnEnforcers(W,q,1+(Math.random()<.5?1:0),m.fl);m.eT=460+Math.random()*300}}
 if(m.t%4===0)G.parts.push({x:m.x+8+Math.random()*(m.w-16),y:m.y+m.h-6,vx:(Math.random()-.5)*.2,vy:.4+Math.random()*.4,c:m.gc,life:40,g:.01});
 return true}
// what hurts it: fire (best, since it keeps burning), blasts and gunfire; blades just glance off
G.heartHurt=(m,dmg,kb)=>{if(m.dieT)return;const kind=G.hitKind;
 if(!kind){m.flash=3;sfx('block');if(!(G.heartMsgT>G.tick)){G.heartMsgT=G.tick+150;msg('It shrugs off the blow. Fire, bombs or gunfire might wound it','#ffb070')}return}
 if(G.net&&G.net.client&&m.netX!=null){G.net.send({t:'hit',id:m.nid,dmg,kb,kind});m.flash=8;return}
 if(kind==='fire')m.burn=Math.max(m.burn||0,300);
 if(m.inv>0)return;
 const d=Math.round(kind==='fire'?55:kind==='burn'?16:kind==='blast'?Math.max(20,dmg*.9):Math.max(6,dmg));strike(m,d,kind)};
G.heartFire=m=>{G.hitKind='fire';G.heartHurt(m,0,0);G.hitKind=null};
function strike(m,d,kind){m.hp-=d;if(m.hall&&m.hall.heart)m.hall.heart.hp=Math.max(0,m.hp);m.flash=10;m.inv=kind==='burn'?45:60;m.lastKind=kind;
 addText(m.x+m.w/2,m.y-4,''+d,kind==='burn'||kind==='fire'?'#ffb040':'#fff');G.shake=Math.max(G.shake||0,kind==='blast'?16:9);sfx('groan');
 // the whole cave shakes: dust and grit fall from the ceiling
 for(const q of players()){if(Math.hypot(q.x-m.x,q.y-m.y)>50*TS)continue;for(let i=0;i<16;i++){const x=T(q.x)+Math.floor(rnd(-14,15));let y=T(q.y);for(let j=0;j<18&&!SOLID[G.world.get(x,y-1)];j++)y--;G.parts.push({x:x*TS+Math.random()*TS,y:y*TS+1,vx:0,vy:.5+Math.random(),c:Math.random()<.5?'#7a6a58':'#4e4236',life:50,g:.08})}}
 if(!m.fight){m.fight=1;m.aggro=true;m.sT=30;m.eT=120;if(!m.woke){m.woke=1;msg('The Undergrowth Heart shudders awake. The hall turns on you!','#ffb070')}}
 if(m.hp<=0)startDeath(m)}
function startDeath(m){const W=G.world;m.hp=0;m.dieT=1;m.inv=9999;m.fight=0;m.dieKind=m.lastKind==='fire'||m.lastKind==='burn'?'ash':'wither';if(m.dieKind!=='ash')m.burn=0;
 msg(m.dieKind==='ash'?'The Undergrowth Heart burns to ash. The hall\'s light begins to die.':'The Undergrowth Heart withers and tears loose from its stem. The hall\'s light begins to die.','#ffd0a0');
 sfx('groan');G.shake=20;const U=m.hall;if(U){if(U.heart){U.heart.dead=1;U.heart.hp=0}U.dead=1;
  for(const o of G.mobs)if(o!==m&&!o.dead&&UGLIFE.has(o.type)&&o.x>=(U.x0-4)*TS&&o.x<=(U.x1+4)*TS&&o.y>=(U.y0-4)*TS&&o.y<=(U.y1+4)*TS){o.wither=40+Math.floor(Math.random()*260);o.aggro=false}}
 G.stats.uhearts=(G.stats.uhearts||0)+1;
 const n=halls(W).filter(U=>U.heart&&U.heart.dead).length,need=Math.min(NEED,halls(W).length);
 if(W.ugb&&!W.ugb.dead&&!W.ugb.dying){if(n>=need){W.ugb.dying=1;W.ugb.k=0;W.ugb.x0=T(G.player.x);setTimeout(()=>{msg('Far below, something vast lets out a dying groan. The Undergrowth Barrier is withering.','#ffd0a0');G.shake=24;sfx('groan')},3500)}
  else setTimeout(()=>msg(`Undergrowth Hearts destroyed: ${n} of ${need}. The barrier below still holds.`,'#e0c090'),3500)}}
function dying(m,W){m.dieT++;m.dark=m.dieT>30;const cx=m.x+m.w/2,cy=m.y+m.h/2;
 if(m.dieKind==='ash'){if(m.dieT<80&&m.dieT%2===0)G.parts.push({x:m.x+Math.random()*m.w,y:m.y+Math.random()*m.h,vx:(Math.random()-.5)*.5,vy:-.8,c:Math.random()<.5?'#ff8a2a':'#ffd060',life:18,g:-.02});
  if(m.dieT>50&&m.dieT%2===0)for(let i=0;i<2;i++)G.parts.push({x:m.x+Math.random()*m.w,y:m.y+m.h*(1-Math.min(1,(m.dieT-50)/90))*Math.random(),vx:(Math.random()-.5)*.4,vy:.3+Math.random()*.5,c:Math.random()<.5?'#3a3634':'#8a8480',life:70,g:.03})}
 else{// it withers on its stem, tears loose, falls and smashes on the ground
  if(m.dieT<70){if(m.dieT%6===0)G.parts.push({x:cx+(Math.random()-.5)*m.w*.8,y:cy,vx:0,vy:.4,c:'#6a6458',life:40,g:.04})}
  else if(!m.landed){if(m.dieT===70){m.fallV=0;m.dropY=0;sfx('break',1)}m.fallV=Math.min(12,m.fallV+.35);m.dropY+=m.fallV;
   const bx=Math.floor(cx/TS),by=Math.floor((m.ay+m.h+m.dropY)/TS);
   if(SOLID[W.get(bx,by)]||SOLID[W.get(bx-1,by)]||SOLID[W.get(bx+1,by)]||(W.liq(bx,by)&15)||m.dieT>500){m.landed=m.dieT;m.dropY=by*TS-m.ay-m.h;sfx('break');sfx('groan');G.shake=Math.max(G.shake||0,12);
    const gy=m.ay+m.h+m.dropY-6;for(let i=0;i<44;i++)G.parts.push({x:cx+(Math.random()-.5)*m.w,y:gy-Math.random()*m.h*.6,vx:(Math.random()-.5)*4,vy:-1-Math.random()*3.5,c:['#4e4a44','#6a665e','#7a766c','#3a3632'][i%4],life:50+Math.random()*30,g:.2})}}
  if(m.landed&&m.dieT>m.landed+45)m.dead=1;return true}
 if(m.dieT>=150){m.dead=1}return true}

// ---------------- the Seekers and the Enforcers ----------------
function seekerAI(m,p,W,dist,mx,my){if(m.emerge>0){m.emerge--;m.y+=.7;return true}
 const q=p&&!p.dead&&!p.noclip&&dist<40*TS?p:null;
 if(!q){m.vx*=.95;m.vy+=(Math.sin(m.t*.1)*.4-m.vy)*.1;moveEnt(m,false);if(dist>90*TS)m.dead=1;return true}
 const px=q.x+q.w/2,py=q.y+q.h/2;
 if(m.st==='dart'){m.stT--;if(Math.abs(px-mx)<q.w/2+7&&Math.abs(py-my)<q.h/2+6){hurtQ(q,m.d.dmg,m);m.st='back';m.stT=36;m.vx*=-.6;m.vy=-3}if(m.stT<=0||m.hitWall){m.st='hover';m.cd=50+Math.random()*70}}
 else if(m.st==='back'){m.stT--;m.vy+=(-1.6-m.vy)*.1;m.vx*=.95;if(m.stT<=0){m.st='hover';m.cd=40+Math.random()*60}}
 else{if(!m.off||m.t%55===0)m.off=[rnd(-64,64),rnd(-76,-28)];const tx=px+m.off[0],ty=py+m.off[1],dx=tx-mx,dy=ty-my,l=Math.hypot(dx,dy)||1,sp=Math.min(m.d.spd,l/14);
  m.vx+=(dx/l*sp-m.vx)*.12+(Math.random()-.5)*.5;m.vy+=(dy/l*sp-m.vy)*.12+(Math.random()-.5)*.5;
  if(m.cd<=0&&dist<13*TS){m.st='dart';m.stT=28;const ax=px-mx,ay=py-my,al=Math.hypot(ax,ay)||1;m.vx=ax/al*5.6;m.vy=ay/al*5.6;sfx('seeker')}}
 moveEnt(m,false);if(Math.abs(m.vx)>.2)m.face=Math.sign(m.vx);return true}
function enforcerAI(m,p,W,dist,mx,my){m.vy=Math.min(m.vy+.4,9);
 if(m.rise>0){m.rise--;m.vx=0;moveEnt(m,true);if(m.rise%3===0)G.parts.push({x:mx+(Math.random()-.5)*m.w,y:m.y+m.h-2,vx:(Math.random()-.5)*1.4,vy:-1-Math.random(),c:Math.random()<.5?'#5a3e22':m.gc,life:24,g:.12});return true}
 if(m.slash>0)m.slash--;if(m.throwT>0)m.throwT--;m.tcd=(m.tcd==null?60:m.tcd)-1;
 const q=p&&!p.dead&&!p.noclip&&dist<36*TS?p:null;
 if(!q){m.vx*=.8;moveEnt(m,true);if(dist>90*TS)m.dead=1;return true}
 const px=q.x+q.w/2,dx=px-mx,feet=(m.y+m.h)-(q.y+q.h),level=Math.abs(feet)<TS*1.6,close=Math.abs(dx)<m.w/2+q.w/2+18;m.face=Math.sign(dx)||m.face||1;
 if(level&&close){m.vx*=.6;if(m.cd<=0&&!m.slash){m.slash=26;m.cd=72;sfx('swing')}if(m.slash===12){hurtQ(q,m.d.dmg,m)}}
 else{if(!m.slash&&!m.throwT&&Math.abs(dx)>20)m.vx+=(Math.sign(dx)*m.d.spd-m.vx)*.2;else m.vx*=.7;
  m.stuck=Math.abs(m.x-(m.lx==null?m.x+1:m.lx))<.08&&Math.abs(dx)>40?(m.stuck||0)+1:0;m.lx=m.x;if(m.ground&&m.stuck>18&&m.stuck<22)m.vy=-6.8;
  // out of reach (up high, far off, or it can't get there): hurl a root spike
  if((feet>2.5*TS||Math.abs(dx)>7*TS||m.stuck>40)&&Math.abs(dx)<22*TS&&m.tcd<=0){throwSpike(m,q);m.tcd=110+Math.random()*70;m.throwT=22}}
 moveEnt(m,true);return true}
function throwSpike(m,q){const x=m.x+m.w/2+m.face*8,y=m.y+12,tx=q.x+q.w/2,ty=q.y+q.h/2,dx=tx-x,t=Math.max(18,Math.min(60,Math.abs(dx)/6)),g=.16,vx=dx/t,vy=(ty-y-.5*g*t*t)/t;
 G.proj.push({t:'rootspike',x,y,vx,vy:Math.max(-11,vy),g,dmg:10,life:220,gc:m.gc});sfx('rootspike')}
// a creature of a dying hall: the light goes out of it and it dies
function witherMob(m){m.wither--;m.dark=true;m.aggro=false;m.vx*=.88;if(m.d.fish){m.vy=-.15;m.x+=m.vx;m.y+=m.vy}else{m.vy=Math.min((m.vy||0)+.25,5);moveEnt(m,false)}
 if(m.wither<=0){m.dead=1;for(let i=0;i<8;i++)G.parts.push({x:m.x+m.w/2,y:m.y+m.h/2,vx:(Math.random()-.5)*1.2,vy:-Math.random(),c:i%2?'#6a6458':'#8a8478',life:40,g:.02})}return true}
const prevAI=G.ugAI;
G.ugAI=(m,p,W,inW,dist,mx,my)=>{if(m.wither!=null)return witherMob(m);const ai=m.d.ai;
 if(ai==='uheart')return heartAI(m,p,W);if(ai==='seeker')return seekerAI(m,p,W,dist,mx,my);if(ai==='enforcer')return enforcerAI(m,p,W,dist,mx,my);
 return prevAI?prevAI(m,p,W,inW,dist,mx,my):false};
// an Enforcer cut down by fire leaves charcoal
const prevDie=G.ugDie;G.ugDie=m=>{if(prevDie)prevDie(m);if(m.type==='enforcer'&&m.burn>0)dropItem(m.x+m.w/2,m.y+m.h/2,'charcoal',1+(Math.random()<.5?1:0))};

// ---------------- withering ----------------
const QUEUE=new Map();
function witherHalls(W){for(const U of W.under||[]){if(!U.dead||U.withered)continue;let q=QUEUE.get(U);
  if(!q){const cells=[],got=new Set(),hx=U.heart?U.heart.x:U.cx,hy=U.heart?(U.heart.by||U.heart.y):U.cy;const add=(x,y)=>{const i=y*W.w+x;if(got.has(i)||!WITHER[W.fg[i]])return;got.add(i);cells.push([x,y,Math.hypot(x-hx,y-hy)+Math.random()*6])};
   for(let y=Math.max(0,U.y0-4);y<=Math.min(W.h-1,U.y1+4);y++)for(let x=Math.max(0,U.x0-4);x<=Math.min(W.w-1,U.x1+4);x++)add(x,y);
   // and on out along the tunnels and side caves that lead into the hall, as far as the Undergrowth reaches
   {const live=(W.under||[]).filter(o=>o!==U&&!o.dead),seen=new Uint8Array(W.w*W.h),Q=[hy*W.w+hx];seen[Q[0]]=1;let n=0;
    while(Q.length&&n<90000){const i=Q.pop(),x=i%W.w,y=(i/W.w)|0;n++;
     for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<1||Y<1||X>=W.w-1||Y>=W.h-1)continue;const j=Y*W.w+X;if(seen[j])continue;seen[j]=1;const id=W.fg[j];
      if(WITHER[id])add(X,Y);if(SOLID[id])continue;
      if(X<U.x0-70||X>U.x1+70||Y<U.y0-50||Y>U.y1+50)continue;if(live.some(o=>X>=o.x0-2&&X<=o.x1+2&&Y>=o.y0-2&&Y<=o.y1+2))continue;Q.push(j)}}}
   cells.sort((a,b)=>a[2]-b[2]);q={cells,i:0,n:Math.max(1,Math.ceil(cells.length/(60*14)))};QUEUE.set(U,q)}
  for(let k=0;k<q.n&&q.i<q.cells.length;k++,q.i++){const[x,y]=q.cells[q.i],id=W.get(x,y);if(WITHER[id])W.swap(x,y,WITHER[id])}
  if(q.i>=q.cells.length){U.withered=1;QUEUE.delete(U)}}}
function witherBarrier(W){const b=W.ugb;if(!b||!b.dying||b.dead)return;
 for(let j=0;j<6;j++){for(const s of b.k?[-1,1]:[1]){const x=b.x0+s*b.k;if(x<0||x>=W.w)continue;for(let y=b.y-12;y<=b.y+5;y++){const id=W.get(x,y);if(isRoots(id))W.set(x,y,BID.withered_roots);else if(WITHER[id])W.swap(x,y,WITHER[id])}}b.k++}
 if(b.x0-b.k<0&&b.x0+b.k>=W.w){b.dead=1;b.dying=0;msg('The Undergrowth Barrier has withered. Its dead roots can be broken now: the slate depths lie open.','#ffe0a0');sfx('groan')}}
// while the barrier lives, anyone who comes down to it is met by a swarm
function barrierSpawns(W){const b=W.ugb;if(!b||b.dead||G.tick%70)return;
 for(const q of players()){const ty=T(q.y+20);if(!inBand(W,ty)||q.noclip)continue;
  if(!(G.barrierWarn>G.tick)){G.barrierWarn=G.tick+900;msg('The roots writhe. Something down here does not want you to pass.','#ff9a6a')}
  const fl=FLOF[W.biome[Math.max(0,Math.min(W.w-1,T(q.x)))]]||0,ns=count('seeker',q.x,q.y,30),ne=count('enforcer',q.x,q.y,30);
  if(ns<12)spawnSeekers(W,q,3,fl);if(ne<6)spawnEnforcers(W,q,1+(Math.random()<.6?1:0),fl)}}

// ---------------- the boss bar and place names ----------------
let bar=null,barKey='';
function bossBar(){const p=G.player;let best=null;if(p&&G.world)for(const m of G.mobs)if(m.d&&m.d.heart&&!m.dead&&!m.dieT&&(m.hp<m.maxHp||m.fight)&&(m.hall?nearHeart(m,p):Math.hypot(m.x-p.x,m.y-p.y)<50*TS)){best=m;break}
 if(!bar){bar=document.createElement('div');bar.id='bossbar';bar.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);width:min(520px,62vw);z-index:40;pointer-events:none;font:15px "Pixelify Sans",monospace;color:#ffe6c0;text-align:center;text-shadow:0 2px 0 #000;display:none';
  bar.innerHTML='<div class=bn>Undergrowth Heart</div><div style="height:12px;background:rgba(12,8,6,.8);border:2px solid #2a1a10;margin-top:3px;box-shadow:0 0 12px rgba(0,0,0,.5)"><div class=bf style="height:100%;width:100%;transition:width .2s"></div></div>';document.body.appendChild(bar)}
 const key=best?Math.ceil(best.hp)+'/'+best.maxHp+best.gc:'';if(key===barKey)return;barKey=key;
 if(!best){bar.style.display='none';return}bar.style.display='block';const f=bar.querySelector('.bf');f.style.width=Math.max(0,best.hp/best.maxHp*100)+'%';f.style.background=`linear-gradient(${best.gc},${best.gc}aa)`;f.style.boxShadow=`0 0 8px ${best.gc}`}
G.zoneName=(tx,ty)=>{const W=G.world;if(!W||W.obio)return null;if(inBand(W,ty))return W.ugb.dead?'The Withered Barrier':'The Undergrowth Barrier';const U=ugAt(W,tx,ty);if(U&&U.dead)return'The Dead Undergrowth';return null};

export function heartTick(host){const W=G.world;if(!W||W.obio||W.dim==='ocean')return;
 if(!W.ugb&&W.layers&&W.layers.slate&&host)carveBarrier(W);
 if(W.ugb&&!W.ugb.th&&host)rethemeBarrier(W);
 if(host){manageHearts(W);barrierSpawns(W);witherHalls(W);witherBarrier(W)}
 bossBar()}

// ---------------- drawing ----------------
const R=(ctx,c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
function drawHeart(ctx,m,c,w,h){const t=m.t,g=m.gc||'#ff9a3a',dk=m.dieT||0,ash=m.dieKind==='ash',wi=m.dieKind==='wither';
 const col=(a,dead)=>c(dk&&dead?dead:a);const dead=k=>dk>0?Math.min(1,dk/(ash?90:70)):0,dd=dead();
 // the stalk of roots it hangs from
 // the stem it hangs from, all the way up to the ceiling: a thick twisted core of roots wound with thinner strands, a
 // pulse of light running down it now and then
 const st=m.stalk||22,sCore=col('#3a2616','#34302c'),sMid=col('#5a3e22','#4a4640'),sHi=col('#7a5632','#5a5650');
 for(let y=-st;y<10;y+=2){const sw=Math.round(Math.sin(y*.06+t*.015)*1.5),wd=y>-10?8:6;R(ctx,sCore,-wd/2+sw,y,wd,2);R(ctx,sMid,-wd/2+sw+1,y,2,2);if(((y>>1)&3)===0)R(ctx,sHi,sw+1,y,1,2)}
 for(let k=0;k<2;k++)for(let y=-st;y<8;y+=2){const sw=Math.round(Math.sin(y*.06+t*.015)*1.5),x=sw+Math.round(Math.sin(y*.21+k*Math.PI+t*.02)*4)-1;R(ctx,k?sMid:sCore,x,y,2,2)}
 if(!dk){const pl=((t*2)%(st+120))-st;if(pl<8){ctx.globalAlpha=.8;R(ctx,c(g),-1+Math.round(Math.sin(pl*.06+t*.015)*1.5),pl,3,5);ctx.globalAlpha=1}}
 // where it meets the ceiling, a knot of roots spreads into the rock
 for(const[x,w]of[[-10,20],[-7,14],[-4,8]])R(ctx,sCore,x,-st+(w===20?0:w===14?2:4),w,2);
 ctx.save();const pulse=1+(m.fight?.07:.04)*Math.sin(t*(m.fight?.16:.07));let sc=pulse,oy=0;
 if(wi){sc*=1-Math.min(1,dk/70)*.15;oy=m.dropY||0;if(m.landed){ctx.restore();return}}if(ash&&dd>.55){ctx.globalAlpha=Math.max(0,1-(dd-.55)/.45)}
 ctx.translate(0,h*.5+oy);ctx.scale(sc*1.4,sc*1.4);
 const husk=col('#3a2616',ash?'#1e1c1a':'#4e4a44'),mid=col('#5e3e22',ash?'#2a2826':'#6a665e'),lite=col('#7e5632',ash?'#3a3632':'#7a766c');
 // husk: a rounded seed of overlapping plates
 for(const[x,y,ww,hh,cc]of[[-14,-22,28,44,husk],[-18,-16,36,32,husk],[-20,-8,40,16,husk],[-12,-20,24,40,mid],[-16,-12,32,26,mid],[-8,-18,4,34,lite],[6,-14,3,26,lite]])R(ctx,cc,x,y,ww,hh);
 // glowing veins and the core
 const glow=dk?Math.max(0,1-dd*1.6):1;if(glow>0){ctx.globalAlpha*=glow;const gg=c(g),open=.5+.5*Math.sin(t*(m.fight?.16:.07));
  for(const[x,y,l]of[[-10,-14,12],[9,-10,10],[-15,-2,9],[13,2,8],[-6,8,10],[4,10,9]])for(let i=0;i<l;i++)R(ctx,gg,x+Math.round(Math.sin(i*.8+x)*1.2),y+i,1,1);
  R(ctx,c('#1a0e08'),-7,-7,14,14);R(ctx,gg,-5,-5,10,10);R(ctx,c('#fff0c8'),-2-open*1.5,-2-open*1.5,4+open*3,4+open*3);ctx.globalAlpha=1}
 // roots trailing from its underside
 for(let k=0;k<5;k++){const x=-14+k*7,l=6+((k*7)%5);for(let i=0;i<l;i++)R(ctx,husk,x+Math.round(Math.sin(i*.6+k+t*.03)),20+i,2,1)}
 ctx.restore()}
function drawSeeker(ctx,m,c){const t=m.t,g=m.gc||'#ff9a3a',fl=Math.sin(t*.9)*3;ctx.globalAlpha=.7;R(ctx,c('#e8e0d0'),-6,-1-fl,5,3+fl*.3);R(ctx,c('#e8e0d0'),1,-1-fl,5,3+fl*.3);ctx.globalAlpha=1;
 R(ctx,c('#2a1e14'),-4,3,8,5);R(ctx,c('#3e2c1e'),2,2,4,4);R(ctx,c(g),-7,4,5,5);R(ctx,c('#fff0c8'),-6,5,2,2);R(ctx,c('#1a120c'),-9,6,2,1);R(ctx,c('#ff4a2a'),5,3,1,1);R(ctx,c('#2a1e14'),6,1,1,2)}
function drawEnforcer(ctx,m,c,w,h){const t=m.t,g=m.gc||'#ff9a3a';ctx.save();
 if(m.rise>0){const k=m.rise/50;ctx.beginPath();ctx.rect(-w,-h,w*2,h*2);ctx.clip();ctx.translate(0,Math.round(k*h))}
 const vd=c('#2e4a1e'),vm=c('#4e6a2a'),vl=c('#6e8a3a'),walk=Math.abs(m.vx)>.1?Math.sin(t*.18)*3:0;
 // legs: twisted vines
 for(const[s,ph]of[[-1,0],[1,Math.PI]]){const sw=Math.round(Math.sin(t*.18+ph)*walk*.6);for(let y=30;y<h;y+=2)R(ctx,y%4?vd:vm,s*5-2+sw*(y-30)/16+Math.round(Math.sin(y*.5)),y,4,2)}
 // body: a knot of vines studded with glowing seed pods
 R(ctx,vd,-9,12,18,20);R(ctx,vm,-7,10,14,22);R(ctx,vl,-3,12,2,18);R(ctx,vd,-11,16,3,10);R(ctx,vd,8,15,3,12);
 for(const[x,y]of[[-6,15],[3,13],[-2,22],[4,24],[-7,26]]){R(ctx,c('#3a2414'),x,y,4,4);R(ctx,c(g),x+1,y+1,2,2)}
 // head: a bulb with two glowing eyes
 R(ctx,vd,-6,0,12,12);R(ctx,vm,-5,1,10,10);R(ctx,c(g),-3,4,2,2);R(ctx,c(g),2,4,2,2);R(ctx,vd,-4,-2,2,3);R(ctx,vd,2,-3,2,4);
 // arms: a whip of vine when slashing, a root spike raised when throwing
 if(m.slash>0){const k=1-m.slash/26,a=-1.6+k*3.2,L=18+Math.sin(k*Math.PI)*12;for(let i=0;i<L;i+=2){const x=6+Math.cos(a)*i,y=16+Math.sin(a)*i+Math.sin(i*.6)*1.5;R(ctx,i%4?vm:vd,x,y,3,2)}R(ctx,c(g),6+Math.cos(a)*L-1,16+Math.sin(a)*L-1,3,3)}
 else if(m.throwT>0){R(ctx,vm,7,2,3,14);R(ctx,c('#5a3e22'),6,-8,2,12);R(ctx,c(g),6,-9,2,2)}
 else{R(ctx,vm,8,14,3,14+Math.round(walk*.3));R(ctx,c('#6a4a2a'),8,27,3,4)}
 R(ctx,vm,-11,14,3,13);ctx.restore()}
const prevMob=G.ugMob;
G.ugMob=(ctx,m,c,w,h,X)=>{if(m.type==='ug_heart'){drawHeart(ctx,m,c,w,h);return true}if(m.type==='seeker'){drawSeeker(ctx,m,c);return true}if(m.type==='enforcer'){drawEnforcer(ctx,m,c,w,h);return true}return prevMob?prevMob(ctx,m,c,w,h,X):false};
G.drawSpike=(ctx,q)=>{ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));R(ctx,'#4e3420',-8,-1,12,3);R(ctx,'#6a4a2a',-8,-1,12,1);R(ctx,'#3a2414',4,-1,3,3);R(ctx,'#2a1a0e',7,0,2,1);R(ctx,q.gc||'#ff9a3a',-4,0,2,1);ctx.restore()};
