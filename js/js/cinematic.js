// Pixlz — opening cinematic, played in the game's own engine on a small hand-built stage.
// Calm exploring → fishing → wildlife → a cave full of eyes → silence → the forge → battle → breaking through to the underworld.
import {BID,B,TS,IT,MOB,SOLID,WID,R} from './data.js';
import {World} from './world.js';
import {G,makePlayer,spawnMob,moveEnt,updateDrops} from './entities.js';
import {draw,cam,resetChunks,dayLight} from './render.js';
import {itemIcon} from './textures.js';
import {setMusic,sfx} from './music.js';
import {loadWeather} from './weather.js';
import {rodTip} from './fishing.js';

const W_=860,H_=300,S=90,LAYERS={slate:150,basalt:190,abyss:230,hell:261};
const K=k=>BID[k];
let st=null; // running state

// ---------- the stage ----------
function buildStage(){const w=new World(W_,H_,1);w.layers=LAYERS;w.seaLevel=S-30;
 const set=(x,y,id)=>{if(x>=0&&y>=0&&x<W_&&y<H_)w.fg[y*W_+x]=id},wall=(x,y,id)=>{if(x>=0&&y>=0&&x<W_&&y<H_)w.bg[y*W_+x]=id};
 for(let x=0;x<W_;x++){let s=S+Math.round(3*Math.sin(x*.07)+2*Math.sin(x*.19));if(x>=26&&x<=46){const d=Math.max(0,1-Math.abs(x-36)/10);s-=Math.round(9*Math.sqrt(d))}
  if(x>=92&&x<=116)s=S;w.surf[x]=s;w.biome[x]=x>=70&&x<150?1:2;
  for(let y=0;y<H_;y++){let id=0;if(y===s)id=w.biome[x]===1?K('prairie_grass'):K('grass');else if(y>s&&y<=s+4)id=K('dirt');else if(y>s)id=y>=H_-2?K('bedrock'):y>=LAYERS.hell?K('hellrock'):y>=LAYERS.abyss?K('abyssal_stone'):y>=LAYERS.basalt?K('basalt'):y>=LAYERS.slate?K('slate'):K('stone');
   if(id)set(x,y,id);if(y>s+2)wall(x,y,y>=LAYERS.hell?WID.hell_wall:y>=LAYERS.abyss?WID.abyssal_wall:y>=LAYERS.basalt?WID.basalt_wall:y>=LAYERS.slate?WID.slate_wall:y>s+5?WID.stone_wall:WID.dirt_wall)}}
 // hillside with ore showing for the mining shot
 for(let x=27;x<=33;x++)for(let y=w.surf[x];y<w.surf[x]+6;y++)if(y>w.surf[x])set(x,y,K('stone'));
 const hx=31,hy=w.surf[hx];set(hx,hy+1,K('iron_ore'));set(hx,hy+2,K('iron_ore'));set(hx+1,hy+1,K('coal_ore'));set(hx,hy+3,K('gold_ore'));set(hx+1,hy+3,K('copper_ore'));st.mine=[[hx,hy+1],[hx,hy+2],[hx,hy+3]];
 // pond
 for(let x=96;x<=112;x++){const d=Math.max(1,Math.round(3.4*(1-((x-104)/9)**2)));for(let k=0;k<d;k++){set(x,S+k,0);w.lq[(S+k)*W_+x]=8}set(x,S+d,K('clay'))}
 // trees and plants
 for(let x=4;x<66;x+=6+(x%3)){if(x>=24&&x<=48)continue;w.growTree(x,w.surf[x],x%2?'birch':'oak')}
 for(let x=2;x<150;x++){const s=w.surf[x];if(w.fg[(s-1)*W_+x]||w.lq[s*W_+x])continue;if(x>=92&&x<=116){if(x===94||x===114)set(x,s-1,K('tall_grass'));continue}
  if(w.biome[x]===1){set(x,s-1,(x*7)%11===0?K('flower_yellow'):K('prairie_tallgrass'))}else if((x*5)%7<3)set(x,s-1,(x*3)%13===0?K('flower_red'):K('tall_grass'))}
 // a cave tunnel for the dread shot
 const cave=(x0,x1,y0,h)=>{for(let x=x0;x<=x1;x++){const t=y0+Math.round(Math.sin(x*.3)*1.2),b=y0+h+Math.round(Math.sin(x*.21+1)*.8);for(let y=t;y<b;y++)set(x,y,0)}};
 // desert catacombs: level brick floors, sandstone vaults, hanging lanterns
 const cata=(x0,x1,fl,h,lan)=>{for(let x=x0-1;x<=x1+1;x++){for(let y=fl-h;y<fl;y++){const edge=x<x0||x>x1;set(x,y,edge?K('sandstone_bricks'):0);if(!edge)w.bg[y*W_+x]=WID.catacomb_wall}
   set(x,fl,K('sandstone_bricks'));set(x,fl+1,K('catacomb_bricks'));set(x,fl-h-1,K('sandstone_bricks'));set(x,fl-h-2,K('catacomb_bricks'))}
  for(let x=x0+3;x<=x1-3;x+=lan)set(x,fl-h+1,K('lantern'));for(let x=x0+7;x<=x1-5;x+=17)set(x,fl-1,K('skeletal_remains'))};
 cata(150,228,125,6,16);
 // a lit cavern for the battle
 cata(238,318,131,9,9);
 // the deep: a pocket in the abyss above the underworld
 for(let x=358;x<=374;x++)for(let y=251;y<257;y++)set(x,y,0);for(let x=358;x<=374;x++)set(x,257,K('abyssal_stone'));set(360,256,K('torch'));
 for(let x=330;x<=430;x++){const top=261+Math.round(Math.sin(x*.2)*1.5);for(let y=top;y<293;y++){set(x,y,0);wall(x,y,WID.hell_wall)}for(let y=284+Math.round(Math.sin(x*.13)*2);y<293;y++)w.lq[y*W_+x]=8|16}
 for(let x=358;x<=374;x++)for(let y=258;y<262;y++)set(x,y,y>=LAYERS.hell?K('hellrock'):K('abyssal_stone'));
 for(const[px,py,h]of[[345,276,8],[392,272,12],[410,279,6]])for(let y=py;y<py+h;y++){set(px,y,K('hellrock'));set(px+1,y,K('hellrock'))}
 // the opening montage: one flat road through seven biomes, each its own little set
 const R0=450,SEG=56;st.segs=[];
 [[2,'forest'],[1,'plains'],[3,'desert'],[4,'tundra'],[5,'jungle'],[6,'mountains'],[7,'swamp']].forEach(([b,name],i)=>{const x0=R0+i*SEG;st.segs.push({x0,b,name});
  const top={forest:'grass',plains:'prairie_grass',desert:'sand',tundra:'snowy_grass',jungle:'jungle_grass',mountains:'stone',swamp:'swamp_grass'}[name],sub={desert:'sandstone',tundra:'dirt',mountains:'stone',swamp:'mud'}[name]||'dirt';
  for(let x=x0;x<x0+SEG;x++){w.surf[x]=S;w.biome[x]=b;for(let y=0;y<S;y++)set(x,y,0);set(x,S,K(top));for(let y=S+1;y<=S+4;y++)set(x,y,K(sub))}
  const dec=(x,k)=>set(x,S-1,K(k));
  for(let x=x0;x<x0+SEG;x++){const j=x-x0;
   if(name==='forest'){if(j%7===2)w.growTree(x,S,j%14===2?'oak':'birch');else if(j%3===0)dec(x,j%9===0?'flower_red':'tall_grass')}
   else if(name==='plains'){if(j===20)w.growTree(x,S,'oak');else dec(x,j%8===3?'flower_yellow':'prairie_tallgrass')}
   else if(name==='desert'){if(j%9===4){for(let k=1;k<=3;k++)set(x,S-k,K('cactus'))}else if(j%9===7)dec(x,'dead_bush');else if(j%11===1)dec(x,'prickly_pear_plant')}
   else if(name==='tundra'){if(j%9===3)w.growTree(x,S,'pine')}
   else if(name==='jungle'){if(j%11===5)w.growTree(x,S,'jungle');else if(j%2===0)dec(x,'tall_grass')}
   else if(name==='mountains'){if(j%12===7)w.growTree(x,S,'pine')}
   else if(name==='swamp'){if(j%12===4)w.growTree(x,S,'mangrove');else dec(x,j%5===0?'cattail':'swamp_tallgrass')}}});
 w.computeSky();return w}

