// Pixlz — boot, menus, game loop, input, saving
import {B,BID,IT,TS,BLOCK_KEYS,LEGACY_ORDERS,ITEM_ALIAS,SOLID} from './data.js';
import {buildAtlases} from './textures.js';
import {World,dbGet,dbPut,dbDel,saveAsync} from './world.js';
import {generate,SIZES,BIONAME} from './worldgen.js';
import {generateOcean,OBIO} from './ogen.js';
import {oceanTick} from './ocean.js';
import {seasonTick,seasonSkip,setSeason,seasonNotes,seasonInfo,SEASONS} from './seasons.js';
import {diveTick,diveLights,useFlare} from './diving.js';
import {startArrival,startReturn,cineTick,drawCine,cineActive,skipCine} from './voyage.js';
import {shipsTick,shipClick,weldAt,anchoredRepair,shipsSave,shipsLoad,takeShip,putShip,shipLights} from './ships.js';
import {goatPressTick} from './entities.js';
import {G,exOf,placeOff,addItem,makePlayer,updatePlayer,updateUse,interact,updateDrops,updateMobs,updateProj,trySpawn,msg,dropItem,dropsFor,zoneAt,isNight,spawnMob,startReloadGun,regrowPlants,updateRuins,checkChestClose,setCrawl,interactMob,killPlayer,jarCatch,jarPlace,jarRelease,spawnMob as spawnMob2} from './entities.js';
import {draw,cam,resetChunks,dayLight} from './render.js';
import {buildUI,UI,toggleInv,updateHUD,refreshAll,maybeRefresh} from './ui.js';
import {initAudio,setMusic,sfx,getVol,setVol,pauseAudio} from './music.js';
import {fishClick,updateFishing,holdingRod,mainRod} from './fishing.js';
import {playIntro,endIntro,introRunning} from './cinematic.js';
import {codexTick,indexOpen,closeIndex} from './codex.js';
import {warpClick,forgetWarp,placePillar,warpsOpen,closeWarps} from './warps.js';
G.warpClick=warpClick;G.forgetWarp=forgetWarp;G.placePillar=placePillar;
import {placeBoat,boatClick,rideStep,updateBoats,mineBoat,boatLights,boatSave,boatLoad} from './boats.js';
G.rideStep=rideStep;G.mineBoat=mineBoat;
import {updateWeather,weatherState,loadWeather,setWeather,isCold,WX} from './weather.js';
import {ugTick,ugLights} from './undergrowth.js';
import {heartTick} from './heart.js';
import {desertTick} from './desert.js';
import {freezeTick} from './freeze.js';
import {mapTick,toggleMap,mapOpen,packSeen,unpackSeen} from './map.js';
import {journalTick,toggleJournal,journalOpen} from './journal.js';
import {fireClick,fireTick,fireLights,stationLit,campfireHeat,onPlaceCamp} from './fire.js';
G.fireClick=fireClick;G.stationLit=stationLit;G.campfireHeat=campfireHeat;G.onPlaceCamp=onPlaceCamp;
import {NET,MAXP,netInit,startHost,startJoin,stopNet,netTick,noteCell,noteLq,applyWelcome,clientMobStep,hostSpawnAround,netTp,myNetName,players,pingOf,kick} from './net.js';
G.netLq=noteLq;
const C=document.getElementById('c'),ctx=C.getContext('2d');let VW=0,VH=0,DPR=1;
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);VW=innerWidth;VH=innerHeight;C.width=VW*DPR;C.height=VH*DPR;cam.z=Math.max(1,Math.round(VW/1000*2)/2)}
resize();addEventListener('resize',resize);
const menu=document.getElementById('menu');
const input={keys:{},mouseL:false,mouseR:false,jump:false,dropTap:false,mx:0,my:0};
let state='title',paused=false,dayKey=0,lastSave=0;
buildAtlases();
// ---------- menus ----------
// three save slots; slot 1 keeps the original storage keys so older saves show up there
const SLOTS=[1,2,3],KEY=(n,k)=>n===1?k:k+n;
async function slotMeta(n){try{return await dbGet(KEY(n,'meta'))||null}catch(e){return null}}
function ago(t){if(!t)return'';const s=(Date.now()-t)/1000;if(s<60)return'just now';if(s<3600)return Math.floor(s/60)+' min ago';if(s<86400)return Math.floor(s/3600)+' h ago';return Math.floor(s/86400)+' d ago'}
const CONTROLS=`<details><summary>Controls</summary><div class=keys><span><kbd>A</kbd><kbd>D</kbd> move</span><span><kbd>W</kbd>/<kbd>Space</kbd> jump, swim, climb rope</span><span><kbd>S</kbd> drop through platforms</span><span>Left click: mine, place, attack, use</span><span>Right click: open chests, doors, beds</span><span><kbd>1</kbd>–<kbd>0</kbd> / wheel: hotbar</span><span><kbd>E</kbd> inventory &amp; crafting</span><span><kbd>Q</kbd> drop item</span><span><kbd>R</kbd> reload gun</span><span><kbd>C</kbd> crawl / stand</span><span><kbd>M</kbd> map</span><span><kbd>J</kbd> journal</span><span><kbd>Y</kbd> player list (co-op)</span><span><kbd>+</kbd><kbd>−</kbd> zoom</span><span><kbd>Esc</kbd> pause</span></div></details>`;
const LOGO=`<h1 class=logo>${'PIXLZ'.split('').map((c,i)=>`<span style="--d:${i}">${c}</span>`).join('')}</h1><p class=tag>Dig Deep. Build High.</p>`;
const escH=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// rename a saved world: the name turns into a text box; Enter or clicking away saves it, Escape cancels
async function renameWorld(n,el){const m=await slotMeta(n);if(!m)return;const inp=document.createElement('input');inp.className='wname-in';inp.maxLength=28;inp.value=m.name||'World '+n;inp.setAttribute('aria-label','World name');el.replaceWith(inp);inp.focus();inp.select();let done=false;
 const fin=async ok=>{if(done)return;done=true;const name=inp.value.trim().slice(0,28);if(ok&&name){m.name=name;try{await saveAsync([[KEY(n,'meta'),m]])}catch(e){}}showTitle()};
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')fin(true);if(e.key==='Escape')fin(false)});inp.addEventListener('blur',()=>fin(true));inp.addEventListener('click',e=>e.stopPropagation())}
async function showTitle(){state='title';menu.className='on';setMusic('menu');const metas=await Promise.all(SLOTS.map(slotMeta));
 menu.innerHTML=`<div class=card>${LOGO}<div class=slots>${SLOTS.map((n,i)=>{const m=metas[i];return m?
   `<div class="wslot full"><div class=sinfo><b class=wname data-a="rename" data-s="${n}" title="Click to rename" tabindex=0>${escH(m.name||'World '+n)}</b><small>${m.size[0].toUpperCase()+m.size.slice(1)} · seed ${m.seed}</small><small>Saved ${ago(m.t)}</small></div><div class=sbtn><button class=big data-a="play" data-s="${n}">Play</button><button class="del" data-a="del" data-s="${n}">Delete</button></div></div>`:
   `<div class="wslot empty"><div class=sinfo><b>World ${n}</b><small>Empty slot</small></div><div class=sbtn><button data-a="newslot" data-s="${n}">New world</button></div></div>`}).join('')}</div>${CONTROLS}<button class=intro data-a="join">Join a friend</button><button class=intro data-a="intro">▶ Watch intro</button><p class=savewarn>Clearing browsing data for this site will erase progress!</p></div>`}
function showNew(n){menu.innerHTML=`<div class=card><h1 class=logo small>PIXLZ</h1><div class=newbox style="border:0;padding:0"><h2>New world · slot ${n}</h2><div class=sizes>${Object.entries(SIZES).map(([k,[w,h]])=>`<label><input type=radio name=sz value=${k} ${k==='medium'?'checked':''}><span><b>${k[0].toUpperCase()+k.slice(1)}</b><small>${w} × ${h}</small></span></label>`).join('')}</div>
 <label class=seed>Seed <input id=seed inputmode=numeric placeholder="random" maxlength=10></label>
 <button class="big" data-a="new" data-s="${n}">Create world</button><button data-a="back">Back</button></div></div>`}
menu.addEventListener('click',async e=>{if(state==='splash'){startIntro();return}const b=e.target.closest('[data-a]');if(!b)return;initAudio();const a=b.dataset.a,n=+b.dataset.s||1;
 if(a==='rename'){renameWorld(n,b);return}
 if(a==='new'){const sz=(menu.querySelector('input[name=sz]:checked')||{}).value||'medium';let sd=parseInt(menu.querySelector('#seed').value,10);if(!sd&&sd!==0)sd=Math.floor(Math.random()*1e9);await newWorld(sz,sd,n)}
 else if(a==='newslot')showNew(n);
 else if(a==='intro'||a==='begin'){startIntro();return}
 else if(a==='back'){if(NET.client&&state!=='play')stopNet();showTitle()}
 else if(a==='join'){showJoin();return}
 else if(a==='loadchar'){menu.querySelector('#charfile').click();return}
 else if(a==='clearchar'){setChar(null);showJoin();return}
 else if(a==='exportchar'){exportChar();return}
 else if(a==='dojoin'){const nm=(menu.querySelector('#jname').value||'').trim()||'Friend';try{localStorage.setItem('pixlz-name',nm)}catch(e){}await startJoin(menu.querySelector('#jcode').value,nm);return}
 else if(a==='host'){showHostSetup();return}
 else if(a==='hostback'){setPause(true);return}
 else if(a==='shirt'){setShirt(b.dataset.c);for(const s of menu.querySelectorAll('.sw')){const on=s.dataset.c===b.dataset.c;s.classList.toggle('on',on);s.setAttribute('aria-checked',on)}return}
 else if(a==='dohost'){const nm=(menu.querySelector('#hname').value||'').trim()||'Host';try{localStorage.setItem('pixlz-name',nm)}catch(e){}NET.myName=nm;G.player.shirt=getShirt();await startHost();setPause(true);return}
 else if(a==='stophost'){stopNet();setPause(true);return}
 else if(a==='del'){if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Click again to delete';setTimeout(()=>{if(b.isConnected){b.dataset.c='';b.textContent='Delete'}},3000);return}try{await dbDel(KEY(n,'world'));await dbDel(KEY(n,'ocean'));await dbDel(KEY(n,'meta'))}catch(err){}showTitle()}
 else if(a==='play'||a==='cont')await loadGame(n);
 else if(a==='resume')setPause(false);
 else if(a==='save'){await saveGame();b.textContent='Saved'}
 else if(a==='quit'){await saveGame();location.reload()}});
menu.addEventListener('input',e=>{if(e.target.id==='mv'||e.target.id==='sv'){setVol(+menu.querySelector('#mv').value/100,+menu.querySelector('#sv').value/100)}});
// ---------- co-op ----------
const coopKey=s=>'pixlz-coop-'+s;
function saveClient(){if(!G.world||!G.player)return;const p=G.player;try{localStorage.setItem(coopKey(G.world.seed),JSON.stringify({inv:p.inv,armor:p.armor,hp:p.hp,food:p.food,water:p.water,vision:p.vision||0,spawn:p.spawn,spawnBed:p.spawnBed||null,x:p.x,y:p.y,stats:G.stats,seen:packSeen(G.world)}));const u=getChar();if(u)setChar(Object.assign(charOf(p),{name:u.name}))}catch(e){}}
// ---------- character files: carry one character into any friend's world ----------
// shirt colours, and the name shown above you in co-op
const SHIRTS=['#3f86d8','#d84a3f','#4aa84a','#d8b43f','#8a5ad8','#e0803a','#3fb8b0','#e07ab8','#3a3a44','#dcdcdc'];
function getShirt(){try{const c=localStorage.getItem('pixlz-shirt');return SHIRTS.includes(c)?c:SHIRTS[0]}catch(e){return SHIRTS[0]}}
function setShirt(c){if(!SHIRTS.includes(c))return;try{localStorage.setItem('pixlz-shirt',c)}catch(e){}if(G.player)G.player.shirt=c}
const shirtPicker=()=>`<div class=shirts role=radiogroup aria-label="Shirt colour"><span class=mut>Shirt</span>${SHIRTS.map(c=>`<button class="sw${c===getShirt()?' on':''}" data-a=shirt data-c="${c}" role=radio aria-checked=${c===getShirt()} aria-label="Shirt colour ${c}" style="background:${c}"></button>`).join('')}</div>`;
function showHostSetup(){let nm='';try{nm=localStorage.getItem('pixlz-name')||''}catch(e){}
 menu.innerHTML=`<div class=card><h2>Host co-op</h2><p class=mut>Pick the name and shirt your friend will see.</p><label class=seed>Your name <input id=hname maxlength=20 value="${escH(nm)}" placeholder="Host"></label>${shirtPicker()}<button class=big data-a=dohost>Start hosting</button><button data-a=hostback>Back</button></div>`;
 const h=menu.querySelector('#hname');h.focus();h.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')menu.querySelector('[data-a=dohost]').click()})}
const CHARKEY='pixlz-char';
function getChar(){try{const o=JSON.parse(localStorage.getItem(CHARKEY));return o&&Array.isArray(o.inv)?o:null}catch(e){return null}}
function setChar(o){try{if(o)localStorage.setItem(CHARKEY,JSON.stringify(o));else localStorage.removeItem(CHARKEY)}catch(e){}}
function charOf(p){return{pixlzChar:1,inv:p.inv,armor:p.armor,hp:p.hp,food:p.food,vision:p.vision||0,stats:G.stats,t:Date.now()}}
function exportChar(){const p=G.player;if(!p)return;let nm='';try{nm=localStorage.getItem('pixlz-name')||''}catch(e){}nm=(NET.client?NET.myName:nm)||'Character';
 const o=Object.assign(charOf(p),{name:nm}),url=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=`Pixlz character - ${nm.replace(/[^A-Za-z0-9 _.-]/g,'').trim()||'Character'}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);msg('Character saved to a file','#9fe0ff')}
function loadCharFile(f){const rd=new FileReader();rd.onload=()=>{let o=null;try{o=JSON.parse(rd.result)}catch(e){}
  if(!o||!o.pixlzChar||!Array.isArray(o.inv)){const e=document.getElementById('netst');if(e)e.textContent='That file is not a Pixlz character';return}
  const fix=s=>s&&typeof s.k==='string'&&IT[s.k]&&s.n>0?{k:s.k,n:Math.min(9999,s.n|0)}:null;
  setChar({pixlzChar:1,name:String(o.name||'Character').slice(0,20),inv:o.inv.slice(0,60).map(fix),armor:(o.armor||[]).slice(0,5).map(fix),hp:Math.max(1,Math.min(100,+o.hp||100)),food:Math.max(0,Math.min(100,+o.food||100)),vision:Math.max(0,Math.min(10,o.vision|0)),stats:o.stats&&typeof o.stats==='object'?o.stats:null});showJoin()};rd.readAsText(f)}
async function joinWorld(o){endIntro(true);document.body.classList.remove('menubg');state='loading';progress(0,"Building your friend's world");
 const world=await generate(o.seed,o.w,o.h,progress);applyWelcome(world,o);G.world=world;G.size=o.size;G.slot=0;G.boats=[];G.worldName=null;G._unlCount=null;
 let prof=getChar();if(!prof)try{prof=JSON.parse(localStorage.getItem(coopKey(o.seed)))}catch(e){}
 world.seen=null;try{const cs=JSON.parse(localStorage.getItem(coopKey(o.seed)));if(cs&&cs.seen)unpackSeen(world,cs.seen)}catch(e){}// your own map of this world
 G.player=makePlayer(world.spawn.x,world.spawn.y);G.player.spawn={...world.spawn};G.player.shirt=getShirt();G.stats={kills:0,known:[],seen:[]};
 if(prof){const fix=s=>s&&IT[s.k]?s:null;Object.assign(G.player,{inv:prof.inv.map(fix),armor:[...prof.armor.map(fix),null,null,null,null,null].slice(0,5),hp:prof.hp||100,food:prof.food||100,water:prof.water==null?100:prof.water,vision:prof.vision||0,spawn:prof.spawn||G.player.spawn,spawnBed:prof.spawnBed||null});while(G.player.inv.length<60)G.player.inv.push(null);if(prof.stats)G.stats=Object.assign({kills:0,known:[],seen:[]},prof.stats)}
 G.time=o.time;if(o.weather)loadWeather(o.weather);G.mobs=[];G.drops=[];G.proj=[];G.parts=[];G.msgs=[];startGame();setBadge();msg("You joined your friend's world. Your items here are kept in this browser",'#9fe0ff')}
const badge=document.createElement('div');badge.id='netbadge';badge.style.display='none';document.body.appendChild(badge);
function setBadge(){badge.textContent=NET.on&&state==='play'?NET.status:'';badge.style.display=badge.textContent?'':'none'}
netInit({generate,weatherState,loadWeather,joinWorld,refreshUI:()=>{if(UI.open)refreshAll()},
 onStatus:s=>{const e=document.getElementById('netst');if(e)e.textContent=s;setBadge()},
 onProgress:f=>{const e=document.getElementById('netst');if(e&&state!=='loading')e.textContent=`Downloading the world… ${Math.round(f*100)}%`},
 onHostLost:t=>{saveClient();msg(t||'Lost the connection to the host. Returning to the title…','#ffb070');setTimeout(()=>location.reload(),2500)},
  // something just changed hands between players: save soon, so closing the tab can't undo half of it
  saveSoon:()=>{clearTimeout(saveSoonT);saveSoonT=setTimeout(()=>{if(state==='play')saveGame()},NET.client?300:2500)},
  // the host said this chest is ours to open
  openChest:(x,y)=>{const W=G.world;if(!G.player||!B[W.get(x,y)].chest)return;const i=y*W.w+x;G.openChest={x,y,slots:W.chests.get(i)||(()=>{const a=new Array(20).fill(null);W.chests.set(i,a);return a})()};sfx('chest');if(!UI.open)toggleInv(true);else refreshAll()}});
let saveSoonT=0;
function showJoin(){let nm='';try{nm=localStorage.getItem('pixlz-name')||''}catch(e){}
 menu.innerHTML=`<div class=card><h1 class=logo small>PIXLZ</h1><h2>Join a friend</h2><p class=mut>Your friend opens their world, pauses, and picks Host co-op. Type the code they see.</p>
 <label class=seed>Your name <input id=jname maxlength=20 value="${nm.replace(/[&<>"']/g,'')}" placeholder="Friend"></label><label class=seed>Code <input id=jcode maxlength=8 autocapitalize=characters placeholder="ABC123" style="text-transform:uppercase"></label>${shirtPicker()}
 <div class=charbox>${(()=>{const u=getChar();return u?`<p class=mut>Character: <b>${escH(u.name||'Character')}</b>, loaded from a file. It comes with you into any world you join, and keeps what you gain.</p><button data-a=clearchar>Stop using this character</button>`:`<p class=mut>Your items are kept per world in this browser. Load a character file to bring the same character into any world.</p>`})()}<button data-a=loadchar>Load character file</button><input id=charfile type=file accept=".json,application/json" hidden></div>
 <button class=big data-a=dojoin>Join</button><button data-a=back>Back</button><p id=netst class=mut>${NET.status||''}</p></div>`;
 const cf=menu.querySelector('#charfile');cf.addEventListener('change',()=>{if(cf.files[0])loadCharFile(cf.files[0])});
 const c=menu.querySelector('#jcode');c.focus();c.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')menu.querySelector('[data-a=dojoin]').click()})}
function progress(f,t){menu.innerHTML=`<div class=card><h1 class=logo small>PIXLZ</h1><p class=tag>${t}…</p><div class=bar><i style="width:${Math.round(f*100)}%"></i></div><p class=mut>${Math.round(f*100)}%</p></div>`}
async function newWorld(sz,seed,slot){endIntro(true);document.body.classList.remove('menubg');G.slot=slot||1;const[w,h]=SIZES[sz];state='loading';progress(0,'Preparing');const world=await generate(seed,w,h,progress);G.world=world;G.size=sz;G.stats={kills:0,known:[],seen:[]};G._unlCount=null;G.boats=[];G.worldName=null;
 G.player=makePlayer(world.spawn.x,world.spawn.y);G.player.spawn={...world.spawn};G.player.shirt=getShirt();G.time=.06;loadWeather({type:0,timer:60*60*6,dir:1});G.mobs=[];G.drops=[];G.proj=[];G.parts=[];G.msgs=[];startGame();msg('Welcome to Pixlz. Punch a tree with your axe, then press E to craft.','#ffe08a');await saveGame()}
async function loadGame(slot){endIntro(true);document.body.classList.remove('menubg');G.slot=slot||1;slotMeta(G.slot).then(m=>{G.worldName=m&&m.name||null});state='loading';progress(.3,'Loading world');try{let meta=null;try{meta=await dbGet(KEY(G.slot,'meta'))}catch(e){}const o=await dbGet(KEY(G.slot,meta&&meta.dim==='ocean'?'ocean':'world'));if(!o)throw 0;const world=World.fromSave(o,meta&&meta.t);G.world=world;const pp=o.player;const p=makePlayer(pp.x,pp.y);p.shirt=getShirt();Object.assign(p,{hp:pp.hp,food:pp.food,water:pp.water==null?100:pp.water,inv:pp.inv,armor:(()=>{const a=pp.armor||[];while(a.length<5)a.push(null);return a})(),spawn:pp.spawn,spawnBed:pp.spawnBed||null,sel:pp.sel||0,vision:pp.vision||0,fx:pp.fx||{}});const fixK=s=>{if(s&&ITEM_ALIAS[s.k])s.k=ITEM_ALIAS[s.k];return s&&IT[s.k]?s:null};p.inv=p.inv.map(fixK);while(p.inv.length<60)p.inv.push(null);p.armor=(p.armor||[]).map(fixK);while(p.armor.length<4)p.armor.push(null);for(const[k,c]of world.chests)world.chests.set(k,c.map(fixK));G.player=p;G.time=o.time||.1;loadWeather(o.weather);G.size=o.size;G.stats=o.stats||{kills:0};G._unlCount=null;G.mobs=[];boatLoad(o.boats);shipsLoad(o.ships);loadPets(o.pets);G.drops=[];G.proj=[];G.parts=[];G.msgs=[];startGame();msg('Welcome back','#ffe08a')}catch(e){console.error(e);msg('Could not load the save','#f88');showTitle()}}
function loadPets(list){for(const q of list||[]){const m=spawnMob2(q.type,q.x,q.y);m.tame=true;m.owner=q.owner||'host';if(q.size){m.size=q.size;m.hp=m.maxHp=Math.max(2,Math.round(m.d.hp*q.size))}if(q.lead)m.lead=1;if(q.male!=null)m.male=!!q.male;if(q.saddle)m.saddle=1;if(q.milkN!=null)m.milkN=q.milkN;if(q.home!=null)m.home=q.home;if(q.maxHp){m.maxHp=q.maxHp;m.hp=Math.min(q.maxHp,q.hp||q.maxHp)}if(q.babyMax)m.babyMax=q.babyMax;if(q.fl){m.fl=q.fl;m._ugt=1;m.gc=['#ff9a3a','#3ad84a','#c8301e','#3aa8ff','#ff6ad8','#ffd23a'][q.fl]}m.baby=q.baby;m.sit=q.sit;m.breedCD=q.breedCD;m.v=q.v;m.st='fly'}}
let saving=false;
async function saveGame(){if(G.net&&G.net.client){saveClient();return true}if(!G.world||state!=='play'||saving)return;saving=true;lastSave=G.tick;try{const o=G.world.toSave();const p=G.player;o.player=JSON.parse(JSON.stringify({x:p.x,y:p.y,hp:p.hp,food:p.food,water:p.water,inv:p.inv,armor:p.armor,spawn:p.spawn,spawnBed:p.spawnBed||null,sel:p.sel,vision:p.vision||0,fx:p.fx||{}}));o.chests=JSON.parse(JSON.stringify(o.chests));o.time=G.time;o.weather=weatherState();o.boats=boatSave();o.ships=shipsSave();o.pets=G.mobs.filter(m=>m.tame&&!m.dead).map(m=>({type:m.type,x:m.x,y:m.y,baby:m.baby||0,sit:m.sit||0,breedCD:m.breedCD||0,v:m.v||null,owner:m.owner||null,size:m.size||null,lead:m.lead||0,male:m.male?1:0,saddle:m.saddle||0,milkN:m.milkN??null,home:m.home??null,hp:m.hp,maxHp:m.maxHp,babyMax:m.babyMax||0,fl:m.fl||0}));o.size=G.size;o.stats={...G.stats};const sl=G.slot||1,dim=G.world.dim==='ocean'?'ocean':'overworld';o.dim=G.world.dim||undefined;const ok=await saveAsync([[KEY(sl,dim==='ocean'?'ocean':'world'),o],[KEY(sl,'meta'),{size:G.size,seed:dim==='ocean'?G.oSeedBase??G.world.seed:G.world.seed,t:Date.now(),name:G.worldName||undefined,dim}]]);if(!ok)throw 0;return true}catch(e){console.error(e);msg('Saving failed: this browser blocked storage','#f88')}finally{saving=false}}
// ---- dimensions: fog at the edges of the world, the crossing to the Ocean and the way back ----
// ships come with ship building; until then nothing counts as one, so the fog turns everyone back
function inShip(p){return !!p.ship}
// right click on ship blocks set in the world: weld at the helm with the hammer, weigh anchor at the capstan, repair at the table
function shipBlockClick(p){const ht=hoverTile();if(!ht.ok)return false;const W=G.world,id=W.get(ht.x,ht.y),k=B[id]&&B[id].k,sl=p.inv[p.sel];
 if(k==='helm'&&sl&&IT[sl.k]&&IT[sl.k].type==='shiphammer')return weldAt(p,ht.x,ht.y,false);
 if(k==='capstan'){if((W.anchored||[]).some(a=>ht.x>=a.x0&&ht.x<a.x0+a.w&&ht.y>=a.y0&&ht.y<a.y0+a.h))return weldAt(p,ht.x,ht.y,true);msg("Weld the ship first: right click its helm with a Shipwright's Hammer",'#ccc');return true}
 if((k==='shipwright_table'||k==='shipwright_table_r')&&sl&&/planks$|plate_hull/.test(sl.k))return anchoredRepair(p,ht.x,ht.y);
 if(k==='helm'){msg("Weld the ship with a Shipwright's Hammer to take the helm",'#ccc');return true}
 if(k&&k.startsWith('lantern_mount')&&!k.endsWith('_lit')&&sl&&sl.k==='lantern'){W.set(ht.x,ht.y,BID[k+'_lit']);sl.n--;if(!sl.n)p.inv[p.sel]=null;sfx('click');return true}return false}
let edgeCD=0,edgeAsked=false;
function edgeTick(){const p=G.player,W=G.world;if(!p||p.dead||!W)return;if(edgeCD>0)edgeCD--;const tx=(p.x+p.w/2)/TS,s=p.ship,side=s?(s.x<3*TS?-1:s.x+s.w*TS>(W.w-3)*TS?1:0):(tx<7?-1:tx>W.w-7?1:0);
 if(!side){edgeAsked=false;return}const ocean=W.dim==='ocean';if(!ocean&&W.biome[Math.floor(Math.max(0,Math.min(W.w-1,tx)))]!==0)return;
 if(inShip(p)&&!(ocean&&side>0)){if(!edgeAsked){edgeAsked=true;crossPrompt(ocean?'overworld':'ocean',side)}return}
 if(edgeCD<=0){msg('The Fog is too dense.','#cfd8e0');edgeCD=200}
 if(p.riding){p.riding.vx=-side*1.4}else p.vx=-side*1.2}
G.dimAsk=(...a)=>dimAsk(...a);
function dimAsk(text,yes,no,onYes){const d=document.createElement('div');d.id='dimask';d.innerHTML=`<div class=card style="max-width:420px;text-align:center"><p style="font-size:15px;line-height:1.5;margin:0 0 16px">${text}</p><div class=row style="justify-content:center;gap:10px"><button class=btn data-a=y>${yes}</button><button class="btn ghost" data-a=n>${no}</button></div></div>`;
 Object.assign(d.style,{position:'fixed',inset:'0',display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(6,8,12,.55)',zIndex:60});document.body.appendChild(d);paused=true;
 d.addEventListener('click',e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;d.remove();paused=false;if(a==='y')onYes()})}
function crossPrompt(to,side){if(G.net){msg('Crossing to another world is not possible in co-op yet','#f88');return}
 if(to==='ocean')dimAsk('Sail out to sea?','Yes','Not yet',()=>dimAsk('Beware; the journey is perilous, there may be no turning back.',"I'm ready",'Not yet',()=>travel('ocean',side)));
 else dimAsk('Return to the Shore?','Yes','Not yet',()=>travel('overworld',side))}
// save the world you're in, then load (or, the first time, generate) the other one and carry the player across
// waking up in the other world: where your bed is, or that world's spawn
G.respawnIn=to=>travel(to,-1,{respawn:true});
async function travel(to,side,opt){if(G.net){msg('Crossing to another world is not possible in co-op yet','#f88');return}if(!G.world)return;
 const p=G.player,from=G.world.dim==='ocean'?'ocean':'overworld';if(from===to)return;
 const ship=p.ship?takeShip(p.ship):null,helm=p.atHelm===ship,rel=ship?{dx:p.x-ship.x,dy:p.y-ship.y,yo:ship.y-G.world.seaLevel*TS}:null;
 if(from==='overworld'){G.stats.shoreSide=side;G.oSeedBase=G.world.seed;const tx=side<0?40:G.world.w-41;p.x=tx*TS;p.y=(G.world.seaLevel-3)*TS;p.riding=null;p.ship=null}
 else{p.x=(G.world.spawn.x);p.y=G.world.spawn.y;p.riding=null;p.ship=null}
 await saveGame();state='loading';progress(.05,to==='ocean'?'Charting the open sea':'Returning to the Shore');
 const sl=G.slot||1;let o=null;try{o=await dbGet(KEY(sl,to==='ocean'?'ocean':'world'))}catch(e){}
 let world;try{if(o)world=World.fromSave(o);else{const base=G.oSeedBase??G.world.seed,[w,h]=SIZES[G.size==='small'?'medium':G.size]||[G.world.w,G.world.h];world=await generateOcean((base^0x0cea7)>>>0,w,h,progress)}}catch(e){console.error(e);msg('Could not reach the other world','#f88');state='play';return}
 if(to==='ocean')world.dim='ocean';else delete world.dim;
 G.world=world;G.mobs=[];G.drops=[];G.proj=[];G.parts=[];boatLoad(o?o.boats:[]);shipsLoad(o?o.ships:[]);if(o)loadPets(o.pets);
 if(to==='ocean'){p.x=world.spawn.x;p.y=world.spawn.y}else{const s=G.stats.shoreSide||-1,tx=s<0?32:world.w-33;p.x=tx*TS;p.y=(world.seaLevel-3)*TS}
 p.vx=p.vy=0;p.riding=null;p.fallStart=p.y;edgeAsked=true;
 if(opt&&opt.respawn){const b=p.spawnBed,bp=b&&b.ship?(G.shipBedPos&&G.shipBedPos(b)):b&&world.get(b.x,b.y)===BID.bed?{x:b.x*TS+2,y:b.y*TS-24}:null;if(!bp&&b){p.spawnBed=null;msg('Your bed was missing, so you woke at the world spawn','#ffb070')}p.spawn=bp||{...world.spawn};p.x=p.spawn.x;p.y=p.spawn.y;p.fallStart=p.y;startGame();startReturn();await saveGame();return}
 if(ship){ship.vx=0;ship.y=world.seaLevel*TS+rel.yo;ship.x=to==='ocean'?40*TS:((G.stats.shoreSide||-1)<0?40*TS:(world.w-40-ship.w)*TS);putShip(ship);p.x=ship.x+rel.dx;p.y=ship.y+rel.dy;p.onShip=ship;p.atHelm=helm?ship:null;p.ship=ship}
 // a canoe to paddle with if you came without a ship
 const bx=p.x-16;if(!ship&&!G.boats.some(b=>Math.abs(b.x-bx)<80&&Math.abs(b.y-p.y)<80))G.boats.push({x:bx,y:world.seaLevel*TS-12+8,dir:1,vx:0,vy:0,light:null,mine:0});
 startGame();if(to==='ocean')startArrival(ship);else startReturn();await saveGame()}
function startGame(){resetChunks();menu.className='';menu.innerHTML='';state='play';paused=false;if(!document.getElementById('hud'))buildUI();document.getElementById('hud').style.display='';document.getElementById('hud').style.visibility='';G.cine=null;G.fade=null;cam.x=G.player.x;cam.y=G.player.y;G.world.onBreak=(x,y,id)=>{if(G.noDrops)return;for(const[k,n]of dropsFor(id))dropItem(x*TS+8,y*TS+8,k,n)};G.world.onSet=noteCell;lightRegion(true);updateHUD(true)}
function setPause(v){paused=v;if(v){if(UI.open)toggleInv(false);const vol=getVol();menu.className='on dim';menu.innerHTML=`<div class=card><h2>Paused</h2><button class=big data-a=resume>Resume</button><button data-a=save>Save world</button>
 <button data-a=exportchar>Export character</button>
 <label class=vol>Music <input id=mv type=range min=0 max=100 value=${Math.round(vol.music*100)}></label><label class=vol>Sound effects <input id=sv type=range min=0 max=100 value=${Math.round(vol.sfx*100)}></label>
 ${NET.client?'<p class=mut>You are a guest in a friend\'s world. Your items are kept in this browser; the world is saved by the host.</p><button data-a=quit>Leave world</button>':`<p class=mut>World saves automatically every two minutes, in this browser.${hostLive()?' Your friend is connected, so the world keeps running while you are paused.':''}</p>${NET.on?'<button data-a=stophost>Stop hosting</button>':'<button data-a=host>Host co-op</button>'}<p id=netst class=mut>${NET.status||''}</p><button data-a=quit>Save and quit to title</button>`}</div>`}else{menu.className='';menu.innerHTML=''}}
// ---------- input ----------
// ---------- playtest cheats: up up down down left right left right space space space ----------
const CODE=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','Space','Space','Space'];let codePos=0;
const cmdBox=document.createElement('div');cmdBox.id='cmd';cmdBox.innerHTML='<ul id=cmdSug></ul><input id=cmdIn autocomplete=off spellcheck=false placeholder="/give item amount  ·  /fly  ·  /noclip  ·  /fullbright  ·  /help">';document.body.appendChild(cmdBox);
const cmdIn=cmdBox.querySelector('#cmdIn'),cmdSug=cmdBox.querySelector('#cmdSug');let sug=[],sugI=0;
const ITEMS=Object.keys(IT).filter(k=>IT[k].type!=='virtual').map(k=>({k,n:IT[k].n,lk:k.toLowerCase(),ln:IT[k].n.toLowerCase()}));
function openCmd(pre){cmdBox.style.display='block';cmdIn.value=pre||'/';input.keys={};input.mouseL=false;cmdIn.focus();cmdIn.setSelectionRange(cmdIn.value.length,cmdIn.value.length);suggest()}
function closeCmd(){cmdBox.style.display='none';cmdIn.blur();sug=[];cmdSug.innerHTML=''}
function suggest(){const v=cmdIn.value,m=v.match(/^\/give\s+(.*)$/i);sug=[];
 if(m){const q=m[1].replace(/\s+\d+$/,'').trim().toLowerCase().replace(/\s+/g,'_'),qs=q.replace(/_/g,' ');if(!/\s\d+$/.test(m[1])||!q){
   const st=ITEMS.filter(o=>o.lk.startsWith(q)||o.ln.startsWith(qs)),inc=ITEMS.filter(o=>!st.includes(o)&&(o.lk.includes(q)||o.ln.includes(qs)));sug=[...st,...inc].slice(0,8)}}
 else if(/^\/?[a-z]*$/i.test(v))sug=[{k:'/kill',n:'respawn if you are stuck'},...(G.cheats?[{k:'/give ',n:'give an item'},{k:'/find ',n:'go to the nearest biome'},{k:'/day',n:'set the time to midday'},{k:'/night',n:'set the time to midnight'},{k:'/weather ',n:'clear, rain, heavy rain, storm'},{k:'/fly true',n:'turn flying on'},{k:'/fly false',n:'turn flying off'},{k:'/noclip true',n:'fly through blocks'},{k:'/noclip false',n:'stop going through blocks'},{k:'/fullbright true',n:'light up everything'},{k:'/fullbright false',n:'normal lighting'},]:[]),{k:'/help',n:'list commands'}].filter(o=>o.k.startsWith(v.toLowerCase()));
 sugI=Math.min(sugI,Math.max(0,sug.length-1));cmdSug.innerHTML=sug.map((o,i)=>`<li class="${i===sugI?'on':''}" data-i=${i}><b>${o.k}</b> <span>${o.n}</span></li>`).join('')}
function applySug(i){const o=sug[i];if(!o)return;if(o.k.startsWith('/'))cmdIn.value=o.k;else cmdIn.value='/give '+o.k+' ';suggest()}
cmdSug.addEventListener('mousedown',e=>{const li=e.target.closest('li');if(li){e.preventDefault();applySug(+li.dataset.i);cmdIn.focus()}});
cmdIn.addEventListener('input',()=>{if(cmdIn.value.startsWith('//'))cmdIn.value=cmdIn.value.slice(1);sugI=0;suggest()});
cmdIn.addEventListener('keydown',e=>{e.stopPropagation();
 if(e.key==='Escape'){closeCmd();return}
 if(e.key==='Tab'){e.preventDefault();applySug(sugI);return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(sug.length){sugI=(sugI+(e.key==='ArrowDown'?1:-1)+sug.length)%sug.length;suggest()}return}
 if(e.key==='Enter'){e.preventDefault();const v=cmdIn.value.trim();if(sug.length&&/^\/give\s+\S*$/i.test(v)&&!IT[v.split(/\s+/)[1]]){applySug(sugI);return}runCmd(v);closeCmd()}});
function findItem(q){q=q.trim().toLowerCase();if(!q)return null;const u=q.replace(/\s+/g,'_');if(IT[u]&&IT[u].type!=='virtual')return u;const byName=ITEMS.find(o=>o.ln===q);if(byName)return byName.k;
 const pre=ITEMS.filter(o=>o.lk.startsWith(u)||o.ln.startsWith(q));return pre.length===1?pre[0].k:null}
function runCmd(v){const p=G.player;if(!v||v==='/')return;const parts=v.replace(/^\/+/,'').split(/\s+/),c=(parts.shift()||'').toLowerCase();
 // /kill and /help work for everyone; the rest need the playtest cheat code
 if(c==='kill'){if(!p.dead)killPlayer('You gave up and respawned');return}
 if(c==='help'){msg((G.cheats?'Commands: /kill, /give <item> <amount>, /fly, /noclip, /fullbright <true|false>, /find <biome>, /day, /night, /weather <clear|rain|heavy rain|storm|sandstorm>, /season [spring|summer|fall|winter] [day 1-10]':'Commands: /kill (respawn if you are stuck)')+(NET.on?', /tp <player> <player>':''),'#9fe0ff');return}
 // co-op: /tp <who> <to whom>, by name (or "me")
  if(c==='tp'){if(!NET.on){msg('/tp works in co-op: /tp <player> <player>','#f88');return}const all=players();
  const who=q=>{q=(q||'').toLowerCase();if(!q)return null;if(q==='me')return all[0];return all.find(o=>(o.name||'').toLowerCase()===q)||all.find(o=>(o.name||'').toLowerCase().startsWith(q))||null};
  if(parts.length<2){msg('Usage: /tp <player> <destination player>','#f88');return}const a=who(parts[0]),b=who(parts[1]);if(!a||!b){msg(`Players here: ${all.map(o=>o.name).join(', ')}`,'#f88');return}if(all.length<2){msg('Nobody else is here','#f88');return}if(a.id===b.id){msg('They are already there','#ccc');return}
  if(a.me){p.x=b.x;p.y=b.y-2;p.vx=p.vy=0;p.fallStart=p.y;p.grap=null;p.trapped=null;sfx('essence');msg(`Teleported to ${b.name}`,'#cfe8ff')}else{netTp(b.x,b.y-2,myNetName(),a.id);msg(`Teleported ${a.name} to ${b.me?'you':b.name}`,'#cfe8ff')}return}
 if(!G.cheats){msg(`Unknown command: /${c}`,'#f88');return}
 if(c==='give'){let n=1;if(parts.length>1&&/^\d+$/.test(parts[parts.length-1]))n=Math.min(9999,+parts.pop());const k=findItem(parts.join(' '));
  if(!k){msg(`No item called "${parts.join(' ')}"`,'#f88');return}const left=addItem(p,k,n);if(left)dropItem(p.x+6,p.y+10,k,left);msg(`Gave ${n} ${IT[k].n}`,'#9fe0ff');sfx('pickup');updateHUD(true);if(UI.open)refreshAll()}
 else if(c==='fly'){const a=(parts[0]||'').toLowerCase(),on=a==='true'||a==='on'||(a===''&&!p.fly);p.fly=on;if(!on){p.vy=0;p.fallStart=p.y}msg(on?'Flying on: WASD/Space to move, Shift for speed':'Flying off','#9fe0ff')}
 else if(c==='noclip'){const a=(parts[0]||'').toLowerCase(),on=a==='true'||a==='on'||(a===''&&!p.noclip);p.noclip=on;p.fly=on?true:p.fly;if(!on){p.fly=false;p.vy=0;p.fallStart=p.y}msg(on?'Noclip on: fly through blocks (WASD/Space, Shift for speed)':'Noclip off','#9fe0ff')}
 else if(c==='fullbright'){const a=(parts[0]||'').toLowerCase(),on=a==='true'||a==='on'||(a===''&&!G.fullbright);G.fullbright=on;msg(on?'Fullbright on: everything is lit':'Fullbright off','#9fe0ff')}
 else if(c==='find')findBiome(parts.join(' '));
 else if(c==='dimension'||c==='dim'){const t=(parts[0]||'').toLowerCase();if(t!=='ocean'&&t!=='overworld'&&t!=='shore'){msg('Usage: /dimension <ocean|overworld>','#f88');return}const to=t==='ocean'?'ocean':'overworld';if((G.world.dim||'overworld')===to){msg('You are already there','#9fe0ff');return}travel(to,-1)}
 else if(c==='season'){if(!parts[0]){msg('It is '+seasonInfo()+'. Usage: /season <'+SEASONS.join('|')+'> [day 1-10]','#cfe8ff')}else if(!setSeason(parts[0],parts[1]))msg('Usage: /season <'+SEASONS.join('|')+'> [day 1-10]','#f88')}
 else if(c==='day'||c==='night'){G.time=c==='day'?.25:.75;msg(c==='day'?'Time set to midday':'Time set to midnight','#9fe0ff')}
 else if(c==='weather'){const a=parts.join(' ').toLowerCase().replace(/\s+/g,'');const T={clear:0,sunny:0,none:0,off:0,light:1,lightrain:1,rain:1,lightsnow:1,snow:1,drizzle:1,heavy:2,heavyrain:2,downpour:2,snowstorm:2,heavysnow:2,storm:3,thunder:3,thunderstorm:3,blizzard:3,sandstorm:4,sand:4,duststorm:4}[a];
  if(T===undefined){msg('Weather: clear, rain, heavy rain, storm, sandstorm (snow, snowstorm and blizzard in cold places)','#f88');return}
  if(T===4){G.setDesertWeather(3,360);msg('Weather set: Sandstorm (in deserts)','#9fe0ff');return}
  loadWeather({type:T,timer:60*60*6,dir:WX.dir,dt:[0,1,1,2][T],dtimer:60*60*6});const cold=isCold(G.world.biome[Math.floor((p.x+6)/16)]),nm=T?['','Light rain','Heavy rain','Thunderstorm'][T]+(cold?` (${['','light snow','a snowstorm','a blizzard'][T]} here)`:''):'Clear skies';msg(`Weather set: ${nm}`,'#9fe0ff')}
 else if(c==='help')msg('Commands: /give <item> <amount>, /fly, /noclip, /fullbright <true|false>, /find <biome>, /day, /night, /weather <clear|rain|heavy rain|storm|sandstorm>, /season [spring|summer|fall|winter] [day 1-10]','#9fe0ff');
 else msg(`Unknown command: /${c}`,'#f88')}
// /find <biome>: off to the nearest stretch of that biome; already in one, the next nearest. /find shore swaps between the two coasts
function findBiome(q){const p=G.player,W=G.world,n=(q||'').toLowerCase().trim();if(!n){msg('Usage: /find <biome>','#f88');return}const px=Math.floor((p.x+p.w/2)/16);
 const go=(x,label)=>{x=Math.max(2,Math.min(W.w-3,Math.round(x)));let y=2;while(y<W.h-2&&!SOLID[W.get(x,y)]&&!(W.liq(x,y)&15))y++;p.x=x*16+2;p.y=(y-3)*16;p.vx=p.vy=0;p.fallStart=p.y;p.grap=null;p.trapped=null;if(p.boat)p.boat=null;sfx('essence');msg(`Found ${label}`,'#cfe8ff')};
 // in the Ocean: its own biomes, and islands, derelicts, whale falls and brine pools
 if(W.obio){const pick=(xs,label)=>{xs=xs.filter(x=>Math.abs(x-px)>30).sort((a,b)=>Math.abs(a-px)-Math.abs(b-px));if(!xs.length){msg('None Found','#f88');return}go(xs[0],label)};
  if(/island/.test(n))return pick((W.islands||[]).map(o=>o.x),'an island');if(/derelict|ship|wreck/.test(n))return pick((W.derelicts||[]).map(o=>o.x+(o.w>>1)),'a derelict');if(/whale/.test(n))return pick((W.whaleFalls||[]).map(o=>o.x),'a whale fall');if(/brine/.test(n))return pick((W.brinePools||[]).map(o=>o.x),'a brine pool');
  const bi=OBIO.findIndex(b=>b.n.toLowerCase().replace(/^the /,'').startsWith(n.replace(/^the /,'')));if(bi<0){msg('None Found','#f88');return}
  return pick((W.oseg||[]).filter(s=>s[0]===bi&&!(px>=s[1]&&px<s[2])).map(s=>Math.min(s[2]-20,Math.max(s[1]+20,px<s[1]?s[1]+40:s[2]-40))),OBIO[bi].n)}
 if(/^(shore|shores|beach|beaches|coast)$/.test(n)){const sh=[];for(let x=1;x<W.w;x++){const a=W.biome[x-1]===0,b=W.biome[x]===0;if(a!==b){let k=a?x-1:x,step=a?-1:1;while(k>0&&k<W.w-1&&W.biome[k]===0&&(W.liq(k,W.surf[k]-1)&15))k+=step;if(W.biome[k]===0)sh.push(k)}}
  if(!sh.length){msg('None Found','#f88');return}sh.sort((a,b)=>Math.abs(a-px)-Math.abs(b-px));go(Math.abs(sh[0]-px)<40&&sh.length>1?sh[1]:sh[0],'the shore');return}
 const bi=BIONAME.findIndex(b=>b.toLowerCase()===n||b.toLowerCase().startsWith(n)||(n.endsWith('s')&&b.toLowerCase()===n.slice(0,-1))||(b.toLowerCase().endsWith('s')&&b.toLowerCase().slice(0,-1)===n));
 if(bi<0){msg('None Found','#f88');return}const segs=[];let s0=-1;for(let x=0;x<=W.w;x++){const on=x<W.w&&W.biome[x]===bi;if(on&&s0<0)s0=x;if(!on&&s0>=0){segs.push([s0,x-1]);s0=-1}}
 const here=segs.find(([a,b])=>px>=a&&px<=b),cand=segs.filter(s=>s!==here);if(!cand.length){msg('None Found','#f88');return}
 const d=([a,b])=>px<a?a-px:px>b?px-b:0;cand.sort((s,t)=>d(s)-d(t));const[a,b]=cand[0];go(bi===0?(a<px?b-30:a+30):(a+b)/2,`the nearest ${BIONAME[bi].toLowerCase()}`)}
addEventListener('keydown',e=>{if(state!=='play'||e.target===cmdIn)return;
 if(e.code===CODE[codePos]){codePos++;if(codePos===CODE.length){codePos=0;if(!G.cheats){G.cheats=true;sfx('craft');msg('Playtest cheats enabled. Press / to open the command box','#9fe0ff')}}}else codePos=e.code===CODE[0]?1:0;
 if((e.key==='/'||e.code==='Slash')&&!UI.open){e.preventDefault();openCmd('/')}},true);
addEventListener('keydown',e=>{if(state!=='play')return;if(e.target&&e.target.tagName==='INPUT')return;const k=e.code;if(G.cine){skipCine();return}
 if(['Space','KeyW','KeyA','KeyS','KeyD','Tab'].includes(k))e.preventDefault();initAudio();
 if(k==='Escape'){if(journalOpen()){toggleJournal(false);return}if(mapOpen()){toggleMap(false);return}if(plistOpen){plistToggle(false);return}if(warpsOpen())closeWarps();else if(indexOpen())closeIndex();else if(UI.open)toggleInv(false);else setPause(!paused);return}if(paused)return;
 if(!input.keys[k]){if(k==='KeyW'||k==='Space')input.jump=true;if(k==='Space')input.space=true;if(k==='KeyS')input.dropTap=true}
 input.keys[k]=true;
 if(k==='KeyE'||k==='KeyI'||k==='Tab')toggleInv();
 if(k==='KeyY'&&!e.repeat)plistToggle();
 if(k==='KeyM'&&!e.repeat)toggleMap();
 if(k==='KeyJ'&&!e.repeat)toggleJournal();
 if(k==='KeyC'&&!e.repeat){if(G.player.atHelm){G.player.atHelm=null;msg('You step away from the helm','#cfe8ff')}else if(!G.player.fly&&!G.player.boat&&!G.player.riding)setCrawl(G.player,!G.player.crawl)}
 if(k.startsWith('Digit')){const n=+k.slice(5);G.player.sel=n===0?9:n-1;updateHUD(true)}
 if(k==='KeyR'){const p=G.player,s=p.inv[p.sel];if(s&&IT[s.k].type==='gun')startReloadGun(p,s,IT[s.k])}
 if(k==='KeyQ'&&!UI.open){const p=G.player,s=p.inv[p.sel];if(s){const d=dropItem(p.x+6+p.face*14,p.y+12,s.k,1,exOf(s));if(d){d.vx=p.face*3;d.age=-90}s.n--;if(!s.n)p.inv[p.sel]=null;updateHUD(true)}}
 if(k==='Equal'||k==='NumpadAdd')cam.z=Math.min(3,cam.z+.5);if(k==='Minus'||k==='NumpadSubtract')cam.z=Math.max(.5,cam.z-.5)});
addEventListener('keyup',e=>{input.keys[e.code]=false});
addEventListener('blur',()=>{input.keys={};input.mouseL=input.mouseR=false});
C.addEventListener('mousemove',e=>{input.mx=e.clientX;input.my=e.clientY});
C.addEventListener('mousedown',e=>{initAudio();if(state!=='play'||paused)return;
 if(UI.cursor&&e.button===0){const p=G.player,c=UI.cursor;const d=dropItem(p.x+6+p.face*14,p.y+12,c.k,c.n,exOf(c));if(d){d.vx=p.face*3.5;d.age=-90}UI.cursor=null;refreshAll();return}
 if(e.button===0)input.mouseL=true;if(e.button===2){input.mouseR=true;G.player.jarHold=0;if(G.player.riding){input.rUsed=true;return}if(G.hyperEmpty&&G.hyperEmpty(G.player)){input.rUsed=true;return}if(useFlare(G.player,mouseWorld())||shipClick(G.player,mouseWorld())||shipBlockClick(G.player)){input.rUsed=true;return}if(placeBoat(G.player,mouseWorld())||boatClick(G.player,mouseWorld())){input.rUsed=true;return}if(jarCatch(G.player,mouseWorld()))return;if(isJar(G.player)){G.player.jarHold=1;return}if(interactMob(G.player,mouseWorld())){input.rUsed=true;return}if(holdingRod(G.player)&&!UI.hoverPanel){const ht=hoverTile();if(mainRod(G.player)||G.player.fishing||(ht&&(G.world.liq(ht.x,ht.y)&15))){fishClick(G.player,mouseWorld());input.rUsed=true;return}}const t=hoverTile();if(!t){if(!UI.hoverPanel&&G.drinkFrom&&G.drinkFrom(G.player))input.rUsed=true;return}if(t){const r=interact(G.player,t.x,t.y);if(r)input.rUsed=true;else if(!UI.hoverPanel&&placeOff(G.player,t.x,t.y)){input.rUsed=true;return}
  else{if(!UI.hoverPanel&&G.drinkFrom&&G.drinkFrom(G.player)){input.rUsed=true;return}const s=G.player.inv[G.player.sel],it=s&&IT[s.k];if(it&&it.type==='grapple'&&!UI.hoverPanel&&G.ugGrapple){G.ugGrapple(G.player,it,mouseWorld());input.rUsed=true;return}}if(r==='chest'&&!UI.open)toggleInv(true);else if(r==='chest')refreshAll()}}});
addEventListener('mouseup',e=>{if(e.button===0)input.mouseL=false;if(e.button===2){input.mouseR=false;input.rUsed=false;if(state==='play')goatPressTick(false);const p=G.player;if(p&&p.jarHold>0&&p.jarHold<20&&state==='play'){const t=hoverTile();if(t)jarPlace(p,t.x,t.y)}if(p)p.jarHold=0}});
const isJar=p=>{const s=p&&p.inv[p.sel];return!!(s&&IT[s.k]&&B[IT[s.k].place]&&B[IT[s.k].place].jar)};
C.addEventListener('contextmenu',e=>e.preventDefault());
C.addEventListener('wheel',e=>{if(state!=='play')return;e.preventDefault();
 // Shift + wheel zooms (some browsers turn shift-scrolling sideways, so read either direction)
 if(e.shiftKey){const d=e.deltaY||e.deltaX;if(d)cam.z=Math.max(.5,Math.min(3,Math.round((cam.z+(d>0?-.25:.25))*4)/4));return}const p=G.player;p.sel=(p.sel+(e.deltaY>0?1:-1)+10)%10;updateHUD(true)},{passive:false});
function mouseWorld(){return{x:(input.mx-VW/2)/cam.z+cam.x,y:(input.my-VH/2)/cam.z+cam.y}}
function hoverTile(){const m=mouseWorld();const tx=Math.floor(m.x/TS),ty=Math.floor(m.y/TS);const p=G.player;const cx=p.x+p.w/2,cy=p.y+p.h/2;return{x:tx,y:ty,ok:Math.hypot(tx*TS+8-cx,ty*TS+8-cy)<=5.5*TS}}
// ---------- loop ----------
function lightRegion(){const W=G.world,z=cam.z,vw=VW/z,vh=VH/z;const rx=Math.floor((cam.x-vw/2)/TS)-4,ry=Math.floor((cam.y-vh/2)/TS)-4,rw=Math.ceil(vw/TS)+9,rh=Math.ceil(vh/TS)+9;
 const p=G.player;W.computeLight(rx,ry,rw,rh,dayLight());const L=W.light;shipLights(L,rx,ry,rw,rh);
 const px=Math.floor((p.x+6)/TS)-rx,py=Math.floor((p.y+16)/TS)-ry;const held=p.inv[p.sel],off=p.armor[4];const wet=p.headWater,isFlame=s=>s&&(s.k==='torch'||s.k==='blue_torch'||s.k==='flame_torch'),flame=isFlame(held)||isFlame(off);if(flame&&wet&&!p._fizz){p._fizz=1;msg('Your torch sputters out underwater. A lantern keeps burning','#9ac8e8');sfx('plop')}if(!wet||!flame)p._fizz=0;
 // light from the main hand and the off-hand: whichever is brighter
 const lightOf=s=>!s?0:s.k==='dive_light'?(wet?1.9:.4):isFlame(s)?(wet?0:s.k==='flame_torch'?1.7:s.k==='blue_torch'?.7:1):s.k==='lantern'?(wet?1:.8):s.k==='glowshroom'?(wet?.5:.8):s.k.startsWith('fairy_jar_')?.75:0;const torch=Math.max(lightOf(held),lightOf(off));
 const TR=8.5*Math.max(1,torch),TI=Math.ceil(TR);for(let dy=-TI;dy<=TI;dy++)for(let dx=-TI;dx<=TI;dx++){const x=px+dx,y=py+dy;if(x<0||y<0||x>=rw||y>=rh)continue;const d=Math.hypot(dx,dy);const v=Math.max(.16*(1-d/3.5),torch*(1-d/TR));if(v>L[y*rw+x])L[y*rw+x]=v}
 boatLights(L,rx,ry,rw,rh);
 for(const r of G.remotes||[]){if(r.dead)continue;const lv=k=>!k?0:k==='flame_torch'?1.7:k==='blue_torch'?.7:k==='torch'?1:k==='lantern'?.8:k==='glowshroom'?.8:k.startsWith('fairy_jar_')?.75:0;const k=[r.inv[0]&&r.inv[0].k,r.armor&&r.armor[4]&&r.armor[4].k].sort((a,b)=>lv(b)-lv(a))[0],tv=!k?0:k==='flame_torch'?1.7:k==='blue_torch'?.7:k==='torch'?1:k==='lantern'?.8:k==='glowshroom'?.8:0;if(!tv)continue;const qx=Math.floor((r.x+6)/TS)-rx,qy=Math.floor((r.y+16)/TS)-ry,TR=8.5*Math.max(1,tv),TI=Math.ceil(TR);for(let dy=-TI;dy<=TI;dy++)for(let dx=-TI;dx<=TI;dx++){const x=qx+dx,y=qy+dy;if(x<0||y<0||x>=rw||y>=rh)continue;const v=tv*(1-Math.hypot(dx,dy)/TR);if(v>L[y*rw+x])L[y*rw+x]=v}}if(px>=0&&py>=0&&px<rw&&py<rh)G.playerLight=Math.max(L[py*rw+px],L[Math.max(0,py-1)*rw+px]);
 ugLights(L,rx,ry,rw,rh);fireLights(L,rx,ry,rw,rh);diveLights(L,rx,ry,rw,rh);
 // sight from the Missing's essence, and for a while after eating a lumi fruit, four levels more
 const fl=Math.min(1,((p.vision||0)+(p.fx&&p.fx.lumi>0?4:0))/10);if(fl>0){const n=rw*rh;for(let i=0;i<n;i++)if(L[i]<fl)L[i]=fl}
 G._lightRegion={rx,ry,rw,rh}}
// the jungle is never quiet by day: distant calls from birds you can't see; swamp frogs come out in the evening
function wildAmbience(){const p=G.player,W=G.world;if(!p||p.dead||G.tick%20)return;const tx=Math.floor((p.x+6)/TS),ty=Math.floor((p.y+20)/TS);if(zoneAt(tx,ty)!=='surface'||ty>W.surf[tx]+6)return;
 const b=W.biome[tx],night=isNight(),wet=WX.type===3&&WX.p>.3;if(wet)return;
 if(b===5&&!night&&Math.random()<1/22){const v=.25+Math.random()*.45,r=Math.random();sfx(r<.4?'jwhoop':r<.7?'jtrill':r<.85?'croak':'squawk',0,v)}
 else if(b===7&&Math.random()<(night?1/9:1/40))sfx('frog',0,.25+Math.random()*.5)}
function musicContext(){const p=G.player,W=G.world;if(!p||p.dead)return;const tx=Math.floor((p.x+6)/TS),ty=Math.floor((p.y+20)/TS),z=zoneAt(tx,ty);
 const b=W.biome[tx],storm=WX.type===3&&WX.p>.45&&(z==='surface'||z==='sky');let m;
 // the Missing hunting someone nearby drowns out everything else
 const hunt=G.mobs.some(o=>o.type==='missing'&&!o.dead&&(o.state==='chase'||o.state==='scream')&&Math.hypot(o.x-p.x,o.y-p.y)<80*TS);
 if(hunt)m='missing';
 else if(W.obio){const d=ty-W.seaLevel,ob=W.obio[Math.max(0,Math.min(W.w-1,tx))];
  if(G.combatT>0)m=d>60?'combat_deep_sea':'combat_ocean';
  else if(z!=='surface')m='cave';
  else if(p.headWater)m=d<60?(ob===3?'ocean_kelp':'under_sunlit'):d<160?'under_twilight':'under_midnight';
  else if(storm)m='none';else if(isNight())m='ocean_night';else m=ob===3?'ocean_kelp':ob===6?'ocean_sargasso':ob===5||ob===7?'ocean_open':'ocean_shallows'}
 else if(G.combatT>0){m=z==='hell'?'combat_hell':(z==='abyss'||z==='basalt')?'combat_deep':(z==='cave'||z==='slate')?'combat_cave':z==='sky'?'combat_sky':b===3?'combat_desert':(b===4||b===6)?'combat_frost':(b===5||b===7)?'combat_wild':isNight()?'combat_night':'combat'}
 else if(storm)m='none';else if(p.headWater)m='water';else if(z==='hell')m='hell';else if(z==='sky')m='sky';else if(z==='surface')m=isNight()?(dayKey%2?'night_b':'night_a'):(dayKey%2?'day_b':'day_a');else m='cave';
 setMusic(m,p.headWater)}
const IDLE={keys:{},mouseL:false,mouseR:false,jump:false,space:false,dropTap:false};
function update(){G.tick++;const p=G.player,W=G.world;
 if(G.sleep){sleepStep(p,W);return}
 G.time=(G.time+1/(60*60*14))%1;seasonTick();if(G.tick%60===0)seasonNotes();const nk=Math.floor(G.time*2+G.tick/(60*60*14)*2);dayKey=Math.floor(G.tick/(60*60*7));
 const mw=mouseWorld();G.mouseW=mw;const ht=hoverTile();
 const blockInput=UI.open&&UI.hoverPanel;
 const idle=paused||G._bg||cineActive(),inp=idle?IDLE:input;updatePlayer(inp);updateBoats(inp,mw);if(!p.dead&&!idle)updateUse(p,blockInput?{mouseL:false}:input,mw,ht);
 input.jump=false;input.space=false;input.dropTap=false;
 {const p=G.player;if(p.jarHold>0){if(!input.mouseR||!isJar(p))p.jarHold=0;else if(++p.jarHold>=180){p.jarHold=0;jarRelease(p,mouseWorld())}}}
 const host=!G.net||G.net.host;
 if(host)updateMobs();else{clientMobStep();const all=G.mobs,loc=all.filter(m=>m.netX==null);if(loc.length){G.mobs=loc;updateMobs();const keep=new Set(G.mobs);G.mobs=all.filter(m=>m.netX!=null||keep.has(m))}}updateProj();updateDrops();updateWeather();updateFishing();ugTick(host,{w:VW/cam.z/TS,h:VH/cam.z/TS});heartTick(host);desertTick(host);freezeTick(host);if(host)updateRuins();if(G.tick%15===0)codexTick(UI.cursor);journalTick();checkChestClose(VW/cam.z/TS);
 if(host&&G.tick%2===0)W.stepLiquids(2500,G.tick%8===0);
 // now and then, nudge resting shallow water near the player so films left on slopes keep sliding down
 if(host&&G.tick%12===6){const p=G.player,cx=Math.floor(p.x/16),cy=Math.floor(p.y/16);W.levelWater(cx-75,cy-50,cx+75,cy+50);if(G.tick%48===6)W.dryPlants(cx-75,cy-50,cx+75,cy+50)}
 if(host&&G.tick%40===20){const p=G.player,cx=Math.floor(p.x/16),cy=Math.floor(p.y/16);for(let y=Math.max(1,cy-45);y<Math.min(W.h-1,cy+45);y++)for(let x=Math.max(1,cx-70);x<Math.min(W.w-1,cx+70);x++){const i=y*W.w+x,v=W.lq[i]&15;if(v&&v<8&&!W.lqIn[i])W.qL(i)}}
 if(host&&G.tick%40===0){trySpawn(VW/cam.z/TS,VH/cam.z/TS);hostSpawnAround(()=>trySpawn(VW/cam.z/TS,VH/cam.z/TS))}
 W.age++;if(host&&G.tick%30===0){W.growCrops();W.growSaplings()}if(host&&G.tick%900===0)regrowPlants();
 if(G.combatT>0)G.combatT--;
 for(let i=G.msgs.length-1;i>=0;i--)if(--G.msgs[i].life<=0)G.msgs.splice(i,1);
 if(G.tick%3===0){lightRegion();G._lightVer=(G._lightVer||0)+1}if(G.tick%30===0)musicContext();if(G.tick%6===0)updateHUD();
 if(G.tick%15===0)maybeRefresh();
 if(G.openChest){const c=G.openChest;if(Math.hypot(c.x*TS-p.x,c.y*TS-p.y)>7*TS||!B[W.get(c.x,c.y)].chest){G.openChest=null;if(UI.open)refreshAll()}}
 if(G.tick-lastSave>60*120)saveGame();
 // camera
 const tx=p.x+p.w/2,ty=p.y+p.h/2;cam.x+=(tx-cam.x)*.15;cam.y+=(ty-cam.y)*.15;const hw=VW/2/cam.z,hh=VH/2/cam.z;cineTick();cam.x=Math.max(hw,Math.min(W.w*TS-hw,cam.x));cam.y=Math.max(hh,Math.min(W.h*TS-hh,cam.y));
 netTick();wildAmbience();mapTick();fireTick();edgeTick();shipsTick(input);oceanTick();diveTick();goatPressTick(input.mouseR);if(G.tick%30===0)setBadge();if(plistOpen&&G.tick%20===0)renderPlist();
 G.shake=(G.shake||0)*.85;cam.sx=(Math.random()-.5)*G.shake;cam.sy=(Math.random()-.5)*G.shake}
// ---------- sleeping: fade to black, "sweet dreams...", wake at dawn ----------
const sleepEl=document.createElement('div');sleepEl.id='sleepFx';sleepEl.innerHTML='<span>sweet dreams...</span>';document.body.appendChild(sleepEl);
function sleepStep(p,W){const s=G.sleep;s.t++;p.vx=0;
 const a=s.t<70?s.t/70:s.t<190?1:Math.max(0,1-(s.t-190)/70);sleepEl.style.opacity=a.toFixed(3);sleepEl.style.display=a>0?'flex':'none';sleepEl.firstChild.style.opacity=(s.t>40&&s.t<200?Math.min(1,(s.t-40)/30,(200-s.t)/25):0).toFixed(3);
 if(s.t%55===20&&s.t<180)sfx('snore');
 if(s.t===130){const skip=Math.round(((1-G.time)%1)*60*60*14);W.age+=skip;seasonSkip(skip);W.growCrops();G.time=.005;G.mobs=G.mobs.filter(m=>m.d.passive||m.d.animal);p.food=Math.max(0,p.food-4);
  if(WX.type===3&&Math.random()<.5)setWeather(1,120);lightRegion();G._lightVer=(G._lightVer||0)+1;musicContext()}
 if(s.t>=262){G.sleep=null;sleepEl.style.display='none';msg('Good morning!','#ffe08a');updateHUD()}}
let last=performance.now(),acc=0,fpsT=0,frames=0;const PERF=[];
let lastFrameAt=0,bgDrove=false;
function frame(t){lastFrameAt=performance.now();if(bgDrove){bgDrove=false;acc=0;last=t}acc+=Math.min(100,t-last);last=t;
 if(state==='play'){const t0=performance.now();let n=0;while(acc>=1000/60){acc-=1000/60;if(!paused||hostLive()){update();n++}}const t1=performance.now();try{draw(ctx,VW,VH,DPR,UI.hoverPanel?null:hoverTile(),!G.fullbright);if(G.cine||G.fade){ctx.setTransform(DPR,0,0,DPR,0,0);drawCine(ctx,VW,VH)}}catch(e){console.error(e)}const t2=performance.now();PERF.push([t1-t0,t2-t1,n]);if(PERF.length>600)PERF.shift()}
 else if(state!=='cine'&&!introRunning()){acc=0;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0e0b14';ctx.fillRect(0,0,C.width,C.height)}else acc=0;
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
// while a friend is connected, the host's world keeps running: through the pause menu, and when the tab is hidden
// (a hidden tab gets no animation frames, so a worker's timer drives the game instead)
// ---------- player list (Y) ----------
let plistOpen=false,plistEl=null;
function plistToggle(v){plistOpen=v!==undefined?v:!plistOpen;
 if(!plistEl){plistEl=document.createElement('div');plistEl.id='plist';document.body.appendChild(plistEl);const st=document.createElement('style');
  st.textContent='#plist{position:fixed;top:12%;left:50%;transform:translateX(-50%);min-width:300px;max-width:92vw;background:rgba(14,16,22,.92);border:2px solid #4a4e5a;border-radius:8px;padding:12px 14px;color:#e8eaf0;font:13px sans-serif;z-index:40;box-shadow:0 6px 24px rgba(0,0,0,.5)}#plist h3{margin:0 0 8px;font-size:15px;display:flex;justify-content:space-between;gap:16px}#plist h3 span{color:#9aa0ae;font-weight:normal;font-size:12px}#plist .pr{display:flex;align-items:center;gap:8px;padding:5px 2px;border-top:1px solid #2a2e38}#plist .sw{width:14px;height:14px;border-radius:3px;flex:none;border:1px solid #000}#plist .nm{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#plist .mut{color:#9aa0ae;font-size:11px}#plist .hp{width:46px;height:6px;background:#3a1e22;border-radius:3px;overflow:hidden;flex:none}#plist .hp i{display:block;height:100%;background:#d84a3f}#plist button{font:11px sans-serif;padding:2px 7px;background:#5a2a2a;color:#fff;border:1px solid #8a3a3a;border-radius:4px;cursor:pointer}#plist .ft{margin-top:8px;color:#9aa0ae;font-size:11px}';document.head.appendChild(st);
  plistEl.addEventListener('mousedown',e=>{e.stopPropagation();const b=e.target.closest('[data-kick]');if(b&&NET.host){const id=+b.dataset.kick,pl=players().find(o=>o.id===id);if(pl&&confirm(`Remove ${pl.name} from the world?`))kick(id)}})}
 plistEl.style.display=plistOpen?'':'none';if(plistOpen)renderPlist()}
function renderPlist(){if(!plistEl||!G.player)return;const p=G.player;
 if(!NET.on){plistEl.innerHTML=`<h3>Players <span>1/1</span></h3><div class=pr><span class=sw style="background:${escH(p.shirt||'#3f86d8')}"></span><span class=nm>${escH(myNetName())} <span class=mut>(you)</span></span></div><div class=ft>Pause and choose Host co-op to play with up to ${MAXP-1} friends. Press Y to close.</div>`;return}
 const all=players(),hostId=0;
 plistEl.innerHTML=`<h3>Players <span>${all.length}/${MAXP}${NET.host?' · code '+escH(NET.code):''}</span></h3>`+all.map(o=>{const d=o.me?'':Math.round(Math.hypot(o.x-p.x,o.y-p.y)/TS)+' blocks away';const ping=o.me?(NET.client?pingOf(NET.myId):0):(NET.host?pingOf(o.id):o.id===hostId?0:pingOf(o.id));
  return`<div class=pr><span class=sw style="background:${escH(o.shirt||'#3f86d8')}"></span><span class=nm>${escH(o.name||'?')}${o.me?' <span class=mut>(you)</span>':''}${o.id===hostId?' <span class=mut>· host</span>':''}${o.dead?' <span class=mut>· knocked out</span>':''}<br><span class=mut>${d}${d&&ping?' · ':''}${ping?ping+' ms':''}</span></span><span class=hp title="Health"><i style="width:${Math.max(0,Math.min(100,(o.hp||0)/(o.me?p.maxHp:(o.mh||100))*100))}%"></i></span>${NET.host&&!o.me?`<button data-kick=${o.id}>Kick</button>`:''}</div>`}).join('')+`<div class=ft>Press Y to close</div>`}
function hostLive(){return NET.on&&NET.host&&NET.peers.some(P=>P.hello)}
let bgLast=0,bgAcc=0;
try{const wk=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'],{type:'text/javascript'})));
 wk.onmessage=()=>{const now=performance.now();if(!(document.hidden||now-lastFrameAt>120)||state!=='play'||!hostLive()){bgLast=now;bgAcc=0;return}
  bgAcc+=Math.min(250,now-bgLast);bgLast=now;let n=0;G._bg=true;try{while(bgAcc>=1000/60&&n<15){bgAcc-=1000/60;update();n++}}finally{G._bg=false}bgDrove=true}}catch(e){}
addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')saveGame();pauseAudio(document.hidden)});
// first screen: a click is needed before the browser lets the game play sound, then the intro rolls
function startIntro(){menu.className='';menu.innerHTML='';state='cine';initAudio();document.body.classList.remove('menubg');playIntro(ctx,()=>[VW,VH],()=>{state='title';document.body.classList.add('menubg');showTitle()})}
state='splash';menu.className='on';menu.innerHTML=`<div class="card splash">${LOGO}<p class=begin>Click or press any key to begin</p></div>`;
addEventListener('keydown',e=>{if(state==='splash'){e.preventDefault();startIntro()}});
window.PX={WX,setWeather,wb:BID.workbench,keys:BLOCK_KEYS,v1:LEGACY_ORDERS.v1,get PERF(){return PERF},spawnMob,oreIds:Object.fromEntries(B.filter(b=>b.tx&&(b.tx[0]==='ore'||b.tx[0]==='gemore')).map(b=>[b.id,b.k])),G,newWorld,saveGame,cam,input,setMusic,logIds:B.filter(b=>b.log).map(b=>b.id)};
// title screen credit, bottom left
{const c=document.createElement('div');c.id='credit';c.textContent='Debugging assisted by Claude Code.';document.body.appendChild(c);
 const st=document.createElement('style');st.textContent="#credit{position:fixed;left:14px;bottom:10px;font:14px 'Pixelify Sans',monospace;color:rgba(255,236,210,.75);text-shadow:0 1px 2px rgba(0,0,0,.6);z-index:30;pointer-events:none;display:none}body.menubg #credit{display:block}";document.head.appendChild(st)}
