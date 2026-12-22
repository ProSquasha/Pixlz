// Pixlz — HUD, inventory, crafting, chests, menus (DOM)
import {IT,R,B,BID,STATIONS,TS,TIERS,ANYNAME,UGFLAV} from './data.js';
import {iconURL} from './textures.js';
import {G,exOf,addItem,countItem,removeItem,msg,dropItem,defense,hasCleanWater,countIn,removeIn,invCap,packBusy} from './entities.js';
import {sfx,nowPlaying} from './music.js';
import {BIONAME} from './worldgen.js';
import {OBIO,OZONE} from './ogen.js';
import {ugAt} from './ugen.js';
import {mineAt} from './mgen.js';
import {coords} from './map.js';
import {nearFire,fmt as fuelFmt} from './fire.js';
import {zoneAt,coldStage,COLD_NAMES,heatStage,HEAT_NAMES} from './entities.js';
import {NAMES as WXN,isCold} from './weather.js';
import {CATS,catOf,recipeUnlocked,markKnown,openIndex,closeIndex,BOOK,JBOOK} from './codex.js';
import {toggleJournal,journalNew} from './journal.js';
export const UI={open:false,cursor:null,trash:null,filter:'can',cat:'all',search:'',hoverPanel:false};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let hud,hot,bars,info,inv,cur,tip,msgs,hotName;
export function buildUI(){
 hud=document.createElement('div');hud.id='hud';hud.innerHTML=`<div id=hot></div><div id=hotName></div><div id=bars></div><div id=info></div><div id=msgs></div>`;document.body.appendChild(hud);
 hot=$('#hot');bars=$('#bars');info=$('#info');msgs=$('#msgs');hotName=$('#hotName');
 inv=document.createElement('div');inv.id='inv';inv.className='hidden';document.body.appendChild(inv);
 cur=document.createElement('div');cur.id='cur';document.body.appendChild(cur);
 tip=document.createElement('div');tip.id='tip';document.body.appendChild(tip);
 hot.addEventListener('mousedown',e=>{const el=e.target.closest('.slot');if(!el)return;e.stopPropagation();e.preventDefault();if(UI.open){slotDown(e,el);return}G.player.sel=+el.dataset.i;updateHUD(true)});
 inv.addEventListener('mousedown',e=>{e.stopPropagation();const el=e.target.closest('.slot');if(el){e.preventDefault();slotDown(e,el);return}const r=e.target.closest('[data-r]');if(r){e.preventDefault();craft(+r.dataset.r,e.shiftKey);return}const f=e.target.closest('[data-f]');if(f){UI.filter=f.dataset.f;refreshInv();return}const cb=e.target.closest('[data-c]');if(cb){UI.cat=cb.dataset.c;refreshInv();return}if(e.target.closest('[data-a=index]')){e.preventDefault();openIndex()}if(e.target.closest('[data-a=journal]')){e.preventDefault();toggleJournal(true)}});
 inv.addEventListener('contextmenu',e=>e.preventDefault());hot.addEventListener('contextmenu',e=>e.preventDefault());
 inv.addEventListener('input',e=>{if(e.target.id==='srch'){UI.search=e.target.value.toLowerCase();refreshCraft()}});
 for(const el of[hot,inv]){el.addEventListener('mouseenter',()=>UI.hoverPanel=true);el.addEventListener('mouseleave',()=>{UI.hoverPanel=false;tip.style.display='none'})}
 document.addEventListener('mousemove',e=>{cur.style.left=(e.clientX+4)+'px';cur.style.top=(e.clientY+4)+'px';tip.style.left=(e.clientX+16)+'px';tip.style.top=(e.clientY+14)+'px';
  const el=e.target.closest&&e.target.closest('[data-tip]');if(el&&!UI.cursor){tip.innerHTML=el.dataset.tip;tip.style.display='block'}else tip.style.display='none'});
 updateHUD(true)}
