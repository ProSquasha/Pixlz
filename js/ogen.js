// Pixlz — generating the Ocean: a separate, pure-ocean world kept in the same save, reached by ship through the fog
// at the edge of the Shore. Bands of ocean biomes run outward from where you arrive, shallow near the start and deeper
// farther out, over a seafloor with its own caves and ores. Depth is measured in blocks below the sea's surface, and
// a block is a metre.
import {BID as K,SOLID,WETOK,WID} from './data.js';
import {mulberry32,makeNoise} from './util.js';
import {World} from './world.js';
import {fillChest} from './worldgen.js';

// the Ocean's biomes, in rough order of depth: d is the range of floor depths in blocks
export const OBIO=[
 {n:'The Shallows',d:[18,28]},
 {n:'Seagrass Meadows',d:[24,34]},
 {n:'Sand Flats',d:[34,46]},
 {n:'Kelp Forest',d:[50,68]},
 {n:'Coral Graveyard',d:[40,54]},
 {n:'Stone Hills',d:[130,170]},
 {n:'Sargasso Drift',d:[170,220]},
 {n:'Open Sea',d:[240,340]}];
// the zones of the water column, by depth below the surface
export const OZONE=d=>d<60?'Sunlit Zone':d<160?'Twilight Zone':'Midnight Zone';

const yieldUI=()=>new Promise(r=>setTimeout(r,0));

