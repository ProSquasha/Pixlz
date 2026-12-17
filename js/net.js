// Pixlz — co-op over WebRTC. One player hosts and runs the world; a friend joins with a short code.
// The host is in charge of the world, water, mobs, chests and time. Each player moves their own character.
import {G,spawnMob,hurtMob,hurtPlayer,dropItem,msg,addItem,urnLit,hearAt,putFish} from './entities.js';
import {sfx} from './music.js';
import {TS,B,MOB,IT} from './data.js';
import {igniteHost,firesPack,firesApply} from './undergrowth.js';

export const NET={on:false,host:false,client:false,code:'',status:'',peerName:'',conn:null};
const PEERJS='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PREFIX='pixlz-coop-';
let api=null;export function netInit(a){api=a}
const send=o=>{if(NET.conn)NET.conn.send(o)};
NET.send=send;
const setStatus=s=>{NET.status=s;if(api&&api.onStatus)api.onStatus(s)};

// ---------------- transport: a reliable, ordered data channel with chunking for big messages ----------------
function wrap(raw){const T={raw,onmsg:null,onclose:null,parts:{},q:[],busy:false,nid:0};
 T.send=o=>{const s=JSON.stringify(o);if(s.length<=60000){T.q.push(s)}else{const id=++T.nid,n=Math.ceil(s.length/60000);for(let k=0;k<n;k++)T.q.push(JSON.stringify({t:'_c',id,k,n,s:s.slice(k*60000,(k+1)*60000)}))}pump()};
 const pump=async()=>{if(T.busy)return;T.busy=true;try{while(T.q.length){if(!raw.open()){T.q.length=0;break}while(raw.buffered()>1<<20)await new Promise(r=>setTimeout(r,15));raw.send(T.q.shift())}}finally{T.busy=false}};
 raw.onmessage=s=>{let o;try{o=JSON.parse(s)}catch(e){return}
  if(o.t==='_c'){const P=T.parts[o.id]||(T.parts[o.id]={n:o.n,got:0,a:[]});P.a[o.k]=o.s;P.got++;if(api&&api.onProgress&&P.n>4)api.onProgress(P.got/P.n);if(P.got===P.n){delete T.parts[o.id];try{o=JSON.parse(P.a.join(''))}catch(e){return}}else return}
  if(T.onmsg)T.onmsg(o)};
 raw.onclose=()=>{if(T.onclose)T.onclose()};return T}

// a direct RTCPeerConnection with signalling over a BroadcastChannel: for testing two windows on one computer (?coop=local)
function localPeer(code,isHost,onConn){const bc=new BroadcastChannel('pixlz-sig-'+code),pc=new RTCPeerConnection({iceServers:[]});
 const raw={send:s=>dc.send(s),buffered:()=>dc?dc.bufferedAmount:0,open:()=>dc&&dc.readyState==='open',onmessage:null,onclose:null,close:()=>{try{pc.close()}catch(e){}bc.close()}};let dc=null;
 const hook=d=>{dc=d;d.onopen=()=>onConn(raw);d.onmessage=e=>raw.onmessage&&raw.onmessage(e.data);d.onclose=()=>raw.onclose&&raw.onclose()};
 pc.onicecandidate=e=>{if(e.candidate)bc.postMessage({k:'ice',from:isHost,c:e.candidate.toJSON()})};
 bc.onmessage=async e=>{const m=e.data;if(m.from===isHost)return;
  if(m.k==='hello'&&isHost){const d=pc.createDataChannel('g',{ordered:true});hook(d);const of=await pc.createOffer();await pc.setLocalDescription(of);bc.postMessage({k:'offer',from:isHost,sdp:pc.localDescription.toJSON()})}
  else if(m.k==='offer'&&!isHost){await pc.setRemoteDescription(m.sdp);const an=await pc.createAnswer();await pc.setLocalDescription(an);bc.postMessage({k:'answer',from:isHost,sdp:pc.localDescription.toJSON()})}
  else if(m.k==='answer'&&isHost)await pc.setRemoteDescription(m.sdp);
  else if(m.k==='ice'){try{await pc.addIceCandidate(m.c)}catch(e){}}};
 if(!isHost){pc.ondatachannel=e=>hook(e.channel);bc.postMessage({k:'hello',from:isHost})}
 return {close:raw.close}}

