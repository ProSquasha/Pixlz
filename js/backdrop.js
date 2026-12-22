// Pixlz — pixel-art sky and parallax backdrops, one look per surface biome.
// Everything is drawn into a small canvas (one cell = one texture pixel on screen) and scaled up without smoothing,
// so the backdrop has the same chunky pixels as the blocks.
import {makeNoise,clamp,hash2} from './util.js';
import {G} from './entities.js';
import {WX} from './weather.js';
import {seasonLook,snowCover} from './seasonfx.js';
const PN=makeNoise(4242);
let cv=null,c=null;const LY=[[],[]];
let cur=-1,prev=-1,fade=1;
const hex=s=>{if(s[0]!=='#'){const m=s.match(/\d+/g);return[+m[0],+m[1],+m[2]]}const n=parseInt(s.slice(1),16);return[n>>16,n>>8&255,n&255]};
const mixA=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=a=>`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`;
const NIGHT=hex('#10142a'),GREY=hex('#8a919c'),STORM=hex('#3e434e'),WHITE=hex('#ffffff'),FLASH=hex('#e8ecff');

// layers back to front: colour, generator, amplitude (in pixels for a 240-pixel-tall view), features
const BD={
 1:[{c:'#8cbc70',g:'roll',a:26},{c:'#6ea656',g:'roll',a:15,f:[['oak',.22,70]]},{c:'#579640',g:'roll',a:7,f:[['tuft',.6,14],['bush',.18,46]]}],
 2:[{c:'#62a058',g:'roll',a:28,f:[['pine',.85,12]]},{c:'#43823f',g:'roll',a:16,f:[['pine',.8,15],['oak',.3,40]]},{c:'#2f6633',g:'roll',a:8,f:[['oak',.75,26]]}],
 3:[{c:'#e2b882',g:'mesa',a:34},{c:'#dcb47c',g:'dune',a:15},{c:'#c99c60',g:'dune',a:8,f:[['cactus',.32,40],['dead',.12,60]]}],
 4:[{c:'#b8c8da',g:'peaks',a:52,snow:.5},{c:'#dce8f2',g:'roll',a:17,f:[['snowpine',.6,16]]},{c:'#f2f6fa',g:'roll',a:6,f:[['snowpine',.2,40]]}],
 5:[{c:'#4e8e50',g:'roll',a:32,f:[['canopy',.6,26]]},{c:'#387a3c',g:'roll',a:16,f:[['canopy',.75,30]]},{c:'#286230',g:'roll',a:7,f:[['fern',.85,10]]}],
 6:[{c:'#a2acbc',g:'peaks',a:120,snow:.58},{c:'#808a9a',g:'peaks',a:66,snow:.72},{c:'#606a7a',g:'rocky',a:22,f:[['pine',.25,22]]}],
 7:[{c:'#6e8060',g:'roll',a:12},{c:'#56683f',g:'flat',a:5,f:[['deadtree',.45,34]]},{c:'#3c4c30',g:'flat',a:3,f:[['reed',.75,9]]}],
 0:[{c:'#78a8cc',g:'flat',a:2,f:[['isle',.07,180]]},{c:'#5a92bc',g:'waves',a:2},{c:'#4078a8',g:'waves',a:3}]};

function gen(g,u,L,a){switch(g){
 case'roll':return clamp(PN.fbm(u*.0032+L*9.1,L*1.7,3)*.9+.5,0,1)*a;
 case'mesa':{const v=clamp(PN.fbm(u*.0021,4.4,3)*1.8+.45,0,1);return Math.round(v*3)/3*a}
 case'dune':return(Math.sin(u*.0075+L*2)*.5+.5)*a*.65+clamp(PN.fbm(u*.004,L+2,2)+.5,0,1)*a*.35;
 case'peaks':{const r=1-Math.abs(PN.n2(u*.0036,L*3.3));return(r*r*.82+clamp(PN.fbm(u*.011,L+7,2)+.5,0,1)*.18)*a}
 case'rocky':return clamp(PN.fbm(u*.006,L+11,3)*.9+.5,0,1)*a*.8+Math.abs(PN.n2(u*.03,L))*a*.25;
 case'flat':return clamp(PN.fbm(u*.004,L+3,2)+.5,0,1)*a;
 case'waves':return(Math.sin(u*.045+G.tick*.025+L)*.5+.5)*a}}

