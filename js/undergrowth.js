// Pixlz — the Undergrowth's life, and fire: lantern flies, ammonites, trap jaws, glowing fish,
// the Grappler, Molotovs and flames that spread through plants and wood (only on screen)
import {WL,TS,B,BID,IT,MOB,SOLID,PLAT,UGVAR,UGFLAV} from './data.js';
import {G,spawnMob,hurtMob,hurtPlayer,msg,part,moveEnt,addText,dropItem} from './entities.js';
import {LAVA} from './world.js';
import {sfx} from './music.js';
import {ugAt} from './ugen.js';

const isWater=(W,x,y)=>{const l=W.liq(x,y);return(l&15)&&!(l&LAVA)};
const T=v=>Math.floor(v/TS);
const rnd=(a,b)=>a+Math.random()*(b-a);
const ORANGE='#ff9a3a';
const TRAP_REGROW=60*60*20;// a cut-down trap jaw grows back after twenty minutes

// ---------------- spawning ----------------
function spawnAt(q){const W=G.world,U=ugAt(W,T(q.x+6),T(q.y+20),12);if(!U||U.dead)return;
 const inU=m=>m.x>=U.x0*TS&&m.x<=U.x1*TS&&m.y>=U.y0*TS&&m.y<=U.y1*TS;
 // trap jaws grow at fixed spots; one that was cut down grows back after a while
 U.traps.forEach((t,k)=>{if(t[2]&&W.age-t[2]<TRAP_REGROW)return;if(Math.abs(t[0]*TS-q.x)>60*TS)return;if(G.mobs.some(m=>m.type==='trap_jaw'&&m.spot===t))return;
  if(W.get(t[0],t[1])||!SOLID[W.get(t[0],t[1]+1)])return;t[2]=0;const m=spawnMob('trap_jaw',t[0]*TS,(t[1]+1)*TS-MOB.trap_jaw.h);m.spot=t;m.aggro=false});
 const here=G.mobs.filter(m=>!m.dead&&inU(m));
 // lantern flies drift through the air
 if(here.filter(m=>m.type==='lantern_fly').length<12){for(let a=0;a<8;a++){const x=Math.floor(rnd(U.x0+6,U.x1-6)),y=Math.floor(rnd(U.y0+4,U.cy+4));if(W.get(x,y)||W.liq(x,y)||W.get(x,y+1))continue;if(Math.abs(x*TS-q.x)<10*TS&&Math.abs(y*TS-q.y)<8*TS)continue;const f=spawnMob('lantern_fly',x*TS,y*TS);f.st='fly';f.gc=UGFLAV[U.fl||0].g;break}}
 // glow moths, fewer of them, in the hall's own colour
 if(here.filter(m=>m.type==='glow_moth').length<4&&Math.random()<.03){const x=Math.floor(rnd(U.x0+6,U.x1-6)),y=Math.floor(rnd(U.y0+4,U.y1-4));if(!W.get(x,y)&&!W.liq(x,y)&&!(Math.abs(x*TS-q.x)<10*TS&&Math.abs(y*TS-q.y)<8*TS)){const f=spawnMob('glow_moth',x*TS,y*TS);f.st='fly';f.gc=UGFLAV[U.fl||0].g}}
 // the Bloom Mother waits in her chamber until she is cut down
 if(U.lair&&!U.lair.dead&&Math.abs(U.lair.x*TS-q.x)<50*TS&&!G.mobs.some(m=>m.type==='bloom_mother'&&!m.dead)){const b=spawnMob('bloom_mother',U.lair.x*TS+8-MOB.bloom_mother.w/2,U.lair.y*TS-MOB.bloom_mother.h);b.lairU=U;b.aggro=true}
 // the pools: three kinds of glowing fish, and ammonites
 const fish=here.filter(m=>m.d.fish&&!m.hooked),pick=()=>{let t=0;for(const P of U.pools)t+=P[1]-P[0];let v=Math.random()*t;for(const P of U.pools){v-=P[1]-P[0];if(v<=0)return P}return U.pools[0]};if(fish.length<Math.min(22,6+U.pools.length*2)&&U.pools.length){const P=pick(),x=Math.floor(rnd(P[0],P[1]+1));let y=P[2];while(isWater(W,x,y+1))y++;
  if(y>P[2]&&!(q.inWater&&Math.abs(x*TS-q.x)<10*TS)){const yy=Math.floor(rnd(P[2]+1,y+1)),rr=Math.random()*6.2,type=rr<3.6?'nibbler':rr<5.3?'longeye':'striker';
   if(type!=='striker'||fish.filter(m=>m.type==='striker').length<3){const m=spawnMob(type,x*TS+2,yy*TS+4);m.size=.75+Math.random()*.65;m.hp=m.maxHp=Math.round(m.hp*m.size);if(type==='striker')m.st='hide'}}}
 if(here.filter(m=>m.type==='ammonite').length<5&&U.pools.length&&Math.random()<.4){const P=pick(),x=Math.floor(rnd(P[0],P[1]+1));let y=P[2];while(isWater(W,x,y+1))y++;if(y>P[2]+1)spawnMob('ammonite',x*TS+2,(y-1)*TS+3)}
 // everything that lives here takes on the hall's glow (and, in the Frozen Undergrowth, its icy colours)
 // wild fish take the hall's colour: orange, red (mire), yellow (golden), green (tangled) or blue (frozen); purple, pink and white only come from breeding
 if(U.fl)for(const m of G.mobs){if(m._ugt||m.dead||m.tame||!m.d.glow||!inU(m))continue;m._ugt=1;if(m.d.fish){m.v={1:3,2:1,3:4,5:2}[U.fl]||0;continue}m.fl=U.fl;m.gc=m.gc||UGFLAV[U.fl].g}}