// PeerJS: a free public broker introduces the two browsers, then they talk directly
let peerLib=null;
function loadPeerJS(){if(window.Peer)return Promise.resolve(window.Peer);if(peerLib)return peerLib;
 peerLib=new Promise((res,rej)=>{const s=document.createElement('script');s.src=PEERJS;s.onload=()=>window.Peer?res(window.Peer):rej(new Error('PeerJS missing'));s.onerror=()=>rej(new Error('blocked'));document.head.appendChild(s)});return peerLib}
function peerRaw(c){const raw={send:s=>c.send(s),buffered:()=>c.dataChannel?c.dataChannel.bufferedAmount:0,open:()=>c.open,onmessage:null,onclose:null,close:()=>{try{c.close()}catch(e){}}};
 c.on('data',d=>raw.onmessage&&raw.onmessage(typeof d==='string'?d:JSON.stringify(d)));c.on('close',()=>raw.onclose&&raw.onclose());c.on('error',()=>raw.onclose&&raw.onclose());return raw}
const local=()=>/[?&]coop=local/.test(location.search);
function canNet(){return typeof RTCPeerConnection!=='undefined'&&!/(^|\.)claudeusercontent\.com$|(^|\.)claude\.ai$/.test(location.hostname)}
let peer=null,lp=null;
function closeAll(){try{if(NET.conn)NET.conn.raw.close()}catch(e){}try{if(peer)peer.destroy()}catch(e){}try{if(lp)lp.close()}catch(e){}peer=null;lp=null;NET.conn=null}
const newCode=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s};
const NOT_HERE='Co-op needs the game opened from its own web address (GitHub Pages, itch.io or a local server). The Claude preview blocks the connection.';

// ---------------- hosting ----------------
export async function startHost(){if(NET.on)return;if(!canNet()){setStatus(NOT_HERE);return}
 NET.code=newCode();NET.host=true;NET.on=true;G.net=NET;setStatus('Preparing the world for co-op…');
 try{await baseline()}catch(e){console.error(e);stopNet();setStatus('Could not prepare the world for co-op');return}
 if(!NET.on)return;
 const accept=raw=>{if(NET.conn){raw.send(JSON.stringify({t:'full'}));setTimeout(()=>raw.close(),300);return}const T=wrap(raw);NET.conn=T;T.onmsg=hostMsg;T.onclose=()=>{if(NET.conn===T){NET.conn=null;G.remotes=[];setStatus(`Hosting · code ${NET.code} · ${NET.peerName||'Your friend'} left`);msg(`${NET.peerName||'Your friend'} left the world`,'#ffb070')}};setStatus(`Hosting · code ${NET.code} · connecting…`)};
 if(local()){lp=localPeer(NET.code,true,accept);setStatus(`Hosting · code ${NET.code} · waiting for a friend`);return}
 try{const Peer=await loadPeerJS();peer=new Peer(PREFIX+NET.code);
  peer.on('open',()=>setStatus(`Hosting · code ${NET.code} · waiting for a friend`));
  peer.on('connection',c=>c.on('open',()=>accept(peerRaw(c))));
  peer.on('error',e=>{const t=e&&e.type;setStatus(t==='unavailable-id'?'That code is taken, try again':/network|server-error|socket/.test(t||'')?'Could not reach the matchmaking server. Check your connection, or host from a normal web address':'Connection problem: '+(t||'unknown'))})}
 catch(e){stopNet();setStatus(NOT_HERE)}}
export function stopNet(){closeAll();NET.on=false;NET.host=false;NET.client=false;NET.code='';G.net=null;G.remotes=[];NET.base=null;setStatus('')}

