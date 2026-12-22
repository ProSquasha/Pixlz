// Pixlz — how the seasons look: fall colours, falling leaves and leaf litter, bare winter trees, snow settling on the
// ground and on leaves after the first snowfall, the spring thaw, and tundra going green for the warm half of the year.
// All of it is drawn on top of the world, so no block ever changes and nothing needs saving except how much snow lies.
import {B,BID,TS,OPAQUE} from './data.js';
import {atlas,atlasXY,VAR} from './textures.js';
import {G} from './entities.js';
import {hash2,clamp} from './util.js';
import {season,SEASON_DAYS} from './seasons.js';

// trees that turn and drop their leaves; evergreens and tropical trees keep theirs
const DECID=new Uint8Array(1024);for(const k of['oak_leaves','birch_leaves','apple_leaves','pear_leaves','bush_leaves'])if(BID[k]!=null)DECID[BID[k]]=1;
// biomes with a real fall and winter: plains, forest, swamp, tundra, mountains
const TEMPERATE=b=>b===1||b===2||b===7||b===4||b===6;
const GRASSY=new Uint8Array(1024);for(const k of['grass','prairie_grass','swamp_grass','dirt'])if(BID[k]!=null)GRASSY[BID[k]]=1;
const SNOWG=BID.snowy_grass,GRASS=BID.grass;

// the look of the year right now, worked out once per frame
let FX={t:-1};
export function seasonLook(){if(FX.t===G.tick)return FX;const q=season(),p=q.dayF/SEASON_DAYS;
 let turn=0,bare=0,litter=0;
 if(q.name==='fall'){turn=clamp(p*1.8,0,1);bare=clamp((p-.55)/.45,0,1);litter=clamp((p-.25)/.5,0,1)}
 else if(q.name==='winter'){bare=1;litter=1}
 else if(q.name==='spring'){bare=1-clamp(q.dayF/3,0,1);litter=1-clamp(q.dayF/2,0,1)}
 const lush=q.name==='summer'?1:q.name==='spring'?clamp((q.dayF-1)/3,0,1):q.name==='fall'?1-clamp(q.dayF/4,0,1):0;
 FX={t:G.tick,q,turn,bare,litter,lush,snow:G.stats&&G.stats.snowC||0};return FX}

// how much snow lies on the ground in a biome right now, 0..1
export function snowCover(b){const L=seasonLook();if(b===6)return 1;if(b===4)return 1-L.lush;if(b===1||b===2||b===7)return L.snow;return 0}

// recoloured copies of leaf tiles, made once each when first needed
const PAL=[[214,112,38],[226,178,46],[186,58,36],[160,104,52]],cache=new Map();
function tinted(id,v,pi){const key=id*64+v*8+pi;let c=cache.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=TS;const x=c.getContext('2d'),[sx,sy]=atlasXY(id,v);
 x.drawImage(atlas,sx,sy,TS,TS,0,0,TS,TS);const d=x.getImageData(0,0,TS,TS),a=d.data,P=PAL[pi];
 for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const l=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)/150;a[i]=clamp(P[0]*l,0,255);a[i+1]=clamp(P[1]*l,0,255);a[i+2]=clamp(P[2]*l,0,255)}
 x.putImageData(d,0,0);cache.set(key,c);return c}
// bare branches where a leaf block stood: the canopy's outline kept as a sparse tangle of twigs
const twigs=new Map();function twig(id,v,bud){const key=id*16+v*2+(bud?1:0);let c=twigs.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=TS;const x=c.getContext('2d'),[sx,sy]=atlasXY(id,v);
 x.drawImage(atlas,sx,sy,TS,TS,0,0,TS,TS);const d=x.getImageData(0,0,TS,TS),a=d.data;
 for(let py=0;py<TS;py++)for(let px=0;px<TS;px++){const i=(py*TS+px)*4;if(!a[i+3])continue;const h=hash2(px+v*31,py+id*7,60),line=((px+py*2+v)%5===0)||((px*2-py+v*3)%7===0);
  if(line&&h<.9){const dk=hash2(px,py,61)<.5;if(bud&&hash2(px,py,64)<.22){a[i]=128;a[i+1]=196;a[i+2]=72}else{a[i]=dk?78:104;a[i+1]=dk?56:76;a[i+2]=dk?36:50}a[i+3]=255}else a[i+3]=0}
 x.putImageData(d,0,0);twigs.set(key,c);return c}
// a layer of snow on top of a block
function snowCap(ctx,X,Y,tx,ty){ctx.fillStyle='#c9d6e2';ctx.fillRect(X,Y+3,TS,1);ctx.fillStyle='#f3f7fb';ctx.fillRect(X,Y,TS,3);
 for(let k=0;k<4;k++){const h=hash2(tx,ty*5+k,62);ctx.fillRect(X+((h*14)|0),Y+3,2+((h*7)|0)%3,1)}ctx.fillStyle='#ffffff';ctx.fillRect(X+((hash2(tx,ty,63)*10)|0),Y,4,1)}