// tiny pixel sprites, drawn upward from the ground point (x,y)
function R(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function feature(t,x,y,s,dark,lite,k){const S=v=>Math.max(1,Math.round(v*s));
 switch(t){
 case'pine':{const h=S(9+k*6),tw=S(4);R(dark,x,y-S(2),1,S(2));for(let i=0;i<h;i++){const w=1+Math.floor(i*tw/h)*2;R(dark,x-(w>>1),y-S(2)-h+i,w,1)}R(lite,x,y-S(2)-h,1,1);break}
 case'snowpine':{const h=S(9+k*6),tw=S(4);R(dark,x,y-S(2),1,S(2));for(let i=0;i<h;i++){const w=1+Math.floor(i*tw/h)*2,yy=y-S(2)-h+i;R(dark,x-(w>>1),yy,w,1);if(i%3===0)R('#f4f8fc',x-(w>>1),yy,Math.max(1,w-1),1)}break}
 case'oak':{const r=S(3+k*2),th=S(3);R(dark,x,y-th,1,th);for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*1.15);R(dark,x-w,y-th-r+j,w*2+1,1)}R(lite,x-Math.round(r*.4),y-th-r-Math.round(r*.6),Math.max(1,Math.round(r*.6)),1);break}
 case'bush':{const r=S(2+k);for(let j=0;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*1.4);R(dark,x-w,y-j-1,w*2+1,1)}break}
 case'tuft':R(dark,x,y-2,1,2);R(dark,x-1,y-1,1,1);R(dark,x+1,y-1,1,1);break;
 case'fern':R(dark,x,y-3,1,3);R(dark,x-2,y-2,2,1);R(dark,x+1,y-3,2,1);R(dark,x-1,y-4,1,1);break;
 case'cactus':{const h=S(6+k*4);R(dark,x,y-h,S(2),h);R(dark,x-S(2),y-Math.round(h*.6),S(2),1);R(dark,x-S(2),y-Math.round(h*.6)-S(2),1,S(2));R(dark,x+S(2),y-Math.round(h*.45),S(2),1);R(dark,x+S(3),y-Math.round(h*.45)-S(2),1,S(2));R(lite,x,y-h,1,h);break}
 case'dead':R(dark,x,y-3,1,3);R(dark,x-2,y-2,2,1);R(dark,x+1,y-3,2,1);break;
 case'canopy':{const th=S(10+k*6),r=S(4+k*2);R(dark,x,y-th,S(1.5),th);for(let j=-Math.round(r*.6);j<=Math.round(r*.6);j++){const w=Math.round(Math.sqrt(r*r-(j/.6)*(j/.6)*.36)*1.7);R(dark,x-w,y-th-Math.round(r*.4)+j,w*2+1,1)}R(lite,x-r,y-th-Math.round(r*.9),Math.round(r*.9),1);break}
 case'deadtree':{const h=S(10+k*6);R(dark,x,y-h,1,h);for(let i=0;i<3;i++){const by=y-h+Math.round(h*(.15+i*.22)),d=i%2?1:-1,l=S(3-i*.6);for(let j=1;j<=l;j++)R(dark,x+d*j,by-j,1,1)}break}
 case'bareoak':{const r=S(3+k*2),th=S(3)+r;R(dark,x,y-th,1,th);for(let i=0;i<4;i++){const by=y-th+Math.round(r*(.1+i*.35)),d=i%2?1:-1,l=Math.max(1,r-i);for(let j=1;j<=l;j++)R(dark,x+d*j,by-j+1,1,1)}R(dark,x-1,y-th-1,3,1);if(lite!==dark)for(let i=0;i<3;i++)R(lite,x-r+i*r,y-th-1+(i%2),2,1);break}
 case'reed':{const h=S(4+k*3);R(dark,x,y-h,1,h);R('#6a4a2a',x,y-h,1,S(2));break}
 case'isle':{const w=S(10);for(let j=0;j<4;j++)R(dark,x-w+j*2,y-j,(w-j*2)*2,1);R('#6a5232',x+1,y-10,1,6);R(dark,x-2,y-11,6,1);R(dark,x-1,y-12,3,1);break}}}

const CL=[];for(let i=0;i<34;i++){const w=14+Math.random()*30,bumps=[];for(let b=0;b<3+(w/8|0);b++)bumps.push([Math.random(),.35+Math.random()*.65]);CL.push({x:Math.random()*2400,y:Math.random(),w,bumps,v:.06+Math.random()*.12})}
const STARS=[];for(let i=0;i<120;i++)STARS.push([Math.random(),Math.random()*.6,Math.random()]);