// ---------- helpers ----------
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
function mob(type,x,y,o){const m=spawnMob(type,x,y);Object.assign(m,{aggro:false},o||{});return m}
function stepMob(m,vx){m.vx=vx;m.vy=Math.min(m.vy+.4,10);if(Math.abs(vx)>.05)m.face=Math.sign(vx);m.t++;moveEnt(m,true)}
function flyMob(m,vx,vy){m.x+=vx;m.y+=vy;m.vx=vx;m.flap=1;if(Math.abs(vx)>.05)m.face=Math.sign(vx);m.t++}
function kill(m){for(let i=0;i<12;i++)G.parts.push({x:m.x+m.w/2,y:m.y+m.h/2,vx:(Math.random()-.5)*4,vy:-Math.random()*3,c:m.type==='slime'?'#5ac85a':m.type==='skeleton'?'#e8e4d8':'#6a8a4a',life:30,g:.15});sfx('mobdie');G.mobs.splice(G.mobs.indexOf(m),1)}
function hitMob(m,dir){if(!m)return;m.flash=8;m.hp-=1;m.vx=dir*5;m.vy=-3;sfx('hit');if(m.hp<=0)kill(m)}
function breakBlock(x,y){const W=G.world,id=W.get(x,y);if(!id)return;const c=B[id].tx&&B[id].tx[1]||'#888';for(let i=0;i<10;i++)G.parts.push({x:x*TS+8,y:y*TS+8,vx:(Math.random()-.5)*3,vy:-Math.random()*3,c:typeof c==='string'&&c[0]==='#'?c:'#777',life:28,g:.18});W.set(x,y,0);W.computeSky();sfx('break')}
function swing(p,len){p.useT=p.useDur=len||18}
function light(p,torch,amb){const W=G.world,z=cam.z,vw=VW()/z,vh=VH()/z;const rx=Math.floor((cam.x-vw/2)/TS)-4,ry=Math.floor((cam.y-vh/2)/TS)-4,rw=Math.ceil(vw/TS)+9,rh=Math.ceil(vh/TS)+9;
 W.computeLight(rx,ry,rw,rh,dayLight());const L=W.light,px=Math.floor((p.x+6)/TS)-rx,py=Math.floor((p.y+16)/TS)-ry;
 for(let dy=-9;dy<=9;dy++)for(let dx=-9;dx<=9;dx++){const x=px+dx,y=py+dy;if(x<0||y<0||x>=rw||y>=rh)continue;const d=Math.hypot(dx,dy);const v=Math.max(.16*(1-d/3.5),torch*(1-d/8.5));if(v>L[y*rw+x])L[y*rw+x]=v}
 if(amb){for(let i=0;i<L.length;i++)if(L[i]<amb)L[i]=amb}G._lightRegion={rx,ry,rw,rh};G._lightVer=(G._lightVer||0)+1}