// ---------------- creatures ----------------
function lflyAI(m,p,W,dist,mx,my){
 if(m.st==='rest'){m.vx=m.vy=0;if(--m.restT<=0||dist<3*TS||!W.get(m.perch[0],m.perch[1])){m.st='fly';m.vy=.6;m.wp=null}return true}
 if(!m.wp||m.t%240===0||Math.hypot(m.wp[0]-mx,m.wp[1]-my)<8){
  // now and then it settles on the tip of a hanging vine to rest
  if(Math.random()<.35&&m.t>200){for(let k=0;k<30;k++){const x=T(mx)+Math.floor(rnd(-10,11)),y=T(my)+Math.floor(rnd(-6,7)),id=W.get(x,y);if((id===BID.vine||id===BID.lumi_vine)&&!W.get(x,y+1)&&!W.liq(x,y+1)){m.wp=[x*TS+8,(y+1)*TS+3];m.goPerch=[x,y];break}}}
  if(!m.goPerch)m.wp=[mx+rnd(-90,90),my+rnd(-40,40)]}
 const dx=m.wp[0]-mx,dy=m.wp[1]-my,l=Math.hypot(dx,dy)||1,s=m.d.spd;m.vx+=(dx/l*s-m.vx)*.03+Math.sin(m.t*.05+m.ph)*.01;m.vy+=(dy/l*s-m.vy)*.03+Math.cos(m.t*.07+m.ph)*.012;
 if(m.goPerch&&l<6){m.st='rest';m.perch=m.goPerch;m.goPerch=null;m.restT=300+Math.floor(Math.random()*600);m.x=m.wp[0]-m.w/2;m.y=m.wp[1]-2;return true}
 const nx=T(mx+m.vx*8),ny=T(my+m.vy*8);if(SOLID[W.get(nx,T(my))]||isWater(W,nx,T(my))){m.vx*=-1;m.wp=null;m.goPerch=null}if(SOLID[W.get(T(mx),ny)]||isWater(W,T(mx),ny)){m.vy*=-1;m.wp=null;m.goPerch=null}
 if(Math.abs(m.vx)>.05)m.face=Math.sign(m.vx);m.x+=m.vx;m.y+=m.vy;if(dist>100*TS)m.dead=1;return true}
function ammoAI(m,p,W,inW,mx,my){
 if(!inW){m.vy=Math.min(m.vy+.3,6);m.vx*=.9;moveEnt(m,false);return true}
 // drifts along close to the bottom, puffing itself forward every so often
 if(m.t%90===0){m.dir=m.dir||(Math.random()<.5?-1:1);if(Math.random()<.2)m.dir*=-1;m.vx=m.dir*.9}
 m.vx*=.97;const below=W.get(T(mx),T(m.y+m.h+3));m.vy+=((SOLID[below]?-.05:.06)-m.vy)*.05;
 const nx=T(mx+Math.sign(m.vx)*(m.w/2+3));if(!isWater(W,nx,T(my))||SOLID[W.get(nx,T(my))]){m.dir=-(m.dir||1);m.vx=m.dir*.4}if(!isWater(W,T(mx),T(m.y-2))&&m.vy<0)m.vy=.1;
 if(Math.abs(m.vx)>.05)m.face=Math.sign(m.vx);m.x+=m.vx;m.y+=m.vy;return true}
// a trap jaw lies open; stepping on it snaps it shut on your feet, and its vines lash at you until you cut it down
function trapAI(m,p,W){m.vy=Math.min(m.vy+.4,8);m.vx=0;moveEnt(m,false);if(m.slash>0)m.slash--;
 const caught=m.held;
 if(caught){if(caught.dead||(caught===G.player&&caught.trapped!==m)){if(caught===G.player&&caught.trapped===m)caught.trapped=null;m.held=null;m.snap=0;m.reopen=180;return true}
  if(m.t%70===0){m.slash=14;m.slashSide=-(m.slashSide||1);const tgt=caught;const prev=G._tgt;G._tgt=tgt===G.player?null:tgt;hurtPlayer(m.d.dmg,{x:m.x+m.w/2+m.slashSide*20,y:m.y-10});G._tgt=prev;sfx('swing')}
  return true}
 if(m.reopen>0){m.reopen--;m.snap=m.reopen>0?1:0;return true}
 for(const q of[G.player,...(G.remotes||[])]){if(!q||q.dead)continue;const feet=q.y+q.h;if(q.x+q.w>m.x+3&&q.x<m.x+m.w-3&&feet>=m.y-1&&feet<=m.y+m.h+3&&q.vy>=0){
  m.held=q;m.snap=1;m.aggro=true;sfx('hit');for(let i=0;i<8;i++)part(m.x+m.w/2,m.y+2,'#6ab83a',3);
  if(q===G.player){q.trapped=m;msg('A Trap Jaw snaps shut on your feet! Cut your way out','#ffb050')}else if(G.net&&G.net.send){if(!m.nid)m.nid=G.net.mid=(G.net.mid||0)+1;G.net.send({t:'trap',id:m.nid},q)}
  break}}
 return true}
// the Bloom Mother: rooted in place, she spits clouds of spores, lashes anyone who comes close with her vines,
// and grows trap jaws around her. Below a third of her health she bursts spores in every direction
function bloomAI(m,p,W,dist,mx,my){m.vx=0;m.vy=Math.min(m.vy+.4,8);moveEnt(m,false);if(m.lash>0)m.lash--;if(m.lashCD>0)m.lashCD--;if(m.spitT>0)m.spitT--;
 const q=p&&!p.dead&&!p.noclip&&dist<24*TS?p:null;if(!q){if(m.hp<m.maxHp&&m.t%30===0)m.hp=Math.min(m.maxHp,m.hp+2);return true}
 const px=q.x+q.w/2,py=q.y+q.h/2,dx=px-mx;m.face=Math.sign(dx)||1;const rage=m.hp<m.maxHp/3;
 // vines lash out at anyone within reach
 if(Math.abs(dx)<6*TS&&Math.abs(py-my)<4*TS&&m.lashCD<=0){m.lash=24;m.lashCD=rage?55:75;m.lashX=px;m.lashY=py}
 if(m.lash===12&&Math.hypot(px-m.lashX,py-m.lashY)<26){const prev=G._tgt;G._tgt=q===G.player?null:q;hurtPlayer(m.d.dmg,m);G._tgt=prev;sfx('hit')}
 // spore pods arc toward you
 m.cd=(m.cd||0)-1;if(m.cd<=0){m.cd=rage?95:150;m.spitT=20;sfx('cast');const n=rage?4:3;for(let k=0;k<n;k++){const o=spawnMob('spore_pod',mx-4,m.y+8);const tt=40+k*8,vx=(dx+(k-(n-1)/2)*40)/tt;o.vx=Math.max(-6,Math.min(6,vx));o.vy=-5.5-Math.random();o.owner=m}}
 if(rage&&m.t%360===0){for(let k=0;k<10;k++){const a=-Math.PI*k/9,o=spawnMob('spore_pod',mx-4,m.y+12);o.vx=Math.cos(a)*4;o.vy=Math.sin(a)*4-2;o.owner=m}msg('The Bloom Mother bursts with spores!','#ff9ad8')}
 // trap jaws sprout from the floor around her
 if(m.t%540===270&&G.mobs.filter(o=>o.type==='trap_jaw'&&!o.dead&&Math.abs(o.x-mx)<20*TS).length<4){for(let k=0;k<2;k++){const x=T(px)+Math.floor(rnd(-5,6));let y=T(m.y);for(let j=0;j<14&&!SOLID[W.get(x,y+1)];j++)y++;if(!W.get(x,y)&&SOLID[W.get(x,y+1)]){spawnMob('trap_jaw',x*TS,(y+1)*TS-MOB.trap_jaw.h);for(let i=0;i<6;i++)part(x*TS+8,(y+1)*TS,'#6ab83a',2)}}}
 return true}