// the world as freshly generated from its seed: a friend makes the same one, so only the differences travel
async function baseline(){const W=G.world;if(NET.base&&NET.base.seed===W.seed&&NET.base.w===W.w)return;NET.base=await api.generate(W.seed,W.w,W.h,()=>{})}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
// layers travel as bytes (the 16-bit block layer as two bytes a cell)
const bytesOf=a=>a.BYTES_PER_ELEMENT===1?a:new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
function encLayer(cur,base){cur=bytesOf(cur);base=bytesOf(base);// runs of changed cells, or the whole layer run-length coded, whichever is smaller
 const runs=[];let n=0;for(let i=0;i<cur.length;){if(cur[i]===base[i]){i++;continue}let j=i+1,gap=0;while(j<cur.length&&gap<=8){if(cur[j]!==base[j])gap=0;else gap++;j++}j-=gap;runs.push([i,j-i]);n+=8+(j-i);i=j}
 const rle=[];let m=0;for(let i=0;i<cur.length;){const v=cur[i];let c=1;while(i+c<cur.length&&cur[i+c]===v&&c<65535)c++;rle.push(v,c&255,c>>8);i+=c;m+=3}
 if(n<=m){const u=new Uint8Array(n),dv=new DataView(u.buffer);let o=0;for(const[s,l]of runs){dv.setUint32(o,s,true);dv.setUint32(o+4,l,true);u.set(cur.subarray(s,s+l),o+8);o+=8+l}return{m:'d',b:b64(u)}}
 return{m:'r',b:b64(Uint8Array.from(rle))}}
function decLayer(enc,arr){arr=bytesOf(arr);const u=unb64(enc.b);if(enc.m==='d'){const dv=new DataView(u.buffer);for(let o=0;o<u.length;){const s=dv.getUint32(o,true),l=dv.getUint32(o+4,true);arr.set(u.subarray(o+8,o+8+l),s);o+=8+l}}
 else{let p=0;for(let o=0;o<u.length;o+=3){const v=u[o],c=u[o+1]|(u[o+2]<<8);arr.fill(v,p,p+c);p+=c}}}
function welcome(){const W=G.world,B0=NET.base;
 return{t:'welcome',seed:W.seed,w:W.w,h:W.h,size:G.size,name:'Host',fg:encLayer(W.fg,B0.fg),bg:encLayer(W.bg,B0.bg),lq:encLayer(W.lq,B0.lq),
  meta:{chests:[...W.chests.entries()],crops:[...W.crops.entries()],saplings:[...W.saplings.entries()],age:W.age,ruins:W.ruins,wrecks:W.wrecks,castles:W.castles,warps:W.warps||[],cursed:[...W.cursed],spawn:W.spawn},
  time:G.time,weather:api.weatherState(),host:pstate(G.player)}}
export function applyWelcome(world,o){decLayer(o.fg,world.fg);decLayer(o.bg,world.bg);decLayer(o.lq,world.lq);const m=o.meta;
 world.chests=new Map(m.chests);world.crops=new Map(m.crops);world.saplings=new Map(m.saplings);world.age=m.age;world.ruins=m.ruins;world.wrecks=m.wrecks;world.castles=m.castles;world.warps=m.warps;world.cursed=new Set(m.cursed);world.spawn=m.spawn;world.computeSky()}

// ---------------- joining ----------------
export async function startJoin(code,name){if(NET.on)return;if(!canNet()){setStatus(NOT_HERE);return}code=(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length<4){setStatus('Type the code your friend sees');return}
 NET.code=code;NET.client=true;NET.on=true;NET.myName=name||'Friend';G.net=NET;setStatus('Connecting…');
 const go=raw=>{const T=wrap(raw);NET.conn=T;T.onmsg=clientMsg;T.onclose=()=>{if(NET.conn===T){NET.conn=null;api.onHostLost()}};send({t:'hello',name:NET.myName});setStatus('Connected. Downloading the world…')};
 if(local()){lp=localPeer(code,false,go);return}
 try{const Peer=await loadPeerJS();peer=new Peer();peer.on('open',()=>{const c=peer.connect(PREFIX+code,{reliable:true,serialization:'raw'});c.on('open',()=>go(peerRaw(c)))});
  peer.on('error',e=>{setStatus(e&&e.type==='peer-unavailable'?'No world is hosted with that code':'Connection problem: '+(e&&e.type||'unknown'));stopNet()})}
 catch(e){stopNet();setStatus(NOT_HERE)}}

