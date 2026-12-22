// Pixlz — procedural pixel textures (block atlas, wall atlas, item icons)
import {B,BID,WL,IT,TS} from './data.js';
import {mulberry32,shade} from './util.js';
export const VAR=4,AC=32;
export let atlas=null,wallAtlas=null;
const cellXY=i=>[(i%AC)*TS,Math.floor(i/AC)*TS];
export const atlasXY=(id,v)=>cellXY(id*VAR+v);

function g8(fn){const g=new Array(64);for(let y=0;y<8;y++)for(let x=0;x<8;x++)g[y*8+x]=fn(x,y);return g}
const pick=(r,c)=>{const v=r();return v<.5?c[0]:v<.75?c[1]:c[2]};
const ST={
 noise:(c,r)=>g8(()=>pick(r,c)),
 cblock:(c,r)=>g8((x,y)=>{const v=r();return (x+y*3)%5===0?shade(c[1],.8):v<.25?c[2]:v<.55?c[1]:c[0]}),
 stone:(c,r)=>{const g=g8(()=>pick(r,c));const n=1+(r()*2|0);for(let k=0;k<n;k++){let x=r()*8|0,y=r()*8|0;for(let s=0;s<3;s++){g[y*8+x]=shade(c[1],.82);x=(x+(r()<.5?1:0))&7;y=(y+(r()<.5?1:-1)+8)&7}}return g},
 cobble:(c,r)=>{const pts=[];for(let i=0;i<5;i++)pts.push([r()*8,r()*8,r()<.5?c[0]:c[2]]);return g8((x,y)=>{let d1=99,d2=99,col=c[0];for(const[px,py,pc]of pts)for(const ox of[-8,0,8])for(const oy of[-8,0,8]){const d=Math.hypot(x+.5-px-ox,y+.5-py-oy);if(d<d1){d2=d1;d1=d;col=pc}else if(d<d2)d2=d}return d2-d1<.9?c[1]:col})},
 gravel:(c,r)=>g8(()=>{const v=r();return v<.3?c[0]:v<.55?c[1]:v<.8?c[2]:shade(c[0],.7)}),
 grass:(c,r)=>{const h=[];for(let x=0;x<8;x++)h.push(2+(r()<.5?1:0));return g8((x,y)=>y<h[x]?(r()<.6?c[3]:c[4]):pick(r,c))},
 strata:(c,r)=>g8((x,y)=>{const b=[c[0],c[2],c[0],c[1]][(y>>1)&3];return r()<.15?pick(r,c):b}),
 marble:(c,r)=>{const g=g8(()=>r()<.7?c[0]:c[2]);let x=r()*8|0;for(let y=0;y<8;y++){g[y*8+x]=c[1];x=(x+(r()<.5?1:7))&7}return g},
 moss:(c,r)=>{const g=ST.stone(c,r);for(let y=0;y<3;y++)for(let x=0;x<8;x++)if(r()<(.8-y*.3))g[y*8+x]=r()<.5?c[2]:shade(c[2],.8);return g},
 basalt:(c,r)=>g8((x,y)=>(x===((y>>2)&1?2:6)||x===((y>>2)&1?6:2)&&y%4===0)?c[1]:r()<.12?c[2]:c[0]),
 obsidian:(c,r)=>g8(()=>{const v=r();return v<.6?c[0]:v<.94?c[1]:c[2]}),
 cloud:(c,r)=>g8((x,y)=>{const v=r();return v<.5?c[0]:v<.8?c[2]:c[1]}),
 ice:(c,r)=>g8((x,y)=>((x+y)%5===0&&r()<.8)?c[2]:(x===0||y===7)?c[1]:c[0]),
 farmland:(c,r)=>g8((x,y)=>y<2?((x+y)%2?c[1]:c[0]):(y%3===2?c[1]:(r()<.3?c[2]:c[0]))),
 plankx:(o,r)=>{const t=o[0],c=o.slice(1);
  if(t==='birch'){const off=[r()*8|0,r()*8|0];return g8((x,y)=>{const b=y>>2;if(y%4===3)return c[1];if(x===off[b])return c[1];if(r()<.07)return c[3];return r()<.12?c[2]:c[0]})}
  if(t==='pine'){const off=[r()*8|0,r()*8|0,r()*8|0],kx=1+(r()*5|0),ky=r()<.5?0:3;return g8((x,y)=>{const b=Math.floor(y/3);if(y%3===2)return c[1];if(x===off[b%3])return c[1];if(y===ky&&x===kx)return c[3];if(y===ky&&(x===kx-1||x===kx+1))return c[1];return x%2&&r()<.25?c[2]:c[0]})}
  if(t==='palm'){const off=[r()*8|0,r()*8|0,r()*8|0];return g8((x,y)=>{const b=Math.floor(x/3);if(x%3===2)return c[1];if(y===off[b%3])return c[3];return y%2?c[0]:(r()<.5?c[2]:c[0])})}
  return g8((x,y)=>{const bx=x>>2,by=y>>2,hz=(bx+by)%2===0,lx=x&3,ly=y&3;if((hz&&ly===3)||(!hz&&lx===3))return c[1];return (hz?lx:ly)%2?c[0]:(r()<.4?c[2]:c[0])})},
 rawblock:(c,r)=>g8((x,y)=>{const n=Math.sin(x*1.9+y*2.7+c[0].length)+Math.sin(x*3.1-y*1.4);return n>1.15?c[2]:n<-.95?c[1]:(r()<.14?c[1]:r()<.08?c[2]:c[0])}),
 metal:(c,r)=>g8((x,y)=>(x===0||y===0)?c[2]:(x===7||y===7)?c[1]:(r()<.1?c[2]:c[0])),
 log:(c,r)=>{const p=[c[1],c[0],c[0],c[2],c[0],c[1],c[0],c[2]];return g8((x,y)=>r()<.08?c[1]:p[x])},
 leaf:(c,r)=>g8(()=>r()<.2?null:pick(r,c)),
 fruitleaf:(c,r)=>{const L=c.slice(0,3);return g8((x,y)=>((x*5+y*3)%19===0&&r()<.55)?c[3]:(r()<.2?null:pick(r,L)))},
 plank:(c,r)=>{const off=[r()*8|0,r()*8|0,r()*8|0];return g8((x,y)=>{const b=Math.floor(y/3);if(y%3===2)return c[1];if(x===off[b%3])return c[1];return r()<.15?c[2]:c[0]})},
 brick:(c,r)=>g8((x,y)=>{if(y%4===3)return c[1];const o=((y>>2)&1)?1:5;if(x===o)return c[1];return r()<.2?c[2]:c[0]}),
 cactus:(c,r)=>g8((x,y)=>(x===0||x===7)?((y%3===0)?c[2]:null):(x===2||x===5)?c[1]:c[0]),
};
function host(k,r){const b=B[BID[k]];return ST[b.tx[0]](b.tx.slice(1),r)}
ST.ore=(c,r)=>{const g=host(c[0],r);const n=2+(r()*2|0);for(let k=0;k<n;k++){const cx=r()*7|0,cy=r()*7|0;const cells=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2]];const m=3+(r()*3|0);for(let i=0;i<m;i++){const[dx,dy]=cells[i];const x=(cx+dx)&7,y=(cy+dy)&7;g[y*8+x]=i===0?c[2]:c[1]}}return g};
ST.gemore=(c,r)=>{const g=host(c[0],r);const n=1+(r()*2|0);for(let k=0;k<n;k++){const cx=1+(r()*5|0),cy=1+(r()*5|0);for(const[dx,dy]of[[0,-1],[-1,0],[1,0],[0,1]])g[(cy+dy)*8+cx+dx]=c[1];g[cy*8+cx]=c[2]}return g};