function podAI(m,p,W,mx,my){m.vy=Math.min(m.vy+.22,7);m.x+=m.vx;m.y+=m.vy;if(m.t%3===0)G.parts.push({x:mx,y:my,vx:0,vy:0,c:'#ff9ad8',life:14,g:0});
 const hitP=[G.player,...(G.remotes||[])].find(q=>q&&!q.dead&&Math.abs(q.x+q.w/2-mx)<10&&Math.abs(q.y+q.h/2-my)<20);
 if(hitP||SOLID[W.get(T(mx),T(my))]||isWater(W,T(mx),T(my))||m.t>220){m.dead=1;sfx('plop');for(let i=0;i<16;i++)G.parts.push({x:mx,y:my,vx:(Math.random()-.5)*2.4,vy:-Math.random()*1.6,c:i%2?'#ff6ad8':'#ffd0f0',life:40,g:-.01});
  for(const q of[G.player,...(G.remotes||[])]){if(!q||q.dead||q.noclip)continue;if(Math.hypot(q.x+q.w/2-mx,q.y+q.h/2-my)<2.5*TS){const prev=G._tgt;G._tgt=q===G.player?null:q;hurtPlayer(6,m);G._tgt=prev;if(q===G.player){q.fx=q.fx||{};q.fx.poison=Math.max(q.fx.poison||0,300)}}}}
 return true}
// the striker hides dark among the weed, then shoots up at whatever swims past
function strikerAI(m,p,W,inW,dist,mx,my){if(!inW||m.hooked||m.lure||m.landed||m.frantic>0)return false;const d=m.d;
 if(m.st==='strike'){m.strikeT--;const tg=m.prey;if(!tg||tg.dead||m.strikeT<=0){m.st='retreat';m.retT=70;return true}
  const tx=tg.x+tg.w/2,ty=tg.y+tg.h/2,dx=tx-mx,dy=ty-my,l=Math.hypot(dx,dy)||1;m.vx+=(dx/l*4.6-m.vx)*.3;m.vy+=(dy/l*4.6-m.vy)*.3;
  if(l<12+tg.w/2){if(tg===G.player||tg.remote){const prev=G._tgt;G._tgt=tg===G.player?null:tg;hurtPlayer(d.dmg,m);G._tgt=prev;m.st='retreat';m.retT=110;m.cd=600}
   else{tg.dead=1;for(let i=0;i<8;i++)part(tx,ty,i%2?'#ffd890':'#b02828',3);m.st='retreat';m.retT=50;m.cd=m.tame?120:360;if(m.tame){m.hp=m.maxHp;if(!(m.breedCD>0)&&!m.baby){m.love=1800;for(let i=0;i<4;i++)G.parts.push({x:mx,y:my-4,vx:(Math.random()-.5),vy:-.6,c:'#ff6a8a',life:30,g:0})}}}sfx('hit')}}
 else if(m.st==='retreat'){m.retT--;const fd=Math.sign(mx-(p.x+p.w/2))||1;m.vx+=(fd*2.2-m.vx)*.1;m.vy+=(.5-m.vy)*.05;if(m.retT<=0){m.st='hide';m.wp=null}}
 else{m.st='hide';// sink down beside the weed and wait, light off
  if(!m.wp||m.t%400===0){const tx=T(mx)+Math.floor(rnd(-6,7));let y=T(my);while(isWater(W,tx,y+1))y++;if(isWater(W,tx,y))m.wp=[tx*TS+8,y*TS+4]}
  if(m.wp){const dx=m.wp[0]-mx,dy=m.wp[1]-my,l=Math.hypot(dx,dy)||1;m.vx+=(dx/l*Math.min(.5,l/30)-m.vx)*.05;m.vy+=(dy/l*Math.min(.5,l/30)-m.vy)*.05}
  if(m.cd<=0){let best=null,bd=(m.tame?9:4.5)*TS;for(const o of G.mobs){if(o===m||o.dead||!o.d.fish||o.type==='striker'||o.hooked||(m.tame&&(o.type!=='nibbler'||m.love>0||m.breedCD>0||m.baby>0)))continue;const dd=Math.hypot(o.x+o.w/2-mx,o.y+o.h/2-my);if(dd<bd){bd=dd;best=o}}
   for(const q of m.tame?[]:[G.player,...(G.remotes||[])]){if(!q||q.dead||!q.inWater&&!q.remote)continue;if(q.remote&&!isWater(W,T(q.x+6),T(q.y+20)))continue;const dd=Math.hypot(q.x+q.w/2-mx,q.y+q.h/2-my);if(dd<3.5*TS&&dd<bd+TS){bd=dd;best=q}}
   if(best){m.st='strike';m.prey=best;m.strikeT=40;for(let i=0;i<6;i++)G.parts.push({x:mx,y:my,vx:(Math.random()-.5)*2,vy:-Math.random()*1.5,c:'rgba(200,230,180,.8)',life:16,g:-.02})}}}
 m.dark=m.st==='hide';
 const tx=T(mx),ty=T(my),nx=T(mx+m.vx*6+Math.sign(m.vx)*m.w/2),ny=T(my+m.vy*6);if(!isWater(W,nx,ty)){m.vx*=-.5;m.wp=null}if(!isWater(W,tx,ny)){m.vy*=-.5;m.wp=null}
 if(Math.abs(m.vx)>.1)m.face=Math.sign(m.vx);m.x+=m.vx;m.y+=m.vy;if(dist>90*TS&&!m.tame)m.dead=1;return true}
