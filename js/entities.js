// Pixlz — player, mobs, drops, projectiles, particles, combat
import {B,BID,IT,MOB,SOLID,PLAT,TS,HAND,WL,WID,LOOT,UGVAR,UGFLAV} from './data.js';
import {LAVA,SLUSH} from './world.js';
import {clamp,hash2} from './util.js';
import {sfx} from './music.js';
const isCold=b=>b===4||b===6,covered=(tx,ty)=>{const W=G.world;for(let y=ty-1;y>=Math.max(0,ty-14);y--){const id=W.get(tx,y);if(SOLID[id]||B[id].leaf)return true}return false};
export const G={shotId:0,shotHits:new Map(),world:null,player:null,mobs:[],drops:[],proj:[],parts:[],time:.08,tick:0,msgs:[],combatT:0,openChest:null,stats:{kills:0}};
export function msg(t,c){G.msgs.push({t,c:c||'#fff',life:240});if(G.msgs.length>6)G.msgs.shift()}

// ---------- collision ----------
export function hitSolid(x,y,w,h){const W=G.world,a=Math.floor(x/TS),b=Math.floor((x+w-.01)/TS),c=Math.floor(y/TS),d=Math.floor((y+h-.01)/TS);for(let ty=c;ty<=d;ty++)for(let tx=a;tx<=b;tx++)if(SOLID[W.get(tx,ty)])return true;return false}
// mobs treat a fence and the column of air above it as a wall, so they can't hop or climb over; players and drops don't
function fenceBar(x,y,w,h){const W=G.world,a=Math.floor(x/TS),b=Math.floor((x+w-.01)/TS),c=Math.floor(y/TS),d=Math.floor((y+h-.01)/TS)+48;
 for(let tx=a;tx<=b;tx++)for(let ty=c;ty<=d;ty++){const id=W.get(tx,ty);if(id===BID.fence)return true;if(ty>Math.floor((y+h-.01)/TS)&&SOLID[id])break}return false}
// animals look before they leap: a calm one stops at the edge of a big drop and turns back,
// but one running from a player sometimes doesn't look and goes over
function ledgeAhead(e,W){const dir=Math.sign(e.vx),fx=Math.floor((dir>0?e.x+e.w+e.vx+1:e.x+e.vx-1)/TS),fy=Math.floor((e.y+e.h+1)/TS);
 if(SOLID[W.get(fx,fy)]||PLAT[W.get(fx,fy)])return false;// still ground ahead
 for(let k=0;k<=3;k++){const id=W.get(fx,fy+k),l=W.liq(fx,fy+k);if(SOLID[id]||PLAT[id]||(l&15))return false}return true}
function fleeing(e){if(e.scared>0||e.fear>0||e.spook>0||e.panic>0||e.flee)return true;if(!e.d.passive||Math.abs(e.vx)<(e.d.spd||1)*.8)return false;
 for(const q of[G.player,...(G.remotes||[])]){if(!q||q.dead)continue;const dx=(e.x+e.w/2)-(q.x+6);if(Math.abs(dx)<6*TS&&Math.abs(e.y-q.y)<4*TS&&Math.sign(dx)===Math.sign(e.vx))return true}return false}
function lookBeforeLeap(e,W){if(!e.d||!e.d.animal||!e.ground||Math.abs(e.vx)<.05||e.carried||e.d.ai==='bird'||e.d.fish)return;if(!ledgeAhead(e,W)){e.edgeRoll=0;return}
 if(e.tame&&G.player&&G.player.y>e.y+2*TS)return;// a pet will hop down after you
 if(fleeing(e)){if(!e.edgeRoll)e.edgeRoll=Math.random()<.3?2:1;if(e.edgeRoll===2)return}// in its panic it doesn't see the hole
 e.vx=0;e.wd=-Math.sign(e.wd||0)||e.wd;if(e.shelter)e.shelter=-e.shelter;e.edgeT=(e.edgeT||0)+1}
export function moveEnt(e,step){const W=G.world;e.hitWall=false;const hit0=e.d?(x,y,w,h)=>hitSolid(x,y,w,h)||fenceBar(x,y,w,h):hitSolid,SH=G.ships&&G.ships.length,hit=SH?(x,y,w,h)=>hit0(x,y,w,h)||G.shipHit(x,y,w,h):hit0;
 if(e.d){if(e.callT>0){e.callT--;if(e.ground)e.vx=0}lookBeforeLeap(e,W)}
 if(e.vx){let nx=e.x+e.vx;if(hit(nx,e.y,e.w,e.h)){
   if(step&&e.ground&&!hit(nx,e.y-TS,e.w,e.h)&&!hit(e.x,e.y-TS,e.w,e.h)){const ny=Math.floor((e.y+e.h-TS)/TS)*TS-e.h+ (0);e.so=(e.so||0)+(e.y-ny);e.y=ny;e.x=nx}
   else{if(SH&&!hit0(nx,e.y,e.w,e.h)){let lo=0,hi=1;for(let k=0;k<6;k++){const m=(lo+hi)/2;if(hit(e.x+e.vx*m,e.y,e.w,e.h))hi=m;else lo=m}e.x+=e.vx*lo}else if(e.vx>0)e.x=Math.floor((nx+e.w)/TS)*TS-e.w-.01;else e.x=(Math.floor(nx/TS)+1)*TS+.01;e.vx=0;e.hitWall=true}}else e.x=nx}
 e.ground=false;let ny=e.y+e.vy;
 if(e.vy>=0){const f0=e.y+e.h,f1=ny+e.h,ra=Math.ceil(f0/TS-.001),rb=Math.floor(f1/TS),a=Math.floor(e.x/TS),c=Math.floor((e.x+e.w-.01)/TS);let land=null;
  for(let r=ra;r<=rb&&land===null;r++)for(let tx=a;tx<=c;tx++){const id=W.get(tx,r);if(SOLID[id]||(PLAT[id]&&!(e.drop>0)&&f0<=r*TS+.5)){land=r;break}}
  // a ship's deck counts as ground too
  const sl=SH?G.shipLand(e,f0,f1):null;
  if(sl&&(land===null||sl.y<land*TS)){if(e.vy>4.5)e.landVy=e.vy;e.y=sl.y-e.h;e.vy=0;e.ground=true;e.onShip=sl.s}
  else if(land!==null){if(e.vy>4.5)e.landVy=e.vy;e.y=land*TS-e.h;e.vy=0;e.ground=true;e.onShip=null}else{e.y=ny;if(e.onShip&&(e.x+e.w<e.onShip.x||e.x>e.onShip.x+e.onShip.w*TS||e.y>e.onShip.y+e.onShip.h*TS))e.onShip=null}}
 else{if(hitSolid(e.x,ny,e.w,e.y-ny+.01)||(SH&&G.shipHit(e.x,ny,e.w,e.y-ny+.01))){ny=(Math.floor(ny/TS)+1)*TS+.01;e.vy=0}e.y=ny}}
function liquidAt(x,y){return G.world.liq(Math.floor(x/TS),Math.floor(y/TS))}

// ---------- inventory ----------
// 40 slots, plus two more rows while a backpack is worn
export const invCap=p=>p.armor&&p.armor[3]&&p.armor[3].k==='backpack'?60:40;
export const packBusy=p=>!!(p.armor[3]&&p.armor[3].k==='backpack'&&p.inv.slice(40).some(Boolean));
export function addItem(p,k,n,ex){const st=IT[k]?IT[k].stack:999,cap=p.inv?Math.min(p.inv.length,p.armor?invCap(p):p.inv.length):0;
 if(ex){for(let i=0;i<cap&&n>0;i++){if(!p.inv[i]){const m=Math.min(n,st);p.inv[i]=Object.assign({k,n:m},ex);n-=m}}return n}
 for(let i=0;i<cap&&n>0;i++){const s=p.inv[i];if(s&&s.k===k&&s.n<st&&!exOf(s)){const m=Math.min(n,st-s.n);s.n+=m;n-=m}}
 for(let i=0;i<cap&&n>0;i++){if(!p.inv[i]){const m=Math.min(n,st);p.inv[i]={k,n:m};n-=m}}return n}
export function countItem(p,k){let c=0;if(k==='LOGS'){for(const s of p.inv)if(s&&s.k.endsWith('_log'))c+=s.n;return c}if(k==='oak_planks'){for(const s of p.inv)if(s&&s.k==='planks')c+=s.n;return c}if(k==='planks'){for(const s of p.inv)if(s&&IT[s.k]&&IT[s.k].plank)c+=s.n;return c}if(k==='WATER'){for(const s of p.inv)if(s&&IT[s.k]&&IT[s.k].water&&!IT[s.k].salt)c+=s.n;return c}if(k==='SALTWATER'){for(const s of p.inv)if(s&&IT[s.k]&&IT[s.k].salt)c+=s.n;return c}for(const s of p.inv)if(s&&s.k===k)c+=s.n;return c}
export function hasCleanWater(p,lists){return(lists||[p.inv]).some(L=>L.some(s=>s&&IT[s.k]&&IT[s.k].water&&IT[s.k].mat!=='lead'))}
// crafting draws from several slot lists at once: your inventory first, then nearby chests
export function countIn(lists,k){let c=0;for(const L of lists)c+=countItem({inv:L},k);return c}
export function removeIn(lists,k,n){for(const L of lists){if(n<=0)break;const have=countItem({inv:L},k),m=Math.min(have,n);if(m>0){removeItem({inv:L},k,m);n-=m}}}
export function removeItem(p,k,n){if(k==='LOGS'){for(let i=0;i<p.inv.length&&n>0;i++){const s=p.inv[i];if(s&&s.k.endsWith('_log')){const m=Math.min(n,s.n);s.n-=m;n-=m;if(!s.n)p.inv[i]=null}}return}if(k==='oak_planks')k='planks#';if(k==='planks#'){for(let i=0;i<p.inv.length&&n>0;i++){const s=p.inv[i];if(s&&s.k==='planks'){const m=Math.min(n,s.n);s.n-=m;n-=m;if(!s.n)p.inv[i]=null}}return}if(k==='planks'){for(let i=0;i<p.inv.length&&n>0;i++){const s=p.inv[i];if(s&&IT[s.k]&&IT[s.k].plank){const m=Math.min(n,s.n);s.n-=m;n-=m;if(!s.n)p.inv[i]=null}}return}if(k==='WATER'){for(const clean of[true,false])for(let i=0;i<p.inv.length&&n>0;i++){const s=p.inv[i],it=s&&IT[s.k];if(it&&it.water&&!it.salt&&(it.mat!=='lead')===clean){p.inv[i]={k:it.mat+'_bucket',n:1};n--}}return}
 if(k==='SALTWATER'){for(let i=0;i<p.inv.length&&n>0;i++){const s=p.inv[i],it=s&&IT[s.k];if(it&&it.salt){p.inv[i]=it.mat==='wooden'?null:{k:it.mat+'_bucket',n:1};n--}}return}for(let i=p.inv.length-1;i>=0&&n>0;i--){const s=p.inv[i];if(s&&s.k===k){const m=Math.min(n,s.n);s.n-=m;n-=m;if(!s.n)p.inv[i]=null}}}
export function hasSpace(p,k){const st=IT[k]?IT[k].stack:999;return p.inv.some(s=>!s||(s.k===k&&s.n<st))}

// ---------- player ----------
export function makePlayer(x,y){const p={x,y,w:12,h:40,vx:0,vy:0,ground:false,face:1,hp:100,maxHp:100,food:100,water:100,air:600,inv:new Array(60).fill(null),armor:[null,null,null,null,null],chuteCD:0,bandCD:0,sel:0,
 spawn:{x,y},inv0:0,useT:0,useDur:1,swingHit:new Set(),mine:{x:-1,y:-1,p:0},fallStart:y,walk:0,inWater:false,headWater:false,climb:false,drop:0,placeCD:0,regenT:0,potionCD:0,dead:0,so:0,bowCD:0,lastHurt:-9999,vision:0};
 addItem(p,'wooden_pickaxe',1);addItem(p,'wooden_axe',1);addItem(p,'wooden_sword',1);addItem(p,'torch',8);return p}
export function defense(p){let d=0;for(const a of p.armor)if(a&&IT[a.k])d+=IT[a.k].def||0;return d}
export function hurtPlayer(d,from){if(G._tgt){if(G._tgt.d){const t=G._tgt;if(t.inv0>0)return;t.inv0=45;hurtMob(t,d,from&&from.x!=null?Math.sign(t.x-from.x)*2.5:0,'mob');if(t.dead&&t.tame)msg(`Your ${t.d.n.toLowerCase()} was killed!`,'#ff8a7a');return}G.netHurt(d,from);return}const p=G.player;if(p.inv0>0||p.dead||p.noclip)return;
 // a raised shield turns away hits coming from the direction it faces
 if(p.blocking&&from&&from.x!=null){const sx=from.w?from.x+from.w/2:from.x,sy=from.h?from.y+from.h/2:from.y,a=Math.atan2(sy-(p.y+16),sx-(p.x+p.w/2)),da=Math.abs(((a-p.blockA)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI);
  if(da<1.15){const sh=IT[p.armor[3].k];sfx('block');const bx=p.x+p.w/2+Math.cos(p.blockA)*12,by=p.y+16+Math.sin(p.blockA)*12;for(let i=0;i<6;i++)G.parts.push({x:bx,y:by,vx:(Math.random()-.5)*2.5,vy:-Math.random()*2,c:i%2?'#fff4c0':sh.col,life:14,g:.15});
   // projectiles glance off any shield; other hits are softened, and knock you back less, the better the metal
   if(from.t&&!from.d){G.parts.push({x:bx,y:by,vx:-Math.cos(p.blockA)*3,vy:-2,c:'#e8e0d0',life:18,g:.2});return}
   d=Math.max(0,d*(1-sh.block));p.blockKB={t:G.tick,s:1-sh.block};if(d<1){p.inv0=20;return}}}const def=defense(p);d=Math.max(1,Math.round(d*100/(100+def*5)));p.hp-=d;p.inv0=40;p.lastHurt=G.tick;if(from&&from.d)from.hitPlayerT=G.tick;if(from&&(from.d||from.t))G.combatT=480;
 if(from){p.vx=Math.sign(p.x-from.x||1)*3.5;p.vy=-3.5}sfx('hurt');addText(p.x+6,p.y-6,'-'+d,'#ff6060');for(let i=0;i<6;i++)part(p.x+6,p.y+16,'#b02828',3);if(p.hp<=0)killPlayer()}
// ---------- crawling (C toggles) ----------
export function setCrawl(p,on){if(!!p.crawl===on||p.dead)return false;const cx=p.x+p.w/2,by=p.y+p.h,nw=on?34:12,nh=on?12:40;let nx=cx-nw/2,ny=by-nh;
 if(hitSolid(nx,ny,nw,nh)){let ok=false;outer:for(const dy of[0,-2,-4])for(const d of[0,4,-4,8,-8,12,-12,16,-16,22,-22]){if(!hitSolid(nx+d,ny+dy,nw,nh)){nx+=d;ny+=dy;ok=true;break outer}}if(!ok){msg(on?'No room to lie down here':'Not enough room to stand up','#ffb070');return false}}
 p.fallStart+=ny-p.y;p.x=nx;p.y=ny;p.w=nw;p.h=nh;p.crawl=on;p.climb=false;sfx(on?'stomp':'jump');return true}
// ---------- cold exposure ----------
// exposure (seconds) needed for each stage: cold, freezing, hypothermic
export const COLD_T=[30,120,240],COLD_NAMES=['','Cold','Freezing','Hypothermic'];
export function coldStage(p){const e=(p.fx&&p.fx.cold)||0;return e>=COLD_T[2]?3:e>=COLD_T[1]?2:e>=COLD_T[0]?1:0}
function warmShelter(p){const W=G.world,sx=Math.floor((p.x+p.w/2)/TS),sy=Math.floor((p.y+p.h-4)/TS),seen=new Set(),heatSeen=new Set(),q=[[sx,sy]];let open=0,heat=0;
 while(q.length){const[x,y]=q.pop(),i=y*W.w+x;if(seen.has(i))continue;seen.add(i);if(seen.size>260)return false;if(x<1||y<1||x>=W.w-1||y>=W.h-1)return false;
  if(y<W.skyH[x]||(y>=W.skyZ&&y<W.skyH2[x])){if(++open>3)return false}
  for(const[dx,dy]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,j=Y*W.w+X;const nb=W.get(X,Y);if(!heatSeen.has(j)){heatSeen.add(j);if(nb===BID.furnace||nb===BID.forge)heat+=(W.fuel&&W.fuel.get(j)>0)?3:.5;else if(B[nb].light>=.8)heat+=1}
   if(!dx&&!dy)continue;if(seen.has(j))continue;if(SOLID[nb])continue;q.push([X,Y])}}
 // a lit furnace and a few torches keep a room properly warm; a single torch only takes the edge off
 return Math.min(1,heat/4)}
// ---------- temperature: cold and heat ----------
// the air around you: below zero is cold, above is hot. It depends on the biome, the season, the time of day and the
// weather on the surface; underground it grows colder with depth, freezing in the abyss; in the underworld it's the
// lava that matters, hotter the closer you are
export const HEAT_NAMES=['','Hot','Fatigued','Overheating'];
export function heatStage(p){const e=(p.fx&&p.fx.heat)||0;return e>=COLD_T[2]?3:e>=COLD_T[1]?2:e>=COLD_T[0]?1:0}
const sw=n=>G.sw?G.sw(n):(n==='spring'?1:0);
export function ambientTemp(p){const W=G.world,tx=Math.floor((p.x+p.w/2)/TS),ty=Math.floor((p.y+p.h/2)/TS),b=W.biome[Math.max(0,Math.min(W.w-1,tx))],z=zoneAt(tx,ty),night=isNight();
 const L=W.layers||{};let T=0,cap=3,exposed=false,snow=0;
 if(z==='surface'||z==='sky'){exposed=true;const wSp=sw('spring'),wSu=sw('summer'),wFa=sw('fall'),wWi=sw('winter');
  if(W.obio){T=night?-.2:.3*wSu}
  else if(b===3){// desert: hot days, hotter summers; winter nights freeze
   T=night?-2.2*wWi:(1.4+1.4*wSu+.3*wSp-.4*wWi);}
  else if(b===6){T=-1.2-1.4*wWi+.6*wSu;if(night)T-=.5}
  else if(b===4){T=-1.4*wWi-1.1*wFa-.3*wSp;if(night)T-=.5*(wWi+wFa+wSp)}
  else if(b===1||b===2||b===7){T=1.1*wSu-1.6*wWi-.3*wFa;if(night)T=T>0?T*.3:T-.4*(wWi+wFa);cap=T>0?1:3}
  else if(b===5){T=.6+.5*wSu;if(night)T*=.2;cap=1}
  else{T=.4*wSu-1*wWi;if(night)T-=.3}
  // falling snow, if nothing's over your head
  const wx=G.wx;if(wx&&wx.type>0&&wx.p>.1&&G.snowyAt&&G.snowyAt(b)){let cov=false;for(let y=ty-1;y>=Math.max(0,ty-14);y--){const id=W.get(tx,y);if(SOLID[id]||B[id].leaf){cov=true;break}}if(!cov){snow=wx.p*2;T-=snow}}
  // shade takes the edge off the heat, and indoors (a roof overhead and a wall behind you) it's gone
  if(T>0){let cov=false;for(let y=ty-1;y>=Math.max(0,ty-10);y--){const id=W.get(tx,y);if(SOLID[id]||B[id].leaf){cov=true;break}}if(cov)T=W.wall(tx,ty)?Math.min(T,0):T*.55}}
 else if(L.hell&&ty>=L.hell){// the underworld: the lava's heat
  let best=99;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){if(W.liq(tx+dx,ty+dy)&16){const d=Math.hypot(dx,dy);if(d<best)best=d}}T=.6+(best<99?Math.max(0,3.4-best*.45):0)}
 else if(L.slate&&ty>=L.basalt){T=ty>=L.abyss?-1.9:-.6}
 // ice cools the air around it: packed ice far more than plain ice
 if(T>0){let c=0;for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const id=W.get(tx+dx,ty+dy);if(id===BID.packed_ice)c+=1.3;else if(id===BID.ice)c+=.45}if(c)T=Math.max(-.2,T-Math.min(2.8,c))}
 return{T,cap,exposed,snow,b,z}}
export function updateCold(p){const W=G.world;p.fx=p.fx||{};const fx=p.fx;fx.cold=fx.cold||0;fx.heat=fx.heat||0;
 const A=p.dead?{T:0,cap:3,exposed:false,snow:0}:ambientTemp(p);let T=A.T,snow=A.snow;if(G.freezeBuckets&&!p.dead)G.freezeBuckets(p,A);
 // warmth around you: a campfire, or a sealed room with torches and a lit furnace
 let ins=0;for(const a of p.armor)if(a&&IT[a.k]&&IT[a.k].warmth)ins+=IT[a.k].warmth;
 const fh=T<0&&G.campfireHeat?G.campfireHeat(p):0;const shelter=T<0&&(fx.cold>0||T<0)&&fh<1?warmShelter(p):0;
 if(fh>=1||shelter>=1){T=Math.max(T,0);p.warm=true;fx.cold=Math.max(0,fx.cold-8)}else{p.warm=false;if(fh>0)T+=1.5;if(shelter>0)T+=shelter*1.5}
 // water cools you right down; fire resistance shrugs the heat off
 if(p.inWater&&T>0)T=-.2;if(fx.fireres>0&&T>0)T=0;
 // cold: insulation counts against it
 let eff=T<0?Math.max(0,-T-ins):0,rate=eff*(1+snow*.5);
 const allow=eff>=2.5?3:eff>=1.25?2:eff>0?1:0,cap=allow===3?COLD_T[2]+60:allow===2?COLD_T[2]-1:allow===1?COLD_T[1]-1:0;
 if(rate>0&&fx.cold<cap)fx.cold=Math.min(cap,fx.cold+rate);else if(fx.cold>cap)fx.cold=Math.max(cap,fx.cold-(T<0?2:4));
 // heat: warm clothes make it worse; some places can only ever make you Hot
 let cool=0;for(const a of p.armor)if(a&&IT[a.k]&&IT[a.k].cool)cool++;
 let heff=T>0?Math.max(.05,T+ins*.25-cool*.45):0;const hallow=Math.min(A.cap,cool>=3?1:3,heff>=2.5?3:heff>=1.25?2:heff>0?1:0),hcap=hallow===3?COLD_T[2]+60:hallow===2?COLD_T[2]-1:hallow===1?COLD_T[1]-1:0;
 if(heff>0&&fx.heat<hcap)fx.heat=Math.min(hcap,fx.heat+heff*.8);else if(fx.heat>hcap)fx.heat=Math.max(hcap,fx.heat-(p.inWater?12:T>0?2:4));
 const st=coldStage(p);if(st!==(p.coldSt||0)){if(st>(p.coldSt||0))msg(['','You feel cold','You are freezing! Find shelter or warmer clothes','Hypothermia! Get warm or you will freeze'][st],['','#b8d8f8','#8ab8f0','#6a9aff'][st]);else if(st===0)msg('You warm up','#ffd090');p.coldSt=st}
 const hs=heatStage(p);if(hs!==(p.heatSt||0)){if(hs>(p.heatSt||0))msg(['','You feel hot','You are fatigued by the heat. Find shade, or drink','You are overheating! Get out of the heat and drink water'][hs],['','#ffd080','#ffa850','#ff6a3a'][hs]);else if(hs===0)msg('You cool off','#bfe0ff');p.heatSt=hs}
 p.coldSpd=[1,.95,.85,.65][st]*[1,.94,.84,.72][hs]*(p.water<=0?.78:1);
 if(st===3){p.hypoT=(p.hypoT||0)+1;if(p.hypoT%4===0)hurtPlayer(2,null)}
 if(st>=1)G.parts.push({x:p.x+p.w/2+p.face*5,y:p.y+(p.crawl?4:8),vx:p.face*.3,vy:-.2,c:'rgba(235,245,255,.7)',life:30,g:0,smoke:1,s:2,max:30});
 if(hs>=2&&G.tick%14===0)G.parts.push({x:p.x+Math.random()*p.w,y:p.y+8,vx:0,vy:.8,c:'rgba(160,210,255,.8)',life:20,g:.1})}
// ---------- thirst ----------
// it drains a little faster than hunger, much faster in the heat, and faster still out in a sandstorm. At zero you're
// Dehydrated: slower, and slowly losing health until you drink
function thirstTick(p,hs){if(p.water==null)p.water=100;if(p.dead||p.noclip)return;let r=[1,1.25,1.7,2.6][hs];
 const W=G.world,wx=G.wx;if(wx&&wx.sand>.3){const tx=Math.floor((p.x+6)/TS),ty=Math.floor((p.y+20)/TS);if(zoneAt(tx,ty)==='surface'){let cov=false;for(let y=ty-1;y>=Math.max(0,ty-10);y--){const id=W.get(tx,y);if(SOLID[id]){cov=true;break}}if(!cov)r*=1+.6*wx.sand}}
 const before=p.water;p.water=Math.max(0,p.water-r/1500);
 if(before>20&&p.water<=20)msg('You\'re getting thirsty','#9ad0ff');
 if(before>0&&p.water<=0)msg('You are dehydrated! Drink water before it\'s too late','#6aaaff');
 if(p.water<=0&&G.tick%300===0)hurtPlayer(2,null)}
// drinking: a third of the meter from a waterskin, the whole meter from a bucket; it cools you down too
export function drink(p,amt,salty){if(salty){p.water=Math.max(0,p.water-15);msg('Salt water! It only makes you thirstier','#9ad0ff');sfx('splash');return}
 const was=p.water<=0;p.water=Math.min(100,p.water+amt);if(p.fx)p.fx.heat=Math.max(0,(p.fx.heat||0)-amt*1.6);sfx('drink');addText(p.x+6,p.y-6,'+'+Math.round(amt)+' water','#8ad0ff');if(was)msg('You feel refreshed','#bfe8ff')}
export function killPlayer(text){const p=G.player;p.hp=0;p.dead=180;p.chute=null;msg(text||'You were knocked out. Respawning...','#ff7070')}
export function respawn(){const p=G.player,W=G.world,here=W&&W.dim==='ocean'?'ocean':'overworld';let goTo=null;const b=p.spawnBed;
 // your bed may be aboard a ship, in this world, or in the other one; with no bed, dying at sea sends you home to the overworld
 if(b&&b.ship){const q=G.shipBedPos&&G.shipBedPos(b);if(q)p.spawn=q;else if(here==='ocean')goTo='overworld';else{p.spawnBed=null;p.spawn={...W.spawn};msg('Your ship is not in this world, so you woke at the world spawn','#ffb070')}}
 else if(b&&(b.dim||'overworld')!==here)goTo=b.dim||'overworld';
 else if(b&&W&&W.get(b.x,b.y)!==BID.bed){p.spawnBed=null;p.spawn={...W.spawn};msg('Your bed was missing, so you woke at the world spawn','#ffb070');if(here==='ocean')goTo='overworld'}
 else if(!b&&here==='ocean')goTo='overworld';
 p.crawl=false;p.w=12;p.h=40;if(p.fx)p.fx.cold=0;p.x=p.spawn.x;p.y=p.spawn.y;p.vx=p.vy=0;p.hp=p.maxHp;p.food=Math.max(p.food,60);p.water=Math.max(p.water==null?100:p.water,60);p.air=600;p.dead=0;p.inv0=120;p.fallStart=p.y;p.chute=null;p.atHelm=null;p.onShip=null;p.ship=null;
 if(goTo&&G.respawnIn)G.respawnIn(goTo)}
