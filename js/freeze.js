// Pixlz — water and ice through the year. Lakes in the cold lands skin over with ice as the snow comes and open up again
// in the thaw; broken ice is slush, which only keeps where it's cold; packed ice and ice melt beside a fire or a lit
// furnace; and packed ice grows in the caves under the tundra and the mountains.
import {B,BID,TS,SOLID} from './data.js';
import {G,msg} from './entities.js';
import {resetChunks} from './render.js';
import {SLUSH,LAVA} from './world.js';
import {hash2} from './util.js';

const players=()=>[G.player,...(G.remotes||[])].filter(q=>q&&!q.dead);
const cold=b=>G.snowyAt&&G.snowyAt(b);
const COLDLAND=b=>b===4||b===6;

// packed ice veins in the stone round tundra and mountain caves (laid down once per world, old ones too)
function packedVeins(W){const PI=BID.packed_ice,OK=new Set([BID.stone,BID.ice,BID.snow,BID.gravel,BID.granite,BID.dirt].filter(Boolean));let n=0;
 for(let x=2;x<W.w-2;x++){if(!COLDLAND(W.biome[x]))continue;for(let y=W.surf[x]+3;y<Math.min(W.h-3,W.surf[x]+110);y++){const i=y*W.w+x;if(!OK.has(W.fg[i]))continue;
  if(!(W.fg[i-1]===0||W.fg[i+1]===0||W.fg[i-W.w]===0||W.fg[i+W.w]===0))continue;if(hash2(x,y,71)>.016)continue;
  const r=1+(hash2(x,y,72)<.5?1:0);for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(dx*dx+dy*dy>r*r+1)continue;const j=(y+dy)*W.w+x+dx;if(OK.has(W.fg[j])){W.fg[j]=PI;n++}}}}
 W.packedGen=1;return n}

function heatNear(W,x,y){for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const id=W.get(x+dx,y+dy),k=B[id]&&B[id].k;if(!k)continue;
  if(k.startsWith('campfire_'))return true;if((k==='furnace'||k==='forge')&&W.fuel&&W.fuel.get((y+dy)*W.w+x+dx)>0)return true}return false}

export function freezeTick(host){const W=G.world;if(!host||!W||W.obio)return;
 if(!W.packedGen){const n=packedVeins(W);if(n)resetChunks()}
 const inst=G.freezeInstant;if(G.tick%60!==31&&!inst)return;G.freezeInstant=0;const pr=inst?1:.25;const F=W.frozen||(W.frozen=new Set()),M=W.melt||(W.melt={});const done=new Set();
 for(const q of players()){const cx=Math.floor(q.x/TS),cy=Math.floor(q.y/TS);
  // the surface of lakes: freeze in the cold, thaw when it passes
  for(let x=Math.max(2,cx-(inst?160:70));x<Math.min(W.w-2,cx+(inst?160:70));x++){if(done.has(x))continue;done.add(x);const b=W.biome[x];if(b===0||b===3||b===5)continue;
   const c=cold(b);for(let y=Math.max(1,W.surf[x]-30);y<Math.min(W.h-1,W.surf[x]+12);y++){const i=y*W.w+x,v=W.lq[i];
    if(c&&(v&15)>=6&&!(v&(LAVA|SLUSH))&&!W.fg[i]&&!W.fg[i-W.w]&&!(W.lq[i-W.w]&15)&&W.skyH[x]>y){if(Math.random()<pr){W.lq[i]=0;W.set(x,y,BID.ice);F.add(i)}break}
    if(!c&&F.has(i)){if(W.fg[i]!==BID.ice){F.delete(i);continue}if(Math.random()<pr){W.set(x,y,0);W.lq[i]=8;W.qL(i);W.wake(x,y);if(G.netLq)G.netLq(i);F.delete(i)}}}}
  // slush only keeps in the cold; elsewhere it melts into water. Ice and packed ice melt beside a fire or a lit furnace
  for(let y=Math.max(1,cy-30);y<Math.min(W.h-1,cy+30);y++)for(let x=Math.max(1,cx-50);x<Math.min(W.w-1,cx+50);x++){const i=y*W.w+x,v=W.lq[i],id=W.fg[i];
   if(v&SLUSH){const b=W.biome[x],keeps=(cold(b)&&y<W.surf[x]+20)||(COLDLAND(b)&&y<W.surf[x]+120);if(!keeps&&Math.random()<.12){W.lq[i]=v&15;W.qL(i);if(G.netLq)G.netLq(i)}continue}
   if((id===BID.ice||id===BID.packed_ice)&&heatNear(W,x,y)){const n=(M[i]||0)+1;M[i]=n;if(Math.random()<.3)G.parts.push({x:x*TS+2+Math.random()*12,y:y*TS+TS-1,vx:0,vy:.5,c:'rgba(150,200,250,.8)',life:18,g:.12});
    if(id===BID.packed_ice&&n>=15){W.set(x,y,BID.ice);M[i]=0}else if(id===BID.ice&&n>=8){W.set(x,y,0);W.lq[i]=8;W.qL(i);W.wake(x,y);if(G.netLq)G.netLq(i);delete M[i];F.delete(i)}}}}}

// water buckets freeze solid if you carry them about out in the cold (waterskins, worn close, don't)
export function freezeBuckets(p,A){if(!A||!A.exposed||A.T>-.6||p.warm||Math.random()>.015)return;
 for(let i=0;i<p.inv.length;i++){const s=p.inv[i];if(!s||!s.k.endsWith('_bucket_water'))continue;p.inv[i]={k:s.k.replace('_bucket_water','_bucket_ice'),n:1};msg('Your bucket of water froze solid in the cold','#bfe0ff');return}}
G.freezeBuckets=freezeBuckets;