// ---------------- what each side sends ----------------
const pstate=p=>({nm:NET.host?(NET.myName||'Host'):(NET.myName||'Friend'),sh:p.shirt||null,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,vx:+p.vx.toFixed(2),vy:+p.vy.toFixed(2),face:p.face,walk:+(p.walk||0).toFixed(2),ground:p.ground?1:0,crawl:p.crawl?1:0,climb:p.climb?1:0,
 useT:p.useT|0,useDur:p.useDur|0,bl:p.blocking?1:0,ba:+(p.blockA||0).toFixed(2),dead:p.dead?1:0,inv0:p.inv0|0,held:p.inv[p.sel]?p.inv[p.sel].k:null,armor:p.armor.map(a=>a?a.k:null),chute:p.chute?1:0,ride:p.riding?1:0,hp:p.hp,aim:G.mouseW?+Math.atan2(G.mouseW.y-(p.y+13),G.mouseW.x-(p.x+p.w/2)).toFixed(3):null,
 gun:p.gun&&p.gun.mode==='reload'?[p.gun.t,p.gun.T]:null,rc:p.recoilT|0,mi:p.mine&&p.mine.p>0?[p.mine.x,p.mine.y,+p.mine.p.toFixed(2)]:null,
 fi:p.fishing?[Math.round(p.fishing.x),Math.round(p.fishing.y),+(p.fishing.bob||0).toFixed(1),p.fishing.st]:null,gr:p.grap?[Math.round(p.grap.tx),Math.round(p.grap.ty),p.grap.st]:null,bu:p.burn>0?1:0});
function remoteFrom(s,name){let r=(G.remotes||[])[0];if(!r){r={remote:1,name,w:12,h:40,x:s.x,y:s.y,so:0,inv:[null],sel:0,armor:[null,null,null,null],mine:{x:-1,y:-1,p:0}};G.remotes=[r]}
 r.shirt=typeof s.sh==='string'&&/^#[0-9a-f]{6}$/i.test(s.sh)?s.sh:null;if(typeof s.nm==='string'&&s.nm.trim())name=s.nm.trim().slice(0,20);r.tx=s.x;r.ty=s.y;r.vx=s.vx;r.vy=s.vy;r.face=s.face;r.walk=s.walk;r.ground=!!s.ground;r.crawl=!!s.crawl;r.climb=!!s.climb;r.useT=s.useT;r.useDur=s.useDur||1;r.blocking=!!s.bl;r.blockA=s.ba;r.dead=!!s.dead;r.inv0=s.inv0;r.hp=s.hp;
 r.inv[0]=s.held&&IT[s.held]?{k:s.held,n:1}:null;r.armor=s.armor.map(k=>k&&IT[k]?{k,n:1}:null);r.chute=s.chute?{t:20}:null;r.name=name;r.aim=s.aim;r.gun=s.gun?{mode:'reload',t:s.gun[0],T:s.gun[1]}:null;r.recoilT=s.rc||0;r.mi=s.mi;r.fishing=s.fi?{x:s.fi[0],y:s.fi[1],bob:s.fi[2],st:s.fi[3]}:null;r.grap=s.gr?{tx:s.gr[0],ty:s.gr[1],st:s.gr[2]}:null;r.burn=s.bu?1:0;if(r.x==null||Math.hypot(r.x-s.x,r.y-s.y)>200){r.x=s.x;r.y=s.y}return r}
const MOBSKIP=new Set(['d','home','swingHit','hit','owner','target','path','hook','line']);
function mobPack(m){const o={};for(const k in m){if(MOBSKIP.has(k)||k[0]==='_')continue;const v=m[k];const t=typeof v;if(t==='number')o[k]=Math.round(v*100)/100;else if(t==='string'||t==='boolean')o[k]=v}return o}
// the host sends each creature in full once, then only what changed (position always), to keep the friend's connection light
const NOISY=new Set(['t','walk','ph','flap','wing','fl']);
function mobDelta(m){const full=mobPack(m),last=m._ns;if(!last||G.tick-m._nsT>180){m._ns=full;m._nsT=G.tick;return full}
 const o={nid:full.nid,type:full.type,x:Math.round(full.x*10)/10,y:Math.round(full.y*10)/10};for(const k in full){if(k==='x'||k==='y'||NOISY.has(k))continue;if(last[k]!==full[k])o[k]=full[k]}
 for(const k in last)if(!(k in full)&&!NOISY.has(k))o[k]=null;m._ns=full;return o}
