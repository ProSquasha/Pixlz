// Pixlz — the Journal (J, or the book in the inventory): hints written as the player's own notes, with ink sketches.
// Entries appear as you come across things; each one nudges you toward what to try next.
import {IT,MOB,B,BID,TS} from './data.js';
import {G,zoneAt,isNight,coldStage} from './entities.js';
import {ugAt} from './ugen.js';
import {mineAt} from './mgen.js';
import {sfx} from './music.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- ink sketches (simple line drawings, 240x140) ----------
const INK='#2b1d12';
const S=(inner)=>`<svg viewBox="0 0 240 140" class="jn-ill" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
const ground=(y=118)=>`<path d="M8 ${y} q30 -3 60 0 t60 0 t60 0 t46 0"/><path d="M20 ${y+8} l10 0 M70 ${y+7} l14 0 M150 ${y+8} l8 0 M196 ${y+7} l12 0" stroke-width="1.4"/>`;
const person=(x,y=118,f=1)=>`<circle cx="${x}" cy="${y-52}" r="8"/><path d="M${x} ${y-44} L${x} ${y-20} M${x} ${y-20} L${x-8} ${y} M${x} ${y-20} L${x+8} ${y} M${x} ${y-38} L${x+f*12} ${y-28} M${x} ${y-38} L${x-f*10} ${y-26}"/><path d="M${x+f*3} ${y-53} l${f*2} 0" stroke-width="2.6"/>`;
const bubble=(x,y,inner)=>`<g transform="translate(0,16)"><circle cx="${x-18}" cy="${y+16}" r="2"/><circle cx="${x-12}" cy="${y+9}" r="3"/><path d="M${x-12} ${y+6} q-10 -18 10 -24 q14 -14 30 -2 q22 -4 22 14 q12 14 -6 24 q-6 14 -26 8 q-20 8 -28 -6 q-12 -2 -2 -14z"/>${inner}</g>`;
const tree=(x,y=118,s=1)=>`<path d="M${x-5*s} ${y} L${x-4*s} ${y-40*s} M${x+5*s} ${y} L${x+4*s} ${y-40*s}"/><path d="M${x-4*s} ${y-40*s} q-26 2 -20 -22 q-10 -22 14 -26 q8 -18 26 -6 q24 -6 22 18 q16 16 -6 34 q-10 6 -28 0z"/><path d="M${x-2*s} ${y-20*s} l3 4 M${x+1*s} ${y-30*s} l-3 3" stroke-width="1.4"/>`;
const fish=(x,y,s=1,f=1)=>`<path d="M${x-10*s*f} ${y} q${10*s*f} -8 ${20*s*f} 0 q${-10*s*f} 8 ${-20*s*f} 0z M${x+10*s*f} ${y} l${6*s*f} -5 l0 10z"/><circle cx="${x-5*s*f}" cy="${y-1}" r=".8" fill="${INK}"/>`;
const pond=(x,y,w=90)=>`<path d="M${x} ${y} q${w/2} 18 ${w} 0"/><path d="M${x+10} ${y+4} q6 -3 12 0 M${x+w-30} ${y+5} q6 -3 12 0" stroke-width="1.4"/>`;
const rod=(x,y)=>`<path d="M${x} ${y} L${x+34} ${y-30}"/><path d="M${x+34} ${y-30} q8 10 4 30" stroke-width="1.2"/><circle cx="${x+38}" cy="${y+2}" r="2"/>`;
const pick=(x,y)=>`<path d="M${x-14} ${y-6} q14 -12 28 0"/><path d="M${x} ${y-10} L${x} ${y+16}"/>`;
const bench=(x,y=118)=>`<path d="M${x-22} ${y-22} L${x+22} ${y-22} M${x-18} ${y-22} L${x-18} ${y} M${x+18} ${y-22} L${x+18} ${y} M${x-18} ${y-10} L${x+18} ${y-10}"/><path d="M${x-8} ${y-26} l10 -10 l4 4 l-10 10z" stroke-width="1.6"/>`;
const torch=(x,y)=>`<path d="M${x} ${y} L${x} ${y-22}"/><path d="M${x} ${y-24} q-6 -6 0 -14 q6 8 0 14z"/><path d="M${x-8} ${y-30} l-4 -2 M${x+8} ${y-30} l4 -2 M${x} ${y-42} l0 -4" stroke-width="1.4"/>`;
const moon=(x,y)=>`<path d="M${x} ${y-12} a12 12 0 1 0 10 18 a9 9 0 1 1 -10 -18z"/><path d="M${x+40} ${y-6} l0 4 M${x+38} ${y-4} l4 0 M${x-50} ${y+4} l0 4 M${x-52} ${y+6} l4 0 M${x+70} ${y+12} l0 3" stroke-width="1.4"/>`;
const eyes=(x,y)=>`<circle cx="${x-5}" cy="${y}" r="1.6" fill="${INK}"/><circle cx="${x+5}" cy="${y}" r="1.6" fill="${INK}"/>`;
const rock=(x,y)=>`<path d="M${x-30} ${y} l6 -24 l18 -8 l22 6 l10 26z"/><path d="M${x-12} ${y-18} l3 2 M${x+6} ${y-12} l3 -2 M${x-4} ${y-6} l2 3 M${x+14} ${y-20} l2 2" stroke-width="3"/>`;
const furnace=(x,y=118)=>`<path d="M${x-20} ${y} L${x-20} ${y-34} L${x+20} ${y-34} L${x+20} ${y}"/><path d="M${x-10} ${y-6} L${x-10} ${y-18} q10 -8 20 0 L${x+10} ${y-6}"/><path d="M${x-4} ${y-8} q4 -8 8 0" stroke-width="1.4"/><path d="M${x-20} ${y-22} L${x+20} ${y-22}" stroke-width="1.2"/>`;
const drum=(x,y)=>`<path d="M${x} ${y} q-14 -2 -12 -14 q2 -12 14 -10 q10 4 6 14z"/><path d="M${x} ${y} l8 10 M${x+8} ${y+10} l3 -2 M${x+8} ${y+10} l-1 3"/>`;
const heart=(x,y)=>`<path d="M${x} ${y+10} q-16 -10 -12 -18 q4 -8 12 -2 q8 -6 12 2 q4 8 -12 18z"/>`;
const sword=(x,y)=>`<path d="M${x} ${y+14} L${x+22} ${y-14} M${x+2} ${y+4} L${x+10} ${y+12} M${x} ${y+14} l-4 4"/>`;
const bubbles=(x,y)=>`<circle cx="${x}" cy="${y}" r="3"/><circle cx="${x+6}" cy="${y-12}" r="2.2"/><circle cx="${x-2}" cy="${y-22}" r="1.6"/>`;
const flake=(x,y)=>`<path d="M${x} ${y-10} L${x} ${y+10} M${x-9} ${y-5} L${x+9} ${y+5} M${x-9} ${y+5} L${x+9} ${y-5}" stroke-width="1.8"/>`;
const bird=(x,y)=>`<path d="M${x-10} ${y} q10 -10 20 0 q-10 6 -20 0z M${x+10} ${y-2} l6 2 l-6 2 M${x-10} ${y} l-6 -4 M${x-2} ${y+4} l0 6 M${x+3} ${y+4} l0 6"/><circle cx="${x+6}" cy="${y-2}" r=".9" fill="${INK}"/>`;
const berry=(x,y)=>`<circle cx="${x}" cy="${y}" r="4"/><circle cx="${x+7}" cy="${y+2}" r="4"/><path d="M${x+2} ${y-4} q2 -6 6 -6"/>`;
const shroom=(x,y)=>`<path d="M${x-12} ${y-14} q12 -16 24 0z M${x-3} ${y-14} L${x-3} ${y} M${x+3} ${y-14} L${x+3} ${y}"/><path d="M${x-16} ${y-24} l-3 -3 M${x+16} ${y-24} l3 -3 M${x} ${y-32} l0 -4" stroke-width="1.4"/>`;
const cart=(x,y=118)=>`<path d="M${x-40} ${y-2} L${x+40} ${y-2} M${x-40} ${y-6} L${x+40} ${y-6}" stroke-width="1.4"/><path d="M${x-18} ${y-12} L${x-22} ${y-30} L${x+22} ${y-30} L${x+18} ${y-12}z"/><circle cx="${x-10}" cy="${y-9}" r="4"/><circle cx="${x+10}" cy="${y-9}" r="4"/><path d="M${x-50} ${y} L${x-50} ${y-60} L${x+50} ${y-60} L${x+50} ${y}" stroke-width="3"/>`;
const bucket=(x,y)=>`<path d="M${x-14} ${y-20} L${x-10} ${y} L${x+10} ${y} L${x+14} ${y-20}z M${x-14} ${y-20} q14 -16 28 0"/>`;
const bed=(x,y=118)=>`<path d="M${x-30} ${y} L${x-30} ${y-26} M${x+30} ${y} L${x+30} ${y-16} M${x-30} ${y-12} L${x+30} ${y-12} M${x-26} ${y-18} q6 -8 12 0"/>`;
const ink=(t)=>`<path d="M${t}" stroke-width="1.3"/>`;
const ore=(x,y)=>`<path d="M${x-10} ${y} l4 -10 l10 -2 l8 8 l-4 6z"/><path d="M${x-2} ${y-5} l2 1" stroke-width="3"/>`;

// ---------- the entries ----------
// when: a check run every half second; id order is roughly how a game unfolds
const has=k=>{const p=G.player;return p&&(p.inv.some(s=>s&&s.k===k)||(p.armor||[]).some(s=>s&&s.k===k))};
const hasAny=re=>{const p=G.player;return p&&p.inv.some(s=>s&&re.test(s.k))};
const near=(test,r)=>{const p=G.player,W=G.world,cx=Math.floor((p.x+6)/TS),cy=Math.floor((p.y+20)/TS);for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++)if(test(W.get(x,y)))return true;return false};
const mobNear=(test,r)=>{const p=G.player;return G.mobs.some(m=>!m.dead&&test(m)&&Math.hypot(m.x-p.x,m.y-p.y)<r*TS)};
const tile=()=>{const p=G.player;return[Math.floor((p.x+6)/TS),Math.floor((p.y+20)/TS)]};
export const ENTRIES=[
 {id:'wake',t:'Waking up',when:()=>true,
  ill:S(ground()+tree(70)+person(150)+bubble(176,24,`<path d="M168 22 l8 -6 l8 6 l-8 6z"/>`)),
  txt:['I woke up with nothing but the clothes on my back. The trees here look sturdy.','Maybe I could punch some wood loose and make something useful out of it.']},
 {id:'wood',t:'Planks and a workbench',when:()=>hasAny(/_log$/),
  ill:S(ground()+person(70)+bench(160)+bubble(96,20,`<path d="M92 14 l22 0 M92 20 l22 0 M92 26 l22 0" stroke-width="1.6"/>`)),
  txt:['Logs split nicely into planks. With enough of them I could knock together a workbench.','A proper bench should let me make real tools instead of using my fists.']},
 {id:'tools',t:'The first tools',when:()=>has('workbench')||G.stats&&(G.stats.known||[]).includes('workbench'),
  ill:S(ground()+bench(80)+person(150)+bubble(176,22,pick(184,10))),
  txt:['The workbench works! A wooden pickaxe should crack stone, and an axe will make short work of trees.','Stone tools would be stronger still. Each better material should let me dig into harder rock.']},
 {id:'night',t:'When the sun goes down',when:()=>isNight()&&zoneAt(...tile())==='surface',
  ill:S(ground()+moon(70,34)+person(150)+torch(176,96)+eyes(36,96)+eyes(214,90)),
  txt:['It is getting dark, and I am sure I saw eyes watching me from the trees.','Things come out at night. A torch keeps the worst of them away, and walls would be better. A bed would let me sleep until dawn.']},
 {id:'cave',t:'Into the dark',when:()=>{const[x,y]=tile();return zoneAt(x,y)!=='surface'&&y>G.world.surf[x]+12},
  ill:S(`<path d="M8 30 q40 14 80 4 q40 -10 70 6 q30 12 74 0 M8 120 q50 -10 100 0 q50 10 124 -2"/>`+person(110,118)+torch(132,96)+eyes(200,72)),
  txt:['The deeper I go, the darker it gets. My torches are the only thing keeping me company down here.','I should place them as I go, so I can find my way back up.']},
 {id:'ore',t:'Shiny flecks',when:()=>near(id=>{const b=B[id];return b&&/_ore$/.test(b.k)},5),
  ill:S(ground()+rock(70,118)+person(150)+bubble(176,22,furnace(192,40))),
  txt:['Some of this stone has bright flecks in it. Ore! Coal, copper, tin, maybe more.','Raw ore won\'t do much on its own. A furnace could melt it down into ingots, and ingots make far better tools.']},
 {id:'smelt',t:'Raw ore',when:()=>hasAny(/^raw_/),
  ill:S(ground()+furnace(120)+ore(60,112)+ore(76,116)),
  txt:['Ore comes out of the rock in raw lumps. Three or so melt into an ingot at a furnace, and a forge gets even more out of them.','Nine raw lumps pack into a block, too, if I want to store them.']},
 {id:'fish',t:'Something in the water',when:()=>mobNear(m=>m.d.fish&&!m.d.fry&&!m.tame,10),
  ill:S(`<path d="M8 104 L112 104 M208 104 L232 104"/><path d="M112 104 q48 34 96 0"/><path d="M126 110 q6 -3 12 0 M176 112 q6 -3 12 0" stroke-width="1.2"/>`+fish(150,116)+fish(182,114,.8,-1)+person(60,104)+bubble(88,22,`<path d="M80 36 L104 14"/><path d="M104 14 q6 8 3 22" stroke-width="1.2"/><circle cx="107" cy="37" r="2"/>`)),
  txt:['I discovered some fish swimming in a pond. I wonder if I can catch some to eat.','A stick, some string and a bit of patience might do it.']},
 {id:'hungry',t:'An empty stomach',when:()=>G.player.food<45,
  ill:S(ground()+person(110)+bubble(136,20,drum(150,30))),
  txt:['My stomach won\'t stop growling. I need to eat something soon.','Berries, fruit and fish will do. Meat is better cooked, and a prep table would let me make real meals.']},
 {id:'hurt',t:'That hurt',when:()=>G.player.hp<G.player.maxHp*.55&&!G.player.dead,
  ill:S(ground()+person(110)+heart(70,40)+sword(150,40)),
  txt:['I got hurt badly out there. Food slowly mends me, and bandages would work faster.','Next time I should have a sword ready, and maybe some armor.']},
 {id:'breath',t:'Holding my breath',when:()=>!!G.player.headWater,
  ill:S(`<path d="M8 30 q30 -6 60 0 t60 0 t60 0 t44 0"/>`+person(120,120)+bubbles(140,60)+fish(60,90)),
  txt:['I can\'t stay under for long. When my air runs out, I start to drown.','I should come up for air often, and see if anything could help me breathe.']},
 {id:'cold',t:'Numb fingers',when:()=>coldStage(G.player)>0,
  ill:S(ground()+person(120)+flake(60,40)+flake(180,30)+flake(150,70)),
  txt:['It is bitterly cold here. My fingers are going numb and I move slower.','Warm clothes would help, or a fire to stand by. Fur from animals might make good gear.']},
 {id:'birds',t:'A bright jungle bird',when:()=>mobNear(m=>m.d.kind==='jungle'&&!m.tame,8),
  ill:S(ground()+tree(196)+person(80)+bird(150,62)+berry(116,86)),
  txt:['A brightly coloured bird in the jungle keeps watching me from the branches. I think it wants something.','If I dropped some fruit near it a few times, maybe it would learn to trust me.']},
 {id:'raptor',t:'Eyes in the sky',when:()=>mobNear(m=>m.d.kind==='prey'&&!m.tame,14),
  ill:S(ground()+person(90)+`<path d="M106 70 l12 -4"/><path d="M118 62 q6 -4 10 2 q-4 6 -10 2z" stroke-width="1.6"/>`+`<path d="M150 40 q14 -16 28 0 q14 -16 28 0"/><path d="M178 40 l0 6"/>`),
  txt:['A big bird of prey has been circling overhead, watching everything I do.','If I stood very still and held out some raw meat (or a fresh fish, for the ones that hunt the water), it might come down and take it. Maybe after a few times it would stay.']},
 {id:'deeper',t:'Rock too hard to dig',when:()=>{const[x,y]=tile(),L=G.world.layers;return L&&L.slate&&y>L.slate},
  ill:S(ground()+rock(80,118)+person(160)+bubble(186,22,pick(194,10)+`<path d="M210 4 l6 -4" stroke-width="1.6"/>`)),
  txt:['The stone down here barely scratches. My pickaxe isn\'t strong enough for it.','The Index has a list of which pickaxe breaks which rock. Better metal first, then deeper.']},
 {id:'undergrowth',t:'A glowing forest',when:()=>{const[x,y]=tile();return G.world.under&&ugAt(G.world,x,y,2)},
  ill:S(ground()+shroom(60,118)+shroom(190,118)+person(125)+berry(96,60)),
  txt:['There is a whole forest hidden underground here, lit by its own glowing plants.','Those bright berries look edible. I bet they would help me see in the dark. The vine plants look hungry, though.']},
 {id:'mineshaft',t:'Someone was here before',when:()=>{const[x,y]=tile();return G.world.mines&&mineAt(G.world,x,y)},
  ill:S(cart(120)+person(190)),
  txt:['Old timber supports, rusty rails, an abandoned cart. Miners worked these tunnels long ago.','Where did they all go? They may have left supplies, or ore, behind.']},
 {id:'aquarium',t:'Keeping fish',when:()=>hasAny(/_bucket$/)&&mobNear(m=>m.d.fish&&m.landed,6),
  ill:S(ground()+person(70)+bucket(120,112)+fish(170,110)),
  txt:['A fish flopping on land could go straight into a bucket, alive.','If I built a little pond to keep them in and fed them, maybe they would have young.','Pond fish snap up seeds, berries, jerky or meat. Sea fish only want raw meat.']},
 {id:'missing',t:'Crying in the dark',when:()=>mobNear(m=>m.type==='missing'&&(m.state==='sob'||m.state==='pace'),40),
  ill:S(`<path d="M8 120 L232 120"/>`+`<path d="M190 118 q-12 -2 -12 -14 q0 -10 10 -12 q10 0 12 10 q2 12 -10 16z"/>`+person(60)+`<path d="M150 70 q6 -6 12 0 M150 60 q6 -6 12 0" stroke-width="1.4"/>`),
  txt:['I heard someone crying, deep in the dark. It doesn\'t sound like anyone I know.','I don\'t think I should get any closer. Or shine a light on it.']},
];
const BY=new Map(ENTRIES.map(e=>[e.id,e]));

// ---------- unlocking ----------
const list=()=>{G.stats=G.stats||{};if(!Array.isArray(G.stats.journal))G.stats.journal=[];return G.stats.journal};
let toastFn=null;export function setJournalToast(f){toastFn=f}
export function journalTick(){const p=G.player;if(!p||!G.world||p.dead||G.tick%30)return;const got=list();
 for(const e of ENTRIES){if(got.some(g=>g.id===e.id))continue;let ok=false;try{ok=e.when()}catch(err){ok=false}
  if(ok){got.push({id:e.id,n:0});if(toastFn&&e.id!=='wake')toastFn('New journal entry!');if(e.id!=='wake')sfx('page');if(open)render();break}}}
export const journalNew=()=>list().filter(g=>!g.r).length;

// ---------- the book ----------
let box=null,open=false,cur=null;
export const journalOpen=()=>open;
export function toggleJournal(v){open=v!==undefined?v:!open;if(!box)build();box.style.display=open?'':'none';if(open){sfx('page');const L=list();if(!cur||!L.some(g=>g.id===cur))cur=(L.find(g=>!g.r)||L[L.length-1]||{}).id;render()}}
function build(){box=document.createElement('div');box.id='journal';box.style.display='none';document.body.appendChild(box);
 const st=document.createElement('style');st.textContent=`
