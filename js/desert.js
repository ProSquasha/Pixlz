// Pixlz — the desert's heat on ice: packed ice set down in the desert keeps the air around it cool (see ambientTemp),
// but it slowly softens back into ordinary ice, and ice melts into water, which then spreads thin and dries up.
// The desert's cold winter nights pause the melting.
import {BID,TS} from './data.js';
import {G,isNight} from './entities.js';

const SCAN=120;// ticks between checks
const PACKED=120,ICE=60;// checks before packed ice turns to ice (about 4 minutes) and ice to water (about 2)
export function desertTick(host){const W=G.world;if(!host||!W||W.obio||G.tick%SCAN!==17)return;
 const winterNight=isNight()&&G.sw&&G.sw('winter')>.5;if(winterNight)return;
 const M=W.melt||(W.melt={}),PI=BID.packed_ice,IC=BID.ice,seen=new Set();
 for(const q of[G.player,...(G.remotes||[])]){if(!q||q.dead)continue;const cx=Math.floor(q.x/TS),cy=Math.floor(q.y/TS);
  for(let y=Math.max(1,cy-30);y<Math.min(W.h-1,cy+30);y++)for(let x=Math.max(0,cx-50);x<Math.min(W.w,cx+50);x++){if(W.biome[x]!==3||y>W.surf[x]+30)continue;const i=y*W.w+x;if(seen.has(i))continue;seen.add(i);const id=W.fg[i];if(id!==PI&&id!==IC){if(M[i])delete M[i];continue}
   const n=(M[i]||0)+(isNight()?.5:1)*(G.sw?1+.5*G.sw('summer'):1);M[i]=n;
   if(id===PI&&n>=PACKED){W.set(x,y,IC);M[i]=0;drip(x,y)}
   else if(id===IC&&n>=ICE){W.set(x,y,0);W.lq[i]=8;if(W.qL)W.qL(i);W.wake(x,y);if(G.netLq)G.netLq(i);delete M[i];drip(x,y)}
   else if(Math.random()<.2)drip(x,y)}}}
function drip(x,y){for(let k=0;k<3;k++)G.parts.push({x:x*TS+2+Math.random()*12,y:y*TS+TS-1,vx:0,vy:.5,c:'rgba(150,200,250,.8)',life:18,g:.12})}