let VW=()=>innerWidth,VH=()=>innerHeight;
function hold(p,k){p.inv[0]=k?{k,n:1}:null;p.sel=0}
// stand a creature on the real surface of its column
function ground(m){const W=G.world,tx=Math.floor((m.x+m.w/2)/TS);let y=0;while(y<W.h-1&&!SOLID[W.get(tx,y)]&&!(W.liq(tx,y)&15))y++;m.y=y*TS-m.h;m.vy=0;return m}
const MONTAGE_MOBS={forest:[['sparrow',10,-9,'fly'],['rabbit',14]],plains:[['rabbit',13],['crow',9,-11,'fly']],desert:[['hawk',12,-14,'fly'],['rabbit',15]],tundra:[['tundra_fox',14]],jungle:[['macaw',11,-10,'fly'],['toucan',15,-12,'fly']],mountains:[['goat',14],['eagle',9,-15,'fly']],swamp:[['crow',12,-10,'fly'],['alligator',15]]};

// ---------- the script ----------
// every shot: [start second, setup(), step(localSeconds, frame)]
const SHOTS=[
 [0,()=>{G.time=.02;setMusic('intro_calm',false,true);const p=st.p;hold(p,'iron_pickaxe');cam.z=st.z0;st.seg=-1},
  (t)=>{const p=st.p;const si=Math.min(st.segs.length-1,t<2.2?0:1+Math.floor((t-2.2)/1.25));
   if(si!==st.seg){st.seg=si;const s=st.segs[si];G.mobs.length=0;p.x=(s.x0+20)*TS;p.y=S*TS-40;if(si)st.dip=1;st.amb=[];
    for(const[k,dx,dy,fl]of MONTAGE_MOBS[s.name]){const m=mob(k,(s.x0+14+dx)*TS,(S+(dy||-3))*TS,fl?{st:'fly'}:{});if(!fl)ground(m);m.face=-1;st.amb.push([m,!!fl])}}
   G.time=.03+t*.008;p.vx=1.5;p.face=1;p.x+=1.5;p.y=S*TS-40;
   for(const[m,fl]of st.amb){if(fl)flyMob(m,-.9,Math.sin(st.f*.05+m.x*.01)*.35);else if(m.type==='alligator')stepMob(m,-.25);else stepMob(m,(st.f%50)<22?-1.2:0)}
   cam.x=p.x+70;cam.y=S*TS-70}],
 [10,()=>{G.mobs.length=0;const p=st.p;p.x=27*TS+2;p.y=(G.world.surf[27]-3)*TS;groundPlayer(p);p.face=1;p.vx=0;hold(p,'iron_pickaxe');st.broke=0},
  (t,f)=>{const p=st.p;groundPlayer(p);if(f%28===0&&st.broke<st.mine.length&&t>.5){swing(p,20);sfx('dig')}if(t>1.6+st.broke*1.4&&st.broke<st.mine.length){const[x,y]=st.mine[st.broke++];breakBlock(x,y);G.drops.push({k:G.world.get(x,y)?'stone':['iron_ore','iron_ore','gold_ore'][st.broke-1],n:1,x:x*TS+4,y:y*TS+4,vx:-.8,vy:-2.5,age:0,ground:false})}
   cam.x=p.x+40;cam.y=p.y-6;cam.z=st.z0*(1.1+t*.02)}],
 [16,()=>{G.drops.length=0;G.mobs.length=0;cam.z=st.z0;const p=st.p;p.x=93*TS-2;p.y=(S-3)*TS;groundPlayer(p);p.face=1;hold(p,'fishing_rod');
   st.fish=mob('bass',103*TS,(S+1)*TS+6,{size:1.2});st.fish2=mob('bluegill',108*TS,(S+2)*TS,{size:.9});const tip=rodTip(p);p.fishing={st:'fly',x:tip.x,y:tip.y,vx:3.4,vy:-2.6,t:0};sfx('cast')},
  (t,f)=>{const p=st.p,F=p.fishing,fi=st.fish;groundPlayer(p);fi.t++;st.fish2.t++;st.fish2.x+=Math.sin(f*.03)*.5;
   if(F&&F.st==='fly'){F.vy+=.25;F.x+=F.vx;F.y+=F.vy;if(F.y>=S*TS+3){F.st='wait';F.y=S*TS+3;sfx('plop')}}
   if(F&&F.st==='wait'){F.bob=Math.sin(f*.08);const a=f*.05;fi.x+=((F.x+Math.cos(a)*18-fi.w/2)-fi.x)*.05;fi.y+=((F.y+10+Math.abs(Math.sin(a))*6)-fi.y)*.05;fi.face=Math.cos(a+1.6)>0?1:-1;if(t>3.2){F.st='reel';sfx('splash')}}
   // reeling: the fish thrashes but stays under the surface, dragged sideways toward the bank
   if(F&&F.st==='reel'){if(f%5===0)sfx('reel');fi.x-=.75+Math.sin(f*.3)*.4;const surf=S*TS+5;fi.y+=((surf+Math.abs(Math.sin(f*.21))*5)-fi.y)*.08;fi.face=-1;F.x=fi.x+fi.w/2;F.y=fi.y+fi.h/2;if(f%4===0)G.parts.push({x:F.x+Math.random()*6,y:S*TS+1,vx:(Math.random()-.5)*1.2,vy:-.8-Math.random(),c:'rgba(190,220,255,.85)',life:14,g:.12});
    if(fi.x<96.4*TS){p.fishing=null;fi.x=96*TS;fi.y=S*TS-6;fi.vy=-5;fi.vx=-1.15;fi.landed=1;sfx('splash');for(let i=0;i<8;i++)G.parts.push({x:96*TS+8,y:S*TS,vx:(Math.random()-.5)*2,vy:-Math.random()*2.5,c:'rgba(190,220,255,.85)',life:20,g:.15})}}
   if(!p.fishing&&fi.landed){fi.vy=Math.min(fi.vy+.4,10);if(fi.ground&&fi.t%24===0){fi.vy=-2.6;fi.vx=fi.x>94.6*TS?-.9:(Math.random()-.5)*1.2;fi.face=fi.vx>0?1:-1}fi.vx*=.92;moveEnt(fi,false);if(fi.x>95.2*TS){fi.x=95.2*TS;fi.vx=-Math.abs(fi.vx)}}
   cam.x=p.x+100;cam.y=p.y+10}],
 [23,()=>{G.mobs.length=0;const p=st.p;p.x=120*TS;p.y=(G.world.surf[120]-3)*TS;groundPlayer(p);p.face=1;hold(p,null);p.fishing=null;
   const gy=x=>(G.world.surf[x]-3)*TS;st.herd=[mob('buffalo',128*TS,gy(128)-8),mob('buffalo',133*TS,gy(133)-8),mob('buffalo',138*TS,gy(138)-8)];st.herd.forEach((b,i)=>{b.face=-1;b.t=i*90});
   st.deer=mob('deer',144*TS,gy(144));st.deer.male=true;st.deer.face=-1;st.fox=mob('red_fox',121*TS,gy(121));st.rb=mob('rabbit',126*TS,gy(126));st.hawk=mob('hawk',112*TS,(S-16)*TS,{st:'fly'});for(const m of[...st.herd,st.deer,st.fox,st.rb])ground(m)},
  (t,f)=>{const p=st.p;groundPlayer(p);for(const b of st.herd){b.eat=(b.t%260)<140;stepMob(b,b.eat?0:-.25)}st.deer.eat=t<4;stepMob(st.deer,t<4?0:2.6);stepMob(st.rb,t>1?2.2:0);stepMob(st.fox,t>1.4?2.3:0);flyMob(st.hawk,1.1,Math.sin(f*.03)*.3);
   cam.x=118*TS+t*28;cam.y=p.y-20}],
 [30,()=>{G.mobs.length=0;setMusic('intro_dread',false,true);const p=st.p;p.x=152*TS;p.y=125*TS-40;p.face=1;hold(p,'torch');G.time=.25;cam.z=st.z0;
   st.z1=mob('zombie',184*TS,119*TS);st.s1=mob('skeleton',188*TS,119*TS);st.sp=mob('spider',181*TS,119*TS);st.ms=mob('missing',197*TS,119*TS,{state:'pace'});st.ms.face=-1},
  (t,f)=>{const p=st.p;if(t<4){p.x+=.9;p.vx=.9}else{p.vx=0}groundFrom(p,119);
   const near=(m,v,stop)=>stepMob(m,(m.x-p.x)>stop*TS?v:0);near(st.z1,t>3?-.5:0,4.5);near(st.s1,t>4.5?-.5:0,7);near(st.sp,t>5?-.75:0,3.5);near(st.ms,t>6?-.35:0,11);
   if(t>8.5&&!st.scr){st.scr=1;sfx('scream')}if(t>10.4&&!st.cut){st.cut=1;setMusic('none',false,true)}
   const z=st.z0*(1+ease((t-5)/5)*.45);cam.z=z;cam.x=p.x+60*(1-ease((t-5)/5)*.6);cam.y=p.y+10}],
 [42,()=>{G.mobs.length=0;setMusic('intro_forge',false,true);st.forge=0},(t)=>{}],
 [49,()=>{setMusic('intro_action',false,true);const p=st.p;p.x=262*TS;p.y=131*TS-40;p.face=1;hold(p,'iron_sword');cam.z=st.z0;
   st.foes=[mob('zombie',276*TS,131*TS-40,{hp:2}),mob('zombie',281*TS,131*TS-40,{hp:2}),mob('slime',286*TS,131*TS-16,{hp:1}),mob('skeleton',292*TS,131*TS-40,{hp:2})];st.next=0},
  (t,f)=>{const p=st.p;p.y=131*TS-40;if(t<5.5){const near=st.foes.filter(m=>G.mobs.includes(m)).sort((a,b)=>a.x-b.x)[0];if(near){const gap=near.x-(p.x+p.w);if(gap>16){p.x+=1.8;}if(f%22===0&&gap<26){swing(p,16);sfx('swing')}if(p.useT===8&&gap<30)hitMob(near,1)}}
   for(const m of st.foes)if(G.mobs.includes(m)){if(m.flash>0){m.flash--;m.vx*=.85;m.vy=Math.min(m.vy+.4,10);m.t++;moveEnt(m,true)}else stepMob(m,st.gun?(m.x-p.x>5*TS?-.45:0):-.9)}
   if(t>=5.5&&!st.gun){st.gun=1;st.dip=1;hold(p,'flintlock');p.x=286*TS;G.mobs.length=0;st.foes=[mob('zombie',296*TS,131*TS-40,{hp:1}),mob('skeleton',300*TS,131*TS-40,{hp:1})];st.shots=[6.6,8.3]}
   if(st.gun&&!st.blun&&st.shots.length&&t>=st.shots[0]){st.shots.shift();const tgt=st.foes.find(m=>G.mobs.includes(m));if(tgt)fire(p,tgt,'flintlock')}
   if(t>=9.4&&!st.blun){st.blun=1;st.dip=1;hold(p,'blunderbuss');p.x=286*TS;G.mobs.length=0;st.foes=[mob('zombie',295*TS,131*TS-40,{hp:1}),mob('zombie',297*TS,131*TS-40,{hp:1}),mob('slime',299*TS,131*TS-16,{hp:1})];st.bt=10.9}
   if(st.blun&&st.bt&&t>=st.bt){st.bt=0;const tg=st.foes.filter(m=>G.mobs.includes(m));for(const m of tg)fire(p,m,'blunderbuss',true);sfx('gun',1.3)}
   if(st.gun){const tg=st.foes.find(m=>G.mobs.includes(m));G.mouseW=tg?{x:tg.x+tg.w/2,y:tg.y+16}:{x:p.x+200,y:p.y+16}}
   if(p.recoilT>0)p.recoilT--;const alive=st.foes.filter(m=>G.mobs.includes(m));const fx=st.gun&&alive.length?alive.reduce((a,m)=>a+m.x,0)/alive.length:p.x+140;const want=st.gun?(p.x+fx)/2+10:p.x+70;cam.x+=(want-cam.x)*(st.gun?.2:1);cam.y=p.y}],
 [62,()=>{G.mobs.length=0;G.proj.length=0;setMusic('intro_finale',false,true);const p=st.p;p.x=364*TS;p.y=257*TS-40;p.face=1;hold(p,'mythril_pickaxe');cam.z=st.z0*1.2;st.dig=0;st.shaft=[[367,257],[367,258],[367,259],[367,260]]},
  (t,f)=>{const p=st.p;p.y=257*TS-40;G.mouseW={x:367*TS+8,y:(258+st.dig)*TS};
   if(st.dig<st.shaft.length){if(f%24===0){swing(p,20);sfx('dig')}if(t>1+st.dig*1.3){const[x,y]=st.shaft[st.dig++];breakBlock(x,y);if(st.dig===st.shaft.length){sfx('rumble');G.shake=8;st.reveal=t;for(let i=0;i<30;i++)G.parts.push({x:367*TS+8,y:262*TS,vx:(Math.random()-.5)*3,vy:-Math.random()*4,c:i%2?'#ff8a2a':'#ffd060',life:50,g:.08})}}}
   const r=st.reveal?ease((t-st.reveal-.4)/3.5):0;cam.x=p.x+30+r*40+(st.menu?Math.sin(st.f*.004)*14:0);cam.y=p.y+r*370+(st.menu?Math.sin(st.f*.003)*6:0);cam.z=st.z0*(1.2-r*.25);if(G.shake>0)G.shake*=.94;
   if(st.reveal&&f%3===0)for(let i=0;i<2;i++)G.parts.push({x:cam.x+(Math.random()-.5)*900,y:286*TS-Math.random()*20,vx:(Math.random()-.5)*.3,vy:-.4-Math.random()*.6,c:Math.random()<.5?'#ff8a2a':'#ffc050',life:120+Math.random()*80,g:-.002});
   if(st.reveal&&t>st.reveal+4.2&&!st.menu)toMenu()}]];