const reach=5.5*TS;
export function inReach(p,tx,ty){const cx=p.x+p.w/2,cy=p.y+p.h/2;return Math.hypot(tx*TS+8-cx,ty*TS+8-cy)<=reach}
function _kb(p){if(p.blockKB&&G.tick-p.blockKB.t<=1){p.vx*=p.blockKB.s;if(p.vy<0)p.vy*=p.blockKB.s}p.blockKB=null}
export function updatePlayer(input){_kb(G.player);const p=G.player,W=G.world;if(p.dead){if(--p.dead<=0)respawn();p.riding=null;if(p.mount)dismount(p);return}
 if(p.riding&&G.rideStep&&G.rideStep(p,input))return;
 if(p.mount&&rideGoat(p,input))return;
 if(p.atHelm){if(p.dead||!(G.ships||[]).includes(p.atHelm))p.atHelm=null;else{p.ground=true;playerTail(p,p.x+p.w/2);return}}
 const k=input.keys,left=k.KeyA,right=k.KeyD,down=k.KeyS;let up=k.KeyW||k.Space;
 if(G.tick%60===0)updateCold(p);
 const cx=p.x+p.w/2;const lb=liquidAt(cx,p.y+p.h-4),lm=liquidAt(cx,p.y+p.h/2),lh=liquidAt(cx,p.y+6);
 p.inWater=!!((lm&15)&&!(lm&LAVA))||!!((lb&15)>3&&!(lb&LAVA))||!!((((lb|lm)&LAVA))&&p.fx&&p.fx.fireres>0);p.headWater=!!((lh&15)>4&&!(lh&LAVA));const inLava=((lb|lm)&LAVA)&&((lb|lm)&15);
 const midT=W.get(Math.floor(cx/TS),Math.floor((p.y+p.h/2)/TS));const onRope=B[midT].climb||(G.shipCell&&B[G.shipCell(cx,p.y+p.h/2)].climb);
 if(p.crawl&&!p.inWater)up=false;
 if(onRope&&(up||down)&&!p.crawl)p.climb=true;if(!onRope||p.crawl)p.climb=false;
  if(p.noclip)p.fly=true;
 if(p.fly){// playtest flight: no gravity, no fall damage, still bumps into blocks
  const fs=k.ShiftLeft||k.ShiftRight?7:4,dx=(right?1:0)-(left?1:0),dy=(down?1:0)-(up?1:0);p.vx+=(dx*fs-p.vx)*.25;p.vy+=(dy*fs-p.vy)*.25;if(dx)p.face=dx;
  p.fallStart=p.y;p.climb=false;if(p.noclip){p.x=clamp(p.x+p.vx,0,W.w*TS-p.w);p.y=clamp(p.y+p.vy,0,W.h*TS-p.h)}else moveEnt(p,false);p.ground=false;if(G.mouseW&&p.useT>0)p.face=G.mouseW.x>=p.x+p.w/2?1:-1;playerTail(p,p.x+p.w/2);return}
 // on a rope you only shuffle sideways, so it takes a deliberate push to step off
 const spd=(p.climb?.75:p.crawl?1.05:p.inWater?1.5:2.7)*(p.coldSpd||1)*(p.blocking?.65:1),acc=p.climb?.12:p.ground?.45:.3;const dir=(right?1:0)-(left?1:0);
 if(dir){p.vx+=dir*acc;p.vx=clamp(p.vx,-spd,spd);p.face=dir}else p.vx*=p.climb?.5:p.ground?.7:.92;const hs=p.inv[p.sel];if(hs&&IT[hs.k]&&(IT[hs.k].tool==='bow'||IT[hs.k].type==='gun')&&G.mouseW)p.face=G.mouseW.x>=p.x+p.w/2?1:-1;else if(p.useT>0&&G.mouseW)p.face=G.mouseW.x>=p.x+p.w/2?1:-1;
 if(Math.abs(p.vx)<.05)p.vx=0;
 if(p.climb){p.vy=up?-2.2:down?2.2:0;p.fallStart=p.y}
 else if(p.inWater){const wt=[p.inv[p.sel],p.armor[4]].some(q=>q&&q.k==='dive_weight');p.vy+=wt?.34:.14;if(up)p.vy=Math.max(p.vy-(wt?.5:.45),wt?-1.4:-2.6);p.vy=Math.min(p.vy,wt?5.5:2.2);p.fallStart=p.y}
 else{p.vy+=.4;if(up&&p.ground&&input.jump){p.vy=-7.3;sfx('jump')}if(!up&&p.vy<-2.5)p.vy+=.5;p.vy=Math.min(p.vy,12)}
 gear(p,input);
 if(input.dropTap&&p.ground){p.drop=12}if(p.drop>0)p.drop--;
 if(G.ugMove)G.ugMove(p);
 const wasGround=p.ground;moveEnt(p,true);p.so*=.6;
 {const sp=spikesUnder(p);if(sp){p.vx*=.55;if(p.landVy>4)hurtPlayer(Math.round(10+p.landVy*3),null);else if(G.tick%30===0)hurtPlayer(6,null)}}
 if(p.landVy){trample(p);p.landVy=0}
 if(p.ground&&!wasGround){const fell=(p.y-p.fallStart)/TS;if(fell>18&&!p.inWater){const d=Math.round((fell-18)*7);hurtPlayer(d,null);msg('Ouch, long fall','#ffb070')}}
 if(p.ground||p.vy<0)p.fallStart=p.ground?p.y:Math.min(p.fallStart,p.y);if(p.vy<0)p.fallStart=p.y;
 p.x=clamp(p.x,2*TS,(W.w-3)*TS);if(p.y>W.h*TS){p.y=0}
 p.walk+=Math.abs(p.vx)*.25;
 if(p.inv0>0)p.inv0--;
 // breath, lava
 const AM=G.airMax?G.airMax(p):600;if(p.headWater){p.air--;if(p.air<=0){p.air=0;if(G.tick%40===0)hurtPlayer(10,null)}}else p.air=Math.min(AM,p.air+Math.max(4,AM/150));if(p.air>AM)p.air=AM;
 if(inLava&&G.tick%20===0&&!(p.fx&&p.fx.fireres>0)){hurtPlayer(22,null);for(let i=0;i<5;i++)part(cx,p.y+p.h,'#ff9a2a',2)}
 // hunger & regen
 p.fx=p.fx||{};const fx=p.fx;if(fx.nourish>0)fx.nourish--;{const hs=heatStage(p),cs=(fx.cold>=COLD_T[1]?1.6:1)*[1,1.15,1.4,1.4][hs];if(G.tick%Math.round((fx.nourish>0?6000:2400)/cs)===0)p.food=Math.max(0,p.food-1);thirstTick(p,hs)}
 if(fx.poison>0){fx.poison--;if(fx.poison%30===0&&p.hp>1&&!p.noclip){p.hp-=1;p.lastHurt=G.tick}if(fx.poison%9===0)G.parts.push({x:p.x+Math.random()*p.w,y:p.y+8+Math.random()*30,vx:0,vy:-.4,c:'#8ad040',life:25,g:0})}
 if(p.food<=0){if(G.tick%240===0)hurtPlayer(4,null)}
 else{const st=coldStage(p),iv=Math.round((p.food>70?40:90)*[1,1.5,2.5,0][st]);if(iv&&p.hp<p.maxHp&&G.tick-p.lastHurt>300&&p.food>25&&p.water>15&&G.tick%iv===0)p.hp=Math.min(p.maxHp,p.hp+1)}
 if(p.fx&&p.fx.fireres>0){p.fx.fireres--;if(p.fx.fireres%12===0)G.parts.push({x:p.x+Math.random()*p.w,y:p.y+12+Math.random()*26,vx:0,vy:-.4,c:Math.random()<.5?'#ff9a3a':'#ffd060',life:22,g:0})}
 if(p.regenT>0){p.regenT--;if(p.regenT%10===0&&p.hp<p.maxHp)p.hp=Math.min(p.maxHp,p.hp+1);if(p.regenT%8===0)G.parts.push({x:p.x+Math.random()*p.w,y:p.y+10+Math.random()*28,vx:0,vy:-.5,c:Math.random()<.5?'#f08ac0':'#9af0a8',life:30,g:0})}
 playerTail(p,cx)}
// timers, guns and picking things up: run every tick, flying or not
function playerTail(p,cx){
 {const mh=100+((G.stats&&G.stats.hearts)||0)*20;if(p.maxHp!==mh)p.maxHp=mh}
 if(p.potionCD>0)p.potionCD--;if(p.hornCD>0)p.hornCD--;updateGun(p);if(p.recoilT>0)p.recoilT--;if(p.bowCD>0)p.bowCD--;if(p.placeCD>0)p.placeCD--;
 // pick up drops
 for(let i=G.drops.length-1;i>=0;i--){const d=G.drops[i];if(d.age<30)continue;const dx=cx-d.x,dy=p.y+p.h/2-d.y,dist=Math.hypot(dx,dy);
  if(dist<56&&hasSpace(p,d.k)){d.vx+=dx/dist*.6;d.vy+=dy/dist*.6;d.magnet=1}
  if(d.net){if(dist<14&&(!d.req||G.tick-d.req>60)){d.req=G.tick;G.net.send({t:'pick',id:d.nid})}continue}
  if(dist<14){const left=addItem(p,d.k,d.n,d.ex);if(left<d.n){sfx('pickup');}if(left<=0)G.drops.splice(i,1);else d.n=left}}}
// ---------- using items ----------
export function selItem(p){return p.inv[p.sel]}
export function startUse(p,mouseW){const s=selItem(p);const it=s?IT[s.k]:null;p.face=mouseW.x>=p.x+p.w/2?1:-1;
 if(it&&it.type==='tool'&&it.tool==='bow')return useBow(p,it,mouseW);
 if(it&&(it.type==='food'||it.type==='potion'||it.type==='essence'))return consume(p,s,it);
 if(it&&it.type==='milk')return drinkMilk(p,s,it);
 if(it&&it.type==='heart'){if(p.useT>0)return;G.stats.hearts=(G.stats.hearts||0)+1;p.maxHp=100+G.stats.hearts*20;p.hp=Math.min(p.maxHp,p.hp+20);use1(p,s);p.useT=30;p.useDur=30;sfx('essence');msg(`Your heart swells: ${p.maxHp} max health`,'#ff9ad8');for(let i=0;i<14;i++)G.parts.push({x:p.x+Math.random()*p.w,y:p.y+10+Math.random()*28,vx:0,vy:-.6,c:i%2?'#ff6ad8':'#ffd0f0',life:30,g:0});return}
 if(it&&it.type==='horn')return blowHorn(p);
 if(it&&it.type==='bandage')return bandage(p,s,it);
 if(it&&it.type==='gun')return useGun(p,s,it);
 if(it&&it.type==='throw')return throwBomb(p,s,mouseW);
 if(it&&it.type==='grapple')return G.ugGrapple&&G.ugGrapple(p,it,mouseW);
 if(it&&it.type==='boomerang'){if(G.proj.some(q=>q.t==='boomerang'))return;const sx=p.x+p.w/2,sy=p.y+14,a=Math.atan2(mouseW.y-sy,mouseW.x-sx);G.proj.push({t:'boomerang',x:sx,y:sy,vx:Math.cos(a)*7.5,vy:Math.sin(a)*7.5,dmg:it.dmg,out:32,life:400,hit:new Set(),spin:0});sfx('cast');p.useT=12;p.useDur=12;return}
 if(p.useT>0)return;const dur=it&&it.tool==='sword'?it.swing:it&&it.type==='tool'?Math.round(20/Math.sqrt(it.spd||1)):18;p.useT=dur;p.useDur=dur;p.swingHit.clear();sfx('swing')}
function bandage(p,s,it){if(p.useT>0)return;if(p.bandCD>0){msg('Still tending the last wound','#ccc');return}if(p.hp>=p.maxHp){msg('No wounds to bandage','#ccc');return}
 p.hp=Math.min(p.maxHp,p.hp+it.heal);p.bandCD=240;s.n--;if(!s.n)p.inv[p.sel]=null;p.useT=30;p.useDur=30;sfx('craft');addText(p.x+6,p.y-6,'+'+it.heal,'#70ff90')}
// equipment: the parachute, plus small timers for worn gear
function gear(p,input){if(p.chuteCD>0)p.chuteCD--;if(p.bandCD>0)p.bandCD--;
 // bandages in the off-hand are used on their own when health runs low
 {const o=p.armor[4];if(o&&o.k==='bandage'&&!p.dead&&p.hp<p.maxHp*.4&&!(p.bandCD>0)){const h=IT.bandage.heal;p.hp=Math.min(p.maxHp,p.hp+h);p.bandCD=240;o.n--;if(!o.n)p.armor[4]=null;sfx('craft');addText(p.x+6,p.y-6,'+'+h,'#70ff90');msg('You tie on a bandage','#70ff90')}}
 const F=G.chuteFade||(G.chuteFade=[]);for(let i=F.length-1;i>=0;i--){const f=F[i];f.x+=f.vx;f.y+=f.vy;f.vx*=.99;f.tilt+=f.spin;f.a-=.011;if(f.a<=0)F.splice(i,1)}
 const eq=p.armor[3],has=eq&&eq.k==='parachute';
 if(p.chute){if(!has||p.ground||p.inWater||p.climb){dropChute(p,false);return}
  if(input.space){dropChute(p,true);sfx('snap');p.fallStart=p.y;return}
  p.chute.t++;p.vy-=.4;p.vy+=(1.4-p.vy)*.12;p.fallStart=p.y;return}
 if(input.space&&has&&!p.ground&&!p.inWater&&!p.climb&&p.vy>.5){if(p.chuteCD>0){msg(`Parachute is still being repacked (${Math.ceil(p.chuteCD/60)}s)`,'#ccc');return}
  p.chute={t:0};p.chuteCD=7200;sfx('cast');msg('Parachute open: Space again to cut it loose','#e8e0c8')}}
function dropChute(p,cut){const t=p.chute?p.chute.t:20;p.chute=null;(G.chuteFade||(G.chuteFade=[])).push({x:p.x+p.w/2,y:p.y-26,vx:p.vx*.4+(cut?0:-.25*p.face),vy:cut?-1.1:-.35,a:1,tilt:0,spin:(cut?.012:-.006)*(p.face||1),t})}
// goat milk: settles a poisoned stomach, mends a little and fills you up; from a lead bucket it does the opposite
function drinkMilk(p,s,it){if(p.useT>0)return;p.fx=p.fx||{};const i=p.inv.indexOf(s);
 if(it.mat==='lead'){p.fx.poison=Math.max(p.fx.poison||0,1200);msg('The milk tastes of metal... the lead has poisoned you','#8ad040')}
 else{const was=p.fx.poison>0;p.fx.poison=0;p.food=Math.min(100,p.food+30);p.hp=Math.min(p.maxHp,p.hp+15);addText(p.x+6,p.y-6,'+30 food','#ffd070');msg(was?'The milk settles your stomach: the poison is gone':'Fresh goat milk','#f4f2ec')}
 if(i>=0)p.inv[i]={k:it.mat+'_bucket',n:1};p.useT=24;p.useDur=24;sfx('eat')}
function consume(p,s,it){if(p.useT>0)return;if(it.type==='essence'){p.vision=p.vision||0;if(p.vision>=10){msg('Your eyes cannot adapt any further','#c8c0e8');return}p.vision++;msg(p.vision>=10?'The darkness holds nothing from you now (sight 10/10)':`The dark feels thinner... (sight ${p.vision}/10)`,'#c8c0e8');for(let i=0;i<14;i++)part(p.x+6,p.y+10,'#c8c0e8',3,40);s.n--;if(!s.n)p.inv[p.sel]=null;p.useT=24;p.useDur=24;sfx('essence');return}
 if(it.type==='potion'&&it.fireRes){p.fx=p.fx||{};p.fx.fireres=Math.max(p.fx.fireres||0,it.fireRes);s.n--;if(!s.n)p.inv[p.sel]=null;p.useT=20;p.useDur=20;sfx('eat');msg('Fire resistance for 2 minutes: lava and fireballs can\'t hurt you','#ffa040');return}
 if(it.type==='potion'){if(p.potionCD>0){msg('Potion sickness: wait a moment','#ffb070');return}if(p.hp>=p.maxHp)return;p.hp=Math.min(p.maxHp,p.hp+it.heal);p.potionCD=1800;addText(p.x+6,p.y-6,'+'+it.heal,'#70ff90');if(it.regen){p.regenT=it.regen;msg('Regeneration','#f08ac0')}}
 else{if(p.food>=100&&p.hp>=p.maxHp&&!it.nourish){if(!(G.tick-(G.fullMsgT||-99)<40))msg('You are full','#ccc');G.fullMsgT=G.tick;p.useT=12;return}p.food=Math.min(100,p.food+it.food);p.hp=Math.min(p.maxHp,p.hp+it.heal);addText(p.x+6,p.y-6,'+'+it.food+' food','#ffd070');p.fx=p.fx||{};
  if(it.lumi){const had=p.fx.lumi>0;p.fx.lumi=Math.max(p.fx.lumi||0,it.lumi);msg(had?'The glow in your eyes is renewed':'Your eyes drink in the glow: you see further in the dark for a while','#ffb050')}
  if(it.nourish){p.fx.nourish=Math.max(p.fx.nourish||0,it.nourish);msg(`Nourished for ${Math.round(it.nourish/3600)} minutes`,'#ffd070')}
  if(it.poison){p.fx.poison=Math.max(p.fx.poison||0,it.poison);msg('That tasted metallic... you feel sick','#9ad040')}
  if(it.bowl){s.n--;if(!s.n)p.inv[p.sel]=null;const left=addItem(p,'wooden_bowl',1);if(left)dropItem(p.x+6,p.y+10,'wooden_bowl',1);p.useT=20;p.useDur=20;sfx('eat');return}}
 s.n--;if(!s.n)p.inv[p.sel]=null;p.useT=20;p.useDur=20;sfx('eat')}
function blowHorn(p){if(p.useT>0)return;if(p.hornCD>0){if(G.tick%30===0)msg(`The horn needs a moment (${Math.ceil(p.hornCD/60)}s)`,'#ccc');return}p.hornCD=1200;p.useT=40;p.useDur=40;sfx('horn');let n=0;
 for(const m of G.mobs){if(m.type!=='wolf'||m.dead)continue;if(Math.hypot(m.x-p.x,m.y-p.y)<32*TS){m.scared=900;n++}}msg(n?`The horn echoes, and ${n} wol${n>1?'ves':'f'} flee${n>1?'':'s'}`:'The horn echoes across the land','#f0e0b0')}
// ---------- black-powder guns ----------
function useGun(p,s,it){if(it.hyper){if(p.hyperCD>0)return;fireGun(p,s,it);p.hyperCD=it.rate;return}if(p.gun||p.useT>0)return;
 if(s.loaded){if(it.delay){p.gun={mode:'fire',t:it.delay,slot:p.sel};sfx('pan');const sh=shoulderPos(p);for(let i=0;i<4;i++)part(sh.x+p.face*4,sh.y-2,'#ffd040',1.5,10)}else fireGun(p,s,it)}
 else startReloadGun(p,s,it)}
export function startReloadGun(p,s,it){if(p.gun||s.loaded)return;if(countItem(p,'black_powder')<1||countItem(p,it.ammo)<1){msg(`Needs 1 Black Powder and 1 ${IT[it.ammo].n} to load`,'#ffb070');return}p.gun={mode:'reload',t:it.reload,T:it.reload,slot:p.sel};sfx('reload')}
function shoulderPos(p){return{x:p.x+p.w/2+p.face*1,y:p.y+13}}
function fireGun(p,s,it){const sh=shoulderPos(p),m=G.mouseW||{x:sh.x+p.face*100,y:sh.y};const a=Math.atan2(m.y-sh.y,m.x-sh.x);const mx=sh.x+Math.cos(a)*24,my=sh.y+Math.sin(a)*24;const shot=++G.shotId;
 for(let i=0;i<it.pel;i++){const aa=a+(Math.random()-.5)*it.spread*2,sp=it.spd*(it.pel>1?.85+Math.random()*.3:1);G.proj.push({t:'ball',x:sh.x,y:sh.y,x0:sh.x,y0:sh.y,vx:Math.cos(aa)*sp,vy:Math.sin(aa)*sp,dmg:it.dmg,life:it.life,friendly:1,g:.03,shot,gun:it.k,pel:it.pel})}
 s.loaded=false;p.vx-=Math.cos(a)*it.recoil;G.shake=Math.max(G.shake||0,it.hyper?2:it.pel>1?9:it.ranged?6:4);p.recoilT=8;
 for(let i=0;i<(it.pel>1?18:11);i++)G.parts.push({x:mx+Math.cos(a)*i*1.2,y:my+Math.sin(a)*i*1.2,vx:Math.cos(a)*(.4+Math.random()*1.4)+(Math.random()-.5)*.8,vy:Math.sin(a)*(.4+Math.random()*1.4)-.25-Math.random()*.4,c:'#cfcac2',life:60+Math.random()*50,max:110,smoke:1,s:3+Math.random()*3,g:-.004});
 for(let i=0;i<6;i++)part(mx,my,i%2?'#ffe070':'#ff8a2a',3,8);G.parts.push({x:mx,y:my,vx:0,vy:0,c:'#fff3b0',life:4,flash:1,s:10});
 sfx('gun',it.boom)}
function updateGun(p){if(p.hyperCD>0)p.hyperCD--;const g=p.gun;if(!g)return;const s=p.inv[g.slot];const it=s&&IT[s.k];if(p.sel!==g.slot||!it||it.type!=='gun'){p.gun=null;return}
 if(g.mode==='fire'){if(G.tick%3===0){const sh=shoulderPos(p);G.parts.push({x:sh.x+p.face*5,y:sh.y-3,vx:(Math.random()-.5)*.3,vy:-.4,c:'#bdb8b0',life:30,max:30,smoke:1,s:2,g:0})}if(--g.t<=0){p.gun=null;fireGun(p,s,it)}}
 else{g.t--;if(g.t%28===14)sfx('ramrod');if(g.t<=0){p.gun=null;if(countItem(p,'black_powder')>=1&&countItem(p,it.ammo)>=1){removeItem(p,'black_powder',1);removeItem(p,it.ammo,1);s.loaded=true;sfx('cock')}}}}
// ---------- farming ----------
const TILLABLE=new Set([BID.grass,BID.dirt,BID.snowy_grass,BID.jungle_grass,BID.mud,BID.prairie_grass,BID.swamp_grass]);
function till(p,tx,ty){const W=G.world;let id=W.get(tx,ty);if(!TILLABLE.has(id)){const below=W.get(tx,ty+1);if(TILLABLE.has(below)&&(!id||B[id].deco==='floor')&&!B[id].crop){ty++;id=below}else return false}
 if(G.frozenAt&&G.frozenAt(W,tx,ty)){frozenMsg();return false}
 const up=W.get(tx,ty-1);if(SOLID[up]||B[up].crop)return false;if(up&&B[up].deco==='floor')breakBlock(tx,ty-1,true);else if(up)return false;
 W.set(tx,ty,BID.farmland);for(let i=0;i<5;i++)part(tx*TS+8,ty*TS+2,'#6e4a2e',2,16);sfx('dig',0);return true}
const frozenMsg=()=>{if(!(G.frozeMsgT>G.tick)){G.frozeMsgT=G.tick+120;msg('The ground is frozen hard. Farm under a roof until spring','#bfe0ff')}};
function plantSeed(p,s,it,tx,ty){const W=G.world;if(W.get(tx,ty)===BID.farmland)ty--;if(W.get(tx,ty)||W.get(tx,ty+1)!==BID.farmland)return false;if(G.frozenAt&&G.frozenAt(W,tx,ty+1)){frozenMsg();return false}
 W.plant(tx,ty,it.crop);use1(p,s);sfx('place');return true}
export function trample(e){const W=G.world;const y=Math.floor((e.y+e.h+1)/TS),a=Math.floor(e.x/TS),b=Math.floor((e.x+e.w-.01)/TS);
 for(let x=a;x<=b;x++){if(W.get(x,y)!==BID.farmland||Math.random()>.8)continue;if(B[W.get(x,y-1)].crop)W.breakAt(x,y-1);W.set(x,y,BID.dirt);for(let i=0;i<4;i++)part(x*TS+8,y*TS,'#6e4a2e',2,14)}}
// waterskins fill from fresh water with a left click; a right click anywhere drinks (from a full bucket too)
function useSkin(p,s,it,tx,ty){const W=G.world,lq=W.liq(tx,ty),nm=it.n.toLowerCase();
 if(!(lq&15)||(lq&LAVA)){if(!(G.fullMsgT>G.tick)){G.fullMsgT=G.tick+120;msg('Left-click fresh water to fill it; right-click to drink','#ccc')}return false}
 if((s.ch||0)>=it.skin){msg(`The ${nm} is full`,'#ccc');return false}
 if((W.obio||W.biome[tx]===0)&&ty>=W.seaLevel-2){msg('Sea water is too salty to drink. Boil it into salt at a furnace','#9ad0ff');return false}
 s.ch=it.skin;sfx('splash');msg(`Filled the ${nm} (${it.skin} drinks)`,'#9ad0ff');return true}
G.drinkFrom=p=>{const s=p.inv[p.sel],it=s&&IT[s.k];if(!it||p.dead)return false;const notThirsty=()=>{if(!(G.fullMsgT>G.tick)){G.fullMsgT=G.tick+90;msg('You aren\'t thirsty','#ccc')}return true};
 if(it.type==='waterskin'){if(!(s.ch>0)){msg(`The ${it.n.toLowerCase()} is empty. Left-click fresh water to fill it`,'#ccc');return true}if(p.water>=99.5)return notThirsty();s.ch--;drink(p,100/3);p.useT=18;p.useDur=18;return true}
 if(it.type==='bucket'&&it.water){if(p.water>=99.5&&!it.salt)return notThirsty();drink(p,100,it.salt);p.inv[p.sel]={k:it.mat+'_bucket',n:1};p.useT=18;p.useDur=18;return true}
 return false};
function useBucket(p,s,it,tx,ty){const W=G.world;const lq=W.liq(tx,ty);
 if(!it.water&&G.scoopKrill&&G.scoopKrill(p,tx,ty))return true;
 {const f=G.mobs.find(m=>!m.dead&&m.d.fish&&IT['bucketed_'+m.type]&&(m.landed||(m.tame&&!it.water))&&tx*TS+16>m.x-4&&tx*TS<m.x+m.w+4&&ty*TS+16>m.y-4&&ty*TS<m.y+m.h+4);if(f){scoopFish(p,s,it,f);return true}}
 if(!it.water&&!it.ice){if(!(lq&15))return false;if(lq&LAVA){msg('The bucket would melt in lava','#ffb070');return false}const sl=lq&SLUSH;
  {const seen=new Set([ty*W.w+tx]),q=[[tx,ty]],cells=[];while(q.length&&cells.length<60){const[cx,cy]=q.shift();const i=cy*W.w+cx,v=W.lq[i];if(!(v&15)||(v&LAVA)||(v&SLUSH)!==sl)continue;cells.push(i);for(const[dx,dy]of[[1,0],[-1,0],[0,-1],[0,1]]){const k=(cy+dy)*W.w+cx+dx;if(!seen.has(k)){seen.add(k);q.push([cx+dx,cy+dy])}}}
   let tot=0;for(const i of cells)tot+=W.lq[i]&15;if(tot<8){msg('There isn\'t enough water here to fill a bucket','#ccc');return false}
   let need=8;for(const i of cells){if(!need)break;const v=W.lq[i]&15,t=Math.min(v,need);need-=t;W.lq[i]=v-t?((v-t)|sl):0;const x=i%W.w,y=(i/W.w)|0;W.wake(x,y);if(G.netLq)G.netLq(i)}}
  const full=it.mat+(sl?'_bucket_ice':(W.obio||W.biome[tx]===0)&&ty>=W.seaLevel-2?'_bucket_salt':'_bucket_water');if(s.n>1){s.n--;const left=addItem(p,full,1);if(left)dropItem(p.x+6,p.y+10,full,1)}else p.inv[p.sel]={k:full,n:1};sfx('splash');return true}
 if(SOLID[W.get(tx,ty)]||(lq&15)>=8)return false;if(G.ugWater&&!it.ice)G.ugWater(tx,ty);W.lq[ty*W.w+tx]=it.ice?8|SLUSH:8;W.qL(ty*W.w+tx);W.wake(tx,ty);if(G.netLq)G.netLq(ty*W.w+tx);p.inv[p.sel]={k:it.mat+'_bucket',n:1};sfx('splash');return true}
