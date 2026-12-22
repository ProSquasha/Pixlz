// Pixlz — blood: splats on the ground and walls where creatures are hurt or killed. They fade a little after
// the creature dies. Each kind of creature bleeds its own colour, and some don't bleed at all.
import {TS,SOLID,MOB,UGVAR,UGFLAV} from './data.js';
import {G} from './entities.js';

const UNDEAD=new Set(['zombie','frostbitten','stranded','mummy','castaway']);
const BLACK=new Set(['imp','wraith']);
const NONE=new Set(['skeleton','sentinel','spore_pod','fairy']);
const SLIMES=new Set(['slime','lava_slime','desert_slime','ice_slime']);
const UGLIFE=new Set(['nibbler','longeye','striker','lantern_fly','ammonite','glow_moth','bloom_mother','trap_jaw','ug_heart','seeker','enforcer']);
const MAX=320;

// what colour a creature bleeds, and whether it glows; null for none
function bloodOf(m){const t=m.type;if(NONE.has(t))return null;
 if(UGLIFE.has(t)){const g=(m.v>0&&m.d.fish&&UGVAR[m.v]?UGVAR[m.v].g:0)||m.gc||(m.fl&&UGFLAV[m.fl]&&UGFLAV[m.fl].g)||m.d.glow||'#ff9a3a';return{c:g,glow:true}}
 if(SLIMES.has(t))return{c:m.d.col||'#5ad65a',glow:t==='lava_slime'};
 if(t==='golem')return{c:'#ffd23a',glow:true};
 if(BLACK.has(t))return{c:'#0c0a10',glow:false};
 if(UNDEAD.has(t))return{c:'#6e5f78',glow:false};
 if(t==='missing')return{c:'#8a0e0e',glow:false};
 if(m.d.animal)return{c:'#8a1010',glow:false};
 return null}

// splats land on the floor under a creature and on any wall right beside it
function splat(m,amount,B){const W=G.world;if(!W||!G.blood)return;const cx=m.x+m.w/2,tx=Math.floor(cx/TS),fy=Math.floor((m.y+m.h+2)/TS),my=Math.floor((m.y+m.h/2)/TS);
 const add=(x,y,face,n)=>{if(x<0||y<0||x>=W.w||y>=W.h||!SOLID[W.get(x,y)])return;let d=G.blood.find(q=>q.x===x&&q.y===y&&q.face===face&&q.owner===m);
  if(!d){if(G.blood.length>=MAX)G.blood.shift();d={x,y,face,owner:m,c:B.c,glow:B.glow,pts:[],t:0,dieT:-1};G.blood.push(d)}
  for(let k=0;k<n&&d.pts.length<26;k++)d.pts.push(face==='top'?[Math.floor(Math.random()*16),Math.random()<.35?1+Math.floor(Math.random()*3):0,Math.random()<.5?2:1]:[Math.floor(Math.random()*16),1+Math.floor(Math.random()*4),1])};
 const n=Math.max(1,Math.min(8,Math.round(amount/6)));
 for(let dx=-1;dx<=1;dx++){let y=fy;for(let k=0;k<3&&y<W.h&&!SOLID[W.get(tx+dx,y)];k++)y++;if(Math.random()<(dx?0.45:1))add(tx+dx,y,'top',dx?Math.ceil(n/2):n)}
 for(const s of[-1,1]){const x=Math.floor((cx+s*(m.w/2+6))/TS);for(const y of[my,my+1])if(Math.random()<.6)add(x,y,s<0?'right':'left',Math.ceil(n/2))}
 for(let i=0;i<Math.min(10,2+n);i++)G.parts.push({x:cx,y:m.y+m.h*.4,vx:(Math.random()-.5)*2.4,vy:-Math.random()*2.2,c:B.c,life:24,g:.18})}

// works out hits from health dropping, so it runs the same for the host and for co-op guests
export function bloodTick(){G.blood=G.blood||[];for(const m of G.mobs){const hp=m.hp;if(m._bhp!=null&&hp<m._bhp&&!m._bled){const B=bloodOf(m);if(B)splat(m,(m._bhp-hp)+(m.dead||hp<=0?14:0),B);if(m.dead||hp<=0)m._bled=1}if(!m._bled)m._bhp=hp}
 const alive=new Set(G.mobs.filter(m=>!m.dead&&m.hp>0));
 for(let i=G.blood.length-1;i>=0;i--){const d=G.blood[i];d.t++;if(d.dieT<0&&(!alive.has(d.owner)||d.t>3600))d.dieT=d.t;if(d.dieT>=0&&d.t-d.dieT>150)G.blood.splice(i,1)}}

// a creature killed outright is removed before the next drawing pass sees its health drop
G.bleedGone=m=>{if(m._bhp==null||m._bled||m.hp>0)return;m._bled=1;const B=bloodOf(m);if(B&&isFinite(m.x))splat(m,Math.max(0,m._bhp-Math.max(0,m.hp))+14,B)};

// fades out over the last ~1.5 s, a second after the creature dies
const alphaOf=d=>d.dieT<0?1:Math.max(0,Math.min(1,1-(d.t-d.dieT-60)/90));
export function drawBlood(ctx,tx0,ty0,tx1,ty1,glowPass){const L=G.blood;if(!L||!L.length)return;
 for(const d of L){if(glowPass&&!d.glow)continue;if(d.x<tx0-1||d.x>tx1+1||d.y<ty0-1||d.y>ty1+1)continue;const a=alphaOf(d);if(a<=0)continue;ctx.globalAlpha=a*(glowPass?.6:.9);ctx.fillStyle=d.c;const X=d.x*TS,Y=d.y*TS;
  for(const[p,len,w]of d.pts){if(d.face==='top'){ctx.fillRect(X+p,Y-1,w,2);if(len)ctx.fillRect(X+p,Y+1,1,len)}else if(d.face==='left')ctx.fillRect(X,Y+p,1,len);else ctx.fillRect(X+TS-1,Y+p,1,len)}}
 ctx.globalAlpha=1}