G.ugAI=(m,p,W,inW,dist,mx,my)=>{const ai=m.d.ai;
 if(ai==='lfly')return lflyAI(m,p,W,dist,mx,my);
 if(ai==='ammo')return ammoAI(m,p,W,inW,mx,my);
 if(ai==='trap')return trapAI(m,p,W);
 if(ai==='bloom')return bloomAI(m,p,W,dist,mx,my);
 if(ai==='pod')return podAI(m,p,W,mx,my);
 if(m.type==='striker'){if(m.tame&&inW&&!m.hooked&&G.tameFish)G.tameFish(m,W,mx,my);return strikerAI(m,p,W,inW,dist,mx,my)}
 // the longeye is wary: it slips away from a swimmer while still far off
 if(m.d.wary&&!m.tame&&inW&&!m.flee&&!m.hooked&&!m.landed&&!m.lure&&p.inWater&&dist<11*TS){m.flee=1;m.fade=1}
 return false};
// a trap jaw that's been cut down leaves its vines, and its spot stays empty for a while
G.ugDie=m=>{if(m.type==='bloom_mother'){if(m.lairU&&m.lairU.lair)m.lairU.lair.dead=1;for(const U of G.world.under||[])if(U.lair&&Math.abs(U.lair.x*TS-m.x)<40*TS)U.lair.dead=1;msg('The Bloom Mother wilts, and the chamber falls quiet','#ff9ad8');for(let i=0;i<40;i++)part(m.x+m.w/2,m.y+m.h/2,i%2?'#ff6ad8':'#ffd0f0',4)}if(m.type==='trap_jaw'){if(m.spot)m.spot[2]=G.world.age||1;const h=m.held;if(h&&h.trapped===m)h.trapped=null;if(h===G.player)msg('You cut yourself free','#9fe0a0')}};

// ---------------- the player: trapped, burning, grappling ----------------
G.ugMove=p=>{
 // thornblooms sting anyone who walks through them
 {const W=G.world;if(p.thornCD>0)p.thornCD--;else if(!p.noclip&&!p.fly){for(let ty=T(p.y+p.h/2);ty<=T(p.y+p.h-1);ty++)for(let tx=T(p.x);tx<=T(p.x+p.w-1);tx++){const b=B[W.get(tx,ty)];if(b&&b.thorn&&p.thornCD<=0){hurtPlayer(b.thorn,{x:tx*TS+8,y:ty*TS+8});p.thornCD=45;p.vx*=.4}}}}
 // cobwebs hold you back
 {const W=G.world;let web=false;for(let ty=T(p.y);ty<=T(p.y+p.h-1)&&!web;ty++)for(let tx=T(p.x);tx<=T(p.x+p.w-1);tx++)if(B[W.get(tx,ty)]&&B[W.get(tx,ty)].web){web=true;break}if(web&&!p.grap){p.vx*=.45;if(p.vy>1.2)p.vy=1.2;if(p.vy<-2.5)p.vy=-2.5;p.fallStart=p.y}}
 if(p.trapped){const m=p.trapped;if(m.dead||!G.mobs.includes(m)){p.trapped=null}else{p.vx=0;if(p.vy<0)p.vy=0;p.x+=((m.x+m.w/2-p.w/2)-p.x)*.5;p.grap=null}}
 const g=p.grap;if(!g)return;
 if(g.st==='out'){// the tip moves in small steps so it can't slip past a corner
  for(let s=0;s<3;s++){g.tx+=g.vx/3;g.ty+=g.vy/3;g.d+=Math.hypot(g.vx,g.vy)/3;const id=G.world.get(T(g.tx),T(g.ty));
   if(hookable(id)){g.st='pull';g.t=0;sfx('dig',1);for(let i=0;i<4;i++)part(g.tx,g.ty,'#6ab83a',2);break}if(g.d>=g.max){g.st='back';break}}}
 else if(g.st==='back'){const hx=p.x+p.w/2,hy=p.y+14,dx=hx-g.tx,dy=hy-g.ty,l=Math.hypot(dx,dy)||1;g.tx+=dx/l*Math.min(l,26);g.ty+=dy/l*Math.min(l,26);if(l<14)p.grap=null}
 else if(g.st==='pull'){g.t++;const cx=p.x+p.w/2,cy=p.y+p.h/2,dx=g.tx-cx,dy=g.ty-cy,l=Math.hypot(dx,dy)||1,sp=Math.min(10,3+g.t*.7);
  p.vx=dx/l*sp;p.vy=dy/l*sp;p.fallStart=p.y;p.climb=false;
  const moved=Math.hypot(p.x-(g.lx||p.x),p.y-(g.ly||p.y));g.lx=p.x;g.ly=p.y;if(g.t>4&&moved<.6)g.stuck=(g.stuck||0)+1;
  if(l<20||g.t>70||g.stuck>4){p.grap=null;p.vx*=.6;p.vy=Math.min(p.vy*.5,-1.5);p.fallStart=p.y}}};
// it grabs solid blocks, platforms and caps, and tree trunks and stems
const hookable=id=>{if(!id)return false;if(SOLID[id]||PLAT[id])return true;const b=B[id];return!!(b&&b.tool==='axe'&&!b.deco)};
// swinging the Grappler throws its vine at what you point at; the first thing in the way is what it grabs
// the Grappler holds four throws: each one comes back 5 seconds after the last throw (one at a time),
// there's half a second between throws, and using all four wears it out for 40 seconds
const GR_MAX=4,GR_REC=300,GR_GAP=30,GR_LOCK=2400;
function grapTick(p){if(!p.gr)p.gr={used:0,rec:0,gap:0,lock:0};const g=p.gr;if(g.gap>0)g.gap--;
 if(g.lock>0){if(--g.lock===0){g.used=0;msg('The Grappler is ready again','#9fe0a0')}return}
 if(g.used>0&&!p.grap&&++g.rec>=GR_REC){g.rec=0;g.used--}}
G.ugGrapple=(p,it,mw)=>{if(p.grap||p.trapped||p.useT>0||p.dead)return;if(!p.gr)p.gr={used:0,rec:0,gap:0,lock:0};const gr=p.gr;
 if(gr.lock>0){if(!gr.warn||G.tick-gr.warn>60){gr.warn=G.tick;msg(`The Grappler is worn out: ${Math.ceil(gr.lock/60)}s`,'#ffb070')}return}if(gr.gap>0)return;
 gr.used++;gr.rec=0;gr.gap=GR_GAP;if(gr.used>=GR_MAX){gr.lock=GR_LOCK;msg('The Grappler is worn out for 40 seconds','#ffb070')}const hx=p.x+p.w/2,hy=p.y+14,dx=mw.x-hx,dy=mw.y-hy,l=Math.hypot(dx,dy)||1,max=Math.min(it.range*TS,l+10);
 p.grap={st:'out',tx:hx,ty:hy,vx:dx/l*24,vy:dy/l*24,d:0,max};p.useT=14;p.useDur=14;sfx('cast')};