// the hyper bucket: scoop up water or lava once, then pour it forever; right click tips it out
function useHyperBucket(p,s,it,tx,ty){const W=G.world,i=ty*W.w+tx,lq=W.liq(tx,ty);
 if(!it.liq){if(!(lq&15))return false;const k=lq&LAVA?'hyper_bucket_lava':'hyper_bucket_water';W.lq[i]=0;W.wake(tx,ty);if(G.netLq)G.netLq(i);p.inv[p.sel]={k,n:1};sfx('splash');return true}
 if(SOLID[W.get(tx,ty)]||((lq&15)>=8&&(!!(lq&LAVA))===(it.liq==='lava')))return false;if(it.liq==='water'&&G.ugWater)G.ugWater(tx,ty);W.lq[i]=it.liq==='lava'?8|LAVA:8;W.qL(i);W.wake(tx,ty);if(G.netLq)G.netLq(i);sfx(it.liq==='lava'?'ignite':'splash');return true}
G.hyperEmpty=p=>{const s=p.inv[p.sel],it=s&&IT[s.k];if(!it||it.type!=='hyperbucket'||!it.liq)return false;p.inv[p.sel]={k:'hyper_bucket',n:1};msg('Emptied the Hyper Bucket','#9fe0ff');return true};
function useBow(p,it,m){if(p.bowCD>0)return;if(countItem(p,'flint_arrow')<=0){if(G.tick%30===0)msg('No arrows','#ffb070');return}removeItem(p,'flint_arrow',1);p.bowCD=it.cd;
 const sx=p.x+p.w/2,sy=p.y+14,a=Math.atan2(m.y-sy,m.x-sx);G.proj.push({t:'arrow',x:sx,y:sy,vx:Math.cos(a)*it.vel,vy:Math.sin(a)*it.vel,dmg:it.dmg+IT.flint_arrow.dmg,life:180,friendly:1,g:.12});sfx('bow');p.useT=10;p.useDur=10}
function throwBomb(p,s,m){if(IT[s.k].hyper){if(p.hyperCD>0)return;const sx=p.x+p.w/2,sy=p.y+12,a=Math.atan2(m.y-sy,m.x-sx);G.proj.push({t:'bomb',x:sx,y:sy,vx:Math.cos(a)*6.5,vy:Math.sin(a)*6.5-1,fuse:110,life:999,g:.25});p.hyperCD=IT[s.k].rate;p.useT=8;p.useDur=8;sfx('swing');return}if(p.useT>0)return;if(IT[s.k].molotov){const sx=p.x+p.w/2,sy=p.y+12,a=Math.atan2(m.y-sy,m.x-sx);G.proj.push({t:'molotov',x:sx,y:sy,vx:Math.cos(a)*7.5,vy:Math.sin(a)*7.5-1,life:400,g:.25,spin:0});s.n--;if(!s.n)p.inv[p.sel]=null;p.useT=16;p.useDur=16;sfx('cast');return}const mini=IT[s.k].mini;const sx=p.x+p.w/2,sy=p.y+12,a=Math.atan2(m.y-sy,m.x-sx);G.proj.push({t:mini?'minibomb':'bomb',x:sx,y:sy,vx:Math.cos(a)*(mini?7:6.5),vy:Math.sin(a)*(mini?7:6.5)-1,fuse:mini?80:110,life:999,g:.25});s.n--;if(!s.n)p.inv[p.sel]=null;p.useT=16;p.useDur=16}
export function updateUse(p,input,mouseW,tile){const s=selItem(p);const it=s?IT[s.k]:null;const W=G.world;
 if(p.riding){p.blocking=false;return}if(G.mineBoat&&G.mineBoat(p,input,mouseW)){p.mine.p=0;return}
 const eq=p.armor[3];p.blocking=!!(input.mouseR&&!input.rUsed&&eq&&IT[eq.k].shield&&it&&it.type==='tool'&&it.tool!=='rod'&&!p.dead&&!p.jarHold);
 if(p.blocking){p.blockA=Math.atan2(mouseW.y-(p.y+16),mouseW.x-(p.x+p.w/2));p.face=Math.cos(p.blockA)>=0?1:-1;p.mine.p=0;return}
 if(p.useT>0){p.useT--;const tool=it&&it.type==='tool'?it:null;const ph=1-p.useT/p.useDur;
  if(ph>.25&&ph<.75){const dmg=tool?tool.dmg:HAND.dmg,rch=tool&&tool.tool==='sword'?tool.reach:22;
   for(const m of G.mobs){if(m.dead||p.swingHit.has(m))continue;const mx=m.x+m.w/2,my=m.y+m.h/2,cx=p.x+p.w/2,cy=p.y+16;const dx=(mx-cx)*p.face;
    if(dx>-6&&dx<rch+m.w/2&&Math.abs(my-cy)<26+m.h/2){p.swingHit.add(m);hurtMob(m,dmg,p.face*(tool&&tool.tool==='sword'?4:2.5))}}}}
 if(!input.mouseL){p.mine.p=0;p.placeLock=false;return}
 const consumable=it&&(it.type==='boomerang'||it.type==='gun'||it.type==='horn'||it.type==='food'||it.type==='milk'||it.type==='heart'||it.type==='potion'||it.type==='essence'||it.type==='throw'||it.type==='grapple'||(it.type==='tool'&&it.tool==='bow'));
 if(consumable){startUse(p,mouseW);return}
 const placing=it&&(it.type==='pillar'||it.type==='block'||it.type==='wall'||it.type==='door'||it.type==='seed'||it.type==='bucket'||it.type==='fishbucket'||it.type==='hyperbucket');
 // after placing the last of a stack, the hand stays still until the button is let go, so it doesn't break what it just placed
 if(p.placeLock&&!placing){p.mine.p=0;return}
 if(!placing&&p.useT<=0)startUse(p,mouseW);
 if(!tile)return;const {x:tx,y:ty}=tile;if(!inReach(p,tx,ty)){p.mine.p=0;return}
 if(it&&it.type==='pillar'){if(p.placeCD<=0&&G.placePillar&&G.placePillar(p,s,tx,ty)){p.placeLock=true;p.placeCD=7;p.useT=8;p.useDur=8}return}
 if(it&&(it.type==='block'||it.type==='wall'||it.type==='door')){if(p.placeCD<=0&&place(p,s,it,tx,ty)){p.placeLock=true;p.placeCD=7;p.useT=8;p.useDur=8}return}
 if(it&&it.type==='seed'){if(p.placeCD<=0&&plantSeed(p,s,it,tx,ty)){p.placeLock=true;p.placeCD=6;p.useT=8;p.useDur=8}return}
 if(it&&it.type==='waterskin'){if(p.placeCD<=0&&useSkin(p,s,it,tx,ty)){p.placeLock=true;p.placeCD=22;p.useT=20;p.useDur=20}return}
 if(it&&it.type==='bucket'){if(p.placeCD<=0&&useBucket(p,s,it,tx,ty)){p.placeLock=true;p.placeCD=18;p.useT=12;p.useDur=12}return}
 if(it&&it.type==='hyperbucket'){if(p.placeCD<=0&&useHyperBucket(p,s,it,tx,ty)){p.placeCD=it.liq?5:12;p.useT=8;p.useDur=8}return}
 if(it&&it.type==='fishbucket'){if(p.placeCD<=0&&useFishBucket(p,s,it,tx,ty)){p.placeLock=true;p.placeCD=18;p.useT=12;p.useDur=12}return}
 const tool=it&&it.type==='tool'?it:HAND;
 if(tool.tool==='hoe'){if(p.placeCD<=0&&till(p,tx,ty))p.placeCD=Math.round(16/Math.sqrt(tool.spd));return}
 if(tool.tool==='hammer'){const wl=W.wall(tx,ty);if(!wl||W.get(tx,ty)&&SOLID[W.get(tx,ty)])return;mineProgress(p,tx,ty,.6/(tool.spd),()=>{W.setWall(tx,ty,0);if(W.pwalls)W.pwalls.delete(ty*W.w+tx);dropItem(tx*TS+8,ty*TS+8,WL[wl].k,1);sfx('dig',1)});return}
 if(tool.tool==='sword')return;
 const id=W.get(tx,ty);if(!id){p.mine.p=0;return}const b=B[id];
 if(tool.hyper&&tool.tool==='pick'){if(b.p>=99){if(G.tick%45===0)msg(b.deny||'This cannot be broken','#ffb070');return}p.mine.p=0;breakBlock(tx,ty,true);return}
 const power=tool.tool==='pick'?tool.p:0,spd=(tool.tool==='pick'&&b.tool==='pick')||(tool.tool==='axe'&&b.tool==='axe')?tool.spd:(tool.tool==='hand'?.5:.4);
 if(b.p>=99){if(G.tick%45===0)msg(b.deny||'This cannot be broken','#ffb070');return}
 // too weak a tool (or bare hands): it still breaks, slowly, and drops nothing
 if(b.p>power&&!(b.tool==='axe'&&b.p===0)){const slow=Math.min(22,b.h/spd*(3+(b.p-power)));mineProgress(p,tx,ty,slow,()=>{breakBlock(tx,ty,true,true);const ore=b.tx&&(b.tx[0]==='ore'||b.tx[0]==='gemore');if(ore)msg(`Needs a stronger pickaxe (${tierName(b.p)}) to collect ${b.n.toLowerCase()}`,'#ffb070')});return}
 mineProgress(p,tx,ty,b.h/spd,()=>breakBlock(tx,ty,true))}
function tierName(pw){return['Wooden','Wooden','Stone','Copper','Bronze','Iron','Steel','Cobalt','Mythril','Adamant','Celestium','Infernite'][Math.min(11,pw)]||'?'}
function mineProgress(p,tx,ty,secs,done){const m=p.mine;if(m.x!==tx||m.y!==ty){m.x=tx;m.y=ty;m.p=0}m.p+=1/(Math.max(.05,secs)*60);
 if(G.tick%10===0){sfx('dig',B[G.world.get(tx,ty)]?.tool==='axe'?0:(G.world.get(tx,ty)?1:0));const col=texCol(G.world.get(tx,ty));for(let i=0;i<2;i++)part(tx*TS+8,ty*TS+8,col,2)}
 if(m.p>=1){m.p=0;done()}}
export function texCol(id){const b=B[id];if(!b||!b.tx)return'#888';const t=b.tx;if(t[0]==='ore'||t[0]==='gemore')return t[2];return typeof t[1]==='string'&&t[1][0]==='#'?t[1]:'#aaa'}
export function dropsFor(id,x,y){const b=B[id];const out=[];
 if(id===BID.gravel){out.push(Math.random()<.14?['flint',1]:['gravel',1]);return out}
 if(id===BID.shell_sand){out.push(['sand',1],['sea_shell',1+Math.floor(Math.random()*2)]);return out}
 if(id===BID.wild_hemp){out.push(['hemp',1+Math.floor(Math.random()*2)]);if(Math.random()<.7)out.push(['hemp_seeds',1]);return out}
 if(id===BID.tall_grass){if(Math.random()<.45)out.push(['plant_fiber',1]);if(Math.random()<.16)out.push(['wheat_seeds',1]);return out}
 if(b.crop){const r=(a,c)=>a+Math.floor(Math.random()*(c-a+1));if(b.crop.st<3){out.push([b.crop.t+'_seeds',1]);return out}
  // ripe crops give back enough seed to grow the farm: 2-3 for most, 1-2 for hemp
  const sd=b.crop.t==='hemp'?r(1,2):r(2,3);if(b.crop.t==='wheat')out.push(['wheat',r(2,4)],['wheat_seeds',sd]);else out.push([b.crop.t,r(2,3)],[b.crop.t+'_seeds',sd]);return out}
 if(id===BID.fossil){out.push(['bone',1+Math.floor(Math.random()*3)]);const q=Math.random();if(q<.03)out.push(['diamond',1]);else if(q<.15)out.push(['amber',1]);return out}
 if(b.leaf){if(b.fruit&&Math.random()<.12)out.push([b.fruit,1]);if(id===BID.oak_leaves&&Math.random()<.05)out.push(['apple',1]);if(id===BID.date_cluster){out.push(['dates',2+Math.floor(Math.random()*2)]);return out}if(b.dfrond&&Math.random()<.08)out.push(['dates',1+Math.floor(Math.random()*2)]);if(Math.random()<.06)out.push(['stick',1]);return out}
 if(b.drop!==undefined){if(b.drop===null)return out;if(b.dropCh&&Math.random()>b.dropCh)return out;const n=b.dropN?b.dropN[0]+Math.floor(Math.random()*(b.dropN[1]-b.dropN[0]+1)):1;out.push([b.drop,n]);return out}
 if(IT[b.k])out.push([b.k,1]);return out}
export function breakBlock(tx,ty,byPlayer,noDrop){const W=G.world,id=W.get(tx,ty);if(!id)return;
 // ice breaks into slush: it flows (slowly), and a bucket scoops it up
 if(id===BID.ice){W.set(tx,ty,0);const i=ty*W.w+tx;W.lq[i]=8|SLUSH;W.qL(i);W.wake(tx,ty);if(G.netLq)G.netLq(i);if(W.frozen)W.frozen.delete(i);for(let k=0;k<6;k++)part(tx*TS+8,ty*TS+8,'#d8ecf8',2,16);sfx('break',1);return}if(/^lantern_mount.*_lit$/.test(B[id].k)&&!noDrop)dropItem(tx*TS+8,ty*TS+8,'lantern',1);if(id===BID.beacon&&W.beacons)W.beacons=W.beacons.filter(([x,y])=>x!==tx||y!==ty);
 if(id===BID.shipwright_table&&W.get(tx+1,ty)===BID.shipwright_table_r)W.set(tx+1,ty,0);if(id===BID.shipwright_table_r&&W.get(tx-1,ty)===BID.shipwright_table)W.set(tx-1,ty,0);
 // cutting the top off a grown plant leaves the short plant behind
 if(B[id].upper){const lo=W.get(tx,ty+1);if(B[lo].lower)W.set(tx,ty+1,BID[B[id].upper])}const b=B[id];
 if(b.chest){const c=W.chests.get(ty*W.w+tx);if(G.chestLocked&&G.chestLocked(ty*W.w+tx)){msg('Someone is using this chest','#ffb070');return}if(c&&c.some(Boolean)){msg('Empty the chest first','#ffb070');return}W.chests.delete(ty*W.w+tx)}
 if(b.warp){const by=b.warp===2?ty+1:ty;if(G.forgetWarp)G.forgetWarp(tx,by);W.set(tx,by,0);W.set(tx,by-1,0);dropItem(tx*TS+8,ty*TS+8,'warp_pillar',1);sfx('break',1);return}
 if(b.door){for(let dy=-2;dy<=2;dy++){const y=ty+dy;if(B[W.get(tx,y)].door&&Math.abs(dy)<=2){W.set(tx,y,0)}}dropItem(tx*TS+8,ty*TS+8,b.drop||'door',1);sfx('dig',0);return}
 if(b.log){fellTree(tx,ty);return}
 W.set(tx,ty,0);if(!noDrop)for(const[k,n]of dropsFor(id,tx,ty))dropItem(tx*TS+8,ty*TS+8,k,n);
 const col=texCol(id);for(let i=0;i<8;i++)part(tx*TS+8,ty*TS+8,col,3);sfx('break',b.tool==='axe'?0:1)}
function fellTree(tx,ty){const W=G.world,id=W.get(tx,ty);const logs=[];const st=[[tx,ty]],seen=new Set();
 while(st.length){const[x,y]=st.pop();const k=y*W.w+x;if(seen.has(k))continue;seen.add(k);if(W.get(x,y)!==id)continue;if(y>ty)continue;logs.push([x,y]);st.push([x,y-1],[x-1,y],[x+1,y])}
 let n=0;for(const[x,y]of logs){W.set(x,y,0);n++;for(let dy=-5;dy<=3;dy++)for(let dx=-6;dx<=6;dx++){const lid=W.get(x+dx,y+dy);if(B[lid].leaf||lid===BID.vine){W.set(x+dx,y+dy,0);for(const[k,c]of dropsFor(lid))dropItem((x+dx)*TS+8,(y+dy)*TS+8,k,c);if(Math.random()<.12)part((x+dx)*TS+8,(y+dy)*TS+8,texCol(lid),2)}}}
 dropItem(tx*TS+8,ty*TS-8,B[id].k,n);const sp=B[id].k.replace('_log','_sapling');if(IT[sp]&&Math.random()<.85)dropItem(tx*TS+8,ty*TS-8,sp,1+(Math.random()<.35?1:0));sfx('tree');W.checkNeighbors(tx,ty)}
function place(p,s,it,tx,ty){const W=G.world;
 if(it.type==='wall'){if(W.wall(tx,ty))return false;if(!(W.wall(tx-1,ty)||W.wall(tx+1,ty)||W.wall(tx,ty-1)||W.wall(tx,ty+1)||W.get(tx,ty)||W.get(tx-1,ty)||W.get(tx+1,ty)||W.get(tx,ty+1)||W.get(tx,ty-1)))return false;W.setWall(tx,ty,it.wall);(W.pwalls||(W.pwalls=new Set())).add(ty*W.w+tx);use1(p,s);sfx('place');return true}
 if(it.type==='door'){if(!W.solid(tx,ty+1))return false;for(let k=0;k<3;k++)if(W.get(tx,ty-k))return false;const box={x:tx*TS,y:(ty-2)*TS,w:TS,h:3*TS};if(overlapsEnt(box))return false;for(let k=0;k<3;k++)W.set(tx,ty-k,it.doorB||BID.door_closed);use1(p,s);sfx('place');return true}
 const cur=W.get(tx,ty);if(cur&&!(B[cur].deco==='floor'&&!B[cur].solid&&B[it.place].solid))return false;
 let id=it.place;if(G.mountFor)id=G.mountFor(tx,ty,id);const b=B[id];
 const adj=W.get(tx-1,ty)||W.get(tx+1,ty)||W.get(tx,ty-1)||W.get(tx,ty+1)||W.wall(tx,ty)||(W.liq(tx,ty)&15)||(b.dock&&(W.liq(tx,ty+1)&15));if(!adj)return false;
 if(b.dock&&!(W.liq(tx,ty)&15)&&!(W.liq(tx,ty+1)&15)&&!SOLID[W.get(tx,ty+1)]&&!W.get(tx-1,ty)&&!W.get(tx+1,ty))return false;
 if(!W.canSupport(tx,ty,id)){if(B[id].sapling==='date_palm')msg('Date palms only take root in sand right beside water','#e8c890');return false}
 if(b.solid&&overlapsEnt({x:tx*TS,y:ty*TS,w:TS,h:TS}))return false;
 if(cur)breakBlock(tx,ty,false);
 if(id===BID.shipwright_table&&(W.get(tx+1,ty)||!W.inb(tx+1,ty))){msg("The Shipwright's Table needs two blocks of space",'#ccc');return false}
 W.set(tx,ty,id);if(G.notePlaced)G.notePlaced(tx,ty);if(id===BID.giant_kelp_seed)(W.kelpGrow||(W.kelpGrow=[])).push({x:tx,y:ty,h:0,max:12+Math.floor(Math.random()*40)});if(id===BID.beacon)(W.beacons=W.beacons||[]).push([tx,ty]);if(b.chest)W.chests.set(ty*W.w+tx,new Array(20).fill(null));if(id===BID.shipwright_table)W.set(tx+1,ty,BID.shipwright_table_r);if(id===BID.campfire&&G.onPlaceCamp)G.onPlaceCamp(ty*W.w+tx);if(b.sapling)W.saplings.set(ty*W.w+tx,W.age+18000+Math.floor(Math.random()*18000));
 use1(p,s);sfx('place');return true}
function use1(p,s){s.n--;if(!s.n){if(p.armor&&p.armor[4]===s)p.armor[4]=null;else p.inv[p.sel]=null}}
// right click places a block (a torch, a lantern...) straight from the off-hand
export function placeOff(p,tx,ty){const s=p.armor&&p.armor[4],it=s&&IT[s.k];if(!it||p.dead||!(it.type==='block'||it.type==='wall'||it.type==='door'))return false;if(!inReach(p,tx,ty))return false;if(!place(p,s,it,tx,ty))return false;p.useT=8;p.useDur=8;return true}
function overlapsEnt(r){const p=G.player;const ov=(a)=>a.x<r.x+r.w&&a.x+a.w>r.x&&a.y<r.y+r.h&&a.y+a.h>r.y;if(ov(p))return true;return G.mobs.some(m=>!m.dead&&ov(m))}
// ---------- birds ----------
const FRUIT=new Set(['berries','apple','prickly_pear','dates','mango','pear']),RAWMEAT=new Set(['raw_meat','goat_meat','raw_rabbit','buffalo_meat','alligator_meat','raw_wolf','venison','raw_shark']),RAWFISH=new Set(Object.keys(MOB).filter(k=>MOB[k].fish&&!MOB[k].fry).flatMap(k=>['raw_'+k,k+'_fillet']));
const rawFor=d=>d.fisher?RAWFISH:RAWMEAT;
// the top of whatever is below the sky in a column: ground, or the water surface
function topAt(W,tx){tx=clamp(tx,0,W.w-1);let y=W.skyH2[tx];while(y>0&&(W.liq(tx,y-1)&15))y--;return y}
const MACAW=['red','yellow','blue','green'];
const BIRDS={0:[['seagull',3],['osprey',.6]],4:[['snowy_owl',.6],['sparrow',3],['cardinal',2]],6:[['eagle',.7],['vulture',2]],2:[['sparrow',3],['cardinal',2],['blue_jay',2],['barn_owl',.6]],1:[['sparrow',3],['crow',2],['hawk',.7]],3:[['hawk',.7],['vulture',2]],5:[['toucan',2],['macaw',2.5],['cockatoo',1.5]],7:[['crow',2],['vulture',2]]};
function trySpawnBird(){const p=G.player,W=G.world;if(p.dead)return;const ptx=Math.floor(p.x/TS);if(zoneAt(ptx,Math.floor(p.y/TS))!=='surface')return;
 if(G.mobs.filter(m=>m.d.bird&&!m.tame).length>=6)return;const side=Math.random()<.5?-1:1,tx=ptx+side*(26+Math.floor(Math.random()*16));if(tx<5||tx>W.w-6)return;
 let tab=BIRDS[W.biome[tx]];if(!tab)return;const night=isNight(),bb=W.biome[tx],wi=G.sw?G.sw('winter'):0;
 // winter: only the common birds and owls stay, and few of them; no desert birds on cold winter nights
 if(wi>.5&&(bb===1||bb===2||bb===7)){tab=tab.filter(e=>MOB[e[0]].kind==='small'||MOB[e[0]].owl);if(!tab.length||Math.random()<.6)return}
 if(wi>.5&&bb===3&&night)return;let tot=0;const wt=e=>{const d=MOB[e[0]];return e[1]*(night?(d.owl?3:d.kind==='small'||d.kind==='jungle'?.25:.5):(d.owl?.3:1))};for(const e of tab)tot+=wt(e);
 let r=Math.random()*tot,type=tab[0][0];for(const e of tab){r-=wt(e);if(r<=0){type=e[0];break}}const d=MOB[type];
 const gy=topAt(W,tx),n=d.kind==='small'||d.kind==='gull'?1+Math.floor(Math.random()*3):1;for(let k=0;k<n;k++){const y=(gy-8-Math.floor(Math.random()*8))*TS;if(W.get(tx,Math.floor(y/TS)))continue;const m=spawnMob(type,tx*TS+k*14,y);m.st='fly';m.home=gy;if(type==='macaw')m.v=MACAW[Math.floor(Math.random()*4)];if(d.kind==='prey')m.need=3+Math.floor(Math.random()*2)}}
// ---------- fish ----------
const FISHBY={2:[['bluegill',3],['bass',2],['perch',2],['gar',1]],1:[['bluegill',3],['bass',2],['trout',1.5],['crappie',2]],3:[['small_fry',1]],5:[['piranha',2],['gar',1.5],['catfish',2]],7:[['catfish',2],['bass',2],['bluegill',2]],0:[['cod',4],['seabass',3],['tuna',.6],['swordfish',.12]],4:[['trout',2],['perch',2]],6:[['trout',2],['perch',1]]};
const isWater=(W,x,y)=>{const l=W.liq(x,y);return(l&15)&&!(l&LAVA)};
// each stretch of water (32 columns) remembers how fished-out it is; it refills slowly while you're away
export function depleteFish(x,amt){const k=Math.floor(x/TS/32);G.fishDep=G.fishDep||{};G.fishDep[k]=Math.min(1,(G.fishDep[k]||0)+amt)}
// wild fish only turn up in natural water: never in a little tank, or in water where your own fish live
function wildWater(W,x,y){const tame=G.mobs.filter(m=>m.tame&&m.d.fish&&!m.dead&&Math.abs(m.x/TS-x)<80);const cap=tame.length?2500:40;
 const seen=new Set([y*W.w+x]),q=[[x,y]];while(q.length&&seen.size<cap){const[cx,cy]=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy,k=ny*W.w+nx;if(seen.has(k)||!isWater(W,nx,ny))continue;seen.add(k);q.push([nx,ny])}}
 if(seen.size<24)return false;// too small to be a pond: a bucket or two someone poured
 for(const m of tame)if(seen.has(Math.floor((m.y+m.h/2)/TS)*W.w+Math.floor((m.x+m.w/2)/TS)))return false;return true}
function trySpawnFish(){const p=G.player,W=G.world;if(p.dead||W.obio)return;G.fishDep=G.fishDep||{};const pk=Math.floor(p.x/TS/32);for(const k in G.fishDep){if(Math.abs(k-pk)>1)G.fishDep[k]=Math.max(0,G.fishDep[k]-.012);if(!G.fishDep[k])delete G.fishDep[k]}
 if(G.mobs.filter(m=>m.d.fish&&!m.hooked).length>=10)return;
 for(let a=0;a<6;a++){const tx=Math.floor(p.x/TS)+Math.floor((Math.random()-.5)*70);if(tx<3||tx>=W.w-3)continue;if(Math.random()<(G.fishDep[Math.floor(tx/32)]||0))continue;if(p.inWater&&Math.abs(tx-p.x/TS)<12)continue;let y=W.skyH2[tx]-1;if(!isWater(W,tx,y))continue;let top=y;while(top>0&&isWater(W,tx,top-1))top--;
  if(Math.abs(top-W.surf[tx])>40)continue;if(W.get(tx,top-1)===BID.ice)continue;if(!wildWater(W,tx,top))continue;const tab=FISHBY[W.biome[tx]];if(!tab)continue;let tot=0;for(const e of tab)tot+=e[1];let r=Math.random()*tot,type=tab[0][0];for(const e of tab){r-=e[1];if(r<=0){type=e[0];break}}
  const yy=top+1+Math.floor(Math.random()*Math.max(1,y-top));const big=type==='tuna'||type==='swordfish';const m=spawnMob(type,tx*TS+2,yy*TS+4);m.size=(big?.8:.7)+Math.random()*(big?.7:.7);m.hp=Math.round(m.hp*m.size);return}}