function projPack(q){const o={};for(const k in q){const v=q[k],t=typeof v;if(t==='number')o[k]=Math.round(v*100)/100;else if(t==='string'||t==='boolean')o[k]=v}return o}
function lqRegion(cx,cy){const W=G.world,w=110,h=76,x0=Math.max(0,Math.min(W.w-w,Math.floor(cx-w/2))),y0=Math.max(0,Math.min(W.h-h,Math.floor(cy-h/2)));const r=[];
 for(let y=y0;y<y0+h;y++){const row=y*W.w;let v=W.lq[row+x0],c=0;for(let x=x0;x<x0+w;x++){const u=W.lq[row+x];if(u===v)c++;else{r.push(v,c);v=u;c=1}}r.push(v,c)}return{x0,y0,w,h,r}}

// cells changed this tick, on whichever side changed them
const dirty=new Set();let applying=false;
export function noteCell(i){if(NET.on&&NET.conn&&!applying)dirty.add(i)}
export function noteLq(i){if(NET.on&&NET.conn&&NET.client)send({t:'lqset',i,v:G.world.lq[i]})}
function flushCells(){if(!dirty.size)return;const W=G.world,a=[];for(const i of dirty)a.push(i,W.fg[i],W.bg[i]);dirty.clear();send({t:'cells',a})}
function applyCells(a){const W=G.world,n0=G.parts.length,p=G.player;applying=true;G._netApply=true;let snd=0;try{for(let k=0;k<a.length;k+=3){const i=a[k],x=i%W.w,y=(i/W.w)|0,f=a[k+1],b=a[k+2];
  if(W.bg[i]!==b)W.setWall(x,y,b);if(W.fg[i]!==f){if(!snd&&Math.abs(x*TS-p.x)<26*TS&&Math.abs(y*TS-p.y)<18*TS)snd=f?2:1;W.set(x,y,f);if(B[f]&&B[f].chest&&!W.chests.has(i))W.chests.set(i,new Array(20).fill(null));if(NET.host&&B[f]&&B[f].urn===2)urnLit(x,y)}}}finally{applying=false;G._netApply=false;G.parts.length=Math.min(G.parts.length,n0)}if(snd)sfx(snd===2?'place':'break',1)}
let lastChest='',lastChestI=-1;
function chestSync(){const c=G.openChest;if(!c){lastChestI=-1;return}const i=c.y*G.world.w+c.x,s=JSON.stringify(c.slots);if(i===lastChestI&&s===lastChest)return;
 if(i===lastChestI)send({t:'chest',i,slots:c.slots});lastChestI=i;lastChest=s}
function applyChest(i,slots){const W=G.world,cur=W.chests.get(i);if(cur){for(let k=0;k<cur.length;k++)cur[k]=slots[k]||null}else W.chests.set(i,slots);
 const c=G.openChest;if(c&&c.y*W.w+c.x===i){lastChest=JSON.stringify(c.slots);if(api.refreshUI)api.refreshUI()}}

// ---------------- the host's side ----------------
function hostMsg(o){const T=o.t;
 if(T==='hello'){NET.peerName=String(o.name||'Friend').slice(0,20);send(welcome());setStatus(`Hosting · code ${NET.code} · ${NET.peerName} joined`);msg(`${NET.peerName} joined your world`,'#9fe0ff')}
 else if(T==='st'){remoteFrom(o.p,NET.peerName);if(o.proj)syncProj(o.proj);syncGhosts(o.lm||[])}
 else if(T==='claim'){const i=G.mobs.findIndex(m=>m.nid===o.id&&!m.ghost);if(i>=0)G.mobs.splice(i,1)}
 else if(T==='fx')addFx(o.a);
 else if(T==='cells')applyCells(o.a);
 else if(T==='chest')applyChest(o.i,o.slots);
 else if(T==='lqset'){const W=G.world;W.lq[o.i]=o.v;W.wake(o.i%W.w,(o.i/W.w)|0)}
 else if(T==='hit'){const m=G.mobs.find(q=>q.nid===o.id);if(m)hurtMob(m,o.dmg,o.kb)}
 else if(T==='drop'){if(IT[o.k]&&o.n>0)G.drops.push({x:o.x,y:o.y,w:8,h:8,vx:o.vx||0,vy:o.vy||0,k:o.k,n:o.n,age:0})}
 else if(T==='pick'){const i=G.drops.findIndex(d=>d.nid===o.id);if(i>=0){const d=G.drops[i];G.drops.splice(i,1);send({t:'give',k:d.k,n:d.n})}}
 else if(T==='tp')tpMe(o);
 else if(T==='trauma'){if(G.traumatized&&!G.player.dead)G.traumatized()}
 else if(T==='scoop'){const m=G.mobs.find(q=>q.nid===o.id&&q.d.fish);if(m)m.dead=1}
 else if(T==='fishput'){if(typeof o.x==='number'&&typeof o.y==='number')putFish(o)}
 else if(T==='ignite'){if(typeof o.x==='number'&&typeof o.y==='number')igniteHost(o.x,o.y)}
 else if(T==='chat')msg(`${NET.peerName}: ${String(o.s).slice(0,120)}`,'#cfe8ff')}