function drawGrid(ctx,ox,oy,g,alpha){for(let i=0;i<64;i++){const c=g[i];if(!c)continue;ctx.fillStyle=c;ctx.fillRect(ox+(i&7)*2,oy+(i>>3)*2,2,2)}}
function px(ctx,ox,oy,c,x,y,w=1,h=1){ctx.fillStyle=c;ctx.fillRect(ox+x,oy+y,w,h)}
// nodding wild onion: grass-like hollow leaves, one tall scape with a loose globe of purple bells
const WILD_ONION=[
"......c.c.......",
".....cbwbc......",
"....bcbcbcb.....",
"....abcbcba.....",
"....babab.a.....",
"....a.aba.a.....",
"...b...s...b....",
"...a...s...a....",
".G.....s.....G..",
"..G...Gs....G...",
"..G..G.s...G..G.",
"...GG..sG..G.G..",
"...GG.GsG.G.G...",
"....GgGsgGG.G...",
"....gGlsgGg.....",
"....gglgggg.....",
];
// wild carrot (Queen Anne's lace): domed lacy umbel of little white clusters, dark centre floret, rays, ferny leaves
const WILD_CARROT=[
"................",
"....cbc.cbc.....",
"..bcbcbcbcbcbc..",
".cbcbcbcdcbcbcb.",
".abab.abab.abab.",
"..a.r..aba..r.a.",
"....r.r.r.r.r...",
".....r.rrr.r....",
"......r.s.r.....",
".......s........",
"..l....s....l...",
".l.G...s...G.l..",
"..lGl..s..lGl...",
".l.G.G.s.G.G.l..",
"...GlG.s.GlG....",
"....GGgsgGG.....",
];
// detailed 16px sprites
const DET={
// the Undergrowth Barrier: a dense knot of thick roots with glowing strands (o[0]=1: withered, grey and dull)
broots:(c,o,x,y,r)=>{const dead=o[0]===1,D=dead?['#3e3a34','#524c44','#2c2a26','#6a6458']:['#3a2416','#5a3a22','#26180e','#7a5232'];c.fillStyle=D[2];c.fillRect(x,y,16,16);
 for(let k=0;k<5;k++){const yy=Math.floor(r()*14),th=2+Math.floor(r()*2),ph=r()*6;for(let i=0;i<16;i++){const dy=Math.round(Math.sin(i*.55+ph)*1.4);px(c,x,y,D[k%2],i,Math.max(0,Math.min(15,yy+dy)),1,th);px(c,x,y,D[3],i,Math.max(0,Math.min(15,yy+dy)),1,1)}}
 const sc=o[1]||'#ffb04a',hl=(()=>{const n=parseInt(sc.slice(1),16),m=v=>Math.min(255,Math.round(v+(255-v)*.6));return`rgb(${m(n>>16)},${m(n>>8&255)},${m(n&255)})`})();
 for(let k=0;k<3;k++){const yy=Math.floor(r()*15),ph=r()*6,len=5+Math.floor(r()*8),x0=Math.floor(r()*(16-len));for(let i=0;i<len;i++){const dy=Math.round(Math.sin((x0+i)*.7+ph));px(c,x,y,dead?'#7a766c':sc,x0+i,Math.max(0,Math.min(15,yy+dy)),1,1)}if(!dead)px(c,x,y,hl,x0+Math.floor(len/2),Math.max(0,Math.min(15,yy)),1,1)}},
 glass:(c,o,x,y)=>{c.fillStyle='rgba(190,230,245,.28)';c.fillRect(x,y,16,16);c.fillStyle='rgba(230,248,255,.85)';c.fillRect(x,y,16,1);c.fillRect(x,y,1,16);c.fillStyle='rgba(120,160,180,.8)';c.fillRect(x,y+15,16,1);c.fillRect(x+15,y,1,16);c.fillStyle='rgba(255,255,255,.7)';c.fillRect(x+4,y+3,1,4);c.fillRect(x+5,y+3,1,2)},
 tallgrass:(c,o,x,y,r)=>{for(let i=0;i<5;i++){const bx=1+i*3+(r()*2|0),h=6+(r()*7|0);px(c,x,y,i%2?o[1]:o[0],bx,16-h,1,h);px(c,x,y,o[0],bx+1,16-h+2,1,h-2)}},
 flower:(c,o,x,y)=>{px(c,x,y,'#3f8a2c',7,8,2,8);px(c,x,y,'#3f8a2c',9,11,2,1);px(c,x,y,o[0],5,3,6,5);px(c,x,y,shade(o[0],1.3),6,4,2,2);px(c,x,y,'#f6e27a',7,5,2,2)},
 mushroom:(c,o,x,y)=>{px(c,x,y,'#efe6d6',6,9,4,7);px(c,x,y,o[0],3,5,10,5);px(c,x,y,shade(o[0],1.3),4,4,8,1);px(c,x,y,'#fff',5,6,2,1);px(c,x,y,'#fff',10,7,1,1)},
 bush:(c,o,x,y)=>{c.fillStyle=o[0];c.beginPath();c.arc(x+8,y+11,6,0,7);c.arc(x+4,y+12,4,0,7);c.arc(x+12,y+12,4,0,7);c.fill();for(const[a,b]of[[5,9],[10,10],[8,13],[12,13],[3,12]])px(c,x,y,o[1],a,b,2,2)},
 deadbush:(c,o,x,y)=>{c.strokeStyle=o[0];c.lineWidth=1;c.beginPath();c.moveTo(x+8,y+16);c.lineTo(x+8,y+8);c.lineTo(x+4,y+4);c.moveTo(x+8,y+10);c.lineTo(x+12,y+5);c.moveTo(x+8,y+12);c.lineTo(x+3,y+9);c.stroke()},
 vine:(c,o,x,y,r)=>{for(const vx of[4,11]){for(let vy=0;vy<16;vy++)px(c,x,y,vy%5===0?o[1]:o[0],vx+(vy%6<3?0:1),vy,1,1);px(c,x,y,o[1],vx-1,6,2,2)}},
 torch:(c,o,x,y)=>{const b=o[0]==='blue',f=o[0]==='flame';px(c,x,y,'#7a5230',7,7,2,9);if(f){px(c,x,y,'#5a3a20',6,7,4,1);px(c,x,y,'#ff6a1a',5,2,6,5);px(c,x,y,'#ffa030',6,3,4,4);px(c,x,y,'#fff2a0',7,4,2,2);px(c,x,y,'#ff4a10',7,0,2,2);px(c,x,y,'#ff8a2a',6,1,1,1);px(c,x,y,'#ff8a2a',9,1,1,1);return}
  px(c,x,y,b?'#3a8af0':'#ffb02a',6,3,4,4);px(c,x,y,b?'#d8f0ff':'#fff2a0',7,4,2,2);px(c,x,y,b?'#2a5ae0':'#ff6a1a',7,2,2,1)},
 lantern:(c,o,x,y)=>{px(c,x,y,'#2e2e32',7,0,2,3);px(c,x,y,'#3a3a40',4,3,8,2);px(c,x,y,'#ffd27a',5,5,6,7);px(c,x,y,'#fff6c8',6,6,4,4);px(c,x,y,'#3a3a40',4,12,8,2);px(c,x,y,'#3a3a40',4,5,1,7);px(c,x,y,'#3a3a40',11,5,1,7)},
 crystal:(c,o,x,y)=>{px(c,x,y,'#4a4a52',3,13,10,3);c.fillStyle=o[0];c.beginPath();c.moveTo(x+8,y+1);c.lineTo(x+12,y+7);c.lineTo(x+8,y+13);c.lineTo(x+4,y+7);c.fill();px(c,x,y,'#f4e8ff',7,4,2,4)},
 workbench:(c,o,x,y)=>{px(c,x,y,'#8a6236',0,6,16,3);px(c,x,y,'#b0804a',0,5,16,2);px(c,x,y,'#6a4a28',1,9,2,7);px(c,x,y,'#6a4a28',13,9,2,7);px(c,x,y,'#8a8f93',3,2,4,3);px(c,x,y,'#5a3a22',9,1,1,4);px(c,x,y,'#a8aeb6',8,1,3,1)},
 furnace:(c,o,x,y)=>{px(c,x,y,'#6a6d71',1,2,14,14);px(c,x,y,'#8a8d91',1,2,14,2);px(c,x,y,'#2a2a2e',4,7,8,6);px(c,x,y,'#3a3634',5,11,6,2);px(c,x,y,'#4a4440',6,12,2,1);for(const a of[[2,5],[9,4],[12,8],[3,13]])px(c,x,y,'#55585c',a[0],a[1],2,1)},
 anvil:(c,o,x,y)=>{px(c,x,y,'#4a4e54',1,6,14,3);px(c,x,y,'#6a6e74',1,5,14,1);px(c,x,y,'#3a3e44',0,6,2,2);px(c,x,y,'#3a3e44',6,9,4,4);px(c,x,y,'#4a4e54',3,13,10,3)},
 forge:(c,o,x,y)=>{px(c,x,y,'#3a3236',1,4,14,12);px(c,x,y,'#5a4a46',0,2,16,3);px(c,x,y,'#1a1416',3,7,10,6);px(c,x,y,'#3a2e2a',4,11,8,2);px(c,x,y,'#4a3a34',6,12,3,1);px(c,x,y,'#7a8696',12,0,2,3)},
 altar:(c,o,x,y)=>{px(c,x,y,'#3a3a52',2,10,12,6);px(c,x,y,'#5a5a7a',1,9,14,2);px(c,x,y,'#ffe070',7,2,2,6);px(c,x,y,'#ffe070',5,4,6,2);px(c,x,y,'#fffbe0',7,4,2,2);px(c,x,y,'#9aeeff',3,11,2,2);px(c,x,y,'#9aeeff',11,11,2,2)},
 chest:(c,o,x,y)=>{px(c,x,y,'#8a5a2a',1,5,14,11);px(c,x,y,'#a86e36',1,5,14,4);px(c,x,y,'#5a3a1a',1,9,14,1);px(c,x,y,'#c8a040',7,8,2,3);px(c,x,y,'#5a3a1a',1,5,1,11);px(c,x,y,'#5a3a1a',14,5,1,11)},
 bed:(c,o,x,y)=>{px(c,x,y,'#6a4a28',0,8,2,8);px(c,x,y,'#6a4a28',14,11,2,5);px(c,x,y,'#c84a4a',2,10,14,4);px(c,x,y,'#efe6d6',2,8,5,3);px(c,x,y,'#8a6236',0,14,16,2)},
 door:(c,o,x,y)=>{const a=o[0]||'#b0804a',d=o[1]||'#8a6236';px(c,x,y,d,3,0,10,16);px(c,x,y,a,4,0,8,16);px(c,x,y,d,4,5,8,1);px(c,x,y,d,4,11,8,1);px(c,x,y,'#c8a040',10,7,1,2)},
 door_open:(c,o,x,y)=>{const a=o[0]||'#b0804a',d=o[1]||'#8a6236';px(c,x,y,d,2,0,3,16);px(c,x,y,a,2,0,2,16)},
 fence:(c,o,x,y,r,v)=>{const[a,d,l]=o;if(v&1){px(c,x,y,d,0,4,7,3);px(c,x,y,a,0,4,7,2);px(c,x,y,d,0,11,7,3);px(c,x,y,a,0,11,7,2)}if(v&2){px(c,x,y,d,9,4,7,3);px(c,x,y,a,9,4,7,2);px(c,x,y,d,9,11,7,3);px(c,x,y,a,9,11,7,2)}
  px(c,x,y,d,5,0,6,16);px(c,x,y,a,6,0,4,16);px(c,x,y,l,6,0,1,16)},
 prairiegrass:(c,o,x,y,r)=>{const cols=['#c8c878','#b0b85e','#d8cc8a','#9aa852'];for(let i=0;i<7;i++){const bx=i*2+(r()*2|0),h=10+(r()*6|0),lean=r()<.5?-1:1;for(let k=0;k<h;k++)px(c,x,y,cols[(i+k)%4<2?0:i%4],bx+(k>h*.6?lean:0),16-k-1,1,1);if(r()<.5)px(c,x,y,'#e2d49a',bx+lean,16-h-1,1,2)}},
 hemp:(c,o,x,y)=>{const wild=o[0]==='w',st=wild?3:o[0],S='#4a7a2a',G='#4f9a34',L='#78c050',D='#36702a';
  const put=(X,Y,col)=>{X=Math.round(X);Y=Math.round(Y);if(X>=0&&X<16&&Y>=0&&Y<16)px(c,x,y,col,X,Y)};
  // a palm-shaped leaf: long middle leaflet, shorter ones fanning out to the sides
  const fan=(cx,cy,sz)=>{const LF=[[-2.75,.5],[-2.25,.8],[-1.85,1],[-1.57,1.15],[-1.29,1],[-.89,.8],[-.39,.5]];for(const[a,f]of LF){const n=Math.max(1,Math.round(sz*f));for(let k=1;k<=n;k++){put(cx+Math.cos(a)*k,cy+Math.sin(a)*k,k===n?L:G);if(k>1&&k<n&&n>2)put(cx+Math.cos(a)*k+Math.cos(a+1.57)*.8,cy+Math.sin(a)*k+Math.sin(a+1.57)*.8,D)}}};
  const H=[4,8,12,15][st];px(c,x,y,S,8,16-H,1,H);
  if(st===0){fan(8,13,2);return}
  const tiers=st===1?[[11,-1,2.4]]:st===2?[[13,1,3.2],[9,-1,3]]:[[13,1,3.6],[10,-1,3.6],[7,1,3]];
  for(const[ty,sd,sz]of tiers){px(c,x,y,S,sd>0?9:6,ty,2,1);fan(8+sd*3.5,ty,sz)}
  fan(8,16-H+3,st>1?3:2.2);if(st===3){px(c,x,y,L,7,16-H,3,3);px(c,x,y,'#b8d070',8,16-H,1,2);px(c,x,y,'#d8c870',7,16-H+1,1,1)}},
 dock:(c,o,x,y)=>{const[a,d,l]=o;px(c,x,y,d,2,6,3,10);px(c,x,y,d,11,6,3,10);px(c,x,y,shade(d,.8),3,6,1,10);px(c,x,y,shade(d,.8),12,6,1,10);px(c,x,y,a,0,0,16,6);px(c,x,y,l,0,0,16,1);px(c,x,y,d,0,5,16,1);px(c,x,y,d,5,0,1,5);px(c,x,y,d,11,0,1,5);px(c,x,y,shade(d,.85),2,2,1,1);px(c,x,y,shade(d,.85),13,3,1,1)},
 skychest:(c,o,x,y)=>{const L=o[0];px(c,x,y,'#7e8eb0',1,4,14,12);px(c,x,y,'#b4c2e0',2,5,12,10);px(c,x,y,'#d4def4',2,5,12,3);px(c,x,y,'#7e8eb0',1,9,14,1);px(c,x,y,'#e0b040',1,4,1,12);px(c,x,y,'#e0b040',14,4,1,12);px(c,x,y,'#e0b040',1,4,14,1);px(c,x,y,'#e0b040',1,15,14,1);
  px(c,x,y,'#8e9ec0',5,11,6,1);px(c,x,y,'#8e9ec0',4,12,1,1);px(c,x,y,'#8e9ec0',11,12,1,1);px(c,x,y,'#5a4a20',6,8,4,4);px(c,x,y,'#ffe070',7,9,2,2);if(L){px(c,x,y,'#5a6680',6,6,4,2);px(c,x,y,'#5a6680',6,6,1,3);px(c,x,y,'#5a6680',9,6,1,3);px(c,x,y,'#2a2018',7,10,2,1)}else px(c,x,y,'#fff6c0',7,9,1,1)},
 warppillar:(c,o,x,y)=>{const top=o[0]==='t',lit=o[1],en=lit?'#ffe070':'#7e8eb0',en2=lit?'#fff6c0':'#8e9ec0';
  if(top){px(c,x,y,'#7e8eb0',1,1,14,4);px(c,x,y,'#c4d0ec',2,1,12,3);px(c,x,y,'#d4def4',1,1,14,1);px(c,x,y,'#7e8eb0',3,5,10,2);px(c,x,y,'#b4c2e0',4,5,8,1);px(c,x,y,'#9aaacc',4,7,8,9);px(c,x,y,'#c4d0ec',5,7,6,9);px(c,x,y,'#d4def4',5,7,1,9);
   px(c,x,y,lit?'#ffe070':'#6a7aa0',7,2,2,2);if(lit)px(c,x,y,'#fffbe0',7,2,1,1);for(let i=0;i<4;i++){px(c,x,y,en,7-(i%2),8+i*2,1,1);px(c,x,y,en,8+(i%2),8+i*2,1,1)}px(c,x,y,en2,7,15,2,1)}
  else{px(c,x,y,'#9aaacc',4,0,8,11);px(c,x,y,'#c4d0ec',5,0,6,11);px(c,x,y,'#d4def4',5,0,1,11);px(c,x,y,'#7e8eb0',3,11,10,2);px(c,x,y,'#b4c2e0',4,11,8,1);px(c,x,y,'#7e8eb0',1,13,14,3);px(c,x,y,'#c4d0ec',2,13,12,2);px(c,x,y,'#d4def4',1,13,14,1);
   for(let i=0;i<5;i++){px(c,x,y,en,7-(i%2),i*2,1,1);px(c,x,y,en,8+(i%2),i*2,1,1)}px(c,x,y,en,6,5,4,1);px(c,x,y,en2,7,4,2,3);px(c,x,y,en,4,14,1,1);px(c,x,y,en,11,14,1,1);px(c,x,y,en,7,14,2,1)}},
 fern:(c,o,x,y,r)=>{for(const[bx,dir,h]of[[8,0,13],[5,-1,10],[11,1,10],[3,-1,7],[13,1,7]]){for(let k=0;k<h;k++){const X=bx+Math.round(dir*k*.45),Y=15-k;px(c,x,y,o[0],X,Y,1,1);if(k%2&&k>2){px(c,x,y,o[1],X+(dir||1),Y,1,1);px(c,x,y,o[1],X-(dir||1),Y+1,1,1)}}}},
 lily:(c,o,x,y,r)=>{px(c,x,y,'#3a8a3a',2,3,12,2);px(c,x,y,'#4ea24a',3,2,10,1);px(c,x,y,'#2a6a2a',3,5,10,1);px(c,x,y,'#1e4e22',8,3,1,2);if(r()<.45){px(c,x,y,'#f0a0c8',6,0,3,2);px(c,x,y,'#fff0f6',7,0,1,1)}},
 mosscarpet:(c,o,x,y,r)=>{for(let i=0;i<16;i++){const h=1+(r()*3|0);px(c,x,y,i%3?'#4e8a3a':'#3e7430',i,16-h,1,h);if(r()<.18)px(c,x,y,'#7ab85a',i,15-h,1,1)}},
 timber:(c,o,x,y)=>{px(c,x,y,'#6e4a2a',5,0,6,16);px(c,x,y,'#8a6038',6,0,3,16);px(c,x,y,'#523620',10,0,1,16);for(const k of[3,9,14])px(c,x,y,'#5a3c22',6,k,4,1);px(c,x,y,'#3a3a40',5,2,6,1);px(c,x,y,'#3a3a40',5,12,6,1)},
 rail:(c,o,x,y)=>{px(c,x,y,'#5a3c22',1,13,3,3);px(c,x,y,'#5a3c22',7,13,3,3);px(c,x,y,'#5a3c22',13,13,3,3);px(c,x,y,'#6a6e76',0,12,16,1);px(c,x,y,'#8a5a3a',0,13,16,1)},
 minecart:(c,o,x,y)=>{px(c,x,y,'#4a4e56',1,6,14,7);px(c,x,y,'#6a6e76',1,6,14,2);px(c,x,y,'#3a3e46',2,8,12,4);px(c,x,y,'#8a5a3a',2,9,1,3);px(c,x,y,'#8a5a3a',13,9,1,3);
  px(c,x,y,'#2a2a2e',3,3,10,4);for(const[a,b,cc]of[[4,3,'#d27d46'],[7,2,'#262626'],[10,3,'#b98c6c'],[6,4,'#4a4a4a']])px(c,x,y,cc,a,b,3,2);px(c,x,y,'#1e1e22',3,13,3,3);px(c,x,y,'#1e1e22',10,13,3,3);px(c,x,y,'#6a6e76',4,14,1,1);px(c,x,y,'#6a6e76',11,14,1,1)},
 cobweb:(c,o,x,y)=>{const w='rgba(235,235,240,.75)';for(let k=0;k<16;k++){px(c,x,y,w,k,k,1,1);px(c,x,y,w,15-k,k,1,1)}px(c,x,y,w,0,7,16,1);px(c,x,y,w,7,0,1,16);for(const r of[3,6])for(let k=-r;k<=r;k++){px(c,x,y,w,7+k,7-r+Math.abs(k)*.5|0,1,1);px(c,x,y,w,7+k,7+r-Math.abs(k)*.5|0,1,1)}},
 gcstem:(c,o,x,y)=>{px(c,x,y,'#b8b0a0',3,0,10,16);px(c,x,y,'#d8d0bc',4,0,3,16);px(c,x,y,'#8e8676',11,0,2,16);for(let k=0;k<16;k+=3)px(c,x,y,'#a49c8a',7+((k*5)%4),k,1,2);px(c,x,y,'#ff9a3a',8,5,1,1);px(c,x,y,'#ff9a3a',5,12,1,1)},
 gcap:(c,o,x,y)=>{px(c,x,y,'#3e2a52',0,0,16,16);px(c,x,y,'#563a6e',0,0,16,9);px(c,x,y,'#6c4a88',0,0,16,3);
  for(const[a,b,s]of[[2,2,3],[9,1,2],[12,5,3],[5,6,2],[1,9,2],[10,10,2]]){px(c,x,y,'#c0601a',a,b,s,s);px(c,x,y,'#ff9a3a',a,b,s-1||1,s-1||1)}
  for(let k=0;k<16;k+=2)px(c,x,y,'#ffb050',k,13+(k%4?0:1),1,3-(k%4?0:1));px(c,x,y,'#2a1c3a',0,12,16,1)},
 roots:(c,o,x,y)=>{const bulb=o[0]===1;for(const[rx,ph]of[[3,0],[8,2],[12,1]]){for(let k=0;k<(bulb?11:16);k++)px(c,x,y,k%5===ph?'#6e4a3a':'#8a6048',rx+((k+ph)%7<3?0:1),k,1,1)}px(c,x,y,'#5a3a2e',6,3,3,1);px(c,x,y,'#5a3a2e',10,8,2,1);
  if(bulb){px(c,x,y,'#c0601a',4,10,8,6);px(c,x,y,'#ff9a3a',5,10,6,5);px(c,x,y,'#ffd070',6,11,3,2);px(c,x,y,'#fff2c0',7,11,1,1)}},
 sporepuff:(c,o,x,y)=>{px(c,x,y,'#4a6a3a',7,11,2,5);px(c,x,y,'#4a6a3a',3,13,2,3);px(c,x,y,'#4a6a3a',11,12,2,4);
  for(const[a,b,s]of[[5,4,6],[1,8,4],[10,7,5]]){px(c,x,y,'#c06a2a',a,b,s,s);px(c,x,y,'#ffb060',a,b,s-1,s-1);px(c,x,y,'#ffe0a0',a+1,b+1,2,2)}},
 glowcoral:(c,o,x,y)=>{px(c,x,y,'#1e6a5e',6,10,4,6);for(const[a,b,h]of[[2,4,10],[6,1,10],[10,3,11],[13,6,8]]){px(c,x,y,'#2a8a7a',a,b,2,h);px(c,x,y,'#4ad8c0',a,b,2,2);px(c,x,y,'#c0fff0',a,b,1,1)}px(c,x,y,'#2a8a7a',3,9,9,2)},
 lumivine:(c,o,x,y)=>{for(const vx of[5,10]){for(let vy=0;vy<9;vy++)px(c,x,y,vy%4===0?'#227e26':'#2f9a30',vx+(vy%6<3?0:1),vy,1,1)}px(c,x,y,'#3e7a2a',6,8,4,2);
  px(c,x,y,'#c0601a',5,9,6,6);px(c,x,y,'#ff9a30',5,10,6,4);px(c,x,y,'#ff9a30',6,9,4,6);px(c,x,y,'#ffd070',6,10,3,3);px(c,x,y,'#fff2c0',7,10,1,1)},
 glowkelp:(c,o,x,y)=>{const pods=o[0]===1,st='#3e6a2a',lf='#4e8a34',dk='#2e4e1e';
  for(const[bx,ph]of[[5,0],[10,3]]){for(let k=0;k<16;k++){const X=bx+(((k+ph)>>2)%2?1:0);px(c,x,y,st,X,15-k,1,1);if((k+ph)%5===0){px(c,x,y,lf,X+1,15-k,3,1);px(c,x,y,dk,X+1,14-k,2,1)}if((k+ph)%5===2){px(c,x,y,lf,X-3,15-k,3,1);px(c,x,y,dk,X-2,14-k,2,1)}if(!pods&&(k+ph)%7===3)px(c,x,y,'#ff9a30',X,14-k,1,1)}}
  if(pods){for(const[a,b]of[[3,2],[8,1],[11,5],[5,7],[9,10],[2,11]]){px(c,x,y,'#b0541a',a,b,3,3);px(c,x,y,'#ff9a30',a,b,2,2);px(c,x,y,'#ffe08a',a,b,1,1)}}},
 gkelp:(c,o,x,y)=>{const top=o[0]===1,st='#6e9a30',hi='#9ccc48',dk='#4a6e22',bl='#b4dc58';
  for(let k=0;k<16;k++){const X=6+((k>>2)%2);px(c,x,y,st,X,k,3,1);px(c,x,y,hi,X,k,1,1)}
  for(const[Y,s]of[[1,1],[5,-1],[9,1],[13,-1]]){if(top&&Y<5)continue;const X=s>0?9:1;px(c,x,y,dk,X,Y+1,6,2);px(c,x,y,bl,X,Y,6,1);px(c,x,y,hi,s>0?X+5:X,Y-1,1,2)}
  if(top){px(c,x,y,bl,5,0,6,2);px(c,x,y,dk,6,2,4,1);px(c,x,y,hi,3,1,2,3);px(c,x,y,hi,11,1,2,3)}},
 gkelp2:(c,o,x,y)=>{const L=o[0]==='l',top=o[1]===1,st='#5e8a2a',hi='#9ccc48',dk='#3e5e1c',bl='#b4dc58';
  for(let k=0;k<16;k++){const w=((k>>2)%2);if(L){px(c,x,y,dk,12-w,k,4+w,1);px(c,x,y,st,13-w,k,3+w,1);px(c,x,y,hi,13-w,k,1,1)}else{px(c,x,y,st,0,k,4-w,1);px(c,x,y,dk,3-w,k,1,1)}}
  for(const[Y,lf]of L?[[2,1],[7,1],[12,1]]:[[4,0],[9,0],[14,0]]){if(top&&Y<6)continue;if(L){px(c,x,y,dk,4,Y+1,8,2);px(c,x,y,bl,4,Y,8,1);px(c,x,y,hi,4,Y-1,1,2)}else{px(c,x,y,dk,4,Y+1,8,2);px(c,x,y,bl,4,Y,8,1);px(c,x,y,hi,11,Y-1,1,2)}}
  if(top){px(c,x,y,bl,L?10:0,0,6,2);px(c,x,y,hi,L?12:2,2,2,2)}},
 kseed:(c,o,x,y)=>{px(c,x,y,'#5e8a2a',7,6,2,8);px(c,x,y,'#9ccc48',7,6,1,8);px(c,x,y,'#7aa23a',4,4,4,2);px(c,x,y,'#7aa23a',9,7,4,2);px(c,x,y,'#a8601e',5,12,6,4);px(c,x,y,'#d88a2a',6,12,4,3);px(c,x,y,'#ffd070',7,13,2,1)},
 kpod:(c,o,x,y)=>{px(c,x,y,'#5a7a2a',2,7,4,1);px(c,x,y,'#a8601e',5,4,8,8);px(c,x,y,'#d88a2a',6,5,6,6);px(c,x,y,'#ffd070',7,6,3,3);px(c,x,y,'#fff0b8',7,6,1,1);px(c,x,y,'#7a4012',5,11,8,1)},
 sargassum:(c,o,x,y)=>{for(let i=0;i<16;i+=2){const h=2+((i*7)%3);px(c,x,y,i%4?'#a88a2a':'#8a6e1e',i,0,2,h);px(c,x,y,'#c8a83a',i,0,1,1);px(c,x,y,'#6e5814',i+1,h,1,2)}for(const X of[2,7,12])px(c,x,y,'#d8b848',X,1,2,2)},
 sargweed:(c,o,x,y,r)=>{for(let s=0;s<6;s++){const bx=s*3-1+(r()*2|0),h=10+(r()*7|0);for(let k=0;k<Math.min(16,h);k++){const X=bx+(((k+s)>>2)%2);px(c,x,y,k%5===0?'#9a7a22':s%2?'#b8962e':'#a0821e',X,k,2,1);if((k+s*3)%5===1){px(c,x,y,'#e0c050',X+2,k,1,1);px(c,x,y,'#f0d870',X+2,k,1,1)}if((k+s)%4===2)px(c,x,y,'#c8a83a',X-1,k,1,1)}}},
 brine:(c,o,x,y)=>{px(c,x,y,'rgba(40,96,86,.85)',0,0,16,16);for(let i=0;i<7;i++){const X=(i*5+3)%14,Y=(i*9+2)%14;px(c,x,y,'rgba(150,230,210,.5)',X,Y,2,1)}px(c,x,y,'rgba(190,255,235,.6)',0,0,16,1)},
 wbone:(c,o,x,y)=>{px(c,x,y,'#d8d0bc',0,0,16,16);px(c,x,y,'#ece6d6',1,1,14,3);px(c,x,y,'#b8ae96',0,12,16,4);for(const[X,Y]of[[3,6],[10,8],[6,10],[12,4]])px(c,x,y,'#a89e88',X,Y,2,1)},
 wplank:(c,o,x,y)=>{px(c,x,y,'#7e7260',0,0,16,16);for(const Y of[0,5,10,15])px(c,x,y,'#5a5044',0,Y,16,1);px(c,x,y,'#948874',0,1,16,1);px(c,x,y,'#948874',0,6,16,1);px(c,x,y,'#948874',0,11,16,1);px(c,x,y,'#4a4238',6,1,1,4);px(c,x,y,'#4a4238',11,6,1,4);px(c,x,y,'#4a4238',3,11,1,4);px(c,x,y,'#6a8a5a',13,2,2,1);px(c,x,y,'#6a8a5a',1,13,2,1)},
 remains:(c,o,x,y)=>{const b='#e0d8c4',d='#a89e88';px(c,x,y,b,3,9,4,4);px(c,x,y,d,4,11,1,1);px(c,x,y,d,6,11,1,1);px(c,x,y,b,7,13,7,1);for(let i=0;i<3;i++)px(c,x,y,b,8+i*2,11,1,2);px(c,x,y,b,13,14,2,1);px(c,x,y,'#5a4a3a',6,15,9,1);px(c,x,y,b,1,14,3,1)},
 tsail:(c,o,x,y)=>{px(c,x,y,'#5a4a30',7,0,2,3);for(let Y=2;Y<16;Y++){const w=Y<6?12:Y<10?9:Y<13?6:3,X=2+((Y*3)%3);px(c,x,y,Y%3?'#d8cfb4':'#c4b99a',X,Y,w,1)}px(c,x,y,'#a89e80',4,8,2,2);px(c,x,y,'#a89e80',9,5,1,3)},
 engtable:(c,o,x,y)=>{const S='#5a6270',D='#3a404a',L='#8a94a2';px(c,x,y,S,0,6,16,3);px(c,x,y,L,0,6,16,1);px(c,x,y,D,1,9,2,7);px(c,x,y,D,13,9,2,7);px(c,x,y,D,3,12,10,1);
  px(c,x,y,'#cfe8f4',2,2,4,4);px(c,x,y,'#6a8aa0',2,2,4,1);px(c,x,y,'#c87a48',8,3,3,3);px(c,x,y,'#e8a070',8,3,1,1);px(c,x,y,'#2a2a2a',12,1,1,5);px(c,x,y,'#a8acb4',11,1,3,1)},
 airpump:(c,o,x,y)=>{px(c,x,y,'#4a5260',2,4,12,12);px(c,x,y,'#6a7484',3,5,10,10);px(c,x,y,'#2e343e',3,14,10,2);px(c,x,y,'#c8a040',6,0,4,5);px(c,x,y,'#8a6a20',7,1,2,4);px(c,x,y,'#1e2228',5,8,6,4);px(c,x,y,'#8ad0f0',6,9,4,2);px(c,x,y,'#a8b0bc',12,7,4,2)},
 airhose:(c,o,x,y)=>{px(c,x,y,'#3a3028',6,0,4,16);px(c,x,y,'#5e4e3e',7,0,1,16);for(let Y=1;Y<16;Y+=5)px(c,x,y,'#a8acb4',5,Y,6,2)},
 beacon:(c,o,x,y)=>{px(c,x,y,'#3a404a',3,12,10,4);px(c,x,y,'#6a7484',4,12,8,1);px(c,x,y,'#a8acb4',5,10,6,2);px(c,x,y,'#c02a1a',5,3,6,7);px(c,x,y,'#ff6a4a',6,4,4,5);px(c,x,y,'#ffe0c0',7,5,2,2);px(c,x,y,'#3a404a',4,2,8,1)},
 seafan:(c,o,x,y)=>{const a=o[0],l=o[1];px(c,x,y,shade(a,.6),7,11,2,5);for(let r=1;r<8;r++)for(let k=-r;k<=r;k+=2){const X=8+k,Y=11-r;if(Math.abs(k)<=r&&Y>=1)px(c,x,y,(k+r)%4?a:l,X,Y,1,1)}px(c,x,y,l,7,3,2,1)},
 stag:(c,o,x,y)=>{const a='#d8b888',d='#a8865a',l='#f4dcb0';const br=(x0,dir,n)=>{let X=x0,Y=15;for(let i=0;i<n;i++){px(c,x,y,i%3?a:d,X,Y,2,1);Y--;if(i%3===2)X+=dir}px(c,x,y,l,X,Y+1,2,1)};br(7,-1,11);br(8,1,12);br(4,-1,6);br(11,1,7);br(7,0,13)},
 sponge:(c,o,x,y)=>{const a=o[0],l=o[1],d=shade(a,.6);for(const[X,H]of[[3,9],[7,13],[11,10]]){px(c,x,y,d,X,16-H,3,H);px(c,x,y,a,X,16-H,2,H);px(c,x,y,l,X,16-H,3,1);px(c,x,y,shade(a,.35),X+1,16-H,1,1)}},
 anem:(c,o,x,y)=>{const a=o[0],l=o[1];px(c,x,y,shade(a,.6),4,12,8,4);px(c,x,y,a,5,12,6,3);for(let i=0;i<7;i++){const X=3+i*1.6|0,H=3+(i*5)%4;px(c,x,y,i%2?a:l,X,12-H,1,H);px(c,x,y,l,X,12-H,1,1)}},
 tsgrass:(c,o,x,y,r)=>{const top=o[0]===1;for(let i=0;i<6;i++){const bx=Math.round(i*2.7),h=top?7+(r()*8|0):16,cols=i%3===0?['#2e8a50','#3ea060','#7ad88a']:i%3===1?['#3a9a5a','#52b46c','#9ae89a']:['#287a46','#348e54','#66c87a'];for(let k=0;k<h;k++){const sw=top&&k>h/2?(i%2?1:-1):0;px(c,x,y,top&&k>h-3?cols[2]:k%6===0?cols[0]:cols[1],bx+sw,15-k,2,1);if(k%4===1)px(c,x,y,cols[2],bx+sw,15-k,1,1)}}},
 sgrass:(c,o,x,y,r)=>{for(let i=0;i<6;i++){const bx=1+i*2.5|0,h=2+(r()*3|0);for(let k=0;k<h;k++)px(c,x,y,k===h-1?'#7ac87a':(i%2?'#3a8a5a':'#4a9a62'),bx,15-k,1,1)}},
 clam:(c,o,x,y)=>{px(c,x,y,'#5a6a7a',1,8,14,8);px(c,x,y,'#7a8a9a',2,9,12,3);for(let X=2;X<14;X+=3)px(c,x,y,'#4a5868',X,9,1,6);px(c,x,y,'#3ab8c8',3,12,10,2);px(c,x,y,'#8ae8f0',4,12,3,1);px(c,x,y,'#f4f0f8',10,12,2,2);px(c,x,y,'#4a5868',1,15,14,1)},
 tworm:(c,o,x,y)=>{for(const[X,H]of[[3,10],[6,13],[9,8],[12,11]]){px(c,x,y,'#e8e0d0',X,16-H,2,H);px(c,x,y,'#c8c0b0',X+1,16-H,1,H);px(c,x,y,'#e03a3a',X-1,15-H,4,2);px(c,x,y,'#ff8a7a',X,15-H,2,1)}},
 vent:(c,o,x,y)=>{px(c,x,y,'#2e2a2a',0,0,16,16);px(c,x,y,'#4a4040',1,1,14,14);px(c,x,y,'#1a1414',5,0,6,6);px(c,x,y,'#ff8a3a',6,0,4,3);px(c,x,y,'#ffd070',7,0,2,2);for(const[X,Y]of[[2,8],[11,10],[4,13],[12,4]])px(c,x,y,'#6a5a3a',X,Y,2,2);px(c,x,y,'#c8a040',3,9,1,1)},
 bgrass:(c,o,x,y,r)=>{for(let i=0;i<5;i++){const bx=2+i*3,h=6+(r()*7|0),lean=i%2?1:-1;for(let k=0;k<h;k++)px(c,x,y,k>h-3?'#d8d090':(i%2?'#a8a858':'#8a9a48'),bx+(k>h*.6?lean:0),15-k,1,1)}},
 hibis:(c,o,x,y)=>{const a=o[0];px(c,x,y,'#2e7a2e',7,8,2,8);px(c,x,y,'#3a9a3a',4,10,4,2);px(c,x,y,'#3a9a3a',9,12,4,2);for(const[X,Y]of[[5,3],[9,3],[4,6],[10,6],[7,1]])px(c,x,y,a,X,Y,3,3);px(c,x,y,shade(a,1.3),7,4,2,2);px(c,x,y,'#f8e070',8,5,1,1)},
 sgrape:(c,o,x,y)=>{px(c,x,y,'#5a4a2a',7,10,2,6);for(const[X,Y,R]of[[4,4,4],[9,3,4],[6,7,4]]){px(c,x,y,'#3a8a3a',X,Y,R+1,R);px(c,x,y,'#5aac4a',X,Y,R,1)}for(const[X,Y]of[[5,10],[10,9],[7,12]])px(c,x,y,'#6a3a8a',X,Y,2,2)},
 coco:(c,o,x,y)=>{px(c,x,y,'#5a3a1c',7,0,2,3);for(const[X,Y]of[[4,3],[9,3],[6,7]]){px(c,x,y,'#5e3c1e',X,Y,4,4);px(c,x,y,'#8a5a30',X,Y,3,1)}},
 swtable:(c,o,x,y)=>{const P='#8a5e30',D='#5a3a1c',L='#b07a42';px(c,x,y,P,0,6,16,3);px(c,x,y,L,0,6,16,1);px(c,x,y,D,0,9,16,1);
  if(!o[0]){px(c,x,y,D,1,10,2,6);px(c,x,y,'#e8dcb8',3,2,11,5);px(c,x,y,'#c8b888',3,6,11,1);px(c,x,y,'#6a8ab0',5,3,3,2);px(c,x,y,'#7aa060',9,3,3,2);px(c,x,y,'#a0302a',8,4,1,1);px(c,x,y,'#3a3a40',12,2,3,3);px(c,x,y,'#ffd23a',13,3,1,1)}
  else{px(c,x,y,D,13,10,2,6);px(c,x,y,'#e8dcb8',0,2,6,5);px(c,x,y,'#6a8ab0',0,3,3,3);px(c,x,y,'#1a1a22',8,3,3,3);px(c,x,y,'#2a2a3a',9,4,1,1);px(c,x,y,'#f0f0f0',11,0,1,4);px(c,x,y,'#c8c8c8',12,1,1,2);px(c,x,y,'#d8a040',13,4,2,2)}},
 treated:(c,o,x,y)=>{px(c,x,y,'#7a4a24',0,0,16,16);for(const Y of[0,4,8,12]){px(c,x,y,'#5a3416',0,Y+3,16,1);px(c,x,y,'#9a6232',0,Y,16,1)}px(c,x,y,'#c88a50',2,1,5,1);px(c,x,y,'#c88a50',9,9,4,1);px(c,x,y,'#3e2410',7,4,1,4);px(c,x,y,'#3e2410',3,12,1,4)},
 platehull:(c,o,x,y)=>{px(c,x,y,'#6e737c',0,0,16,16);px(c,x,y,'#8a909a',0,0,16,1);px(c,x,y,'#8a909a',0,0,1,16);px(c,x,y,'#4a4e56',15,0,1,16);px(c,x,y,'#4a4e56',0,15,16,1);px(c,x,y,'#4a4e56',0,7,16,1);px(c,x,y,'#8a909a',0,8,16,1);for(const[X,Y]of[[2,2],[13,2],[2,12],[13,12],[7,4],[7,11]]){px(c,x,y,'#b8bdc6',X,Y,1,1);px(c,x,y,'#3a3e44',X+1,Y+1,1,1)}},
 sail:(c,o,x,y)=>{px(c,x,y,'#ece4cc',0,0,16,16);px(c,x,y,'#d8ceb0',0,5,16,1);px(c,x,y,'#d8ceb0',0,11,16,1);px(c,x,y,'#f8f4e8',3,1,9,3);px(c,x,y,'#c8bc98',15,0,1,16)},
 mast:(c,o,x,y)=>{const M=o[0]||'#8a5e30',D=o[1]||'#6a4422',L=o[2]||'#a8743c',K=shade(D,.7);px(c,x,y,D,5,0,6,16);px(c,x,y,M,6,0,3,16);px(c,x,y,L,6,0,1,16);px(c,x,y,K,10,0,1,16);for(const Y of[3,10])px(c,x,y,K,5,Y,6,1)},
 cargo:(c,o,x,y)=>{px(c,x,y,'#7a5228',1,3,14,13);px(c,x,y,'#5a3a1c',1,3,14,1);px(c,x,y,'#5a3a1c',1,9,14,1);px(c,x,y,'#9a6a36',2,4,12,4);px(c,x,y,'#9a6a36',2,10,12,5);px(c,x,y,'#8a8e96',1,3,1,13);px(c,x,y,'#8a8e96',14,3,1,13);px(c,x,y,'#c8ccd4',7,7,2,3);px(c,x,y,'#3a2a14',3,5,10,1)},
 lmount:(c,o,x,y)=>{const sd=o[1]||0,I='#5a5e66',L='#8a8e96';let hx=8;
  if(!sd){px(c,x,y,I,7,0,2,4);px(c,x,y,I,5,3,6,2);px(c,x,y,L,5,3,6,1)}
  else{const w0=sd<0?0:12;px(c,x,y,I,w0,2,4,6);px(c,x,y,L,w0+1,3,2,4);const a0=sd<0?3:4;px(c,x,y,I,a0,3,9,2);px(c,x,y,L,a0,3,9,1);hx=sd<0?10:6;px(c,x,y,I,hx-1,4,2,2)}
  if(o[0]){px(c,x,y,'#3a3a40',hx-1,5,2,1);px(c,x,y,'#2e2e34',hx-3,6,6,1);px(c,x,y,'#3a3a40',hx-3,7,6,7);px(c,x,y,'#ffd070',hx-2,8,4,5);px(c,x,y,'#fff4c0',hx-1,9,2,2);px(c,x,y,'#2e2e34',hx-3,14,6,1)}
  else{px(c,x,y,'#3a3a40',hx-1,5,1,4);px(c,x,y,'#3a3a40',hx-2,9,3,1)}},
 achain:(c,o,x,y)=>{for(let Y=0;Y<16;Y+=4){px(c,x,y,'#4a4e56',6,Y,4,3);px(c,x,y,'#7a7e86',6,Y,1,3);px(c,x,y,'#22252a',7,Y+1,2,1)}},
 helm:(c,o,x,y)=>{px(c,x,y,'#5a3a1c',6,8,4,8);px(c,x,y,'#8a5e30',7,8,2,8);const W='#a0703a',D='#6a4422';for(let a=0;a<8;a++){const ang=a*Math.PI/4,X=Math.round(8+Math.cos(ang)*6),Y=Math.round(6+Math.sin(ang)*6);px(c,x,y,D,X-1,Y-1,2,2)}for(let a=0;a<24;a++){const ang=a*Math.PI/12;px(c,x,y,W,Math.round(8+Math.cos(ang)*4),Math.round(6+Math.sin(ang)*4),1,1)}px(c,x,y,'#c8945a',7,5,2,2)},
 anchor:(c,o,x,y)=>{const I='#5e626a',L='#8a8e96';px(c,x,y,I,7,1,2,13);px(c,x,y,L,7,1,1,13);px(c,x,y,I,5,1,6,2);px(c,x,y,'#3a3e44',6,0,4,1);px(c,x,y,I,4,4,8,1);px(c,x,y,I,2,11,3,2);px(c,x,y,I,11,11,3,2);px(c,x,y,I,4,13,8,2);px(c,x,y,I,1,9,2,3);px(c,x,y,I,13,9,2,3)},
 capstan:(c,o,x,y)=>{px(c,x,y,'#5a3a1c',3,6,10,10);px(c,x,y,'#8a5e30',4,6,8,10);px(c,x,y,'#a8743c',5,6,2,10);px(c,x,y,'#8a8e96',3,8,10,1);px(c,x,y,'#8a8e96',3,13,10,1);px(c,x,y,'#6a4422',0,4,16,2);px(c,x,y,'#a07038',0,4,16,1);px(c,x,y,'#3a2a14',7,2,2,2)},
 thornbloom:(c,o,x,y)=>{for(const[X,Y,H]of[[3,8,8],[7,5,11],[11,9,7]]){px(c,x,y,'#3a2a1e',X,Y,1,H);for(let k=Y;k<16;k+=2){px(c,x,y,'#6a4a2e',X-1,k,1,1);px(c,x,y,'#6a4a2e',X+1,k+1,1,1)}}for(const[X,Y]of[[3,7],[7,4],[11,8]]){px(c,x,y,'#2a6a22',X-1,Y-1,3,3);px(c,x,y,'#5ac04a',X,Y-1,1,2);px(c,x,y,'#c0f0a0',X,Y,1,1)}},
 boglantern:(c,o,x,y)=>{px(c,x,y,'#2e5a24',7,10,2,6);px(c,x,y,'#3e6e2a',4,14,8,2);px(c,x,y,'#5a1a14',5,4,6,7);px(c,x,y,'#b02a1a',6,5,4,5);px(c,x,y,'#ff9a80',7,6,2,2);px(c,x,y,'#1e4a1e',5,3,6,1);px(c,x,y,'#3e7a2a',8,1,1,2)},
 frostlily:(c,o,x,y)=>{px(c,x,y,'#3a6a7a',7,9,2,7);px(c,x,y,'#4a8090',4,13,3,1);px(c,x,y,'#4a8090',9,12,3,1);for(const[X,Y,W2,H2]of[[4,4,2,4],[10,4,2,4],[6,2,4,6]])px(c,x,y,'#bfe8ff',X,Y,W2,H2);px(c,x,y,'#3aa8ff',7,4,2,3);px(c,x,y,'#ffffff',7,3,1,1)},
 heartbloom:(c,o,x,y)=>{px(c,x,y,'#3e6a2a',7,9,2,7);px(c,x,y,'#4e7a32',3,13,4,2);px(c,x,y,'#4e7a32',9,12,4,2);for(const[X,Y]of[[3,3],[9,3],[3,7],[9,7],[6,1]])px(c,x,y,'#ff6ad8',X,Y,4,3);px(c,x,y,'#c02a90',5,4,6,4);px(c,x,y,'#ffe0f4',7,5,2,2)},
 mothlamp:(c,o,x,y)=>{px(c,x,y,'#6a4a2a',6,0,4,2);px(c,x,y,'#cfe4ee',4,2,8,11);px(c,x,y,'#ffd0a0',5,3,6,9);px(c,x,y,'#fff4e0',7,5,2,4);px(c,x,y,'#8a5a30',4,13,8,2);px(c,x,y,'#a07040',6,7,1,2);px(c,x,y,'#a07040',9,7,1,2)},
 emberbloom:(c,o,x,y)=>{px(c,x,y,'#2e5a2a',7,9,2,7);px(c,x,y,'#3e7a2a',4,12,3,1);px(c,x,y,'#3e7a2a',9,11,3,1);px(c,x,y,'#3e7a2a',3,11,1,1);
  px(c,x,y,'#c0501a',4,4,8,5);px(c,x,y,'#ff8a2a',5,3,6,5);px(c,x,y,'#ffb050',6,4,4,3);px(c,x,y,'#fff0b0',7,5,2,1);px(c,x,y,'#ff8a2a',3,6,1,2);px(c,x,y,'#ff8a2a',12,6,1,2)},
 cavebloom:(c,o,x,y)=>{px(c,x,y,'#2e6a4a',7,8,2,8);px(c,x,y,'#2e6a4a',5,12,2,1);px(c,x,y,'#2e6a4a',9,11,2,1);px(c,x,y,'#9a7aff',5,3,6,5);px(c,x,y,'#c8b8ff',6,4,4,3);px(c,x,y,'#f0e8ff',7,5,2,1)},
 drip:(c,o,x,y,r)=>{const up=o[0]==='up',tip=o[1],sk=(r()*3|0)-1;for(let k=0;k<16;k++){const f=k/15,wd=tip?Math.max(1,Math.round(7*(1-f))):Math.round(12-5*f),Y=up?15-k:k,X=8-Math.ceil(wd/2)+(tip&&k>9?sk:0);px(c,x,y,'#8a8784',X,Y,wd,1);px(c,x,y,'#a8a5a0',X,Y,1,1);if(wd>2)px(c,x,y,'#6e6b68',X+wd-1,Y,1,1);if(!tip&&k%5===2)px(c,x,y,'#767370',X+1,Y,wd-2,1)}},
 icicle:(c,o,x,y,r)=>{const[a,b]=[[12,8],[8,5],[5,1]][o[0]],sk=(r()*3|0)-1;for(let k=0;k<16;k++){const wd=Math.max(1,Math.round(a+(b-a)*k/15)),X=8-Math.ceil(wd/2)+(o[0]===2&&k>9?sk:0);px(c,x,y,'#bfe6f8',X,k,wd,1);px(c,x,y,'#eef9ff',X,k,1,1);if(wd>2)px(c,x,y,'#8cc4e6',X+wd-1,k,1,1)}if(o[0]===0&&r()<.6){px(c,x,y,'#bfe6f8',2,0,2,4);px(c,x,y,'#bfe6f8',12,0,2,3)}},
 icespike:(c,o,x,y,r)=>{for(let k=0;k<14;k++){const wd=Math.max(1,Math.round(8*(1-k/13)));const X=8-Math.ceil(wd/2);px(c,x,y,'#bfe6f8',X,15-k,wd,1);px(c,x,y,'#eef9ff',X,15-k,1,1)}for(let k=0;k<6;k++){const wd=Math.max(1,3-(k>>1));px(c,x,y,'#a8d8f0',2,15-k,wd,1);px(c,x,y,'#a8d8f0',13-wd+1,15-k,wd,1)}},
 // two-block plants: fixed strands so the lower and upper halves line up into one plant
 campfire:(c,o,x,y)=>{const st=o[0];// a ring of stones, crossed logs, and fire by stage
  for(const[sx,col]of[[1,'#6a6a70'],[4,'#7a7a80'],[11,'#6a6a70'],[13,'#808088']])px(c,x,y,col,sx,13,3,3);
  const lg=st?'#6a4424':'#3a3434',lk=st?'#4a2e16':'#2a2626';px(c,x,y,lg,2,12,12,2);px(c,x,y,lk,2,13,12,1);px(c,x,y,lg,4,10,3,3);px(c,x,y,lg,9,10,3,3);px(c,x,y,lk,7,11,2,2);
  if(st===0){px(c,x,y,'#5a5456',5,11,6,1);px(c,x,y,'#8a8486',7,10,2,1);return}
  if(st===1){for(const[ex,ey,col]of[[5,11,'#ff6a1a'],[8,12,'#ffa030'],[10,11,'#ff4a10'],[7,10,'#ff8a20']])px(c,x,y,col,ex,ey,1,1);return}
  const tall=st===3;px(c,x,y,'#ff5a14',4,tall?5:8,8,tall?7:4);px(c,x,y,'#ff8a20',5,tall?3:7,6,tall?8:5);px(c,x,y,'#ffc040',6,tall?5:8,4,tall?6:3);px(c,x,y,'#fff0a0',7,tall?8:10,2,tall?3:1);if(tall){px(c,x,y,'#ff8a20',3,8,1,3);px(c,x,y,'#ff8a20',12,7,1,3);px(c,x,y,'#ffc040',8,1,1,2)}},
 dpalm:(c,o,x,y)=>{px(c,x,y,'#7e6040',0,0,16,16);for(let Y=0;Y<16;Y++)for(let X=0;X<16;X++){const a=(X+Y)%4===0,b=(X-Y+32)%4===0;if(a||b)px(c,x,y,a&&b?'#4a3622':'#5e4630',X,Y,1,1)}
  for(let Y=0;Y<16;Y+=4){px(c,x,y,'#9e7c52',1,Y+1,1,2);px(c,x,y,'#9e7c52',9,Y+3,1,1);px(c,x,y,'#3e2e1e',14,Y+2,1,2)}px(c,x,y,'#a88a5e',2,0,1,16);px(c,x,y,'#4a3828',0,0,1,16);px(c,x,y,'#4a3828',15,0,1,16)},
 dfrond:(c,o,x,y)=>{const v=o[0],G1='#4e9a3c',G2='#3a7c30',G3='#6cb84e',R='#5a7a34';
  const leaflet=(X,Y,dx,dy,col,n)=>{for(let k=0;k<n;k++){const A=X+dx*k,B2=Y+dy*k;if(A>=0&&A<16&&B2>=0&&B2<16)px(c,x,y,col,A,B2,1,1)}};
  if(v==='f'){for(let X=0;X<16;X++){const Y=6+(X>3&&X<12?0:1);px(c,x,y,R,X,Y,1,1);const o=X<8?-1:1;leaflet(X,Y-1,o,-1,X%2?G1:G3,3+(X%3===0?1:0));leaflet(X,Y+1,o,1,X%2?G2:G1,5+(X%2));if(X%2)leaflet(X,Y+1,0,1,G2,3)}}
  else if(v==='u'){for(let Y=0;Y<16;Y++){const X=7+(Y>9?1:0);px(c,x,y,R,X,Y,1,1);leaflet(X-1,Y,-1,-1,Y%2?G2:G3,3+(Y%3===0?1:0));leaflet(X+1,Y,1,-1,Y%2?G1:G3,3+(Y%3===1?1:0))}}
  else{const s=v==='dl'?-1:1;for(let k=0;k<16;k++){const X=8+s*Math.round(k*.3)-s*2,Y=k;if(X>=0&&X<16)px(c,x,y,R,X,Y,1,1);leaflet(X+s,Y,s,1,k%2?G1:G3,4);leaflet(X-s,Y,-s,1,k%2?G2:G1,4)}}},
 dcluster:(c,o,x,y)=>{px(c,x,y,'#b08a3a',7,0,2,5);for(const[X,Y]of[[5,4],[8,4],[11,5],[4,7],[7,7],[10,8],[6,10],[9,11],[5,13],[8,14]]){px(c,x,y,'#8a3a1e',X,Y,3,3);px(c,x,y,'#c25a2a',X,Y,2,2);px(c,x,y,'#e88a4a',X,Y,1,1)}},
 tall2:(c,o,x,y)=>{const t=o[0],up=o[1];
  if(t==='cattail'){const S=[[4,9],[8,13],[11,6]],G=[[2,-1],[6,1],[13,1]];
   if(!up){for(const[bx]of S)px(c,x,y,'#4a7a3a',bx,0,1,16);for(const[bx,d]of G)for(let k=0;k<16;k++)px(c,x,y,'#3e6a32',bx+(k>11?d:0),15-k,1,1);return}
   for(const[bx,h]of S){px(c,x,y,'#4a7a3a',bx,16-h,1,h);px(c,x,y,'#6a4224',bx-1,16-h+1,3,5);px(c,x,y,'#8a5a32',bx-1,16-h+1,1,5);px(c,x,y,'#c8b878',bx,16-h-1,1,2)}
   for(const[bx,d]of G){const h=[7,9,5][G.findIndex(g=>g[0]===bx)];for(let k=0;k<h;k++)px(c,x,y,'#3e6a32',bx+d+(k>h/2?d:0),15-k,1,1)}return}
  if(t==='prairie'){const cols=['#c8c878','#b0b85e','#d8cc8a','#9aa852'],H=[12,15,9,14,11,8,13],L=[1,-1,1,1,-1,-1,1];
   for(let i=0;i<7;i++){const bx=1+i*2,cl=cols[i%4];if(!up){for(let k=0;k<16;k++)px(c,x,y,cl,bx,15-k,1,1);if(i%2)px(c,x,y,cols[(i+1)%4],bx+1,6+i,1,4)}
    else{const h=H[i];for(let k=0;k<h;k++)px(c,x,y,cl,bx+(k>h*.55?L[i]:0),15-k,1,1);px(c,x,y,'#e2d49a',bx+L[i],15-h,1,3);px(c,x,y,'#cdb874',bx+L[i]*2,16-h,1,1)}}return}
  if(t==='swamp'){// tall sedge: dark olive blades with brown seed spikes
   const cols=['#4a6a2a','#3a5a24','#5a7a32','#2e4e20'],H=[13,10,15,9,12,14],L=[-1,1,1,-1,1,-1];
   for(let i=0;i<6;i++){const bx=1+i*2+(i>2?1:0),cl=cols[i%4];if(!up){for(let k=0;k<16;k++)px(c,x,y,cl,bx,15-k,1,1);if(i%2)px(c,x,y,cols[(i+2)%4],bx+1,4+i*2,1,5)}
    else{const h=H[i];for(let k=0;k<h;k++)px(c,x,y,cl,bx+(k>h*.6?L[i]:0),15-k,1,1);if(i%2===0){px(c,x,y,'#6a4a2a',bx+L[i],16-h,1,3);px(c,x,y,'#8a6238',bx+L[i],16-h,1,1)}}}return}
  if(t==='grass'){const H=[9,13,7,12,10],L=[-1,1,-1,1,1];for(let i=0;i<5;i++){const bx=1+i*3,cl=i%2?'#47942e':'#5bb03c';if(!up){for(let k=0;k<16;k++)px(c,x,y,cl,bx,15-k,1,1);px(c,x,y,'#5bb03c',bx+1,8+i,1,6)}
    else{const h=H[i];for(let k=0;k<h;k++)px(c,x,y,cl,bx+(k>h*.6?L[i]:0),15-k,1,1)}}return}
  const g='#3c9a34',d='#2a7a28';if(!up){px(c,x,y,d,7,0,2,16);for(const[k,dir]of[[3,-1],[7,1],[11,-1],[13,1]]){for(let j=0;j<6;j++)px(c,x,y,j%2?d:g,8+dir*(j+1),15-k-Math.floor(j*.6),1,1)}}
  else{px(c,x,y,d,7,4,2,12);px(c,x,y,g,7,2,2,2);for(const[k,dir,len]of[[2,-1,6],[5,1,6],[8,-1,5],[11,1,4],[13,-1,2]]){for(let j=0;j<len;j++)px(c,x,y,j%2?d:g,8+dir*(j+1),15-k-Math.floor(j*.5),1,1)}}},
 duckweed:(c,o,x,y,r)=>{for(let i=0;i<9;i++){const X=1+(r()*13|0);px(c,x,y,i%3?'#5aa83a':'#7ac04a',X,3+(r()*2|0),2+(r()*2|0),1)}px(c,x,y,'#3e7e2a',2,5,12,1)},
 smoss:(c,o,x,y,r)=>{const cols=['#8a9a6a','#7a8a5c','#a0ae80','#6a7a50'];for(let i=0;i<7;i++){const bx=1+i*2+(r()*2|0),h=8+(r()*9|0);for(let k=0;k<h&&k<16;k++)px(c,x,y,cols[(i+k)%4],bx+((k>>2)%2?1:0),k,1,1);if(r()<.5)px(c,x,y,cols[2],bx-1,Math.min(15,h-2),3,1)}},
 pitcher:(c,o,x,y)=>{for(const[bx,h,cl]of[[3,9,'#8a3a3a'],[8,12,'#a04a3a'],[12,7,'#7a4a2a']]){px(c,x,y,'#4a7a2a',bx+1,15,1,1);px(c,x,y,cl,bx,16-h,3,h-1);px(c,x,y,'#c8784a',bx,16-h,3,1);px(c,x,y,'#5a2020',bx+1,17-h,1,2);px(c,x,y,'#6a9a3a',bx+2,16-h-2,2,2)}px(c,x,y,'#3e6a28',1,14,13,2)},
 marigold:(c,o,x,y)=>{px(c,x,y,'#3e7a2a',2,11,12,5);px(c,x,y,'#4e8e34',4,10,4,2);px(c,x,y,'#4e8e34',9,9,4,2);for(const[fx,fy]of[[4,6],[10,5],[7,8]]){px(c,x,y,'#3e7a2a',fx+1,fy+2,1,4);px(c,x,y,'#f0c820',fx,fy,3,3);px(c,x,y,'#ffe060',fx+1,fy,1,1);px(c,x,y,'#c89010',fx+1,fy+1,1,1)}},
 grasstop:(c,o,x,y,r)=>{for(let i=0;i<5;i++){const bx=1+i*3+(r()*2|0),h=3+(r()*10|0),lean=r()<.5?-1:1;for(let k=0;k<h;k++)px(c,x,y,i%2?o[1]:o[0],bx+(k>h*.6?lean:0),15-k,1,1)}},
 ferntop:(c,o,x,y,r)=>{for(const[bx,dir,h]of[[8,0,12],[6,-1,8],[10,1,8]]){for(let k=0;k<h;k++){const X=bx+Math.round(dir*k*.4),Y=15-k;px(c,x,y,o[0],X,Y,1,1);if(k%2&&k<h-1){px(c,x,y,o[1],X+(dir||1),Y,1,1);px(c,x,y,o[1],X-(dir||1),Y+1,1,1)}}}},
 prairietop:(c,o,x,y,r)=>{const cols=['#c8c878','#b0b85e','#d8cc8a','#9aa852'];for(let i=0;i<6;i++){const bx=1+i*2+(r()*2|0),h=4+(r()*10|0),lean=r()<.5?-1:1;for(let k=0;k<h;k++)px(c,x,y,cols[(i+k)%4<2?0:i%4],bx+(k>h*.5?lean:0),15-k,1,1);px(c,x,y,'#e2d49a',bx+lean,Math.max(0,15-h),1,3);px(c,x,y,'#cdb874',bx+lean*2,Math.max(0,16-h),1,1)}},
 jar:(c,o,x,y)=>{const k=o[0],G='rgba(200,230,245,.55)',E='#e8f6ff',D='#8aa8b8';
  if(k==='fish'){px(c,x,y,'rgba(60,130,220,.75)',5,8,6,6);px(c,x,y,'rgba(150,200,255,.8)',5,8,6,1);px(c,x,y,'#e8a040',7,10,3,2);px(c,x,y,'#c87828',6,10,1,2);px(c,x,y,'#101010',9,10,1,1)}
  else{const C={blue:['#7ad0ff','#d8f4ff'],green:['#8ef09a','#dcffe0'],yellow:['#ffe680','#fffbe0'],pink:['#ffa0dc','#ffe4f6']}[k];px(c,x,y,C[0],6,8,4,4);px(c,x,y,C[1],7,9,2,2);px(c,x,y,C[0]+'aa',5,7,1,2);px(c,x,y,C[0]+'aa',10,7,1,2);px(c,x,y,C[1]+'66',4,6,8,8)}
  px(c,x,y,G,5,7,6,7);px(c,x,y,D,4,7,1,7);px(c,x,y,D,11,7,1,7);px(c,x,y,D,5,14,6,1);px(c,x,y,E,5,8,1,4);px(c,x,y,D,5,6,6,1);px(c,x,y,'#8a5a30',5,4,6,2);px(c,x,y,'#b07a48',5,4,6,1)},
 carvedsky:(c,o,x,y)=>{px(c,x,y,'#b4c2e0',0,0,16,16);px(c,x,y,'#7e8eb0',0,15,16,1);px(c,x,y,'#7e8eb0',15,0,1,16);px(c,x,y,'#d4def4',0,0,16,1);px(c,x,y,'#d4def4',0,0,1,16);
  px(c,x,y,'#8e9ec0',2,2,12,12);px(c,x,y,'#c4d0ec',3,3,10,10);for(let i=0;i<4;i++){px(c,x,y,'#7e8eb0',7-i,4+i,1,1);px(c,x,y,'#7e8eb0',8+i,4+i,1,1);px(c,x,y,'#7e8eb0',7-i,11-i,1,1);px(c,x,y,'#7e8eb0',8+i,11-i,1,1)}px(c,x,y,'#ffe070',7,7,2,2)},
 brazier:(c,o,x,y)=>{px(c,x,y,'#9aa4b4',6,12,4,4);px(c,x,y,'#c8d0dc',7,12,1,4);px(c,x,y,'#7a8494',4,15,8,1);px(c,x,y,'#b8c0cc',2,9,12,3);px(c,x,y,'#e8eef6',2,9,12,1);px(c,x,y,'#7a8494',3,11,10,1);
  px(c,x,y,'#3a7ad8',4,4,8,5);px(c,x,y,'#5aa8f0',5,2,6,6);px(c,x,y,'#9ad8ff',6,3,4,5);px(c,x,y,'#e8f8ff',7,5,2,3);px(c,x,y,'#5aa8f0',7,0,2,2);px(c,x,y,'#3a7ad8',3,6,1,2);px(c,x,y,'#3a7ad8',12,6,1,2)},
 shellsand:(c,o,x,y,r)=>{px(c,x,y,'#e2cf8f',0,0,16,16);for(let i=0;i<26;i++)px(c,x,y,r()<.5?'#d2bd7a':'#efdfa6',r()*16|0,r()*16|0,1,1);
  const fan=(sx,sy,a,b)=>{px(c,x,y,a,sx,sy,4,1);px(c,x,y,a,sx-1,sy+1,6,1);px(c,x,y,b,sx,sy+1,1,1);px(c,x,y,b,sx+2,sy+1,1,1);px(c,x,y,a,sx,sy+2,4,1);px(c,x,y,b,sx+1,sy+3,2,1)};
  fan(2,2,'#f6dccc','#c8988a');fan(10,9,'#fff0e4','#d0a890');px(c,x,y,'#e8c0a8',4,11,3,2);px(c,x,y,'#b08070',5,12,1,1);px(c,x,y,'#f4e4d4',11,3,2,2);px(c,x,y,'#c0907e',12,4,1,1)},
 seagrass:(c,o,x,y,r)=>{for(let i=0;i<6;i++){const bx=Math.round(i*2.7),h=6+(r()*8|0);for(let k=0;k<h;k++)px(c,x,y,k>h-3?'#7ad88a':(i%2?'#348e54':'#46a464'),bx+(k>h/2?(i%2?1:-1):0),15-k,2,1)}},
 kelp:(c,o,x,y)=>{const top=o[0]===1,st='#6a7a2a',lf='#7a9a34',dk='#4e5e1e',bl='#b09a3a';
  for(const[bx,ph]of[[6,0],[10,2]]){for(let k=0;k<16;k++){if(top&&k>12-ph*2)break;const X=bx+(((k+ph)>>2)%2?1:0);px(c,x,y,st,X,15-k,1,1);if((k+ph)%5===0){px(c,x,y,lf,X+1,15-k,3,1);px(c,x,y,dk,X+1,14-k,2,1)}if((k+ph)%5===2){px(c,x,y,lf,X-3,15-k,3,1);px(c,x,y,dk,X-2,14-k,2,1)}if((k+ph)%7===3)px(c,x,y,bl,X,14-k,1,1)}}
  if(top){px(c,x,y,lf,5,3,2,3);px(c,x,y,lf,10,1,2,3);px(c,x,y,bl,6,2,1,1)}},
 coral:(c,o,x,y)=>{const k=o[0];
  if(k==='red'){const a='#e0503a',b='#a8302a',l='#ff8a6a';const br=(x0,y0,dx,n)=>{let X=x0,Y=y0;for(let i=0;i<n;i++){px(c,x,y,a,X,Y,2,1);px(c,x,y,b,X,Y+1,1,1);Y--;if(i%2)X+=dx}px(c,x,y,l,X,Y+1,2,1)};px(c,x,y,b,7,12,3,4);br(7,12,-1,8);br(9,12,1,9);br(8,10,0,9);br(5,13,-1,4);br(11,13,1,5)}
  else if(k==='pink'){const a='#e88ab8',b='#b0587e',l='#ffc0dc';for(let j=0;j<8;j++)for(let i=0;i<12;i++){const dx=(i-5.5)/6,dy=(j-7)/7;if(dx*dx+dy*dy>1)continue;px(c,x,y,(i+((j>>1)%2?1:0))%3===0?b:(j<2?l:a),2+i,8+j)}}
  else if(k==='yellow'){const a='#f0c040',b='#b88a20';for(let j=0;j<11;j++){const w=Math.round(1+j*.6);for(let i=-w;i<=w;i++)if((i+j)%2===0||j%3===0)px(c,x,y,j%3===0?b:a,8+i,15-j-1)}px(c,x,y,b,7,14,2,2)}
  else{const a='#8a5ad0',b='#5e3a98',l='#c8a8f8';for(const[bx,h]of[[3,7],[6,11],[9,9],[12,6]]){px(c,x,y,b,bx,16-h,2,h);px(c,x,y,a,bx+1,16-h,1,h);px(c,x,y,l,bx,16-h,2,1);px(c,x,y,'#2a1a40',bx,16-h+1,2,1)}}},
 cattail:(c,o,x,y,r)=>{for(const[bx,h]of[[4,13],[8,15],[11,11]]){px(c,x,y,'#4a7a3a',bx,16-h,1,h);px(c,x,y,'#6a4224',bx-1,16-h+1,3,4);px(c,x,y,'#8a5a32',bx-1,16-h+1,1,4);px(c,x,y,'#c8b878',bx,16-h-1,1,2)}for(const[bx,h,d]of[[2,8,-1],[6,10,1],[13,7,1]])for(let k=0;k<h;k++)px(c,x,y,'#3e6a32',bx+(k>h/2?d:0),15-k,1,1)},
 sapling:(c,o,x,y)=>{const[l,t]=o;px(c,x,y,t,7,9,2,7);px(c,x,y,l,4,6,4,3);px(c,x,y,l,8,4,4,3);px(c,x,y,l,6,2,3,3);px(c,x,y,'#ffffff30',7,3,1,1);px(c,x,y,l,3,9,3,2);px(c,x,y,l,10,8,3,2)},
 pricklypear:(c,o,x,y)=>{const g='#5aa04a',d='#3e7e36',l='#82c46a',f='#d0407a';
  const pad=(px0,py0,w,h)=>{px(c,x,y,d,px0,py0,w,h);px(c,x,y,g,px0+1,py0,w-2,h);px(c,x,y,g,px0,py0+1,w,h-2);px(c,x,y,l,px0+1,py0+1,1,1)};
  pad(5,9,6,7);pad(2,5,5,5);pad(9,3,5,6);pad(6,1,4,4);for(const[a,b]of[[3,4],[11,2],[7,0],[13,5]])px(c,x,y,f,a,b,2,2);for(const[a,b]of[[7,11],[4,7],[11,6],[9,13]])px(c,x,y,'#e8f0c8',a,b,1,1)},
 aloe:(c,o,x,y)=>{const g='#6aa880',d='#4a8460',l='#9cd4ac';for(const[a,b,h,dx]of[[7,4,12,0],[5,7,9,-1],[10,6,10,1],[3,10,6,-2],[12,9,7,2],[8,8,8,0]]){for(let k=0;k<h;k++){const xx=a+Math.round(dx*(k/h)*-1.5);px(c,x,y,k%3===1?d:g,xx,b+k,2,1)}px(c,x,y,l,a,b,1,1)}
  for(const[a,b]of[[6,10],[10,9],[8,12],[4,13]])px(c,x,y,'#e8f4ea',a,b,1,1);px(c,x,y,d,4,15,9,1)},
 statue:(c,o,x,y)=>{const s='#c8a870',d='#9a7c4c',l='#e2c690',k='#5a4630';const p=o[0];
  if(p==='base'){px(c,x,y,d,0,0,16,16);px(c,x,y,s,1,1,14,14);px(c,x,y,l,1,1,14,2);px(c,x,y,d,2,6,12,1);px(c,x,y,d,2,10,12,1);for(let i=3;i<13;i+=3)px(c,x,y,k,i,8,1,1)}
  else if(p==='body'){px(c,x,y,d,3,0,10,16);px(c,x,y,s,4,0,8,16);px(c,x,y,l,4,0,2,16);px(c,x,y,d,2,3,12,4);px(c,x,y,s,3,3,10,3);px(c,x,y,'#d8b048',5,1,6,2);px(c,x,y,d,6,8,4,1);px(c,x,y,d,7,8,1,8);px(c,x,y,k,5,14,6,1)}
  else{const lit=p==='headlit';px(c,x,y,'#3e5a8a',1,3,14,13);px(c,x,y,'#d8b048',1,3,14,2);for(let i=6;i<16;i+=3)px(c,x,y,'#d8b048',1,i,3,1),px(c,x,y,'#d8b048',12,i,3,1);
   px(c,x,y,d,4,2,8,14);px(c,x,y,s,5,3,6,12);px(c,x,y,l,5,3,2,6);px(c,x,y,'#d8b048',4,1,8,2);px(c,x,y,'#e8c860',7,0,2,2);
   px(c,x,y,lit?'#ff3020':k,5,7,2,1);px(c,x,y,lit?'#ff3020':k,9,7,2,1);px(c,x,y,d,7,9,2,2);px(c,x,y,k,7,12,2,1);px(c,x,y,d,6,15,4,1)}},
 urn:(c,o,x,y,r)=>{const b='#a0703a',d='#6e4820',l='#c89458';px(c,x,y,d,6,12,4,4);px(c,x,y,b,7,12,2,4);px(c,x,y,d,4,15,8,1);px(c,x,y,d,2,7,12,5);px(c,x,y,b,3,7,10,4);px(c,x,y,l,3,7,10,1);px(c,x,y,d,1,6,14,1);
  if(o[0]){px(c,x,y,'#ff4a10',4,5,8,2);px(c,x,y,'#ff8a20',5,2,6,4);px(c,x,y,'#ffd040',6,0,4,4);px(c,x,y,'#fff4b0',7,2,2,2);px(c,x,y,'#ff6a18',3,4,2,2);px(c,x,y,'#ff6a18',11,3,2,3)}
  else{px(c,x,y,'#2a2420',3,5,10,2);for(const[a,bb]of[[4,5],[7,5],[10,5],[6,4],[9,4]])px(c,x,y,'#3e3630',a,bb,2,1);px(c,x,y,'#8a3a1a',8,6,1,1)}},
 spikes:(c,o,x,y)=>{px(c,x,y,'#3a3a40',0,13,16,3);px(c,x,y,'#55555e',0,13,16,1);for(let i=0;i<4;i++){const bx=i*4;for(let k=0;k<9;k++){const w=Math.max(1,Math.round((k/9)*3));px(c,x,y,k<2?'#e8e8f0':'#9a9aa8',bx+2-(w>>1),4+k,w,1)}px(c,x,y,'#6a6a76',bx+2,12,1,1)}},
 remains:(c,o,x,y)=>{const b='#e8e0cc',d='#b8ae96';px(c,x,y,b,1,11,5,4);px(c,x,y,d,1,14,5,1);px(c,x,y,'#3a3226',2,12,1,1);px(c,x,y,'#3a3226',4,12,1,1);px(c,x,y,b,6,14,9,1);px(c,x,y,b,8,12,1,3);px(c,x,y,b,10,12,1,3);px(c,x,y,b,12,12,1,3);px(c,x,y,b,7,11,7,1);px(c,x,y,d,14,13,2,2);px(c,x,y,b,13,15,3,1)},
 crop:(c,o,x,y)=>{const t=o[0],st=o[1];
  if(t==='wheat'){const h=[4,8,12,14][st],col=st<3?'#6ab83a':'#c8a040',hd=st===3?'#e8c060':'#9ac850';for(let i=0;i<4;i++){const bx=2+i*4;px(c,x,y,col,bx,16-h,1,h);if(st>=2){px(c,x,y,hd,bx-1,16-h-2,3,4);px(c,x,y,st===3?'#b88a30':'#7aa83a',bx,16-h-3,1,1)}}}
  else if(t==='onion'){const h=[4,7,10,12][st];for(const bx of[5,8,11])px(c,x,y,'#5aa83a',bx,16-h,1,h-1);if(st>=2){px(c,x,y,'#9a5ad8',6,13,5,3);if(st===3){px(c,x,y,'#b07ae8',5,12,7,4);px(c,x,y,'#d0a8f8',6,12,2,1)}}}
  else{const h=[4,6,9,11][st];for(const bx of[4,7,10]){px(c,x,y,'#4a9a3a',bx,16-h,1,h);px(c,x,y,'#5ab84a',bx-1,16-h+1,3,1);px(c,x,y,'#5ab84a',bx-1,16-h+4,3,1)}if(st===3){px(c,x,y,'#f08a2a',6,13,5,3);px(c,x,y,'#ffb060',7,13,2,1)}}},
 wildflower:(c,o,x,y)=>{const P=o[0]==='onion'?WILD_ONION:WILD_CARROT;const pal=o[0]==='onion'?{g:'#3f8a2c',G:'#5aa83a',l:'#7cc45a',s:'#6a9a48',a:'#8a5ac8',b:'#b48ae0',c:'#d8b8f4',w:'#efe2fa'}:{g:'#3f8a2c',G:'#5aa83a',l:'#7cc45a',s:'#7a9a58',r:'#8ab06a',a:'#aeb0a0',b:'#d4d3c6',c:'#ffffff',d:'#5a2448'};
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){const ch=P[j][i];if(ch!=='.')px(c,x,y,pal[ch],i,j)}},
 preptable:(c,o,x,y)=>{px(c,x,y,'#b0804a',0,6,16,2);px(c,x,y,'#8a6236',0,8,16,1);px(c,x,y,'#6a4a28',1,9,2,7);px(c,x,y,'#6a4a28',13,9,2,7);px(c,x,y,'#d8b880',2,4,7,2);px(c,x,y,'#c8ccd2',10,3,4,1);px(c,x,y,'#4a3020',13,3,2,1);px(c,x,y,'#f08a2a',4,3,2,1);px(c,x,y,'#a066c8',7,3,2,1);px(c,x,y,'#e8e4da',10,5,3,1)},
 platform:(c,o,x,y)=>{px(c,x,y,o[0],0,0,16,4);px(c,x,y,o[1],0,4,16,1);px(c,x,y,o[1],3,5,2,3);px(c,x,y,o[1],11,5,2,3)},
 rope:(c,o,x,y)=>{for(let i=0;i<16;i+=2){px(c,x,y,o[0],7,i,2,1);px(c,x,y,shade(o[0],.7),7+(i%4?1:0),i+1,1,1)}},
};
function drawBlock(ctx,b,ox,oy,v){const r=mulberry32(b.id*977+v*131+7);const tx=b.tx;if(!tx)return;
 if(DET[tx[0]]){DET[tx[0]](ctx,tx.slice(1),ox,oy,r,v);return}
 const g=ST[tx[0]](tx.slice(1),r);drawGrid(ctx,ox,oy,g)}