function arr(src){return src==='inv'?G.player.inv:src==='chest'?(G.openChest&&G.openChest.slots):src==='armor'?G.player.armor:null}
addEventListener('keydown',e=>{if(e.code==='KeyQ')UI.qHeld=true});addEventListener('keyup',e=>{if(e.code==='KeyQ')UI.qHeld=false});addEventListener('blur',()=>{UI.qHeld=false});
function slotDown(e,el){const src=el.dataset.src,i=+el.dataset.i,right=e.button===2;
 if(UI.qHeld&&!right&&src!=='trash'){const a=arr(src);if(a&&a[i]&&!UI.cursor){UI.trash=a[i];a[i]=null;sfx('click');refreshAll();return}}
 if(src==='trash'){if(UI.cursor){UI.trash=UI.cursor;UI.cursor=null}else if(UI.trash){UI.cursor=UI.trash;UI.trash=null}refreshAll();return}
 const a=arr(src);if(!a)return;const s=a[i],c=UI.cursor;
 if(e.shiftKey&&!right&&s){quickMove(src,i);refreshAll();return}
 if(src==='armor'&&c&&!(i===3?IT[c.k].type==='equip':i===4?IT[c.k].offhand:IT[c.k].type==='armor'&&IT[c.k].slot===i))return;
 if(src==='armor'&&i===3&&s&&packBusy(G.player)){msg('Empty the backpack rows before taking it off','#ffb070');return}
 if(src==='inv'&&i>=invCap(G.player))return;
 if(!right){if(!c){a[i]=null;UI.cursor=s}else if(!s){a[i]=c;UI.cursor=null}else if(s.k===c.k){const m=Math.min(c.n,IT[s.k].stack-s.n);s.n+=m;c.n-=m;if(!c.n)UI.cursor=null}else{a[i]=c;UI.cursor=s}}
 else{if(!c&&s){const h=Math.ceil(s.n/2);UI.cursor={k:s.k,n:h};s.n-=h;if(!s.n)a[i]=null}else if(c&&(!s||(s.k===c.k&&s.n<IT[c.k].stack))){if(src==='armor'&&s)return;if(!s)a[i]={k:c.k,n:1};else s.n++;c.n--;if(!c.n)UI.cursor=null}}
 sfx('click');refreshAll()}
function quickMove(src,i){const p=G.player,a=arr(src),s=a[i];const it=IT[s.k];
 if(src==='inv'&&it.type==='armor'){const o=p.armor[it.slot];p.armor[it.slot]=s;a[i]=o;return}
 if(src==='inv'&&it.offhand&&!G.openChest){const o=p.armor[4];p.armor[4]=s;a[i]=o||null;return}
 if(src==='inv'&&it.type==='equip'){if(packBusy(p)){msg('Empty the backpack rows before taking it off','#ffb070');return}const o=p.armor[3];p.armor[3]=s;a[i]=o;return}
 if(src==='armor'&&i===3&&packBusy(p)){msg('Empty the backpack rows before taking it off','#ffb070');return}
 if(src==='armor'){const left=addItem(p,s.k,s.n,exOf(s));if(!left)a[i]=null;return}
 if(src==='inv'&&G.openChest){const left=putInto(G.openChest.slots,s.k,s.n,exOf(s));if(left)s.n=left;else a[i]=null;return}
 if(src==='chest'){const left=addItem(p,s.k,s.n,exOf(s));if(left)s.n=left;else a[i]=null;return}
 const range=i<10?[10,invCap(p)]:[0,10];const tmp=a[i];a[i]=null;let n=tmp.n;
 for(let j=range[0];j<range[1]&&n;j++){const t=a[j];if(t&&t.k===tmp.k&&t.n<it.stack&&!exOf(t)&&!exOf(tmp)){const m=Math.min(n,it.stack-t.n);t.n+=m;n-=m}}
 for(let j=range[0];j<range[1]&&n;j++){if(!a[j]){a[j]=Object.assign({},tmp,{n});n=0}}if(n)a[i]=Object.assign({},tmp,{n})}