// what to draw for a leaf tile: null for its normal look, or a canvas (tinted or bare)
export function leafLook(W,id,v,tx,ty){if(!DECID[id]||ty>=W.skyH[tx]+30)return null;const b=W.biome[tx];if(!TEMPERATE(b))return null;const L=seasonLook();
 const h=hash2(tx,ty,41);if(L.bare>h)return twig(id,v,L.q.name==='spring');if(L.turn>hash2(tx,ty,42))return tinted(id,v,(hash2(tx,ty,43)*(L.bare>0?4:3))|0);return null}

// snow lying on top of leaves open to the sky
export function leafSnow(ctx,W,tx,ty,X,Y){const id=W.get(tx,ty-1);if(id&&(B[id].leaf||OPAQUE[id]))return;const s=snowCover(W.biome[tx]);if(s<=hash2(tx,ty,44))return;
 ctx.fillStyle='#f2f6fa';ctx.fillRect(X+1,Y,TS-2,2);ctx.fillStyle='#dce6f0';ctx.fillRect(X+3,Y+2,TS-6,1)}

// the ground: leaf litter under trees, a dusting of snow, autumn-dry grass, green tundra
export function drawGround(ctx,W,tx0,tx1,ty0,ty1){const L=seasonLook();if(W.obio)return;
 for(let tx=tx0;tx<=tx1;tx++){const b=W.biome[tx];if(!TEMPERATE(b))continue;let ty=W.skyH[tx];if(ty<ty0||ty>ty1+1||ty>=W.h)continue;const id=W.fg[ty*W.w+tx],X=tx*TS,Y=ty*TS,v=(hash2(tx,ty)*VAR)|0;
  if(W.lq[(ty-1)*W.w+tx])continue;
  // tundra greens up in the warm months
  if(id===SNOWG){if(b===4&&L.lush>hash2(tx,ty,45)){const[sx,sy]=atlasXY(GRASS,v);ctx.drawImage(atlas,sx,sy,TS,TS,X,Y,TS,TS)}else snowCap(ctx,X,Y,tx,ty);continue}
  if(!GRASSY[id])continue;
  if(L.turn>0&&id!==BID.dirt&&b!==4&&b!==6){ctx.fillStyle=`rgba(196,150,62,${.28*Math.min(L.turn,1-L.bare*.5)})`;ctx.fillRect(X,Y,TS,3)}
  if(L.litter>0&&b!==4&&b!==6&&underTree(W,tx,ty)){const n=Math.round(7*L.litter);for(let k=0;k<n;k++){const h=hash2(tx*7+k,ty,46);if(h>L.litter+.2)continue;
   ctx.fillStyle=PALC[(hash2(tx,k,47)*4)|0];ctx.fillRect(X+((hash2(tx,k,48)*15)|0),Y-1+((hash2(tx,k,49)*2)|0),hash2(k,tx,50)<.5?2:1,1)}}
  const s=snowCover(b);if(s>hash2(tx,ty,51))snowCap(ctx,X,Y,tx,ty);else if(s>hash2(tx,ty,51)-.25){ctx.fillStyle='#eef3f8';for(let k=0;k<5;k++)ctx.fillRect(X+((hash2(tx,k,52)*14)|0),Y,2,1)}}}
const PALC=['#d07028','#e0b030','#b03a22','#8a5a30'];
function underTree(W,tx,ty){for(let dx=-1;dx<=1;dx++)for(let y=ty-1;y>=Math.max(0,ty-9);y--){const id=W.get(tx+dx,y);if(DECID[id])return true;if(OPAQUE[id])break}return false}

// leaves drifting down through the fall
const LEAVES=[];
export function drawFallingLeaves(ctx,W,tx0,tx1,ty0,ty1){const L=seasonLook();
 if(L.turn>0&&L.bare<1&&!W.obio&&LEAVES.length<90){const tries=Math.ceil((tx1-tx0)*(ty1-ty0)/90);for(let i=0;i<tries;i++){const tx=tx0+((Math.random()*(tx1-tx0+1))|0),ty=ty0+((Math.random()*(ty1-ty0+1))|0);
  if(!W.inb(tx,ty)||!DECID[W.fg[ty*W.w+tx]]||W.get(tx,ty+1)||!TEMPERATE(W.biome[tx])||Math.random()>.05*L.turn)continue;
  LEAVES.push({x:tx*TS+Math.random()*TS,y:ty*TS+TS,ph:Math.random()*6.28,c:PALC[(Math.random()*(L.bare>0?4:3))|0],life:600})}}
 for(let i=LEAVES.length-1;i>=0;i--){const f=LEAVES[i];f.ph+=.05;f.y+=.32;f.x+=Math.sin(f.ph)*.55+(G.windX||0);f.life--;
  const tx=Math.floor(f.x/TS),ty=Math.floor(f.y/TS);if(f.life<=0||(W.inb(tx,ty)&&(OPAQUE[W.fg[ty*W.w+tx]]||W.lq[ty*W.w+tx]))){LEAVES.splice(i,1);continue}
  ctx.fillStyle=f.c;const w=Math.abs(Math.cos(f.ph))>.5?2:1;ctx.fillRect(Math.round(f.x),Math.round(f.y),w,1)}}
