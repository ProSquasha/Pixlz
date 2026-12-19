// Pixlz — ships: built from blocks on the water, welded into one sailing piece with the Shipwright's Hammer.
// While sailing a ship is a moving entity you can walk on and steer from the helm. Dropping anchor sets it back
// into the world as ordinary blocks, lets the anchor down on its chain, and lets you build on it, open its holds and
// fuel its furnaces; weighing anchor hauls the anchor up and welds the same ship together again.
import {TS,B,BID,IT,SOLID,PLAT,WID,WL} from './data.js';
import {G,msg,hitSolid,addItem} from './entities.js';
import {sfx} from './music.js';

const MAXCELLS=1600,MAXW=72,MAXH=44;
const ships=()=>G.ships||(G.ships=[]);
// what a ship can be made of: planks and the ship parts, plus the furniture, lights and stations people put aboard
const isShipBlock=id=>{if(!id)return false;const b=B[id];if(!b)return false;const k=b.k;
 return !!(b.ship||b.station||b.chest||b.door||b.bed||b.fence||PLAT[id]||/planks|glass|ladder|rope|torch|lantern|candle|table|chair|shelf|sign|banner|bench|stool/.test(k))};
const isShipWall=wl=>{const w=WL[wl];return !!(w&&/plank|wood|log|boat|treated|glass/.test(w.k||''))};
const HULLHP=k=>k==='plate_hull'?8:k==='treated_planks'?4:/planks/.test(k)?2:1;
const partOf=k=>{k=k.replace(/_lit$/,'');if(k==='mast'||k.startsWith('mast_')||k==='weathered_mast')return 'mast';return k};
const newId=()=>Math.random().toString(36).slice(2,9);

// ---- welding: everything connected to the helm (or capstan) becomes the ship ----
// a ship weighing anchor only takes back its own blocks and what was built onto it while anchored, so a wreck or
// another ship moored alongside stays where it is
function gather(W,sx,sy,allow){const seen=new Set(),q=[[sx,sy]],cells=[];
 while(q.length){const[x,y]=q.pop(),i=y*W.w+x;if(seen.has(i)||!W.inb(x,y))continue;seen.add(i);if(allow&&!allow.has(i))continue;const id=W.fg[i],wl=W.bg[i];
  if(!isShipBlock(id)&&!(id===0&&isShipWall(wl)))continue;cells.push([x,y]);if(cells.length>MAXCELLS)return null;q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])}
 return cells}
// the cells inside the hull that water can't reach: anything below the waterline not open to the sea below it
function interior(s,seaRow){const w=s.w+2,h=s.h+2,out=new Uint8Array(w*h),q=[];const solid=(cx,cy)=>cx>=0&&cy>=0&&cx<s.w&&cy<s.h&&SOLID[s.fg[cy*s.w+cx]];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x===0||y===0||x===w-1||y===h-1)&&y-1>=seaRow){out[y*w+x]=1;q.push([x,y])}
 while(q.length){const[x,y]=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h||out[Y*w+X])continue;if(Y-1<seaRow||solid(X-1,Y-1))continue;out[Y*w+X]=1;q.push([X,Y])}}
 const dry=[];for(let cy=0;cy<s.h;cy++)for(let cx=0;cx<s.w;cx++){if(cy<seaRow||SOLID[s.fg[cy*s.w+cx]])continue;if(!out[(cy+1)*w+cx+1])dry.push(cy*s.w+cx)}return dry}