function putInto(slots,k,n,ex){const st=IT[k].stack;if(ex){for(let i=0;i<slots.length&&n;i++)if(!slots[i]){slots[i]=Object.assign({k,n:Math.min(n,st)},ex);n-=Math.min(n,st)}return n}for(const s of slots)if(s&&s.k===k&&s.n<st&&n&&!exOf(s)){const m=Math.min(n,st-s.n);s.n+=m;n-=m}for(let i=0;i<slots.length&&n;i++)if(!slots[i]){slots[i]={k,n:Math.min(n,st)};n-=Math.min(n,st)}return n}
export function itemTip(k,n){if(typeof n!=='object')n=null;const it=IT[k];if(!it)return'';let l=[`<b>${esc(it.n)}</b>`];if(it.skin)l.push(`Water: ${(n&&n.ch)||0} / ${it.skin} drinks<br><i>Left-click fresh water to fill it, right-click to drink</i>`);if(it.cool)l.push('<i>Keeps you cooler in the heat</i>');if(it.ice)l.push('<i>Scooped-up slush. Thaw it at a furnace for a bucket of water</i>');if(k==='packed_ice')l.push('<i>Cools the air around it. Melts beside a fire or in the desert heat</i>');if(it.water)l.push('<i>Right-click to drink</i>');
 if(it.type==='tool'){if(it.tool==='pick')l.push(`Pickaxe power ${it.p}`,`Mining speed ${it.spd.toFixed(2)}×`);if(it.tool==='axe')l.push(`Chopping speed ${it.spd.toFixed(2)}×`);if(it.tool==='sword')l.push(`${it.dmg} melee damage`);if(it.tool==='bow')l.push(`${it.dmg} ranged damage`,'Uses flint arrows');if(it.tool==='hammer')l.push('Removes background walls');if(it.dmg&&it.tool!=='sword'&&it.tool!=='bow')l.push(`${it.dmg} damage`)}
 if(it.type==='armor')l.push(`${it.def} defense`,['Head','Body','Legs'][it.slot]);
 if(k==='backpack')l.push('Equipment slot','Adds two rows to your inventory');if(k==='parachute')l.push('Equipment slot','Press Space while falling to open it and land safely','Space again cuts it loose','2 minutes to repack after each use');if(it.type==='bandage')l.push(`Heals ${it.heal}`,'Short cooldown between bandages');if(it.shield)l.push('Equipment slot',`Blocks ${Math.round(it.block*100)}% of hits from the front`,'Hold right click with a tool in hand to raise it');if(k==='jar')l.push('Right click a small fish or a fairy to catch it');if(it.type==='block'&&B[it.place]&&B[it.place].jar)l.push('Right click to place it','Hold right click for 3 seconds to let it go');if(k==='hemp')l.push('Spun into cloth at a workbench');if(k==='seaweed')l.push('Salt and dry it at a prep table');if(it.lumi)l.push('See further in the dark for 4 minutes');if(it.molotov)l.push('Throw it to start a fire','Burns plants and wood it touches, and anything that walks through');if(it.type==='grapple')l.push('Click a surface to latch on and pull yourself to it',`Reach ${Math.round(it.range)} blocks; it grabs the first thing in the way`);if(k==='trap_jaw_vine')l.push('Used to make a Grappler');if(k==='glow_pod')l.push('Three of these and a jar make Bio-Oil');if(k==='bio_oil')l.push('Mixed with cloth into a Molotov');
 if(it.type==='food'){l.push(`Restores ${it.food} food${it.heal?`, ${it.heal} health`:''}`);if(it.nourish)l.push(`Nourished for ${Math.round(it.nourish/3600)} min: hunger drops much slower`);if(it.bowl)l.push('Gives the bowl back');if(it.tainted)l.push('<i style="color:#a8b88a">Smells faintly metallic</i>')}
 if(it.type==='seed')l.push('Plant on farmland');if(it.fireRes)l.push('Lava and fireballs can\'t hurt you for 2 minutes');if(k==='spikes')l.push('Hurts and slows anything that walks in. A fall onto them hurts a lot more');if(it.type==='bucket')l.push(it.water?'Click to pour':'Click water to fill');if(it.tool==='hoe')l.push('Tills grass and dirt into farmland');if(k==='WATER')l.push('Any bucket of fresh water. The bucket is returned');if(k==='SALTWATER')l.push('Any bucket of sea water. The bucket is returned, but a wooden one burns');if(it.type==='potion'){l.push(`Heals ${it.heal}`);if(it.regen)l.push(`Then strong regeneration for ${it.regen/60} seconds`);l.push('Shares a 30 second cooldown with other potions')}if(it.type==='gun'){l.push(it.pel>1?`${it.pel} pellets × ${it.dmg} damage`:`${it.dmg} damage${it.ranged?', more at long range':''}`);if(it.pel>1)l.push('Land every pellet for bonus damage');if(it.pierce)l.push('Shots pierce 2 enemies, then hit a third for 55%');if(it.hyper)l.push('Fully automatic: hold to fire','Never needs loading');else{l.push(`Loads 1 Black Powder + 1 ${IT[it.ammo].n}`,it.delay?'Slight delay after the trigger':'Fires instantly');if(n&&n.loaded!==undefined)l.push(n.loaded?'<i style="color:#8fe08f">Loaded</i>':'<i style="color:#ff9a8a">Empty: click or R to reload</i>')}}
 if(it.type==='horn')l.push('Blow to scare off nearby wolves','20 second cooldown');if(it.type==='essence')l.push('Consume to permanently see further in the dark',`Your sight: ${G.player.vision||0}/10`);if(it.type==='throw')l.push(it.hyper?'Fully automatic: hold to throw, never runs out':'Throw to blast through rock');if(it.type==='heart')l.push('Use to raise your max health by 20, for good');
 if(it.type==='block'){const b=B[it.place];if(b.light)l.push('Gives off light');if(b.station)l.push('Crafting station');if(b.p>0)l.push(`Needs pickaxe power ${b.p}`)}
 if(it.type==='wall')l.push('Background wall');return l.join('<br>')}