// one parallax layer into its own canvas, on a whole-pixel grid; the leftover fraction is applied when it is drawn,
// so the backdrop glides smoothly instead of stepping a whole pixel at a time
function drawLayer(g,bio,L,bw,bh,ps,z,camx,vOff,k,day,skyLow){const set=BD[bio]||BD[1],Ly=set[L];g.clearRect(0,0,bw+2,bh+2);if(!Ly)return[0,0];const save=c;c=g;
 const dk=day*(1-WX.d*.55)+WX.flash*.4,f=.1+L*.14,a=Ly.a*k;
 const sh=camx*f*z/ps,si=Math.floor(sh),fx=sh-si,bF=bh*(.43+L*.085)-vOff/ps*(1+L*.6),base=Math.floor(bF),fy=bF-base;
 // the seasons: golden in fall, snowed over in winter (once snow lies), fresh in spring; tundra greens up in summer
 const SL=seasonLook(),temp=bio===1||bio===2||bio===7,sn=temp||bio===4?snowCover(bio):0;let col=hex(Ly.c);
 if(temp){if(SL.turn>0)col=mixA(col,hex(bio===7?'#8a7a48':'#b49a4c'),.38*Math.min(1,SL.turn+SL.bare*.5));if(SL.q.name==='spring')col=mixA(col,hex('#9ad46e'),.18*(1-SL.bare))}
 if(bio===4&&SL.lush>0)col=Ly.snow?mixA(col,hex('#8a9cae'),SL.lush*.5):mixA(col,hex(['#a8c08c','#8cb070','#7aa060'][L]),SL.lush*.85);
 const snL=Ly.snow?Ly.snow+(bio===4?SL.lush*.25:0):0;
 if(sn>0&&!Ly.snow)col=mixA(col,hex('#e6eef6'),sn*[.55,.7,.8][L]);
 col=mixA(col,skyLow,[.42,.2,0][L]);col=mixA(col,NIGHT,clamp(1-dk,0,.82));if(WX.c>.5)col=mixA(col,GREY,(WX.c-.5)*.3);
 const fill=css(col),edge=css(mixA(col,WHITE,.12)),dark=css(mixA(col,[10,14,20],.28)),lite=css(mixA(col,WHITE,.18)),snow=css(mixA(mixA(hex('#f2f6fa'),skyLow,[.3,.12,0][L]),NIGHT,clamp(1-dk,0,.8)));
 const uOf=X=>(X-bw/2+si)*ps/z;
 for(let X=0;X<=bw+1;X++){const h=gen(Ly.g,uOf(X),L,a),top=Math.round(base-h);g.fillStyle=fill;g.fillRect(X,top,1,bh+2-top);g.fillStyle=edge;g.fillRect(X,top,1,1);
  if(snL&&h>a*snL){g.fillStyle=snow;g.fillRect(X,top,1,Math.max(1,Math.round((h-a*snL)*.9)))}}
 if(Ly.f)for(const[t,dens,S0]of Ly.f){const S=S0*(1+L*.15)*ps/z,uL=uOf(-20),uR=uOf(bw+20),k0=Math.floor(uL/S),k1=Math.ceil(uR/S);
  for(let q=k0;q<=k1;q++){if(hash2(q,L*7+bio*13+t.length)>dens)continue;const u0=q*S+hash2(q,99+L)*S*.8,X=Math.round(u0*z/ps-si+bw/2),y=Math.round(base-gen(Ly.g,u0,L,a));
   let ft=t,dk2=dark,lt2=lite;const hq=hash2(q,L*5+3);
   if(temp&&(t==='oak'||t==='bush')){if(SL.bare>hq){if(t==='bush'){if(sn>hq)continue}else{ft='bareoak';dk2=css(mixA(mixA(hex('#4a3a2c'),skyLow,[.42,.2,0][L]),NIGHT,clamp(1-dk,0,.82)));lt2=sn>.3?snow:dk2}}
    else if(SL.turn>hash2(q,L*5+4)){const P=['#c8702a','#d8a432','#a8402a'][(hash2(q,11)*3)|0];dk2=css(mixA(mixA(hex(P),skyLow,[.42,.2,0][L]),NIGHT,clamp(1-dk,0,.82)));lt2=css(mixA(hex(P),WHITE,.25))}}
   if(t==='tuft'&&(sn>.4||(temp&&SL.q.name==='winter')))continue;
   if(t==='pine'&&sn>.3&&temp)ft='snowpine';if(t==='snowpine'&&bio===4&&SL.lush>.5)ft='pine';
   feature(ft,X,y+1,[.55,.8,1.05][L]*Math.max(.7,k),dk2,lt2,hash2(q,7))}}
 if(bio===7&&L===1){g.fillStyle=css(mixA(mixA(hex('#b8c4b0'),NIGHT,clamp(1-dk,0,.8)),skyLow,.3));g.globalAlpha=.35;for(let y=base-3;y<base+6;y+=2)g.fillRect(0,y,bw+2,1);g.globalAlpha=1}
 c=save;return[fx,fy]}