// ---------------- fire ----------------
G.fires=G.fires||new Map();
const NOBURN=new Set(['drip','icicle','icespike','remains','spikes','coral','seagrass','urn','statue']);
const METALISH=/iron|steel|gold|silver|copper|metal|stone|brick|furnace|forge|anvil|altar|engineering|cauldron|glass/;
const burnable=id=>{if(!id)return false;const b=B[id];if(!b||b.deco==='torch'||b.aqua||b.urn||b.jar)return false;if(b.bed)return true;if(b.chest||b.station)return !METALISH.test(b.k);
 if(b.leaf||b.tool==='axe')return true;if(!b.solid&&(b.deco==='floor'||b.deco==='ceil')&&!NOBURN.has(b.tx&&b.tx[0]))return true;return id===BID.moss_carpet||id===BID.cactus||!!b.crop};
function onScreen(x,y){const vw=(G.ugView&&G.ugView.w||60)/2+2,vh=(G.ugView&&G.ugView.h||34)/2+2;for(const q of[G.player,...(G.remotes||[])]){if(!q)continue;if(Math.abs(x-T(q.x+6))<=vw&&Math.abs(y-T(q.y+20))<=vh)return true}return false}
function lightFire(x,y,ground){const W=G.world;if(x<1||y<1||x>=W.w-1||y>=W.h-1)return;const i=y*W.w+x;if(G.fires.has(i)||isWater(W,x,y))return;const id=W.get(x,y);
 if(burnable(id))G.fires.set(i,{t:BURN(),b:1});
 else if(!SOLID[id]&&woodWall(W.bg[i]))G.fires.set(i,{t:BURN()+240,w:1});
 else if(ground&&!SOLID[id]&&(SOLID[W.get(x,y+1)]||burnable(W.get(x,y+1))))G.fires.set(i,{t:600+Math.floor(Math.random()*300),b:0})}
// wooden back walls burn too
const woodWall=wl=>{const w=WL[wl];return !!(w&&/plank|wood|log|bamboo|thatch|boat|treated/.test(w.k||''))};
// a burning plant or plank takes 7 to 11 seconds to burn away: time enough to douse it
const BURN=()=>420+Math.floor(Math.random()*240);
export function ignite(x,y){if(G.net&&G.net.client){G.net.send({t:'ignite',x:Math.round(x),y:Math.round(y)});fizzleFx(x,y);return}igniteHost(x,y)}
function fizzleFx(x,y){for(let i=0;i<14;i++)G.parts.push({x,y,vx:(Math.random()-.5)*4,vy:-Math.random()*3,c:i%3?'#ff9a3a':'#cfe4ee',life:20+Math.random()*12,g:.15});sfx('boom',.35)}
export function igniteHost(x,y){const W=G.world,cx=T(x),cy=T(y);fizzleFx(x,y);
 if(isWater(W,cx,cy)){for(let i=0;i<8;i++)G.parts.push({x,y,vx:(Math.random()-.5),vy:-.6,c:'rgba(220,230,240,.7)',life:30,g:-.02});return}
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){if(dx*dx+dy*dy>7.5)continue;lightFire(cx+dx,cy+dy,true)}
 for(const m of G.mobs)if(!m.dead&&Math.hypot(m.x+m.w/2-x,m.y+m.h/2-y)<2.6*TS)setBurn(m,true);
 for(const q of[G.player,...(G.remotes||[])])if(q&&!q.dead&&Math.hypot(q.x+6-x,q.y+20-y)<2.4*TS)burnPlayer(q)}
G.ugIgnite=ignite;
function setBurn(m,intense){if(m.ghost||m.d.fish)return;const W=G.world;if(isWater(W,T(m.x+m.w/2),T(m.y+m.h/2)))return;if(!m.burn)m.burn=0;m.burn=Math.max(m.burn,200);if(intense&&m.d.ai==='hop'&&!m.d.glow)m.gelFire=1}
function burnPlayer(q){if(q===G.player){if(q.fx&&q.fx.fireres>0)return;if(!q.burn&&!(G.stats&&G.stats.burnedOnce)){msg('You\'re on fire! Jump in water, or pour some on yourself','#ff9a3a');if(G.stats)G.stats.burnedOnce=1}q.burn=Math.max(q.burn||0,160)}else if(G.net&&G.net.send&&G.net.host)G.net.send({t:'burn'},q)}
G.ugBurnMe=()=>burnPlayer(G.player);
// fire in a tile touching a creature or player sets it alight
function touchesFire(x,y,w,h){const W=G.world;for(let ty=T(y);ty<=T(y+h-1);ty++)for(let tx=T(x);tx<=T(x+w-1);tx++)if(G.fires.has(ty*W.w+tx))return true;return false}
function hostFire(){const W=G.world,F=G.fires;if(!F.size)return;const dead=[];
 for(const[i,f]of F){const x=i%W.w,y=(i/W.w)|0;f.t--;
  if(isWater(W,x,y)||(f.b&&!burnable(W.fg[i]))||(f.w&&(!woodWall(W.bg[i])||SOLID[W.fg[i]]))||(!f.b&&SOLID[W.fg[i]])){dead.push(i);continue}
  if(f.t<=0){dead.push(i);if(f.w){W.setWall(x,y,0);if(W.pwalls)W.pwalls.delete(i);continue}if(f.b){const bb=B[W.fg[i]];if(bb&&bb.chest){const c=W.chests.get(i);if(c)for(const it of c)if(it)dropItem(x*TS+8,y*TS+8,it.k,it.n);W.chests.delete(i)}G.noDrops=1;try{W.set(x,y,0)}finally{G.noDrops=0}if(Math.random()<.5)G.parts.push({x:x*TS+8,y:y*TS+6,vx:(Math.random()-.5)*.4,vy:-.5,c:'#5a5450',life:60,max:60,smoke:1,s:4,g:-.004})}continue}
  // flames reach to touching plants and wood, but only where someone can see
  if((G.tick+i)%40===0){for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,-1],[1,1],[-1,1]]){const X=x+dx,Y=y+dy,j=Y*W.w+X;if(F.has(j))continue;const bw=burnable(W.fg[j]),ww=!bw&&!SOLID[W.fg[j]]&&woodWall(W.bg[j]);if(!bw&&!ww)continue;if(Math.random()<(dy<0?.3:.15)&&onScreen(X,Y))F.set(j,ww?{t:BURN()+240,w:1}:{t:BURN(),b:1})}}}
 for(const i of dead)F.delete(i);
 if(G.tick%8===0){for(const m of G.mobs)if(!m.dead&&!m.burn&&touchesFire(m.x,m.y,m.w,m.h))setBurn(m);for(const r of G.remotes||[]){if(!r.dead&&!r._burnSent&&touchesFire(r.x,r.y,12,40)){r._burnSent=60;burnPlayer(r)}if(r._burnSent>0)r._burnSent-=8}}}
