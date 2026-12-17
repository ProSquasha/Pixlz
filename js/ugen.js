// Pixlz — generating the Undergrowth: a vast, hidden, overgrown hall in the stone caverns.
// Deep murky pools hold a whole underwater forest; between them, mossy islands carry giant glowcaps,
// pillars lean in toward the middle, and vines and roots curtain the ceiling. Everything glows orange.
import {BID as K,SOLID,B,WID} from './data.js';

export function genUndergrowth(o){const {w,W,H,fg,bg,lq,surf,bio,LY,r,ri,N,ocean,fillChest}=o;
 const idx=(x,y)=>y*W+x,inb=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1;
 w.under=[];
 // one chance per stretch of biome, never in the spawn biome, the desert or the ocean
 const segs=[];for(let x=ocean;x<W-ocean;){const b=bio[x];let e=x;while(e<W-ocean&&bio[e]===b)e++;segs.push([x,e,b]);x=e}
 for(const[a,b,bi]of segs){const roll=r(),RW=ri(150,220),RH=ri(30,38),pick=r(),pick2=r();
  if(bi===0||bi===3||(W/2>=a&&W/2<b)||b-a<RW+80||roll>=.5)continue;
  const hw=RW>>1,cx=Math.floor(a+hw+40+pick*(b-a-RW-80));let sTop=0;for(let x=cx-hw-8;x<=cx+hw+8;x++)sTop=Math.max(sTop,surf[x]);
  const top=sTop+44,bot=LY.slate-26;if(bot-top<RH*2+4)continue;const cy=Math.floor(top+RH+pick2*(bot-top-RH*2));
  // keep clear of chests, cabins and other built things
  let busy=false;for(let y=cy-RH-6;y<=cy+RH+22&&!busy;y++)for(let x=cx-hw-6;x<=cx+hw+6;x++){const bb=B[fg[idx(x,y)]];if(bb&&(bb.chest||bb.station||bb.door||bb.bed||bb.fence||bb.plat)){busy=true;break}}
  if(busy)continue;
  build(cx,cy,hw,RH)}

 function build(cx,cy,hw,RH){const x0=cx-hw,x1=cx+hw,n=x1-x0+1,C=new Int16Array(n),F=new Int16Array(n);
  for(let x=x0;x<=x1;x++){const t=(x-cx)/hw,e=Math.sqrt(Math.max(0,1-t*t));C[x-x0]=Math.round(cy-RH*(.15+.85*Math.pow(e,.5))+N.n2(x*.07,cy*.13)*3+N.n2(x*.21,9.1)*1.2);F[x-x0]=Math.round(cy+RH*.5*Math.pow(e,.3)+N.n2(x*.05,7.3)*1.2);if(F[x-x0]<=C[x-x0]+2)F[x-x0]=C[x-x0]+3}
  const Cx=x=>C[x-x0],Fx=x=>F[x-x0];
  // dry ground (narrow ridges, or wide mossy islands) between big pools
  const gaps=[],pools=[];let x=x0+9+ri(0,3);
  while(x<x1-10){const isl=r()<.45,gw=isl?ri(10,20):ri(3,6);gaps.push([x,x+gw-1,isl]);x+=gw;const pw=ri(18,36);if(x+pw>x1-11)break;pools.push({a:x,b:x+pw-1,dep:ri(10,18),sk:.2+r()*.6,shelf:r()<.5});x+=pw}
  // each gap's floor is level; each pool's surface sits at its lower bank
  for(const g of gaps){let f=0;for(let k=g[0];k<=g[1];k++)f=Math.max(f,Fx(k));for(let k=g[0];k<=g[1];k++)F[k-x0]=f}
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
  for(const P of pools)for(const k of[P.a-1,P.b+1])for(let y=Fx(k);y<=P.L+P.dep+5;y++)if(!fg[idx(k,y)]){fg[idx(k,y)]=K.stone;lq[idx(k,y)]=0}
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
  // giant glowcaps on the islands (and now and then on a pillar top): pale stems under wide glowing caps you can stand on
  const glowcap=(gx,gy,h,cw)=>{const thick=h>=11;for(let k=0;k<h;k++){if(fg[idx(gx,gy-k)]||(thick&&fg[idx(gx+1,gy-k)]))return}for(let k=0;k<h;k++){fg[idx(gx,gy-k)]=K.glowcap_stem;if(thick)fg[idx(gx+1,gy-k)]=K.glowcap_stem}const ty=gy-h,rows=cw>=5?4:3;
   for(let row=0;row<rows;row++){const half=row===0?cw-2:row===1&&rows===4?cw-1:cw;for(let dx=-half;dx<=half;dx++){const xx=gx+dx+(thick&&dx>0?1:0),yy=ty-rows+1+row;if(!fg[idx(xx,yy)])fg[idx(xx,yy)]=K.glowcap;if(thick&&dx===0&&!fg[idx(gx+1,yy)])fg[idx(gx+1,yy)]=K.glowcap}}
   for(let dx=-cw;dx<=cw;dx+=ri(2,4))if(r()<.6){const yy=ty+1;if(!fg[idx(gx+dx,yy)]&&r()<.5)fg[idx(gx+dx,yy)]=K.root_bulb}};
  const forest=[...gaps.filter(g=>g[2]).map(g=>[g[0],g[1]]),[x0+4,gaps.length?gaps[0][0]-2:x0+8],[gaps.length?gaps[gaps.length-1][1]+2:x1-8,x1-4]];
  for(const[g0,g1]of forest){let gx=g0+ri(1,3);while(gx<g1-1){const f=Fx(gx),room=f-Cx(gx);if(room>=12){const cw=ri(3,7),h=ri(Math.min(7,room-8),Math.max(7,Math.min(room-cw-4,22)));if(f-h-5>Cx(gx)+1&&pool[gx-x0]<0)glowcap(gx,f-1,h,cw);gx+=cw+ri(3,6)}else gx+=3}}
  for(const T of tops)if(r()<.3){const xx=T.xs[Math.floor(T.xs.length/2)];glowcap(xx,T.y,ri(4,7),ri(1,2))}
  // plants: vines and roots curtaining the ceiling, moss, ferns and glowing blooms on the ground
  const freeA=i=>!fg[i]&&!lq[i];
  for(let x=x0+1;x<x1;x++){const c=Cx(x);for(let y=c-4;y<=maxF+2;y++){const i=idx(x,y);if(!freeA(i))continue;
   if(SOLID[fg[i-W]]&&fg[i-W]!==K.bedrock){const v=r();if(v<.42){const L=ri(3,15);let k=0;while(k<L&&freeA(i+k*W)&&freeA(i+(k+1)*W)&&freeA(i+(k+2)*W)&&freeA(i+(k+3)*W))k++;for(let j=0;j<k;j++)fg[i+j*W]=K.vine;if(k>=3&&r()<.05)fg[i+(k-1)*W]=K.lumi_vine}
    else if(v<.62){const L=ri(2,8);let k=0;while(k<L&&freeA(i+k*W)&&freeA(i+(k+1)*W)&&freeA(i+(k+2)*W))k++;for(let j=0;j<k;j++)fg[i+j*W]=K.hanging_roots;if(k>=2&&r()<.35)fg[i+(k-1)*W]=K.root_bulb}continue}
   if(SOLID[fg[i+W]]&&!lq[i+W]&&fg[i+W]!==K.glowcap){const v=r();fg[i]=v<.44?K.moss_carpet:v<.52?K.ember_bloom:v<.6?K.fern:v<.66?K.spore_puff:v<.68?K.glowshroom:0}}}
  // two-block ferns here and there
  for(let x=x0+1;x<x1;x++)for(let y=minC;y<=maxF;y++){const i=idx(x,y);if(fg[i]===K.fern&&freeA(i-W)&&r()<.35){fg[i]=K.fern_low;fg[i-W]=K.fern_top}}
  // under the water: a forest of glowweed, glowing coral on the gravel, seagrass in the gaps
  for(const P of pools)for(let x=P.a;x<=P.b;x++){const d=P.d[x-P.a];let bt=P.L+d-1;while(bt>P.L&&fg[idx(x,bt)])bt--;if(fg[idx(x,bt)]||!SOLID[fg[idx(x,bt+1)]])continue;const v=r();
   const room=bt-P.L;if(v<.55&&room>=2){const h=ri(Math.max(1,Math.floor(room*.4)),Math.max(1,room-1));for(let k=0;k<h;k++)fg[idx(x,bt-k)]=K.glow_kelp;if(r()<.4)fg[idx(x,bt-h+1)]=K.glow_kelp_pods}
   else if(v<.7)fg[idx(x,bt)]=K.glow_coral;else if(v<.9)fg[idx(x,bt)]=K.seagrass}
  // lily pads on the calmer pools
  for(const P of pools)for(let x=P.a;x<=P.b;x++)if(r()<.12&&!fg[idx(x,P.L-1)]&&!fg[idx(x,P.L)])fg[idx(x,P.L)]=K.lily_pad;
  // mossy walls behind it all
  for(let y=Y0;y<=Y1;y++)for(let x=x0-5;x<=x1+5;x++){const i=idx(x,y);if(bg[i]&&(!fg[i]||dist[di(x,y)]||!SOLID[fg[i]]))bg[i]=WID.moss_wall}
  // the remains of those who came before, beside a chest: up on a pillar or two, and sometimes at the bottom of the deepest pool
  for(const T of tops.sort(()=>r()-.5).slice(0,ri(1,3))){const xs=T.xs.filter(xx=>T.xs.includes(xx+1)&&!fg[idx(xx,T.y)]&&!fg[idx(xx+1,T.y)]);if(!xs.length)continue;const xx=xs[Math.floor(r()*xs.length)];fg[idx(xx,T.y)]=K.skeletal_remains;fg[idx(xx+1,T.y)]=K.chest;fillChest(w,xx+1,T.y,'shallow',r)}
  {const P=pools.slice().sort((a,b)=>b.dep-a.dep)[0];if(P&&r()<.6){const k=P.d.indexOf(Math.max(...P.d)),xx=P.a+Math.max(0,Math.min(P.b-P.a-1,k)),yy=P.L+P.d[xx-P.a]-1;if(lq[idx(xx,yy)]&&lq[idx(xx+1,yy)]){fg[idx(xx,yy)]=K.skeletal_remains;fg[idx(xx+1,yy)]=K.chest;fillChest(w,xx+1,yy,'shallow',r)}}}
  // trap jaws lie in wait on the dry ground and pillar tops
  const spots=[];for(let x=x0+2;x<x1-1;x++)for(let y=Cx(x);y<=maxF;y++){const i=idx(x,y);if((fg[i]&&fg[i]!==K.moss_carpet)||lq[i])continue;if(fg[i+W]!==K.moss_block&&fg[i+W]!==K.gravel)continue;if(fg[i-W])continue;spots.push([x,y])}
  const traps=[],want=ri(9,15);for(const s of spots.sort(()=>r()-.5)){if(traps.length>=want)break;if(traps.some(t=>Math.abs(t[0]-s[0])<6&&Math.abs(t[1]-s[1])<4))continue;traps.push([s[0],s[1],0])}
  for(const t of traps)fg[idx(t[0],t[1])]=0;
  w.under.push({x0:x0-4,y0:Y0,x1:x1+4,y1:Y1,cx,cy,traps,pools:pools.map(P=>[P.a,P.b,P.L,P.dep])})}}
// which Undergrowth (if any) holds this tile
export function ugAt(W,x,y,pad=0){for(const U of W.under||[])if(x>=U.x0-pad&&x<=U.x1+pad&&y>=U.y0-pad&&y<=U.y1+pad)return U;return null}