// /tp: the other player moves you to them, or you to someone
function tpMe(o){const p=G.player;if(typeof o.x!=='number'||typeof o.y!=='number'||p.dead)return;p.x=o.x;p.y=o.y;p.vx=p.vy=0;p.fallStart=p.y;p.grap=null;p.trapped=null;sfx('essence');msg(o.by?`${o.by} teleported you`:'Teleported','#cfe8ff')}
export function netTp(x,y,by){send({t:'tp',x,y,by})}
// the host plays creatures' calls; the friend hears the ones near them
G.netSound=(n,x,y)=>{const r=G.remotes&&G.remotes[0];if(!NET.host||!r)return;if(Math.hypot(r.x-x,r.y-y)<30*TS)send({t:'snd',n,x:Math.round(x),y:Math.round(y)})};
export function myNetName(){return NET.host?(NET.myName||'Host'):(NET.myName||'Friend')}
// which player a mob pays attention to: the nearer living one
G.pickTarget=m=>{const r=G.remotes&&G.remotes[0];if(!NET.host||!r||r.dead)return null;
 // a tamed pet follows whoever tamed it
 if(m.tame&&m.owner)return m.owner!=='host'&&(m.owner===r.name||m.owner==='friend')?r:null;const p=G.player,mx=m.x+m.w/2,my=m.y+m.h/2;
 const dp=p.dead?1e9:Math.hypot(p.x+6-mx,p.y+20-my),dr=Math.hypot(r.x+6-mx,r.y+20-my);return dr<dp?r:null};
// a mob or projectile hitting the friend: they take the damage on their own screen
G.netHurt=(d,from)=>{const r=G.remotes&&G.remotes[0];// the friend is briefly unhurtable after a hit, like the host: don't flood them with hits they'd ignore
 if(r){if(r.inv0>0||G.tick-(r._hurtT||-99)<24)return;r._hurtT=G.tick}send({t:'hurt',d,f:from&&from.x!=null?{x:from.x,y:from.y,w:from.w||0,h:from.h||0}:null})};
G.netProjHit=q=>{const r=G.remotes&&G.remotes[0];if(!NET.host||!r||r.dead)return false;if(q.x>r.x&&q.x<r.x+r.w&&q.y>r.y&&q.y<r.y+r.h){if(!r.inv0)G.netHurt(q.dmg,q);return true}return false};

