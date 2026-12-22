// Pixlz — world storage, tile edits, lighting, liquids, save/load
import {B,BID,SOLID,PLAT,TRANS,EMIT,OPAQUE,CHUNK,WL,BLOCK_KEYS,LEGACY_ORDERS,WETOK,DATE_CROWN} from './data.js';
import {G} from './entities.js';
export const LAVA=16,SLUSH=32;// slush: broken ice, flowing as slowly as lava and as cold as it sounds
export class World{
 constructor(w,h,seed){this.w=w;this.h=h;this.seed=seed;const n=w*h;
  this.fg=new Uint16Array(n);this.bg=new Uint8Array(n);this.lq=new Uint8Array(n);
  this.skyH=new Int16Array(w);this.skyH2=new Int16Array(w);this.skyZ=Math.floor(h*.17);this.surf=new Int16Array(w);this.biome=new Uint8Array(w);
  this.chests=new Map();this.dirtyT=[];this.lqQ=[];this.lqIn=new Uint8Array(n);this.layers={};this.seaLevel=0;this.spawn={x:0,y:0};
  this.onBreak=null;this.light=null;this.crops=new Map();this.saplings=new Map();this.age=0;this.ruins=[];this.wrecks=[];this.castles=[];this.under=[];this.mines=[];this.cursed=new Set()}
 inb(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h}
 get(x,y){if(x<0||x>=this.w||y>=this.h)return BID.bedrock;if(y<0)return 0;return this.fg[y*this.w+x]}
 wall(x,y){if(!this.inb(x,y))return 0;return this.bg[y*this.w+x]}
 liq(x,y){if(!this.inb(x,y))return 0;return this.lq[y*this.w+x]}
 solid(x,y){return SOLID[this.get(x,y)]}
 markDirty(x,y){const w=this.w;this.dirtyT.push(y*w+x);if(y>0)this.dirtyT.push((y-1)*w+x);const F=BID.fence;
  for(const dx of[-1,1])if(this.get(x+dx,y)===F){this.dirtyT.push(y*w+x+dx);if(y>0)this.dirtyT.push((y-1)*w+x+dx)}}
 updateSky(x){const w=this.w,fg=this.fg;let y=0;while(y<this.h&&!OPAQUE[fg[y*w+x]])y++;this.skyH[x]=y;
  // sky islands sit above skyZ: sunlight below that height ignores them, so they never shade the land
  let y2=this.skyZ;while(y2<this.h&&!OPAQUE[fg[y2*w+x]])y2++;this.skyH2[x]=y2}
 computeSky(){for(let x=0;x<this.w;x++)this.updateSky(x)}
 // swap a block for a twin of the same shape (a plant for its withered self) without re-checking what holds it up
 swap(x,y,id){if(!this.inb(x,y))return;const i=y*this.w+x,old=this.fg[i];if(old===id)return;this.fg[i]=id;this.markDirty(x,y);if(this.onSet)this.onSet(i);if(OPAQUE[old]!==OPAQUE[id])this.updateSky(x)}
 set(x,y,id){if(!this.inb(x,y))return;const i=y*this.w+x,old=this.fg[i];if(old===id)return;this.fg[i]=id;this.markDirty(x,y);if(this.onSet)this.onSet(i);
  if(OPAQUE[old]!==OPAQUE[id])this.updateSky(x);this.wake(x,y);
  if(id&&SOLID[id]&&!WETOK[id])this.lq[i]=0;
  if(!id||!SOLID[id])this.checkNeighbors(x,y);
  if(id&&B[id].grav)this.fall(x,y)}
 setWall(x,y,id){if(!this.inb(x,y))return;const i=y*this.w+x;if(this.bg[i]===id)return;this.bg[i]=id;this.markDirty(x,y);if(this.onSet)this.onSet(i)}
 fall(x,y){let id=this.get(x,y);if(!B[id].grav)return;let ny=y;while(ny+1<this.h&&!this.fg[(ny+1)*this.w+x])ny++;if(ny!==y){const i=y*this.w+x;this.fg[i]=0;this.markDirty(x,y);this.fg[ny*this.w+x]=id;this.markDirty(x,ny);this.updateSky(x);this.checkNeighbors(x,y)}}
 checkNeighbors(x,y){ // support rules for plants/torches and falling blocks
  const up=this.get(x,y-1),dn=this.get(x,y+1);
  if(B[up].grav)this.fall(x,y-1);
  // a cactus needs solid ground or more cactus under it: take the sand away and the whole column comes down
  if(up===BID.cactus&&!SOLID[this.get(x,y)]&&this.get(x,y)!==BID.cactus)this.breakAt(x,y-1);
  if(B[up].deco==='floor'&&!SOLID[this.get(x,y)]&&!B[up].solid&&!(B[up].kelp&&B[this.get(x,y)].kelp))this.breakAt(x,y-1);
  if(B[up].deco==='torch')this.checkTorch(x,y-1);
  if(B[dn].deco==='ceil'&&!SOLID[this.get(x,y)])this.breakAt(x,y+1);
  for(const dx of[-1,1]){const s=this.get(x+dx,y);if(B[s].deco==='torch')this.checkTorch(x+dx,y)}}
 checkTorch(x,y){if(this.solid(x,y+1)||this.solid(x-1,y)||this.solid(x+1,y)||this.wall(x,y))return;this.breakAt(x,y)}
 breakAt(x,y){const id=this.get(x,y);if(!id)return;this.set(x,y,0);if(this.onBreak)this.onBreak(x,y,id)}
 // water plants left high and dry wither away
 dryPlants(x0,y0,x1,y1){for(let y=Math.max(1,y0);y<Math.min(this.h-1,y1);y++)for(let x=Math.max(1,x0);x<Math.min(this.w-1,x1);x++){const i=y*this.w+x;if(this.lq[i]&15)continue;const b=B[this.fg[i]];if(b&&b.aqua)this.breakAt(x,y)}}
 // water finds its level: within one connected body, the highest water moves to the lowest open spot,
 // so pools joined underneath, or pressed up against a ceiling, even out the way real water does
 levelWater(x0,y0,x1,y1){const w=this.w,lq=this.lq,fg=this.fg,seen=new Uint8Array(0),vis=new Set();
  const wet=i=>{const v=lq[i];return(v&15)&&!(v&LAVA)&&!SOLID[fg[i]]};
  for(let y=Math.max(1,y0);y<Math.min(this.h-1,y1);y++)for(let x=Math.max(1,x0);x<Math.min(w-1,x1);x++){const s=y*w+x;if(vis.has(s)||!wet(s))continue;
   const q=[s];vis.add(s);let h=0,big=false;while(h<q.length){const i=q[h++];if(q.length>6000){big=true;break}for(const j of[i-1,i+1,i-w,i+w])if(!vis.has(j)&&wet(j)){vis.add(j);q.push(j)}}
   if(big)continue;
   for(let rep=0;rep<4;rep++){let top=-1,topY=1e9,low=-1,lowY=-1;
    for(const i of q){const lv=lq[i]&15;if(!lv)continue;const cy=(i/w)|0;if(cy<topY||(cy===topY&&lv<(lq[top]&15))){topY=cy;top=i}
     if(lv<8){if(cy>lowY){lowY=cy;low=i}}else{const a=i-w;if(!(lq[a]&15)&&!SOLID[fg[a]]&&cy-1>lowY){lowY=cy-1;low=a}}}
    if(top<0||low<0||lowY<=topY)break;
    const src=lq[top]&15,dst=lq[low]&15,mv=Math.min(src,8-dst,4);if(mv<=0)break;
    lq[top]=src-mv;lq[low]=dst+mv;if(!q.includes(low))q.push(low);for(const k of[top,low]){this.qL(k);this.markDirty(k%w,(k/w)|0)}}}}
 canSupport(x,y,id){const b=B[id];if(b.sapling==='date_palm')return this.dateSpot(x,y);if(b.crop)return this.get(x,y+1)===BID.farmland;if(b.kelp)return this.solid(x,y+1)||!!B[this.get(x,y+1)].kelp;if(b.deco==='floor')return this.solid(x,y+1);if(b.deco==='ceil'){const u=this.get(x,y-1);return SOLID[u]||B[u].leaf||(b.hang&&B[u].hang)}if(b.deco==='torch')return this.solid(x,y+1)||this.solid(x-1,y)||this.solid(x+1,y)||this.wall(x,y)>0;return true}
 // ---------- liquids ----------
 wake(x,y){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!this.inb(x+dx,y+dy))continue;const i=(y+dy)*this.w+x+dx;if(this.lq[i])this.qL(i)}}
 qL(i){if(!this.lqIn[i]){this.lqIn[i]=1;this.lqQ.push(i)}}
 stepLiquids(max,lavaTick){const w=this.w,fg=this.fg,lq=this.lq,inq=this.lqIn;const Q=this.lqQ,NW=this.nw;if(!Q.length)return;this.lqQ=[];let n=0;
  for(let qi=0;qi<Q.length;qi++){const i=Q[qi];if(n>=max){this.lqQ.push(i);continue}inq[i]=0;let v=lq[i],lvl=v&15;if(!lvl)continue;
   const lava=v&(LAVA|SLUSH);if(lava&&!lavaTick){this.qL(i);continue}n++;const x=i%w,y=(i/w)|0;let moved=false;
   if(SOLID[fg[i]]){if(!WETOK[fg[i]])lq[i]=0;continue}
   if(NW&&NW[i]){lq[i]=0;continue}
   if(y<this.h-1){const j=i+w;if(!SOLID[fg[j]]&&!(NW&&NW[j])){const u=lq[j];
     if(u&&((u&(LAVA|SLUSH))!==lava)){if((u|lava)&LAVA){this.set(x,y+1,BID.obsidian);lq[j]=0;lq[i]=0;this.wake(x,y);continue}
      // slush settling into water melts into it; water falling onto slush is chilled into it
      const space0=8-(u&15),mv0=Math.min(space0,lvl);if(mv0>0){lq[j]=((u&15)+mv0)|(u&SLUSH);lvl-=mv0;lq[i]=lvl?(lvl|lava):0;moved=true;this.qL(j)}}
     else{const space=8-(u&15);if(space>0){const mv=Math.min(space,lvl);lq[j]=((u&15)+mv)|lava;lvl-=mv;lq[i]=lvl?(lvl|lava):0;moved=true;this.qL(j)}}}}
   // sideways: look along the row for somewhere lower (a shallower cell or a drop) and send water there,
   // so a surface always levels out and thin films slide down slopes instead of hanging on them
   if(lvl>0){const dirs=Math.random()<.5?[-1,1]:[1,-1],H=this.h;
    for(const d of dirs){if(!lvl)break;let tj=-1,tk=0,drop=false;
     for(let k=1;k<=24;k++){const nx=x+d*k;if(nx<0||nx>=w)break;const j=i+d*k;if(SOLID[fg[j]]||(NW&&NW[j]))break;const u=lq[j];
      if(u&&((u&(LAVA|SLUSH))!==lava)){if(k===1&&((u|lava)&LAVA)){this.set(nx,y,BID.obsidian);lq[j]=0}break}
      const ul=u&15;if(ul>lvl)break;
      const b=j+w,dp=y<H-1&&!SOLID[fg[b]]&&!(NW&&NW[b])&&(lq[b]&15)<8&&!(lq[b]&&((lq[b]&(LAVA|SLUSH))!==lava));
      if(dp&&ul<8){tj=j;tk=k;drop=true;break}
      if(ul<lvl-1){tj=j;tk=k;break}
      if(!ul&&lvl<2&&k>6)break}
     if(tj<0)continue;const ul=lq[tj]&15;const mv=drop&&tk===1?Math.max(1,Math.min(8-ul,Math.ceil(lvl/2))):1;
     lq[tj]=(ul+mv)|lava;lvl-=mv;lq[i]=lvl?(lvl|lava):0;moved=true;this.qL(tj);if(tj+w<lq.length&&lq[tj+w])this.qL(tj+w)}}
   // the open ocean is an endless source: sea water below sea level never runs dry
   if(!lava&&y>=this.seaLevel&&this.biome&&this.biome[x]===0&&this.surf&&y<this.surf[x]&&(lq[i]&15)<8){lq[i]=8;moved=true}
   if(moved){this.qL(i);if(y>0&&lq[i-w])this.qL(i-w);if(y>0&&x>0&&lq[i-w-1])this.qL(i-w-1);if(y>0&&x<w-1&&lq[i-w+1])this.qL(i-w+1);if(lq[i-1])this.qL(i-1);if(lq[i+1])this.qL(i+1)}}}
 // ---------- crops ----------
 plant(x,y,crop){this.set(x,y,BID[crop+'_crop_0']);this.crops.set(y*this.w+x,this.age+2400+Math.floor(Math.random()*1800))}
 // saplings grow into a full tree once their time comes, if there's room
 growSaplings(){for(const[i,due]of this.saplings){if(due>this.age)continue;const id=this.fg[i],b=B[id];if(!b.sapling){this.saplings.delete(i);continue}const x=i%this.w,y=(i/this.w)|0;
  if(this.growTree(x,y+1,b.sapling))this.saplings.delete(i);else this.saplings.set(i,this.age+3600)}}
 // date palms take root only in sand right beside water
 dateSpot(x,y){const g=this.get(x,y+1);if(g!==BID.sand&&g!==BID.shell_sand)return false;for(let dy=0;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const l=this.liq(x+dx,y+dy);if((l&15)&&!(l&LAVA))return true}return false}
 growTree(x,s,type){const T={oak:['oak_log','oak_leaves',6,10],birch:['birch_log','birch_leaves',8,12],pine:['pine_log','pine_leaves',9,15],palm:['palm_log','palm_leaves',8,12],date_palm:['date_palm_log','date_fronds',5,8],jungle:['jungle_log','jungle_leaves',13,20],mangrove:['mangrove_log','mangrove_leaves',7,10],apple:['apple_log','apple_leaves',5,8],mango:['mango_log','mango_leaves',7,11],pear:['pear_log','pear_leaves',6,9]}[type];if(!T)return false;
  const lg=BID[T[0]],lf=BID[T[1]],h=T[2]+Math.floor(Math.random()*(T[3]-T[2]+1));for(let k=2;k<=h+2;k++){const id=this.get(x,s-k);if(SOLID[id]||B[id].log)return false}
  this.set(x,s-1,0);for(let k=1;k<=h;k++)this.set(x,s-k,lg);const ty=s-h,leaf=(X,Y)=>{if(!this.get(X,Y))this.set(X,Y,lf)};
  if(type==='oak'||type==='apple'){for(let dy=-3;dy<=2;dy++)for(let dx=-3;dx<=3;dx++)if(dx*dx+dy*dy*1.4<10+Math.random()*3)leaf(x+dx,ty+dy)}
  else if(type==='pear'){for(let dy=-4;dy<=2;dy++)for(let dx=-3;dx<=3;dx++)if(dx*dx/7+dy*dy/12<1)leaf(x+dx,ty+dy)}
  else if(type==='mango'){for(let dy=-3;dy<=2;dy++)for(let dx=-5;dx<=5;dx++)if(dx*dx/24+dy*dy/7<1)leaf(x+dx,ty+dy)}
  else if(type==='birch'){for(let dy=-4;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx*dx/5+dy*dy/14<1)leaf(x+dx,ty+dy)}
  else if(type==='pine'){for(let k=0;k<Math.floor(h*.75);k++){const w=Math.floor(k/2.2)+(k%3===2?0:1);for(let dx=-w;dx<=w;dx++)leaf(x+dx,ty-1+k)}leaf(x,ty-2)}
  else if(type==='date_palm'){for(const[dx,dy,k]of DATE_CROWN)if(!this.get(x+dx,ty+dy))this.set(x+dx,ty+dy,BID[k])}
  else if(type==='palm'){leaf(x,ty-1);for(const d of[-1,1])for(let k=1;k<=4;k++){leaf(x+d*k,ty-1+(k>2?1:0));if(k>=3)leaf(x+d*k,ty+(k>2?1:0))}}
  else if(type==='mangrove'){this.set(x,s-1,0);for(const d of[-1,1]){if(!this.get(x+2*d,s-1))this.set(x+2*d,s-1,lg);if(!this.get(x+d,s-2))this.set(x+d,s-2,lg)}for(let dy=-2;dy<=1;dy++)for(let dx=-5;dx<=5;dx++)if(dx*dx/28+dy*dy/4.5<1)leaf(x+dx,ty+dy)}
  else{for(let dy=-4;dy<=2;dy++)for(let dx=-5;dx<=5;dx++)if(dx*dx/30+dy*dy/9<1)leaf(x+dx,ty+dy)}
  return true}
 growCrops(){for(const[i,next]of this.crops){if(next>this.age)continue;const id=this.fg[i],b=B[id];if(!b.crop||b.crop.st>=3){this.crops.delete(i);continue}
   const x=i%this.w,y=(i/this.w)|0;if(G.frozenAt&&G.frozenAt(this,x,y+1)){this.crops.set(i,this.age+600);continue}
   this.set(x,y,BID[b.crop.t+'_crop_'+(b.crop.st+1)]);if(b.crop.st+1>=3)this.crops.delete(i);else this.crops.set(i,this.age+Math.round((2400+Math.floor(Math.random()*1800))*(G.cropSlow?G.cropSlow():1)))}}
 // ---------- lighting ----------
 computeLight(rx,ry,rw,rh,sky){const n=rw*rh;if(!this.light||this.light.length<n)this.light=new Float32Array(n);const L=this.light,w=this.w,fg=this.fg,lq=this.lq;
  if(!this.dec||this.dec.length<n)this.dec=new Float32Array(n);const dec=this.dec;
  // sunlight thins out with water depth: the deep ocean is black without your own light
  if(!this.wd||this.wd.length<rw)this.wd=new Int16Array(rw);const wd=this.wd;for(let x=0;x<rw;x++){const wx=rx+x;let d=0;if(wx>=0&&wx<w)for(let yy=ry-1,cap=this.obio?200:40;yy>=0&&d<cap;yy--){const v=lq[yy*w+wx];if((v&15)&&!(v&LAVA))d++;else break}wd[x]=d}
  for(let y=0;y<rh;y++){const wy=ry+y;for(let x=0;x<rw;x++){const wx=rx+x,j=y*rw+x;if(wx<0||wx>=w||wy<0||wy>=this.h){L[j]=wy<0?sky:0;dec[j]=.8;continue}
   const i=wy*w+wx,id=fg[i];let e=EMIT[id];const l=lq[i];if(l&LAVA)e=Math.max(e,.9);
   const wet=(l&15)&&!(l&LAVA);wd[x]=wet?wd[x]+1:0;const deep=!wet?1:this.obio?(wd[x]<8?1:wd[x]<60?1-(wd[x]-8)/52*.62:wd[x]<160?.38*Math.pow(1-(wd[x]-60)/100,1.6):0):(wd[x]<5?1:Math.max(0,1-(wd[x]-5)/14));
   if(wy<this.skyH[wx]||(wy>=this.skyZ&&wy<this.skyH2[wx]))e=Math.max(e,sky*(B[id].leaf?.82:1)*deep);if(wy>=this.layers.hell&&!SOLID[id])e=Math.max(e,.32);
   L[j]=e;dec[j]=SOLID[id]&&!TRANS[id]?.58:(l&&!(l&LAVA)?.84:(B[id].leaf?.86:.9));if(!SOLID[id]){const wl=WL[this.bg[i]];if(wl&&wl.dark)dec[j]=.74}}}
  for(let pass=0;pass<2;pass++){
   for(let y=0;y<rh;y++){const o=y*rw;for(let x=1;x<rw;x++){const j=o+x,v=L[j-1]*dec[j];if(v>L[j])L[j]=v}for(let x=rw-2;x>=0;x--){const j=o+x,v=L[j+1]*dec[j];if(v>L[j])L[j]=v}}
   for(let x=0;x<rw;x++){for(let y=1;y<rh;y++){const j=y*rw+x,v=L[j-rw]*dec[j];if(v>L[j])L[j]=v}for(let y=rh-2;y>=0;y--){const j=y*rw+x,v=L[j+rw]*dec[j];if(v>L[j])L[j]=v}}}
  return L}
 // ---------- save ----------
 toSave(){return{v:2,palette:BLOCK_KEYS,seed:this.seed,w:this.w,h:this.h,fg:this.fg,bg:this.bg,lq:this.lq,surf:this.surf,biome:this.biome,layers:this.layers,seaLevel:this.seaLevel,spawn:this.spawn,chests:[...this.chests.entries()],crops:[...this.crops.entries()],saplings:[...this.saplings.entries()],age:this.age,ruins:this.ruins,wrecks:this.wrecks,castles:this.castles,warps:this.warps||[],cursed:[...this.cursed],under:this.under||[],mines:this.mines||[],ugv:2,dim:this.dim||undefined,pwalls:this.pwalls?[...this.pwalls]:undefined,ugb:this.ugb||undefined,melt:this.melt||undefined,frozen:this.frozen&&this.frozen.size?[...this.frozen]:undefined,packedGen:this.packedGen||undefined,kelpGrow:this.kelpGrow||[],anchored:this.anchored||[],beacons:this.beacons||[],ocean:this.obio?{obio:this.obio,seg:this.oseg,islands:this.islands,derelicts:this.derelicts,whaleFalls:this.whaleFalls,brinePools:this.brinePools}:undefined,fuel:this.fuel?[...this.fuel]:[],seen:this.seen||null}}
 static fromSave(o,metaT){const w=new World(o.w,o.h,o.seed);
  const pal=o.palette||(metaT&&metaT<LEGACY_ORDERS.leadAddedAt?LEGACY_ORDERS.v1:LEGACY_ORDERS.v2);
  // saves from before blocks were 16 bits wide hold them in bytes
  if(!(o.fg instanceof Uint16Array))o.fg=Uint16Array.from(o.fg);
  if(pal.some((k,i)=>BLOCK_KEYS[i]!==k)){const tbl=new Uint16Array(1024);pal.forEach((k,i)=>{tbl[i]=BID[k]!==undefined?BID[k]:0});const f=o.fg;for(let i=0;i<f.length;i++)f[i]=tbl[f[i]]}
  w.fg=o.fg;w.bg=o.bg;w.lq=o.lq;w.surf=o.surf;w.biome=o.biome;w.layers=o.layers;w.seaLevel=o.seaLevel;w.spawn=o.spawn;w.chests=new Map(o.chests||[]);w.crops=new Map(o.crops||[]);w.saplings=new Map(o.saplings||[]);w.age=o.age||0;w.ruins=o.ruins||[];w.wrecks=o.wrecks||[];w.castles=o.castles||[];w.warps=o.warps||[];w.under=o.under||[];if(!o.ugv)for(const U of w.under)if(U.fl!=null)U.fl={0:0,1:1,2:0,3:2,4:3,5:0,6:4,7:5}[U.fl]??0;if(o.seen&&o.seen.length===Math.ceil(o.w/4)*Math.ceil(o.h/4))w.seen=o.seen instanceof Uint8Array?o.seen:Uint8Array.from(o.seen);w.mines=o.mines||[];if(o.dim)w.dim=o.dim;w.beacons=o.beacons||[];w.anchored=o.anchored||[];w.kelpGrow=o.kelpGrow||[];if(o.pwalls)w.pwalls=new Set(o.pwalls);if(o.ugb)w.ugb=o.ugb;if(o.melt)w.melt=o.melt;if(o.frozen)w.frozen=new Set(o.frozen);if(o.packedGen)w.packedGen=1;if(o.ocean){const q=o.ocean;w.obio=q.obio instanceof Uint8Array?q.obio:Uint8Array.from(q.obio||[]);w.oseg=q.seg||[];w.islands=q.islands||[];w.derelicts=q.derelicts||[];w.whaleFalls=q.whaleFalls||[];w.brinePools=q.brinePools||[]}w.fuel=new Map(Array.isArray(o.fuel)?o.fuel:[]);w.cursed=new Set(o.cursed||[]);w.lqIn=new Uint8Array(o.w*o.h);
  // older saves: water that generation left inside solid blocks (under desert ruins) is cleared, so it no longer shows through sand and bricks
  {const f=w.fg,l=w.lq;for(let i=0;i<f.length;i++)if(l[i]&&SOLID[f[i]]&&!WETOK[f[i]])l[i]=0}
  w.computeSky();w.refillWater();return w}
 // older saves: refill the water around blocks that sit in a lake, pond or sea
 // after generating: water settles into any air gap beneath it, and fills pockets under ledges, so no lake or sea hangs
 // over empty space and every body of water has air only at its surface
 settleWater(){const{w,h,fg,lq}=this,open=i=>!SOLID[fg[i]]||WETOK[fg[i]],full=i=>(lq[i]&15)===8&&!(lq[i]&LAVA);
  for(let x=0;x<w;x++){let empty=-1;for(let y=h-1;y>=0;y--){const i=y*w+x;if(!open(i)){empty=-1;continue}const v=lq[i];
   if(v&15){if(v&LAVA){empty=-1;continue}if(empty>=0){lq[empty*w+x]=v;lq[i]=0;empty--}}else if(empty<0)empty=y}}
  // a few blocks in under an overhang at most, so a cave that merely touches a lake isn't flooded end to end
  for(let pass=0;pass<3;pass++){const add=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(lq[i]||!open(i))continue;const up=i-w;if(!(full(up)||(SOLID[fg[up]]&&!WETOK[fg[up]])))continue;if(full(i-1)||full(i+1))add.push(i)}for(const i of add)lq[i]=8}}
 refillWater(){const{w,h,fg,lq}=this,wet=i=>{const v=lq[i];return(v&15)>=6&&!(v&LAVA)};
  for(let pass=0;pass<6;pass++){let n=0;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,id=fg[i];if(!id||!WETOK[id]||lq[i])continue;
   const up=wet(i-w)||(WETOK[fg[i-w]]&&lq[i-w]),lr=wet(i-1)&&wet(i+1);if(up&&(wet(i-1)||wet(i+1)||lq[i-w]&15)||lr){lq[i]=8;n++}}if(!n)break}}
}
const DBN='pixlz',STN='worlds';
function idb(){return new Promise((res,rej)=>{let r;try{r=indexedDB.open(DBN,1)}catch(e){rej(e);return}r.onupgradeneeded=()=>r.result.createObjectStore(STN);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export async function dbPut(key,val){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction(STN,'readwrite');t.objectStore(STN).put(val,key);t.oncomplete=()=>res(1);t.onerror=()=>rej(t.error)})}
export async function dbDel(key){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction(STN,'readwrite');t.objectStore(STN).delete(key);t.oncomplete=()=>res(1);t.onerror=()=>rej(t.error)})}
export async function dbGet(key){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction(STN,'readonly');const q=t.objectStore(STN).get(key);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
// background saver: copies arrays, hands them to a worker that writes IndexedDB off the main thread
let saver=null,saveId=0;const pend=new Map();
function getSaver(){if(saver!==null)return saver;try{const src=`const DBN='${DBN}',STN='${STN}';let db=null;function open(){return new Promise((res,rej)=>{if(db)return res(db);const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>r.result.createObjectStore(STN);r.onsuccess=()=>{db=r.result;res(db)};r.onerror=()=>rej(r.error)})}
onmessage=async e=>{const{id,items}=e.data;try{const d=await open();const t=d.transaction(STN,'readwrite');for(const[k,v]of items)t.objectStore(STN).put(v,k);t.oncomplete=()=>postMessage({id,ok:1});t.onerror=()=>postMessage({id,ok:0})}catch(err){postMessage({id,ok:0})}}`;
 saver=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));saver.onmessage=e=>{const f=pend.get(e.data.id);pend.delete(e.data.id);if(f)f(e.data.ok)}}catch(e){saver=false}return saver}
export function saveAsync(items){const s=getSaver();if(!s)return Promise.all(items.map(([k,v])=>dbPut(k,v))).then(()=>1);
 const id=++saveId,tr=[];for(const[,v]of items)if(v&&typeof v==='object')for(const k in v){const a=v[k];if(a instanceof Uint8Array||a instanceof Uint16Array||a instanceof Int16Array){v[k]=a.slice();tr.push(v[k].buffer)}}
 return new Promise(res=>{pend.set(id,res);try{s.postMessage({id,items},tr)}catch(e){pend.delete(id);Promise.all(items.map(([k,v])=>dbPut(k,v))).then(()=>res(1),()=>res(0))}})}