// ---------- fish you keep: scooped in buckets, fed, and bred ----------
// what each kind of fish will eat (and breed on): pond fish take seeds, berries, jerky or raw meat; sea fish only raw meat;
// nibblers and longeyes only lumi fruit; small fry only dates; strikers eat nothing dropped in, only a live nibbler
// glow-fish colour mixing (0 orange, 1 red, 2 yellow, 3 green, 4 blue, 5 purple, 6 pink, 7 white)
const FISHMIX={'1-2':0,'2-4':3,'1-4':5,'1-5':6,'2-5':7,'3-6':7};
const OCEANF=new Set(['cod','seabass','tuna','swordfish','sardine','mackerel','reef_wrasse','parrotfish','lanternfish','hatchetfish','anglerfish']),UGF=new Set(['nibbler','longeye']),UGFISH=new Set(['nibbler','longeye','striker']);
function fishEats(m,k){const t=m.type;if(m.d.fry)return k==='dates';if(t==='striker')return false;if(UGF.has(t))return k==='lumi_fruit';const raw=RAWMEAT.has(k)||RAWFISH.has(k)||k==='krill'||k==='crab_meat';if(OCEANF.has(t))return raw;
 return raw||(IT[k]&&IT[k].type==='seed')||k==='berries'||(k.endsWith('jerky')&&!!IT[k])}
function tameFish(m,W,mx,my){const d=m.d;if(m.love>0)m.love--;if(m.breedCD>0)m.breedCD--;if(m.baby>0){m.baby--;if(m.baby%600===0&&m.size<1)m.size=Math.min(1,m.size+.05)}
 // food dropped in the water nearby: swim over and eat it
 if(m.t%20===0&&!m.food&&!(m.love>0)&&!(m.breedCD>0)&&!m.baby){let best=10*TS;for(const f of G.drops){if(!fishEats(m,f.k))continue;if(!isWater(W,Math.floor((f.x+4)/TS),Math.floor((f.y+4)/TS)))continue;const dd=Math.hypot(f.x+4-mx,f.y+4-my);if(dd<best){best=dd;m.food=f}}}
 const f=m.food;if(f){if(!G.drops.includes(f)){m.food=null}else{const dx=f.x+4-mx,dy=f.y+4-my,l=Math.hypot(dx,dy)||1;m.vx+=(dx/l*d.spd*1.2-m.vx)*.1;m.vy+=(dy/l*d.spd*1.2-m.vy)*.1;
  if(l<10){f.n--;if(f.n<=0)G.drops.splice(G.drops.indexOf(f),1);m.food=null;sfx('plop');if(m.hp<m.maxHp)m.hp=Math.min(m.maxHp,m.hp+Math.max(1,Math.round(m.maxHp*.3)));if(!(m.breedCD>0)&&!m.baby){m.love=1800;for(let i=0;i<4;i++)G.parts.push({x:mx,y:my-4,vx:(Math.random()-.5),vy:-.6,c:'#ff6a8a',life:30,g:0})}}}}
 // two fed fish of the same kind close together may have young: sometimes in colours never seen in the wild
 if(m.love>0&&m.t%20===0){const mate=G.mobs.find(o=>o!==m&&o.type===m.type&&o.tame&&o.love>0&&!o.dead&&!(o.breedCD>0)&&!o.baby&&Math.hypot(o.x-m.x,o.y-m.y)<4*TS);
  if(mate){m.love=mate.love=0;m.breedCD=mate.breedCD=d.fry?2400:6000;const n=1+(Math.random()<.35?1:0);for(let k=0;k<n;k++){const c=spawnMob(m.type,(m.x+mate.x)/2,(m.y+mate.y)/2);c.tame=true;c.owner=m.owner;c.baby=9000;if(m.fl||mate.fl){c.fl=m.fl||mate.fl;c.gc=UGFLAV[c.fl]&&UGFLAV[c.fl].g;c._ugt=1}c.size=.5;c.hp=c.maxHp=Math.max(2,Math.round(c.hp*.5));
    if(UGFISH.has(m.type)){const a=m.v|0,b=mate.v|0,mix=a===b?-1:(FISHMIX[Math.min(a,b)+'-'+Math.max(a,b)]??-1),top=Math.max(a,b);
     // the young mix their parents' colours like paint some of the time; white is a long shot even from the right pair
     if(mix>=0&&Math.random()<(mix===7?.1:.4))c.v=mix;else if(Math.random()<.04)c.v=Math.min(7,top+1);else c.v=Math.random()<.5?a:b;
     if(c.v!==a&&c.v!==b)msg(`A ${c.v>=5?'rare ':''}${UGVAR[c.v].n}-glow ${d.n.toLowerCase()} hatched!`,'#ffd070')}
    else{c.v=Math.random()<(d.fry?.4:.15)?1+Math.floor(Math.random()*3):(Math.random()<.5?m.v||0:mate.v||0);if(c.v&&c.v!==m.v&&c.v!==mate.v)msg(`A rare ${d.n.toLowerCase()} hatched!`,'#ffd070')}}
   for(let i=0;i<10;i++)G.parts.push({x:mx,y:my,vx:(Math.random()-.5)*2,vy:-Math.random()*1.5,c:'#ff6a8a',life:40,g:0});msg(`Your ${d.n.toLowerCase()} had young!`,'#ff9ab0')}}
 if(!f)return false;const nx=Math.floor((mx+m.vx*6+Math.sign(m.vx)*m.w/2)/TS),ny=Math.floor((my+m.vy*6)/TS);if(!isWater(W,nx,Math.floor(my/TS)))m.vx*=-.5;if(!isWater(W,Math.floor(mx/TS),ny))m.vy*=-.5;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);m.x+=m.vx;m.y+=m.vy;return true}
// scoop a landed fish (or one of your own from the water) into a bucket
// a guest asks the host first, so two players can't catch the same creature
function netTake(m,fn){if(!(G.net&&G.net.client&&m.netX!=null)){m.dead=1;fn();return}if(m._take&&G.tick-m._take<60)return;m._take=G.tick;G.pendTake=G.pendTake||{};G.pendTake[m.nid]=fn;G.net.send({t:'take',id:m.nid})}
function scoopFish(p,s,it,m){netTake(m,()=>giveFish(p,it.mat,m))}
function giveFish(p,mat,m){const st={k:'bucketed_'+m.type,n:1,mat,v:m.v||0,size:+(m.size||1).toFixed(2)};if(m.fl)st.fl=m.fl;let idx=p.sel,s=p.inv[idx];
 if(!s||s.k!==mat+'_bucket'){const j=p.inv.findIndex(q=>q&&q.k===mat+'_bucket');if(j<0){if(G.net&&G.net.client)G.net.send({t:'fishput',type:m.type,x:m.x,y:m.y,fl:m.fl||0,v:m.v||0,size:m.size||1,owner:G.net.myName||'friend'});return}idx=j;s=p.inv[j]}
 const it={mat};m.dead=1;
 if(s.n>1){s.n--;const cap=invCap(p);let i=-1;for(let k=0;k<cap;k++)if(!p.inv[k]){i=k;break}if(i>=0)p.inv[i]=st;else dropItem(p.x+6,p.y+10,st.k,1,exOf(st))}else p.inv[idx]=st;
 sfx('splash');msg(`You scoop up the ${m.d.n.toLowerCase()}`+(it.mat==='lead'?'. The lead bucket won\'t be good for it...':''),it.mat==='lead'?'#c8b080':'#9fe0ff')}
// empty a fish bucket: a block of water and the fish (into existing water, just the fish)
function useFishBucket(p,s,it,tx,ty){const W=G.world;if(SOLID[W.get(tx,ty)])return false;const lq=W.liq(tx,ty);if(lq&LAVA)return false;
 if(!(lq&15)){if(W.get(tx,ty))return false;W.lq[ty*W.w+tx]=8;W.qL(ty*W.w+tx);W.wake(tx,ty);if(G.netLq)G.netLq(ty*W.w+tx)}
 const d=MOB[it.fish],x=tx*TS+8-d.w/2,y=ty*TS+8-d.h/2,o={type:it.fish,x,y,v:s.v||0,fl:s.fl||0,size:s.size||1,lead:s.mat==='lead'?1:0,owner:G.net&&G.net.client?(G.net.myName||'friend'):'host'};
 if(G.net&&G.net.client)G.net.send(Object.assign({t:'fishput'},o));else putFish(o);
 p.inv[p.sel]={k:(s.mat&&IT[s.mat+'_bucket']?s.mat:'wooden')+'_bucket',n:1};sfx('splash');return true}
G.tameFish=(m,W,mx,my)=>tameFish(m,W,mx,my);
G.fishTest={useBucket:(...a)=>useBucket(...a),useFishBucket:(...a)=>useFishBucket(...a),wildWater:(...a)=>wildWater(...a)};
export function putFish(o){if(!MOB[o.type]||!MOB[o.type].fish)return;const m=spawnMob(o.type,o.x,o.y);m.tame=true;m.owner=o.owner||'host';m.v=o.v|0;if(o.fl){m.fl=o.fl|0;m.gc=UGFLAV[m.fl]&&UGFLAV[m.fl].g;m._ugt=1}m.size=Math.max(.4,Math.min(1.4,+o.size||1));m.hp=m.maxHp=Math.max(2,Math.round(m.d.hp*m.size));if(o.lead)m.lead=1;return m}
function fishAI(m,p,W,inW,dist,mx,my){const d=m.d,tx=Math.floor(mx/TS),ty=Math.floor(my/TS);if(m.hooked){m.flap=1;return}
 if(m.lead&&m.t%150===0){m.hp--;m.flash=6;if(m.hp<=0){m.dead=1;for(let i=0;i<6;i++)G.parts.push({x:mx,y:my,vx:(Math.random()-.5)*1.5,vy:-Math.random(),c:'#8a8e96',life:24,g:-.01})}}// lead poisoning
 if(!inW&&m.flee){m.fade-=.04;m.vx*=.8;m.vy*=.8;if(m.fade<=0)m.dead=1;return}// a spooked fish that slipped out of the water just fades
 if(!inW){// landed: flop about until killed (or back into the water)
  m.landed=1;m.vy=Math.min(m.vy+.4,10);m.vx*=.92;if(m.ground&&m.t%26===0){m.vy=-2.5-Math.random()*1.5;m.vx=(Math.random()-.5)*2.4;m.face=Math.sign(m.vx)||1}moveEnt(m,false);if(m.t>60*90&&dist>20*TS)m.dead=1;return}
 if(m.landed){m.landed=0;m.frantic=80+Math.floor(Math.random()*50);m.lure=null;m.cd=Math.max(m.cd||0,300);m.wp=null;for(let i=0;i<6;i++)G.parts.push({x:mx,y:my,vx:(Math.random()-.5)*2,vy:-Math.random()*2,c:'rgba(190,220,255,.85)',life:16,g:.12})}
 if(m.frantic>0){// back in the water: dart about in a panic for a moment, then swim like any other fish
  m.frantic--;if(m.frantic%14===0){const a=Math.random()*Math.PI*2;m.vx=Math.cos(a)*d.spd*2.6;m.vy=Math.sin(a)*d.spd*1.2}if(m.frantic%6===0)G.parts.push({x:mx,y:my,vx:0,vy:-.6,c:'rgba(210,235,255,.7)',life:20,g:-.02});
  const nx=Math.floor((mx+m.vx*6+Math.sign(m.vx)*m.w/2)/TS),ny=Math.floor((my+m.vy*6)/TS);if(!isWater(W,nx,ty))m.vx*=-1;if(!isWater(W,tx,ny))m.vy*=-1;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);m.x+=m.vx;m.y+=m.vy;return}
 if(m.tame&&inW&&tameFish(m,W,mx,my))return;
 if(m.flee||(!d.dmg&&!m.tame&&p.inWater&&dist<6*TS)){if(!m.flee){m.flee=1;m.fade=1;m.lure=null;depleteFish(mx,.25)}const fd=Math.sign(mx-(p.x+p.w/2))||1;m.vx+=(fd*3.2-m.vx)*.2;m.vy+=((Math.random()-.5)*1.5-m.vy)*.1;m.face=fd;
  // it darts away and fades out, but never swims into rock or out of the water
  if(!isWater(W,Math.floor((mx+m.vx+Math.sign(m.vx)*m.w/2)/TS),Math.floor(my/TS)))m.vx=0;if(!isWater(W,Math.floor(mx/TS),Math.floor((my+m.vy+Math.sign(m.vy)*m.h/2)/TS)))m.vy=0;m.x+=m.vx;m.y+=m.vy;m.fade-=.02;if(m.fade<=0||dist>40*TS)m.dead=1;return}
 const lure=m.lure;
 if(lure){const a=m.t*.05,R=18+Math.sin(m.t*.02)*4,gx=lure.x+Math.cos(a)*R,gy=lure.y+10+Math.abs(Math.sin(a))*8;m.vx+=((gx-mx)*.04-m.vx)*.15;m.vy+=((gy-my)*.04-m.vy)*.15}
 else if(d.dmg&&!m.tame&&p.inWater&&dist<7*TS){const dx=p.x+p.w/2-mx,dy=p.y+p.h/2-my,l=Math.hypot(dx,dy)||1;m.vx+=(dx/l*2-m.vx)*.08;m.vy+=(dy/l*2-m.vy)*.08;if(m.cd<=0&&l<16){hurtPlayer(d.dmg,m);m.cd=40}}
 else{if(!m.wp||m.t%120===0||Math.random()<.01)m.wp=[mx+(Math.random()-.5)*140,my+(Math.random()-.5)*40];const dx=m.wp[0]-mx,dy=m.wp[1]-my,l=Math.hypot(dx,dy)||1,sp=d.spd*(d.fry?1.4:.8);m.vx+=(dx/l*sp-m.vx)*.04;m.vy+=(dy/l*sp*.5-m.vy)*.04}
 // stay in the water
 const nx=Math.floor((mx+m.vx*6+Math.sign(m.vx)*m.w/2)/TS),ny=Math.floor((my+m.vy*6)/TS);if(!isWater(W,nx,ty)){m.vx*=-.5;m.wp=null}if(!isWater(W,tx,ny)){m.vy*=-.5;m.wp=null}
 if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);m.x+=m.vx;m.y+=m.vy;if(dist>90*TS&&!m.tame)m.dead=1}
function heldRaw(p,d){const s=p.inv[p.sel];return s&&rawFor(d||{}).has(s.k)?s:null}
// seagulls go for bread, jerky, vegetables and seeds in your hand, snatch one and fly off with it
const SNACK=k=>k==='bread'||k.endsWith('jerky')||['wheat','onion','carrot','dried_seaweed'].includes(k)||(IT[k]&&IT[k].type==='seed');
// birds settling down can stand on the top of a tree's leaves (never on a player)
function leafLand(m,W){if(m.vy<=0)return false;const b=m.y+m.h,nb=b+m.vy,ty=Math.floor(nb/TS);if(b>ty*TS+1)return false;
 for(let x=Math.floor(m.x/TS);x<=Math.floor((m.x+m.w-1)/TS);x++){const id=W.get(x,ty),up=W.get(x,ty-1);if(B[id]&&B[id].leaf&&!(B[up]&&B[up].leaf)){m.y=ty*TS-m.h;m.vy=0;m.ground=true;return true}}return false}
// the highest thing a bird could stand on in a column: ground or a treetop
function perchTop(W,x){for(let y=Math.max(1,W.skyZ||0);y<W.h;y++){const id=W.get(x,y);if(SOLID[id]||(B[id]&&B[id].leaf))return y}return 0}
// zombies can't resist rotten flesh: drop some and a zombie stops, kneels, and eats it for a few seconds
const ZOMBIES=new Set(['zombie','frostbitten','stranded','mummy','castaway']);
function zombieSnack(m,W,mx,my){
 if(m.eatT>0){m.eatT--;m.kneel=1;m.vx*=.5;m.vy=Math.min(m.vy+.4,11);moveEnt(m,true);
  if(m.t%24===0){part(mx+m.face*6,m.y+16,'#7a8a4a',1);if(m.t%72===0)callAt('chomp',mx,my)}
  if(m.eatT<=0){m.kneel=0;m.snackCD=180}return true}
 m.kneel=0;if(m.snackCD>0){m.snackCD--;return false}
 if(m.t%15===0){m.snack=null;let best=9*TS;for(const d of G.drops){if(d.k!=='flesh'||d.pend)continue;const dd=Math.hypot(d.x+4-mx,d.y+4-(m.y+m.h-6));if(dd<best&&Math.abs(d.y-(m.y+m.h))<3*TS){best=dd;m.snack=d}}}
 const d=m.snack;if(!d)return false;if(!G.drops.includes(d)){m.snack=null;return false}
 const dx=d.x+4-mx,dir=Math.sign(dx)||m.face;m.face=dir;
 if(Math.abs(dx)<8&&Math.abs(d.y+4-(m.y+m.h-6))<20){d.n--;if(d.n<=0)G.drops.splice(G.drops.indexOf(d),1);m.snack=null;m.eatT=300;m.kneel=1;m.vx=0;callAt('chomp',mx,my);return true}
 m.vx+=(dir*m.d.spd*1.1-m.vx)*.15;m.vy=Math.min(m.vy+.4,11);if(m.hitWall&&m.ground)m.vy=-6.5;moveEnt(m,true);return true}
// ---------- pets: health, food, growing up ----------
const NOFOE=new Set(['missing','golem','sentinel','castaway','scorp','trap','fairy','goat','deer','buffalo','fox','bird','fish']);
function petBoost(m){m.maxHp=Math.round(m.maxHp*1.5);m.hp=m.maxHp}
const GOATFOOD=new Set(['carrot','onion','wheat']);
function petFood(m,k){const d=m.d;if(d.fox)return k==='raw_rabbit';if(m.type==='goat')return GOATFOOD.has(k);if(d.kind==='jungle')return FRUIT.has(k);if(d.kind==='prey')return rawFor(d).has(k);return false}
// young animals grow up over time, and faster for each meal; hurt pets mend when fed
export const BABY=9000;
function growUp(m,amt){if(!(m.baby>0))return;m.babyMax=m.babyMax||BABY;m.baby=Math.max(0,m.baby-amt);if(!m.baby){m.babyMax=0;msg(`Your ${m.d.n.toLowerCase()} is all grown up!`,'#ff9ab0')}}
function feedPet(p,m,s){const n=m.d.n.toLowerCase(),use=()=>{s.n--;if(!s.n)p.inv[p.sel]=null;sfx('eat');for(let i=0;i<4;i++)G.parts.push({x:m.x+m.w/2,y:m.y,vx:(Math.random()-.5),vy:-.6,c:'#ff9ab0',life:26,g:0})};
 if(m.hp<m.maxHp){use();const h=Math.max(4,Math.round(m.maxHp*.3));m.hp=Math.min(m.maxHp,m.hp+h);addText(m.x+m.w/2,m.y-4,'+'+h,'#70ff90');msg(`Your ${n} looks healthier`,'#9ef0a8');return true}
 if(m.baby>0){use();growUp(m,1500);if(m.baby)msg(`Your young ${n} eats happily and grows a little`,'#ffd8a0');return true}
 if(m.type==='goat'&&!m.male&&(m.milkN??3)<3){use();m.milkN=(m.milkN??3)+1;msg(`Your goat will have more milk to give (${m.milkN}/3)`,'#f4f2ec');return true}
 return false}
// ---------- mountain goats: lure with food, tame, stay, breed, milk, ride ----------
function goatEat(m,mx,my){if(m.eatT>0){m.eatT--;m.vx*=.5;m.eating=1;if(m.t%20===0)part(mx+m.face*10,m.y+12,'#9ac050',1);if(m.t%40===0)sfx('eat');if(m.eatT<=0){m.eating=0;return 2}return 1}m.eating=0;return 0}
function goatFind(m,mx,my,r){if(m.t%15)return m.lure&&G.drops.includes(m.lure)?m.lure:(m.lure=null);m.lure=null;let best=r*TS;for(const d of G.drops){if(!GOATFOOD.has(d.k)||d.pend)continue;const dd=Math.hypot(d.x+4-mx,d.y-my);if(dd<best&&Math.abs(d.y-(m.y+m.h))<3*TS){best=dd;m.lure=d}}return m.lure}
function goatWalk(m,tx,sp){const dd=tx-(m.x+m.w/2);if(Math.abs(dd)<6){m.vx*=.6;return}const d=Math.sign(dd);m.vx+=(d*sp-m.vx)*.15;m.face=d;if(m.hitWall&&m.ground)m.vy=-6.5}
function goatLure(m,p,W,dist,mx,my){// wild: food thrown near it wins out over fear or temper
 m.vy=Math.min(m.vy+.4,10);const e=goatEat(m,mx,my);
 if(e===1){moveEnt(m,true);return true}
 if(e===2){m.trust=(m.trust||0)+1;m.need=m.need||3+Math.floor(Math.random()*3);
  if(m.trust>=m.need){m.tame=true;m.st='follow';m.owner=G._tgt?(G._tgt.name||'friend'):'host';msg(`The ${m.male?'billy':'nanny'} goat trusts you and follows you!`,'#ff9ab0');for(let i=0;i<8;i++)G.parts.push({x:mx,y:m.y,vx:(Math.random()-.5)*1.5,vy:-Math.random()*1.5,c:'#ff6a8a',life:40,g:0})}
  else msg(`The goat munches it and eyes you curiously (${m.trust}/${m.need})`,'#e8c890');moveEnt(m,true);return true}
 const f=goatFind(m,mx,my,10);if(!f)return false;if(m.st==='charge')return false;
 goatWalk(m,f.x+4,m.d.spd*.9);if(Math.abs(f.x+4-mx)<12&&Math.abs(f.y-(m.y+m.h))<20){f.n--;if(f.n<=0)G.drops.splice(G.drops.indexOf(f),1);m.lure=null;m.eatT=90;m.st='graze';m.fear=0}
 moveEnt(m,true);return true}
function goatTame(m,p,W,dist,dir,px,py,mx,my){m.vy=Math.min(m.vy+.4,10);if(m.breedCD>0)m.breedCD--;if(m.baby>0){m.baby--;if(!m.baby)m.babyMax=0}
 if(m.love>0){m.love--;if(m.t%20===0)G.parts.push({x:mx,y:m.y-4,vx:0,vy:-.5,c:'#ff6a8a',life:30,g:0})}
 if(!m.male&&(m.milkN??3)<3&&m.t%6000===0)m.milkN=(m.milkN??3)+1;// milk comes back: 3 buckets every 5 minutes
 if(m.rider)return true;// someone's riding: they steer
 const e=goatEat(m,mx,my);if(e===1){moveEnt(m,true);return true}
 if(e===2){if(m.hp<m.maxHp)m.hp=Math.min(m.maxHp,m.hp+Math.round(m.maxHp*.3));else if(m.baby>0)growUp(m,1500);else if(!m.male&&(m.milkN??3)<3)m.milkN=(m.milkN??3)+1;else if(!(m.breedCD>0))m.love=1800}
 // a male and a female, both in love, close together: a kid
 if(m.love>0&&!m.baby&&!(m.breedCD>0)){const mate=G.mobs.find(o=>o!==m&&o.type==='goat'&&o.tame&&o.male!==m.male&&o.love>0&&!o.baby&&!(o.breedCD>0)&&Math.hypot(o.x-m.x,o.y-m.y)<7*TS);
  if(mate){const k=spawnMob('goat',(m.x+mate.x)/2,Math.min(m.y,mate.y));k.tame=true;k.owner=m.owner;k.baby=k.babyMax=BABY;k.male=Math.random()<.5;m.love=mate.love=0;m.breedCD=mate.breedCD=6000;
   for(let i=0;i<10;i++)G.parts.push({x:k.x+8,y:k.y,vx:(Math.random()-.5)*2,vy:-Math.random()*2,c:'#ff6a8a',life:40,g:.05});msg('A baby goat was born!','#ff9ab0');sfx('bleat')}}
 const f=goatFind(m,mx,my,8);
 if(f){goatWalk(m,f.x+4,m.d.spd);if(Math.abs(f.x+4-mx)<12&&Math.abs(f.y-(m.y+m.h))<20){f.n--;if(f.n<=0)G.drops.splice(G.drops.indexOf(f),1);m.lure=null;m.eatT=60}}
 else if(m.sit){// told to stay: browse about where it was left
  const hx=m.home!=null?m.home:(m.home=mx);if(Math.abs(hx-mx)>5*TS)goatWalk(m,hx,m.d.spd*.6);else{if(m.t%150===0||m.wd===undefined)m.wd=[-1,0,0,1][Math.floor(Math.random()*4)];m.vx+=((m.wd||0)*.4-m.vx)*.1;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);if(m.hitWall&&m.ground)m.vy=-6.5}}
 else if(dist>40*TS){m.x=p.x;m.y=p.y+p.h-m.h;m.vx=0}
 else if(dist>3*TS)goatWalk(m,px,m.d.spd*(dist>10*TS?1.7:1.2));else m.vx*=.8;
 moveEnt(m,true);return true}
const onMob=(m,mw)=>mw.x>=m.x-6&&mw.x<=m.x+m.w+6&&mw.y>=m.y-8&&mw.y<=m.y+m.h+6;
function goatClick(p,mw,s){if(p.mount){dismount(p);return true}
 const it=s&&IT[s.k];
 const near=G.mobs.filter(m=>!m.dead&&m.type==='goat'&&onMob(m,mw)&&Math.hypot(m.x-p.x,m.y-p.y)<=6*TS).sort((a,b)=>Math.abs(a.x+a.w/2-mw.x)-Math.abs(b.x+b.w/2-mw.x));
 for(const m of near){if(it&&it.type==='bucket'&&!it.water&&m.male)continue;
  // milk a nanny (wild or tame) with any empty bucket
  if(it&&it.type==='bucket'&&!it.water&&!m.male&&!(m.baby>0)){const n=m.milkN??3;if(n<=0){msg('This goat has no milk left. Give her time, or feed her','#ccc');return true}
   m.milkN=n-1;const st={k:it.mat+'_bucket_milk',n:1};if(s.n>1){s.n--;const left=addItem(p,st.k,1);if(left)dropItem(p.x+6,p.y+10,st.k,1)}else p.inv[p.sel]=st;sfx('splash');msg(`You milk the goat (${m.milkN}/3 left)`,'#f4f2ec');return true}
  if(!m.tame)continue;
  if(s&&s.k==='saddle'){if(!m.male){msg('Only a billy goat is strong enough to carry a rider','#ccc');return true}if(m.baby>0){msg('Too young for a saddle','#ccc');return true}if(m.saddle){msg('It already has a saddle','#ccc');return true}
   m.saddle=1;s.n--;if(!s.n)p.inv[p.sel]=null;sfx('place');msg('Saddled! Right click to ride, hold right click to make it stay','#ffd8a0');return true}
  if(s&&GOATFOOD.has(s.k)){if(feedPet(p,m,s))return true;if(m.love>0||m.breedCD>0){msg(m.breedCD>0?'It needs a rest before breeding again':'It is already in love','#ccc');return true}
   s.n--;if(!s.n)p.inv[p.sel]=null;m.love=1800;sfx('eat');msg('The goat is in love','#ff9ab0');return true}
  if(m.saddle&&!(G.net&&G.net.client)){G.goatPress={m,t:G.tick};return true}// tap to ride, hold to make it stay
  m.sit=!m.sit;m.home=m.sit?m.x+m.w/2:null;msg(m.sit?'Your goat stays around here':'Your goat follows you','#ffd8a0');return true}
 return false}
export function goatPressTick(holding){const g=G.goatPress;if(!g)return;const m=g.m;if(m.dead){G.goatPress=null;return}
 if(holding&&G.tick-g.t>=24){m.sit=!m.sit;m.home=m.sit?m.x+m.w/2:null;msg(m.sit?'Your goat stays around here':'Your goat follows you','#ffd8a0');sfx('click');G.goatPress=null;return}
 if(!holding){G.goatPress=null;mount(G.player,m)}}