#journal{position:fixed;inset:0;z-index:46;display:grid;place-items:center;background:rgba(8,6,4,.55)}
#journal .jb{position:relative;width:min(1000px,94vw);height:min(640px,88vh);padding:22px;box-sizing:border-box;border-radius:10px;
 background:radial-gradient(ellipse at 30% 20%,#7a4a2a,#5a341c 60%,#43260f);box-shadow:0 18px 50px rgba(0,0,0,.7),inset 0 0 0 3px #2e1a0a,inset 0 0 30px rgba(0,0,0,.5)}
#journal .jb::before{content:'';position:absolute;inset:9px;border:2px dashed #c8955a;border-radius:6px;opacity:.55;pointer-events:none}
#journal .pages{position:relative;display:grid;grid-template-columns:1fr 1fr;height:100%;border-radius:4px;overflow:hidden;box-shadow:0 0 0 2px #3a220e}
#journal .pg{position:relative;padding:28px 30px;overflow:auto;color:#2b1d12;font-family:Georgia,'Times New Roman',serif;
 background:linear-gradient(90deg,#e9d8ab,#f1e3bc 12%,#efe0b6 88%,#dcc690);box-sizing:border-box}
#journal .pg.l{background:linear-gradient(90deg,#dcc690,#efe0b6 12%,#f1e3bc 88%,#cdb57d);box-shadow:inset -18px 0 24px -14px rgba(60,34,10,.55)}
#journal .pg.r{box-shadow:inset 18px 0 24px -14px rgba(60,34,10,.55)}
#journal h2{margin:0 0 4px;font-size:30px;font-style:italic;font-weight:700;letter-spacing:.5px}
#journal .sub{font-size:14px;color:#6a5236;margin:0 0 14px;font-style:italic}
#journal ol{list-style:none;margin:0;padding:0}
#journal li button{display:flex;align-items:baseline;gap:10px;width:100%;text-align:left;background:none;border:0;border-bottom:1px dotted #a88a5c;padding:7px 2px;font:17px Georgia,serif;color:#2b1d12;cursor:pointer;min-height:0}
#journal li button:hover{background:rgba(120,80,30,.08)}
#journal li button.on{font-weight:700;background:rgba(120,80,30,.14)}
#journal li i{font-size:13px;color:#7a6040;width:22px;flex:none}
#journal li .nw{margin-left:auto;font:italic 12px Georgia,serif;color:#9a2a1a}
#journal .lock{color:#a08a68;font-style:italic;font-size:16px;padding:7px 2px;border-bottom:1px dotted #c8b088}
#journal .jn-ill{display:block;width:100%;max-width:380px;margin:6px auto 14px;background:rgba(255,248,225,.35);border:1px solid #b89a68;border-radius:2px}
#journal .et{font-size:26px;font-style:italic;margin:0 0 2px}
#journal .en{font-size:13px;color:#7a6040;font-style:italic;margin:0 0 10px}
#journal .tx p{font-size:18px;line-height:1.55;margin:0 0 10px;font-style:italic}
#journal .nav{position:absolute;left:30px;right:30px;bottom:16px;display:flex;justify-content:space-between;font:italic 14px Georgia,serif;color:#6a5236}
#journal .nav button{background:none;border:1px solid #a88a5c;color:#4a3420;font:italic 14px Georgia,serif;padding:3px 12px;cursor:pointer;min-height:0}
#journal .nav button:disabled{opacity:.35;cursor:default}
#journal .jx{position:absolute;top:6px;right:8px;z-index:2;background:#3a220e;color:#f1e3bc;border:2px solid #c8955a;width:34px;height:34px;min-height:0;font-size:16px;cursor:pointer;border-radius:50%}
#journal .ribbon{position:absolute;top:-6px;left:calc(50% + 40px);width:16px;height:84px;background:#8a1e1e;clip-path:polygon(0 0,100% 0,100% 100%,50% 86%,0 100%);box-shadow:0 2px 3px rgba(0,0,0,.4)}
`;document.head.appendChild(st);
 box.addEventListener('mousedown',e=>{e.stopPropagation();const b=e.target.closest('[data-je]');if(b){cur=b.dataset.je;sfx('page');render();return}
  const n=e.target.closest('[data-jn]');if(n&&!n.disabled){const L=list(),i=L.findIndex(g=>g.id===cur)+(+n.dataset.jn);if(L[i]){cur=L[i].id;sfx('page');render()}return}
  if(e.target.closest('[data-jx]')||e.target===box)toggleJournal(false)});
 box.addEventListener('wheel',e=>e.stopPropagation(),{passive:true})}
function render(){if(!box)return;const L=list(),i=L.findIndex(g=>g.id===cur),g=L[i],e=g&&BY.get(g.id);if(g)g.r=1;
 const left=L.map((q,k)=>{const en=BY.get(q.id);return en?`<li><button data-je="${q.id}" class="${q.id===cur?'on':''}"><i>${k+1}.</i>${esc(en.t)}${q.r?'':'<span class=nw>new</span>'}</button></li>`:''}).join('');
 const remain=ENTRIES.length-L.length;
 box.innerHTML=`<div class=jb><div class=ribbon></div><button class=jx data-jx aria-label="Close the journal">✕</button><div class=pages>
  <div class="pg l"><h2>Journal</h2><p class=sub>Notes from my travels</p><ol>${left}</ol>${remain>0?`<p class=lock>${remain} more page${remain>1?'s':''} yet to be written…</p>`:''}</div>
  <div class="pg r">${e?`<p class=et>${esc(e.t)}</p><p class=en>Entry ${i+1}</p>${e.ill}<div class=tx>${e.txt.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`:'<p class=tx><p>Nothing written yet.</p></p>'}
  <div class=nav><button data-jn="-1" ${i<=0?'disabled':''}>‹ Previous</button><span>${L.length?`${i+1} / ${L.length}`:''}</span><button data-jn="1" ${i>=L.length-1?'disabled':''}>Next ›</button></div></div>
 </div></div>`}