const END=1e9;const LAST=SHOTS[SHOTS.length-1][0];
// the intro ends by becoming the title screen's backdrop: the underworld stays alive behind the menu
function toMenu(){st.menu=true;for(const ev of['keydown','mousedown','touchstart'])removeEventListener(ev,st.skip,true);const d=st.done;st.done=null;d&&d()}
// skipping jumps to the last block breaking and the pan down
function skipToEnd(){const k=SHOTS.length-1;st.shot=k;st.t0=Math.round(LAST*60);SHOTS[k][1]();for(let i=0;i<3;i++){const[x,y]=st.shaft[i];G.world.set(x,y,0)}G.world.computeSky();st.dig=3;st.f=st.t0+Math.round(4.6*60);G.parts.length=0;G.drops.length=0;st.sf=1}
export const introRunning=()=>!!st;
function groundFrom(p,y0){const W=G.world,tx=Math.floor((p.x+6)/TS);let y=y0;while(y<W.h-1&&!SOLID[W.get(tx,y)])y++;p.y=y*TS-40}
function groundPlayer(p){const W=G.world;const tx=Math.floor((p.x+6)/TS);let y=0;while(y<W.h-1&&!(SOLID[W.get(tx,y)]))y++;p.y=y*TS-40}
function fire(p,m,gun,spread){p.recoilT=10;if(!spread)sfx('gun',1);const sx=p.x+p.w/2+p.face*26,sy=p.y+14;for(let i=0;i<8;i++)G.parts.push({x:sx,y:sy,vx:p.face*(1+Math.random()*2),vy:(Math.random()-.5),c:'rgba(210,210,210,.6)',life:40,g:-.01,smoke:1,s:3,max:40});
 G.parts.push({x:sx,y:sy,vx:0,vy:0,c:'#fff2a0',life:4,g:0,s:6,flash:1});G.proj.push({t:'ball',x:sx,y:sy,vx:p.face*14,vy:(m.y+m.h/2-sy)/((m.x-sx)/(p.face*14)||1),life:30,cine:m})}