function slot(s,src,i,extra=''){const t=s?itemTip(s.k,s):'';return`<div class="slot${s&&IT[s.k]&&IT[s.k].chroma?' chroma':''} ${extra}" data-src="${src}" data-i="${i}" ${s?`data-tip="${t.replace(/"/g,'&quot;')}"`:''}>${s?`<img src="${iconURL(s.k)}" alt=""><span>${s.n>1?s.n:''}</span>${IT[s.k]&&IT[s.k].skin?`<b class=skw style="--f:${(s.ch||0)/IT[s.k].skin}"></b>`:''}`:''}</div>`}
export function nearStations(){const p=G.player,W=G.world,set=new Set(['none']);const cx=Math.floor((p.x+6)/TS),cy=Math.floor((p.y+20)/TS);
 for(let dy=-4;dy<=4;dy++)for(let dx=-6;dx<=6;dx++){const b=B[W.get(cx+dx,cy+dy)];if(b.station&&(!G.stationLit||G.stationLit(cx+dx,cy+dy)))set.add(b.k)}if(G.shipStations)for(const k of G.shipStations(G.player))set.add(k);return set}
// chests within crafting reach share their contents with the crafting menu
export function nearChests(){const p=G.player,W=G.world,out=[];const cx=Math.floor((p.x+6)/TS),cy=Math.floor((p.y+20)/TS);
 for(let dy=-4;dy<=4;dy++)for(let dx=-6;dx<=6;dx++){const x=cx+dx,y=cy+dy;if(!B[W.get(x,y)].chest)continue;const i=y*W.w+x;if(G.chestLocked&&G.chestLocked(i))continue;// another player has it open
  let c=W.chests.get(i);if(!c){c=new Array(20).fill(null);W.chests.set(i,c)}c._i=i;out.push(c)}return out}
