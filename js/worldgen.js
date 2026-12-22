// Pixlz — procedural world generation
import {World,LAVA} from './world.js';
import {B,BID as K,WID,LOOT,SOLID,WETOK,DATE_CROWN} from './data.js';
import {makeNoise,mulberry32,clamp} from './util.js';
import {genUndergrowth,ugAt} from './ugen.js';
import {genMineshafts} from './mgen.js';
export const BIONAME=['Shore','Plains','Forest','Desert','Tundra','Jungle','Mountains','Swamp'];
export const SIZES={small:[7200,900],medium:[12000,1200],large:[18000,1600]};
const yieldUI=()=>new Promise(r=>setTimeout(r,0));

export async function generate(seed,W,H,prog){
 const r=mulberry32(seed),N=makeNoise(seed),N2=makeNoise(seed^0x9e37),N3=makeNoise(seed^0x51ed);
 const ri=(a,b)=>a+Math.floor(r()*(b-a+1));
 const w=new World(W,H,seed),fg=w.fg,bg=w.bg,lq=w.lq,bio=w.biome,surf=w.surf;
 const S=Math.floor(H*.27);w.seaLevel=S-30;
 const LY={slate:Math.floor(H*.46),basalt:Math.floor(H*.62),abyss:Math.floor(H*.78),hell:Math.floor(H*.9)};w.layers=LY;
 const idx=(x,y)=>y*W+x,inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
 const setF=(x,y,id)=>{if(inb(x,y))fg[idx(x,y)]=id};
 prog(.02,'Mapping biomes');await yieldUI();
 // ---- biomes ----
 // the shores keep the width they had before worlds were widened, so the extra width goes to land and biomes
 const ocean=Math.floor(W/3*.05)+110;for(let i=0;i<W;i++)bio[i]=0;
 const c0=Math.floor(W/2-260),c1=Math.floor(W/2+260);for(let i=c0;i<c1;i++)bio[i]=2;
 const pickB=p=>{let b;do b=1+Math.floor(r()*7);while(b===p||(p===3&&b===4)||(p===4&&b===3));return b};
 let p=2;for(let x=c0;x>ocean;){const len=510+Math.floor(r()*780),b=pickB(p);for(let i=Math.max(ocean,x-len);i<x;i++)bio[i]=b;x-=len;p=b}
 p=2;for(let x=c1;x<W-ocean;){const len=510+Math.floor(r()*780),b=pickB(p);for(let i=x;i<Math.min(W-ocean,x+len);i++)bio[i]=b;x+=len;p=b}
 // ---- surface ----
 const AMP=[3,7,13,10,15,17,55,4],OFF=[0,-42,-42,-40,-48,-46,-68,-37];
 let off=new Float32Array(W),amp=new Float32Array(W);for(let x=0;x<W;x++){off[x]=OFF[bio[x]];amp[x]=AMP[bio[x]]}
 const blur=(a,rad)=>{const o=new Float32Array(W);let s=0;for(let k=-rad;k<=rad;k++)s+=a[clamp(k,0,W-1)];for(let x=0;x<W;x++){o[x]=s/(rad*2+1);s+=a[clamp(x+rad+1,0,W-1)]-a[clamp(x-rad,0,W-1)]}return o};
 for(let k=0;k<3;k++){off=blur(off,22);amp=blur(amp,22)}
 for(let x=0;x<W;x++){const ridge=amp[x]>30?-Math.abs(N3.n2(x*.018,1.3))*amp[x]*.5:0;
  surf[x]=Math.round(S+off[x]+N.fbm(x*.0055,.37,4)*amp[x]+N2.n2(x*.05,5.5)*Math.min(3,amp[x]/5)+ridge)}
 // coasts: a sandy beach easing down to the waterline, a long shallow shelf, then the deep seafloor
 const SL=S-30,BW=26,beach=new Uint8Array(W);
 for(const side of[-1,1]){const E=side<0?ocean:W-ocean-1,inl=side<0?1:-1,land=surf[E+inl*BW];
  for(let k=0;k<BW;k++){const x=E+inl*k,t=k/BW,e=t*t*(3-2*t);surf[x]=Math.round(SL-1-(SL-1-land)*Math.pow(e,1.3));beach[x]=1}
  for(let d=1;;d++){const x=E-inl*d;if(x<0||x>=W)break;let dep=d<36?d*.22:d<100?7.9+(d-36)*.36:31+N2.n2(x*.03,4.4)*2.5;if(d>10)dep+=N2.n2(x*.07,7.7)*1.3;surf[x]=Math.round(SL+Math.max(0,dep))}}
 const lay=(base,x,s,a)=>Math.round(base+N2.n2(x*s,a)*10+N3.n2(x*s*3,a)*3);
 prog(.08,'Laying down stone');await yieldUI();
 // ---- fill ----
 for(let x=0;x<W;x++){const s=surf[x],b=bio[x],dirtD=5+Math.floor((N2.n2(x*.05,3)+1)*4);
  const sl=lay(LY.slate,x,.02,10),ba=lay(LY.basalt,x,.02,20),ab=lay(LY.abyss,x,.02,30),he=lay(LY.hell,x,.02,40),bed=H-3-Math.floor((N.n2(x*.2,9)+1)*1.5);
  for(let y=Math.max(0,s);y<H;y++){const d=y-s,i=idx(x,y);let id,wl=0;
   if(y>=bed){id=K.bedrock;wl=WID.hell_wall}
   else if(y>=he){id=K.hellrock;wl=WID.hell_wall}
   else if(y>=ab){id=K.abyssal_stone;wl=WID.abyssal_wall}
   else if(y>=ba){id=K.basalt;wl=WID.basalt_wall}
   else if(y>=sl){id=K.slate;wl=WID.slate_wall}
   else if(d<dirtD){
    if(b===3||b===0||beach[x]){id=(b===0||beach[x])&&d<4&&r()<.06?K.shell_sand:K.sand;wl=WID.sandstone_wall}
    else if(b===4){id=d<3?K.snow:K.dirt;wl=WID.ice_wall}
    else if(b===5||b===7){id=K.mud;wl=WID.mud_wall}
    else if(b===6&&s<S-16){id=K.stone;wl=WID.stone_wall}
    else{id=K.dirt;wl=WID.dirt_wall}
    if(d===0&&!beach[x]){if(b===1)id=K.prairie_grass;else if(b===2)id=K.grass;else if(b===4)id=K.snowy_grass;else if(b===5)id=K.jungle_grass;else if(b===7)id=K.swamp_grass;else if(b===6)id=s<S-34?K.snow:(s<S-16?K.stone:K.grass)}}
   else if(b===3&&d<dirtD+40+Math.floor(N.n2(x*.03,7)*8)){id=K.sandstone;wl=WID.sandstone_wall}
   else{id=K.stone;wl=WID.stone_wall}
   fg[i]=id;if(d>=0)bg[i]=wl}
  if((x&255)===0){prog(.08+.12*x/W,'Laying down stone');await yieldUI()}}
 // ---- caves ----
 for(let x=0;x<W;x++){const s=surf[x];for(let y=s+5;y<H-4;y++){const i=idx(x,y);if(fg[i]===K.bedrock)continue;
   const d=y-s,df=clamp((y-S)/(H-S),0,1),nearS=clamp((d-5)/22,0,1);let carve=false;
   const t=N.n2(x*.016,y*.03);if(Math.abs(t)<(.055+df*.04)*nearS)carve=true;
   else{const c=N2.fbm(x*.011,y*.02,2);if(c>.41-df*.13+(1-nearS)*.4)carve=true}
   if(y>LY.hell+8&&y<H-14){const hn=N3.n2(x*.008,y*.035)+N3.n2(x*.03,y*.05)*.3;if(hn>-.3)carve=true}
   if(carve)fg[i]=0}
  if((x&255)===0){prog(.2+.2*x/W,'Carving caves');await yieldUI()}}
 // entrance shafts
 for(let k=0;k<W/130;k++){let x=ri(ocean+20,W-ocean-20),y=surf[x]-1,a=Math.PI/2+(r()-.5)*.6;const len=ri(50,170);const rad=1.4+r()*1.2;
  for(let s=0;s<len;s++){for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx*dx+dy*dy<=rad*rad){const X=Math.round(x)+dx,Y=Math.round(y)+dy;if(inb(X,Y)&&fg[idx(X,Y)]!==K.bedrock)fg[idx(X,Y)]=0}
   x+=Math.cos(a);y+=Math.sin(a);a+=(r()-.5)*.35;a=clamp(a,.35,Math.PI-.35)}}
 // most one-block crawlways are opened up to walking height; some stay as crawlspaces
 for(let x=1;x<W-1;x++){for(let y=surf[x]+7;y<H-6;y++){const i=idx(x,y);if(fg[i])continue;const up=fg[i-W],dn=fg[i+W];if(up&&dn&&up!==K.bedrock&&r()<.6)fg[i-W]=0}}
 prog(.42,'Seeding ores and minerals');await yieldUI();
 // ---- veins ----
 const STONES=new Set([K.stone,K.granite,K.marble,K.sandstone]),SLATE=new Set([K.slate]),BAS=new Set([K.basalt]),ABY=new Set([K.abyssal_stone]),HELL=new Set([K.hellrock]);
 const ALL=new Set([K.stone,K.slate,K.basalt,K.abyssal_stone,K.granite,K.marble]);
 const vein=(id,den,y0,y1,len,hosts,rad=1)=>{const n=Math.floor(W*(y1-y0)/den);for(let k=0;k<n;k++){let x=ri(2,W-3),y=ri(y0,y1);const L=Math.max(2,Math.round(len*(.6+r()*.8)));
  for(let s=0;s<L;s++){for(let dy=0;dy<rad;dy++)for(let dx=0;dx<rad;dx++){const X=x+dx,Y=y+dy;if(inb(X,Y)){const i=idx(X,Y);if(hosts.has(fg[i]))fg[i]=id}}x+=ri(-1,1);y+=ri(-1,1)}}};
 vein(K.dirt,1400,S,LY.slate,26,STONES,2);vein(K.gravel,1600,S,LY.basalt,22,new Set([K.stone,K.slate]),2);vein(K.clay,3200,S,LY.slate,18,STONES,2);
 vein(K.granite,7000,S+20,LY.basalt,70,new Set([K.stone,K.slate]),3);vein(K.marble,7000,S+20,LY.basalt,70,new Set([K.stone,K.slate]),3);
 vein(K.obsidian,4000,LY.basalt,LY.hell,10,new Set([K.basalt,K.abyssal_stone]),2);
 vein(K.coal_ore,900,S,LY.slate,12,STONES);vein(K.copper_ore,1000,S,LY.slate,8,STONES,2);vein(K.tin_ore,1200,S,LY.slate,8,STONES,2);
 vein(K.iron_ore,1100,S+20,LY.basalt,8,new Set([K.stone,K.slate]),2);vein(K.lead_ore,1300,S+25,LY.slate+40,8,new Set([K.stone,K.slate]),2);vein(K.sulfur_ore,3000,S+40,LY.basalt,6,new Set([K.stone,K.slate]));vein(K.saltpeter_ore,3000,S+40,LY.basalt,6,new Set([K.stone,K.slate]));
 vein(K.amethyst_ore,4000,S+30,LY.slate,3,STONES);
 vein(K.silver_ore,1400,LY.slate,LY.basalt,8,SLATE,2);vein(K.gold_ore,1800,LY.slate+15,LY.basalt,7,SLATE,2);vein(K.quartz_ore,3000,LY.slate,LY.basalt,4,SLATE);
 vein(K.topaz_ore,5000,LY.slate,LY.basalt,3,SLATE);vein(K.emerald_ore,5000,LY.slate,LY.basalt,3,SLATE);
 vein(K.ruby_ore,4500,LY.basalt,LY.abyss,3,BAS);vein(K.sapphire_ore,4500,LY.basalt,LY.abyss,3,BAS);vein(K.cobalt_ore,1500,LY.basalt,LY.abyss,8,BAS,2);vein(K.mythril_ore,1900,LY.basalt+25,LY.abyss,7,BAS,2);
 vein(K.diamond_ore,4500,LY.abyss,LY.hell,3,ABY);vein(K.adamant_ore,2100,LY.abyss,LY.hell,6,ABY,2);vein(K.luminite,3200,LY.abyss,LY.hell,4,ABY);
 vein(K.infernite_ore,1200,LY.hell,H-4,8,HELL,2);vein(K.ash,2500,LY.hell,H-4,14,HELL,2);
 // biome subsurface
 for(let x=0;x<W;x++){const b=bio[x];if(b!==4&&b!==5&&b!==6)continue;const s=surf[x];for(let y=s+6;y<LY.slate;y++){const i=idx(x,y);
  if((b===4||b===6)&&fg[i]===K.stone&&N.n2(x*.06,y*.06)>(b===4?.2:.32))fg[i]=K.ice;
  if((b===4||b===6)&&(fg[i]===K.stone||fg[i]===K.granite)&&(fg[i-W]===0||fg[i+W]===0||fg[i-1]===0||fg[i+1]===0)&&N3.n2(x*.05,y*.05)>-.1)fg[i]=K.ice;
  if(b===5&&fg[i]===K.stone&&(fg[i-W]===0||fg[i+W]===0||fg[i-1]===0||fg[i+1]===0))fg[i]=N.n2(x*.07,y*.07)>.05?K.moss_block:K.moss_stone}}
 // mountains: tectonic uplift carries ores, and the odd gem, up into the peaks
 const mcols=[];for(let x=0;x<W;x++)if(bio[x]===6)mcols.push(x);
 if(mcols.length){const MST=new Set([K.stone,K.granite,K.marble]);
  const mv=(id,div,len,rad)=>{const n=Math.max(1,Math.floor(mcols.length/div));for(let k=0;k<n;k++){let x=mcols[Math.floor(r()*mcols.length)];let y=ri(surf[x]+2,S+25);const L=Math.max(2,Math.round(len*(.6+r()*.8)));
   for(let s=0;s<L;s++){for(let dy=0;dy<rad;dy++)for(let dx=0;dx<rad;dx++){const X=x+dx,Y=y+dy;if(inb(X,Y)){const i=idx(X,Y);if(MST.has(fg[i]))fg[i]=id}}x+=ri(-1,1);y+=ri(-1,1)}}};
  mv(K.coal_ore,5,9,2);mv(K.copper_ore,7,7,2);mv(K.tin_ore,7,7,2);mv(K.iron_ore,9,7,2);mv(K.lead_ore,12,6,2);mv(K.silver_ore,45,5,1);mv(K.gold_ore,60,5,1);
  mv(K.amethyst_ore,35,3,1);mv(K.topaz_ore,55,3,1);mv(K.emerald_ore,55,3,1);mv(K.ruby_ore,90,2,1);mv(K.sapphire_ore,90,2,1);
  // ore outcrops poking out of the mountain surface
  const ORE=[[K.coal_ore,.4],[K.copper_ore,.25],[K.tin_ore,.25],[K.iron_ore,.1]],pickOre=()=>{let v=r();for(const[o,w]of ORE){v-=w;if(v<=0)return o}return K.coal_ore};
  for(const x of mcols){if(r()>.03)continue;const ore=pickOre(),rad=ri(1,3),h=ri(2,4);
   for(let dx=-rad;dx<=rad;dx++){const X=x+dx;if(!inb(X,0)||bio[X]!==6)continue;let t=0;while(t<H-1&&!SOLID[fg[idx(X,t)]])t++;if(t<=1||!SOLID[fg[idx(X,t)]])continue;const hh=h-Math.abs(dx);
    for(let k=1;k<=hh;k++){const i=idx(X,t-k);if(fg[i]||lq[i])break;fg[i]=r()<.8?ore:K.stone}}}}
 prog(.55,'Filling oceans and lakes');await yieldUI();
 // ---- liquids ----
 for(let x=0;x<W;x++){if(bio[x]!==0&&surf[x]<=w.seaLevel)continue;for(let y=w.seaLevel;y<surf[x];y++){const i=idx(x,y);if(!fg[i])lq[i]=8}}
 const basin=(x0,y0,lava,lim)=>{const seen=new Set(),q=[idx(x0,y0)];seen.add(q[0]);let h=0;while(h<q.length){const i=q[h++];if(q.length>lim)return false;const x=i%W,y=(i/W)|0;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1]]){const X=x+dx,Y=y+dy;if(!inb(X,Y)||Y<y0)continue;const j=idx(X,Y);if(seen.has(j)||SOLID[fg[j]]||fg[j])continue;seen.add(j);q.push(j)}}
  for(const i of q)lq[i]=8|(lava?LAVA:0);return true};
 let pools=0;for(let k=0;k<W*H/9000&&pools<W*H/26000;k++){const x=ri(10,W-10),y=ri(S+30,LY.hell-5);if(fg[idx(x,y)]||lq[idx(x,y)])continue;let yy=y;while(yy<H-5&&!fg[idx(x,yy+1)])yy++;
  const lava=yy>LY.basalt+20&&r()<.55;if(basin(x,yy-ri(1,4),lava,lava?260:420))pools++}
 for(let x=0;x<W;x++)for(let y=H-24;y<H-3;y++){const i=idx(x,y);if(!fg[i])lq[i]=8|LAVA}
 // swamp ponds
 for(let x=0;x<W;x++){if(bio[x]!==7||r()>.02)continue;const wd=ri(5,10),dp=ri(2,3);for(let dx=0;dx<wd;dx++){const X=x+dx;if(X>=W||bio[X]!==7)break;const s=surf[X];for(let d=0;d<dp-(dx===0||dx===wd-1?1:0);d++){fg[idx(X,s+d)]=0;lq[idx(X,s+d)]=8}fg[idx(X,s+dp)]=K.mud}}
 prog(.65,'Raising sky islands');await yieldUI();
 // ---- sky islands ----
 // one large central island, with a cluster of smaller islands on each side, each cluster at its own height
 w.islands=[];w.castles=[];const ISL=[],mid=Math.floor(W/2);
 ISL.push({cx:mid,cy:ri(Math.floor(H*.075),Math.floor(H*.095)),rx:ri(36,44),ry:ri(10,13),castle:true});
 const per=Math.max(1,Math.round(W/2600)),reach=W/2-ocean-150;
 for(const side of[-1,1])for(let c=0;c<per;c++){const ccx=Math.round(mid+side*(70+reach*(c+.6)/(per+.2))),base=ri(Math.floor(H*.045),Math.floor(H*.12)),n=ri(4,6);let hasCastle=false;
  for(let i=0;i<n;i++){for(let a=0;a<25;a++){const rx=ri(12,30),ry=ri(5,11),cx=clamp(ccx+ri(-120,120),ocean+70+rx,W-ocean-70-rx),cy=clamp(base+ri(-Math.floor(H*.02),Math.floor(H*.02)),Math.floor(H*.035),Math.floor(H*.14));
    if(ISL.some(o=>Math.abs(o.cx-cx)<o.rx+rx+8&&Math.abs(o.cy-cy)<o.ry+ry+10))continue;const castle=rx>=20&&(!hasCastle||r()<.35);if(castle)hasCastle=true;ISL.push({cx,cy,rx,ry,castle});break}}}
 for(const I of ISL){const{cx,cy,rx,ry}=I;w.islands.push({x:cx,y:cy});
  for(let dx=-rx;dx<=rx;dx++){const X=cx+dx,f=1-(dx/rx)**2;if(f<=0)continue;const top=cy+Math.round(N.n2(X*.15,cy)*1.5),bot=cy+Math.round(ry*Math.sqrt(f)+N2.n2(X*.2,cy)*2);
   const cl=1+(N2.n2(X*.3,cy*.7)>0?1:0);for(let Y=top;Y<=bot;Y++)setF(X,Y,Y<top+cl?K.cloud:Y<top+cl+3?K.sky_gravel:K.skystone)}
  for(let v=0;v<ri(3,5);v++){let x=cx+ri(-rx+4,rx-4),y=cy+ri(4,ry);for(let s=0;s<ri(4,8);s++){if(inb(x,y)&&fg[idx(x,y)]===K.skystone)fg[idx(x,y)]=K.celestium_ore;x+=ri(-1,1);y+=ri(-1,1)}}
  for(let c=0;c<ri(3,6);c++){const px=cx+ri(-rx-6,rx+6),py=cy+ri(ry-2,ry+6),pr=ri(2,4);for(let dy=-pr;dy<=pr;dy++)for(let dx=-pr*2;dx<=pr*2;dx++)if((dx/2)**2+dy*dy<=pr*pr&&inb(px+dx,py+dy)&&!fg[idx(px+dx,py+dy)])fg[idx(px+dx,py+dy)]=K.cloud}
  if(I.castle)skyCastle(cx,cy)}
 // a small castle of skystone: a hall between two towers, silver braziers, a chest or two, guarded by golems
 function skyCastle(cx,cy){const hw=ri(7,10),gy=cy-2,SB=K.skystone_bricks,CB=K.carved_skystone,BW=WID.skystone_brick_wall;
  const L=cx-hw-2,R=cx+hw+2;for(let x=L-5;x<=R+5;x++){for(let y=gy-14;y<gy;y++)setF(x,y,0);if(x>=L-1&&x<=R+1)for(let y=gy;y<=gy+3;y++)if(!fg[idx(x,y)]||y===gy)setF(x,y,y===gy?SB:K.skystone)}
  for(let x=L-5;x<=R+5;x++){if(x>=L-1&&x<=R+1)continue;let y=gy-1;if(fg[idx(x,gy)]){while(y<gy+6&&!fg[idx(x,y+1)])y++}}
  for(let x=cx-hw;x<=cx+hw;x++){for(let y=gy-6;y<gy;y++)bg[idx(x,y)]=BW;setF(x,gy-7,(x-cx)%3===0?CB:SB);if((x-cx)%2===0)setF(x,gy-8,SB)}
  for(const sd of[-1,1]){const t0=sd<0?L:R-2;for(let tx=t0;tx<t0+3;tx++){for(let y=gy-11;y<gy;y++)setF(tx,y,tx===t0+1&&y<=gy-8&&y>=gy-9?0:(y===gy-11||y===gy-4?CB:SB));if(tx===t0+1)for(let y=gy-9;y<=gy-8;y++)bg[idx(tx,y)]=BW}
   for(let tx=t0;tx<t0+3;tx+=2)setF(tx,gy-12,CB);for(let y=gy-3;y<gy;y++)for(let tx=t0;tx<t0+3;tx++){setF(tx,y,0);bg[idx(tx,y)]=BW}
   setF(t0+1,gy-12,K.silver_brazier);setF(cx+sd*(hw-2),gy-1,K.silver_brazier);const ox=sd<0?L-3:R+3;if(fg[idx(ox,gy)])setF(ox,gy-1,K.silver_brazier)}
  for(const x of[cx-hw+3,cx+hw-3])for(let y=gy-6;y<gy;y++)setF(x,y,y===gy-6?CB:0);
  // a warp pillar in the great hall, and the vault chest on its own platform at the top of the keep
  setF(cx,gy-1,K.warp_pillar);setF(cx,gy-2,K.warp_pillar_top);
  for(let x=cx-2;x<=cx+2;x++)setF(x,gy-10,Math.abs(x-cx)===2?CB:SB);setF(cx-2,gy-9,SB);setF(cx+2,gy-9,SB);setF(cx-2,gy-11,K.silver_brazier);setF(cx+2,gy-11,K.silver_brazier);
  setF(cx,gy-11,K.skystone_chest_locked);fillChest(w,cx,gy-11,'sky',r);
  w.castles.push({x:cx,y:gy-2,vault:1,hw,spots:[[cx-4,gy-1],[cx+4,gy-1],[cx-hw-5,gy-1],[cx+hw+5,gy-1]],cd:0})}
 prog(.72,'Building cabins');await yieldUI();
 // ---- underground cabins (below the stone caverns; up there it's mineshafts now) ----
 for(let k=0;k<W/240;k++){const cw=ri(10,16),ch=6,x0=ri(20,W-40),y0=ri(LY.slate+10,LY.hell-20);
  for(let dx=-1;dx<=cw;dx++)for(let dy=-1;dy<=ch;dy++){const X=x0+dx,Y=y0+dy;if(!inb(X,Y))continue;const i=idx(X,Y);lq[i]=0;
   if(dy===-1||dy===ch)fg[i]=K.planks;else if(dx===-1||dx===cw)fg[i]=dy>=ch-3?0:K.planks;else{fg[i]=0;bg[i]=WID.wood_wall}}
  const tier=y0>LY.abyss?'abyss':y0>LY.slate?'deep':'shallow';setF(x0+ri(1,cw-2),y0+ch-1,K.chest);
  for(let dx=0;dx<cw;dx++)if(fg[idx(x0+dx,y0+ch-1)]===K.chest)fillChest(w,x0+dx,y0+ch-1,tier,r);
  setF(x0+1,y0+2,K.torch);if(r()<.5)setF(x0+cw-2,y0+ch-1,K.workbench);if(r()<.4)for(let dx=2;dx<cw-2;dx++)setF(x0+dx,y0+2,K.platform)}
 prog(.76,'Digging up the desert');await yieldUI();
 // ---- desert: minerals near the surface, fossils in the sandstone, catacombs below ----
 const deserts=[];for(let x=0;x<W;){if(bio[x]===3){let e=x;while(e<W&&bio[e]===3)e++;if(e-x>60)deserts.push([x,e]);x=e}else x++}
 w.ruins=[];w.cursed=new Set();
 const blob=(cx,cy,id,rad,hosts)=>{for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){if(dx*dx+dy*dy>rad*rad+r()*2)continue;const X=cx+dx,Y=cy+dy;if(!inb(X,Y))continue;const i=idx(X,Y);if(hosts.has(fg[i]))fg[i]=id}};
 const SANDY=new Set([K.sand,K.sandstone]),DEEP=new Set([K.sandstone,K.stone]);
 for(const[a,b]of deserts){const len=b-a;
  for(let k=0;k<len/9;k++){const x=ri(a,b-1);blob(x,surf[x]+ri(3,40),K.desert_saltpeter,ri(1,2),SANDY)}
  for(let k=0;k<len/12;k++){const x=ri(a,b-1);blob(x,surf[x]+ri(18,85),K.desert_sulfur,ri(1,2),DEEP)}
  for(let k=0;k<len/7;k++){const x=ri(a,b-1);blob(x,surf[x]+ri(6,55),K.fossil,ri(0,1),new Set([K.sandstone]))}}
 // catacombs: corridors of old brick under the desert with tombs, spike pits and cursed treasure
 const CAT=new Uint8Array(W*H),carve=(x,y)=>{if(inb(x,y)&&y<H-3)CAT[idx(x,y)]=1};
 const rect=(x0,y0,w2,h2)=>{for(let y=y0;y<y0+h2;y++)for(let x=x0;x<x0+w2;x++)carve(x,y)};
 const catFeat=[];
 for(const[a,b]of deserts){if(b-a<140||r()<.25)continue;const cx=Math.floor((a+b)/2),y0=surf[cx]+ri(42,60),half=Math.min(70,Math.floor((b-a)/2)-12),L0=cx-half,L1=cx+half;
  rect(L0,y0,L1-L0,4);
  const y1=y0+ri(14,18),M0=L0+ri(10,25),M1=L1-ri(10,25);rect(M0,y1,M1-M0,4);
  for(const sx of[M0+2,M1-3]){rect(sx,y0+4,2,y1-y0-4);catFeat.push(['rope',sx,y0+4,y1+3])}
  const ex=L0+3;for(let y=surf[ex]-1;y<y0;y++){carve(ex,y);carve(ex+1,y)}catFeat.push(['rope',ex,surf[ex]-1,y0+3]);catFeat.push(['arch',ex,surf[ex]]);
  for(const[ly,c0,c1]of[[y0,L0,L1],[y1,M0,M1]]){let x=c0+10;while(x<c1-10){const kind=r();const up=r()<.5;const rw=ri(6,9),rh=4,rx=x,ry=up?ly-rh-1:ly+5;
    if(kind<.35){rect(rx,ry,rw,rh);rect(rx+Math.floor(rw/2),up?ly-1:ly+4,2,1);catFeat.push(['tomb',rx,ry+rh-1,rw]);if(!up)catFeat.push(['rope',rx+Math.floor(rw/2),ly+4,ry+rh-1])}
    else if(kind<.55){rect(rx,ry,rw,rh);rect(rx+Math.floor(rw/2),up?ly-1:ly+4,2,1);catFeat.push(['loot',rx,ry+rh-1,rw]);if(!up)catFeat.push(['rope',rx+Math.floor(rw/2),ly+4,ry+rh-1])}
    else if(kind<.8){catFeat.push(['pit',x,ly+4])}
    x+=ri(12,20)}}}
 for(let i=0;i<W*H;i++){if(!CAT[i])continue;fg[i]=0;lq[i]=0;bg[i]=WID.catacomb_wall}
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=idx(x,y);if(CAT[i])continue;if(CAT[i-1]||CAT[i+1]||CAT[i-W]||CAT[i+W]||CAT[i-W-1]||CAT[i-W+1]||CAT[i+W-1]||CAT[i+W+1]){if(y>=surf[x])fg[i]=K.catacomb_bricks}}
 for(const f of catFeat){const[t]=f;
  if(t==='rope'){const[,x,ya,yb]=f;for(let y=ya;y<=yb;y++)if(!fg[idx(x,y)])fg[idx(x,y)]=K.rope}
  else if(t==='arch'){const[,x,s]=f;for(let dy=1;dy<=4;dy++){setF(x-1,s-dy,K.sandstone_bricks);setF(x+2,s-dy,K.sandstone_bricks)}for(let dx=-1;dx<=2;dx++)setF(x+dx,s-5,K.sandstone_bricks)}
  else if(t==='pit'){const[,x,fy]=f;for(let dx=0;dx<3;dx++){for(let dy=0;dy<2;dy++){const i=idx(x+dx,fy+dy);fg[i]=0;bg[i]=WID.catacomb_wall}setF(x+dx,fy+2,K.catacomb_bricks);setF(x+dx,fy+1,K.spikes)}
   for(const ex2 of[-1,3])for(let dy=0;dy<3;dy++)if(!CAT[idx(x+ex2,fy+dy)])setF(x+ex2,fy+dy,K.catacomb_bricks)}
  else if(t==='tomb'){const[,x,fy,rw]=f;for(let k=0;k<ri(1,3);k++)setF(x+ri(0,rw-1),fy,K.skeletal_remains);if(r()<.4)setF(x+ri(0,rw-1),fy,K.spikes)}
  else if(t==='loot'){const[,x,fy,rw]=f;const cx=x+Math.floor(rw/2);setF(cx,fy,K.chest);fillChest(w,cx,fy,'tomb',r);w.cursed.add(idx(cx,fy));if(r()<.6)setF(x,fy,K.skeletal_remains);if(r()<.6)setF(x+rw-1,fy,K.skeletal_remains)}}
 prog(.8,'Growing forests');await yieldUI();
 // ---- trees and plants ----
 const air=(x,y)=>inb(x,y)&&!fg[idx(x,y)]&&!lq[idx(x,y)];
 const leaf=(x,y,id)=>{if(inb(x,y)&&!fg[idx(x,y)])fg[idx(x,y)]=id};
 const tree=(x,s,type)=>{const T={mangrove:[K.mangrove_log,K.mangrove_leaves,7,10],oak:[K.oak_log,K.oak_leaves,6,10],birch:[K.birch_log,K.birch_leaves,8,12],pine:[K.pine_log,K.pine_leaves,9,15],palm:[K.palm_log,K.palm_leaves,8,12],date_palm:[K.date_palm_log,K.date_fronds,5,8],jungle:[K.jungle_log,K.jungle_leaves,13,22],apple:[K.apple_log,K.apple_leaves,5,8],mango:[K.mango_log,K.mango_leaves,7,11],pear:[K.pear_log,K.pear_leaves,6,9]}[type];
  const h=ri(T[2],T[3]);for(let k=1;k<=h;k++){if(!air(x,s-k))return;}for(let k=1;k<=h;k++)fg[idx(x,s-k)]=T[0];const tx=x,ty=s-h;
  if(type==='oak'||type==='apple'){for(let dy=-3;dy<=2;dy++)for(let dx=-3;dx<=3;dx++)if(dx*dx+dy*dy*1.4<10+r()*3)leaf(tx+dx,ty+dy,T[1])}
  else if(type==='pear'){for(let dy=-4;dy<=2;dy++)for(let dx=-3;dx<=3;dx++)if(dx*dx/7+dy*dy/12<1)leaf(tx+dx,ty+dy,T[1])}
  else if(type==='mango'){for(let dy=-3;dy<=2;dy++)for(let dx=-5;dx<=5;dx++)if(dx*dx/24+dy*dy/7<1+r()*.1)leaf(tx+dx,ty+dy,T[1])}
  else if(type==='birch'){for(let dy=-4;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if((dx*dx)/5+(dy*dy)/14<1)leaf(tx+dx,ty+dy,T[1])}
  else if(type==='pine'){for(let k=0;k<Math.floor(h*.75);k++){const wdt=Math.floor(k/2.2)+(k%3===2?0:1);for(let dx=-wdt;dx<=wdt;dx++)leaf(tx+dx,ty-1+k,T[1])}leaf(tx,ty-2,T[1])}
  else if(type==='mangrove'){fg[idx(tx,s-1)]=0;for(const d of[-1,1]){if(air(tx+2*d,s-1))fg[idx(tx+2*d,s-1)]=T[0];if(air(tx+d,s-2))fg[idx(tx+d,s-2)]=T[0]}for(let dy=-2;dy<=1;dy++)for(let dx=-5;dx<=5;dx++)if((dx*dx)/28+(dy*dy)/4.5<1+r()*.2)leaf(tx+dx,ty+dy,T[1]);for(const dx of[-4,4])for(let k=2;k<=3+ri(0,2);k++)if(air(tx+dx,ty+k))fg[idx(tx+dx,ty+k)]=K.vine}
  else if(type==='date_palm'){for(const[dx,dy,k]of DATE_CROWN)leaf(tx+dx,ty+dy,K[k])}
  else if(type==='palm'){leaf(tx,ty-1,T[1]);for(const d of[-1,1])for(let k=1;k<=4;k++){leaf(tx+d*k,ty-1+(k>2?1:0),T[1]);if(k>=3)leaf(tx+d*k,ty+(k>2?1:0),T[1])}}
  else{for(let dy=-4;dy<=2;dy++)for(let dx=-5;dx<=5;dx++)if((dx*dx)/30+(dy*dy)/9<1+r()*.15)leaf(tx+dx,ty+dy,T[1]);for(let dx=-5;dx<=5;dx++)if(r()<.4){const len=ri(2,6);for(let k=0;k<len;k++){const Y=ty+3+k;if(air(tx+dx,Y))fg[idx(tx+dx,Y)]=K.vine;else break}}}};
 // swamps: wide, shallow, murky pools
 for(let x=ocean;x<W-ocean;){if(bio[x]!==7){x++;continue}let e=x;while(e<W&&bio[e]===7)e++;
  for(let px0=x+ri(6,20);px0<e-14;px0+=ri(28,46)){const pw=ri(10,24),x1=Math.min(e-4,px0+pw);let lv=0;for(let X=px0;X<x1;X++)lv+=surf[X];lv=Math.round(lv/(x1-px0));
   for(let X=px0;X<x1;X++){const edge=Math.min(X-px0,x1-1-X),d=edge<1?1:edge<3?ri(1,2):2;for(let y=surf[X]-6;y<lv;y++)fg[idx(X,y)]=0;for(let k=0;k<d;k++){const i=idx(X,lv+k);fg[i]=0;lq[i]=8}setF(X,lv+d,K.mud);setF(X,lv+d+1,K.mud);surf[X]=lv+d;
    // a green skin of duckweed and the odd lily pad, weed on the bottom
    const v=r();if(v<.42)fg[idx(X,lv)]=K.duckweed;else if(v<.52)fg[idx(X,lv)]=K.lily_pad;else if(d>=2&&v<.75)fg[idx(X,lv+d-1)]=K.seagrass}
}
  x=e}
 // jungle ponds: wide pools, deepest off to one side, with seaweed and lily pads, home to their own fish
 for(let x=ocean;x<W-ocean;){if(bio[x]!==5){x++;continue}let e=x;while(e<W&&bio[e]===5)e++;
  for(let px0=x+ri(30,80);px0<e-70;px0+=ri(150,290)){const pw=ri(26,48),x1=px0+pw;let T=0,n=0;for(let X=px0-4;X<x1+4;X++){T+=surf[X];n++}T=Math.round(T/n);
   const dep=ri(5,9),pk=.22+r()*.56,sh=.8+r()*1.4;
   for(let X=px0-4;X<x1+4;X++){const s0=surf[X];for(let y=Math.min(s0,T)-14;y<T;y++){fg[idx(X,y)]=0;lq[idx(X,y)]=0}
    if(X<px0||X>=x1){for(let y=T;y<=Math.max(T+dep+4,s0+1);y++)if(y===T||!SOLID[fg[idx(X,y)]])fg[idx(X,y)]=y===T?K.jungle_grass:y<T+3?K.mud:K.dirt;surf[X]=T;continue}
    const t=(X-px0+.5)/pw,prof=t<pk?Math.pow(t/pk,.65):Math.pow((1-t)/(1-pk),sh);
    const d=Math.max(1,Math.round(dep*prof+N2.n2(X*.17,8.8)*1.3));for(let k=0;k<d;k++){const i=idx(X,T+k);fg[i]=0;lq[i]=8}
    for(let y=T+d;y<=Math.max(T+d+5,s0+1);y++)if(y<T+d+2||!SOLID[fg[idx(X,y)]])fg[idx(X,y)]=y<T+d+2?K.mud:y===T+d+2?K.clay:K.dirt;surf[X]=T+d;
    const fy=T+d-1,v=r();if(d>=4&&v<.28){const h=ri(2,d-2);for(let k=0;k<h;k++)fg[idx(X,fy-k)]=k===h-1?K.kelp_top:K.kelp}else if(v<.7)fg[idx(X,fy)]=K.seagrass;
    if(!fg[idx(X,T)]&&r()<.3)fg[idx(X,T)]=K.lily_pad}}
  x=e}
 // plains ponds: wide and shallow, with seagrass, the odd lily pad and cattails on the banks
 for(let x=ocean;x<W-ocean;){if(bio[x]!==1){x++;continue}let e=x;while(e<W&&bio[e]===1)e++;
  for(let px0=x+ri(40,120);px0<e-80;px0+=ri(200,420)){const pw=ri(34,62),x1=px0+pw;let T=0,n=0,lo=1e9,hi=-1;for(let X=px0-4;X<x1+4;X++){T+=surf[X];n++;lo=Math.min(lo,surf[X]);hi=Math.max(hi,surf[X])}if(hi-lo>8)continue;T=Math.round(T/n);
   const dep=ri(2,3),pk=.2+r()*.6;
   for(let X=px0-4;X<x1+4;X++){const s0=surf[X];for(let y=Math.min(s0,T)-12;y<T;y++){fg[idx(X,y)]=0;lq[idx(X,y)]=0}
    if(X<px0||X>=x1){for(let y=T;y<=Math.max(T+dep+4,s0+1);y++)if(y===T||!SOLID[fg[idx(X,y)]])fg[idx(X,y)]=y===T?K.prairie_grass:K.dirt;surf[X]=T;if(r()<.35){if(r()<.7&&!fg[idx(X,T-2)]){fg[idx(X,T-1)]=K.cattail_low;fg[idx(X,T-2)]=K.cattail_top}else fg[idx(X,T-1)]=K.cattail}continue}
    const t=(X-px0+.5)/pw,prof=t<pk?Math.pow(t/pk,.5):Math.pow((1-t)/(1-pk),.8);const d=Math.max(1,Math.round(dep*prof+.3));
    for(let k=0;k<d;k++){const i=idx(X,T+k);fg[i]=0;lq[i]=8}
    for(let y=T+d;y<=Math.max(T+d+4,s0+1);y++)if(y<T+d+2||!SOLID[fg[idx(X,y)]])fg[idx(X,y)]=y<T+d+1?K.clay:K.dirt;surf[X]=T+d;
    if(r()<.45)fg[idx(X,T+d-1)]=K.seagrass;if(!fg[idx(X,T)]&&r()<.08)fg[idx(X,T)]=K.lily_pad}}
  x=e}
 const OASIS=[];
 // oases: a cluster of pools of different sizes on open sand, seagrass on their beds; green grass on the banks,
 // dry ferns right at the water, sun-bleached grass further out, and tall date palms around them
 for(const[a,b]of deserts){if(b-a<130)continue;const n=b-a>420?2:1;for(let q=0;q<n;q++){if(r()<.35)continue;
  const span=ri(50,86);let c0=-1;for(let t=0;t<12&&c0<0;t++){const c=ri(a+20,b-span-20);let lo=1e9,hi=-1;for(let x=c;x<c+span;x++){lo=Math.min(lo,surf[x]);hi=Math.max(hi,surf[x])}if(hi-lo<=9&&!(Math.abs(c+span/2-Math.floor(W/2))<span/2+20))c0=c}
  if(c0<0)continue;OASIS.push([c0-6,c0+span+6]);
  // ease the ground to one level across the middle, sloping back to the dunes at the ends
  let T=0;for(let x=c0;x<c0+span;x++)T+=surf[x];T=Math.round(T/span);
  for(let x=c0-6;x<c0+span+6;x++){const e=x<c0?(c0-x)/6:x>=c0+span?(x-c0-span+1)/6:0,s1=Math.round(T+(surf[x]-T)*e);
   for(let y=Math.min(s1,surf[x])-14;y<s1;y++){fg[idx(x,y)]=0;lq[idx(x,y)]=0}for(let y=s1;y<s1+8;y++){if(!SOLID[fg[idx(x,y)]]||fg[idx(x,y)]===K.grass||fg[idx(x,y)]===K.dirt)fg[idx(x,y)]=K.sand;lq[idx(x,y)]=0}surf[x]=s1}
  // two to four pools, big and small, with a strip of bank between them
  const pools=[],np=ri(2,4);let x=c0+ri(4,8);
  for(let k=0;k<np&&x<c0+span-6;k++){const big=k===0||r()<.35,pw=big?ri(10,18):ri(3,7);if(x+pw>c0+span-4)break;pools.push([x,pw,big?ri(3,5):ri(1,3),.25+r()*.5]);x+=pw+ri(3,9)}
  const wet=new Uint8Array(span+12);
  for(const[px0,pw,dep,pk]of pools)for(let X=px0;X<px0+pw;X++){const t=(X-px0+.5)/pw,prof=t<pk?Math.pow(t/pk,.6):Math.pow((1-t)/(1-pk),.7),d=Math.max(1,Math.round(dep*prof+.25));
   for(let k=0;k<d;k++){const i=idx(X,T+k);fg[i]=0;lq[i]=8}for(let y=T+d;y<T+d+3;y++)fg[idx(X,y)]=y===T+d&&r()<.3?K.clay:K.sand;surf[X]=T+d;wet[X-c0+6]=1;
   if(r()<.55)fg[idx(X,T+d-1)]=K.seagrass}
  // banks: how far each column is from the nearest water decides what grows there
  const dist=X=>{let m=99;for(let k=-8;k<=8;k++){const j=X+k-c0+6;if(j>=0&&j<wet.length&&wet[j])m=Math.min(m,Math.abs(k))}return m};
  const trunks=[];
  for(let X=c0-4;X<c0+span+4;X++){if(wet[X-c0+6])continue;const s1=surf[X];if(fg[idx(X,s1)]!==K.sand||fg[idx(X,s1-1)])continue;const d=dist(X),v=r();
   if(d<=2){if(v<.55)setF(X,s1-1,K.dry_fern);else if(v<.8)setF(X,s1-1,K.tall_grass)}
   else if(d<=6){if(v<.5)setF(X,s1-1,K.tall_grass);else if(v<.68)setF(X,s1-1,K.dry_grass);else if(v<.74)setF(X,s1-1,K.dry_fern)}
   else{if(v<.4)setF(X,s1-1,K.dry_grass);else if(v<.46)setF(X,s1-1,K.tall_grass);else if(v<.49)setF(X,s1-1,K.aloe_plant);else if(v<.51)setF(X,s1-1,K.dead_bush)}}
  // date palms on the banks, never too close together
  for(let X=c0-2;X<c0+span+2;X++){if(wet[X-c0+6]||dist(X)>7||dist(X)<1)continue;if(trunks.some(t=>Math.abs(t-X)<4))continue;if(r()>.45)continue;
   const s1=surf[X];if(fg[idx(X,s1)]!==K.sand)continue;fg[idx(X,s1-1)]=0;tree(X,s1,'date_palm');trunks.push(X)}}}
 // ---- the seafloor: limestone outcrops, coral, short seagrass and tall seaweed ----
 {const wet=(x,y)=>inb(x,y)&&!fg[idx(x,y)]&&(lq[idx(x,y)]&15);const depth=x=>{let d=0;for(let y=surf[x]-1;y>=0&&wet(x,y);y--)d++;return d};
  for(let x=2;x<W-2;x++){if(bio[x]!==0)continue;const d0=depth(x);if(d0<4||r()>.035)continue;const wdt=ri(2,6),h=ri(2,Math.min(6,d0-3));
   for(let k=0;k<wdt;k++){const X=x+k,hh=Math.round(h*(1-Math.abs(k-(wdt-1)/2)/(wdt*.6+.5)));for(let j=0;j<=hh;j++){const y=surf[X]-j;if(j===0||wet(X,y)){fg[idx(X,y)]=K.limestone;lq[idx(X,y)]=0}}}x+=wdt+ri(6,20)}
  // shipwrecks: broken hulls on the deep floor, a chest or two inside or buried in the sand nearby
  w.wrecks=[];const P=K.pine_planks,P2=K.planks,LOG=K.oak_log;
  const put=(x,y,id,keep)=>{if(!inb(x,y))return;const i=idx(x,y);if(keep&&r()<.16){fg[i]=0;lq[i]=8;return}fg[i]=id;lq[i]=0};
  const wreck=cx=>{const L=ri(20,28),x0=cx-(L>>1);let f=0;for(let k=0;k<L;k++)f+=surf[x0+k];f=Math.round(f/L)-1;
   for(let k=-3;k<L+3;k++){const x=x0+k,s=surf[x];if(s>f+1)for(let y=f+1;y<s;y++){fg[idx(x,y)]=K.sand;lq[idx(x,y)]=0}else for(let y=s;y<=f;y++){fg[idx(x,y)]=0;lq[idx(x,y)]=8}surf[x]=f+1}
   const spots=[];
   for(let k=4;k<L-4;k++)put(x0+k,f+1,P);for(let k=2;k<L-2;k++)put(x0+k,f,k%5===0?P2:P,true);
   put(x0+1,f-1,P,true);put(x0+L-2,f-1,P,true);for(let y=f-2;y>=f-5;y--){put(x0,y,P,true);if(y>=f-4)put(x0+L-1,y,P,true)}
   const gap0=Math.floor(L*.35)+ri(0,2),gap1=gap0+ri(3,6);for(let k=1;k<L-1;k++)if(k<gap0||k>gap1)put(x0+k,f-5,P2,true);
   for(let k=L-7;k<L;k++)put(x0+k,f-8,P2,true);for(let y=f-7;y>=f-8;y--){put(x0+L-7,y,P,true);put(x0+L-1,y,P,true)}
   const mx=x0+(L>>1)-3,mh=ri(2,6);for(let y=f-6;y>f-6-mh;y--)put(mx,y,LOG);
   const fx=x0+L+2,fl=ri(4,7);for(let k=0;k<fl;k++)if(inb(fx+k,surf[fx+k]-1)&&!fg[idx(fx+k,surf[fx+k]-1)])put(fx+k,surf[fx+k]-1,LOG);
   for(let k=1;k<L-1;k++)for(let y=f-4;y<f;y++){const i=idx(x0+k,y);if(!fg[i]){lq[i]=8;if(r()<.55)bg[i]=WID.wood_wall;spots.push([x0+k,y])}}
   for(let k=L-6;k<L-1;k++)for(let y=f-7;y<f-5;y++){const i=idx(x0+k,y);if(!fg[i]&&r()<.55)bg[i]=WID.wood_wall}
   const n=r()<.5?1:2;for(let c=0;c<n;c++){if(r()<.55){const k=ri(3,L-5),x=x0+k;if(!fg[idx(x,f-1)]){put(x,f-1,K.chest);fillChest(w,x,f-1,'wreck',r);continue}}
    const x=r()<.5?x0-ri(1,3):x0+L+ri(0,1),y=surf[x]+1;put(x,y,K.chest);fillChest(w,x,y,'wreck',r)}
   w.wrecks.push({x:cx,y:f-3,spots:spots.filter((_,i)=>i%3===0).slice(0,12),cd:0})};
  for(const side of[-1,1]){const n=W>3000?2:1+(r()<.5?1:0);for(let q=0;q<n;q++){for(let a=0;a<30;a++){const cx=side<0?ri(30,ocean-60):ri(W-ocean+60,W-30);if(surf[cx]-SL<16)continue;if(w.wrecks.some(o=>Math.abs(o.x-cx)<60))continue;wreck(cx);break}}}
  const inWreck=x=>w.wrecks.some(o=>Math.abs(o.x-x)<20);
  const CORAL=[K.coral_red,K.coral_pink,K.coral_yellow,K.coral_purple];
  for(let x=2;x<W-2;x++){if(bio[x]!==0)continue;let s=surf[x];while(s>0&&fg[idx(x,s-1)]===K.limestone)s--;if(!wet(x,s-1))continue;const d=depth(x);if(d<3)continue;const v=r();
   if(v<.24&&d>=6&&!inWreck(x)){const h=ri(3,Math.min(12,d-2));let k=1;for(;k<=h&&wet(x,s-k-1);k++)fg[idx(x,s-k)]=K.kelp;if(k>1)fg[idx(x,s-k+1)]=K.kelp_top;continue}
   if(v<.74&&d>=3&&d<=40){fg[idx(x,s-1)]=CORAL[(Math.floor(x/13)*3+(r()<.35?ri(0,3):0))&3];continue}
   if(v<.985)fg[idx(x,s-1)]=K.seagrass}}
 for(let x=ocean-30;x<W-ocean+30;x++){const s=surf[x];if(!inb(x,s))continue;const top=fg[idx(x,s)],b=bio[x];if(!air(x,s-1))continue;
  const gr=top===K.grass||top===K.jungle_grass||top===K.snowy_grass||top===K.prairie_grass||top===K.swamp_grass;
  if(b===7&&gr){const nearW=(lq[idx(x-1,s)]||lq[idx(x+1,s)]||lq[idx(x-2,s)]||lq[idx(x+2,s)]||lq[idx(x-1,s+1)]||lq[idx(x+1,s+1)]);if(nearW&&r()<.75){if(air(x,s-2)&&r()<.75){fg[idx(x,s-1)]=K.cattail_low;fg[idx(x,s-2)]=K.cattail_top}else fg[idx(x,s-1)]=K.cattail;continue}
   if(r()<.1){tree(x,s,'mangrove');x+=2;continue}
   // the swamp floor is thick with growth: tall sedge, grass, ferns, pitcher plants, marigolds and mushrooms
   const v=r();if(v<.34&&air(x,s-2)){fg[idx(x,s-1)]=K.swamp_reeds_low;fg[idx(x,s-2)]=K.swamp_reeds_top}else if(v<.64)fg[idx(x,s-1)]=K.swamp_tallgrass;else if(v<.76)fg[idx(x,s-1)]=K.fern;else if(v<.82)fg[idx(x,s-1)]=K.pitcher_plant;else if(v<.88)fg[idx(x,s-1)]=K.marsh_marigold;else if(v<.91)fg[idx(x,s-1)]=K.mushroom_plant;else if(v<.97)fg[idx(x,s-1)]=K.swamp_tallgrass;continue}
  if(b===1&&gr&&r()<.86){if(r()<.05){tree(x,s,'oak');x+=3;continue}if(r()<.7&&air(x,s-2)){fg[idx(x,s-1)]=K.prairie_tallgrass_low;fg[idx(x,s-2)]=K.prairie_tallgrass_top}else fg[idx(x,s-1)]=K.prairie_tallgrass;continue}
  if(b===2&&gr&&r()<.2){const v=r();tree(x,s,v<.56?'oak':v<.8?'birch':'apple');x+=2;continue}
  if(b===1&&gr&&r()<.04){tree(x,s,'oak');x+=3;continue}
  if(b===4&&gr&&r()<.1){tree(x,s,'pine');x+=2;continue}
  if(b===5&&gr&&r()<.22){const v=r();tree(x,s,v<.62?'jungle':v<.82?'mango':'pear');x+=v<.62?4:3;continue}
  if(b===5&&gr){const v=r();if(v<.1)fg[idx(x,s-1)]=K.berry_bush;else if(v<.42)fg[idx(x,s-1)]=K.fern;else if(v<.48)fg[idx(x,s-1)]=K.orchid;else if(v<.95)fg[idx(x,s-1)]=K.tall_grass;else if(v<.97)fg[idx(x,s-1)]=K.wild_hemp;continue}
   if(b===2&&gr){const v=r();if(v<.5)fg[idx(x,s-1)]=K.tall_grass;else if(v<.6)fg[idx(x,s-1)]=K.fern;else if(v<.65)fg[idx(x,s-1)]=[K.flower_red,K.flower_yellow,K.flower_blue][ri(0,2)];else if(v<.69)fg[idx(x,s-1)]=K.berry_bush;else if(v<.71)fg[idx(x,s-1)]=K.mushroom_plant;else if(v<.73)fg[idx(x,s-1)]=K.wild_onion;else if(v<.75)fg[idx(x,s-1)]=K.wild_carrot;continue}
  if(b===6&&gr&&r()<.05){tree(x,s,'pine');x+=3;continue}
  if(b===3&&top===K.sand&&OASIS.some(([o0,o1])=>x>=o0&&x<o1))continue;
  if(b===3&&top===K.sand){const v=r();if(v<.05){const h=ri(2,4);for(let k=1;k<=h;k++)if(air(x,s-k))fg[idx(x,s-k)]=K.cactus;x+=4;continue}if(v<.075){fg[idx(x,s-1)]=K.prickly_pear_plant;x+=2;continue}if(v<.095){fg[idx(x,s-1)]=K.aloe_plant;continue}}
  if(top===K.sand&&(beach[x]||b===0||bio[Math.min(W-1,x+30)]===0||bio[Math.max(0,x-30)]===0)&&s<w.seaLevel&&r()<(beach[x]?.11:.06)){tree(x,s,'palm');x+=4;continue}
  if((top===K.sand||top===K.shell_sand)&&beach[x]&&s<w.seaLevel){if(r()<.42)fg[idx(x,s-1)]=K.beach_grass;continue}
  if(gr&&b!==4){const v=r();if(v<.32)fg[idx(x,s-1)]=K.tall_grass;else if(v<.37)fg[idx(x,s-1)]=[K.flower_red,K.flower_yellow,K.flower_blue][ri(0,2)];else if(v<.4&&(b===1||b===2))fg[idx(x,s-1)]=K.berry_bush;else if(v<.415&&b===2)fg[idx(x,s-1)]=K.mushroom_plant;else if(v<.43&&b!==5)fg[idx(x,s-1)]=K.wild_onion;else if(v<.465&&b===5)fg[idx(x,s-1)]=K.wild_hemp;else if(v<.445&&b!==5)fg[idx(x,s-1)]=K.wild_carrot}
  else if(b===3&&r()<.05)fg[idx(x,s-1)]=K.dead_bush}
 // Spanish moss trailing from the mangroves
 for(let x=ocean;x<W-ocean;x++){if(bio[x]!==7)continue;const s=surf[x];for(let y=Math.max(1,s-24);y<s;y++){if(!B[fg[idx(x,y)]].leaf||fg[idx(x,y+1)]||lq[idx(x,y+1)])continue;if(r()<.32){const n=ri(1,4);for(let k=1;k<=n&&!fg[idx(x,y+k)]&&!lq[idx(x,y+k)]&&y+k<s-1;k++)fg[idx(x,y+k)]=K.spanish_moss}}}
 // desert ruins: a sealed stepped pyramid with no way in but to dig. Inside, the floor drops well below the sand: a statue
 // stands on it between two treasure spots, and a ledge high in the hollow holds three cold fire urns in a row
 for(const[a,b]of deserts){const HW=19,PW=2*HW+1;if(b-a<PW+24)continue;const n=(b-a)>PW*3?2:1;for(let q=0;q<n;q++){if(r()<.25)continue;
  // pick a dry, fairly flat site: never over an oasis or pond, and clear of the world spawn
  let x0=-1;for(let t=0;t<16&&x0<0;t++){const c=ri(a+8,b-PW-8);if(Math.abs(c+HW-Math.floor(W/2))<PW+24)continue;let ok=true,lo=1e9,hi=-1;
   for(let dx=-4;dx<PW+4&&ok;dx++){const x=c+dx;if(x<1||x>=W-1){ok=false;break}lo=Math.min(lo,surf[x]);hi=Math.max(hi,surf[x]);for(let y=surf[x]-22;y<surf[x]+14;y++)if(inb(x,y)&&(lq[idx(x,y)]&15)){ok=false;break}}
   if(ok&&hi-lo<=7&&!w.ruins.some(R=>Math.abs(R.x0-c)<PW+12))x0=c}
  if(x0<0)continue;const cx=x0+HW,yF=surf[cx];
  // level the ground around it
  for(let dx=-3;dx<PW+3;dx++){const x=x0+dx;for(let y=yF-22;y<yF;y++)fg[idx(x,y)]=0,lq[idx(x,y)]=0;for(let y=yF;y<yF+12;y++){if(!SOLID[fg[idx(x,y)]])fg[idx(x,y)]=K.sand;lq[idx(x,y)]=0}surf[x]=yF}
  // the outline: steps of two up and two in above the sand, a stepped bowl below it with a flat bottom in the middle
  const TOP=17,DEEP=9,inO=(dx,y)=>{const ax=Math.abs(dx);if(y<=yF){const dy=yF-y;if(dy>TOP)return false;return ax<=HW-2*Math.floor(dy/2)}
   const d=y-yF,lim=ax<=8?DEEP:DEEP-Math.ceil((ax-8)*.85);return ax<=HW&&d<=lim};
  const mat=()=>{const v=r();return v<.55?K.sandstone_bricks:v<.85?K.adobe_bricks:K.sandstone};
  for(let dx=-HW;dx<=HW;dx++)for(let y=yF-TOP;y<=yF+DEEP;y++){if(!inO(dx,y))continue;const x=cx+dx,i=idx(x,y);
   let hollow=true;for(let ey=-2;ey<=2&&hollow;ey++)for(let ex=-2;ex<=2;ex++)if(!inO(dx+ex,y+ey)){hollow=false;break}
   lq[i]=0;if(hollow){fg[i]=0;bg[i]=WID.ruin_wall}else fg[i]=mat()}
  // the floor of the hollow, under the statue
  let fy=yF;while(fy<yF+DEEP&&!fg[idx(cx,fy+1)])fy++;
  // a ledge across the middle of the hollow, with three urns in a row on top
  const ly=yF-6;for(let x=cx-8;x<=cx+8;x++){setF(x,ly,K.sandstone_bricks);setF(x,ly+1,Math.abs(x-cx)===8?0:K.sandstone_bricks)}
  setF(cx-5,ly-1,K.fire_urn);setF(cx,ly-1,K.fire_urn);setF(cx+5,ly-1,K.fire_urn);
  // the statue: a tall column on the floor, nothing you bump into
  setF(cx,fy,K.statue_base);setF(cx,fy-1,K.statue_body);setF(cx,fy-2,K.statue_body);setF(cx,fy-3,K.statue_head);
  // sand drifted against the sides
  for(const sd of[-1,1])for(let k=1;k<=3;k++){const x=cx+sd*(HW+k);for(let j=1;j<=ri(1,4-k);j++)setF(x,yF-j,K.sand)}
  w.ruins.push({x0,yF,urns:[[cx-5,ly-1],[cx,ly-1],[cx+5,ly-1]],head:[cx,fy-3],chests:[[cx-5,fy],[cx+5,fy]],holes:[[cx-9,fy-4],[cx+9,fy-4]],state:0,t:0})}}
 const B_LOG=id=>id===K.oak_log||id===K.birch_log||id===K.jungle_log||id===K.apple_log||id===K.mango_log||id===K.pear_log||id===K.pine_log;
 // taller undergrowth and leafy bushes in forests and jungles
 for(let x=ocean;x<W-ocean;x++){const b=bio[x];if(b!==2&&b!==5)continue;const s=surf[x];if(!inb(x,s-2))continue;const pl=fg[idx(x,s-1)];
  if(pl===K.tall_grass&&air(x,s-2)&&r()<(b===5?.55:.4)){fg[idx(x,s-1)]=K.tall_grass_low;fg[idx(x,s-2)]=K.tall_grass_top}else if(pl===K.fern&&air(x,s-2)&&r()<.5){fg[idx(x,s-1)]=K.fern_low;fg[idx(x,s-2)]=K.fern_top}}
 for(let x=ocean+4;x<W-ocean-6;x++){const b=bio[x];if((b!==2&&b!==5)||r()>(b===5?.05:.035))continue;const top=fg[idx(x,surf[x])];if(top!==K.grass&&top!==K.jungle_grass)continue;
  const bw=ri(3,6),bh=bw>4?2:ri(1,2),lf=b===5?K.jungle_bush_leaves:K.bush_leaves;let ok=true;for(let dx=0;dx<bw;dx++){const X=x+dx;if(Math.abs(surf[X]-surf[x])>1||lq[idx(X,surf[X]-1)]||B_LOG(fg[idx(X,surf[X]-1)]))ok=false}if(!ok)continue;
  for(let dx=0;dx<bw;dx++){const X=x+dx,h=bh-((dx===0||dx===bw-1)&&bh>1?1:0);for(let k=1;k<=h;k++){const i=idx(X,surf[X]-k);if(!fg[i]||!SOLID[fg[i]])fg[i]=lf}const a=idx(X,surf[X]-h-1);if(fg[a]===K.tall_grass_top||fg[a]===K.fern_top||fg[a]===K.prairie_tallgrass_top)fg[a]=0}x+=bw+2}
 // the Undergrowth: a vast overgrown hall in the stone caverns of some biomes
 prog(.88,'Growing the Undergrowth');await yieldUI();
 genUndergrowth({w,W,H,fg,bg,lq,surf,bio,LY,r,ri,N,ocean,fillChest});
 // mineshafts: abandoned mining tunnels through the stone caverns
 genMineshafts({w,W,H,fg,bg,lq,surf,LY,r,ri,fillChest,ugAt,bio});
 // cave decorations: lush jungle caves, ice in the cold, dripstone in patches, mushrooms everywhere
 const freeC=j=>j>0&&j<W*H&&!fg[j]&&!lq[j];
 const hang=(i,L,ids)=>{let n=0;while(n<L&&freeC(i+n*W)&&freeC(i+(n+1)*W))n++;if(!n)return;for(let k=0;k<n;k++)fg[i+k*W]=k===n-1?ids[2]:k===0&&n>1?ids[0]:ids[1]};
 for(let x=2;x<W-2;x++){const b=bio[x];for(let y=surf[x]+8;y<LY.hell;y++){const i=idx(x,y);if(fg[i]||lq[i])continue;if(w.under.length&&ugAt(w,x,y))continue;const below=fg[i+W],above=fg[i-W];
  const lush=b===5&&y<LY.slate,icy=(b===4||b===6)&&y<LY.slate,drip=N3.n2(x*.025,y*.025)>.05;
  if(SOLID[below]&&below!==K.bedrock){const v=r();
   if(lush){if(v<.45)fg[i]=K.moss_carpet;else if(v<.52)fg[i]=K.cave_bloom;else if(v<.57)fg[i]=K.fern;else if(v<.59)fg[i]=K.glowshroom;continue}
   if(icy){if(v<.06)fg[i]=K.ice_spike;continue}
   if(drip&&v<.06){if(freeC(i-W)&&r()<.55){fg[i]=K.stalagmite;fg[i-W]=K.stalagmite_tip}else fg[i]=K.stalagmite_tip;continue}
   if(v<.004+(y>LY.slate?.004:0))fg[i]=K.glowshroom;else if(v<.008&&y<LY.slate)fg[i]=K.mushroom_plant}
  else if(SOLID[above]&&above!==K.bedrock){const v=r();
   if(lush&&v<.14){for(let k=0;k<ri(2,5);k++){const j=i+k*W;if(fg[j]||lq[j])break;fg[j]=K.vine}}
   else if(icy&&v<.16)hang(i,ri(1,4),[K.icicle,K.icicle_mid,K.icicle_tip]);
   else if(drip&&v<.05)hang(i,ri(1,3),[K.stalactite,K.stalactite,K.stalactite_tip])}}}
 prog(.92,'Lighting the world');await yieldUI();
 // ---- spawn ----
 // no solid block keeps water inside it
 for(let i=0;i<W*H;i++)if(lq[i]&&SOLID[fg[i]]&&!WETOK[fg[i]])lq[i]=0;
 // spawn on dry ground near the middle of the world, outside any ruin
 const dryAt=x=>{let y=surf[x];while(y<H&&!SOLID[fg[idx(x,y)]]&&!(lq[idx(x,y)]&15))y++;if(y>=H||(lq[idx(x,y)]&15))return -1;while(y>1&&SOLID[fg[idx(x,y-1)]])y--;for(let k=1;k<=4;k++)if(lq[idx(x,y-k)]&15)return -1;for(const d of[-3,-2,-1,1,2,3])if(lq[idx(x+d,y-1)]&15)return -1;if(w.ruins.some(R=>x>=R.x0-4&&x<=R.x0+19))return -1;return y};
 let sx=Math.floor(W/2),sy=-1;for(let o=0;o<W/3&&sy<0;o++){for(const s of o?[o,-o]:[0]){const x=Math.floor(W/2)+s;if(x<5||x>=W-5)continue;const y=dryAt(x);if(y>0){sx=x;sy=y;break}}}
 if(sy<0){sy=surf[sx];while(sy<H&&!SOLID[fg[idx(sx,sy)]])sy++;while(sy>1&&SOLID[fg[idx(sx,sy-1)]])sy--}w.spawn={x:sx*16+2,y:sy*16-41};
 for(let dy=-4;dy<0;dy++)for(let dx=-1;dx<=1;dx++){const i=idx(sx+dx,sy+dy);if(!SOLID[fg[i]])fg[i]=0}
 w.settleWater();w.refillWater();w.computeSky();prog(1,'Done');await yieldUI();return w}
export function fillChest(w,x,y,tier,r){const t=LOOT[tier],slots=new Array(20).fill(null);const n=4+Math.floor(r()*4);
 for(let k=0;k<n;k++){const e=t[Math.floor(r()*t.length)];if(e[3]!=null&&r()>e[3])continue;const c=e[1]+Math.floor(r()*(e[2]-e[1]+1));let s=Math.floor(r()*20);while(slots[s])s=(s+1)%20;slots[s]={k:e[0],n:c}}
 w.chests.set(y*w.w+x,slots)}
