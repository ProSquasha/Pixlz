// Pixlz — generating mineshafts: abandoned mining tunnels in the stone caverns.
// Timber-framed corridors with old rails, lanterns and cobwebs; shafts dropping to lower levels on ropes;
// pitfalls crossed by broken bridges; mossy rooms where miners fell, some holding their stores and ore.
import {BID as K,SOLID,B,WID} from './data.js';

export function genMineshafts(o){const {w,W,H,fg,bg,lq,surf,LY,r,ri,fillChest,ugAt,bio}=o;
 const idx=(x,y)=>y*W+x,inb=(x,y)=>x>2&&y>2&&x<W-3&&y<H-3;
 w.mines=[];
 const rects=[];const mark=(x0,y0,x1,y1)=>rects.push([Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1)]);
 const busy=(x,y)=>{const id=fg[idx(x,y)],b=B[id];return id===K.bedrock||(b&&(b.chest||b.station||b.door||b.bed))||(w.under&&w.under.length&&ugAt(w,x,y,6))};
 const air=(x,y)=>{if(!inb(x,y)||busy(x,y))return;const i=idx(x,y);fg[i]=0;lq[i]=0};
 const solidAt=(x,y)=>SOLID[fg[idx(x,y)]];
 const top=x=>surf[Math.max(0,Math.min(W-1,x))]+28,low=LY.slate-12;
 let budget=0,cold=false;
 // under the mountains and the tundra it's too cold for plants: ice and icicles instead
 const MOSS=()=>cold?(r()<.6?K.ice:K.snow):K.moss_block;
 const hang=(x,y,L)=>{if(!cold){for(let k=0;k<L;k++)if(!fg[idx(x,y+k)])fg[idx(x,y+k)]=K.vine;return}for(let k=0;k<L;k++){if(fg[idx(x,y+k)])return;fg[idx(x,y+k)]=k===L-1?K.icicle_tip:k===0?K.icicle:K.icicle_mid}};
 // a horizontal tunnel, three tall, framed with timber every few blocks
 function corridor(x,y,dir,len,depth){const xs=x;let steps=0;
  for(let k=0;k<len;k++,x+=dir){if(!inb(x,y)||x<20||x>W-20||y<top(x)||y>low||busy(x,y)||busy(x,y-2))break;
   if(k>8&&k%ri(14,22)===0&&r()<.4&&y+1<low){y++;steps++}// the floor steps down now and then
   for(let yy=y-2;yy<=y;yy++)air(x,yy);
   // where the tunnel crosses a cave, the miners laid a bridge (half rotted away)
   if(!solidAt(x,y+1)){if(!fg[idx(x,y+1)]&&r()<.65)fg[idx(x,y+1)]=K.platform}
   else{const v=r();if(v<.55&&!fg[idx(x,y)])fg[idx(x,y)]=K.old_rail;else if(v<.6)fg[idx(x,y+1)]=MOSS()}
   if(solidAt(x,y-3)&&r()<.18)fg[idx(x,y-3)]=MOSS();
   // timber frames: two posts under a plank beam
   if(k%6===2&&solidAt(x,y+1)&&solidAt(x+2*dir,y+1)){for(const px of[x,x+2*dir])for(let yy=y-2;yy<=y;yy++)if(!fg[idx(px,yy)]||fg[idx(px,yy)]===K.old_rail)fg[idx(px,yy)]=K.mine_support;for(let d=0;d<=2;d++)fg[idx(x+d*dir,y-3)]=K.planks;
    if(r()<.3&&!fg[idx(x+dir,y-2)])fg[idx(x+dir,y-2)]=r()<.75?K.lantern:K.cobweb}
   else if(r()<.05&&!fg[idx(x,y-2)])fg[idx(x,y-2)]=K.cobweb;
   if(r()<(cold?.1:.07)&&solidAt(x,y-3)&&!fg[idx(x,y-2)])hang(x,y-2,cold?ri(1,2):1);
   if(r()<.012&&!fg[idx(x,y)]&&solidAt(x,y+1))fg[idx(x,y)]=K.skeletal_remains;
   if(r()<.01&&!fg[idx(x,y)]&&solidAt(x,y+1))fg[idx(x,y)]=K.old_minecart;
   // things that branch off along the way
   if(k>10&&k<len-6&&budget>0&&r()<.035){const v=r();budget--;
    if(v<.3)pit(x+dir,y,dir);
    else if(v<.68&&depth<4)shaft(x,y,depth);
    else room(x,y,dir,false)}}
  mark(xs,y-3,x,y+1);
  if(budget>0&&r()<.55){budget--;room(x,y,dir,r()<.6)}}
 // a pitfall: the tunnel floor gives way to a drop, with only scraps of a bridge across
 function pit(x,y,dir){const wd=ri(4,7),dp=ri(8,14);for(let k=0;k<wd;k++){const X=x+k*dir;for(let yy=y-2;yy<=y+dp;yy++)air(X,yy)}
  const keep=new Set();for(let k=0;k<wd;k++)if((k<2||k>=wd-1)&&r()<.75)keep.add(k);for(const k of keep)fg[idx(x+k*dir,y+1)]=K.platform;
  for(let k=0;k<wd;k++)if(solidAt(x+k*dir,y+dp+1)&&r()<.25)fg[idx(x+k*dir,y+dp)]=K.skeletal_remains;
  mark(x,y-2,x+(wd-1)*dir,y+dp)}
 // a vertical shaft down to another level, with a rope hanging in it
 function shaft(x,y,depth){const dp=ri(10,22),dir=r()<.5?-1:1;if(y+dp>low)return;for(let yy=y-2;yy<=y+dp;yy++){air(x,yy);air(x+1,yy)}
  for(let yy=y-2;yy<=y+dp-1;yy++)if(!fg[idx(x,yy)])fg[idx(x,yy)]=K.rope;for(let yy=y;yy<=y+dp;yy+=5){fg[idx(x+1,yy)]=0;if(solidAt(x+2,yy))fg[idx(x+2,yy)]=K.planks}
  mark(x,y-2,x+1,y+dp);corridor(x+(dir>0?2:-1),y+dp,dir,ri(50,120),depth+1)}
 // a mossy room off the tunnel; sometimes the miners' store, with a chest and a little ore left in the walls
 function room(x,y,dir,loot){const rw=ri(9,15),rh=ri(5,7),x0=dir>0?x:x-rw+1;
  for(let X=x0;X<x0+rw;X++)for(let Y=y-rh+1;Y<=y;Y++)if(busy(X,Y))return;
  for(let X=x0;X<x0+rw;X++){for(let Y=y-rh+1;Y<=y;Y++){air(X,Y);if(bg[idx(X,Y)])bg[idx(X,Y)]=WID.wood_wall}if(!solidAt(X,y+1))fg[idx(X,y+1)]=K.planks;if(!solidAt(X,y-rh))fg[idx(X,y-rh)]=K.planks}
  // posts at both walls and a beam across
  for(const px of[x0,x0+rw-1])for(let Y=y-rh+1;Y<=y;Y++)fg[idx(px,Y)]=K.mine_support;for(let X=x0;X<x0+rw;X++)fg[idx(X,y-rh)]=K.planks;
  // moss over the walls and floor, vines from the beam
  for(let X=x0-1;X<=x0+rw;X++)for(const Y of[y+1,y+2,y-rh-1])if(solidAt(X,Y)&&fg[idx(X,Y)]!==K.planks&&r()<.5)fg[idx(X,Y)]=MOSS();
  for(let X=x0+1;X<x0+rw-1;X++){const v=r();if(v<.25)hang(X,y-rh+1,ri(1,3));else if(v<.32)fg[idx(X,y-rh+1)]=K.cobweb;if(!cold&&r()<.35&&!fg[idx(X,y)])fg[idx(X,y)]=K.moss_carpet}
  fg[idx(x0+1+ri(0,rw-4),y)]=K.skeletal_remains;if(r()<.5)fg[idx(x0+Math.floor(rw/2),y-rh+1)]=K.lantern;
  if(loot){const cx=x0+ri(2,rw-3);fg[idx(cx,y)]=K.chest;fillChest(w,cx,y,'mine',r);if(r()<.35){const c2=cx+(cx+2<x0+rw-1?2:-2);if(!fg[idx(c2,y)]||fg[idx(c2,y)]===K.moss_carpet){fg[idx(c2,y)]=K.chest;fillChest(w,c2,y,'mine',r)}}
   // a few ore blocks the miners never got to: mostly coal, copper and tin, some iron, gold only rarely
   const n=ri(2,5);for(let k=0;k<n;k++){const v=r(),ore=v<.4?K.coal_ore:v<.65?K.copper_ore:v<.87?K.tin_ore:v<.97?K.iron_ore:K.gold_ore;
    const sides=[[x0-1,y-ri(0,rh-1)],[x0+rw,y-ri(0,rh-1)],[x0+ri(0,rw-1),y+1]],[ox,oy]=sides[Math.floor(r()*3)];if(inb(ox,oy)&&solidAt(ox,oy)&&!busy(ox,oy))fg[idx(ox,oy)]=ore}
   if(r()<.5){const mx=x0+ri(2,rw-3);if(!fg[idx(mx,y)])fg[idx(mx,y)]=K.old_minecart}}
  mark(x0,y-rh,x0+rw-1,y+1)}
 // fewer mineshafts than before, but each one far bigger and longer
 const count=Math.max(3,Math.round(W/1100));let made=0;
 for(let tries=0;tries<count*6&&made<count;tries++){const x=ri(80,W-80),y=ri(top(x)+6,low-4);if(y<=top(x)||busy(x,y)||(w.under&&w.under.length&&ugAt(w,x,y,40)))continue;
  if(w.mines.some(m=>Math.abs(m[0]-x)<300&&Math.abs(m[1]-y)<60))continue;
  cold=bio&&(bio[x]===6||bio[x]===4);budget=ri(12,20);rects.length=0;const dir=r()<.5?-1:1;corridor(x,y,dir,ri(100,200),0);corridor(x-dir,y,-dir,ri(70,150),0);
  if(rects.length){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const R of rects){a=Math.min(a,R[0]);b=Math.min(b,R[1]);c=Math.max(c,R[2]);d=Math.max(d,R[3])}w.mines.push([x,y,a,b,c,d,rects.map(R=>R.slice())]);made++}}
}
// is this tile inside a mineshaft's tunnels or rooms?
export function mineAt(W,x,y){for(const m of W.mines||[]){if(x<m[2]-2||x>m[4]+2||y<m[3]-2||y>m[5]+2)continue;for(const R of m[6])if(x>=R[0]-1&&x<=R[2]+1&&y>=R[1]-1&&y<=R[3]+1)return m}return null}
