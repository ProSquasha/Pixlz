// Pixlz — generating the Undergrowth: a vast, hidden, overgrown hall in the stone caverns.
// Deep murky pools hold a whole underwater forest; between them, mossy islands carry giant glowcaps,
// pillars lean in toward the middle, and vines and roots curtain the ceiling. Everything glows orange.
import {BID as K,SOLID,B,WID,UGFLAV,UGGLOW,FROSTED} from './data.js';

export function genUndergrowth(o){const {w,W,H,fg,bg,lq,surf,bio,LY,r,ri,N,ocean,fillChest}=o;
 const idx=(x,y)=>y*W+x,inb=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1;
 w.under=[];
 // most stretches of biome hold one to three halls, from small grottos to huge halls, each grown after the land above it
 const NATURAL=new Set([K.stone,K.dirt,K.gravel,K.granite,K.marble,K.slate,K.moss_block,K.snow,K.ice,K.mud,K.sandstone,K.clay]);
 // forest keeps the classic orange; plains, jungle and swamp grow their own; cold lands above (tundra and mountains) freeze the halls below
 const FLOF={1:5,2:0,4:3,5:1,6:3,7:2},near=(x0,y0,x1,y1)=>w.under.some(U=>x0<U.x1+30&&x1>U.x0-30&&y0<U.y1+24&&y1>U.y0-24);
 const segs=[];for(let x=ocean;x<W-ocean;){const b=bio[x];let e=x;while(e<W-ocean&&bio[e]===b)e++;segs.push([x,e,b]);x=e}
 for(const[a,b,bi]of segs){if(bi===0||bi===3||(W/2>=a&&W/2<b))continue;const fl=FLOF[bi]||0,tries=Math.min(3,1+Math.floor((b-a)/500)),mine=[];
  for(let t=0;t<tries;t++){if(r()>.8)continue;const sz=r(),RW=sz<.4?ri(50,90):sz<.75?ri(100,150):ri(160,230),RH=sz<.4?ri(13,18):sz<.75?ri(20,27):ri(28,38);if(b-a<RW+60)continue;
   const hw=RW>>1;let placed=false;for(let k=0;k<6&&!placed;k++){const cx=ri(a+hw+30,b-hw-30);let sTop=0;for(let x=cx-hw-8;x<=cx+hw+8;x++)sTop=Math.max(sTop,surf[x]);
    const top=sTop+40,bot=LY.slate-26;if(bot-top<RH*2+4)continue;const cy=Math.floor(top+RH+r()*(bot-top-RH*2));if(near(cx-hw,cy-RH-6,cx+hw,cy+RH+22))continue;
    // keep clear of chests, cabins and other built things
    let busy=false;for(let y=cy-RH-6;y<=cy+RH+22&&!busy;y++)for(let x=cx-hw-6;x<=cx+hw+6;x++){const bb=B[fg[idx(x,y)]];if(bb&&(bb.chest||bb.station||bb.door||bb.bed||bb.fence||bb.plat)){busy=true;break}}
    if(busy)continue;build(cx,cy,hw,RH,fl);mine.push(w.under[w.under.length-1]);placed=true}}
  // halls in the same stretch are joined by overgrown tunnels
  mine.sort((p,q)=>p.cx-q.cx);for(let k=1;k<mine.length;k++)tunnel(mine[k-1],mine[k])}
 for(const U of w.under.slice())spread(U);
 lair();
 // the Frozen Undergrowth, and the caves it creeps into, trade every green thing for its icy blue twin
 for(const U of w.under){const F=UGFLAV[U.fl];if(!F||!F.grow)continue;const FZ={};for(const k in FROSTED)if(K[k+'_'+F.k]!=null)FZ[K[k]]=K[k+'_'+F.k];{const R=42;for(let y=Math.max(1,U.y0-R);y<Math.min(H-1,U.y1+R);y++)for(let x=Math.max(1,U.x0-R);x<Math.min(W-1,U.x1+R);x++){const i=idx(x,y),z=FZ[fg[i]];if(z!=null)fg[i]=z;if(bg[i]===WID.moss_wall)bg[i]=WID[F.wall]}}}
 function V(fl){const f=UGFLAV[fl],o={};for(const k of UGGLOW)o[k]=f.k?K[k+'_'+f.k]:K[k];return o}
 // a winding, mossy passage from one hall to the next
 function tunnel(A,Bh){let X=A.x1-6,Y=A.cy,a=0;const tx=Bh.x0+6,ty=Bh.cy;for(let k=0;k<2000&&X<tx;k++){const want=Math.atan2(ty-Y,tx-X);a+=(want-a)*.15+(r()-.5)*.5;a=Math.max(-.8,Math.min(.8,a));X+=Math.cos(a);Y+=Math.sin(a);
  for(let dy=-1;dy<=1;dy++)for(let dx=0;dx<=1;dx++){const xx=Math.round(X)+dx,yy=Math.round(Y)+dy;if(!inb(xx,yy)||fg[idx(xx,yy)]===K.bedrock||lq[idx(xx,yy)])continue;const bb=B[fg[idx(xx,yy)]];if(bb&&(bb.chest||bb.door||bb.station))continue;fg[idx(xx,yy)]=0}
  const fy=Math.round(Y)+2,fx=Math.round(X);if(inb(fx,fy)&&NATURAL.has(fg[idx(fx,fy)])&&r()<.7)fg[idx(fx,fy)]=K.moss_block}}
 // the overgrowth creeps out from every hall into the caves around it, thinning the further it gets
 function spread(U){const R=40,Vv=V(U.fl),f=UGFLAV[U.fl].k,sig={ember:K.thornbloom,bog:K.bog_lantern,frost:K.frost_lily}[f];
  for(let y=Math.max(2,U.y0-R);y<Math.min(H-2,U.y1+R);y++)for(let x=Math.max(2,U.x0-R);x<Math.min(W-2,U.x1+R);x++){const dx=x<U.x0?U.x0-x:x>U.x1?x-U.x1:0,dy=y<U.y0?U.y0-y:y>U.y1?y-U.y1:0,d=Math.max(dx,dy);if(!d||d>=R||y<surf[x]+10)continue;
   const p=Math.pow(1-d/R,1.6),i=idx(x,y);
   if(SOLID[fg[i]]){if(NATURAL.has(fg[i])&&fg[i]!==K.moss_block&&r()<p*.5&&(!fg[i-1]||!fg[i+1]||!fg[i-W]||!fg[i+W]))fg[i]=f==='frost'&&r()<.4?K.snow:K.moss_block;continue}
   if(fg[i]||lq[i])continue;if(bg[i]&&r()<p*.5)bg[i]=WID.moss_wall;
   if(NATURAL.has(fg[i+W])&&r()<p*.55){const v=r();fg[i]=v<.55?K.moss_carpet:v<.68&&sig?sig:v<.8?Vv.ember_bloom:v<.9?K.fern:Vv.spore_puff;continue}
   if(NATURAL.has(fg[i-W])&&r()<p*.4){if(r()<.6){const L=ri(1,6);let k=0;while(k<L&&!fg[i+k*W]&&!lq[i+k*W]&&!fg[i+(k+1)*W]&&!fg[i+(k+2)*W])k++;for(let j=0;j<k;j++)fg[i+j*W]=K.vine;if(k>=2&&r()<.06)fg[i+(k-1)*W]=Vv.lumi_vine}else{fg[i]=K.hanging_roots;if(r()<.4&&!fg[i+W])fg[i+W]=Vv.root_bulb}}}}
 // one Bloom Mother per world, in a pink-lit chamber beside the biggest hall
 function lair(){const big=w.under.slice().sort((p,q)=>(q.x1-q.x0)-(p.x1-p.x0))[0];if(!big)return;
  for(const s of r()<.5?[1,-1]:[-1,1]){const lx=s>0?big.x1+30:big.x0-30,ly=big.cy,LW=24,LH=12;if(lx-LW<ocean+4||lx+LW>W-ocean-4)continue;if(ly-LH<surf[lx]+20||ly+LH>LY.slate-6)continue;
   if(w.under.some(U=>U!==big&&lx-LW-4<U.x1&&lx+LW+4>U.x0&&ly-LH-4<U.y1&&ly+LH+4>U.y0))continue;
   const fl=ly+Math.floor(LH*.55),Vh=V(4);
   for(let x=lx-LW;x<=lx+LW;x++){const t=(x-lx)/LW,e=Math.sqrt(Math.max(0,1-t*t)),c=Math.round(ly-LH*Math.pow(e,.6));for(let y=c;y<fl;y++){fg[idx(x,y)]=0;lq[idx(x,y)]=0;bg[idx(x,y)]=WID.moss_wall}for(let y=fl;y<fl+4;y++){fg[idx(x,y)]=y===fl?K.moss_block:K.stone;lq[idx(x,y)]=0}
    const ci=idx(x,c-1);if(NATURAL.has(fg[ci])&&r()<.6)fg[ci]=K.moss_block}
   // the walls drip with pink vines and roots; heartblooms and small glowcaps on the floor, but the middle is left bare
   for(let x=lx-LW+1;x<lx+LW;x++){for(let y=ly-LH;y<fl;y++){const i=idx(x,y);if(fg[i])continue;if(SOLID[fg[i-W]]&&r()<.45){const L=ri(2,7);let k=0;while(k<L&&!fg[i+k*W]&&!fg[i+(k+1)*W]&&!fg[i+(k+2)*W])k++;for(let j=0;j<k;j++)fg[i+j*W]=K.vine;if(k>=2&&r()<.3)fg[i+(k-1)*W]=r()<.5?Vh.root_bulb:Vh.lumi_vine;break}}
    const i=idx(x,fl-1);if(Math.abs(x-lx)>6&&!fg[i]){const v=r();fg[i]=v<.3?K.heart_bloom:v<.55?K.moss_carpet:v<.65?Vh.spore_puff:v<.72?Vh.ember_bloom:0}}
   if(s>0)tunnel(big,{x0:lx-LW-2,cy:fl-2});else tunnel({x1:lx+LW+2,cy:fl-2},big);
   w.under.push({x0:lx-LW,y0:ly-LH-2,x1:lx+LW,y1:fl+3,cx:lx,cy:ly,traps:[],pools:[],fl:4,lair:{x:lx,y:fl,dead:0}});return}}

 function build(cx,cy,hw,RH,fl){const Vv=V(fl),FK=UGFLAV[fl].k;const x0=cx-hw,x1=cx+hw,n=x1-x0+1,C=new Int16Array(n),F=new Int16Array(n);
  for(let x=x0;x<=x1;x++){const t=(x-cx)/hw,e=Math.sqrt(Math.max(0,1-t*t));C[x-x0]=Math.round(cy-RH*(.15+.85*Math.pow(e,.5))+N.n2(x*.07,cy*.13)*3+N.n2(x*.21,9.1)*1.2);F[x-x0]=Math.round(cy+RH*.5*Math.pow(e,.3)+N.n2(x*.05,7.3)*1.2);if(F[x-x0]<=C[x-x0]+2)F[x-x0]=C[x-x0]+3}
  const Cx=x=>C[x-x0],Fx=x=>F[x-x0];
  // dry ground (narrow ridges, or wide mossy islands) between big pools
  const gaps=[],pools=[];let x=x0+9+ri(0,3);
  const dmul=FK==='bog'?.55:1,small=RH<20;
  while(x<x1-10){const isl=r()<.45,gw=isl?ri(10,20):ri(3,6);gaps.push([x,Math.min(x+gw-1,x1-2),isl]);x+=gw;const pw=small?ri(10,20):ri(18,36);if(x+pw>x1-11)break;pools.push({a:x,b:x+pw-1,dep:Math.max(3,Math.round((small?ri(5,9):ri(10,18))*dmul)),sk:.2+r()*.6,shelf:r()<.5});x+=pw}
  // each gap's floor is level; each pool's surface sits at its lower bank
  // (only heights inside the hall count: a gap's floor must never come out as 0, the top of the world)
  for(const g of gaps){let f=0;for(let k=g[0];k<=g[1];k++)if(k>=x0&&k<=x1)f=Math.max(f,Fx(k));if(!f)continue;for(let k=g[0];k<=g[1];k++)if(k>=x0&&k<=x1)F[k-x0]=f}
  for(const P of pools){P.L=Math.max(Fx(P.a-1),Fx(P.b+1))}
  let maxF=0,minC=1e9;for(let k=0;k<n;k++){maxF=Math.max(maxF,F[k]);minC=Math.min(minC,C[k])}
  // carve the hall and lay a sealed floor under it
  const pool=new Int16Array(n).fill(-1);pools.forEach((P,pi)=>{for(let k=P.a;k<=P.b;k++)pool[k-x0]=pi});
  for(let x=x0;x<=x1;x++){const c=Cx(x),pi=pool[x-x0];
   if(pi<0){const f=Fx(x);for(let y=c;y<f;y++){fg[idx(x,y)]=0;lq[idx(x,y)]=0}for(let y=f;y<=f+6;y++)if(!SOLID[fg[idx(x,y)]]){fg[idx(x,y)]=K.stone;lq[idx(x,y)]=0}}
   else{const P=pools[pi],u=(x-P.a+.5)/(P.b-P.a+1),uu=u<P.sk?u/P.sk*.5:.5+(u-P.sk)/(1-P.sk)*.5;
    // the bottom dips deepest off-centre; some pools have a shallow shelf along one side
    let d=Math.round(2+(P.dep-2)*Math.pow(Math.sin(Math.PI*uu),.55)+N.n2(x*.35,3.1)*1.3);if(P.shelf&&u<.3)d=Math.min(d,3+Math.round(N.n2(x*.5,1.7)));d=Math.max(2,d);P.d=P.d||[];P.d[x-P.a]=d;
    for(let y=c;y<P.L;y++){fg[idx(x,y)]=0;lq[idx(x,y)]=0}
    for(let y=P.L;y<P.L+d;y++){fg[idx(x,y)]=0;lq[idx(x,y)]=8}
    fg[idx(x,P.L+d)]=K.gravel;fg[idx(x,P.L+d+1)]=K.gravel;for(let y=P.L+d+2;y<=P.L+P.dep+6;y++)fg[idx(x,y)]=K.stone}}
  // the pool sides hold their water
  for(const P of pools)for(const k of[P.a-1,P.b+1])if(k>=x0&&k<=x1&&Fx(k)>cy-RH*2)for(let y=Fx(k);y<=P.L+P.dep+5;y++)if(!fg[idx(k,y)]){fg[idx(k,y)]=K.stone;lq[idx(k,y)]=0}
  // rocks rising from the deep pools: little underwater reefs and arches for fish to weave through
  for(const P of pools){if(P.dep<10||r()<.4)continue;const rx=ri(P.a+3,P.b-3),h=ri(3,Math.max(3,P.dep-4)),bt=P.L+P.d[rx-P.a];for(let k=0;k<h;k++)for(let dx=-1;dx<=1;dx++){if(k>h-2&&dx)continue;const xx=rx+dx+(k>h/2?1:0);if(xx>P.a&&xx<P.b&&lq[idx(xx,bt-1-k)])fg[idx(xx,bt-1-k)]=K.stone}}
  // a single narrow, winding way in, so the hall stays hidden
  {const s=r()<.5?-1:1;let X=s<0?x0+3:x1-3,Y=cy-RH*.3,a=s<0?Math.PI:0;const len=ri(30,52);for(let k=0;k<len;k++){for(let dy=-1;dy<=1;dy++)for(let dx=0;dx<=1;dx++){const xx=Math.round(X)+dx,yy=Math.round(Y)+dy;if(inb(xx,yy)&&fg[idx(xx,yy)]!==K.bedrock&&!lq[idx(xx,yy)])fg[idx(xx,yy)]=0}X+=Math.cos(a);Y+=Math.sin(a);a+=(r()-.5)*.5;a=s<0?Math.max(Math.PI-.7,Math.min(Math.PI+.7,a)):Math.max(-.7,Math.min(.7,a))}}
  // pillars: rising from the narrow ridges, leaning in toward the middle and spreading out toward the top
  const tops=[];
  for(const[g0,g1,isl]of gaps){if(isl||r()<.2)continue;const gc=(g0+g1)/2,f=Fx(g0);let cmin=1e9;for(let k=g0-3;k<=g1+3;k++)if(k>=x0&&k<=x1)cmin=Math.min(cmin,Cx(k));const room=f-cmin;if(room<9)continue;
   const full=r()<.35,ph=full?room+2:Math.round(room*(.35+.35*r())),lean=(Math.sign(cx-gc)||1)*(2+r()*6),wid=2+r()*3,asy=(r()-.5)*.6,hw0=(g1-g0+1)/2;
   for(let k=0;k<=ph;k++){const y=f-1-k,t=k/Math.max(1,ph),c=gc+lean*Math.pow(t,1.6),h=hw0+wid*Math.pow(t,1.8),hl=h*(1+asy),hr=h*(1-asy);
    for(let xx=Math.round(c-hl);xx<=Math.round(c+hr);xx++)if(xx>x0&&xx<x1&&!lq[idx(xx,y)])fg[idx(xx,y)]=K.stone}
   if(!full){const y=f-2-ph;const xs=[];for(let xx=x0;xx<=x1;xx++)if(!fg[idx(xx,y)]&&SOLID[fg[idx(xx,y+1)]]&&!lq[idx(xx,y)]&&Math.abs(xx-gc)<14)xs.push(xx);if(xs.length>=2)tops.push({y,xs})}}
  // moss and gravel, several blocks thick, over every surface
  const Y0=minC-5,Y1=maxF+20,inR=(x,y)=>x>=x0-5&&x<=x1+5&&y>=Y0&&y<=Y1,air=i=>!fg[i];
  const dist=new Uint8Array((x1-x0+11)*(Y1-Y0+1)),di=(x,y)=>(y-Y0)*(x1-x0+11)+(x-x0+5);
  for(let pass=1;pass<=3;pass++)for(let y=Y0+1;y<Y1;y++)for(let x=x0-4;x<=x1+4;x++){const i=idx(x,y);if(air(i)||dist[di(x,y)]||!SOLID[fg[i]]||fg[i]===K.bedrock)continue;
   let near=false;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(!inR(X,Y))continue;if(pass===1?air(idx(X,Y)):dist[di(X,Y)]===pass-1){near=true;break}}
   if(near)dist[di(x,y)]=pass}
  for(let y=Y0;y<=Y1;y++)for(let x=x0-5;x<=x1+5;x++){const d=dist[di(x,y)];if(!d)continue;const i=idx(x,y),id=fg[i];if(!(id===K.stone||id===K.dirt||id===K.gravel||id===K.granite||id===K.marble||id===K.slate||id===K.cobblestone))continue;
   const wet=lq[i+1]||lq[i-1]||lq[i-W],v=r();if(wet&&d===1){fg[i]=v<.75?K.gravel:K.moss_block;continue}
   if(d===1)fg[i]=v<.8?K.moss_block:K.gravel;else if(d===2)fg[i]=v<.65?K.moss_block:v<.9?K.gravel:id;else fg[i]=v<.45?K.moss_block:v<.6?K.gravel:id}
  // each kind of Undergrowth lines itself differently: snow and ice, mud, bare crystal rock, or sandstone
  if(FK)for(let y=Y0;y<=Y1;y++)for(let x=x0-5;x<=x1+5;x++){const i=idx(x,y),id=fg[i];if(id!==K.moss_block&&id!==K.gravel)continue;const v=r();
   if(FK==='frost')fg[i]=id===K.gravel?(v<.6?K.ice:id):(v<.4?K.snow:v<.55?K.ice:id);else if(FK==='bog')fg[i]=id===K.gravel?K.mud:(v<.3?K.mud:id);
   else if(FK==='prairie')fg[i]=id===K.gravel?(v<.45?K.dirt:v<.75?K.clay:id):(v<.22?K.clay:v<.36?K.dirt:id);
   else if(FK==='ember')fg[i]=id===K.gravel?(v<.6?K.dirt:v<.8?K.mud:id):(v<.25?K.dirt:id);}
  // giant glowcaps on the islands (and now and then on a pillar top): pale stems under wide glowing caps you can stand on
  const glowcap=(gx,gy,h,cw)=>{const thick=h>=11;for(let k=0;k<h;k++){if(fg[idx(gx,gy-k)]||(thick&&fg[idx(gx+1,gy-k)]))return}for(let k=0;k<h;k++){fg[idx(gx,gy-k)]=Vv.glowcap_stem;if(thick)fg[idx(gx+1,gy-k)]=Vv.glowcap_stem}const ty=gy-h,rows=cw>=5?4:3;
   for(let row=0;row<rows;row++){const half=row===0?cw-2:row===1&&rows===4?cw-1:cw;for(let dx=-half;dx<=half;dx++){const xx=gx+dx+(thick&&dx>0?1:0),yy=ty-rows+1+row;if(!fg[idx(xx,yy)])fg[idx(xx,yy)]=Vv.glowcap;if(thick&&dx===0&&!fg[idx(gx+1,yy)])fg[idx(gx+1,yy)]=Vv.glowcap}}
   for(let dx=-cw;dx<=cw;dx+=ri(2,4))if(r()<.6){const yy=ty+1;if(!fg[idx(gx+dx,yy)]&&r()<.5)fg[idx(gx+dx,yy)]=Vv.root_bulb}};
  const forest=[...gaps.filter(g=>g[2]).map(g=>[g[0],g[1]]),[x0+4,gaps.length?gaps[0][0]-2:x0+8],[gaps.length?gaps[gaps.length-1][1]+2:x1-8,x1-4]];
  for(const[g0,g1]of forest){let gx=g0+ri(1,3);while(gx<g1-1){const f=Fx(gx),room=f-Cx(gx);if(room>=12){const cw=ri(3,7),h=ri(Math.min(7,room-8),Math.max(7,Math.min(room-cw-4,22)));if(f-h-5>Cx(gx)+1&&pool[gx-x0]<0)glowcap(gx,f-1,h,cw);gx+=cw+ri(3,6)}else gx+=3}}
  for(const T of tops)if(r()<.3){const xx=T.xs[Math.floor(T.xs.length/2)];glowcap(xx,T.y,ri(4,7),ri(1,2))}
  // plants: vines and roots curtaining the ceiling, moss, ferns and glowing blooms on the ground
  const freeA=i=>!fg[i]&&!lq[i];
  for(let x=x0+1;x<x1;x++){const c=Cx(x);for(let y=c-4;y<=maxF+2;y++){const i=idx(x,y);if(!freeA(i))continue;
   if(SOLID[fg[i-W]]&&fg[i-W]!==K.bedrock){const v=r();if(v<.42){const L=ri(3,15);let k=0;while(k<L&&freeA(i+k*W)&&freeA(i+(k+1)*W)&&freeA(i+(k+2)*W)&&freeA(i+(k+3)*W))k++;for(let j=0;j<k;j++)fg[i+j*W]=K.vine;if(k>=3&&r()<.05)fg[i+(k-1)*W]=Vv.lumi_vine}
    else if(v<.62){const L=ri(2,8);let k=0;while(k<L&&freeA(i+k*W)&&freeA(i+(k+1)*W)&&freeA(i+(k+2)*W))k++;for(let j=0;j<k;j++)fg[i+j*W]=K.hanging_roots;if(k>=2&&r()<.35)fg[i+(k-1)*W]=Vv.root_bulb}continue}
   if(SOLID[fg[i+W]]&&!lq[i+W]&&fg[i+W]!==Vv.glowcap){const v=r();fg[i]=v<.44?K.moss_carpet:v<.52?Vv.ember_bloom:v<.6?K.fern:v<.66?Vv.spore_puff:v<.68?K.glowshroom:0}}}
  // two-block ferns here and there
  for(let x=x0+1;x<x1;x++)for(let y=minC;y<=maxF;y++){const i=idx(x,y);if(fg[i]===K.fern&&freeA(i-W)&&r()<.35){fg[i]=K.fern_low;fg[i-W]=K.fern_top}}
  // under the water: a forest of glowweed, glowing coral on the gravel, seagrass in the gaps
  for(const P of pools)for(let x=P.a;x<=P.b;x++){const d=P.d[x-P.a];let bt=P.L+d-1;while(bt>P.L&&fg[idx(x,bt)])bt--;if(fg[idx(x,bt)]||!SOLID[fg[idx(x,bt+1)]])continue;const v=r();
   const room=bt-P.L;if(v<.55&&room>=2){const h=ri(Math.max(1,Math.floor(room*.4)),Math.max(1,room-1));for(let k=0;k<h;k++)fg[idx(x,bt-k)]=Vv.glow_kelp;if(r()<.4)fg[idx(x,bt-h+1)]=Vv.glow_kelp_pods}
   else if(v<.7)fg[idx(x,bt)]=K.glow_coral;else if(v<.9)fg[idx(x,bt)]=K.seagrass}
  // lily pads on the calmer pools
  for(const P of pools)for(let x=P.a;x<=P.b;x++)if(r()<.12&&!fg[idx(x,P.L-1)]&&!fg[idx(x,P.L)])fg[idx(x,P.L)]=K.lily_pad;
  // signature growth: thornblooms, bog lanterns or frost lilies; icicles and hanging moss overhead
  {const sig={ember:K.thornbloom,bog:K.bog_lantern,frost:K.frost_lily}[FK];
   for(let x=x0+1;x<x1;x++)for(let y=minC-4;y<=maxF+2;y++){const i=idx(x,y),id=fg[i];
    if(sig&&(id===K.moss_carpet||id===0&&SOLID[fg[i+W]]&&!lq[i]&&!lq[i+W])&&r()<(id?.16:.05))fg[i]=sig;
    else if(id===K.hanging_roots&&SOLID[fg[i-W]]&&r()<.45){if(FK==='frost')fg[i]=K.icicle;else if(FK==='bog')fg[i]=K.spanish_moss}
    else if(FK==='ember'&&id===K.vine&&!fg[i+W]&&r()<.12)fg[i]=Vv.lumi_vine}
   for(const P of pools)for(let x=P.a;x<=P.b;x++){const i=idx(x,P.L);if(fg[i])continue;if(FK==='frost'&&r()<.4){fg[i]=K.ice;lq[i]=0}else if(FK==='bog'){const v=r();if(v<.3)fg[i]=K.lily_pad;else if(v<.55&&K.duckweed)fg[i]=K.duckweed}}}
  // mossy walls behind it all
  for(let y=Y0;y<=Y1;y++)for(let x=x0-5;x<=x1+5;x++){const i=idx(x,y);if(bg[i]&&(!fg[i]||dist[di(x,y)]||!SOLID[fg[i]]))bg[i]=WID.moss_wall}
  // the remains of those who came before, beside a chest: up on a pillar or two, and sometimes at the bottom of the deepest pool
  for(const T of tops.sort(()=>r()-.5).slice(0,ri(1,3))){const xs=T.xs.filter(xx=>T.xs.includes(xx+1)&&!fg[idx(xx,T.y)]&&!fg[idx(xx+1,T.y)]);if(!xs.length)continue;const xx=xs[Math.floor(r()*xs.length)];fg[idx(xx,T.y)]=K.skeletal_remains;fg[idx(xx+1,T.y)]=K.chest;fillChest(w,xx+1,T.y,'shallow',r)}
  {const P=pools.slice().sort((a,b)=>b.dep-a.dep)[0];if(P&&r()<.6){const k=P.d.indexOf(Math.max(...P.d)),xx=P.a+Math.max(0,Math.min(P.b-P.a-1,k)),yy=P.L+P.d[xx-P.a]-1;if(lq[idx(xx,yy)]&&lq[idx(xx+1,yy)]){fg[idx(xx,yy)]=K.skeletal_remains;fg[idx(xx+1,yy)]=K.chest;fillChest(w,xx+1,yy,'shallow',r)}}}
  // trap jaws lie in wait on the dry ground and pillar tops
  const spots=[];for(let x=x0+2;x<x1-1;x++)for(let y=Cx(x);y<=maxF;y++){const i=idx(x,y);if((fg[i]&&fg[i]!==K.moss_carpet)||lq[i])continue;if(fg[i+W]!==K.moss_block&&fg[i+W]!==K.gravel)continue;if(fg[i-W])continue;spots.push([x,y])}
  const traps=[],want=ri(9,15);for(const s of spots.sort(()=>r()-.5)){if(traps.length>=want)break;if(traps.some(t=>Math.abs(t[0]-s[0])<6&&Math.abs(t[1]-s[1])<4))continue;traps.push([s[0],s[1],0])}
  for(const t of traps)fg[idx(t[0],t[1])]=0;
  w.under.push({x0:x0-4,y0:Y0,x1:x1+4,y1:Y1,cx,cy,traps,fl,pools:pools.map(P=>[P.a,P.b,P.L,P.dep])})}}
// which Undergrowth (if any) holds this tile
export function ugAt(W,x,y,pad=0){for(const U of W.under||[])if(x>=U.x0-pad&&x<=U.x1+pad&&y>=U.y0-pad&&y<=U.y1+pad)return U;return null}