export function drawBackdrop(ctx,W_,H_,o){const z=o.z,ps=Math.max(2,Math.round(2*z)),bw=Math.ceil(W_/ps)+1,bh=Math.ceil(H_/ps)+1,k=bh/240;
 if(!cv||cv.width!==bw||cv.height!==bh){cv=document.createElement('canvas');cv.width=bw;cv.height=bh;c=cv.getContext('2d');for(const set of LY){set.length=0;for(let i=0;i<3;i++){const e=document.createElement('canvas');e.width=bw+2;e.height=bh+2;set.push({cv:e,g:e.getContext('2d')})}}}
 const g=c,day=o.day;
 // sky: banded gradient, greyed by cloud cover, lit by lightning
 let s0=hex(o.sc0),s1=hex(o.sc1);const cov=clamp((WX.c-.25)/.75,0,1),grey=mixA(GREY,STORM,clamp(WX.d/.45,0,1));
 s0=mixA(s0,mixA(grey,NIGHT,clamp(1-day,0,.85)),cov*.8);s1=mixA(s1,mixA(grey,NIGHT,clamp(1-day,0,.8)),cov*.7);
 if(WX.flash){s0=mixA(s0,FLASH,WX.flash*.7);s1=mixA(s1,FLASH,WX.flash*.55)}
 const BANDS=14;for(let y=0;y<bh;y++){const f=y/bh*BANDS,b=Math.floor(f),fr=f-b,bb=fr>.72&&y%2?b+1:b;g.fillStyle=css(mixA(s0,s1,Math.min(1,bb/(BANDS-1))));g.fillRect(0,y,bw,1)}
 const clear=1-cov;
 if(day<.6&&clear>.05){const a=clamp((.6-day)/.35,0,1)*clear;g.fillStyle='#fff';for(const s of STARS){g.globalAlpha=a*(.35+.65*Math.abs(Math.sin(G.tick*.01+s[2]*9)));g.fillRect(Math.floor(s[0]*bw),Math.floor(s[1]*bh),1,1)}g.globalAlpha=1}
 // distant lightning
 const B2=WX.bgBolt;if(B2){const a=Math.min(1,B2.life/8)*B2.b;const P=q=>[Math.round(q[0]*bw),Math.round(q[1]*bh)];
  const seg=(pts,col)=>{g.fillStyle=col;for(let i=1;i<pts.length;i++){const[x0,y0]=P(pts[i-1]),[x1,y1]=P(pts[i]);const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let j=0;j<=n;j++)g.fillRect(Math.round(x0+(x1-x0)*j/n),Math.round(y0+(y1-y0)*j/n),1,1)}};
  g.globalAlpha=a*.35;g.fillStyle='#c8d4ff';const[gx]=P(B2.pts[0]);g.fillRect(gx-6,0,12,Math.round(bh*.5));g.globalAlpha=a;seg(B2.pts,'#ffffff');g.globalAlpha=a*.8;for(const f of B2.forks)seg(f,'#dfe6ff');g.globalAlpha=1}
 ctx.imageSmoothingEnabled=false;ctx.drawImage(cv,0,0,bw*ps,bh*ps);
 // sun, moon and clouds are drawn at full resolution in pixel-sized blocks, so they drift smoothly
 const B=(col,x,y,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x*ps,y*ps,w*ps,h*ps)};
 const ang=o.t*Math.PI*2,sx=(W_*.5-Math.cos(ang)*W_*.45)/ps,sy=(H_*.85-Math.sin(ang)*H_*.75)/ps,ss=Math.max(4,Math.round(7*k));
 ctx.globalAlpha=clamp(1-cov*1.15,0,1);
 if(o.t<.52){B('rgba(255,240,170,.25)',sx-ss,sy-ss,ss*2,ss*2);B('#fff3b0',sx-(ss>>1)-1,sy-(ss>>1)-1,ss+2,ss+2);B('#fffbe0',sx-(ss>>1)+1,sy-(ss>>1),2,2)}
 else{const mx=(W_*.5-Math.cos(ang-Math.PI)*W_*.45)/ps,my=(H_*.85-Math.sin(ang-Math.PI)*H_*.75)/ps,ms=Math.max(4,Math.round(6*k));B('#e8eef8',mx-(ms>>1),my-(ms>>1),ms,ms);B('#c4ccd8',mx-1,my-1,2,2);B('#c4ccd8',mx+1,my+1,1,1)}
 ctx.globalAlpha=1;
 const vOff=o.vOff,n=Math.round(6+WX.c*28),cloudC=mixA(mixA(hex('#ffffff'),grey,clamp(cov*1.1,0,1)),NIGHT,clamp(1-day,0,.75)),shade=mixA(cloudC,[30,34,50],.22),hi=mixA(cloudC,WHITE,.25);
 for(let i=0;i<n&&i<CL.length;i++){const q=CL[i];q.x+=q.v*(1+Math.abs(WX.wind)*5)*(WX.dir||1);const span=bw+120,w=Math.round(q.w*k*.8*(1+WX.c*.6)),x=((q.x-o.camx*.04/ps)%span+span)%span-60,y=q.y*bh*(.18+WX.c*.12)+4-vOff*.3/ps,h=Math.max(3,Math.round(w*.28));
  B(css(cloudC),x,y,w,h);for(const[bx,bhh]of q.bumps){const r=Math.round(h*bhh);B(css(cloudC),x+Math.round(bx*(w-r*2)),y-r,r*2,r)}
  B(css(shade),x,y+h-1,w,1);B(css(hi),x+1,y-1,Math.round(w*.4),1)}
 if(WX.c>.6){const dh=bh*.22*(WX.c-.6)/.4,sc=G.tick*.002*(WX.dir||1)*30;ctx.fillStyle=css(mixA(cloudC,[40,44,56],.15));const off=sc-Math.floor(sc);for(let X=-1;X<=bw;X++){const e=dh+Math.round((PN.n2((X+Math.floor(sc))*.07,3)+.5)*6*k);ctx.fillRect((X-off)*ps,0,ps+.5,e*ps)}}
 // biome layers, cross-faded when you walk into a new biome
 if(o.bio!==cur){prev=cur;cur=o.bio;fade=prev<0?1:0}fade=Math.min(1,fade+.02);
 const low=mixA(s1,s0,.15);
 for(let L=0;L<3;L++){
  if(fade<1&&prev>=0){const e=LY[1][L],[fx,fy]=drawLayer(e.g,prev,L,bw,bh,ps,z,o.camx,vOff,k,day,low);ctx.globalAlpha=1-fade;ctx.drawImage(e.cv,-fx*ps,fy*ps,(bw+2)*ps,(bh+2)*ps)}
  const e=LY[0][L],[fx,fy]=drawLayer(e.g,cur,L,bw,bh,ps,z,o.camx,vOff,k,day,low);ctx.globalAlpha=fade<1&&prev>=0?fade:1;ctx.drawImage(e.cv,-fx*ps,fy*ps,(bw+2)*ps,(bh+2)*ps)}
 ctx.globalAlpha=1}