function mount(p,m){if(p.riding||p.dead||m.rider)return;p.mount=m;m.rider=p;m.sit=0;m.vx=0;sfx('bleat');msg('Ride with A and D, jump with W or Space. Right click or press S to get off','#9fe0ff')}
function dismount(p){const m=p.mount;p.mount=null;if(m){m.rider=null;p.x=m.x+m.w/2-p.w/2;p.y=m.y-p.h;p.vy=-2.5;p.fallStart=p.y}}
// riding: the goat goes where you steer, faster than you walk, and hops two blocks without slowing
export function rideGoat(p,input){const m=p.mount;if(!m||m.dead||!G.mobs.includes(m)){dismount(p);return false}
 const k=input.keys;if(k.KeyS){dismount(p);return false}
 const go=(k.KeyD?1:0)-(k.KeyA?1:0),inW=isWater(G.world,Math.floor((m.x+m.w/2)/TS),Math.floor((m.y+m.h-4)/TS));
 m.vx+=(go*(inW?1.4:3.1)-m.vx)*.18;if(go)m.face=go;m.vy=Math.min(m.vy+(inW?.15:.4),inW?2:11);
 if((k.KeyW||k.Space)&&m.ground)m.vy=-7.4;else if(go&&m.hitWall&&m.ground)m.vy=-6.5;
 moveEnt(m,true);m.t++;
 p.face=m.face;p.x=m.x+m.w/2-p.w/2;p.y=m.y-p.h+14;p.vx=m.vx;p.vy=0;p.ground=true;p.climb=false;p.fallStart=p.y;p.inWater=false;return true}
function gullThief(m,p,W,dist,mx,my,flyTo){
 // a successful thief carries the snack off in its feet, lands somewhere out of reach, and eats it
 if(m.loot){const dP=Math.hypot(p.x+6-mx,p.y+20-my);
  if(m.st==='flee'){flyTo(m.wp[0],m.wp[1],m.d.spd*1.4,.1);moveEnt(m,false);if(--m.stT<=0||Math.hypot(m.wp[0]-mx,m.wp[1]-my)<20){
    const cx=Math.floor(m.wp[0]/TS);m.spot=null;for(let k=0;k<30&&!m.spot;k++){const x=cx+Math.round((Math.random()-.5)*40);if(x<2||x>=W.w-2)continue;const y=perchTop(W,x);if(!y||(W.liq(x,y-1)&15)||W.get(x,y-1)||W.get(x,y-2))continue;if(Math.hypot(x*TS-p.x,y*TS-p.y)<10*TS)continue;m.spot=[x*TS+8,y*TS]}
    if(m.spot)m.st='tolunch';else{m.wp=[mx+(Math.random()<.5?-1:1)*160,my-40];m.stT=120}}return true}
  if(m.st==='tolunch'){const[sx,sy]=m.spot;flyTo(sx,sy-6,m.d.spd*1.1,.1);moveEnt(m,false);if(Math.abs(sx-mx)<8&&Math.abs(sy-(m.y+m.h))<10){m.st='feast';m.eatT=600}return true}
  if(m.st==='feast'){m.vx*=.5;m.vy=Math.min(m.vy+.3,5);if(leafLand(m,W)){m.vx=0}else moveEnt(m,true);
   if(dP<4*TS){m.st='flee';m.stT=200;m.wp=[mx+(mx>p.x?1:-1)*200,my-120];callAt('chirp',mx,my);return true}// you got too close: off it goes, still holding it
   if(m.t%26===0){m.peck=14;if(Math.random()<.5)part(mx+m.face*5,m.y+m.h-2,IT[m.loot]&&IT[m.loot].icon&&IT[m.loot].icon.cols?IT[m.loot].icon.cols[0]:'#c8a060',1)}
   if(--m.eatT<=0){m.loot=null;m.st='fly';m.cd=600;callAt('chirp',mx,my)}return true}
  m.st='flee';m.stT=120;m.wp=[mx,my-80];return true}
 const s=!p.dead&&p.inv&&p.inv[p.sel];if(!s||!SNACK(s.k)||m.cd>0||dist>14*TS){if(m.st==='rob')m.st='fly';return false}
 m.st='rob';const hx=p.x+p.w/2+p.face*8,hy=p.y+16;flyTo(hx,hy,m.d.spd*1.5,.14);moveEnt(m,false);
 if(Math.hypot(hx-mx,hy-my)<12){const k=s.k;if(G._tgt){if(G.net&&G.net.send)G.net.send({t:'snatch',k},G._tgt)}else{s.n--;if(!s.n)p.inv[p.sel]=null;msg(`A seagull snatched your ${IT[k].n.toLowerCase()}!`,'#ffd070')}
  m.loot=k;m.st='flee';m.stT=240;m.cd=900;m.wp=[mx+(mx>p.x?1:-1)*220,m.y-160];callAt('chirp',mx,my)}
 return true}
function seedPeck(m,W,mx,my,flyTo,want){if(m.cd>0&&!m.seed)return false;want=want||(k=>IT[k]&&IT[k].type==='seed');
 if(m.t%30===0&&!m.seed){let best=16*TS;for(const d of G.drops){if(!want(d.k))continue;if(isWater(W,Math.floor((d.x+4)/TS),Math.floor((d.y+4)/TS)))continue;const dd=Math.hypot(d.x-mx,d.y-my);if(dd<best){best=dd;m.seed=d}}}
 const d=m.seed;if(!d)return false;if(!G.drops.includes(d)){m.seed=null;return false}
 if(Math.abs(d.x+4-mx)>10||Math.abs(d.y-(m.y+m.h))>10){flyTo(d.x+4,d.y-4,m.d.spd,.1);moveEnt(m,false);return true}
 // landed beside it: hop and peck until it's gone
 m.vy=Math.min(m.vy+.3,5);m.vx*=.6;m.st='perch';moveEnt(m,true);if(m.t%26===0){m.peck=14;if(m.t%78===0){d.n--;if(d.n<=0){G.drops.splice(G.drops.indexOf(d),1);m.seed=null;m.cd=300}}if(Math.random()<.3&&m.d.kind==='small')callAt('tweet',mx,my)}
 return true}
function birdAI(m,p,W,dist,dir,px,py,mx,my){const d=m.d,K=d.kind;if(m.love>0){m.love--;if(m.t%20===0)G.parts.push({x:mx,y:m.y-4,vx:0,vy:-.5,c:'#ff6a8a',life:30,g:0})}if(m.breedCD>0)m.breedCD--;if(m.baby>0)m.baby--;
 const tx0=Math.floor(mx/TS),ground=(topAt(W,tx0)||W.h)*TS;if(m.peck>0)m.peck--;
 const flyTo=(x,y,sp,k)=>{if(!(d.fisher&&m.prey)){const qx=Math.floor(x/TS);let qy=Math.floor(y/TS);if(isWater(W,qx,qy)){while(qy>0&&isWater(W,qx,qy-1))qy--;y=qy*TS-10}}const ddx=x-mx,ddy=y-my,l=Math.hypot(ddx,ddy)||1;m.vx+=(ddx/l*sp-m.vx)*(k||.06);m.vy+=(ddy/l*sp-m.vy)*(k||.06);if(Math.abs(m.vx)>.15)m.face=Math.sign(m.vx);m.flap=1};
 m.flap=0;
 if(m.tame){// follow on the shoulder, perch when told, guard, breed
  if(m.love>0&&!(m.breedCD>0)&&!m.baby){const mate=G.mobs.find(o=>o!==m&&o.type===m.type&&o.tame&&o.love>0&&!(o.breedCD>0)&&!o.baby&&Math.hypot(o.x-m.x,o.y-m.y)<7*TS);
   if(mate){const k=spawnMob(m.type,(m.x+mate.x)/2,Math.min(m.y,mate.y));k.tame=true;k.baby=9000;k.st='fly';if(m.type==='macaw')k.v=m.v===mate.v?m.v:(Math.random()<.5?m.v:mate.v);if(K==='prey')k.need=0;m.love=mate.love=0;m.breedCD=mate.breedCD=6000;msg(`A baby ${d.n.toLowerCase()} hatched!`,'#ff9ab0');sfx('chirp')}}
  let tgt=null;if(d.guard&&!m.sit){let bd=14*TS;for(const o of G.mobs){if(o.dead||o.tame||o.d.passive||!o.hitPlayerT||G.tick-o.hitPlayerT>600)continue;const dd=Math.hypot(o.x-p.x,o.y-p.y);if(dd<bd){bd=dd;tgt=o}}}
  if(tgt&&m.hp<m.maxHp*.5){for(const o of G.mobs)if(o.foe===m)o.foeT=0;tgt=null}if(!tgt&&m.hp<m.maxHp&&m.t%300===0)m.hp++;// badly hurt: it breaks off and returns to you
  if(tgt){flyTo(tgt.x+tgt.w/2,m.cd>0?tgt.y-44:tgt.y+tgt.h/2,d.spd*1.6,.12);if(m.cd<=0&&Math.abs(tgt.x+tgt.w/2-mx)<14&&Math.abs(tgt.y+tgt.h/2-my)<16){hurtMob(tgt,d.dmg,m.face*3,m);m.cd=50;sfx('screech');m.vy=-3}}
  else if(m.sit){m.vy=Math.min(m.vy+.3,6);m.vx*=.8}
  else if(dist>40*TS){m.x=p.x;m.y=p.y-20;m.vx=m.vy=0}
  else{// on foot beside you: it walks after you when you move, flies to catch up when you get too far ahead
   // (or climb or drop out of reach), then lands again and waits until you set off
   const feetDy=Math.abs(p.y+p.h-(m.y+m.h)),gx=p.x+p.w/2-p.face*18,wet=isWater(W,tx0,Math.floor((m.y+m.h+2)/TS))||isWater(W,tx0,Math.floor((m.y+m.h/2)/TS));
   if(!m.tf&&(dist>8*TS||feetDy>3*TS||wet||p.inWater))m.tf=1;
   if(m.tf){const hy=p.inWater?p.y-24:p.y+p.h-m.h-6;flyTo(gx,hy,d.spd*(dist>10*TS?1.7:1.2),.1);if(!p.inWater&&!p.fly&&Math.abs(gx-mx)<20&&Math.abs(hy-my)<14&&feetDy<2*TS&&p.ground)m.tf=0;moveEnt(m,false);return}
   m.vy=Math.min(m.vy+.3,6);const dx=gx-mx,moving=Math.abs(p.vx)>.2;
   if(Math.abs(dx)>14&&(moving||Math.abs(dx)>1.5*TS)){m.vx+=(Math.sign(dx)*Math.min(1.7,d.spd)-m.vx)*.3;m.face=Math.sign(dx);if(m.hitWall&&m.ground)m.vy=-3.5;if(m.ground&&m.t%14===0)m.vy=-1.2}
   else{m.vx*=.6;if(Math.abs(m.vx)<.1)m.face=Math.sign(p.x+p.w/2-mx)||m.face}
   moveEnt(m,true);return}
  moveEnt(m,false);return}
 // wild
 // owls are night birds: by day they sit still, and only flutter off if you come right up to them
 if(d.owl&&!isNight()&&m.st!=='carry'){if(dist<3*TS&&m.st!=='fly'){m.st='fly';m.wp=[mx-dir*90,m.y-50];m.flyT=120}if(m.st==='fly'&&--m.flyT<=0)m.st='perch';if(m.st!=='fly'){m.st='perch';m.prey=null;m.vy=Math.min(m.vy+.3,5);m.vx*=.7;if(!leafLand(m,W))moveEnt(m,false);return}}
 if(m.st==='carry'){flyTo(mx+m.face*200,m.y-300,d.spd,.08);moveEnt(m,false);if(m.y<(m.home-30)*TS||dist>60*TS){m.dead=1;if(m.prey)m.prey.dead=1}return}
 if(K==='prey'){
  if(m.st==='feed'){if(!heldRaw(p,d)||G.pStill===0||p.dead){m.st='fly';m.cd=200;m.spooked=1}else{const hx=p.x+p.w/2+p.face*10,hy=p.y+18;flyTo(hx,hy,d.spd*1.3,.12);
    if(Math.hypot(hx-mx,hy-my)<12){const s=heldRaw(p,d);s.n--;if(!s.n)p.inv[p.sel]=null;m.trust=(m.trust||0)+1;sfx('screech');m.st='fly';m.cd=240;m.vy=-4;
     if(m.trust>=(m.need||3)){m.tame=true;petBoost(m);m.owner=G._tgt?(G._tgt.name||'friend'):'host';msg(`The ${d.n.toLowerCase()} trusts you!`,'#ff9ab0');for(let i=0;i<8;i++)G.parts.push({x:mx,y:my,vx:(Math.random()-.5)*1.5,vy:-Math.random()*1.5,c:'#ff6a8a',life:40,g:0})}
     else msg(`The ${d.n.toLowerCase()} snatches the ${d.fisher?'fish':'meat'} and flies off (trust ${m.trust}/${m.need||3})`,'#e8c890')}}
   moveEnt(m,false);return}
  if(m.st==='dive'){const o=m.prey;if(!o||o.dead||!G.mobs.includes(o)||o.hooked||o.landed||(d.fisher&&o.y>topAt(W,Math.floor((o.x+o.w/2)/TS))*TS+40)){m.st='fly';m.prey=null;m.cd=120}else{flyTo(o.x+o.w/2,o.y,d.spd*2,.14);if(Math.abs(o.x+o.w/2-mx)<10&&Math.abs(o.y-my)<12){o.carried=m;m.st='carry';sfx('screech')}}moveEnt(m,false);return}
  if(m.cd<=0&&m.t%20===0){if(heldRaw(p,d)&&G.pStill>60&&dist<26*TS){m.st='feed';moveEnt(m,false);return}
   let best=22*TS,o2=null;for(const o of G.mobs){if(d.fisher?(!o.d.fish||o.d.fry||o.hooked||o.landed||o.y>topAt(W,Math.floor((o.x+o.w/2)/TS))*TS+28):!o.d.prey)continue;if(o.dead||o.carried)continue;const dd=Math.hypot(o.x-mx,o.y-my);if(dd<best&&o.y>m.y){best=dd;o2=o}}if(o2&&Math.random()<.5){m.st='dive';m.prey=o2;sfx('screech');moveEnt(m,false);return}}}
 if(K==='gull'&&gullThief(m,p,W,dist,mx,my,flyTo))return;
 if(K==='gull'){// seagulls glide along the coast, land on dry sand and wander about pecking
  if(dist<5*TS&&m.st!=='fly'){m.st='fly';m.wp=[mx-dir*120,m.y-90];m.vy=-2}
  if(m.st==='land'){const t=m.spot;flyTo(t[0],t[1]-6,d.spd,.1);if(Math.hypot(t[0]-mx,t[1]-6-my)<14){m.st='walk';m.stT=300+Math.random()*600}moveEnt(m,false);if(m.hitWall)m.st='fly';return}
  if(m.st==='walk'){m.vy=Math.min(m.vy+.3,6);if(m.ground){if(m.t%90===0){m.wd=[-1,0,0,1][Math.floor(Math.random()*4)];if(Math.random()<.5)m.peck=24}
    const ax=Math.floor((mx+(m.wd||0)*8)/TS),ay=Math.floor((m.y+m.h+2)/TS);if((W.liq(ax,ay-1)&15)||!SOLID[W.get(ax,ay)])m.wd=-(m.wd||1);m.vx=m.peck>0?0:(m.wd||0)*.35;if(m.vx)m.face=Math.sign(m.vx);if(m.peck===12&&Math.random()<.5)G.parts.push({x:mx+m.face*5,y:m.y+m.h,vx:m.face*.3,vy:-.8,c:'#e2cf8f',life:12,g:.15})}
   if(--m.stT<=0||(W.liq(Math.floor(mx/TS),Math.floor(my/TS))&15)){m.st='fly';m.vy=-2.5}if(Math.random()<.002)sfx('chirp');moveEnt(m,true);return}
  if(m.t%120===0&&Math.random()<.45){const tx=Math.floor(mx/TS);for(let k=0;k<40;k++){const x=tx+Math.round((Math.random()-.5)*80),y=W.skyH2[clamp(x,0,W.w-1)];const id=W.get(x,y);if((id===BID.sand||id===BID.shell_sand)&&!(W.liq(x,y-1)&15)&&!W.get(x,y-1)){m.spot=[x*TS+8,y*TS];m.st='land';break}}}}
 if(K==='jungle'){if(m.st==='eat'){const f=m.food;if(!f||!G.drops.includes(f)){m.st='fly';m.food=null}else{flyTo(f.x+4,f.y,d.spd,.1);if(Math.abs(f.x+4-mx)<10&&Math.abs(f.y-my)<14){f.n--;if(f.n<=0)G.drops.splice(G.drops.indexOf(f),1);m.fed=(m.fed||0)+1;if(!m.need)m.need=4+(Math.random()<.5?1:0);m.st='fly';m.food=null;sfx('chirp');
   if(m.fed>=m.need){m.tame=true;petBoost(m);m.owner=G._tgt?(G._tgt.name||'friend'):'host';msg(`The ${d.n.toLowerCase()} trusts you!`,'#ff9ab0')}else{m.cd=90;G.parts.push({x:mx,y:my-6,vx:0,vy:-.6,c:'#ff9ab0',life:30,g:0});if(Math.hypot(px-mx,py-my)<20*TS)msg(`The ${d.n.toLowerCase()} enjoyed that (${m.fed}/${m.need})`,'#e8c890')}}}moveEnt(m,false);return}
  if(m.t%20===0){let best=14*TS;for(const f of G.drops)if(FRUIT.has(f.k)){const dd=Math.hypot(f.x-mx,f.y-my);if(dd<best){best=dd;m.food=f;m.st='eat'}}}}
 // small birds come down to peck at seeds you've dropped, even right by your feet
 if(K==='small'&&seedPeck(m,W,mx,my,flyTo))return;
 // vultures come down to pick at meat and rotten flesh left lying on the ground
 if(K==='scav'&&seedPeck(m,W,mx,my,flyTo,k=>k==='flesh'||RAWMEAT.has(k)))return;
 // no bird settles on water: one that finds itself over it takes off again
 if((m.st==='perch'||m.st==='walk')&&(isWater(W,tx0,Math.floor((m.y+m.h+2)/TS))||isWater(W,tx0,Math.floor((m.y+m.h/2)/TS)))){m.st='fly';m.wp=null;m.vy=-2.5}
 // small birds flee and land; scavengers and raptors circle overhead
 if(K==='small'&&dist<5*TS){flyTo(mx-dir*80,m.y-60,d.spd*1.6,.15);m.st='fly'}
 else if(m.st==='perch'){m.vy=Math.min(m.vy+.3,5);m.vx*=.7;if(m.ground&&m.t%50===0&&Math.random()<.4){m.vy=-2;m.vx=(Math.random()-.5)*2}if(m.t%300===0&&Math.random()<.5)m.st='fly';if(Math.random()<.004)sfx('chirp')}
 else{if(!m.wp||m.t%140===0||Math.hypot(m.wp[0]-mx,m.wp[1]-my)<16){const alt=K==='small'||K==='jungle'?3+Math.random()*7:10+Math.random()*10;m.wp=[mx+(Math.random()-.5)*(K==='small'?260:420),ground-alt*TS]}
  flyTo(m.wp[0],m.wp[1],d.spd*(K==='scav'?.7:1));if((K==='small'||K==='jungle')&&m.t%400===0&&Math.random()<.5){m.st='perch'}}
 if(m.hitWall)m.wp=null;if(!(m.st==='perch'&&leafLand(m,W)))moveEnt(m,false);if(dist>80*TS)m.dead=1}
// right-clicking a tamed fox: feed it raw rabbit to breed, otherwise tell it to sit or follow
// jars: right click a small fish or a fairy to catch it, a quick right click places a filled jar, hold for 3 s to let it go
export function jarCatch(p,mw){const s=p.inv[p.sel];if(!s||s.k!=='jar')return false;
 for(const m of G.mobs){if(m.dead||!(m.type==='small_fry'||m.type==='fairy'))continue;if(mw.x<m.x-12||mw.x>m.x+m.w+12||mw.y<m.y-12||mw.y>m.y+m.h+12)continue;
  if(Math.hypot(m.x+m.w/2-(p.x+p.w/2),m.y+m.h/2-(p.y+p.h/2))>5*TS){msg('Get closer to catch it','#ccc');return true}
  const out=m.type==='fairy'?'fairy_jar_'+['blue','green','yellow','pink'][m.var||0]:'fish_jar',fx=m.type==='small_fry'&&(m.v||m.tame)?{v:m.v||0,size:+(m.size||1).toFixed(2)}:null;
  netTake(m,()=>{if(!countItem(p,'jar'))return;removeItem(p,'jar',1);const left=fx?addItem(p,out,1,fx):addItem(p,out,1);if(left)dropItem(p.x+6,p.y+10,out,left);sfx('pickup');msg(`Caught it! You got a ${IT[out].n}`,'#9fe0ff')});for(let i=0;i<6;i++)G.parts.push({x:m.x+m.w/2,y:m.y+m.h/2,vx:(Math.random()-.5)*1.5,vy:-Math.random()*1.5,c:'#e8f6ff',life:20,g:0});return true}
 return false}
export function jarPlace(p,tx,ty){const s=p.inv[p.sel];if(!s||!IT[s.k]||!B[IT[s.k].place]||!B[IT[s.k].place].jar)return false;if(!inReach(p,tx,ty))return false;return place(p,s,IT[s.k],tx,ty)}
export function jarRelease(p,mw){const s=p.inv[p.sel];const b=s&&IT[s.k]&&B[IT[s.k].place];if(!b||!b.jar)return false;const W=G.world;
 if(b.jar==='small_fry'){let spot=null;for(let r=0;r<=5&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++){const x=Math.floor(mw.x/TS)+dx,y=Math.floor(mw.y/TS)+dy;if((W.liq(x,y)&15)&&!(W.liq(x,y)&LAVA)&&!W.get(x,y)){spot=[x,y];break}}
  if(!spot){msg('Release the fish into water','#ccc');return true}const o={type:'small_fry',x:spot[0]*TS+4,y:spot[1]*TS+6,v:s.v||0,size:s.size||.8,owner:G.net&&G.net.client?(G.net.myName||'friend'):'host'};if(G.net&&G.net.client)G.net.send(Object.assign({t:'fishput'},o));else putFish(o)}
 else{const f=spawnMob('fairy',p.x+p.face*14,p.y-6);f.var=['blue','green','yellow','pink'].indexOf(s.k.replace('fairy_jar_',''));f.vy=-1}
 use1(p,s);const left=addItem(p,'jar',1);if(left)dropItem(p.x+6,p.y+10,'jar',left);sfx('chirp');msg('Released!','#9fe0ff');return true}
export function interactMob(p,mw){const s=p.inv[p.sel];if(goatClick(p,mw,s))return true;for(const m of G.mobs){if(m.dead||!m.tame||m.d.fish)continue;if(mw.x<m.x-6||mw.x>m.x+m.w+6||mw.y<m.y-8||mw.y>m.y+m.h+6)continue;if(Math.hypot(m.x-p.x,m.y-p.y)>7*TS)continue;
  if(s&&petFood(m,s.k)&&feedPet(p,m,s))return true;
  if(m.d.bird&&s&&((m.d.kind==='jungle'&&FRUIT.has(s.k))||(m.d.kind==='prey'&&rawFor(m.d).has(s.k)))){if(m.love>0)continue;if(m.baby>0){msg('Too young to breed','#ccc');return true}if(m.breedCD>0){msg('It needs a rest before breeding again','#ccc');return true}s.n--;if(!s.n)p.inv[p.sel]=null;m.love=1800;sfx('eat');msg(`The ${m.d.n.toLowerCase()} is in love`,'#ff9ab0');return true}
  if(m.d.bird){m.sit=!m.sit;msg(m.sit?`Your ${m.d.n.toLowerCase()} perches and waits`:`Your ${m.d.n.toLowerCase()} follows you`,'#ffd8a0');return true}
  if(s&&s.k==='raw_rabbit'&&m.d.fox){if(m.love>0)continue;if(m.baby>0){msg('Too young to breed','#ccc');return true}if(m.breedCD>0){msg('It needs a rest before breeding again','#ccc');return true}s.n--;if(!s.n)p.inv[p.sel]=null;m.love=1800;sfx('eat');msg(`The ${m.d.n.toLowerCase()} is in love`,'#ff9ab0');return true}
  m.sit=!m.sit;msg(m.sit?`Your ${m.d.n.toLowerCase()} sits and waits`:`Your ${m.d.n.toLowerCase()} follows you`,'#ffd8a0');return true}return false}
export function interact(p,tx,ty){const W=G.world,id=W.get(tx,ty),b=B[id];if(!inReach(p,tx,ty))return false;
 if(G.fireClick&&G.fireClick(p,tx,ty))return true;
 if(b.warp&&G.warpClick)return G.warpClick(p,tx,ty);
 if(b.lock){const s=p.inv[p.sel];if(!s||s.k!=='skystone_key'){msg('Locked. The keyhole is shaped for a Skystone Key','#ffb070');sfx('click');return true}
  s.n--;if(!s.n)p.inv[p.sel]=null;W.set(tx,ty,BID.skystone_chest);sfx('ignite');for(let i=0;i<14;i++)part(tx*TS+8,ty*TS+8,i%2?'#ffe070':'#fff6c0',2.5,26);msg('The Skystone Chest unlocks','#ffe070');return true}
 if(b.chest){if(G.chestGate&&!G.chestGate(tx,ty))return true;G.openChest={x:tx,y:ty,slots:W.chests.get(ty*W.w+tx)||(()=>{const a=new Array(20).fill(null);W.chests.set(ty*W.w+tx,a);return a})()};sfx('chest');return 'chest'}
 if(b.door){let y0=ty;while(B[W.get(tx,y0-1)].door)y0--;const to=b.pair||(b.door===1?BID.door_open:BID.door_closed);if(B[to].door===1&&overlapsEnt({x:tx*TS,y:y0*TS,w:TS,h:3*TS}))return true;for(let y=y0;B[W.get(tx,y)].door;y++)W.set(tx,y,to);sfx('door');return true}
 if(b.urn){if(b.urn===2)return true;const FL=['torch','blue_torch','flame_torch','lantern'],s=[p.inv[p.sel],p.armor&&p.armor[4]].find(q=>q&&FL.includes(q.k));if(!s){msg('The urn holds cold coals. Light it with a torch or lantern','#e8c890');return true}
  W.set(tx,ty,BID.fire_urn_lit);sfx('ignite');for(let i=0;i<8;i++)part(tx*TS+8,ty*TS+4,i%2?'#ffb040':'#ff6a1a',2,18);
  urnLit(tx,ty);return true}
 if(b.bed){p.spawn={x:tx*TS+2,y:ty*TS-24};p.spawnBed={x:tx,y:ty,dim:W.dim==='ocean'?'ocean':'overworld'};return G.sleepAt(p,tx,ty)}
 return false}
// lying down in a bed (on land or aboard a ship): night only, and not with monsters about
G.sleepAt=(p,tx,ty)=>{
  if(!isNight()){msg('Spawn point set. You can only sleep at night','#8fe0ff');return true}
  if(G.mobs.some(m=>!m.dead&&!m.d.passive&&!m.d.animal&&Math.hypot(m.x-p.x,m.y-p.y)<10*TS)){msg('You can\'t sleep now, monsters are nearby','#ffb070');return true}
  if(G.combatT>0){msg('You can\'t sleep while in danger','#ffb070');return true}
  G.sleep={t:0,x:tx,y:ty};p.vx=0;msg('Spawn point set','#8fe0ff');return true};

// ---------- drops, particles, text ----------
// what a stack carries besides its kind and count (a bucketed fish's bucket, colour and size)
export function exOf(s){if(!s)return null;let o=null;for(const f in s)if(f!=='k'&&f!=='n'){const v=s[f];if(typeof v==='number'||typeof v==='string'||typeof v==='boolean')(o=o||{})[f]=v}return o}
export function dropItem(x,y,k,n,ex){if(!IT[k]||n<=0||G._netApply)return null;const d={x:x-4,y:y-4,w:8,h:8,vx:(Math.random()-.5)*2,vy:-2-Math.random()*1.5,k,n,age:0};if(ex)d.ex=ex;
 if(G.net&&G.net.client){d.pend=1;G.drops.push(d);return d}if(!ex)for(const q of G.drops)if(q.k===k&&!q.ex&&Math.hypot(q.x-x,q.y-y)<12&&q.n<IT[k].stack){q.n+=n;return q}G.drops.push(d);return d}