export function buildAtlases(){
 atlas=document.createElement('canvas');const rows=Math.ceil(B.length*VAR/AC);atlas.width=AC*TS;atlas.height=rows*TS;const c=atlas.getContext('2d');
 // recoloured Undergrowth plants: drawn as the original, then shifted round the colour wheel
 const tmp=document.createElement('canvas');tmp.width=TS;tmp.height=TS;const tc=tmp.getContext('2d');
 for(const b of B){if(!b.id)continue;for(let v=0;v<VAR;v++){const[x,y]=atlasXY(b.id,v);if(b.hue||b.filt){tc.clearRect(0,0,TS,TS);drawBlock(tc,b,0,0,v);c.save();c.filter=b.filt||`hue-rotate(${b.hue}deg) saturate(1.15)`;c.drawImage(tmp,x,y);c.restore()}else drawBlock(c,b,x,y,v)}}
 wallAtlas=document.createElement('canvas');wallAtlas.width=AC*TS;wallAtlas.height=Math.ceil(WL.length*VAR/AC)*TS;const w=wallAtlas.getContext('2d');
 for(const wl of WL){if(!wl)continue;for(let v=0;v<VAR;v++){const[x,y]=cellXY(wl.id*VAR+v);const r=mulberry32(wl.id*733+v*91);const t=wl.tx;
  if(t[0]==='glasswall'){w.fillStyle='rgba(140,180,200,.35)';w.fillRect(x,y,16,16);w.fillStyle='rgba(200,230,240,.5)';w.fillRect(x,y,16,1);w.fillRect(x,y,1,16);continue}
  const g=ST[t[0]](t.slice(1),r);drawGrid(w,x,y,g)}}}