// ---- under the sea: the sky gives way to deepening water, with the shapes of each biome far off in the blue ----
// drawn at a quarter of screen size and scaled up, so it stays chunky like the rest of the backdrop
let ucv=null,uc=null;
const UWC=[['#5ab4e0','#2a6ab0'],['#4aa4cc','#24609c'],['#5aacd8','#2a64a8'],['#3a9a74','#1c4a3a'],['#7aa8c4','#3a5a80'],['#3a84c0','#1a3a70'],['#5a8a7a','#2a4040'],['#2a70c0','#0e2a60']];
export function drawUnderwater(ctx,W_,H_,o){const S=4,w=Math.ceil(W_/S),h=Math.ceil(H_/S);
 if(!ucv||ucv.width!==w||ucv.height!==h){ucv=document.createElement('canvas');ucv.width=w;ucv.height=h;uc=ucv.getContext('2d')}
 const c=uc,top=Math.max(0,Math.floor(o.seaPx/S));c.clearRect(0,0,w,h);if(top>=h)return;
 const pal=UWC[o.bio]||UWC[0],A=hex(pal[0]),B=hex(pal[1]),DARK=[4,8,18],day=.35+.65*o.day;
 // depth (in blocks below the surface) of each row of the view
 const depthAt=py=>((py*S-H_/2)/o.z+o.camy)/16-o.sea;
 for(let py=top;py<h;py++){const d=Math.max(0,depthAt(py));let col=d<60?mixA(A,B,d/60):d<160?mixA(B,DARK,(d-60)/100*.75):mixA(mixA(B,DARK,.75),DARK,Math.min(1,(d-160)/120));col=col.map(v=>v*day);c.fillStyle=css(col);c.fillRect(0,py,w,1)}
 // far-off shapes, drifting slowly with the view
 const par=o.camx*.15/S,silC=d=>css(mixA(B,DARK,Math.min(1,.35+d/200)).map(v=>v*day*.85));
 const floorRow=h-1,room=Math.max(0,h-top-6),clipTop=top+6;c.save();c.beginPath();c.rect(0,clipTop,w,h-clipTop);c.clip();
 if(o.bio===3){// kelp stalks reaching up out of the gloom
  for(let i=0;i<40;i++){const x=((i*53-par)%(w+40)+w+40)%(w+40)-20,ht=room*(.5+((i*37)%50)/100);c.fillStyle=silC(40+(i%3)*20);for(let y=0;y<ht;y++){const sw=Math.round(Math.sin((y+o.t*.03+i)*.12)*1.5);c.fillRect(x+sw,floorRow-y,i%4?1:2,1)}}}
 else if(o.bio===5){// stone spires
  for(let i=0;i<14;i++){const x=((i*97-par*.8)%(w+80)+w+80)%(w+80)-40,ht=room*(.3+((i*41)%60)/100),bw=8+(i*13)%14;c.fillStyle=silC(80);for(let y=0;y<ht;y++){const ww=Math.max(1,Math.round(bw*(1-y/ht)));c.fillRect(x-ww/2,floorRow-y,ww,1)}}}
 else if(o.bio===6){// sargasso hanging from the surface
  if(top>0||o.seaPx>-200)for(let i=0;i<60;i++){const x=((i*29-par)%(w+20)+w+20)%(w+20)-10,len=4+(i*17)%14;c.fillStyle=css(mixA(hex('#6a6a3a'),B,.5).map(v=>v*day));for(let y=0;y<len;y++)c.fillRect(x+Math.round(Math.sin((y+i)*.6)),top+y,1,1)}}
 else if(o.bio!==7){// reef mounds along the bottom, with coral fans on top
  for(let i=0;i<24;i++){const x=((i*61-par)%(w+60)+w+60)%(w+60)-30,ht=Math.min(room*.5,6+(i*23)%14),bw=10+(i*31)%20;c.fillStyle=silC(30);for(let y=0;y<ht;y++){const ww=Math.round(bw*Math.sqrt(1-y/ht));c.fillRect(x-ww/2,floorRow-y,ww,1)}if(o.bio!==4){c.fillStyle=silC(10);c.fillRect(x-1,floorRow-ht-3,1,3);c.fillRect(x+2,floorRow-ht-2,1,2)}}}
 c.restore();
 // shafts of sunlight near the surface
 if(o.day>.4){for(let i=0;i<7;i++){const x0=((i*71+o.t*.05-par*.3)%(w+60)+w+60)%(w+60)-30,len=Math.min(h-top,90);c.globalAlpha=.07*o.day;c.fillStyle='#ffffff';for(let y=0;y<len;y++){const d=depthAt(top+y);if(d>70)break;c.fillRect(x0+y*.35,top+y,3+(i%3),1)}c.globalAlpha=1}}
 // drifting specks: bubbles near the top, marine snow in the deep
 for(let i=0;i<70;i++){const x=((i*37+Math.sin(o.t*.01+i)*4-par*1.4)%w+w)%w,y=top+((i*53+o.t*(.05+(i%5)*.02))%(h-top+1));const d=depthAt(y);c.fillStyle=d>60?'rgba(200,210,220,.35)':'rgba(220,240,255,.4)';c.fillRect(x|0,y|0,1,1)}
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(ucv,0,0,w*S,h*S);ctx.restore()}