function craftLists(){return[G.player.inv,...nearChests()]}
const stName=k=>k==='none'?'Hands':B[BID[k]].n;
function canCraft(r,st,L){if(!st.has(r.st))return false;L=L||craftLists();for(const k in r.inp)if(countIn(L,k)<r.inp[k])return false;return true}
let craftList=[];
function refreshCraft(){const box=$('#craft');if(!box)return;const st=nearStations();
 const LISTS=craftLists();{const ks=[];for(const L of LISTS.slice(1))for(const s of L)if(s)ks.push(s.k);if(ks.length)markKnown(ks)}
 const all=R.map((r,i)=>({r,i,u:recipeUnlocked(r)}));const locked=all.filter(e=>!e.u).length;
 craftList=all.filter(e=>e.u&&(UI.cat==='all'||catOf(e.r.out)===UI.cat)).map(e=>({r:e.r,i:e.i,ok:canCraft(e.r,st,LISTS)})).filter(e=>(UI.filter==='all'||e.ok)&&(!UI.search||IT[e.r.out].n.toLowerCase().includes(UI.search)));
 if(UI.filter==='all')craftList.sort((a,b)=>b.ok-a.ok);
 $('#stations').textContent='Near: '+[...st].filter(s=>s!=='none').map(stName).join(', ')||'Near: nothing';if(st.size===1)$('#stations').textContent='No crafting station nearby';{const nc=LISTS.length-1;if(nc)$('#stations').textContent+=` · using ${nc} chest${nc>1?'s':''}`}
 box.innerHTML=craftList.map(({r,i,ok})=>`<div class="rc ${ok?'':'no'}" data-r="${i}" data-tip="${itemTip(r.out).replace(/"/g,'&quot;')}"><img src="${iconURL(r.out)}" alt=""><div><b>${esc(IT[r.out].n)}${r.n>1?' ×'+r.n:''}</b><small>${Object.entries(r.inp).map(([k,n])=>{const have=countIn(LISTS,k);return`<i class="${have>=n?'':'miss'}"><img src="${iconURL(k==='oak_planks'?'planks':k==='LOGS'?'oak_log':k)}" alt="">${n} ${esc(ANYNAME[k]||IT[k].n)}</i>`}).join('')}${r.st!=='none'?`<i class="${st.has(r.st)?'':'miss'}">at ${esc(stName(r.st))}</i>`:''}</small></div></div>`).join('')||`<p class=mut>${UI.filter==='can'?'Nothing craftable here yet. Gather wood, then make a Workbench. Try "All recipes" to browse.':'No recipes match.'}</p>`;
 box.innerHTML+=locked?`<p class=locknote>${BOOK} ${locked} recipe${locked>1?'s':''} still locked. Pick up new materials to discover them, or open the Index to see the tech tree.</p>`:''}
function craft(i,shift){const r=R[i];const st=nearStations();let times=shift?10:1,made=0;const p=G.player,L=craftLists();const before=L.slice(1).map(c=>JSON.stringify(c));
 while(times-->0&&canCraft(r,st,L)){if(!shift){const c=UI.cursor;if(c&&(c.k!==r.out||c.n+r.n>IT[r.out].stack))break}
  const tainted=r.inp.WATER&&!hasCleanWater(p,L)&&IT[r.out+'_tainted'];const out=tainted?r.out+'_tainted':r.out;
  if(!shift&&UI.cursor&&UI.cursor.k!==out)break;
  // a fish cooked straight from its bucket gives the bucket back
  let bk=null;for(const k in r.inp)if(k.startsWith('bucketed_')){for(const a of L){const s=a.find(q=>q&&q.k===k);if(s){bk=(s.mat||'wooden')+'_bucket';break}}if(!bk)bk='wooden_bucket'}
  for(const k in r.inp)removeIn(L,k,r.inp[k]);made++;if(bk&&IT[bk]){const left=addItem(p,bk,1);if(left)dropItem(p.x+6,p.y+10,bk,left)}
  if(!shift){if(UI.cursor)UI.cursor.n+=r.n;else UI.cursor={k:out,n:r.n}}else{const left=addItem(p,out,r.n);if(left)dropItem(p.x+6,p.y+10,out,left)}}
 if(made){sfx('craft');G.stats.crafted=(G.stats.crafted||0)+made;// chests used for crafting: everyone else sees what was taken
  if(G.netChestTouched)L.slice(1).forEach((c,k)=>{if(JSON.stringify(c)!==before[k])G.netChestTouched(c._i)})}refreshAll()}