function stepProj(){for(let i=G.proj.length-1;i>=0;i--){const q=G.proj[i];if(!q.cine)continue;q.x+=q.vx;q.y+=q.vy;const m=q.cine;if(--q.life<=0||(G.mobs.includes(m)&&q.x>m.x&&q.x<m.x+m.w+10)){if(G.mobs.includes(m)){m.hp=0;m.flash=6;kill(m)}G.proj.splice(i,1)}}}

// ---------- overlays: crafting montage, title, letterbox, fades ----------
const FORGE=[[['iron_ingot','iron_ingot','stick'],'iron_sword'],[['iron_ingot','planks','flint'],'flintlock'],[['iron_ingot','iron_ingot','iron_ingot','stick','stick'],'iron_pickaxe']];
// the forge montage: three slow crafts, then faster and faster through dozens more until it's a blur
let FSEQ=null;
function forgeSeq(){if(FSEQ)return FSEQ;const seen=new Set(FORGE.map(f=>f[1])),more=[];
 for(const r of R){const it=IT[r.out];if(!it||seen.has(r.out)||!['tool','gun','armor','equip','boomerang','throw'].includes(it.type))continue;seen.add(r.out);
  const ins=[];for(const[k,n]of Object.entries(r.inp)){if(k==='WATER'||!IT[k])continue;for(let j=0;j<Math.min(n,3);j++)ins.push(k)}more.push([ins.slice(0,6),r.out,it.tier||0])}
 more.sort((x,y)=>x[2]-y[2]||(x[1]<y[1]?-1:1));for(let i=more.length-1;i>0;i--){const j=Math.floor((Math.sin(i*91.7)*.5+.5)*(i+1));[more[i],more[j]]=[more[j],more[i]]}
 const list=[...FORGE,...more],start=[],dur=[];let t=0,d=1.4;
 for(let i=0;i<list.length&&t<7;i++){start.push(t);dur.push(d);t+=d;d=i<2?d*.8:Math.max(.05,d*.75)}
 return FSEQ={list:list.slice(0,start.length),start,dur}}