// ---------------- the friend's side ----------------
function clientMsg(o){const T=o.t;
 if(T==='welcome'){setStatus('Building the world…');Promise.resolve(api.joinWorld(o)).then(()=>setStatus('Co-op · in Host\'s world'))}
 else if(T==='full'){setStatus('That world already has a guest');stopNet()}
 else if(T==='st'){remoteFrom(o.p,'Host');if(o.mobs)syncMobs(o.mobs);if(o.proj)syncProj(o.proj)}
 else if(T==='cells')applyCells(o.a);
 else if(T==='lq')applyLq(o);
 else if(T==='chest')applyChest(o.i,o.slots);
 else if(T==='hurt'){G._tgt=null;hurtPlayer(o.d,o.f)}
 else if(T==='give'){const p=G.player,left=addItem(p,o.k,o.n);if(left<o.n)sfx('pickup');if(left>0)send({t:'drop',k:o.k,n:left,x:p.x,y:p.y,vx:0,vy:-1})}
 else if(T==='drops')syncDrops(o.a);
 else if(T==='env'){G.time=o.time;if(o.w&&api.loadWeather)api.loadWeather(o.w)}
 else if(T==='fx')addFx(o.a);
 else if(T==='fires')firesApply(o.a||[]);
 else if(T==='snatch'){const p=G.player,s=p.inv[p.sel];if(s&&s.k===o.k){s.n--;if(!s.n)p.inv[p.sel]=null;msg(`A seagull snatched your ${(IT[o.k]&&IT[o.k].n||'snack').toLowerCase()}!`,'#ffd070')}}
 else if(T==='trauma'){if(G.traumatized&&!G.player.dead)G.traumatized()}
 else if(T==='snd'){if(typeof o.n==='string'&&/^[a-z]{2,12}$/.test(o.n))hearAt(o.n,+o.x||0,+o.y||0)}
 else if(T==='tp')tpMe(o);
 else if(T==='trap'){const m=G.mobs.find(q=>q.nid===o.id);if(m&&!G.player.dead){G.player.trapped=m;msg('A Trap Jaw snaps shut on your feet! Cut your way out','#ffb050')}}
 else if(T==='burn'){if(G.ugBurnMe)G.ugBurnMe()}
 else if(T==='chat')msg(`Host: ${String(o.s).slice(0,120)}`,'#cfe8ff')}
function applyLq(o){const W=G.world;let k=0,v=0,c=0;for(let y=o.y0;y<o.y0+o.h;y++){const row=y*W.w;for(let x=o.x0;x<o.x0+o.w;x++){if(!c){v=o.r[k++];c=o.r[k++]}c--;const i=row+x;if(W.lq[i]!==v){W.lq[i]=v;W.markDirty(x,y)}}}}
const byId=new Map();
function syncMobs(list){const seen=new Set();
 for(const s of list){if(!MOB[s.type])continue;let m=byId.get(s.nid);if(!m||m.dead||!G.mobs.includes(m)){m=spawnMob(s.type,s.x,s.y);byId.set(s.nid,m)}
  const px=m.x,py=m.y;for(const k in s){if(s[k]===null)delete m[k];else m[k]=s[k]}m.netX=s.x;m.netY=s.y;m.x=px;m.y=py;if(Math.hypot(px-s.x,py-s.y)>64){m.x=s.x;m.y=s.y}seen.add(s.nid)}
 for(const[id,m]of byId)if(!seen.has(id)){byId.delete(id);const i=G.mobs.indexOf(m);if(i>=0)G.mobs.splice(i,1)}}
const dropById=new Map();
function syncDrops(a){const keep=G.drops.filter(d=>!d.net),seen=new Set();
 for(const[id,k,n,x,y,age]of a){if(!IT[k])continue;let d=dropById.get(id);if(!d){d={net:1,nid:id,w:8,h:8,vx:0,vy:0};dropById.set(id,d)}d.k=k;d.n=n;d.x=x;d.y=y;d.age=age;seen.add(id);keep.push(d)}
 for(const id of dropById.keys())if(!seen.has(id))dropById.delete(id);G.drops=keep}
// particles: every effect made on one screen near the other player is copied to theirs
function packPart(q){const o={};for(const k in q){const v=q[k],t=typeof v;if(t==='number')o[k]=Math.round(v*100)/100;else if(t==='string'||t==='boolean')o[k]=v}o._s=1;return o}
function addFx(a){for(const q of a){q._s=1;G.parts.push(q)}if(G.parts.length>700)G.parts.splice(0,G.parts.length-700)}
function sendFx(){const r=G.remotes&&G.remotes[0];if(!r)return;const cx=r.x+6,cy=r.y+20,R=55*TS,a=[];
 for(const q of G.parts){if(q._s)continue;q._s=1;if(q.wx||a.length>=90)continue;const x=q.swirl?q.cx:q.x,y=q.swirl?q.cy:q.y;if(Math.abs(x-cx)<R&&Math.abs(y-cy)<R)a.push(packPart(q))}if(a.length)send({t:'fx',a})}