export async function generateOcean(seed,W,H,prog){
 const r=mulberry32(seed),N=makeNoise(seed),N2=makeNoise(seed^0x6c8e),N3=makeNoise(seed^0x51a7);
 const ri=(a,b)=>a+Math.floor(r()*(b-a+1));
 const w=new World(W,H,seed),fg=w.fg,bg=w.bg,lq=w.lq,surf=w.surf,idx=(x,y)=>y*W+x,inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
 w.dim='ocean';
 const S=Math.floor(H*.27),sea=S-30;w.seaLevel=sea;
 const LY={slate:Math.floor(H*.46),basalt:Math.floor(H*.62),abyss:Math.floor(H*.78),hell:Math.floor(H*.9)};w.layers=LY;
 const ob=w.obio=new Uint8Array(W);
 prog(.04,'Charting the open sea');await yieldUI();

 // ---- the bands of biomes: the Shallows where you arrive, then a run of the others, deeper the farther out ----
 const segs=[{b:0,x0:0,x1:ri(640,780)}];let x=segs[0].x1;
 const first=[1,2,4,3,5,6];for(let k=0;k<3;k++){const a=ri(0,first.length-2);[first[a],first[a+1]]=[first[a+1],first[a]]}
 while(x<W){let b;const t=x/W;
  if(W-x<1400)b=7;else if(first.length)b=first.shift();
  else{const wt=[0,1.2-t,1.1-t,1,.8,.4+t,.3+t,.3+t*1.8];let tot=0;for(let i=1;i<8;i++)if(i!==segs[segs.length-1].b)tot+=Math.max(.05,wt[i]);let v=r()*tot;b=1;for(let i=1;i<8;i++){if(i===segs[segs.length-1].b)continue;v-=Math.max(.05,wt[i]);if(v<=0){b=i;break}}}
  const wd=b===7?ri(800,1300):b===5?ri(500,800):ri(380,680),x1=W-x<1400?W:Math.min(W,x+wd);segs.push({b,x0:x,x1});x=x1}
 for(const s of segs)for(let x=s.x0;x<s.x1;x++)ob[x]=s.b;
 w.oseg=segs.map(s=>[s.b,s.x0,s.x1]);

 // ---- the floor: a smooth base depth for each band, blended across their borders, with each biome's own shape on top ----
 const base=new Float32Array(W);for(let x=0;x<W;x++){const d=OBIO[ob[x]].d;base[x]=(d[0]+d[1])/2+N.n2(x*.006,ob[x]*7)*(d[1]-d[0])/2}
 const smooth=(a,R)=>{const o=new Float32Array(W),ps=new Float64Array(W+1);for(let i=0;i<W;i++)ps[i+1]=ps[i]+a[i];for(let i=0;i<W;i++){const l=Math.max(0,i-R),h=Math.min(W,i+R+1);o[i]=(ps[h]-ps[l])/(h-l)}return o};
 const dep=smooth(base,60);
 const wgt=b=>smooth(Float32Array.from(ob,v=>v===b?1:0),40);
 const wHill=wgt(5),wOpen=wgt(7),wFlat=wgt(2);
 for(let x=0;x<W;x++){let d=dep[x];
  // ripples everywhere, flattened on the Sand Flats
  d+=(N2.n2(x*.05,3)*2.2+N3.n2(x*.13,1)*.8)*(1-wFlat[x]*.8);
  // Stone Hills: steep spires and ridges that climb up toward the light
  if(wHill[x]>0){const rg=Math.pow(Math.max(0,1-Math.abs(N3.n2(x*.011,17))*1.6),2.2),sp=Math.pow(Math.max(0,1-Math.abs(N2.n2(x*.035,23))*2.4),3);d-=wHill[x]*(rg*(d-30)*.9+sp*(d-16)*.55)}
  // Open Sea: long swells and the odd trench
  if(wOpen[x]>0){d+=wOpen[x]*(N.n2(x*.004,31)*30+Math.max(0,N3.n2(x*.0025,41)-.45)*160)}
  surf[x]=Math.round(sea+Math.max(6,Math.min(LY.basalt-sea-40,d)))}
 w.biome.fill(0);
 prog(.15,'Raising the islands');await yieldUI();

 // ---- islands in the Shallows: sandy domes above the waves with palms, and a grotto inside ----
 w.islands=[];{const s0=segs[0];let tries=0;const want=ri(5,7);while(w.islands.length<want&&tries++<90){const kind=['cay','palm','palm','rock'][ri(0,3)],hw=kind==='cay'?ri(10,18):kind==='rock'?ri(12,22):ri(26,50),c=ri(170,s0.x1-hw-40);if(w.islands.some(o=>Math.abs(o.x-c)<o.hw+hw+40))continue;
   const h=kind==='cay'?ri(2,4):kind==='rock'?ri(10,18):ri(6,13),fl=hw*.7+14,pw=kind==='rock'?.35:.65;for(let x=c-hw-Math.ceil(fl);x<=c+hw+Math.ceil(fl);x++){if(x<1||x>=W-1)continue;const t=Math.abs(x-c)/hw;let y;
    if(t<1)y=sea-Math.round(h*Math.pow(1-t*t,pw)+N2.n2(x*.2,5)*(kind==='rock'?2.5:.8));else{const u=(Math.abs(x-c)-hw)/fl;y=Math.round(sea+u*(surf[x]-sea))}
    if(y<surf[x])surf[x]=y}
   w.islands.push({x:c,hw,h,kind})}}

 // ---- filling the columns: water above the floor, then the floor's layers ----
 prog(.25,'Laying the seafloor');await yieldUI();
 const isl=x=>w.islands.find(I=>Math.abs(x-I.x)<I.hw+I.hw*.7+14);
 for(let x=0;x<W;x++){const f=surf[x],b=ob[x],soft=3+Math.floor((N2.n2(x*.05,11)+1)*2.5),island=f<sea+1&&b===0;
  for(let y=0;y<H;y++){const i=idx(x,y);
   if(y<f){if(y>=sea)lq[i]=8;continue}
   if(y>=H-3){fg[i]=K.bedrock;continue}
   const dd=y-f;let id;
   if(y>=LY.abyss)id=K.slate??K.stone;else if(y>=LY.basalt)id=K.basalt??K.stone;
   else if(island){const I=isl(x);id=I&&I.kind==='rock'?(dd<1&&f<sea-6?K.stone:N3.n2(x*.1,y*.1)>.2?K.limestone:K.stone):dd===0&&I&&I.kind==='palm'&&Math.abs(x-I.x)<I.hw*.7?K.island_grass:dd<soft?K.sand:dd<soft+8?K.sandstone:K.stone}
   else if(dd<soft){const n=N3.n2(x*.05,y*.05+b*9);
    id=b===0?(n>.35?K.sand:K.reef_sand):b===1?(n>.4?K.sand:K.silt_sand):b===2?(n>.3?K.dark_sand:n<-.45?K.shell_sand:K.sand):b===3?K.kelp_silt:b===4?(dd<2?K.coral_rubble:K.dead_coral_block):b===5?(n>.3?K.gravel:K.stone):b===6?(dd<2?K.drift_mud:K.clay):(dd<3?K.deep_ooze:K.clay)}
   else if(dd<soft+8&&b<=4)id=K.sandstone;else id=K.stone;
   fg[i]=id;bg[i]=id===K.stone||id===K.gravel||id===K.limestone||id===K.basalt||id===K.slate||id===K.bedrock?WID.stone_wall:WID.sandstone_wall??WID.stone_wall}}

 // ---- caves under the seafloor: flooded tunnels and chambers, with openings in the Shallows and the Stone Hills ----
 prog(.38,'Hollowing the caves');await yieldUI();
 for(let x=1;x<W-1;x++){const b=ob[x],f=surf[x],open=b===0||b===5,top=open?f+1:f+5;
  for(let y=Math.max(top,sea+2);y<H-4;y++){const n1=Math.abs(N.n2(x*.028,y*.045)),n2=N2.n2(x*.012,y*.02);
   const th=(open?.075:.05)+(y>LY.basalt?.01:0);if(n1<th||n2>.62){const i=idx(x,y);if(fg[i]===K.bedrock)continue;fg[i]=0;lq[i]=8}}}
 // island grottos: a dry cave at sea level with a way in from the beach and a chest inside
 for(const I of w.islands){const rx=Math.max(6,Math.round(I.hw*.45)),side=r()<.5?-1:1;
  for(let dx=-rx;dx<=rx;dx++)for(let dy=-4;dy<=-1;dy++){const X=I.x+dx,Y=sea+dy;if(dx*dx/(rx*rx)+((dy+2.5)*(dy+2.5))/7>1)continue;if(Y<=surf[X]+1)continue;fg[idx(X,Y)]=0;lq[idx(X,Y)]=0;bg[idx(X,Y)]=WID.sandstone_wall??0}
  for(let X=I.x+side*rx;Math.abs(X-I.x)<I.hw+40;X+=side){let any=false;for(let Y=sea-3;Y<=sea-1;Y++){const i=idx(X,Y);if(fg[i]){fg[i]=0;any=true}lq[i]=0}if(!any&&surf[X]>=sea)break}
  const cx=I.x-side*Math.floor(rx/2);if(!fg[idx(cx,sea-1)]&&fg[idx(cx,sea)]){fg[idx(cx,sea-1)]=K.chest;fillChest(w,cx,sea-1,'island',r)}
  for(let X=I.x-I.hw-40;X<=I.x+I.hw+40;X++)for(let Y=sea-8;Y<sea+2;Y++){const i=idx(X,Y);if(!inb(X,Y)||fg[i])continue;let cov=false;for(let k=1;k<=4;k++)if(SOLID[fg[idx(X,Y-k)]])cov=true;if(cov)bg[i]=WID.sandstone_wall??0}}

 // ---- ores in the seafloor stone ----
 prog(.48,'Seeding the ores');await yieldUI();
 const ORES=[[K.copper_ore,.9,0,LY.basalt],[K.tin_ore,.7,0,LY.basalt],[K.iron_ore,.8,0,LY.abyss],[K.coal_ore,.9,0,LY.basalt],[K.gold_ore,.3,LY.slate-80,LY.abyss],[K.silver_ore,.35,LY.slate-80,LY.abyss],[K.sapphire_ore,.12,LY.slate,LY.abyss],[K.diamond_ore,.06,LY.basalt,H]];
 for(const[id,rate,y0,y1]of ORES){if(!id)continue;const n=Math.floor(W*(y1-y0)/9000*rate);for(let k=0;k<n;k++){let X=ri(2,W-3),Y=ri(Math.max(y0,sea),Math.min(H-5,y1));const sz=ri(3,8);for(let j=0;j<sz;j++){const i=idx(X,Y);if(inb(X,Y)&&(fg[i]===K.stone||fg[i]===K.basalt||fg[i]===K.slate))fg[i]=id;X+=ri(-1,1);Y+=ri(-1,1)}}}

 // ---- the life of each biome ----
 prog(.58,'Growing the reefs and forests');await yieldUI();
 const water=(x,y)=>inb(x,y)&&!fg[idx(x,y)]&&(lq[idx(x,y)]&15);
 const put=(x,y,id)=>{if(inb(x,y)&&id){const i=idx(x,y);fg[i]=id;if(SOLID[id]&&!WETOK[id])lq[i]=0}};
 const pk=a=>a[ri(0,a.length-1)];
 const CORALS=[K.coral_pink,K.coral_purple,K.coral_red,K.coral_yellow,K.sea_fan,K.sea_fan_red,K.staghorn,K.tube_sponge,K.tube_sponge_yellow,K.anemone,K.anemone_green].filter(Boolean);
 const CBLK=[K.brain_coral_block,K.tube_coral_block,K.fire_coral_block,K.star_coral_block];
 const topAt=x=>{let y=surf[x]-1;while(y>sea&&fg[idx(x,y)])y--;return y};
 const kelpStalk=(x,f,kind,thick)=>{const top=sea+ri(1,10),h=f-1-top;if(h<4)return;for(let k=0;k<h;k++){const Y=f-1-k;if(!water(x,Y)||(thick&&!water(x+1,Y)))break;const T=k===h-1;
   if(thick){put(x,Y,K[kind+'_l'+(T?'_top':'')]);put(x+1,Y,K[kind+'_r'+(T?'_top':'')])}else put(x,Y,K[kind+(T?'_top':'')]);
   if(k>3&&k<h-2&&r()<.08){const sd=r()<.5?-1:(thick?2:1);if(water(x+sd,Y))put(x+sd,Y,K.kelp_pod)}}};
 // a reef: a mound of coral blocks, crowned and crusted with every kind of coral, sponge and anemone
 const reef=(cx,mode,big)=>{const wd=big?ri(8,16):ri(3,8),h=big?ri(4,9):ri(2,5),main=pk(CBLK);
  for(let k=0;k<wd;k++){const X=cx+k;if(X<1||X>=W-1)continue;const hh=Math.round(h*(1-Math.pow(Math.abs(k-(wd-1)/2)/(wd/2+.5),1.6))+N2.n2(X*.4,cx)*1.2);
   for(let j=1;j<=hh;j++){const Y=surf[X]-j;if(!water(X,Y))continue;put(X,Y,mode==='dead'?(r()<.7?K.dead_coral_block:K.reef_rock):mode==='glow'?(r()<.5?K.reef_rock:main):r()<.7?main:r()<.6?pk(CBLK):K.reef_rock)}
   const Y=topAt(X);if(water(X,Y)&&r()<.92)put(X,Y,mode==='dead'?(r()<.5?K.bleached_coral:K.bleached_brain):mode==='glow'?(r()<.55?K.glow_coral:pk(CORALS)):pk(CORALS))}
  // things growing out from the reef's sides
  for(let k=-1;k<=wd;k+=wd+1){const X=cx+k;if(water(X,surf[X]-1)&&r()<.7)put(X,surf[X]-1,mode==='dead'?K.bleached_coral:pk(CORALS))}};
 const clam=(x)=>{const f=surf[x];if(water(x,f-1)&&SOLID[fg[idx(x,f)]])put(x,f-1,K.giant_clam)};
 for(let x=3;x<W-3;x++){const b=ob[x],f=surf[x],d=f-sea,v=r();if(f<=sea||!water(x,f-1))continue;
  if(b===0){
   // The Shallows: reefs everywhere, big and small, with sand and seagrass between them
   if(v<.06){reef(x,'live',r()<.35);x+=ri(1,4);continue}
   if(v<.6){const q=r();if(q<.25&&water(x,f-2)){put(x,f-1,K.tall_seagrass);put(x,f-2,K.tall_seagrass_top)}else put(x,f-1,q<.6?K.short_seagrass:K.seagrass)}else if(v<.76)put(x,f-1,pk(CORALS));else if(v<.8&&d>8){const h=ri(2,Math.min(8,d-3));for(let k=0;k<h;k++)put(x,f-1-k,k===h-1?K.kelp_top:K.kelp)}else if(v<.483)clam(x)}
  else if(b===1){
   // Seagrass Meadows: a carpet of seagrass, tall and short, with the odd sponge and a few small reefs
   if(v<.012){reef(x,'live',false);x+=4;continue}
   const q=r();if(q<.5&&water(x,f-2)){put(x,f-1,K.tall_seagrass);put(x,f-2,K.tall_seagrass_top)}else put(x,f-1,q<.85?K.seagrass:q<.93?K.short_seagrass:pk([K.tube_sponge,K.anemone,K.sea_fan,K.tube_sponge_yellow]));if(r()<.12&&d>6&&!fg[idx(x,f-2)]){const h=ri(2,Math.min(5,d-3));for(let k=0;k<h;k++)if(water(x,f-1-k))put(x,f-1-k,k===h-1?K.kelp_top:K.kelp);}}
  else if(b===2){
   // Sand Flats: open sand, but patches of short seagrass, scattered shells and limestone outcrops
   const pat=N3.n2(x*.03,41)>.35;if(pat&&v<.6)put(x,f-1,K.short_seagrass);else if(v<.015){const wd=ri(2,5);for(let k=0;k<wd;k++){put(x+k,surf[x+k]-1,K.limestone);if(r()<.5)put(x+k,surf[x+k]-2,K.limestone)}x+=wd}else if(v<.03)put(x,f-1,pk([K.anemone,K.tube_sponge]))}
  else if(b===3){
   // Kelp Forest: giant kelp, slender and thick, crowded together, with sea fans and sponges underneath
   if(v<.12&&water(x+1,f-1)&&surf[x+1]===f){kelpStalk(x,f,'giant_kelp',true);x+=2;continue}
   if(x%2===0||v<.3){const q=r(),kind=q<.035?'giant_kelp_red':q<.07?'giant_kelp_yellow':'giant_kelp';kelpStalk(x,f,kind,false)}
   else put(x,f-1,r()<.5?K.short_seagrass:pk([K.sea_fan,K.tube_sponge,K.seagrass,K.seagrass]));if(r()<.004)clam(x)}
  else if(b===4){if(v<.1){reef(x,r()<.9?'dead':'live',r()<.3);x+=ri(1,4)}else if(v<.5)put(x,f-1,r()<.5?K.bleached_coral:K.bleached_brain)}
  else if(b===5){if(d>=60&&d<160&&v<.07){reef(x,'glow',r()<.3);x+=ri(3,8)}else if(d<60&&v<.25){kelpStalk(x,f,'giant_kelp',false)}else if(v<.05)put(x,f-1,K.seagrass);else if(d>=40&&v<.053)clam(x)}
  else if(b===6){if(v<.04)put(x,f-1,K.tube_worms);else if(v<.042)clam(x)}
  else if(b===7){if(d>=60&&d<160&&v<.05){reef(x,'glow',false);x+=ri(3,8)}else if(v<.006)clam(x)}}

 // ---- hydrothermal vents on the deep floor: hot chimneys of black rock, ringed with tube worms and sulphur ----
 w.vents=[];for(const s of segs){if(s.b!==7&&s.b!==5)continue;const n=Math.max(1,Math.round((s.x1-s.x0)/700));for(let q=0;q<n;q++){const cx=ri(s.x0+30,s.x1-30);if(surf[cx]-sea<150)continue;
  for(let c=0;c<ri(2,4);c++){const X=cx+ri(-10,10),f=surf[X],hh=ri(3,8);for(let j=1;j<=hh;j++)if(water(X,f-j))put(X,f-j,j===hh?K.vent:K.basalt);for(let k=-3;k<=3;k++){const Y=surf[X+k]-1;if(water(X+k,Y)&&!fg[idx(X+k,Y)]&&r()<.6)put(X+k,Y,K.tube_worms)}
   for(let k=0;k<6;k++){const ox=X+ri(-4,4),oy=surf[X]+ri(1,5);if(fg[idx(ox,oy)]&&K.sulfur_ore)fg[idx(ox,oy)]=K.sulfur_ore}}w.vents.push({x:cx,y:surf[cx]})}}

 // ---- sunken treasure: old ships lost on the deep floor, the best loot in the sea in their holds ----
 w.sunken=[];for(const s of segs){if(s.b<5)continue;if(r()>.75)continue;const cx=ri(s.x0+40,s.x1-60);const f0=surf[cx];if(f0-sea<120)continue;
  const L=ri(18,26),tilt=r()<.5?1:-1;let fy=0;for(let k=0;k<L;k++)fy+=surf[cx+k];fy=Math.round(fy/L);
  for(let k=0;k<L;k++){const X=cx+k,lift=Math.round(k*tilt*.12);const base=fy-1-(tilt>0?lift:Math.round((L-k)*.12));for(let Y=base+1;Y<surf[X];Y++)put(X,Y,K.deep_ooze);surf[X]=Math.min(surf[X],base+1);
   put(X,base,K.weathered_planks);if(k===0||k===L-1)for(let j=1;j<=4;j++)put(X,base-j,K.weathered_planks);else{for(let j=1;j<=3;j++){const i=idx(X,base-j);if(r()<.5)bg[i]=WID.wood_wall??0}if(r()<.75)put(X,base-4,K.weathered_planks)}}
  const mx=cx+Math.floor(L*.4);for(let j=5;j<9;j++)if(water(mx,surf[mx]-j))put(mx,surf[mx]-j,K.weathered_mast);
  for(let t=0;t<2;t++){const X=cx+ri(3,L-4),Y=surf[X]-2;if(water(X,Y)){put(X,Y,K.chest);fillChest(w,X,Y,'sunken',r)}}
  w.sunken.push({x:cx,w:L,y:fy})}

 // ---- Sargasso Drift: floating mats of golden weed on the surface ----
 for(const s of segs){if(s.b!==6)continue;for(let x=s.x0+20;x<s.x1-20;){const len=ri(8,34);for(let k=0;k<len;k++){const X=x+k,edge=Math.min(k,len-1-k);if(!water(X,sea))continue;put(X,sea,K.sargassum);
   // the clump thickens toward its middle and trails fronds down into the water
   const thick=Math.min(2,Math.floor(edge/5));for(let j=1;j<=thick;j++)if(water(X,sea+j))put(X,sea+j,K.sargassum);const hang=Math.max(0,Math.round(edge*.5+N2.n2(X*.3,7)*3+ri(0,3)));for(let j=thick+1;j<=thick+Math.min(9,hang);j++)if(water(X,sea+j))put(X,sea+j,K.sargassum_weed)}x+=len+ri(3,16)}}

 // ---- the deep floor: brine pools and whale falls ----
 prog(.7,'Sinking the whale falls');await yieldUI();
 w.whaleFalls=[];w.brinePools=[];
 for(const s of segs){if(s.b<6)continue;const n=Math.max(1,Math.round((s.x1-s.x0)/450));
  for(let q=0;q<n;q++){const cx=ri(s.x0+40,s.x1-60);
   if(s.b===7&&r()<.6){// a brine pool: a hollow in the floor holding brine so salty that it burns, ringed with salt
    const wd=ri(12,24),dp=ri(3,5);let f0=1e9;for(let k=-2;k<wd+2;k++)f0=Math.min(f0,surf[cx+k]);for(let k=-2;k<wd+2;k++){const X=cx+k;for(let Y=f0;Y<surf[X];Y++){put(X,Y,K.clay)}surf[X]=f0}
    for(let k=0;k<wd;k++){const X=cx+k,dd=Math.round(dp*Math.sqrt(1-Math.pow((k-(wd-1)/2)/(wd/2),2)));for(let j=0;j<dd;j++){put(X,f0+j,K.brine);lq[idx(X,f0+j)]=8}put(X,f0+dd,K.salt_crust);put(X,f0+dd+1,K.salt_crust)}
    put(cx-1,f0,K.salt_crust);put(cx+wd,f0,K.salt_crust);put(cx-1,f0-1,K.salt_crust);put(cx+wd,f0-1,K.salt_crust);w.brinePools.push({x:cx,w:wd,y:f0})}
   else{// a whale fall: the bones of a great whale settled on the floor, a spine with ribs arching over it
    const L=ri(18,30),dir=r()<.5?1:-1;let fy=0;for(let k=0;k<L;k++)fy+=surf[cx+k];fy=Math.round(fy/L)-1;
    for(let k=0;k<L;k++){const X=cx+k;for(let Y=fy+1;Y<surf[X];Y++)put(X,Y,K.sand);for(let Y=surf[X];Y<=fy;Y++){const i=idx(X,Y);fg[i]=0;lq[i]=8}surf[X]=fy+1;
     put(X,fy,K.whale_bone);const pos=dir>0?k:L-1-k;if(pos>3&&pos<L-6&&pos%2===0){const rh=Math.round(2+4*Math.sin(Math.PI*(pos-3)/(L-9)));for(let j=1;j<=rh;j++){const RX=X+Math.round(j*j*.12)*dir;if(water(RX,fy-j))put(RX,fy-j,K.whale_bone)}}}
    const hx=dir>0?cx+L-1:cx;for(let j=0;j<3;j++)for(let i2=0;i2<4;i2++){const X=hx+dir*i2,Y=fy-j;if(water(X,Y)&&!(j===2&&i2===3))put(X,Y,K.whale_bone)}
    for(let k=0;k<L;k++)if(r()<.3&&water(cx+k,fy-1))put(cx+k,fy-1,r()<.5?K.seagrass:K.glow_coral);w.whaleFalls.push({x:cx,y:fy,L})}}}

 // ---- derelicts: abandoned ships adrift on the surface, their crews long dead, a chest still in the hold ----
 prog(.8,'Setting the derelicts adrift');await yieldUI();
 w.derelicts=[];const WP=K.weathered_planks;
 const derelict=cx=>{const L=ri(18,26),x0=cx,keel=sea+3,deck=sea-1,broken=ri(0,2);
  for(let k=0;k<L;k++){const X=x0+k,bow=k<3||k>L-4,dk=k===0||k===L-1?deck-1:deck;
   const bot=bow?keel-1:keel;for(let Y=dk;Y<=bot;Y++){const i=idx(X,Y),edge=Y===bot||k===0||k===L-1||Y===dk;if(edge){if(Y===dk&&r()<.18&&k>1&&k<L-2)continue;put(X,Y,WP)}else{fg[i]=0;lq[i]=0;bg[i]=WID.wood_wall??0}}}
  // a stern cabin, a mast snapped short or still standing, and rags of sail
  for(let k=L-6;k<L-1;k++)for(let Y=deck-3;Y<deck;Y++){const X=x0+k,edge=k===L-6||k===L-2||Y===deck-3;if(edge){if(r()<.85)put(X,Y,WP)}else bg[idx(X,Y)]=WID.wood_wall??0}
  const mx=x0+Math.floor(L*.38),mh=broken?ri(2,4):ri(7,10);for(let j=1;j<=mh;j++)put(mx,deck-j,K.weathered_mast??K.mast);
  if(!broken)for(let j=2;j<6;j++){put(mx-1,deck-mh+j-1,K.torn_sail);if(r()<.7)put(mx+1,deck-mh+j,K.torn_sail)}
  for(let n=ri(1,3),t=0;n>0&&t<20;t++){const k=ri(2,L-3),X=x0+k;if(!fg[idx(X,deck-1)]&&fg[idx(X,deck)]){put(X,deck-1,K.crew_remains);n--}}
  for(let t=0;t<10;t++){const k=ri(2,L-4),X=x0+k;if(!fg[idx(X,keel-1)]){put(X,keel-1,K.chest);fillChest(w,X,keel-1,'derelict',r);break}}
  if(r()<.6){const k=ri(2,L-4),X=x0+k;if(!fg[idx(X,keel-1)])put(X,keel-1,K.crew_remains)}
  w.derelicts.push({x:x0,w:L,y:deck})};
 for(const s of segs){if(s.b===0)continue;const n=s.b===6?2:r()<.55?1:0;for(let q=0;q<n;q++){const cx=ri(s.x0+30,s.x1-60);if(surf[cx]-sea<20||w.derelicts.some(o=>Math.abs(o.x-cx)<120))continue;let ok=true;for(let k=0;k<26;k++)if(surf[cx+k]<sea+12)ok=false;if(ok)derelict(cx)}}

 // ---- island life: palms with coconuts, beach grass, sea grapes and hibiscus; rocky islets stay bare and wild ----
 const palm=(x)=>{let y=sea-30;while(y<sea&&!SOLID[fg[idx(x,y)]])y++;if(y>=sea-1||fg[idx(x,y-1)]||!SOLID[fg[idx(x,y)]]||lq[idx(x,y-1)])return;const h=ri(6,11),lean=r()<.5?-1:1;let X=x;
  for(let k=1;k<=h;k++){if(k>h/2&&k%3===0){if(fg[idx(X+lean,y-k)])break;put(X,y-k,K.palm_log);X+=lean}if(fg[idx(X,y-k)])return;put(X,y-k,K.palm_log)}const tx=X,ty=y-h;
  for(const[dx,dy]of[[0,-1],[-1,0],[1,0],[-2,0],[2,0],[-3,1],[3,1],[-4,2],[4,2],[-1,-1],[1,-1]])if(inb(tx+dx,ty+dy)&&!fg[idx(tx+dx,ty+dy)])put(tx+dx,ty+dy,K.palm_leaves);
  if(r()<.7)for(const dx of[-1,1])if(!fg[idx(tx+dx,ty+1)]&&r()<.6)put(tx+dx,ty+1,K.coconut_cluster)};
 for(const I of w.islands){const x0=I.x-I.hw,x1=I.x+I.hw;
  if(I.kind==='rock'){for(let x=x0;x<x1;x++){const y=surf[x];if(y>=sea||fg[idx(x,y-1)])continue;if(r()<.15)put(x,y-1,K.beach_grass)}continue}
  for(let x=x0+2;x<x1-2;x+=ri(I.kind==='cay'?8:5,I.kind==='cay'?14:9))palm(x);
  for(let x=x0;x<x1;x++){let y=sea-30;while(y<sea&&!SOLID[fg[idx(x,y)]])y++;if(y>=sea||fg[idx(x,y-1)])continue;const top=fg[idx(x,y)],v=r();
   if(top===K.island_grass){put(x,y-1,v<.3?K.tall_grass:v<.45?K.sea_grape_bush:v<.55?pk([K.hibiscus,K.hibiscus_yellow]):v<.62?K.fern:0)}
   else if(top===K.sand){if(v<.25)put(x,y-1,K.beach_grass);else if(v<.3)put(x,y-1,K.sea_grape_bush);else if(v<.36)fg[idx(x,y)]=K.shell_sand}}}

 // ---- arrival: near the left edge, on the surface ----
 const ax=60;w.spawn={x:ax*16+2,y:(sea-3)*16};
 for(let i=0;i<W*H;i++)if(lq[i]&&SOLID[fg[i]]&&!WETOK[fg[i]])lq[i]=0;
 w.settleWater();w.refillWater();w.computeSky();prog(1,'Done');await yieldUI();return w}