function forgeAt(t){const F=forgeSeq();let i=0;while(i+1<F.start.length&&F.start[i+1]<=t)i++;return{i,lt:t-F.start[i],D:F.dur[i],item:F.list[i]}}
function drawForge(ctx,w,h,t){ctx.fillStyle='#07060b';ctx.fillRect(0,0,w,h);const cx=w/2,cy=h/2,u=Math.min(w,h)/9;ctx.imageSmoothingEnabled=false;
 const sp=Math.min(1,t/6.5),g=ctx.createRadialGradient(cx,cy,0,cx,cy,u*(4+sp*3));g.addColorStop(0,`rgba(255,150,60,${.16+sp*.22})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 const{lt,D,item,i}=forgeAt(t);if(!item)return;const[ins,out]=item,c=Math.min(.9,D*.42),k=ease(Math.min(1,lt/c));
 // at speed, the last few results streak past behind the current one
 if(D<.3){const F=forgeSeq();for(let j=1;j<=6&&i-j>=0;j++){ctx.globalAlpha=.22-j*.03;const o=F.list[i-j][1];ctx.drawImage(itemIcon(o),cx-u*.9-j*u*.55,cy-u*.9+Math.sin(j)*u*.2,u*1.8,u*1.8)}ctx.globalAlpha=1}
 ins.forEach((it,j)=>{const a=j/ins.length*Math.PI*2-Math.PI/2,r=u*3.2*(1-k);if(k<1){ctx.globalAlpha=1-k*.6;ctx.drawImage(itemIcon(it),cx+Math.cos(a)*r-u*.5,cy+Math.sin(a)*r-u*.5,u,u)}});ctx.globalAlpha=1;
 if(lt>=c){const q=lt-c,s=1+Math.max(0,Math.min(.35,D*.25)-q)*1.6;ctx.drawImage(itemIcon(out),cx-u*s*.9,cy-u*s*.9,u*s*1.8,u*s*1.8);if(D>.5&&q<.25){ctx.fillStyle=`rgba(255,240,200,${(.25-q)*3})`;ctx.fillRect(0,0,w,h)}
  ctx.fillStyle='#e8e0f8';ctx.font=`${Math.round(u*.32)}px "Pixelify Sans",monospace`;ctx.textAlign='center';ctx.globalAlpha=Math.min(1,q*3+(D<.3?1:0));ctx.fillText(IT[out].n,cx,cy+u*1.6);ctx.globalAlpha=1}
 if(t>6.6){ctx.fillStyle=`rgba(255,245,225,${Math.min(1,(t-6.6)/.4)})`;ctx.fillRect(0,0,w,h)}}
function drawTitle(ctx,w,h,a){ctx.globalAlpha=a;ctx.textAlign='center';const s=Math.round(Math.min(w,h)/6);ctx.font=`700 ${s}px "Pixelify Sans",monospace`;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText('PIXLZ',w/2+5,h*.42+5);
 const g=ctx.createLinearGradient(0,h*.42-s,0,h*.42);g.addColorStop(0,'#ffe9a8');g.addColorStop(1,'#ff8a3a');ctx.fillStyle=g;ctx.fillText('PIXLZ',w/2,h*.42);ctx.font=`${Math.round(s*.18)}px "Pixelify Sans",monospace`;ctx.fillStyle='#f4ecff';ctx.fillText('Dig Deep. Build High.',w/2,h*.42+s*.42);ctx.globalAlpha=1}

// ---------- run ----------
export function playIntro(ctx,getSize,onDone){if(st)endIntro(true);const[vw,vh]=getSize();VW=()=>getSize()[0];VH=()=>getSize()[1];
 st={f:0,shot:-1,done:onDone,ctx,z0:Math.max(1.5,Math.round(vw/1000*2)/2+.5),getSize};loadWeather({type:0,timer:999999,dir:1});
 G.noBars=true;G.world=buildStage();G.player=makePlayer(10*TS,(S-4)*TS);st.p=G.player;G.mobs=[];G.drops=[];G.proj=[];G.parts=[];G.msgs=[];G.tick=0;G.combatT=0;G.stats={kills:0};G.shake=0;resetChunks();
 const skip=e=>{if(st&&st.f>20&&!st.menu){e.preventDefault();if(st.f/60<LAST+4.5)skipToEnd()}};st.skip=skip;addEventListener('keydown',skip,true);addEventListener('mousedown',skip,true);addEventListener('touchstart',skip,true);
 let last=performance.now(),acc=0;const loop=now=>{if(!st)return;acc+=Math.min(100,now-last);last=now;while(acc>=1000/60&&st){acc-=1000/60;tick()}if(st){render();st.raf=requestAnimationFrame(loop)}};st.raf=requestAnimationFrame(loop)}
function tick(){const T=st.f/60;let k=0;for(let i=0;i<SHOTS.length;i++)if(T>=SHOTS[i][0])k=i;if(k!==st.shot){st.shot=k;st.t0=st.f;st.cut=st.scr=0;SHOTS[k][1]()}
 const p=st.p;if(p.useT>0)p.useT--;G.tick++;st.f++;p.ground=true;p.climb=false;const wx0=p.x;SHOTS[k][2]((st.f-st.t0)/60,st.f-st.t0);if(Math.abs(p.x-wx0)>.2&&Math.abs(p.x-wx0)<6){p.vx=p.x-wx0;p.walk+=Math.abs(p.vx)*.11}else if(Math.abs(p.x-wx0)<=.2)p.vx=0;stepProj();updateDrops();for(const m of G.mobs)if(m.flash>0&&!st.foes)m.flash--;
 if(T>=42&&T<49){const{i,lt,D}=forgeAt(T-42);if(lt>=Math.min(.9,D*.42)&&st.forgeHit!==i){st.forgeHit=i;if(D>.3||i%2===0)sfx('craft');if(D>.5)sfx('craft2')}}
 if(st.f%2===0)light(p,p.inv[0]&&p.inv[0].k==='torch'?1:0,st.reveal&&st.shot===SHOTS.length-1?Math.min(.42,(T-LAST-st.reveal)*.12):(T>=30&&T<42?.1:T>=49&&T<62?.3:0));if(T>=END)endIntro()}
function render(){const ctx=st.ctx,[w,h]=st.getSize(),dpr=Math.min(2,devicePixelRatio||1),T=st.f/60,k=st.shot;
 const forge=T>=42&&T<49;if(!forge){cam.sx=G.shake?(Math.random()-.5)*G.shake:0;cam.sy=G.shake?(Math.random()-.5)*G.shake:0;try{draw(ctx,w,h,dpr,null,true)}catch(e){console.error(e)}}
 ctx.setTransform(dpr,0,0,dpr,0,0);if(forge)drawForge(ctx,w,h,T-42);
 // fades between shots, the black pause, and the final fade
 let fade=0;for(const s of SHOTS){const d=T-s[0];if(d>=0&&d<.5)fade=Math.max(fade,1-d/.5)}if(T<1.2)fade=Math.max(fade,1-T/1.2);if(T>=40.4&&T<42)fade=1;if(st.dip>0){fade=Math.max(fade,st.dip);st.dip-=.12}if(T>END-2)fade=Math.max(fade,(T-(END-2))/2);
 if(st.sf>0){fade=Math.max(fade,st.sf);st.sf-=.035}
 if(fade>0){ctx.fillStyle=`rgba(0,0,0,${Math.min(1,fade)})`;ctx.fillRect(0,0,w,h)}
 if(st.menu){st.mb=Math.min(1,(st.mb||0)+.02);ctx.fillStyle=`rgba(6,4,10,${.18*st.mb})`;ctx.fillRect(0,0,w,h);return}
 const bar=Math.round(h*.085);ctx.fillStyle='#000';ctx.fillRect(0,0,w,bar);ctx.fillRect(0,h-bar,w,bar);
 ctx.globalAlpha=Math.min(1,Math.max(0,(T-1)/1))*.7;ctx.fillStyle='#cfc6e8';ctx.font='13px "Pixelify Sans",monospace';ctx.textAlign='right';ctx.fillText('Press any key to skip',w-18,h-bar/2+4);ctx.globalAlpha=1}
export function endIntro(silent){if(!st)return;const done=silent?null:st.done;cancelAnimationFrame(st.raf);removeEventListener('keydown',st.skip,true);removeEventListener('mousedown',st.skip,true);removeEventListener('touchstart',st.skip,true);
 st=null;G.noBars=false;G.world=null;G.player=null;G.mobs=[];G.drops=[];G.proj=[];G.parts=[];G.mouseW=null;cam.sx=cam.sy=0;resetChunks();done&&done()}