export function part(x,y,c,sp,life){G.parts.push({x,y,vx:(Math.random()-.5)*sp,vy:(Math.random()-.7)*sp,c,life:life||25+Math.random()*15,g:.15})}
export function addText(x,y,t,c){G.parts.push({x,y,vx:0,vy:-.6,c,life:50,text:t})}
export function updateDrops(){for(let i=G.drops.length-1;i>=0;i--){const d=G.drops[i];d.age++;if(d.net)continue;if(!d.magnet){if(d.ground&&Math.abs(d.vx)<.05&&(d.age+i)%15!==0)continue;
  // in water, things drift down slowly
  if(isWater(G.world,Math.floor((d.x+4)/TS),Math.floor((d.y+4)/TS))){d.vy=d.vy>.55?d.vy*.85:Math.min(d.vy+.03,.55);d.vx*=.9}else d.vy=Math.min(d.vy+.25,6);d.vx*=d.ground?.8:.98;if(Math.abs(d.vx)<.05)d.vx=0;moveEnt(d,false)}else{d.x+=d.vx;d.y+=d.vy;d.vx*=.8;d.vy*=.8;d.magnet=0}if(d.age>36000)G.drops.splice(i,1)}
 for(let i=G.parts.length-1;i>=0;i--){const q=G.parts[i];if(q.swirl){q.a+=.22;q.r*=.985;q.cy-=.35;q.x=q.cx+Math.cos(q.a)*q.r;q.y=q.cy+Math.sin(q.a)*q.r*.45;if(--q.life<=0)G.parts.splice(i,1);continue}q.x+=q.vx;q.y+=q.vy;if(!q.text)q.vy+=q.g;if(--q.life<=0)G.parts.splice(i,1)}if(G.parts.length>600)G.parts.splice(0,G.parts.length-600)}

// ---------- mobs ----------
const RABBIT_COL={1:['#c8a878','#a88858'],2:['#9a9490','#7a746e'],3:['#d8b888','#b8986a'],4:['#f2f2ee','#d2d4d8'],5:['#2e2a2a','#1a1818'],6:['#f2f2ee','#d2d4d8'],7:['#5a4030','#3e2c20'],0:['#c8a878','#a88858']};
export function spawnMob(type,x,y){const d=MOB[type];const m={male:(type==='goat'&&Math.random()<.45)||(type==='deer'&&Math.random()<.45),type,d,x,y,w:d.w,h:d.h,vx:0,vy:0,hp:d.hp,maxHp:d.hp,ground:false,face:1,t:Math.floor(Math.random()*100),cd:60,flash:0,dead:0,so:0,aggro:!d.passive};
 m.ph=Math.random()*6.28;if(type==='fairy')m.var=Math.floor(Math.random()*4);if(type==='jellyfish'){const s=[.7,1,1.45][Math.floor(Math.random()*3)];m.size=s;m.var=Math.floor(Math.random()*3);m.w=Math.round(d.w*s);m.h=Math.round(d.h*s);m.hp=m.maxHp=Math.round(d.hp*s);m.dmgS=Math.round(d.dmg*s)}
 if(type==='rabbit'){const W=G.world,b=W.biome[clamp(Math.floor(x/TS),0,W.w-1)];m.col=RABBIT_COL[b]||RABBIT_COL[2];m.hare=b===3}
 G.mobs.push(m);return m}
// meat from a creature the fire killed comes out cooked
function cookedOf(k){for(const c of['cooked_'+k,'cooked_'+k.replace(/^raw_/,''),'cooked_'+k.replace(/_meat$/,'')])if(IT[c]&&IT[c].type==='food')return c;return k}
export function hurtMob(m,dmg,kb,src){if(m.asleep)wakeBat(m,true);m.seenT=G.tick;if(m.dead||(m.tame&&src!=='mob')||m.ghost)return;if(m.d.heart){if(G.heartHurt)G.heartHurt(m,dmg,kb,src);return}if(m.d.invuln){m.flash=4;return}
 if(src&&src.d){m.foe=src;m.foeT=G.tick+600}else if(src!=='mob')m.foe=null;if(G.net&&G.net.client&&m.netX!=null){G.net.send({t:'hit',id:m.nid,dmg,kb});m.flash=8;sfx('hit');return}if(m.type==='sentinel')m.provoked=1;if(m.d.fish&&!m.d.dmg&&!m.landed&&!m.hooked){if(!m.flee){m.flee=1;m.fade=1;depleteFish(m.x,.25)}return}const d=Math.max(1,Math.round(dmg-(m.d.def||0)*.5));m.hp-=d;m.flash=8;m.vx+=kb;m.vy=Math.min(m.vy,-2.5);m.aggro=true;if(m.type==='deer'&&m.male)m.pursue=(m.pursue||0)+120;if(m.type==='buffalo'){for(const o of G.mobs)if(o.type==='buffalo'&&Math.hypot(o.x-m.x,o.y-m.y)<12*TS){o.angry=900;if(o.st!=='charge')o.st='stomp',o.stT=40}}
 addText(m.x+m.w/2,m.y-4,''+d,'#fff');sfx('hit');for(let i=0;i<4;i++)part(m.x+m.w/2,m.y+m.h/2,m.d.col||'#a22',3);
 if(m.type==='goat'){if(m.male){if(m.st==='graze'||m.st==='rest'){m.st='stomp';m.stT=30}}else m.fear=360}
 if(m.type==='missing'&&m.state==='sob'&&m.hp>0)missingWake(m,G.player,m.x+m.w/2,m.y+m.h/2,90);
 if(m.hp<=0){m.dead=1;G.stats.kills++;if(G.ugDie)G.ugDie(m);if(m.saddle)dropItem(m.x+m.w/2,m.y,'saddle',1);if(m.loot&&IT[m.loot]){dropItem(m.x+m.w/2,m.y+m.h/2,m.loot,1);m.loot=null}if(m.type==='missing'&&m.state!=='sob'){traumatized();if(G.net&&G.net.send)G.net.send({t:'trauma'})}if(m.keyholder){dropItem(m.x+m.w/2,m.y+m.h/2,'skystone_key',1);const C=(G.world.castles||[]).find(c=>c.x===m.castle);if(C)C.key=1;msg('The golem drops a Skystone Key','#ffe070')}if(m.male)dropItem(m.x+m.w/2,m.y+m.h/2,m.type==='deer'?'antler':'goat_horn',m.type==='deer'?1+(Math.random()<.4?1:0):1);if(m.d.fish&&!m.d.fry&&(m.size||1)>=1.25)dropItem(m.x+m.w/2,m.y+m.h/2,m.type+'_fillet',1+Math.floor(((m.size||1)-1)*4));for(const[k,a,b,ch]of m.d.drops)if(Math.random()<ch)dropItem(m.x+m.w/2,m.y+m.h/2,m.burn>0?cookedOf(k):k,a+Math.floor(Math.random()*(b-a+1)));for(let i=0;i<10;i++)part(m.x+m.w/2,m.y+m.h/2,m.d.col||'#888',4);sfx('mobdie')}}
const WATERKIND={zombie:'sink',frostbitten:'sink',stranded:'sink',skeleton:'sink',mummy:'sink',golem:'sink',slime:'slime',ice_slime:'slime',lava_slime:'slime',desert_slime:'slime',spider:'swim',scorpion:'drown'},LANDAI=['walk','critter','goat','deer','buffalo','fox','climb'];
// for walkers stuck underwater: which way along the bottom climbs out by steps of one block or less (0 = no way out)
function exitDir(W,tx,sy){const floor=x=>{for(let y=sy-3;y<sy+48;y++)if(SOLID[W.get(x,y)])return y;return 1e9};let best=0,bk=99;
 for(const s of[-1,1]){let prev=floor(tx);for(let k=1;k<=34&&k<bk;k++){const x=tx+s*k,f=floor(x);if(prev-f>1)break;if(f<=sy){if(k<bk){bk=k;best=s}break}prev=f}}return best}
// slimes and the weather: rain leaves slimes trembling and harmless (desert slimes hiss steam instead of crying),
// and slimes change colour when they cross into or out of the cold lands
function steam(x,y,n){for(let i=0;i<n;i++)G.parts.push({x:x+(Math.random()-.5)*10,y:y+Math.random()*4,vx:(Math.random()-.5)*.5,vy:-.6-Math.random()*.7,c:'rgba(235,235,240,.55)',life:34,g:-.015})}
function emberTrail(m,mx){if(!m.ground&&m.t%2===0)G.parts.push({x:mx-m.vx*2+(Math.random()-.5)*4,y:m.y+m.h-2,vx:-m.vx*.1,vy:-.1,c:Math.random()<.4?'#ff8a2a':'#5a4a40',life:18,g:-.01});
 if(m.ground&&m.wasAir){for(const s of[-1,1])for(let i=0;i<4;i++)G.parts.push({x:mx+s*6,y:m.y+m.h-1,vx:s*(.6+Math.random()*1.2),vy:-.4-Math.random()*.6,c:i%2?'#ff8a2a':'#6a5a50',life:20,g:.02})}m.wasAir=!m.ground}
function slimeWeather(m,W,mx,my){const t=m.type;m.docile=false;if(t!=='slime'&&t!=='ice_slime'&&t!=='desert_slime')return false;
 const tx=Math.floor(mx/TS),ty=Math.floor(my/TS),surf=ty<(W.surf[tx]||0)+8,cold=isCold(W.biome[tx]);
 const want=surf&&t==='slime'&&cold?'ice_slime':surf&&t==='ice_slime'&&!cold?'slime':null;
 if(want){m.morph=(m.morph||0)+1;m.quiver=1;m.vx*=.8;m.vy=Math.min(m.vy+.35,10);moveEnt(m,false);if(m.morph%10===0)G.parts.push({x:mx,y:m.y,vx:(Math.random()-.5),vy:-1,c:MOB[want].col,life:20,g:.1});
  if(m.morph>90){const n=spawnMob(want,m.x,m.y);n.hp=Math.max(1,Math.round(n.maxHp*m.hp/m.maxHp));m.dead=1;sfx('splash')}return true}
 m.morph=0;const WX=G.wx;const wet=!!WX&&WX.type>0&&WX.p>.15&&surf&&!cold&&!covered(tx,ty);
 if(!wet){m.quiver=0;return false}
 m.docile=true;m.quiver=1;m.vx*=.8;m.vy=Math.min(m.vy+.35,10);moveEnt(m,false);
 if(m.t%(m.d.desert?6:9)===0){if(m.d.desert)steam(mx,m.y,1);else G.parts.push({x:mx+(Math.random()<.5?-4:4),y:m.y+4,vx:(Math.random()-.5)*.3,vy:.4,c:m.d.col,life:30,g:.12})}
 return true}
export function updateMobs(){const W=G.world,P0=G.player;let p=P0;G.pStill=(Math.abs(p.vx)<.08&&p.ground&&!p.dead)?(G.pStill||0)+1:0;if(!G.net||G.net.host){if(G.tick%90===0)trySpawnBird();if(G.tick%100===50)trySpawnFish()}
 for(let i=G.mobs.length-1;i>=0;i--){const m=G.mobs[i];if(m.dead||!isFinite(m.x)||!isFinite(m.y)){if(m.dead&&G.bleedGone)G.bleedGone(m);G.mobs.splice(i,1);continue}if(m.ghost)continue;p=(G.pickTarget&&G.pickTarget(m))||P0;if(m.foe){if(m.foe.dead||G.tick>m.foeT||!G.mobs.includes(m.foe)||m.tame)m.foe=null;else if(!m.d.passive&&m.d.dmg>0&&!NOFOE.has(m.d.ai))p=m.foe}G._tgt=p===P0?null:p;m.t++;if(m.inv0>0&&m.d)m.inv0--;if(m.flash>0)m.flash--;if(m.cd>0)m.cd--;
  const px=p.x+p.w/2,py=p.y+p.h/2,mx=m.x+m.w/2,my=m.y+m.h/2,dx=px-mx,dy=py-my,dist=Math.hypot(dx,dy);
  if(dist>120*TS&&!m.tame&&!(m.type==='missing'&&m.state==='chase')){G.mobs.splice(i,1);continue}
  const calm=m.type==='sentinel'&&!m.provoked&&celestialGear(p);const target=!p.dead&&!p.noclip&&m.aggro&&dist<34*TS&&!calm&&aware(m,dist,mx,my,px,py);const ai=m.d.ai,dir=Math.abs(dx)<10?(m.face||1):Math.sign(dx)||1,under=target&&Math.abs(dx)<10;// straight above or below its target: no twitching side to side
  const lq=W.liq(Math.floor(mx/TS),Math.floor(my/TS));const inW=(lq&15)&&!(lq&LAVA);
   // creatures that can't swim count as in the water once their feet are in it, so they don't hover on the surface
   const lqF=W.liq(Math.floor(mx/TS),Math.floor((m.y+m.h-1)/TS)),feetW=(lqF&15)&&!(lqF&LAVA);
  if(m.d.passive&&(ai==='critter'||ai==='goat')){if(m.t%40===0)m.shelter=seekShelter(m);}else m.shelter=null;
  const wk=WATERKIND[m.type]||(m.d.animal&&LANDAI.includes(ai)?'swim':null);
  animalCalls(m,target,dist);
  if(m.type==='bat'&&batAI(m,W)){}
  else if(G.ugAI&&G.ugAI(m,p,W,inW,dist,mx,my)){}
  else if(G.oceanAI&&G.oceanAI(m,p,W,inW,dist,mx,my)){}
  else if(m.dissolve){// a slime melting away on the bottom
   m.dissolve++;m.vy=Math.min(m.vy+.05,.5);m.vx*=.85;moveEnt(m,false);if(m.t%4===0)G.parts.push({x:mx+(Math.random()-.5)*m.w,y:m.y+m.h*Math.random(),vx:(Math.random()-.5)*.4,vy:-.5-Math.random()*.6,c:Math.random()<.5?(m.d.col||'#5ad65a'):'rgba(220,240,255,.8)',life:24,g:-.02});if(m.d.desert&&m.t%3===0)steam(mx,m.y,2);if(m.dissolve>70)m.dead=1}
  else if((inW||feetW)&&wk==='sink'){// the undead can't swim: they sink and trudge along the bottom
   m.vy=Math.min(m.vy+.12,1.3);let go=0;if(m.t%60===0||m.exitD===undefined){const tx=Math.floor(mx/TS);let sy=Math.floor(my/TS);while(sy>0&&(W.liq(tx,sy-1)&15))sy--;m.exitD=exitDir(W,tx,sy)}
   if(target){go=dir;m.face=dir}else if(m.exitD){go=m.exitD;m.face=go}else{if(m.t%180===0)m.wd=[-1,0,1][Math.floor(Math.random()*3)];go=m.wd||0;if(go)m.face=go}
   m.vx+=(go*m.d.spd*.35-m.vx)*.1;moveEnt(m,true);if(m.t%40===0)G.parts.push({x:mx+m.face*3,y:m.y+4,vx:0,vy:-.6,c:'rgba(210,235,255,.75)',life:30,g:-.02})}
  else if(inW&&wk==='drown'){// scorpions can't swim: they sink slowly and crawl for the nearest edge, drowning if they can't reach one
   m.vy=Math.min(m.vy+.06,.7);const tx=Math.floor(mx/TS);let sy=Math.floor(my/TS);while(sy>0&&(W.liq(tx,sy-1)&15))sy--;
   if(m.t%60===0||m.shore===undefined){m.shore=exitDir(W,tx,sy);if(!m.shore&&m.t%180===0)m.wd=-(m.wd||1)}
   m.vx+=((m.shore||m.wd||1)*m.d.spd*.3-m.vx)*.1;m.face=Math.sign(m.vx)||m.face;moveEnt(m,true);m.air=(m.air||0)+1;
   if(m.t%25===0)G.parts.push({x:mx,y:m.y,vx:0,vy:-.6,c:'rgba(210,235,255,.75)',life:30,g:-.02});if(m.air>900&&m.t%40===0)hurtMob(m,6,0)}
  else if((inW||feetW)&&wk==='slime'){// slimes sink like stones, then dissolve once they touch bottom
   m.vy=Math.min(m.vy+.15,1.6);m.vx*=.9;moveEnt(m,false);if(m.ground)m.dissolve=1}
  else if(m.outT>0&&!inW&&wk==='swim'){// clambering out onto the bank
   m.outT--;m.vy=Math.min(m.vy+.4,10);m.vx=m.shore*1.4;m.face=m.shore;moveEnt(m,true);if(m.ground)m.outT=0}
  else if(inW&&wk==='swim'){// animals paddle up to the surface and make for the nearest shore
   let tx=Math.floor(mx/TS);const ry=Math.floor(my/TS);if(!(W.liq(tx,ry)&15))tx=(W.liq(tx-1,ry)&15)?tx-1:tx+1;let sy=ry;while(sy>0&&(W.liq(tx,sy-1)&15))sy--;const want=sy*TS-m.h*.3;
   m.vy+=(want-m.y)*.012;m.vy*=.93;m.vy=clamp(m.vy,-1.6,4);
   if(m.t%30===0||m.shore===undefined){m.shore=0;for(let d=1;d<=30&&!m.shore;d++)for(const s of[-1,1]){const x=tx+s*d;if(SOLID[W.get(x,sy)]||(!(W.liq(x,sy)&15)&&SOLID[W.get(x,sy+1)])){m.shore=s;break}}if(!m.shore)m.shore=m.face||1}
   const sp=.7*(m.d.spd>1.6?1.1:1);m.vx+=(m.shore*sp-m.vx)*.08;m.face=m.shore;const ox=m.vx;moveEnt(m,false);if(m.hitWall&&Math.abs(m.y-want)<12){m.vy=-5.2;m.vx=m.shore*1.4;m.outT=90}
   if(m.t%14===0&&Math.abs(m.y-want)<8)G.parts.push({x:mx-m.face*m.w/2,y:sy*TS,vx:-m.face*.3,vy:-.3,c:'rgba(220,240,255,.8)',life:14,g:.05})}
  else if(ai==='scorp'){// neutral: wanders, warns anyone who comes near by trembling and backing off, and stings whoever walks into it
   if(!inW)m.air=0;m.vy=Math.min(m.vy+.4,10);if(m.strike>0)m.strike--;if(m.shake>0)m.shake--;
   const near=!p.dead&&Math.abs(dy)<2*TS&&dist<5*TS,touch=!p.dead&&m.x<p.x+p.w+4&&m.x+m.w>p.x-4&&m.y<p.y+p.h&&m.y+m.h>p.y;
   if(touch&&!(m.cd>0)){m.face=dir;m.strike=16;m.cd=70;hurtPlayer(m.d.dmg,m);p.vx=dir*5;p.vy=-3;sfx('hit')}
   else if(near){m.face=dir;m.shake=10;m.vx+=(-dir*.22-m.vx)*.1}
   else{if(m.t%200===0||m.wd===undefined)m.wd=[-1,0,0,1][Math.floor(Math.random()*4)];m.vx+=((m.wd||0)*m.d.spd*.5-m.vx)*.08;if(m.vx)m.face=Math.sign(m.vx)||m.face}
   moveEnt(m,true)}
  else if(ZOMBIES.has(m.type)&&zombieSnack(m,W,mx,my)){}
  else if(ai==='walk'||ai==='climb'){if(!inW)m.air=0;const s=m.d.spd*(inW?.6:1);if(m.scared>0){m.scared--;m.vx+=(-dir*s*1.2-m.vx)*.15;m.face=-dir}else if(under){m.vx*=.6}else if(target){m.vx+=(dir*s-m.vx)*.15;m.face=dir}else{if(m.t%180===0)m.wd=[-1,0,1][Math.floor(Math.random()*3)];m.vx+=((m.wd||0)*s*.4-m.vx)*.1;if(m.vx)m.face=Math.sign(m.vx)}
   m.vy=Math.min(m.vy+(inW?.15:.4),inW?2:11);if(m.hitWall&&m.ground)m.vy=-6.5;if(ai==='climb'&&m.hitWall)m.vy=-2.4;moveEnt(m,true)}
  else if(ai==='hop'&&slimeWeather(m,W,mx,my)){}
  else if(ai==='hop'){m.vy=Math.min(m.vy+.35,10);if(m.d.desert)emberTrail(m,mx);if(m.ground){m.vx*=.7;if(m.cd<=0){m.cd=50+Math.random()*50;const d2=target?dir:(Math.random()<.5?-1:1);m.vx=d2*m.d.spd;m.vy=-5-Math.random()*2.5;m.face=d2}}moveEnt(m,false)}
  else if(m.carried){const c2=m.carried;if(c2.dead||!G.mobs.includes(c2)){m.carried=null}else{m.x=c2.x+c2.w/2-m.w/2;m.y=c2.y+c2.h-2;m.vx=m.vy=0}}
  else if(ai==='bird'){birdAI(m,p,W,dist,dir,px,py,mx,my);if(!(m.d.fisher&&m.prey)&&isWater(W,Math.floor((m.x+m.w/2)/TS),Math.floor((m.y+m.h*.6)/TS))){m.vy=Math.min(m.vy,-1.6);m.y-=1.5}}
  else if(ai==='fish')fishAI(m,p,W,inW,dist,mx,my);
  else if(ai==='critter'){m.vy=Math.min(m.vy+.4,10);if(m.fear>0)m.fear--;const fx2=m.fear>0?Math.sign(mx-m.fearX)||1:0,flee=dist<5*TS||m.fear>0;if(flee){const fd=fx2||-dir;m.vx=fd*m.d.spd;m.face=fd;if(m.ground&&m.t%30===0)m.vy=-4}else{if(m.t%120===0)m.wd=[-1,0,1][Math.floor(Math.random()*3)];m.vx=m.shelter!=null?m.shelter*1.1:(m.wd||0)*.7;if(m.vx)m.face=Math.sign(m.vx)}if(m.hitWall&&m.ground)m.vy=-5;moveEnt(m,true)}
  else if(ai==='fly'||ai==='ghost'||ai==='flyshoot'){const s=m.d.spd;let tx=0,ty=0;
   if(target){if(ai==='flyshoot'){const want=7*TS;tx=dist>want?dx/dist:-dx/dist*.6;ty=(dy-3*TS)/Math.max(1,Math.abs(dy-3*TS))*.6;if(m.cd<=0&&dist<16*TS){m.cd=110;const a=Math.atan2(dy,dx);const ft=m.d.shot==='fireball'||m.d.shot==='skybolt';G.proj.push({t:m.d.shot,x:mx,y:my,vx:Math.cos(a)*(ft?3.2:4),vy:Math.sin(a)*(ft?3.2:4),dmg:m.d.dmg*.8,life:200,g:0});sfx('shoot')}}
    else{tx=dx/dist;ty=dy/dist}}else{tx=Math.sin(m.t*.02);ty=Math.cos(m.t*.031)*.5}
   m.vx+=(tx*s+Math.sin(m.t*.1)*.3-m.vx)*.06;m.vy+=(ty*s+Math.cos(m.t*.13)*.3-m.vy)*.06;m.face=Math.sign(m.vx)||1;
   if(ai==='ghost'){m.x+=m.vx;m.y+=m.vy}else{const ox=m.vx,oy=m.vy;moveEnt(m,false);if(m.hitWall)m.vx=-ox*.6;if(m.vy===0&&oy!==0)m.vy=-oy*.6}}
  else if(ai==='fox'){m.vy=Math.min(m.vy+.4,10);if(m.love>0){m.love--;if(m.t%20===0)G.parts.push({x:mx,y:m.y-4,vx:(Math.random()-.5)*.3,vy:-.5,c:'#ff6a8a',life:30,g:0})}if(m.breedCD>0)m.breedCD--;if(m.baby>0)m.baby--;
   const go=(tx,sp)=>{const d2=Math.sign(tx-mx);m.vx+=(d2*sp-m.vx)*.15;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);if(m.hitWall&&m.ground)m.vy=-6};
   if(m.tame){if(dist>40*TS){m.x=p.x;m.y=p.y+p.h-m.h;m.vx=0}else if(m.sit){m.vx*=.6}else if(dist>4*TS)go(px,m.d.spd*(dist>10*TS?1.4:1));else{m.vx*=.8}
    if(m.love>0&&!(m.breedCD>0)&&!m.baby){const mate=G.mobs.find(o=>o!==m&&o.d.fox&&o.tame&&o.love>0&&!(o.breedCD>0)&&!o.baby&&Math.hypot(o.x-m.x,o.y-m.y)<7*TS);
     if(mate){const t2=m.type===mate.type?m.type:(m.type==='cream_fox'||mate.type==='cream_fox')?(Math.random()<.5?m.type:mate.type):'cream_fox';const k=spawnMob(t2,(m.x+mate.x)/2,Math.min(m.y,mate.y));k.tame=true;k.baby=9000;
      m.love=mate.love=0;m.breedCD=mate.breedCD=6000;for(let i=0;i<10;i++)G.parts.push({x:k.x+8,y:k.y,vx:(Math.random()-.5)*2,vy:-Math.random()*2,c:'#ff6a8a',life:40,g:.05});msg(`A baby ${MOB[t2].n.toLowerCase()} was born!`,'#ff9ab0');sfx('pickup')}}}
   else{if(m.spook>0)m.spook--;
    if(m.t%15===0){m.food=null;let best=12*TS;for(const d2 of G.drops)if(d2.k==='raw_rabbit'){const dd=Math.hypot(d2.x-mx,d2.y-my);if(dd<best){best=dd;m.food=d2}}
     m.prey=null;if(!m.food&&m.cd<=0){let bp=16*TS;for(const o of G.mobs)if(o.d.prey&&!o.dead){const dd=Math.hypot(o.x-mx,o.y-my);if(dd<bp){bp=dd;m.prey=o}}}}
    const moving=Math.abs(p.vx)>.35||!p.ground;
    if(m.food&&!G.drops.includes(m.food))m.food=null;
    if(m.food&&m.spook<=0){if(moving&&dist<9*TS){m.spook=300;m.food=null;sfx('bleat')}else{const fx3=m.food.x+4;go(fx3,.55);if(Math.abs(fx3-mx)<10&&Math.abs(m.food.y-my)<24){m.food.n--;if(m.food.n<=0)G.drops.splice(G.drops.indexOf(m.food),1);m.tame=true;m.owner=G._tgt?(G._tgt.name||'friend'):'host';m.food=null;msg(`The ${m.d.n.toLowerCase()} trusts you!`,'#ff9ab0');for(let i=0;i<8;i++)G.parts.push({x:mx,y:m.y,vx:(Math.random()-.5)*1.5,vy:-Math.random()*1.5,c:'#ff6a8a',life:40,g:0})}}}
    else if(m.spook>0||dist<(moving?7:4)*TS){const fd=-dir;m.vx+=(fd*m.d.spd*1.2-m.vx)*.2;m.face=fd;if(m.hitWall&&m.ground)m.vy=-6}
    else if(m.prey&&!m.prey.dead){const o=m.prey;go(o.x+o.w/2,m.d.spd*1.15);o.fear=40;o.fearX=mx;if(Math.abs(o.x+o.w/2-mx)<12&&Math.abs(o.y-m.y)<14){o.dead=1;for(let i=0;i<6;i++)part(o.x+5,o.y+5,'#b02828',2);m.prey=null;m.cd=900}}
    else{if(m.t%160===0||m.wd===undefined)m.wd=[-1,0,0,1][Math.floor(Math.random()*4)];m.vx+=((m.wd||0)*.6-m.vx)*.1;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);if(m.hitWall&&m.ground)m.vy=-6}}
   moveEnt(m,true)}
  else if(ai==='deer'){m.vy=Math.min(m.vy+.4,10);m.st=m.st||'graze';if(m.st!=='graze')m.eat=0;const near=!p.dead&&dist<8*TS&&Math.abs(dy)<5*TS;
   // the player chasing a buck builds up its temper; push it far enough and it turns and charges
   if(m.male&&near&&Math.abs(p.vx)>.5&&Math.sign(p.vx)===Math.sign(mx-px))m.pursue=(m.pursue||0)+2;else if(m.pursue>0)m.pursue-=.5;
   if(m.st==='charge'){m.vx+=(m.face*3.6-m.vx)*.25;if(m.hitWall&&m.ground)m.vy=-6.5;if(G.tick%4===0)part(mx-m.face*10,m.y+m.h,'#8a7656',2,14);
    if(!p.dead&&m.x<p.x+p.w&&m.x+m.w>p.x&&m.y<p.y+p.h&&m.y+m.h>p.y){const hit=p.inv0<=0;hurtPlayer(m.d.dmg,m);if(hit){p.vx=m.face*6;p.vy=-4.5}m.st='flee';m.stT=150;m.pursue=0}
    if(--m.stT<=0){m.st='flee';m.stT=120;m.pursue=0}}
   else if(m.male&&m.pursue>180&&near){m.st='charge';m.stT=80;m.face=dir;sfx('stomp');for(let i=0;i<6;i++)part(mx,m.y+m.h,'#8a7656',2,16)}
   else if(near||m.st==='flee'){m.eat=0;if(m.st==='flee'&&--m.stT<=0&&!near)m.st='graze';else if(near)m.st='flee',m.stT=Math.max(m.stT||0,60);const fd=Math.sign(mx-px)||1;m.vx+=(fd*m.d.spd-m.vx)*.2;m.face=fd;if(m.hitWall&&m.ground)m.vy=-7;else if(m.ground&&m.t%40===0&&Math.abs(m.vx)>1.5)m.vy=-3.5}
   else{m.eat=m.t%300<120;if(m.eat)m.vx*=.85;else{if(m.t%180===0||m.wd===undefined)m.wd=[-1,0,0,1][Math.floor(Math.random()*4)];m.vx+=((m.wd||0)*.5-m.vx)*.08;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);if(m.hitWall&&m.ground)m.vy=-6.5}}
   moveEnt(m,true)}
  else if(ai==='buffalo'){m.vy=Math.min(m.vy+.4,10);m.st=m.st||'graze';if(m.st!=='graze')m.eat=0;if(m.angry>0)m.angry--;
   const wander=sp=>{if(m.t%200===0||m.wd===undefined)m.wd=[-1,0,0,0,1][Math.floor(Math.random()*5)];const tgt=m.shelter!=null?m.shelter*.8:(m.wd||0)*sp;m.vx+=(tgt-m.vx)*.08;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);if(m.hitWall&&m.ground)m.vy=-6.5};
   if(m.st==='graze'){if(m.t%260<90){m.vx*=.85;m.eat=1}else{m.eat=0;wander(.4)}if(m.t%400===0&&Math.random()<.4)sfx('moo');if(m.angry>0&&!p.dead&&dist<14*TS&&Math.abs(p.y+p.h-(m.y+m.h))<3*TS){m.st='stomp';m.stT=50}}
   else if(m.st==='stomp'){m.eat=0;m.vx*=.5;m.face=dir;if(m.stT%12===0){sfx('stomp');for(let i=0;i<5;i++)part(mx+m.face*14,m.y+m.h,'#8a7656',2,18)}if(--m.stT<=0){m.st='charge';m.stT=90;m.face=dir}}
   else if(m.st==='charge'){m.vx+=(m.face*3.8-m.vx)*.25;if(m.hitWall&&m.ground)m.vy=-6.5;if(G.tick%3===0)part(mx-m.face*14,m.y+m.h,'#8a7656',2,14);
    // a charge that's going nowhere (a ledge, a gap, you out of reach above or below) peters out, and its temper cools
    m.stall=Math.abs(m.x-(m.lastX??m.x))<.6?(m.stall||0)+1:0;m.lastX=m.x;if(m.stall>25||(Math.abs(p.y+p.h-(m.y+m.h))>3*TS&&m.stT<60)){m.st='rest';m.stT=140;m.stall=0;m.angry=Math.max(0,m.angry-450);m.vx=0}
    if(!p.dead&&m.x<p.x+p.w&&m.x+m.w>p.x&&m.y<p.y+p.h&&m.y+m.h>p.y){const hit=p.inv0<=0;hurtPlayer(m.d.dmg,m);if(hit){p.vx=m.face*7.5;p.vy=-5}m.st='rest';m.stT=120;m.vx=-m.face*1.2}
    if(--m.stT<=0){m.st='rest';m.stT=100}}
   else{wander(.25);if(--m.stT<=0)m.st=m.angry>0&&!p.dead&&Math.abs(p.y+p.h-(m.y+m.h))<3*TS?'stomp':'graze',m.stT=50}
   moveEnt(m,true)}
  else if(ai==='gator'){m.vy=Math.min(m.vy+(inW?.12:.4),inW?1.5:10);if(m.biteT>0)m.biteT--;
   if(m.st==='leave'){m.vx+=(m.face*.7-m.vx)*.1;if(--m.stT<=0)m.st=null}
   else{if(m.t%240===0||m.wd===undefined)m.wd=[-1,0,0,1][Math.floor(Math.random()*4)];m.vx+=((m.wd||0)*m.d.spd*(inW?1.6:1)-m.vx)*.06;if(Math.abs(m.vx)>.05)m.face=Math.sign(m.vx)}
   if(inW&&m.t%3===0)m.vy=Math.min(m.vy,.2);
   // bites anything at its snout that isn't above it, then loses interest
   const snout=m.face>0?m.x+m.w:m.x,feet=p.y+p.h;if(!p.dead&&m.cd<=0&&feet>m.y+2&&p.y<m.y+m.h&&Math.abs((p.x+p.w/2)-snout)<16){m.face=Math.sign((p.x+p.w/2)-mx)||m.face;m.biteT=16;m.cd=110;sfx('chomp');hurtPlayer(m.d.dmg,m);if(p.inv0>0){p.vx=m.face*4;p.vy=-3}m.st='leave';m.stT=120;m.face=-m.face}
   if(m.hitWall&&m.ground&&!inW)m.wd=-(m.wd||1);moveEnt(m,false)}
  else if(ai==='goat'&&(m.tame?goatTame(m,p,W,dist,dir,px,py,mx,my):goatLure(m,p,W,dist,mx,my))){}
  else if(ai==='goat'){m.vy=Math.min(m.vy+.4,10);const wander=sp=>{if(m.t%150===0||m.wd===undefined)m.wd=[-1,0,0,1][Math.floor(Math.random()*4)];m.vx+=((m.shelter!=null?m.shelter*.9:(m.wd||0)*sp)-m.vx)*.1;if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);if(m.hitWall&&m.ground)m.vy=-6};
   if(!m.male){if(m.fear>0)m.fear--;if(!p.dead&&(dist<7*TS||m.fear>0)){if(m.t%90===0)sfx('bleat');m.vx+=(-dir*m.d.spd*1.6-m.vx)*.2;m.face=-dir;if(m.hitWall&&m.ground)m.vy=-6.5}else wander(.5)}
   else{m.st=m.st||'graze';
    if(m.st==='graze'){wander(.45);if(m.cd<=0&&!p.dead&&dist<10*TS&&Math.abs(dy)<4*TS){m.st='stomp';m.stT=56;m.vx=0}}
    else if(m.st==='stomp'){m.vx*=.5;m.face=dir;if(m.stT%14===0){sfx('stomp');for(let i=0;i<4;i++)part(mx+m.face*8,m.y+m.h,'#9a8a6a',2,18)}if(--m.stT<=0){m.st='charge';m.stT=80;m.face=dir}}
    else if(m.st==='charge'){m.vx+=(m.face*3.5-m.vx)*.3;if(m.hitWall&&m.ground)m.vy=-6.5;if(G.tick%4===0)part(mx-m.face*8,m.y+m.h,'#9a8a6a',2,14);
     if(!p.dead&&m.x<p.x+p.w&&m.x+m.w>p.x&&m.y<p.y+p.h&&m.y+m.h>p.y){const hit=p.inv0<=0;hurtPlayer(m.d.dmg,m);if(hit){p.vx=m.face*6.5;p.vy=-4.5}m.st='rest';m.stT=110;m.vx=-m.face*1.5}
     if(--m.stT<=0){m.st='rest';m.stT=90}}
    else{wander(.3);if(--m.stT<=0){m.st='graze';m.cd=150}}}
   moveEnt(m,true)}
  else if(ai==='missing')missingAI(m,p,W,dist,dir,px,py,mx,my);
  else if(ai==='fairy'){// hovers a few blocks above island ground, darting away from people
   const gy=(x)=>{const t=Math.floor(x/TS);for(let y=Math.floor(my/TS);y<Math.floor(my/TS)+16;y++)if(SOLID[W.get(t,y)])return y;return -1};
   if(m.t%150===0||!m.wd)m.wd=Math.random()<.5?-1:1;const g0=gy(mx),ahead=gy(mx+m.wd*3*TS);if(ahead<0)m.wd=-m.wd;
   let tvx=m.wd*m.d.spd*.6,tvy=0;if(g0>=0){const want=(g0-2.6)*TS+Math.sin(m.t*.05+m.ph)*10;tvy=clamp((want-my)*.05,-1.2,1.2)}else tvy=-.6;
   if(dist<3*TS){tvx=-dir*1.3;tvy=-.6}
   m.vx+=(tvx-m.vx)*.08;m.vy+=(tvy-m.vy)*.08;const ox=m.vx;moveEnt(m,false);if(m.hitWall)m.wd=-Math.sign(ox||1);if(Math.abs(m.vx)>.05)m.face=Math.sign(m.vx);
   if(m.t%9===0)G.parts.push({x:mx+(Math.random()-.5)*4,y:my+2,vx:(Math.random()-.5)*.3,vy:.25,c:['#8ad8ff','#9af0a0','#fff090','#ffa8e0'][m.var||0],life:26,g:0})}
  else if(ai==='golem'){// guards its castle: chases intruders on the grounds, otherwise walks a short patrol
   const H=m.home||{x:mx/TS,y:my/TS},onGround=Math.abs(px/TS-H.x)<(H.r||16)&&Math.abs(py/TS-H.y)<10;let goal=0;
   if(!p.dead&&onGround&&dist<16*TS){goal=dir*m.d.spd;m.face=dir}else{const hx=H.x*TS;if(Math.abs(mx-hx)>6*TS)goal=Math.sign(hx-mx)*m.d.spd*.6;else{if(m.t%200===0)m.wd=[-1,0,1][Math.floor(Math.random()*3)];goal=(m.wd||0)*m.d.spd*.4}if(goal)m.face=Math.sign(goal)}
   m.vx+=(goal-m.vx)*.1;m.vy=Math.min(m.vy+.45,11);if(m.hitWall&&m.ground)m.vy=-7;moveEnt(m,true);if(m.ground&&Math.abs(m.vx)>.3&&m.t%28===0&&dist<20*TS)sfx('dig',1)}
  else if(ai==='jelly'){// drifts up and down on its own slow pulse; stings anything it touches
   if(inW){const pulse=Math.sin(m.t*.035+m.ph);m.vy+=(pulse*.32-m.vy)*.04;m.vx+=(Math.sin(m.t*.006+m.ph*2)*.12-m.vx)*.02;
    const up=W.liq(Math.floor(mx/TS),Math.floor((m.y-3)/TS)),dn=W.get(Math.floor(mx/TS),Math.floor((m.y+m.h+3)/TS));if(!(up&15)&&m.vy<0)m.vy=.2;if(SOLID[dn]&&m.vy>0)m.vy=-.2;moveEnt(m,false)}
   else{m.vy=Math.min(m.vy+.35,8);m.vx*=.9;moveEnt(m,false)}}
  else if(ai==='castaway'){// a drowned sailor: drifts near its wreck, swims slowly after swimmers
   const tg=!p.dead&&p.inWater&&dist<15*TS;
   if(inW){if(tg){m.vx+=(dx/dist*m.d.spd-m.vx)*.035;m.vy+=(dy/dist*m.d.spd-m.vy)*.035}else{m.vx+=(Math.sin(m.t*.007+(m.ph||0))*.3-m.vx)*.02;m.vy+=(Math.sin(m.t*.011)*.15-m.vy)*.03}
    const nlq=W.liq(Math.floor(mx/TS),Math.floor((m.y-2)/TS));if(!(nlq&15)&&m.vy<0)m.vy=.4;m.swim=1}
   else{m.swim=0;m.vy=Math.min(m.vy+.4,10);const dir=Math.sign(dx)||1;m.vx+=(dir*.5-m.vx)*.1;if(m.hitWall&&m.ground)m.vy=-6}
   if(Math.abs(m.vx)>.05)m.face=Math.sign(m.vx);moveEnt(m,!inW)}
  else if(ai==='swim'){if(inW){if(target&&p.inWater){m.vx+=(dx/dist*m.d.spd-m.vx)*.05;m.vy+=(dy/dist*m.d.spd-m.vy)*.05}else{m.vx+=(Math.sin(m.t*.01)*1-m.vx)*.03;m.vy*=.95}
    const nlq=W.liq(Math.floor((mx)/TS),Math.floor((m.y-2)/TS));if(!(nlq&15)&&m.vy<0)m.vy=.5}else{m.vy=Math.min(m.vy+.4,10);m.vx*=.9;if(m.ground&&m.t%40===0)m.vy=-3}
   m.face=Math.sign(m.vx)||m.face;moveEnt(m,false)}
  m.so*=.6;if(m.d.ai!=='fly'&&m.d.ai!=='ghost'&&m.d.ai!=='flyshoot'&&spikesUnder(m)){m.vx*=.5;if(m.landVy>4)hurtMob(m,Math.round(12+m.landVy*3),0);else if(m.t%30===0)hurtMob(m,8,0)}
  if(m.landVy){if(!(m.d.bird||m.d.fish||m.d.ai==='critter'||m.d.ai==='fox'||m.d.ai==='fairy'||(m.d.animal&&m.w<=12)))trample(m);m.landVy=0}// birds and small animals are too light to trample crops
  if(!m.d.passive&&!p.dead&&m.d.dmg>0&&!(m.scared>0)&&!calm&&ai!=='scorp'&&!m.docile&&!m.d.noTouch&&!(m.eatT>0)){if(m.x<p.x+p.w&&m.x+m.w>p.x&&m.y<p.y+p.h&&m.y+m.h>p.y){if(m.type==='jellyfish'){if(p.inWater&&!(m.cd>0)){hurtPlayer(m.dmgS||m.d.dmg,m);m.cd=50;msg('Stung by a jellyfish!','#ff9ad0')}}else hurtPlayer(m.d.dmg,m)}}
  if(G.combatT>0&&target&&!m.d.passive&&dist<12*TS)G.combatT=Math.max(G.combatT,180)}G._tgt=null}