// the friend's own creatures (a fish they hooked) are shown on the host's screen but left alone there
const ghostById=new Map();
function syncGhosts(list){const seen=new Set();for(const s of list){if(!MOB[s.type])continue;let m=ghostById.get(s.nid);if(!m||!G.mobs.includes(m)){m=spawnMob(s.type,s.x,s.y);m.ghost=1;ghostById.set(s.nid,m)}Object.assign(m,s);m.ghost=1;seen.add(s.nid)}
 for(const[id,m]of ghostById)if(!seen.has(id)){ghostById.delete(id);const i=G.mobs.indexOf(m);if(i>=0)G.mobs.splice(i,1)}}
// a fish the friend is about to hook becomes theirs
G.netClaim=m=>{if(!NET.client||m.netX==null)return;send({t:'claim',id:m.nid});byId.delete(m.nid);delete m.netX;delete m.netY};
function syncProj(list){G.proj=G.proj.filter(q=>!q.net);for(const s of list){s.net=1;G.proj.push(s)}}
export function clientMobStep(){for(const m of G.mobs){if(m.netX==null)continue;m.x+=(m.netX-m.x)*.45;m.y+=(m.netY-m.y)*.45;if(m.flash>0)m.flash--;m.t=(m.t||0)+1}}

// ---------------- every tick ----------------
export function netTick(){if(!NET.on||!NET.conn)return;const r=G.remotes&&G.remotes[0];
 if(r&&r.tx!=null){r.x+=(r.tx-r.x)*.45;r.y+=(r.ty-r.y)*.45}
 flushCells();sendFx();if(G.tick%10===0)chestSync();if(r&&r.useT>0)r.useT--;
 if(NET.client){for(let i=G.drops.length-1;i>=0;i--){const d=G.drops[i];if(!d.pend)continue;send({t:'drop',k:d.k,n:d.n,x:Math.round(d.x),y:Math.round(d.y),vx:+d.vx.toFixed(2),vy:+d.vy.toFixed(2)});G.drops.splice(i,1)}}
 if(G.tick%3===0){const o={t:'st',p:pstate(G.player)};
  if(r){const cx=r.x+6,cy=r.y+20,R=70*TS;o.proj=G.proj.filter(q=>!q.net&&Math.abs(q.x-cx)<R&&Math.abs(q.y-cy)<R).map(projPack);
   if(NET.client){o.lm=G.mobs.filter(m=>m.netX==null&&!m.dead&&Math.abs(m.x-cx)<R).map(m=>{if(!m.nid)m.nid=NET.mid=(NET.mid||0)+1;return mobPack(m)})}}
  if(NET.host&&r){const cx=r.x+6,cy=r.y+20,R=70*TS;o.mobs=[];for(const m of G.mobs){if(m.dead||m.ghost)continue;if(Math.abs(m.x-cx)>R||Math.abs(m.y-cy)>R){m._ns=null;continue}if(!m.nid)m.nid=NET.mid=(NET.mid||0)+1;o.mobs.push(mobDelta(m))}}
  send(o)}
 if(NET.host&&r){if(G.tick%6===0){const q=lqRegion(r.x/TS,r.y/TS),key=q.x0+','+q.y0+':'+q.r.join(',');if(key!==NET.lqLast||G.tick%120===0){NET.lqLast=key;send(Object.assign({t:'lq'},q))}}
  if(G.tick%5===0){const cx=r.x+6,cy=r.y+20,R=60*TS,a=[];for(const d of G.drops){if(Math.abs(d.x-cx)>R||Math.abs(d.y-cy)>R)continue;if(!d.nid)d.nid=NET.did=(NET.did||0)+1;a.push([d.nid,d.k,d.n,Math.round(d.x),Math.round(d.y),Math.min(d.age,999)])}send({t:'drops',a})}if(G.tick%120===0)send({t:'env',time:G.time,w:api.weatherState()});
  if(G.tick%10===5&&(G.fires.size||NET.fireN)){const a=firesPack(r.x/TS,r.y/TS);if(a.length||NET.fireN)send({t:'fires',a});NET.fireN=a.length}}}
// the host also lets creatures turn up around the friend
export function hostSpawnAround(fn){const r=G.remotes&&G.remotes[0];if(!NET.host||!r||r.dead)return;const p=G.player;G.player=r;r.p_dead=0;try{fn()}finally{G.player=p}}