export function weldAt(p,tx,ty,viaCapstan){const W=G.world;
 const rec=(W.anchored||[]).find(a=>tx>=a.x0&&tx<a.x0+a.w&&ty>=a.y0&&ty<a.y0+a.h);
 // haul the anchor up first, so it's aboard again
 if(rec&&rec.anc)raiseAnchor(W,rec);if(rec&&rec.dry)markDry(W,rec.dry,false);
 let allow=null;if(rec&&rec.cells){allow=new Set(rec.cells);for(const i of rec.added||[])allow.add(i)}
 const cells=gather(W,tx,ty,allow);if(!cells){msg('That is too big to be one ship','#f88');return true}
 let x0=1e9,y0=1e9,x1=-1,y1=-1;for(const[x,y]of cells){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
 const w=x1-x0+1,h=y1-y0+1;if(w>MAXW||h>MAXH){msg(`Ships can be at most ${MAXW} blocks long and ${MAXH} tall`,'#f88');return true}
 // every ship needs one of each key part
 const need={helm:'a Helm',sail_block:'a Sail',mast:'a Mast',anchor:'an Anchor',capstan:'a Capstan',shipwright_table:"a Shipwright's Table"},have={};
 for(const[x,y]of cells){const k=partOf(B[W.get(x,y)].k);have[k]=(have[k]||0)+1}
 const miss=Object.keys(need).filter(k=>!have[k]);if(miss.length){msg('The ship still needs '+miss.map(k=>need[k]).join(', '),'#f8c070');return true}
 // it has to be on the water
 let wet=0;for(const[x,y]of cells){if(!SOLID[W.get(x,y)])continue;for(const[dx,dy]of[[0,1],[1,0],[-1,0]]){const l=W.liq(x+dx,y+dy);if((l&15)&&!(l&16))wet++}}
 if(wet<2&&!rec){msg('Build the ship on the water, then weld it','#f8c070');return true}
 const s={id:rec&&rec.id||newId(),w,h,fg:new Array(w*h).fill(0),bg:new Array(w*h).fill(0),x:x0*TS,y:y0*TS,vx:0,chests:{},fuel:{},cleared:[]};
 const sea=W.seaLevel;let hp=0;
 for(const[x,y]of cells){const ci=(y-y0)*w+(x-x0),i=y*W.w+x,id=W.fg[i];s.fg[ci]=id;if(isShipWall(W.bg[i]))s.bg[ci]=W.bg[i];
  if(B[id].chest&&W.chests.has(i)){s.chests[ci]=W.chests.get(i);W.chests.delete(i)}if(W.fuel&&W.fuel.has(i)){s.fuel[ci]=W.fuel.get(i);W.fuel.delete(i)}hp+=SOLID[id]?HULLHP(B[id].k):0}
 s.dry=interior(s,sea-y0);
 s.maxHp=Math.max(10,hp);s.hp=rec?Math.min(s.maxHp,rec.hp):s.maxHp;if(rec)W.anchored.splice(W.anchored.indexOf(rec),1);
 s.sails=have.sail_block||1;
 // the bow faces away from the helm
 if(rec&&rec.face)s.face=rec.face;else{let hx=0;for(let ci=0;ci<s.fg.length;ci++)if(B[s.fg[ci]].k==='helm')hx=ci%w;s.face=hx<w/2?1:-1}s.dir=s.face;
 // a bed aboard that someone sleeps in travels with the ship
 for(const q of[G.player,...(G.remotes||[])]){const b=q&&q.spawnBed;if(b&&!b.ship&&b.x>=x0&&b.x<=x1&&b.y>=y0&&b.y<=y1&&cells.some(([x,y])=>x===b.x&&y===b.y))q.spawnBed={ship:s.id,cx:b.x-x0,cy:b.y-y0}}
 // lift the blocks out of the world; the sea takes back the cells the hull stood in, but not the dry hold
 const dryW=new Set(s.dry.map(ci=>(y0+((ci/w)|0))*W.w+x0+ci%w));
 for(const[x,y]of cells){W.set(x,y,0);if(W.bg[y*W.w+x]&&isShipWall(W.bg[y*W.w+x]))W.setWall(x,y,0);const i=y*W.w+x;if(y>=sea&&!dryW.has(i))W.lq[i]=8}
 for(const i of dryW){W.lq[i]=0;s.cleared.push(i)}s.wx=x0;s.wy=y0;
 prep(s);ships().push(s);sfx('anvil');
 msg(viaCapstan?'Anchor weighed: the ship is free to sail':`The ship holds together: ${cells.length} blocks welded. Take the helm to sail.`,'#cfe8ff');
 // whoever stood on it is now aboard
 for(const e of[G.player,...G.mobs])if(e&&!e.dead&&overlapsDeck(s,e))e.onShip=s;
 return true}
// cached things about a ship: its leading edges for collision, part positions
function prep(s){const W=G.world;if(W&&s.fg)s.dry=interior(s,W.seaLevel-Math.round(s.y/TS));s.edgeL=[];s.edgeR=[];s.helm=null;s.capstan=null;s.table=[];s.anchorAt=null;
 for(let cy=0;cy<s.h;cy++){let l=-1,r=-1;for(let cx=0;cx<s.w;cx++){const id=s.fg[cy*s.w+cx];if(!id)continue;const k=B[id].k;if(k==='helm')s.helm=[cx,cy];if(k==='capstan')s.capstan=[cx,cy];if(k==='anchor')s.anchorAt=[cx,cy];if(k==='shipwright_table')s.table.push([cx,cy]);if(SOLID[id]){if(l<0)l=cx;r=cx}}
  if(l>=0){s.edgeL.push([l,cy]);s.edgeR.push([r,cy])}}
 s.cv=null}
function overlapsDeck(s,e){return e.x+e.w>s.x&&e.x<s.x+s.w*TS&&e.y+e.h>s.y-TS&&e.y<s.y+s.h*TS}
const aboard=s=>[G.player,...(G.remotes||[]),...G.mobs,...G.drops].filter(e=>e&&(e.onShip===s||e.atHelm===s));

// ---- the hold stays dry as the ship sails: the sea is lifted out of the cells under its hold, and put back behind it ----
function markDry(W,list,on){if(!W.nw)W.nw=new Uint8Array(W.w*W.h);for(const i of list)W.nw[i]=on?1:0}
function syncWater(s,force){const W=G.world,tx0=Math.round(s.x/TS),ty0=Math.round(s.y/TS);if(!force&&tx0===s.wx&&ty0===s.wy){for(const ci of s.dry||[]){const x=tx0+ci%s.w,y=ty0+((ci/s.w)|0);if(!W.inb(x,y))continue;const i=y*W.w+x;if(W.lq[i]&15&&!(W.lq[i]&16)){W.lq[i]=0;s.cleared.push(i)}}return}
 markDry(W,s.held||[],false);for(const i of s.cleared||[])if(!W.fg[i]&&!W.lq[i])W.lq[i]=8;s.cleared=[];s.held=[];
 for(const ci of s.dry||[]){const x=tx0+ci%s.w,y=ty0+((ci/s.w)|0);if(!W.inb(x,y))continue;const i=y*W.w+x;s.held.push(i);if(W.lq[i]&15&&!(W.lq[i]&16)){W.lq[i]=0;s.cleared.push(i)}}markDry(W,s.held,true);s.wx=tx0;s.wy=ty0}
function restoreWater(s){const W=G.world;markDry(W,s.held||[],false);s.held=[];for(const i of s.cleared||[])if(!W.fg[i]&&!W.lq[i])W.lq[i]=8;s.cleared=[]}

// ---- turning about: pressing the other way swings the bow round ----
function flipShip(s){const W=G.world,w=s.w;
 // the mirrored ship has to fit where it is
 for(let cy=0;cy<s.h;cy++)for(let cx=0;cx<w;cx++){const id=s.fg[cy*w+(w-1-cx)];if(!SOLID[id])continue;if(hitSolid(s.x+cx*TS+1,s.y+cy*TS+1,TS-2,TS-2)){msg('No room to turn about here','#f8c070');return false}}
 const m=ci=>{const cx=ci%w,cy=(ci/w)|0;return cy*w+(w-1-cx)};
 const fg=new Array(w*s.h),bg=new Array(w*s.h);for(let ci=0;ci<fg.length;ci++){fg[m(ci)]=s.fg[ci];bg[m(ci)]=s.bg[ci]}
 // left- and right-handed blocks swap hands; a two-wide table keeps its halves in order
 for(let ci=0;ci<fg.length;ci++){const k=B[fg[ci]].k,sw=k.includes('_l_')||k.endsWith('_l')?k.replace(/_l(_|$)/,'_r$1'):k.includes('_r_')||k.endsWith('_r')?k.replace(/_r(_|$)/,'_l$1'):null;if(sw&&BID[sw]!=null&&k!=='shipwright_table_r')fg[ci]=BID[sw]}
 for(let ci=0;ci<fg.length-1;ci++)if(fg[ci]===BID.shipwright_table_r&&fg[ci+1]===BID.shipwright_table){fg[ci]=BID.shipwright_table;fg[ci+1]=BID.shipwright_table_r}
 const remap=o=>{const n={};for(const k in o)n[m(+k)]=o[k];return n};s.chests=remap(s.chests);s.fuel=remap(s.fuel);
 s.fg=fg;s.bg=bg;s.dry=s.dry.map(m);for(const e of aboard(s))e.x=s.x+s.w*TS-(e.x-s.x)-e.w;
 for(const q of[G.player,...(G.remotes||[])]){const b=q&&q.spawnBed;if(b&&b.ship===s.id)b.cx=w-1-b.cx}
 s.face=-s.face;s.dir=s.face;prep(s);syncWater(s,true);sfx('splash');return true}

// ---- dropping anchor: the ship goes back into the world as blocks, and the anchor goes down on its chain ----
export function anchorShip(s){const W=G.world,tx0=Math.round(s.x/TS),ty0=Math.round(s.y/TS);
 for(let cy=0;cy<s.h;cy++)for(let cx=0;cx<s.w;cx++){const id=s.fg[cy*s.w+cx];if(!id)continue;const t=W.get(tx0+cx,ty0+cy);if(t&&(SOLID[t]||B[t].chest||B[t].station)){msg('Something is in the way: move to open water to drop anchor','#f88');return false}}
 restoreWater(s);const cellsI=[];
 for(let cy=0;cy<s.h;cy++)for(let cx=0;cx<s.w;cx++){const ci=cy*s.w+cx,id=s.fg[ci],x=tx0+cx,y=ty0+cy,i=y*W.w+x;if(!W.inb(x,y))continue;
  if(id||s.bg[ci])cellsI.push(i);
  if(id){W.set(x,y,id);W.lq[i]=0;if(s.chests[ci])W.chests.set(i,s.chests[ci]);if(s.fuel[ci]!=null){(W.fuel||(W.fuel=new Map())).set(i,s.fuel[ci])}}
  if(s.bg[ci])W.setWall(x,y,s.bg[ci])}
 const dryI=[];for(const ci of s.dry){const x=tx0+ci%s.w,y=ty0+((ci/s.w)|0);if(!W.inb(x,y))continue;const i=y*W.w+x;dryI.push(i);if(!W.fg[i])W.lq[i]=0}markDry(W,dryI,true);
 const rec={dry:dryI,id:s.id,x0:tx0,y0:ty0,w:s.w,h:s.h,hp:s.hp,maxHp:s.maxHp,face:s.face,cells:cellsI,added:[]};
 // the anchor drops from where it hangs to the seafloor below, its chain paying out behind it
 if(s.anchorAt){const ax=tx0+s.anchorAt[0],ay=ty0+s.anchorAt[1];let y=ay+1;while(y<W.h-2&&!SOLID[W.get(ax,y)]&&!B[W.get(ax,y)].ship)y++;
  if(y-ay>=3&&SOLID[W.get(ax,y)]){for(let k=ay;k<y-1;k++){W.set(ax,k,BID.anchor_chain);if(k>=W.seaLevel)W.lq[k*W.w+ax]=8}W.set(ax,y-1,BID.anchor);if(y-1>=W.seaLevel)W.lq[(y-1)*W.w+ax]=8;rec.anc={x:ax,y:ay,y1:y-1};sfx('splash')}else msg('The anchor needs open water below it to reach the seafloor','#f8c070')}
 (W.anchored||(W.anchored=[])).push(rec);
 for(const q of[G.player,...(G.remotes||[])]){const b=q&&q.spawnBed;if(b&&b.ship===s.id)q.spawnBed={x:tx0+b.cx,y:ty0+b.cy,dim:W.dim==='ocean'?'ocean':'overworld'}}
 const dx=tx0*TS-s.x,dy=ty0*TS-s.y;for(const e of aboard(s)){e.x+=dx;e.y+=dy;e.onShip=null}
 if(G.player.atHelm===s)G.player.atHelm=null;ships().splice(ships().indexOf(s),1);sfx('anvil');msg(rec.anc?`Anchor dropped to the seafloor, ${rec.anc.y1-rec.anc.y} m down. You can build on the ship, open its holds and fuel its furnaces.`:'Anchor dropped. You can build on the ship, open its holds and fuel its furnaces.','#cfe8ff');return true}
function raiseAnchor(W,rec){const a=rec.anc;for(let k=a.y;k<=a.y1;k++){const id=W.get(a.x,k);if(id===BID.anchor_chain||(k===a.y1&&id===BID.anchor)){W.set(a.x,k,0);if(k>=W.seaLevel)W.lq[k*W.w+a.x]=8}}W.set(a.x,a.y,BID.anchor);W.lq[a.y*W.w+a.x]=0;rec.anc=null;sfx('click')}
// blocks placed onto an anchored ship become part of it
export function notePlaced(tx,ty){const W=G.world;for(const a of W.anchored||[])if(tx>=a.x0-12&&tx<a.x0+a.w+12&&ty>=a.y0-12&&ty<a.y0+a.h+12){(a.added||(a.added=[])).push(ty*W.w+tx)}}
G.notePlaced=notePlaced;

// ---- collision: walking on deck, and the ship running into land ----
export function shipHit(x,y,w,h){for(const s of ships()){if(x+w<=s.x||x>=s.x+s.w*TS||y+h<=s.y||y>=s.y+s.h*TS)continue;
 const a=Math.max(0,Math.floor((x-s.x)/TS)),b=Math.min(s.w-1,Math.floor((x+w-.01-s.x)/TS)),c=Math.max(0,Math.floor((y-s.y)/TS)),d=Math.min(s.h-1,Math.floor((y+h-.01-s.y)/TS));
 for(let cy=c;cy<=d;cy++)for(let cx=a;cx<=b;cx++)if(SOLID[s.fg[cy*s.w+cx]])return true}return false}
// landing on a deck while falling: returns the y to stand at, and the ship
export function shipLand(e,f0,f1){let best=null;for(const s of ships()){if(e.x+e.w<=s.x||e.x>=s.x+s.w*TS)continue;
 const a=Math.max(0,Math.floor((e.x-s.x)/TS)),b=Math.min(s.w-1,Math.floor((e.x+e.w-.01-s.x)/TS));
 for(let cy=0;cy<s.h;cy++){const top=s.y+cy*TS;if(top<f0-.5||top>f1)continue;for(let cx=a;cx<=b;cx++){const id=s.fg[cy*s.w+cx];if(SOLID[id]||(PLAT[id]&&!(e.drop>0))){if(!best||top<best.y)best={y:top,s};break}}}}
 return best}

// ---- each tick: steering, moving, carrying what stands on deck, fuel, storms ----
export function shipsTick(input){const W=G.world;if(!W)return;const p=G.player;
 for(const s of ships()){if(!s.face)s.face=s.dir||1;
  const atHelm=p&&p.atHelm===s,maxSpd=Math.min(3.4,.9+s.sails*.3)*(s.hp>0?1:.3);
  const key=atHelm?(input.keys.KeyD||input.keys.ArrowRight?1:0)-(input.keys.KeyA||input.keys.ArrowLeft?1:0):0;
  if(key){if(key===s.face){s.vx+=key*.035}else{
    // the other way: slow down, then swing the bow round
    if(Math.abs(s.vx)>.35)s.vx*=.95;else if(!s.turnCD){s.vx=0;if(!flipShip(s))s.turnCD=60;else s.turnCD=30}}}
  if(s.turnCD>0)s.turnCD--;
  s.vx=Math.max(-maxSpd,Math.min(maxSpd,s.vx));
  s.vx*=key===s.face?.995:.985;if(Math.abs(s.vx)<.01)s.vx=0;
  let dx=s.vx;
  if(dx){const lead=dx>0?s.edgeR:s.edgeL;let blocked=false;for(const[cx,cy]of lead){const px=s.x+cx*TS+dx,py=s.y+cy*TS;if(hitSolid(px+1,py+2,TS-2,TS-4)||px<0||px+TS>W.w*TS){blocked=true;break}}
   if(blocked){if(Math.abs(s.vx)>1.4){const dmg=Math.round(Math.abs(s.vx)*3);s.hp=Math.max(0,s.hp-dmg);sfx('hit');G.shake=Math.max(G.shake||0,6);msg(`The hull scrapes against something! (-${dmg})`,'#f8c070')}else if(!s.blockMsg){msg('Something blocks the way','#ccc')}if(atHelm&&G.sailAroundAsk)G.sailAroundAsk(s,dx>0?1:-1);s.blockMsg=60;s.vx=0;dx=0}
   // land ahead: offer to sail around it before the hull hits
   else if(atHelm&&Math.abs(s.vx)>.4&&G.sailAroundAsk){const look=(Math.sign(dx)*(4+Math.abs(s.vx)*3))*TS;for(const[cx,cy]of lead){const px=s.x+cx*TS+look,py=s.y+cy*TS;if(hitSolid(px+1,py+2,TS-2,TS-4)&&!shipHitOther(s,px,py)){G.sailAroundAsk(s,dx>0?1:-1);break}}}}
  if(s.blockMsg>0)s.blockMsg--;
  if(dx){s.x+=dx;for(const e of[p,...G.mobs,...G.drops,...(G.remotes||[])])if(e&&e.onShip===s)e.x+=dx;
   // something that isn't aboard gets nudged out of the way
   if(p&&p.onShip!==s&&!p.noclip&&shipHit(p.x,p.y,p.w,p.h))p.x+=dx}
  syncWater(s,false);
  if(atHelm){const[hx,hy]=s.helm||[0,0];p.x=s.x+hx*TS+2;p.y=s.y+hy*TS+TS-p.h;p.vx=0;p.vy=0;p.onShip=s;p.face=s.face}
  // furnaces and forges aboard keep burning while you sail
  if(G.tick%60===0)for(const ci in s.fuel){s.fuel[ci]-=60;if(s.fuel[ci]<=0)delete s.fuel[ci]}
  // storms wear on a hull out at sea
  if(G.wx&&G.wx.type===3&&G.tick%720===0&&s.hp>0){s.hp--;if(atHelm||p.onShip===s)msg('The storm batters the hull','#9fb8d0')}
 }
 if(p){p.ship=p.atHelm||p.onShip||null}}
function shipHitOther(s,px,py){for(const o of ships())if(o!==s&&px+TS>o.x&&px<o.x+o.w*TS&&py+TS>o.y&&py<o.y+o.h*TS)return true;return false}

// ---- right click on a sailing ship ----
export function shipClick(p,mw){for(const s of ships()){const cx=Math.floor((mw.x-s.x)/TS),cy=Math.floor((mw.y-s.y)/TS);if(cx<0||cy<0||cx>=s.w||cy>=s.h)continue;const id=s.fg[cy*s.w+cx];if(!id)continue;const k=B[id].k;
  if(Math.hypot(mw.x-(p.x+p.w/2),mw.y-(p.y+p.h/2))>6*TS){msg('Too far away','#ccc');return true}
  if(k==='helm'){p.atHelm=s;p.onShip=s;sfx('click');msg('At the helm: A and D to sail (press the other way to turn about), C to step away','#cfe8ff');return true}
  if(k==='capstan'){if(Math.abs(s.vx)>.6){msg('Slow down before dropping anchor','#f8c070');return true}anchorShip(s);return true}
  if(k==='shipwright_table'||k==='shipwright_table_r'){if(repair(p,s))return true;msg('Hold planks to repair the hull at the table','#ccc');return true}
  if(B[id].door){let y0=cy;while(y0>0&&B[s.fg[(y0-1)*s.w+cx]].door)y0--;const to=B[id].door===1?BID.door_open:BID.door_closed;if(B[to].door===1&&p.x<s.x+(cx+1)*TS&&p.x+p.w>s.x+cx*TS&&p.y<s.y+(y0+3)*TS&&p.y+p.h>s.y+y0*TS)return true;for(let y=y0;y<s.h&&B[s.fg[y*s.w+cx]].door;y++)s.fg[y*s.w+cx]=to;prep(s);sfx('door');return true}
  if(B[id].chest){msg('Drop anchor to reach the cargo','#ccc');return true}
  if(k==='furnace'||k==='forge'){msg(s.fuel[cy*s.w+cx]>0?'Burning: you can craft here while you sail':'Drop anchor to fuel it','#ccc');return true}
  if(k.startsWith('lantern_mount')&&!k.endsWith('_lit')){const sl=p.inv[p.sel];if(sl&&sl.k==='lantern'){s.fg[cy*s.w+cx]=BID[k+'_lit'];sl.n--;if(!sl.n)p.inv[p.sel]=null;s.cv=null;sfx('click');return true}msg('Hold a lantern to hang it here','#ccc');return true}
  if(B[id].bed){p.spawnBed={ship:s.id,cx,cy};p.spawn=shipBedPos(p.spawnBed);if(G.sleepAt&&G.sleepAt(p,s.wx+cx,s.wy+cy))return true;msg('Spawn point set aboard the ship','#8fe0ff');return true}
  return true}
 return false}
// where a bed aboard a ship is now, sailing or anchored
export function shipBedPos(b){const s=ships().find(s=>s.id===b.ship);if(s)return{x:s.x+b.cx*TS+2,y:s.y+b.cy*TS-24};return null}
G.shipBedPos=shipBedPos;
// planks at the Shipwright's Table mend the hull
function repair(p,s){const sl=p.inv[p.sel];if(!sl)return false;const v=sl.k==='plate_hull'?12:sl.k==='treated_planks'?8:/planks$/.test(sl.k)?4:0;if(!v)return false;
 if(s.hp>=s.maxHp){msg('The hull is in good shape','#cfe8ff');return true}s.hp=Math.min(s.maxHp,s.hp+v);sl.n--;if(!sl.n)p.inv[p.sel]=null;sfx('anvil');msg(`Hull repaired: ${s.hp}/${s.maxHp}`,'#cfe8ff');return true}
// the same at an anchored ship's table (it's ordinary blocks then)
export function anchoredRepair(p,tx,ty){const W=G.world,rec=(W.anchored||[]).find(a=>tx>=a.x0&&tx<a.x0+a.w&&ty>=a.y0&&ty<a.y0+a.h);if(!rec)return false;const sl=p.inv[p.sel];if(!sl)return false;
 const v=sl.k==='plate_hull'?12:sl.k==='treated_planks'?8:/planks$/.test(sl.k)?4:0;if(!v)return false;if(rec.hp>=rec.maxHp){msg('The hull is in good shape','#cfe8ff');return true}
 rec.hp=Math.min(rec.maxHp,rec.hp+v);sl.n--;if(!sl.n)p.inv[p.sel]=null;sfx('anvil');msg(`Hull repaired: ${rec.hp}/${rec.maxHp}`,'#cfe8ff');return true}

// lantern mounts take the shape of what they're fixed to: hanging from a block above, or out from a wall beside
export function mountFor(tx,ty,id){if(id!==BID.lantern_mount)return id;const W=G.world;if(SOLID[W.get(tx,ty-1)])return id;if(SOLID[W.get(tx-1,ty)])return BID.lantern_mount_l;if(SOLID[W.get(tx+1,ty)])return BID.lantern_mount_r;return id}
G.mountFor=mountFor;

// stations aboard count for crafting while you sail (furnaces and forges only while lit)
export function shipStations(p){const set=new Set(),s=p&&p.ship;if(!s)return set;for(let ci=0;ci<s.fg.length;ci++){const id=s.fg[ci];if(!id||!B[id].station)continue;const k=B[id].k;if((k==='furnace'||k==='forge')&&!(s.fuel[ci]>0))continue;set.add(k)}return set}
export function shipHud(p){const s=p&&p.ship;if(s)return `Hull ${s.hp}/${s.maxHp}${s.hp<=0?' · falling apart':''}`;const W=G.world;if(!W||!W.anchored||!p)return '';const tx=Math.floor((p.x+6)/TS),ty=Math.floor((p.y+20)/TS);const a=W.anchored.find(a=>tx>=a.x0-1&&tx<=a.x0+a.w&&ty>=a.y0-2&&ty<=a.y0+a.h);return a?`Anchored · Hull ${a.hp}/${a.maxHp}`:''}

// ---- light from lanterns aboard, and the shadow a hull casts on the water below ----
export function shipLights(L,rx,ry,rw,rh){for(const s of ships()){const ox=Math.floor(s.x/TS)-rx,oy=Math.floor(s.y/TS)-ry;
  // shadow: each column darkens below the lowest part of the hull, fading with depth
  for(let cx=0;cx<s.w;cx++){let b=-1;for(let cy=s.h-1;cy>=0;cy--)if(SOLID[s.fg[cy*s.w+cx]]){b=cy;break}if(b<0)continue;const x=ox+cx;if(x<0||x>=rw)continue;for(let d=1;d<=22;d++){const y=oy+b+d;if(y<0)continue;if(y>=rh)break;L[y*rw+x]*=.45+.55*(d/22)}}
  for(let ci=0;ci<s.fg.length;ci++){const lv=B[s.fg[ci]].light;if(!lv)continue;const fx=ox+ci%s.w,fy=oy+((ci/s.w)|0),R=Math.ceil(9*lv);
   for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const x=fx+dx,y=fy+dy;if(x<0||y<0||x>=rw||y>=rh)continue;const v=lv*(1-Math.hypot(dx,dy)/(R+1));if(v>L[y*rw+x])L[y*rw+x]=v}}}}