function burnTick(){const W=G.world;
 for(const m of G.mobs){if(!m.burn||m.dead)continue;if(m.netX!=null){if(G.tick%5===0)flame(m.x,m.y,m.w,m.h);continue}m.burn--;
  if(m.gelFire){m.burn=Math.max(m.burn,120);if(m.ground&&!m.wasGround)for(let dx=-1;dx<=1;dx++)lightFire(T(m.x+m.w/2)+dx,T(m.y+m.h-2),true);m.wasGround=m.ground}
  if(isWater(W,T(m.x+m.w/2),T(m.y+m.h*.6))){m.burn=0;m.gelFire=0;for(let i=0;i<5;i++)G.parts.push({x:m.x+m.w/2,y:m.y,vx:(Math.random()-.5),vy:-.6,c:'rgba(220,230,240,.7)',life:26,g:-.02});continue}
  if(m.burn%20===0){G.hitKind='burn';hurtMob(m,4,0);G.hitKind=null}if(G.tick%4===0)flame(m.x,m.y,m.w,m.h)}
 const p=G.player;if(!p||p.dead){if(p)p.burn=0;return}
 if(!p.burn&&G.tick%8===0&&touchesFire(p.x,p.y,p.w,p.h))burnPlayer(p);
 if(p.burn>0){p.burn--;if(p.inWater||(p.fx&&p.fx.fireres>0)){p.burn=0;if(p.inWater){msg('The flames hiss out','#9ad8ff');for(let i=0;i<8;i++)G.parts.push({x:p.x+6,y:p.y+10,vx:(Math.random()-.5)*1.2,vy:-.8,c:'rgba(220,230,240,.75)',life:30,g:-.02})}return}
  if(p.burn%24===0){const inv=p.inv0;p.inv0=0;hurtPlayer(4,null);p.inv0=Math.max(inv,8)}if(G.tick%3===0)flame(p.x,p.y,p.w,p.h)}}
function flame(x,y,w,h){G.parts.push({x:x+Math.random()*w,y:y+h*.3+Math.random()*h*.6,vx:(Math.random()-.5)*.4,vy:-.8-Math.random()*.6,c:Math.random()<.5?'#ff9a2a':'#ffd060',life:16+Math.random()*10,g:-.03})}
// pouring water on yourself, or on a fire, puts it out
G.ugWater=(tx,ty)=>{const W=G.world,p=G.player;G.fires.delete(ty*W.w+tx);if(p.burn&&tx>=T(p.x)-1&&tx<=T(p.x+p.w)+1&&ty>=T(p.y)-1&&ty<=T(p.y+p.h)+1){p.burn=0;msg('The flames hiss out','#9ad8ff')}};
// co-op: the host owns the fires and tells the friend where they are
export function firesPack(cx,cy){const W=G.world,a=[];for(const[i,f]of G.fires){const x=i%W.w,y=(i/W.w)|0;if(Math.abs(x-cx)<70&&Math.abs(y-cy)<45)a.push(i,f.b)}return a}
export function firesApply(a){G.fires=new Map();for(let k=0;k<a.length;k+=2)G.fires.set(a[k],{t:999,b:a[k+1]})}

// ---------------- the tick ----------------
export function ugTick(host,view){const W=G.world;if(!W)return;G.ugView=view;
 if(host){if(G.tick%50===25&&W.under&&W.under.length){spawnAt(G.player);for(const r of G.remotes||[])if(!r.dead)spawnAt(r)}hostFire()}
 if(G.player)grapTick(G.player);
 burnTick();for(const r of G.remotes||[])if(r.burn&&!r.dead&&G.tick%3===0)flame(r.x,r.y,12,40);const p=G.player;if(p&&p.fx&&p.fx.lumi>0){p.fx.lumi--;if(p.fx.lumi===0)msg('The glow fades from your eyes','#c8a070');if(p.fx.lumi%40===0)G.parts.push({x:p.x+3+Math.random()*6,y:p.y+6,vx:0,vy:-.3,c:'#ffb050',life:18,g:0})}}

// ---------------- light ----------------
// glowing creatures and fires light up the dark around them
export function ugLights(L,rx,ry,rw,rh){const W=G.world;const put=(X,Y,v,R)=>{const qx=T(X)-rx,qy=T(Y)-ry,I=Math.ceil(R);for(let dy=-I;dy<=I;dy++)for(let dx=-I;dx<=I;dx++){const x=qx+dx,y=qy+dy;if(x<0||y<0||x>=rw||y>=rh)continue;const u=v*(1-Math.hypot(dx,dy)/R);if(u>L[y*rw+x])L[y*rw+x]=u}};
 for(const m of G.mobs){if(m.dead)continue;if(m.burn)put(m.x+m.w/2,m.y+m.h/2,.75,6);else if(m.d.glow&&!m.dark&&!(m.flee&&m.fade<.5))put(m.x+m.w/2,m.y+m.h/2,(m.type==='lantern_fly'?.62:m.type==='ug_heart'?.85:.5)*((m.fl&&UGFLAV[m.fl].dim)||1),m.type==='lantern_fly'?5.5:m.type==='trap_jaw'?3.5:m.type==='ug_heart'?8:4);
  // the Heart's stem glows faintly all the way up to the ceiling
  if(m.type==='ug_heart'&&!m.dark&&m.stalk)for(let s=40;s<m.stalk;s+=48)put(m.x+m.w/2,m.y-s,.32*((m.fl&&UGFLAV[m.fl].dim)||1),2.2)}
 for(const[i]of G.fires){const x=i%W.w,y=(i/W.w)|0;if(x<rx-6||y<ry-6||x>rx+rw+6||y>ry+rh+6)continue;put(x*TS+8,y*TS+8,.95,6)}
 const p=G.player;if(p&&p.burn)put(p.x+6,p.y+20,.8,6)}