// ---------- projectiles ----------
export function updateProj(){const W=G.world,p=G.player;
 for(let i=G.proj.length-1;i>=0;i--){if(G.proj[i].net){const q=G.proj[i];q.x+=q.vx||0;q.y+=q.vy||0;continue}if(G.proj[i].t==='boomerang'){const q=G.proj[i];q.spin+=.5;if(q.out>0){q.out--;if(SOLID[W.get(Math.floor(q.x/TS),Math.floor(q.y/TS))])q.out=0}else{const tx=p.x+p.w/2,ty=p.y+16,dx=tx-q.x,dy=ty-q.y,l=Math.hypot(dx,dy)||1;q.vx+=(dx/l*8.5-q.vx)*.18;q.vy+=(dy/l*8.5-q.vy)*.18;if(l<14||p.dead){G.proj.splice(i,1);continue}}q.x+=q.vx;q.y+=q.vy;if(G.tick%6===0)sfx('reel');
   // it can strike the same creature once on the way out and once more on the way back
   const HS=q.out>0?q.hit:(q.hit2||(q.hit2=new Set()));for(const m of G.mobs){if(m.dead||m.tame||HS.has(m))continue;if(q.x>m.x-4&&q.x<m.x+m.w+4&&q.y>m.y-4&&q.y<m.y+m.h+4){HS.add(m);hurtMob(m,q.dmg,Math.sign(q.vx)*3)}}if(--q.life<=0)G.proj.splice(i,1);continue}const q=G.proj[i];q.vy+=q.g||0;
  if(q.t==='ball'){q.life--;if(q.life<=0&&!q.drop){q.drop=1;q.life=300}if(q.drop){q.vy+=.3;q.vx*=.985}let rm=q.life<=0;const sp=Math.hypot(q.vx,q.vy),n=Math.max(1,Math.ceil(sp/6));
   for(let k=0;k<n&&!rm;k++){q.x+=q.vx/n;q.y+=q.vy/n;const tx=Math.floor(q.x/TS),ty=Math.floor(q.y/TS),id=W.get(tx,ty);
    if(SOLID[id]){rm=true;for(let j=0;j<3;j++)part(q.x-q.vx/n,q.y-q.vy/n,texCol(id),2.5,14);break}
    for(const m of G.mobs){if(m.dead||!(q.x>m.x-1&&q.x<m.x+m.w+1&&q.y>m.y&&q.y<m.y+m.h))continue;const it=IT[q.gun];let d=q.dmg;
     // a matchlock round punches through: full damage to the first two it hits, 55% to a third, where it stops
     if(it.pierce){q.hitSet=q.hitSet||new Set();if(q.hitSet.has(m))continue;q.hitSet.add(m);const nth=q.hitSet.size;if(it.ranged){const dist=Math.hypot(q.x-q.x0,q.y-q.y0);d*=.75+.75*Math.min(1,dist/(28*TS))}if(nth>it.pierce)d*=.55;G.hitKind='shot';hurtMob(m,d,Math.sign(q.vx)*3.5);G.hitKind=null;for(let j=0;j<4;j++)part(q.x,q.y,'#ffd070',2,10);if(nth>it.pierce){rm=true;break}continue}
     if(it.ranged){const dist=Math.hypot(q.x-q.x0,q.y-q.y0);d*=.75+.75*Math.min(1,dist/(28*TS))}
     G.hitKind='shot';hurtMob(m,d,Math.sign(q.vx)*(q.pel>1?1.6:3.5));G.hitKind=null;
     if(q.pel>1){let h=G.shotHits.get(q.shot);if(!h){h=new Map();G.shotHits.set(q.shot,h);if(G.shotHits.size>40)G.shotHits.delete(G.shotHits.keys().next().value)}const c=(h.get(m)||0)+1;h.set(m,c);if(c===q.pel&&!m.dead){G.hitKind='shot';hurtMob(m,q.dmg*q.pel*it.bonus,Math.sign(q.vx)*4);G.hitKind=null;addText(m.x+m.w/2,m.y-12,'POINT BLANK','#ffd040')}}
     rm=true;break}}
   if(rm)G.proj.splice(i,1);continue}
  q.x+=q.vx;q.y+=q.vy;q.life--;let rm=q.life<=0;
  if(q.t==='molotov'){q.spin+=.3;let hit=SOLID[W.get(Math.floor(q.x/TS),Math.floor(q.y/TS))]||isWater(W,Math.floor(q.x/TS),Math.floor(q.y/TS))||rm;for(const m of G.mobs)if(!m.dead&&!m.tame&&q.x>m.x-2&&q.x<m.x+m.w+2&&q.y>m.y-2&&q.y<m.y+m.h+2){hit=true;if(m.d.heart&&G.heartFire)G.heartFire(m);break}if(G.tick%3===0)part(q.x,q.y-5,'#ffb040',1,10);if(hit){if(G.ugIgnite)G.ugIgnite(q.x-q.vx,q.y-q.vy);sfx('break');rm=true}}
  else if(q.t==='bomb'||q.t==='minibomb'){if(SOLID[W.get(Math.floor(q.x/TS),Math.floor(q.y/TS))]){q.x-=q.vx;q.y-=q.vy;const hx=SOLID[W.get(Math.floor((q.x+q.vx)/TS),Math.floor(q.y/TS))],hy=SOLID[W.get(Math.floor(q.x/TS),Math.floor((q.y+q.vy)/TS))];if(hx)q.vx*=-.35;if(hy){q.vy*=-.35;q.vx*=.7}if(!hx&&!hy){q.vx*=-.35;q.vy*=-.35}}if(--q.fuse<=0){if(q.t==='bomb')explode(q.x,q.y,3.6);else explode(q.x,q.y,2.3,true);rm=true}if(G.tick%4===0)part(q.x,q.y-4,'#ffcc40',1,10)}
  else{if(SOLID[W.get(Math.floor(q.x/TS),Math.floor(q.y/TS))]){rm=true;if(q.t==='arrow'&&Math.random()<.4)dropItem(q.x-q.vx,q.y-q.vy,'flint_arrow',1)}
   if(q.friendly){for(const m of G.mobs){if(!m.dead&&q.x>m.x&&q.x<m.x+m.w&&q.y>m.y&&q.y<m.y+m.h){G.hitKind='shot';hurtMob(m,q.dmg,Math.sign(q.vx)*3);G.hitKind=null;rm=true;break}}}
   else if(!p.dead&&q.x>p.x&&q.x<p.x+p.w&&q.y>p.y&&q.y<p.y+p.h){if(!(q.t==='fireball'&&p.fx&&p.fx.fireres>0))hurtPlayer(q.dmg,q);rm=true}else if(G.netProjHit&&G.netProjHit(q))rm=true
   if(q.t==='fireball'&&G.tick%2===0)part(q.x,q.y,'#ff8a2a',1,12);if(q.t==='skybolt'&&G.tick%2===0)part(q.x,q.y,'#7ae8ff',1,12)}
  if(rm)G.proj.splice(i,1)}}
export function explode(x,y,r,mini){const W=G.world;const cx=Math.floor(x/TS),cy=Math.floor(y/TS);sfx('boom',mini?.6:1);
 for(let dy=-Math.ceil(r);dy<=Math.ceil(r);dy++)for(let dx=-Math.ceil(r);dx<=Math.ceil(r);dx++){if(dx*dx+dy*dy>r*r)continue;const tx=cx+dx,ty=cy+dy,id=W.get(tx,ty);if(!id)continue;const b=B[id];if(b.p>(mini?5:6)||b.chest)continue;
  if(mini){const edge=Math.sqrt(dx*dx+dy*dy)/r;if(Math.random()>1/(1+b.h*1.6)*(1.15-edge*.5))continue;breakBlock(tx,ty,false);continue}
  if(Math.random()<.6)breakBlock(tx,ty,false);else{W.set(tx,ty,0)}}
 if(W.pwalls&&W.pwalls.size)for(let dy=-Math.ceil(r);dy<=Math.ceil(r);dy++)for(let dx=-Math.ceil(r);dx<=Math.ceil(r);dx++){if(dx*dx+dy*dy>r*r)continue;const tx=cx+dx,ty=cy+dy,i=ty*W.w+tx;if(!W.pwalls.has(i))continue;const wl=W.wall(tx,ty);W.pwalls.delete(i);if(!wl)continue;W.setWall(tx,ty,0);if(Math.random()<.5&&WL[wl])dropItem(tx*TS+8,ty*TS+8,WL[wl].k,1)}
 for(let i=0;i<40;i++)part(x,y,['#ffcc40','#ff7a2a','#555','#888'][i%4],7,40);
 const mdmg=mini?48:80,pdmg=mini?30:50;for(const m of G.mobs){const d=Math.hypot(m.x+m.w/2-x,m.y+m.h/2-y);if(d>=r*TS*1.4)continue;if(m.d.fish&&!m.tame){m.hp=0;m.dead=1;continue}G.hitKind='blast';hurtMob(m,mdmg*(1-d/(r*TS*1.6)),Math.sign(m.x-x)*6);G.hitKind=null}
 const p=G.player,d=Math.hypot(p.x+6-x,p.y+20-y);if(d<r*TS*1.3)hurtPlayer(pdmg*(1-d/(r*TS*1.5)),{x,y});G.shake=mini?9:14;
 for(let i=0;i<(mini?10:18);i++)G.parts.push({x:x+(Math.random()-.5)*r*TS,y:y+(Math.random()-.5)*r*TS,vx:(Math.random()-.5)*.8,vy:-.3-Math.random()*.6,c:'#8a8680',life:70+Math.random()*60,max:130,smoke:1,s:4+Math.random()*5,g:-.003})}

// ---------- spawning ----------
export function zoneAt(tx,ty){const W=G.world,s=W.surf[clamp(tx,0,W.w-1)],L=W.layers;
 if(ty<s-30&&ty<W.h*.17)return'sky';if(ty<=s+12)return'surface';if(ty>=L.hell)return'hell';if(ty>=L.abyss)return'abyss';if(ty>=L.basalt)return'basalt';if(ty>=L.slate)return'slate';return'cave'}
export function isNight(){return G.time>.5}
// ---------- desert: spikes, ruins, cursed chests, swirling sand ----------
export function spikesUnder(e){const W=G.world,a=Math.floor((e.x+2)/TS),b=Math.floor((e.x+e.w-2)/TS),y0=Math.floor((e.y+e.h*.5)/TS),y1=Math.floor((e.y+e.h-1)/TS);
 for(let y=y0;y<=y1;y++)for(let x=a;x<=b;x++)if(B[W.get(x,y)].spikes)return true;return false}