// ---- saving, and carrying a ship to another world ----
export function shipsSave(){return ships().map(s=>({id:s.id,w:s.w,h:s.h,fg:s.fg.map(id=>B[id].k),bg:s.bg.slice(),x:s.x,y:s.y,chests:s.chests,fuel:s.fuel,dry:s.dry,cleared:s.cleared||[],hp:s.hp,maxHp:s.maxHp,sails:s.sails,dir:s.dir||1,face:s.face||1}))}
export function sealAnchored(){const W=G.world;if(!W)return;for(const a of W.anchored||[])if(a.dry)markDry(W,a.dry,true)}
export function shipsLoad(a){sealAnchored();G.ships=(a||[]).map(o=>{const s={...o,id:o.id||newId(),fg:o.fg.map(k=>BID[k]||0),vx:0,chests:o.chests||{},fuel:o.fuel||{},dry:o.dry||[],cleared:o.cleared||[],face:o.face||o.dir||1};prep(s);return s})}
export function takeShip(s){restoreWater(s);const i=ships().indexOf(s);if(i>=0)ships().splice(i,1);return s}
export function putShip(s){s.cleared=[];s.wx=s.wy=null;prep(s);ships().push(s);syncWater(s,true)}
// the block of a sailing ship at a point in the world (0 if none): for ropes and ladders aboard
export function shipCell(x,y){for(const s of ships()){const cx=Math.floor((x-s.x)/TS),cy=Math.floor((y-s.y)/TS);if(cx>=0&&cy>=0&&cx<s.w&&cy<s.h){const id=s.fg[cy*s.w+cx];if(id)return id}}return 0}
G.shipCell=shipCell;
G.shipHit=shipHit;G.shipLand=shipLand;G.shipStations=shipStations;G.shipHud=shipHud;