// ---------------- drawing ----------------
const R=(ctx,c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
G.ugMob=(ctx,m,c,w,h,X)=>{const t=m.t;
 if(m.type==='lantern_fly'){const fl=m.st==='rest'?Math.sin(t*.05)*.5:Math.sin(t*.35)*3;ctx.globalAlpha=.75;R(ctx,c('#e8dcc0'),-7,3-fl,6,3+fl*.3);R(ctx,c('#e8dcc0'),1,3-fl,6,3+fl*.3);ctx.globalAlpha=1;
  R(ctx,c('#3a2a1a'),-5,4,10,3);R(ctx,c('#5a3e22'),3,3,3,3);R(ctx,'#ffd070',-6,5,4,4);R(ctx,'#fff2c0',-5,6,2,2);R(ctx,c('#3a2a1a'),5,1,1,2);R(ctx,c('#3a2a1a'),6,0,1,1);return true}
 if(m.type==='glow_moth'){const g=m.gc||'#ff9a3a',fl=m.st==='rest'?0:Math.sin(t*.45)*4;ctx.globalAlpha=.85;R(ctx,c(g),-9,2-fl,8,5+fl*.4);R(ctx,c(g),1,2-fl,8,5+fl*.4);R(ctx,c('#fff4e0'),-7,3-fl,3,2);R(ctx,c('#fff4e0'),4,3-fl,3,2);ctx.globalAlpha=1;R(ctx,c('#3a2a2a'),-2,2,4,7);R(ctx,c('#5a4040'),-1,3,2,5);R(ctx,c('#3a2a2a'),1,0,1,2);R(ctx,c('#3a2a2a'),-2,0,1,2);return true}
 if(m.type==='spore_pod'){R(ctx,c('#c02a90'),-4,0,8,8);R(ctx,c('#ff6ad8'),-3,1,6,6);R(ctx,c('#ffd0f0'),-2,2,2,2);return true}
 if(m.type==='bloom_mother'){const sw=Math.sin(t*.04)*2,open=m.spitT>0?Math.sin((1-m.spitT/20)*Math.PI):0,dk=c('#2e5a24'),lg=c('#4e8a32'),pk=c('#ff6ad8'),dp=c('#c02a90'),lt=c('#ffd0f0');
  // roots and broad leaves at the base
  for(const s of[-1,1]){R(ctx,dk,s*8-3,h-8,6,8);R(ctx,dk,s*16-3,h-4,9,4);ctx.fillStyle=lg;ctx.beginPath();ctx.moveTo(s*5,h-10);ctx.quadraticCurveTo(s*30,h-34,s*36,h-5);ctx.quadraticCurveTo(s*18,h-8,s*5,h-10);ctx.fill();ctx.fillStyle=dk;ctx.beginPath();ctx.moveTo(s*4,h-24);ctx.quadraticCurveTo(s*22,h-46,s*28,h-26);ctx.quadraticCurveTo(s*14,h-26,s*4,h-24);ctx.fill()}
  // the stalk
  ctx.strokeStyle=dk;ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(0,h-6);ctx.quadraticCurveTo(sw*2,h*.55,sw,24);ctx.stroke();ctx.strokeStyle=lg;ctx.lineWidth=4;ctx.stroke();
  // the head: a ring of petals around a maw that opens to spit
  ctx.save();ctx.translate(sw,22);ctx.scale(1.6,1.6);const pr=14+open*3;for(let k=0;k<8;k++){const a=k/8*Math.PI*2+t*.01;ctx.fillStyle=k%2?pk:dp;ctx.beginPath();ctx.ellipse(Math.cos(a)*pr*.7,Math.sin(a)*pr*.55,9,5,a,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle=dp;ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#3a0a2a';ctx.beginPath();ctx.ellipse(0,1,4+open*3,2+open*4,0,0,Math.PI*2);ctx.fill();
  for(let k=0;k<6;k++){const a=k/6*Math.PI*2;R(ctx,lt,Math.cos(a)*6-.5,Math.sin(a)*6-.5,1.5,1.5)}ctx.restore();
  // a lashing vine
  if(m.lash>0){const k=Math.sin((1-m.lash/24)*Math.PI),tx=(m.lashX-(m.x+m.w/2))*m.face*k,ty=(m.lashY-m.y)*k+(1-k)*20;ctx.strokeStyle=dk;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(8,h*.5);ctx.quadraticCurveTo(tx*.5,ty-24,tx,ty);ctx.stroke();ctx.strokeStyle=lg;ctx.lineWidth=1.2;ctx.stroke();R(ctx,pk,tx-2,ty-2,4,4)}
  // her health, above her head
  ctx.scale(m.face,1);const bw=72,fr=Math.max(0,m.hp/m.maxHp);R(ctx,'rgba(10,6,14,.75)',-bw/2-1,-12,bw+2,5);R(ctx,'#ff6ad8',-bw/2,-11,bw*fr,3);ctx.scale(m.face,1);return true}
 if(m.type==='ammonite'){const P=c('#c86a2a'),Q=c('#ffb060'),D=c('#7a3a14');R(ctx,P,-6,0,10,10);R(ctx,P,-5,-1,8,12);R(ctx,Q,-4,2,6,6);R(ctx,P,-2,4,2,2);R(ctx,D,-6,4,1,3);R(ctx,D,3,1,1,8);
  for(let k=0;k<4;k++)R(ctx,c('#e8a060'),4,3+k*2+Math.round(Math.sin(t*.1+k)),3+(k%2),1);R(ctx,'#101010',4,2,1,1);return true}
 if(m.type==='trap_jaw'){const shut=m.snap||m.held,lg='#8ad04a',dg='#2e6a1e',org='#ff9a30',wt='#f4f0e0';
  R(ctx,c(dg),-8,6,16,3);R(ctx,c(lg),-7,5,14,2);
  if(!shut){// lying open, flat on the ground, teeth up
   R(ctx,c(lg),-8,3,6,3);R(ctx,c(lg),2,3,6,3);R(ctx,c(dg),-8,5,6,1);R(ctx,c(dg),2,5,6,1);R(ctx,org,-2,4,4,2);R(ctx,'#ffd070',-1,4,2,1);
   for(let k=0;k<3;k++){R(ctx,wt,-7+k*2,2,1,1);R(ctx,wt,3+k*2,2,1,1)}}
  else{// snapped shut: two jaws upright, teeth meshed
   R(ctx,c(lg),-6,-4,5,9);R(ctx,c(lg),1,-4,5,9);R(ctx,c(dg),-6,-4,1,9);R(ctx,c(dg),5,-4,1,9);R(ctx,org,-1,-2,2,6);for(let k=0;k<4;k++){R(ctx,wt,-1,-3+k*2,1,1);R(ctx,wt,0,-2+k*2,1,1)}
   // its vines stay up on both sides, swaying, and one lashes in when it strikes
   for(const s of[-1,1]){const lash=m.slash>0&&(m.slashSide||1)===s?Math.sin((1-m.slash/14)*Math.PI):0,sw=Math.sin(t*.09+s)*2,tx=s*(13+sw)-s*lash*9,ty=-22-lash*6+Math.cos(t*.07+s)*2;
    ctx.strokeStyle=c(dg);ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(s*7,6);ctx.quadraticCurveTo(s*(17+sw),-6,tx,ty);ctx.stroke();ctx.strokeStyle=c(lg);ctx.lineWidth=1;ctx.stroke();
    R(ctx,c(lg),s*(15+sw)-1,-4,2,2);R(ctx,c(dg),tx-1.5,ty-1.5,3,3);R(ctx,org,tx-.5,ty-.5,1,1)}}
  return true}
 return false};
// fires, the Grappler's vine and glowing creature halos
export function ugDraw(ctx,tx0,ty0,tx1,ty1){const W=G.world;if(!W)return;
 for(const[i]of G.fires){const x=i%W.w,y=(i/W.w)|0;if(x<tx0-1||x>tx1+1||y<ty0-1||y>ty1+1)continue;const X=x*TS,Y=y*TS,f=G.tick*.25+i;
  for(let k=0;k<4;k++){const h=6+((Math.sin(f+k*1.7)+1)*4.5|0),bx=X+2+k*3+Math.round(Math.sin(f*.7+k));R(ctx,'#ff5a1a',bx,Y+TS-h,3,h);R(ctx,'#ffa030',bx,Y+TS-h+2,2,h-3);R(ctx,'#ffe080',bx+1,Y+TS-h*.45,1,h*.3)}
  if((G.tick+i)%9===0)G.parts.push({x:X+4+Math.random()*8,y:Y+4,vx:(Math.random()-.5)*.3,vy:-.7,c:Math.random()<.6?'#ff9a2a':'#ffd060',life:18,g:-.02});if((G.tick+i)%37===0)G.parts.push({x:X+8,y:Y,vx:(Math.random()-.5)*.2,vy:-.4,c:'#4a4440',life:70,max:70,smoke:1,s:3+Math.random()*3,g:-.003})}
 {const p=G.player,s=p&&p.inv[p.sel];if(s&&IT[s.k]&&IT[s.k].type==='grapple'&&!p.dead){const gr=p.gr||{used:0,lock:0,rec:0},cx=p.x+p.w/2,y=p.y-9;
  for(let k=0;k<GR_MAX;k++){const X=cx-10+k*6,ready=gr.lock<=0&&k<GR_MAX-gr.used;R(ctx,'rgba(10,8,20,.6)',X-2,y-2,5,5);R(ctx,gr.lock>0?'#6a3a2a':ready?'#8ad04a':'#2e4a26',X-1,y-1,3,3)}
  if(gr.lock>0){R(ctx,'rgba(10,8,20,.6)',cx-12,y+4,24,2);R(ctx,'#ff9a3a',cx-12,y+4,24*(1-gr.lock/GR_LOCK),2)}else if(gr.used>0){R(ctx,'#8ad04a',cx-12,y+4,24*(gr.rec/GR_REC),1)}}}
 for(const q of[G.player,...(G.remotes||[])]){const g=q&&q.grap;if(!g||q.dead)continue;const hx=q.x+q.w/2+q.face*4,hy=q.y+14,dx=g.tx-hx,dy=g.ty-hy,l=Math.hypot(dx,dy)||1,n=Math.max(2,Math.ceil(l/5));
  ctx.strokeStyle='#2e6a1e';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(hx,hy);for(let k=1;k<=n;k++){const t=k/n,wv=Math.sin(t*9+G.tick*.4)*(g.st==='pull'?.6:2)*(1-t);ctx.lineTo(hx+dx*t-dy/l*wv,hy+dy*t+dx/l*wv)}ctx.stroke();ctx.strokeStyle='#8ad04a';ctx.lineWidth=1;ctx.stroke();
  for(let k=1;k<n;k+=3){const t=k/n;R(ctx,'#6ab83a',hx+dx*t-1,hy+dy*t-2,2,2)}R(ctx,'#2e6a1e',g.tx-2,g.ty-2,4,4);R(ctx,'#ff9a30',g.tx-1,g.ty-1,2,2)}}
// coloured halos for glowing creatures, laid over the lighting
export function ugGlow(ctx){for(const m of G.mobs){if(m.dead||!m.d.glow||m.dark||!isFinite(m.x)||!isFinite(m.y))continue;let a=m.flee?Math.max(0,m.fade):1;if(m.type==='lantern_fly')a*=.8+.2*Math.sin(m.t*.08+m.ph);const X=m.x+m.w/2,Y=m.y+m.h/2,Rr=m.type==='ug_heart'?(m.fight?84:66)+Math.sin(m.t*(m.fight?.16:.07))*6:m.type==='trap_jaw'?14:m.type==='lantern_fly'?22:16+m.w*.4;
  const g=ctx.createRadialGradient(X,Y,0,X,Y,Rr);const gc=(m.v&&m.d.fish&&UGVAR[m.v]?UGVAR[m.v].g:0)||m.gc||m.d.glow;if(m.fl&&UGFLAV[m.fl]&&UGFLAV[m.fl].dim)a*=UGFLAV[m.fl].dim;g.addColorStop(0,gc+'88');g.addColorStop(.4,gc+'30');g.addColorStop(1,gc+'00');ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(X-Rr,Y-Rr,Rr*2,Rr*2);ctx.globalAlpha=1}
 const W=G.world;if(!W)return;for(const[i]of G.fires){const x=i%W.w,y=(i/W.w)|0,X=x*TS+8,Y=y*TS+8,Rr=34+Math.sin(G.tick*.2+i)*3;if(Math.abs(X-G.player.x)>900||Math.abs(Y-G.player.y)>600)continue;const g=ctx.createRadialGradient(X,Y,0,X,Y,Rr);g.addColorStop(0,'#ff8a2a40');g.addColorStop(1,'#ff8a2a00');ctx.fillStyle=g;ctx.fillRect(X-Rr,Y-Rr,Rr*2,Rr*2)}}
export {ugAt};