export function sandSwirl(x,y,n){for(let i=0;i<(n||50);i++){const life=30+Math.random()*40;G.parts.push({swirl:1,cx:x,cy:y,a:Math.random()*6.28,r:4+Math.random()*20,x,y,vx:0,vy:0,c:['#e2cf8f','#d2bd7a','#c8a870','#f0e0b0'][i%4],life,max:life})}sfx('sand')}
function spawnAround(type,tx,ty){const W=G.world;for(let k=0;k<30;k++){const x=tx+Math.round((Math.random()-.5)*6),y=ty+Math.round((Math.random()-.5)*8);if(W.get(x,y)||W.get(x,y-1)||W.get(x,y-2))continue;let yy=y;while(yy<y+20&&!SOLID[W.get(x,yy+1)])yy++;const d=MOB[type];return spawnMob(type,x*TS,(yy+1)*TS-d.h)}return null}
// celestium armor worn or a celestium tool in hand keeps the sentinels peaceful
export function celestialGear(p){const ok=s=>s&&(s.k.startsWith('celestium_')&&s.k!=='celestium_ingot'&&s.k!=='celestium_ore'||s.k==='celestial_bow');return p.armor.slice(0,3).some(ok)||ok(p.inv[p.sel])}
// once every urn of a desert ruin burns, the statue wakes (the host also calls this when a friend lights the last one)
export function urnLit(tx,ty){const W=G.world,ru=W.ruins.find(R=>R.urns.some(([ux,uy])=>ux===tx&&uy===ty));if(ru&&ru.state===0&&ru.urns.every(([ux,uy])=>W.get(ux,uy)===BID.fire_urn_lit)){ru.state=1;ru.t=100;if(W.get(ru.head[0],ru.head[1])===BID.statue_head)W.set(ru.head[0],ru.head[1],BID.statue_head_lit);sfx('rumble');G.shake=4;msg('The statue\'s eyes begin to glow...','#ff6a5a')}}
export function updateRuins(){const W=G.world;
 // sky castles: one or two skystone golems keep watch while a player is near
 if(W.castles&&G.tick%30===15){const p=G.player;for(const C of W.castles){if(C.cd>0){C.cd-=30;continue}if(p.dead||Math.abs(p.x/TS-C.x)>40||Math.abs(p.y/TS-C.y)>30)continue;
   if(G.mobs.some(m=>m.type==='golem'&&m.castle===C.x))continue;const n=1+(Math.random()<.5?1:0);
   for(let i=0;i<n;i++){const sp=C.spots.filter(([x,y])=>SOLID[W.get(x,y+1)]&&!W.get(x,y)&&!W.get(x,y-1)&&!W.get(x+1,y));const s=sp[i%Math.max(1,sp.length)];if(!s)break;const m=spawnMob('golem',s[0]*TS-3,(s[1]+1)*TS-34);m.castle=C.x;if(i===0&&C.vault&&!C.key)m.keyholder=1;m.home={x:C.x,y:C.y,r:C.hw+8}}C.cd=60*60*4}}
 // shipwrecks: castaways rise from the hull when a player comes near (and again a few minutes after they're gone)
 if(W.wrecks&&G.tick%30===0){const p=G.player;for(const R of W.wrecks){if(R.cd>0){R.cd-=30;continue}if(p.dead||Math.abs(p.x/TS-R.x)>34||Math.abs(p.y/TS-R.y)>30)continue;
   if(G.mobs.some(m=>m.type==='castaway'&&m.wreck===R.x))continue;const n=2+Math.floor(Math.random()*2);
   for(let i=0;i<n&&R.spots.length;i++){const[sx,sy]=R.spots[Math.floor(Math.random()*R.spots.length)];const m=spawnMob('castaway',sx*TS+2,(sy+1)*TS-38);m.wreck=R.x}R.cd=60*60*4}}
 for(const R of W.ruins){if(R.state!==1)continue;if(--R.t>0){if(R.t%6===0&&W.get(R.head[0],R.head[1])===BID.statue_head_lit){const[hx,hy]=R.head;G.parts.push({x:hx*TS+6+Math.random()*4,y:hy*TS+7,vx:(Math.random()-.5)*.4,vy:-.3,c:'#ff4030',life:20,g:0})}continue}
  R.state=2;const[hx,hy]=R.head;
  if(Math.random()<.5){msg('Sand pours from above... something stirs!','#ff6a5a');sfx('rumble');
   for(const[x,y]of R.holes){for(let i=0;i<2;i++){const m=spawnMob('scorpion',x*TS+i*6,y*TS);if(m)m.aggro=true}const mm=spawnMob('mummy',x*TS,(y-1)*TS-20);if(mm)mm.aggro=true;for(let i=0;i<12;i++)G.parts.push({x:x*TS+8,y:(y+1)*TS,vx:(Math.random()-.5)*1,vy:Math.random()*2,c:'#d2bd7a',life:40,g:.12})}}
  else{msg('The sand swirls... treasure rises from the floor!','#ffd070');
   for(const[x,y]of R.chests){if(W.get(x,y))W.set(x,y,0);W.set(x,y,BID.chest);const slots=new Array(20).fill(null),t=LOOT.ruins;let n=5+Math.floor(Math.random()*4);for(let k=0;k<n;k++){const e=t[Math.floor(Math.random()*t.length)];if(e[3]!=null&&Math.random()>e[3])continue;let s=Math.floor(Math.random()*20);while(slots[s])s=(s+1)%20;slots[s]={k:e[0],n:e[1]+Math.floor(Math.random()*(e[2]-e[1]+1))}}W.chests.set(y*W.w+x,slots);sandSwirl(x*TS+8,y*TS+8,60)}}}
 // lit urns crackle and smoke
 if(G.tick%5===0){const p=G.player;for(const R of W.ruins){if(Math.abs(R.x0*TS-p.x)>60*TS)continue;for(const[x,y]of R.urns)if(W.get(x,y)===BID.fire_urn_lit)G.parts.push({x:x*TS+5+Math.random()*6,y:y*TS+2,vx:(Math.random()-.5)*.3,vy:-.5-Math.random()*.4,c:Math.random()<.6?'#ffb040':'#ff6a1a',life:16,g:0})}}}
// a looted cursed chest crumbles to sand when you close it, and the tomb's guardians come for you
let lastChest=null;
export function checkChestClose(viewTilesW){const W=G.world,o=G.openChest,cur=o?o.y*W.w+o.x:null;
 if(lastChest!=null&&cur!==lastChest&&W.cursed.has(lastChest)){const x=lastChest%W.w,y=(lastChest/W.w)|0;W.cursed.delete(lastChest);if(B[W.get(x,y)].chest){W.set(x,y,0);W.chests.delete(lastChest)}sandSwirl(x*TS+8,y*TS+8,70);
  msg('The chest crumbles to sand. You hear shuffling in the dark...','#ff6a5a');const p=G.player,ptx=Math.floor(p.x/TS),pty=Math.floor(p.y/TS),off=Math.ceil(viewTilesW/2)+3;
  for(const sd of[-1,1])for(const t of[Math.random()<.6?'mummy':'zombie','scorpion',Math.random()<.5?'mummy':'zombie']){let m=null;for(let o=off+Math.floor(Math.random()*5);o>=5&&!m;o-=3)m=spawnAround(t,ptx+sd*o,pty);if(m)m.aggro=true}}
 lastChest=cur}
// in heavy rain or storms, animals out in the open head for the nearest cover (tree canopy, overhang)
function shelterCovered(tx,ty){const W=G.world;for(let y=ty-1;y>=Math.max(0,ty-14);y--){const id=W.get(tx,y);if(SOLID[id]||B[id].leaf)return true}return false}
function seekShelter(m){if(!G.wx||G.wx.type<2||G.wx.p<.35)return null;const W=G.world,tx=Math.floor((m.x+m.w/2)/TS),ty=Math.floor(m.y/TS);if(zoneAt(tx,ty)!=='surface')return null;
 if(shelterCovered(tx,ty))return 0;for(let d=1;d<=16;d++)for(const s of[-1,1]){const x=tx+s*d,top=W.skyH2[clamp(x,0,W.w-1)]-1;if(Math.abs(top-ty)<4&&shelterCovered(x,top))return s}return null}
// a short plant with room above grows into its full two-block form
const GROW2={prairie_tallgrass:['prairie_tallgrass_low','prairie_tallgrass_top'],tall_grass:['tall_grass_low','tall_grass_top'],fern:['fern_low','fern_top'],cattail:['cattail_low','cattail_top']};
export function regrowPlants(){const W=G.world,p=G.player;for(let k=0;k<12;k++){const x=Math.floor(p.x/TS)+Math.floor((Math.random()-.5)*140);if(x<3||x>W.w-4)continue;const y=W.skyH2[x];if(y<=W.skyZ||y>=W.h)continue;
  const top=W.get(x,y),b=W.biome[x];
  // nothing grows back under the winter snow, and fall growth is thin
  if(G.sw&&(b===1||b===2||b===7||b===4)){if(G.sw('winter')>.5)continue;if(Math.random()<.6*G.sw('fall'))continue}
  if(b===3&&top===BID.sand&&!W.get(x,y-1)&&!W.liq(x,y-1)){if(Math.random()<.25)W.set(x,y-1,Math.random()<.5?BID.prickly_pear_plant:BID.aloe_plant);continue}{const pl=B[W.get(x,y-1)];if(pl&&GROW2[pl.k]&&!W.get(x,y-2)&&!W.liq(x,y-2)&&Math.random()<.5){const[lo,hi]=GROW2[pl.k];W.set(x,y-1,BID[lo]);W.set(x,y-2,BID[hi]);continue}}
  if(top===BID.prairie_grass&&!W.get(x,y-1)&&!W.liq(x,y-1)){W.set(x,y-1,Math.random()<.85?BID.prairie_tallgrass:[BID.flower_yellow,BID.flower_blue][Math.floor(Math.random()*2)]);continue}if(top===BID.swamp_grass&&!W.get(x,y-1)&&!W.liq(x,y-1)){W.set(x,y-1,(W.liq(x-1,y)||W.liq(x+1,y))?BID.cattail:BID.swamp_tallgrass);continue}if(top!==BID.grass||W.get(x,y-1)||W.liq(x,y-1))continue;const v=Math.random();W.set(x,y-1,v<.62?BID.tall_grass:v<.74?BID.wild_onion:v<.86?BID.wild_carrot:[BID.flower_red,BID.flower_yellow,BID.flower_blue][Math.floor(Math.random()*3)])}}
export function trySpawn(viewTilesW,viewTilesH){const p=G.player,W=G.world;if(p.dead)return;
 // creature limits count only what is around this player, so a second player in co-op gets their own share
 const near=m=>Math.abs(m.x-p.x)<90*TS&&Math.abs(m.y-p.y)<60*TS&&!m.ghost;const hostile=G.mobs.filter(m=>!m.d.passive&&!m.asleep&&near(m)).length;const cap=isNight()?12:9;
 const side=Math.random()<.5?-1:1,tx=Math.floor((p.x/TS)+side*(viewTilesW/2+3+Math.random()*14)),ty0=Math.floor(p.y/TS+(Math.random()-.5)*viewTilesH*1.2);
 if(tx<4||tx>W.w-5)return;const zone=zoneAt(tx,ty0),b=W.biome[tx];if(W.obio&&zone==='surface')return;
 let table;
 if(zone==='surface'){const n=isNight();
  if(b===0)table=n?[['jellyfish',2],['shark',.3],['castaway',.7]]:[['jellyfish',2.4],['shark',.25],['castaway',.2]];else if(b===3)table=n?[['stranded',3],['scorpion',1],['desert_slime',1]]:[['scorpion',1],['desert_slime',1],['rabbit',2]];else if(b===4)table=n?[['wolf',3],['frostbitten',3],['ice_slime',1],['tundra_fox',1]]:[['wolf',2],['rabbit',2],['ice_slime',3],['tundra_fox',1.5]];
  else if(b===6)table=n?[['frostbitten',3],['goat',2],['wolf',1],['ice_slime',1],['tundra_fox',.6]]:[['goat',5],['ice_slime',1],['rabbit',1.5],['tundra_fox',.8]];
  else if(b===1)table=n?[['zombie',6],['slime',1],['buffalo',1],['red_fox',1]]:[['slime',3],['rabbit',3],['buffalo',2],['red_fox',1.2]];
  else if(b===2)table=n?[['zombie',6],['slime',1],['red_fox',1],['deer',.8]]:[['slime',4],['rabbit',3],['red_fox',1.2],['deer',2]];
  else if(b===7)table=n?[['zombie',5],['slime',1],['alligator',2]]:[['slime',3],['rabbit',2],['alligator',3]];
  else table=n?[['zombie',6],['slime',1]]:[['slime',4],['rabbit',3]]}
 if(zone!=='surface'&&W.bg[Math.floor((p.y+20)/TS)*W.w+Math.floor((p.x+6)/TS)]===WID.catacomb_wall)table='cat';
 const inCat=table==='cat';if(inCat)table=[['mummy',3],['scorpion',1],['zombie',2],['bat',2]];
 else if(zone==='surface'){}
 else if(zone==='sky')table=[['sentinel',3],['fairy',4]];else if(zone==='cave')table=[['bat',3],['slime',2],[b===4||b===6?'frostbitten':b===3?'stranded':'zombie',1.2]];else if(zone==='slate')table=[['skeleton',4],['bat',3],['spider',1]];
 else if(zone==='basalt')table=[['spider',4],['skeleton',2],['bat',2]];else if(zone==='abyss')table=[['wraith',3],['spider',2]];else table=[['imp',4],['lava_slime',3]];
 // winter: of the wildlife in the temperate lands only foxes and rabbits are about, and rarely; on winter nights the
 // desert's creatures stay hidden
 const wintry=zone==='surface'&&G.sw&&G.sw('winter')>.5&&(b===1||b===2||b===7);
 if(wintry){table=table.filter(e=>!(MOB[e[0]].animal||MOB[e[0]].passive)||e[0]==='rabbit'||e[0]==='red_fox');if(!table.length)return}
 if(zone==='surface'&&b===3&&isNight()&&G.sw&&G.sw('winter')>.5){table=table.filter(e=>e[0]!=='scorpion');if(!table.length)return}
 if(zone!=='surface'&&zone!=='sky'&&ty0-W.surf[clamp(tx,0,W.w-1)]>=300&&!G.mobs.some(m=>m.type==='missing'))table=table.concat([['missing',.7]]);
 let tot=0;for(const e of table)tot+=e[1];let rr=Math.random()*tot,type=table[0][0];for(const e of table){rr-=e[1];if(rr<=0){type=e[0];break}}
 if(wintry&&(type==='rabbit'||type==='red_fox')&&Math.random()<.65)return;
 // green slimes are a nuisance: fewer of them, and fewer still in a young world
 if(type==='slime'&&Math.random()<(W.age<60*60*40?.7:.45))return;
 const d=MOB[type];if(!d.passive&&hostile>=cap)return;if(d.passive&&G.mobs.filter(m=>m.d.passive&&!m.tame&&!m.d.bird&&near(m)).length>=4)return;
 if(type==='fairy'){for(let y=4;y<W.skyZ;y++)if(SOLID[W.get(tx,y)]){if(!W.get(tx,y-3)&&!W.get(tx,y-2)){spawnMob('fairy',tx*TS+4,(y-3)*TS);}return}return}
 const fly=d.ai==='fly'||d.ai==='flyshoot'||d.ai==='ghost',hT=Math.ceil(d.h/TS),wT=Math.ceil(d.w/TS);
 for(let k=0;k<24;k++){const ty=ty0+(k%2?k:-k)/2|0;if(ty<2||ty>W.h-4)continue;let ok=true;
  const wet=d.ai==='swim'||d.ai==='jelly'||d.ai==='castaway';
  for(let yy=0;yy<hT&&ok;yy++)for(let xx=0;xx<wT;xx++)if(W.get(tx+xx,ty-yy)||((W.liq(tx+xx,ty-yy)&15)&&!wet))ok=false;if(!ok)continue;
  if(wet){if(!(W.liq(tx,ty-hT+1)&15))continue;if(!(W.liq(tx,ty)&15)||(W.liq(tx,ty)&LAVA))continue}
  else if(!fly&&!SOLID[W.get(tx,ty+1)])continue;
  if(inCat&&W.bg[ty*W.w+tx]!==WID.catacomb_wall)continue;
  if(!d.passive&&!d.animal&&EMITnear(tx,ty))continue;
  if(zone==='surface'&&!d.passive&&!isNight()&&(type==='zombie'||type==='frostbitten'||type==='stranded'))continue;
  if(type==='bat'){roostBats(tx,ty);return}
  spawnMob(type,tx*TS,(ty+1)*TS-d.h);if(type==='buffalo'){const n=1+Math.floor(Math.random()*2);for(let q=1;q<=n;q++)spawnMob('buffalo',tx*TS+q*side*44,(ty+1)*TS-d.h-8)}return}}
// ---------- cave bats: asleep upside down on the ceiling until a light wakes them ----------
function roostBats(tx,ty){const W=G.world;if(G.mobs.filter(o=>o.type==='bat'&&Math.abs(o.x/TS-tx)<60).length>=10)return;let yc=-1;for(let y=ty;y>ty-14&&y>2;y--){if(SOLID[W.get(tx,y-1)]&&!W.get(tx,y)){yc=y;break}if(W.get(tx,y))break}if(yc<0)return;
 const n=1+Math.floor(Math.random()*3);let made=0;for(let k=0;k<8&&made<n;k++){const x=tx+(k?Math.floor((Math.random()-.5)*8):0);if(!SOLID[W.get(x,yc-1)]||W.get(x,yc)||W.liq(x,yc))continue;if(G.mobs.some(o=>o.type==='bat'&&o.roost&&o.roost[0]===x&&o.roost[1]===yc))continue;
  const m=spawnMob('bat',x*TS+8-MOB.bat.w/2,yc*TS);m.asleep=1;m.roost=[x,yc];made++}}
const lightOfItem=s=>{if(!s)return 0;const it=IT[s.k];if(!it)return 0;if(s.k.startsWith('fairy_jar_'))return .75;const b=it.place!=null?B[it.place]:null;return b&&b.light||0};
function litNear(m){const W=G.world,tx=Math.floor((m.x+m.w/2)/TS),ty=Math.floor((m.y+m.h/2)/TS),R=G._lightRegion;
 // light already on the bat (a torch someone placed, lava...)
 const pl=G.player;if(R&&W.light&&pl&&!pl.dead&&Math.hypot(pl.x-m.x,pl.y-m.y)<14*TS){const x=tx-R.rx,y=ty-R.ry;if(x>=0&&y>=0&&x<R.rw&&y<R.rh&&W.light[y*R.rw+x]>=.5)return true}
 // or a player carrying a light close enough to reach it
 for(const q of[G.player,...(G.remotes||[])]){if(!q||q.dead)continue;const l=Math.max(lightOfItem(q.inv&&q.inv[q.sel]),lightOfItem(q.armor&&q.armor[4]));if(l<=0)continue;if(Math.hypot(q.x+6-(m.x+m.w/2),q.y+20-(m.y+m.h/2))<6*TS*l)return true}return false}
export function wakeBat(m,alarm){if(!m.asleep)return;m.asleep=0;m.returning=0;m.idle=0;callAt('bat',m.x+m.w/2,m.y+m.h/2);if(alarm)for(const o of G.mobs)if(o!==m&&o.type==='bat'&&o.asleep&&Math.hypot(o.x-m.x,o.y-m.y)<7*TS)wakeBat(o,false)}
function batAI(m,W){if(!m.roost)return false;const[rx,ry]=m.roost;
 if(m.asleep){m.vx=m.vy=0;m.x=rx*TS+8-m.w/2;m.y=ry*TS;if(!SOLID[W.get(rx,ry-1)]){wakeBat(m,true);return false}if(m.t%10===0&&litNear(m))wakeBat(m,true);return true}
 // once nobody's lit near it for a while, it flies home to sleep
 const far=!litNear(m)&&![G.player,...(G.remotes||[])].some(q=>q&&!q.dead&&Math.hypot(q.x-m.x,q.y-m.y)<5*TS);m.idle=far?(m.idle||0)+1:0;if(m.idle>420)m.returning=1;
 if(m.returning){if(!far){m.returning=0;return false}const hx=rx*TS+8-m.w/2,hy=ry*TS,dx=hx-m.x,dy=hy-m.y,l=Math.hypot(dx,dy)||1;m.vx+=(dx/l*1.6-m.vx)*.1;m.vy+=(dy/l*1.6-m.vy)*.1;m.face=Math.sign(m.vx)||1;moveEnt(m,false);if(l<6){m.asleep=1;m.returning=0}return true}
 return false}
// hostile creatures stay neutral until they can see you, or you come close. Once they've noticed you
// they keep after you for a while after losing sight of you. Wolves only notice you up close.
const ALWAYS=new Set(['missing']);
function aware(m,dist,mx,my,px,py){if(ALWAYS.has(m.type)||m.tame)return true;const wolf=m.type==='wolf',near=(wolf?4:6)*TS,sight=(wolf?7:18)*TS;
 if(dist<near){m.seenT=G.tick;return true}
 if(dist<sight&&(m.t+m.ph*10|0)%10===0&&losT(mx,my,px,py))m.seenT=G.tick;
 return m.seenT!=null&&G.tick-m.seenT<(wolf?240:420)}
// ---------- The Missing ----------
// it sits sobbing where it spawned. Light on it, or coming too close, wakes it: it shrieks and hunts you
// at your own speed, without end, until one of you is dead. It squeezes through gaps, climbs ropes,
// and claws through wood (slowly). Stone holds it.
function missingSees(m,q,mx,my){const d=Math.hypot(q.x+6-mx,q.y+20-my);if(d<5*TS)return true;if(d>24*TS)return false;
 const l=q===G.player?(G.playerLight||0):Math.max(lightOfItem(q.inv&&q.inv[q.sel]),lightOfItem(q.armor&&q.armor[4]));if(l<.38)return false;
 return d<Math.max(6*TS*Math.min(l,1.7),9*TS)&&losT(mx,m.y+8,q.x+6,q.y+10)}
const speedOf=q=>(q.crawl?1.05:q.inWater?1.5:2.7)*(q.coldSpd||1);
function missingStand(m,h){const dh=h-m.h;if(!dh)return true;if(dh>0&&hitSolid(m.x,m.y-dh,m.w,h))return false;m.y-=dh;m.h=h;return true}
function missingWake(m,q,mx,my,t){m.state='rise';m.cd=t;m.vx=0;if(q)m.face=Math.sign(q.x-m.x)||1;callAt('gasp',mx,my)}
function missingAI(m,p,W,dist,dir,px,py,mx,my){m.vy=Math.min(m.vy+.4,11);if(!m.state||m.state==='pace')m.state='sob';
 if(m.state==='sob'){m.vx*=.6;if(m.h!==46)missingStand(m,46);if(m.t%(260+(m.ph*40|0))===0)callAt('sob',mx,my);
  if(m.t%10===0)for(const q of[G.player,...(G.remotes||[])]){if(!q||q.dead)continue;if(missingSees(m,q,mx,my)){missingWake(m,q,mx,my,170);break}}
  moveEnt(m,true);return}
 // it goes still, lifts its head, and slowly gets up... then shrieks
 if(m.state==='rise'){m.vx*=.5;moveEnt(m,true);if(m.cd<=0){m.state='scream';m.cd=100;callAt('shriek',mx,my);msg('Something shrieks in the dark...','#e86a6a');G.shake=Math.max(G.shake||0,6)}return}
 if(m.state==='scream'){m.vx*=.6;if(m.cd>40&&m.t%6===0)G.shake=Math.max(G.shake||0,2);moveEnt(m,true);if(m.cd<=0)m.state='chase';return}
 // the chase
 if(p.dead){const alive=[G.player,...(G.remotes||[])].filter(q=>q&&!q.dead);if(!alive.length){m.state='sob';m.vx=0;moveEnt(m,true);return}}
 if(G.combatT!==undefined)G.combatT=Math.max(G.combatT||0,240);
 // if you get far ahead, it finds its way after you out of sight
 if(dist>70*TS){for(let k=0;k<30;k++){const side=Math.sign(mx-px)||1,tx=Math.floor(px/TS)+side*(36+Math.floor(Math.random()*10)),ty=Math.floor(py/TS)+Math.floor((Math.random()-.5)*16);if(!SOLID[W.get(tx,ty)]&&!SOLID[W.get(tx,ty-1)]&&!SOLID[W.get(tx,ty-2)]&&SOLID[W.get(tx,ty+1)]){m.x=tx*TS+3;m.y=(ty+1)*TS-m.h;m.vx=m.vy=0;break}}}
 const sp=speedOf(p);let rope=false;for(let ty=Math.floor(m.y/TS);ty<=Math.floor((m.y+m.h-1)/TS);ty++)if(B[W.get(Math.floor(mx/TS),ty)]&&B[W.get(Math.floor(mx/TS),ty)].climb){rope=true;break}
 if(rope&&Math.abs(py-my)>12){m.vy=py<my?-2.4:2.2;m.vx*=.6;const cx=Math.floor(mx/TS)*TS+8;m.x+=(cx-mx)*.2;if(Math.abs(px-mx)<20)m.vx=0;else m.vx+=(dir*sp*.5-m.vx)*.2}
 else if(Math.abs(px-mx)<10){m.vx*=.6;m.lookUp=py<my?1:-1;if(m.ground&&py<my-20&&!hitSolid(m.x,m.y-TS*2.5,m.w,m.h))m.vy=-7.2}// right above or below you: it waits there, looking, instead of twitching side to side
 else{m.lookUp=0;m.vx+=(dir*sp-m.vx)*.25;m.face=dir}
 const wasX=m.x;moveEnt(m,true);
 if(m.hitWall){const fx=Math.floor((dir>0?m.x+m.w+2:m.x-2)/TS);
  // a gap it can squeeze through? drop to all fours
  if(m.h===46&&!hitSolid(m.x+dir*4,m.y+m.h-14,m.w,14)&&hitSolid(m.x+dir*4,m.y,m.w,m.h-14)){missingStand(m,14)}
  else if(m.ground&&!hitSolid(m.x+dir*4,m.y-TS*2,m.w,m.h))m.vy=-7.2;// climb a step or two
  else{// claw at wood in the way
   let wood=-1;for(let ty=Math.floor(m.y/TS);ty<=Math.floor((m.y+m.h-1)/TS);ty++){const id=W.get(fx,ty),b=B[id];if(SOLID[id]&&b&&(b.tool==='axe'||b.door)&&!b.chest&&!b.station){wood=ty;break}}
   if(wood>=0){const key=fx+','+wood;if(m.clawK!==key){m.clawK=key;m.claw=0}m.claw++;m.vx=0;
    if(m.claw%18===0){callAt('claw',fx*TS+8,wood*TS+8);for(let i=0;i<3;i++)part(fx*TS+8-dir*6,wood*TS+4+Math.random()*8,'#8a6236',2)}
    if(m.claw>=220){const id=W.get(fx,wood);if(B[id].door){let y0=wood;while(B[W.get(fx,y0-1)]&&B[W.get(fx,y0-1)].door)y0--;for(let y=y0;B[W.get(fx,y)]&&B[W.get(fx,y)].door;y++)W.set(fx,y,0)}else{W.set(fx,wood,0);dropItem(fx*TS+8,wood*TS+8,B[id].k,1)}
     callAt('break',fx*TS+8,wood*TS+8);for(let i=0;i<10;i++)part(fx*TS+8,wood*TS+8,'#b0804a',3);m.claw=0;m.clawK=null}}}}
 else if(m.h!==46)missingStand(m,46);// stand back up once there's room
 // it screams and cries as it comes
 if(m.t%(200+(m.ph*30|0))===0)callAt(Math.random()<.6?'wail':'sob',mx,my)}
function traumatized(){const d=document.createElement('div');d.textContent='You are traumatized.';d.setAttribute('role','status');
 d.style.cssText='position:fixed;left:0;right:0;top:38%;text-align:center;font:600 34px Georgia,serif;color:#c8242c;letter-spacing:2px;text-shadow:0 0 18px #000,0 0 4px #000;opacity:0;transition:opacity 2.5s;pointer-events:none;z-index:50';
 document.body.appendChild(d);requestAnimationFrame(()=>d.style.opacity='1');setTimeout(()=>d.style.opacity='0',5500);setTimeout(()=>d.remove(),8500);msg('You are traumatized.','#c8242c')}
G.traumatized=traumatized;
// animal calls: quieter the farther away; the host passes them on to a friend nearby too
function callAt(name,x,y){const p=G.player;if(p){const d=Math.hypot(x-(p.x+6),y-(p.y+20));if(d<30*TS)sfx(name,0,1-d/(30*TS))}if(G.netSound)G.netSound(name,x,y)}
export function hearAt(name,x,y){const p=G.player;if(!p)return;const d=Math.hypot(x-(p.x+6),y-(p.y+20));if(d<30*TS)sfx(name,0,1-d/(30*TS))}
function animalCalls(m,target,dist){if(m.tame||m.dead)return;const t=m.type,d=m.d,x=m.x+m.w/2,y=m.y+m.h/2,R=Math.random(),night=isNight();
 if(d.ai==='bird'){if(d.owl){if(night&&R<1/700)callAt('hoot',x,y);return}
  if(t==='crow'){if(R<1/650)callAt('caw',x,y)}else if(d.kind==='small'){if(R<1/520)callAt('tweet',x,y)}else if(d.kind==='jungle'){if(R<1/480)callAt(t==='toucan'?'croak':'squawk',x,y)}else if(t==='hawk'||t==='eagle'||t==='osprey'){if(R<1/900)callAt('screech',x,y)}return}
 if(t==='deer'){if(!(m.fear>0)&&m.ground&&!(m.callT>0)&&R<1/1500){m.callT=80;callAt('deercall',x,y)}return}
 if(t==='wolf'){if(target){if(dist<9*TS&&m.t%170===0)callAt('growl',x,y);else if(R<1/160)callAt('bark',x,y)}else if(night&&m.ground&&!(m.callT>0)&&R<1/1800){m.callT=150;callAt('howl',x,y)}}}
function losT(x0,y0,x1,y1){const W=G.world,d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/12);for(let i=1;i<n;i++){const t=i/n;if(SOLID[W.get(Math.floor((x0+(x1-x0)*t)/TS),Math.floor((y0+(y1-y0)*t)/TS))])return false}return true}
function EMITnear(tx,ty){const W=G.world;for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){const id=W.get(tx+dx,ty+dy);if(B[id].light>.5)return true}return false}