export const wallXY=(id,v)=>cellXY(id*VAR+v);

// ---------------- ICONS ----------------
const SH={
pear:["......k.....",".....kgk....",".....kak....","....kaak....","....kaaak...","...kcaaabk..","..kcaaaaabk.","..kaaaaaabk.","..kaaaaabbk.","...kaabbbk..","....kkkkk...","............"],
mango:["............","......kk....",".....kgk....","...kkkakk...","..kcaaaaak..",".kcaaaaaaak.",".kaaaaaaabk.",".kaaaaaabbk.","..kaaaabbk..","...kkbbbk...",".....kkk....","............"],
skykey:["..kkkkk.....",".kcaaabk....","kca.f.abk...","ka.fff.bk...","kab.f.bbk...",".kabbbbk....","..kkabkk....","...kabk.....","...kabkkk...","...kabaak...","...kabkkk...","...kkk......"],
canoe:["............","............","............","k..........k","kck......kck",".kcccccccck.",".kaaaaaaaak.","..kaawaawk..","...kbbbbk...","....kkkk....","............","............"],
shield:["............","..kkkkkkkk..",".kcaaaaaabk.",".kaawwwwabk.",".kaawccwabk.",".kaawccwabk.",".kaawwwwabk.",".kaaaaaabbk.","..kaaaabbk..","...kaabbk...","....kbbk....",".....kk....."],
lumifruit:["......g.....",".....gg.....","....kkkk....","...kcccak...","..kcaaaaak..","..kcaaaaak..","..kaaaaaak..","..kaaaaabk..","...kaaabk...","....kkkk....","............","............"],
trapvine:["..........k.",".........kak",".....kk.kak.","....kabkab..","...kab.ak...","..kab..k....",".kab..kok...",".kb..kooo...","..k..kwk....",".....kk.....","............","............"],
glowpod:["............","....kkk.....","...kcaak....","..kcaaabk...","..kaaaabk.k.","...kabbk.kck","....kkk.kabk",".........kk.","...kk.......","..kcak......","..kabk......","...kk......."],
biooil:["............","...wwwwww...","...kkkkkk...","..kcaaaaak..","..kcooooak..","..kcfooook..","..kcooooak..","..kcfoooak..","..koooooak..","..kbbbbbbk..","...kkkkkk...","............"],
molotov:["....r.......","...rf.......","....w.......","....w.......","...kkk......","...kck......","..kcaak.....",".kcoooak....",".kcfoook....",".kooooak....",".kbbbbbk....","..kkkkk....."],
grappler:["......kkkk..",".....kaccak.",".kk..kakkak.","kack..k.kok.","kaak..kaak..",".kbak.kab...","..kbakab....","...kssak....","..ksSSsk....",".kwWksk.....","kwWk.k......","kkk........."],
jar:["............","...wwwwww...","...kkkkkk...","..kcaaaaak..","..kcaaaaak..","..kcaaaaak..","..kcaaaaak..","..kcaaaaak..","..kaaaaabk..","..kbbbbbbk..","...kkkkkk...","............"],
drumstick:["............", ".......kkk..", "......kcaak.", ".....kcaaabk", "....kcaaaabk", "....kaaaabk.", "...kkaabbk..", "..kwkkbkk...", ".kwwk.kk....", "kwwk........", ".kk.........", "............"],
steak:["............", "...kkkkkk...", "..kfcaaaafk.", ".kfaawaaaafk", ".kfaawaaabfk", ".kfwwwwaabfk", ".kfaawaabbfk", "..kfaawbbfk.", "...kffffkk..", "....kkkk....", "............", "............"],
chop:["............", "..........kk", ".........kwk", "........kwk.", ".......kwk..", "..kkkkkwk...", ".kfcaaakk...", "kfcaaaaabk..", "kfaaaaaabk..", "kfaaaaabbk..", ".kffbbbbk...", "..kkkkkk...."],
haunch:["............", "...kkkk.....", "..kcaaakk...", ".kcaaaaaak..", ".kaaaaaaaak.", ".kaaaaaaabk.", "..kaaaaabk..", "...kaabbkk..", "....kkkwwk..", ".......kwwk.", "......kwwwk.", "......kkkk.."],
tailcut:["............", "...kkkkkk...", "..kssssssk..", ".kssaaaassk.", ".ksacccaask.", ".ksaccwaask.", ".ksaaaaabsk.", ".kssabbbssk.", "..kssssssk..", "...kkkkkk...", "............", "............"],
fillet:["............", "............", ".kkkkkkkk...", "kssssssssk..", "kcaaaaaaask.", "kaaraaraabsk", ".kaaaaaaabbk", "..kaaraabbk.", "...kaaabbk..", "....kkkkk...", "............", "............"],
ribs:["............", "..kkkkkkkk..", ".kcaaaaaaak.", "kcaaaaaaaabk", "kaaaaaaaaabk", "kbbbbbbbbbbk", "kwkwkwkwkwk.", "kwkwkwkwkwk.", ".k.k.k.k.k..", "............", "............", "............"],
jstrip:["............", "..........kk", "........kkck", "......kkcabk", "....kkcaabk.", "..kkcaabbk..", ".kcaabbkk...", "kcabbkk.....", "kabkk.......", "kkk.........", "............", "............"],
jcurl:["............", "....kkkk....", "...kcaaak...", "..kcakkaak..", "..kak..kak..", "..kak...kk..", "..kaak......", "...kaakkk...", "....kaaaak..", ".....kkbbk..", "........kk..", "............"],
jcross:["............", ".kk......kk.", "kcak....kcak", "kaabk..kcabk", ".kaabkkcabk.", "..kaabcabk..", "...kcaabk...", "..kcabaabk..", ".kcabkkaabk.", "kcabk..kaabk", "kbbk....kbbk", ".kk......kk."],
jbundle:["............", "...kkkkkk...", "..kcacacak..", "..kaaaaaak..", "..kabababk..", "..krrrrrrk..", "..kaaaaaak..", "..kabababk..", "..kaaaaaak..", "..kbbbbbbk..", "...kkkkkk...", "............"],
jwavy:["............", "............", ".kkk....kkk.", "kcaak..kcaak", "kaaabkkaaabk", ".kaaabbaabk.", "..kaabbabk..", "...kkbbkk...", "....kkkk....", "............", "............", "............"],
jslab:["............", "............", "..kkkkkkkk..", ".kcaaaaaaak.", ".kabbabbabk.", ".kaaaaaaaak.", ".kabbabbabk.", ".kaaaaaaabk.", "..kkkkkkkk..", "............", "............", "............"],
jfin:["............", "......k.....", ".....kck....", ".....kcak...", "....kcaak...", "....kaaabk..", "...kcaaabk..", "...kaaaabbk.", "..kaaaaabbk.", ".kkkkkkkkkk.", "............", "............"],
jchunks:["............", "............", "..kkk.......", ".kcabk.kkk..", ".kaabk.kcak.", "..kkk.kaabk.", "......kkkk..", "...kkkk.....", "..kcaaak....", "..kaabbk....", "...kkkk.....", "............"],
shell:["............","....kkkk....","...kccaak...","..kcakakak..",".kcakakakak.",".kaakakakak.",".kbakakakbk.","..kbbabbbk..","...kkbbkk...","....kbbk....",".....kk.....","............"],
hempleaf:[".....c......","..a..a..a...","...a.a.a....","b...aaa...b.",".bb.aaa.bb..","...bbabb....","..b..b..b...",".....b......",".....b......","....bb......","............","............"],
cloth:["............","..kkkkkkkk..",".kcccccccak.",".kaaaaaaaak.",".kbbbbbbbbk.",".kcccccccak.",".kaaaaaaaak.",".kbbbbbbbbk.",".kcccccccak.",".kkkkkkkkkk.","............","............"],
kelp:["......c.....",".....ca.....","....ab.a....","...a.b..a...","..a..b...a..","....ab......","...a.b.a....","..a..b..a...",".....b......",".....b......","....bb......","............"],
backpack:["....kkkk....","...k....k...","..kkkkkkkk..",".kcaaaaaack.",".kaaaaaaaak.",".kbbbbbbbbk.",".kaaaffaaak.",".kaaaaaaaak.",".kaaaaaaaak.",".kbaaaaaabk.","..kkkkkkkk..","............"],
chute:["............","...kkkkkk...","..kcacacak..",".kcacacacak.",".kkkkkkkkkk.",".k........k.","..k......k..","...k....k...","....k..k....",".....kk.....",".....kk.....","............"],
bandage:["............","..kkkkkk....",".kccccccck..",".kaaaaaaak..",".karrraaak..",".kaaaaaaak..",".kbbbbbbbkk.","..kkkkkkkck.","........kck.","........kk..","............","............"],
pick:["....kkkkk...","...kcaaabk..","....kkkbabk.","......kwkak.",".....kwk.kak","....kwk...kk","...kwk......","..kwk.......",".kwk........","kwk.........","kk..........","............"],
axe:["......kkkk..",".....kcaabk.","....kcaaaabk","...kwkcaaabk","..kwk.kcabk.",".kwk...kbk..","kwk.....k...","kk..........","............","............","............","............"],
sword:["..........kk",".........kck","........kcak",".......kcak.","......kcak..",".....kcak...","..kk.kcak...","..kbkkak....","...kbk......","..kwkbk.....",".kwk.kk.....",".kk........."],
mallet:["kkkkkkkkkk..","kncccccabnk.","kncaaaaabnk.","knaaaaaabnk.","knbbbbbbbnk.","kkkkkwkkkkk.",".....kwk....","......kwk...",".......kwk..","........kwk.",".........kwk","..........kk"],
 hammer:["..kkkkk.....",".kcaaabk....",".kabbbbk....",".kkkwkkk....","....kwk.....",".....kwk....","......kwk...",".......kwk..","........kwk.",".........kk.","............","............"],
bow:["...kk.......","..kack......",".kak.ks.....",".kak..s.....","kak...s.....","kak...s.....","kak...s.....","kak...s.....",".kak..s.....",".kak.ks.....","..kack......","...kk......."],
arrow:["..........kk",".........kck","........kak.",".......kwk..","......kwk...",".....kwk....","....kwk.....","...kwk......","..fwk.......",".ffk........","fff.........",".f.........."],
helmet:["............","............","...kkkkkk...","..kccaaaak..",".kcaaaaaabk.",".kaaaaaaabk.",".kaabkkbabk.",".kak....kbk.",".kak....kbk.",".kk......kk.","............","............"],
chestplate:["............",".kkk....kkk.","kcaakkkkaabk","kaaacaaaaabk","kkaaaaaaabkk",".kcaaaaaabk.",".kaaaaaaabk.",".kaaaaaaabk.",".kbbbbbbbbk.","..kkkkkkkk..","............","............"],
leggings:["............",".kkkkkkkkk..",".kcaaaaaabk.",".kaaaaaaabk.",".kaabkkaabk.",".kaak..kabk.",".kaak..kabk.",".kaak..kabk.",".kbbk..kbbk.",".kkkk..kkkk.","............","............"],
waterskin:["....kk......","...kcak.....","....kk......","...kaaak....","..kcaaaak...",".kcaaaaaak..",".kaaaarrabk.","kcaaaaaaabk.","kaaaaaaabbk.",".kaaaaabbk..","..kkbbbkk...","....kkk....."],
turban:["............","...kkkkk....","..kcaacak...",".kcaarraak..",".kaaarraabk.",".kbaaaaabbk.",".kkbbbbbkkk.","..k.....kak.","..........k.","............","............","............"],
cloak:["............","...kkkkkk...","..kcaaaabk..",".kcaakkaabk.",".kaak..kabk.",".kaak..kabk.","kcaak..kabbk","kaaak..kabbk","kaaakkkkabbk","kaaaaaaaabbk","kbbbbbbbbbbk","kkkkkkkkkkkk"],
baggy:["............","..kkkkkkkk..","..krrrrrrk..","..kcaaaabk..",".kcaakkabbk.",".kaak..kabk.",".kaak..kabk.","kcaak..kabbk","kaaak..kabbk","kaabk..kabbk",".kkk....kkk.","............"],
fishbucket:["......abb...",".....kab....","..k..kak.k..",".kwkkkakkwk.",".kwssaassWk.","..kwssssWk..","..kwssssWk..","..kwssssWk..","...kwssWk...","...kwWWWk...","....kkkk....","............"],
saddle:["............","............","..kkk.......",".kaaak......",".kaaaakkkk..","kaaaaaaaaak.","kbbbbbbbbbk.",".kkkckkckk..","....kc......","...kwwk.....","...kwwk.....","....kk......"],
flintsteel:["............","..kkk.......",".kfffk......",".kfFFfk.....","..kfffk.....","...kkk..kk..","......kkaak.",".....kaaaak.","....kaabbk..","....kabk....","....kkk.....","............"],
nails:["............","..kk....kk..",".kcak..kcak.","..kak...kak.","..kak...kak.","..kak...kak.","..kbk...kbk.","...k.....k..","....kk......","...kcak.....","....kak.....","....kbk....."],
chain:["............","...kkk......","..kc.ak.....","..ka.bk.....","...kkkkk....",".....kc.ak..",".....ka.bk..","......kkkkk.","........kc.a","........ka.b",".........kkk","............"],
wheel:["....kk.kk...","...kak.kak..","..kkkkkkkkk.",".kak.kak.kak","kkak.kak.kak",".kkkkcckkkk.",".kak.kak.kak","..kkkkkkkkk.","...kak.kak..","....kk.kk...","............","............"],
stand:["............","....kkkk....","...kcaaak...","....kaak....","....kaak....","....kaak....","....kabk....","....kabk....","...kaaabk...","..kkkkkkkk..",".kaaaaaabbk.",".kkkkkkkkkk."],
rawore:["............","............","....kkk.....","...kccak....","..kcaabakk..","..kaabkcak..",".kcabbkaabk.",".kaaabaabbk.","..kbbbbbbk..","...kkkkkk...","............","............"],
ingot:["............","............","............","....kkkkkk..","...kcccccak.","..kcaaaaabk.",".kcaaaaabbk.",".kaaaaabbk..",".kbbbbbbk...",".kkkkkkk....","............","............"],
gem:["............","....kkkk....","...kccaak...","..kcaaaabk..",".kcaaaaaabk.",".kaaaaaaabk.","..kaaaaabk..","...kaaabk...","....kabk....",".....kk.....","............","............"],
lump:["............","....kkk.....","..kkaaakk...",".kacaaaabk..",".kaaaaaabbk.","kaaacaaaabk.","kaaaaaaabbk.",".kbaaaabbk..","..kkbbbkk...","....kkk.....","............","............"],
shard:["............",".......kk...","......kcak..",".....kcaak..","....kcaabk..","...kcaabk...","..kaaabk....","..kabbk.....","...kkk......","............","............","............"],
stick:["............",".........kk.","........kak.",".......kak..","......kak...",".....kak....","....kak.....","...kak......","..kak.......","..kk........","............","............"],
fiber:["............","..k...k..k..",".kak.kak.kak",".kak.kak.kak","..kakkakkak.","..kakkakkak.","...kakakak..","...kakakak..","....kakak...","....kkkkk...","............","............"],
gel:["............","............",".....kk.....","....kcak....","...kccaak...","..kcaaaaak..",".kcaaaaaabk.",".kaaaaaaabk.","..kbbbbbbk..","...kkkkkk...","............","............"],
bone:["............",".kk......kk.","kcak....kcak","kaabkkkkbaak",".kbaaaaaabk.",".kbaaaaaabk.","kaabkkkkbaak","kcak....kcak",".kk......kk.","............","............","............"],
string:["............","...kkkkkk...","..kaaaaaak..",".kakkkkkkak.",".kak.kk.kak.",".kak.kk.kak.",".kakkkkkkak.","..kaaaaaak..","...kkkkkkk..","..........k.","...........k","............"],
feather:["..........k.",".........kck","........kcak",".......kcak.","......kcak..",".....kcak...","....kcak....","...kcak.....","..kbak......",".kbk........","kk..........","............"],
hide:["............",".kk......kk.","kcakkkkkkaak",".kaaaaaaaak.",".kacaaaaaak.",".kaaaaaabak.",".kaaaaaaaak.",".kaaaaabaak.","kaakkkkkkaak",".kk......kk.","............","............"],
pile:["............","............","............","............",".....kk.....","....kcak....","...kcaaak...","..kcaaaaak..",".kcaaaaaabk.","kaaaaaaaabbk","kkkkkkkkkkkk","............"],
berry:["......kk....",".....kgk....","....kgk.....","..kkkkkkk...",".kcakcakak..",".kaakaakak..","..kkcakkk...","...kaak.....","....kk......","............","............","............"],
apple:["......k.....",".....kgkk...","...kk.kggk..","..kcakkkk...",".kcaaaaaak..",".kaaaaaaabk.",".kaaaaaaabk.",".kaaaaaabbk.","..kaaaabbk..","...kkkkkk...","............","............"],
meat:["............","....kkkk....","...kcaaak...","..kcaaaaak..","..kaaaaaabk.","..kaaaaaabk.","...kaaaabk..","....kbbkk...",".....kwk....","....kwwk....","....kwkk....",".....k......"],
mushroom:["............","...kkkkkk...","..kcaacaak..",".kaaaaaaaak.",".kacaaaacak.",".kkkkkkkkkk.","....kwwk....","....kwwk....","....kwwk....","...kkkkkk...","............","............"],
potion:["....kkkk....","....kWWk....",".....kk.....","....kssk....","...ksaask...","..kscaaabk..","..kaaaaaabk.","..kaaaaaabk.","...kbbbbk...","....kkkk....","............","............"],
bomb:["........f...",".......fk...","......kk....","....kkkkk...","...kcaaaak..","..kcaaaaabk.","..kaaaaaabk.","..kaaaaaabk.","..kaaaaabbk.","...kbbbbbk..","....kkkkk...","............"],
horn:["............","..........kk",".........kck","........kcak",".......kcak.","..kk..kcabk.",".kcakkcabk..",".kaaaaabk...","..kbbbbk....","...kkkk.....","............","............"],
shot:["............","............","....kkk.....","...kcaak....","...kaaabk...","...kaabbk...","....kbbk....","..kk.kk.kk..",".kcak..kcak.",".kabk..kabk.","..kk....kk..","............"],
miniball:["............","....kk......","...kcak.....","...kaak.....","..kcaabk....","..kaaabk....","..kaaabk....","..kbbbbk....","..kkkkkk....","............","............","............"],
flintlock:["............","............","............","...kk.......","..kkkkkkkkk.",".kwwcaaaaaak",".kWwkkkkkkk.","kwwkbk......","kwWk.k......","kwk.........","kkk.........","............"],
blunderbuss:["............","..........kk",".........kck","kk..kkkkkkak","kwkkcaaaaaak","kwwwwkkkkkak","kWwwkbk...kk",".kwWk.k.....","..kkk.......","............","............","............"],
matchlock:["............","............",".....f......","....kk......","kk.kkkkkkkkk","kwkwwcaaaaac","kwwwwkkkkkkk","kWwwkbk.....",".kkkk.k.....","............","............","............"],
hoe:["....kkkkk...","....kcaabk..",".....kkkwk..",".......kwk..","......kwk...",".....kwk....","....kwk.....","...kwk......","..kwk.......",".kwk........","kwk.........","kk.........."],
bucket:["..k......k..",".k.kkkkkk.k.",".kkcssssbkk.","..kcaaaabk..","..kcaaaabk..","..kaaaaabk..","...kaaabk...","...kaaabk...","...kbbbbk...","....kkkk....","............","............"],
seeds:["............","............","...kk..kk...","..kcak.kak..","..kaak..kk..","...kk.kk....","..kk.kcak...",".kcak.kak...",".kaak..kk...","..kk........","............","............"],
wheat:["....k.k.k...","...kckckck..","...kakakak..","....kakak...",".....kwk....",".....kwk....","....kwkwk...","...kwk.kwk..","...kk...kk..","............","............","............"],
onion:[".....kgk....",".....kgk....","....kkgkk...","...kcaaabk..","..kcaaaaabk.","..kaacaaabk.","..kaaaaabbk.","...kaaabbk..","....kkkkk...","............","............","............"],
carrot:[".......kgk..","......kgkgk.",".....kkkkk..","....kcabk...","...kcabk....","..kcabk.....","..kabk......",".kabk.......",".kbk........",".kk.........","............","............"],
bread:["............","............","...kkkkkk...","..kccccccak.",".kcaaacaaabk",".kaacaaacabk",".kaaaaaaaabk","..kbbbbbbbk.","...kkkkkkk..","............","............","............"],
bowl:["............","............","............","............","kkkkkkkkkkkk","kcssssssssak",".kaaaaaaabk.",".kcaaaaaabk.","..kaaaaabk..","...kkkkkk...","............","............"],
fish:["............","............","...kkkk...k.","..kaaaak.kak",".kawaaaakaak",".kaaaaaaaaak",".kbbbbbbkbak","..kbbbbk.kbk","...kkkk...k.","............","............","............"],
rod:["..........kk",".........kak","........kak.",".......kak..","......kak...",".....kak..s.","....kak...s.","...kbk....s.","..kbbk....s.",".kbbk.....s.","kkkk......k.","..........k."],
bill:["..........kk",".........kak","........kak.",".......kak..","......kak...",".....kak....","....kak.....","...kbbk.....","..kbbbk.....","..kbbk......","...kk.......","............"],
antler:["............","..k....k....",".kak..kak...",".kak.kak..k.","..kakak..kak","...kaak.kak.","....kaakak..","....kaak....","....kbbk....","....kbbk....",".....kk.....","............"],
boomerang:["............","..kkk.......",".kaaak......",".kassak.....","..kaaaak....","...kkaaak...",".....kaaak..","......kaaak.",".......kask.","........kak.",".........k..","............"],
orb:["............","....kkkk....","...kccaak...","..kcaaaabk..",".kcaarraabk.",".kaarrrrabk.",".kaarrrrabk.",".kaaarraabk.","..kaaaabbk..","...kbbbbk...","....kkkk....","............"],
door:["...kkkkkk...","...kaaaak...","...kabbak...","...kaaaak...","...kabbak...","...kaaaak...","...kaaack...","...kabbak...","...kaaaak...","...kabbak...","...kaaaak...","...kkkkkk..."]};
const iconCache={},urlCache={};
export function itemIcon(k){if(iconCache[k])return iconCache[k];const it=IT[k];const cv=document.createElement('canvas');cv.width=cv.height=16;const c=cv.getContext('2d');
 if(!it){iconCache[k]=cv;return cv}const ic=it.icon||{};
 if(ic.blk!=null){const[x,y]=atlasXY(ic.blk,ic.v||0);c.drawImage(atlas,x,y,16,16,0,0,16,16)}
 else if(ic.wall!=null){const[x,y]=wallXY(ic.wall,0);c.drawImage(wallAtlas,x,y,16,16,0,0,16,16);c.strokeStyle='rgba(0,0,0,.5)';c.strokeRect(.5,.5,15,15)}
 else if(ic.shape){const m=SH[ic.shape],cols=ic.cols,pal=Object.assign({k:'#1c1820',a:cols[0],b:cols[1],c:cols[2],w:'#8a5a30',W:'#9a6b3f',s:'#d8ecf4',f:'#ffd23a',g:'#3a8a3a'},ic.pal||{});
  for(let y=0;y<12;y++)for(let x=0;x<12;x++){const ch=m[y][x];if(ch==='.')continue;c.fillStyle=pal[ch]||'#f0f';c.fillRect(x+2,y+2,1,1)}}
 iconCache[k]=cv;return cv}
export function iconURL(k){if(!urlCache[k])urlCache[k]=itemIcon(k).toDataURL();return urlCache[k]}
// a block's own picture, or a little tree built from log and leaf tiles, for the Index
export function blockIconURL(id,v=0){const k='#b'+id+':'+v;if(!urlCache[k]){const cv=document.createElement('canvas');cv.width=cv.height=16;const[x,y]=atlasXY(id,v);cv.getContext('2d').drawImage(atlas,x,y,16,16,0,0,16,16);urlCache[k]=cv.toDataURL()}return urlCache[k]}
export function treeIconURL(log,leaf){const k='#t'+log+':'+leaf;if(!urlCache[k]){const cv=document.createElement('canvas');cv.width=48;cv.height=64;const c=cv.getContext('2d');const t=(id,v,X,Y)=>{const[x,y]=atlasXY(id,v);c.drawImage(atlas,x,y,16,16,X,Y,16,16)};
 for(const[X,Y]of[[16,0],[0,16],[16,16],[32,16]])t(leaf,0,X,Y);t(log,0,16,32);t(log,0,16,48);urlCache[k]=cv.toDataURL()}return urlCache[k]}