export function toggleInv(force){UI.open=force!==undefined?force:!UI.open;inv.classList.toggle('hidden',!UI.open);
 if(!UI.open){closeIndex();if(UI.cursor){const ex=exOf(UI.cursor),left=addItem(G.player,UI.cursor.k,UI.cursor.n,ex);if(left)dropItem(G.player.x+6,G.player.y+10,UI.cursor.k,left,ex);UI.cursor=null}G.openChest=null;tip.style.display='none';UI.hoverPanel=false}
 else sfx('click');refreshAll()}
export function refreshAll(){if(UI.open)refreshInv();updateHUD(true);cur.innerHTML=UI.cursor?`<img ${IT[UI.cursor.k]&&IT[UI.cursor.k].chroma?'class="chroma" ':''}src="${iconURL(UI.cursor.k)}" alt=""><span>${UI.cursor.n>1?UI.cursor.n:''}</span>`:'';cur.style.display=UI.cursor?'block':'none'}
export function refreshInv(){const p=G.player;const scroll=$('#craft')?$('#craft').scrollTop:0;
 inv.innerHTML=`<div class=col><h3>Inventory${invCap(p)>40?' <small>backpack +20</small>':''}<button class=bookbtn data-a=index title="Index: creatures, flora, stations and tech tree" aria-label="Open the Index">${BOOK}</button><button class="bookbtn jbtn" data-a=journal title="Journal (J)" aria-label="Open the Journal" style="background:#4a2e18;border-color:#8a5a30;position:relative">${JBOOK}${journalNew()?'<i style="position:absolute;top:-4px;right:-4px;width:9px;height:9px;border-radius:50%;background:#e8483a;border:1px solid #2e1a0a"></i>':''}</button></h3><div class=grid10>${p.inv.slice(0,invCap(p)).map((s,i)=>slot(s,'inv',i,i<10?'hb'+(i===p.sel?' sel':''):i>=40?'pk':'')).join('')}</div>
 <div class=row2><div><h3>Armor <small>${defense(p)} defense</small></h3><div class=armor>${p.armor.slice(0,3).map((s,i)=>slot(s,'armor',i,'ar'+i)).join('')}</div></div><div><h3>Equipment</h3>${slot(p.armor[3],'armor',3,'ar3')}</div><div><h3>Off-hand</h3>${slot(p.armor[4],'armor',4,'ar4')}</div><div><h3>Trash</h3>${slot(UI.trash,'trash',0,'trash')}</div></div>
 ${G.openChest?`<h3>Chest</h3><div class=grid10>${G.openChest.slots.map((s,i)=>slot(s,'chest',i)).join('')}</div>`:''}
 <p class=hint>Click to pick up, right click to split, Shift+click to move fast. Click outside to drop.</p></div>
 <div class=col><h3>Crafting <small id=stations></small></h3><div class=tabs><button data-f=can class="${UI.filter==='can'?'on':''}">Can craft</button><button data-f=all class="${UI.filter==='all'?'on':''}">All recipes</button><input id=srch placeholder="Search" value="${esc(UI.search)}" aria-label="Search recipes"></div><div class="tabs cats">${CATS.map(([k,n])=>`<button data-c=${k} class="${UI.cat===k?'on':''}">${n}</button>`).join('')}</div><div id=craft></div><p class=hint>Click a recipe to craft one, Shift+click for up to 10.</p></div>`;
 refreshCraft();$('#craft').scrollTop=scroll}
let lastHUD='',lastInvKey='';
export function maybeRefresh(){if(!UI.open||UI.cursor)return;const p=G.player;const k=p.inv.map(s=>s?s.k+s.n:'').join()+p.armor.map(s=>s?s.k:'').join()+[...nearStations()].join()+(G.openChest?G.openChest.slots.map(s=>s?s.k+s.n:'').join():'');if(k!==lastInvKey){lastInvKey=k;refreshAll()}}
export function updateHUD(force){if(!hot)return;const p=G.player;if(!p)return;
 const key=p.inv.slice(0,10).map(s=>s?s.k+s.n+(s.loaded?'L':'')+(s.ch!=null?'c'+s.ch:''):'-').join()+p.sel+UI.open;if(force||key!==lastHUD){lastHUD=key;hot.innerHTML=p.inv.slice(0,10).map((s,i)=>slot(s,'inv',i,(i===p.sel?'sel':'')+`" data-n="${(i+1)%10}`)).join('');const s=p.inv[p.sel];hotName.textContent=s?IT[s.k].n+(IT[s.k].type==='gun'&&!IT[s.k].hyper?(s.loaded?' · loaded':' · empty (R to reload)'):''):''}
 const hearts=Math.ceil(p.maxHp/10),full=p.hp/10,cst=coldStage(p);let h='';for(let i=0;i<hearts;i++){const f=clamp01(full-i);h+=`<i class="hrt${cst===3?' frz':''}" style="--f:${f};--i:${i}"></i>`}
 let fd='';for(let i=0;i<10;i++){const f=clamp01(p.food/10-i);fd+=`<i class=fd style="--f:${f}"></i>`}
 let air='';const AM=G.airMax?G.airMax(p):600;if(p.air<AM){for(let i=0;i<10;i++)air+=`<i class=bub style="opacity:${clamp01(p.air/AM*10-i)}"></i>`}
 let wd='';const wv=p.water==null?100:p.water;for(let i=0;i<10;i++){const f=clamp01(wv/10-i);wd+=`<i class=wd style="--f:${f}"></i>`}
 const bh=`<div class=hrow title="Health">${h}<span>${Math.ceil(p.hp)}/${p.maxHp}</span></div><div class=hrow title="Food">${fd}<span>${Math.round(p.food)}%</span></div><div class="hrow${wv<=0?' dry':''}" title="Water">${wd}<span>${Math.round(wv)}%</span></div>${air?`<div class=hrow>${air}</div>`:''}`;if(bh!==cache.b){cache.b=bh;bars.innerHTML=bh}
 const W=G.world,tx=Math.floor((p.x+6)/TS),ty=Math.floor((p.y+20)/TS),z=zoneAt(tx,ty),depth=ty-W.surf[Math.max(0,Math.min(W.w-1,tx))];
 let zn={sky:'Sky',surface:W.dim==='ocean'?(W.obio&&OBIO[W.obio[Math.max(0,Math.min(W.w-1,tx))]]||{n:'The Ocean'}).n:BIONAME[W.biome[tx]]||'',cave:'Stone Caverns',slate:'Slate Depths',basalt:'Basalt Deep',abyss:'The Abyss',hell:'Underworld'}[z];
 // the underground's own places get their own names
 if(W.under&&W.under.length&&ugAt(W,tx,ty))zn=UGFLAV[ugAt(W,tx,ty).fl||0].n;else if(W.mines&&W.mines.length&&mineAt(W,tx,ty))zn='Mineshaft';
 if(G.zoneName){const zz=G.zoneName(tx,ty);if(zz)zn=zz}
 const hr=Math.floor((G.time*24+6)%24),mn=Math.floor((G.time*24*60)%60);
 const ih=`<b>${esc(zn)}</b><span>${W.dim==='ocean'&&z==='surface'?(ty>=W.seaLevel?(ty-W.seaLevel)+' m deep · '+OZONE(ty-W.seaLevel)+(G.safeDepth&&ty-W.seaLevel>G.safeDepth(p)?' · <b style="color:#f88">too deep</b>':''):(W.seaLevel-ty)+' m up'):depth>0?depth+' m deep':Math.max(0,-depth)+' m up'}</span><span title="X: blocks east of spawn · Y: height above sea level">X ${coords(tx,ty).x} · Y ${coords(tx,ty).y}</span>${(()=>{const c=G.compassHud&&G.compassHud(p);return c?`<span style="color:#e8d08a">🧭 ${c}</span>`:''})()}${(()=>{const h=G.shipHud&&G.shipHud(p);return h?`<span style="color:#9fd0ff">⚓ ${h}</span>`:''})()}${(()=>{const f=nearFire(p);return f?`<span style="color:#ffb060">🔥 ${f.k==='campfire'?'Campfire':f.k==='forge'?'Forge':'Furnace'}${f.k==='campfire'?' ('+f.st.toLowerCase()+')':''}: ${fuelFmt(f.t)}</span>`:''})()}<span>${String(hr).padStart(2,'0')}:${String(mn).padStart(2,'0')}</span>${(()=>{const q=G.season&&G.season();return q?`<span style="color:${['#9ae07a','#ffd060','#e8904a','#bfe0ff'][q.s]}">${['Spring','Summer','Fall','Winter'][q.s]} · day ${q.day}</span>`:''})()}${G.wx&&G.wx.type&&G.wx.p>.15&&(z==='surface'||z==='sky')?`<span style="color:#b8cce8">${WXN[G.wx.type][isCold(W.biome[tx])?1:0]}</span>`:''}${p.fx&&p.fx.nourish>0?`<span style="color:#ffd070">Nourished ${Math.floor(p.fx.nourish/3600)}:${String(Math.floor(p.fx.nourish/60)%60).padStart(2,'0')}</span>`:''}${p.fx&&p.fx.poison>0?`<span style="color:#9ad040">Poisoned ${Math.ceil(p.fx.poison/60)}s</span>`:''}${cst?`<span style="color:${['','#c8e0f8','#9ac4f4','#7aa8ff'][cst]}">❄ ${COLD_NAMES[cst]}</span>`:''}${p.water<=0?'<span style="color:#6aaaff">💧 Dehydrated</span>':''}${(()=>{const hs=heatStage(p);return hs?`<span style="color:${['','#ffd080','#ffa850','#ff6a3a'][hs]}">☀ ${HEAT_NAMES[hs]}</span>`:''})()}${p.warm&&p.fx&&p.fx.cold>0?'<span style="color:#ffc070">Warming up</span>':''}${p.crawl?'<span class=np>Crawling</span>':''}${p.fx&&p.fx.fireres>0?`<span style="color:#ffa040">Fire resistance ${Math.floor(p.fx.fireres/3600)}:${String(Math.floor(p.fx.fireres/60)%60).padStart(2,'0')}</span>`:''}${p.regenT>0?`<span style="color:#f08ac0">Regeneration ${Math.ceil(p.regenT/60)}s</span>`:''}${p.potionCD>0?`<span class=np>Potion cooldown ${Math.ceil(p.potionCD/60)}s</span>`:''}<span class=np>♪ ${esc(nowPlaying())}</span>`;if(ih!==cache.i){cache.i=ih;info.innerHTML=ih}
 const mh=G.msgs.map(m=>`<div style="color:${m.c};opacity:${Math.min(1,Math.round(m.life/8)/5)}">${esc(m.t)}</div>`).join('');if(mh!==cache.m){cache.m=mh;msgs.innerHTML=mh}}
const cache={b:'',i:'',m:''};
const clamp01=v=>v<0?0:v>1?1:v;
