// Pixlz — co-op over WebRTC. One player hosts and runs the world; up to three friends join with a short code.
// The host is in charge of the world, water, mobs, chests and time. Each player moves their own character.
// Guests only talk to the host; the host passes on what each guest does to the others.
import {G,spawnMob,hurtMob,hurtPlayer,dropItem,msg,addItem,urnLit,hearAt,putFish} from './entities.js';
import {hostFuel,fuelPack,fuelApply} from './fire.js';
import {sfx} from './music.js';
import {TS,B,MOB,IT} from './data.js';
import {igniteHost,firesPack,firesApply} from './undergrowth.js';

export const NET={on:false,host:false,client:false,code:'',status:'',peerName:'',conn:null,peers:[],locks:new Map(),roster:[],myId:0};
export const MAXP=4;// players in a world, the host included
const PEERJS='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PREFIX='pixlz-coop-';
let api=null;export function netInit(a){api=a}
// a guest sends to the host; the host sends to every guest (or one: sendTo)
const sendTo=(P,o)=>{if(P&&P.T&&P.hello)P.T.send(o)};
const send=o=>{if(NET.client){if(NET.conn)NET.conn.send(o)}else for(const P of NET.peers)sendTo(P,o)};
const others=(P,o)=>{for(const Q of NET.peers)if(Q!==P)sendTo(Q,o)};
// to a particular player when one is given (a remote player object), otherwise to everyone
NET.send=(o,r)=>{if(NET.host&&r&&r.peer)sendTo(r.peer,o);else send(o)};
const live=()=>NET.on&&(NET.client?!!NET.conn:NET.peers.some(P=>P.hello));NET.live=live;
const setStatus=s=>{NET.status=s;if(api&&api.onStatus)api.onStatus(s)};

// ---------------- transport: a reliable, ordered data channel with chunking for big messages ----------------
function wrap(raw){const T={raw,onmsg:null,onclose:null,parts:{},q:[],busy:false,nid:0};
 T.send=o=>{const s=JSON.stringify(o);if(s.length<=60000){T.q.push(s)}else{const id=++T.nid,n=Math.ceil(s.length/60000);for(let k=0;k<n;k++)T.q.push(JSON.stringify({t:'_c',id,k,n,s:s.slice(k*60000,(k+1)*60000)}))}pump()};
 const pump=async()=>{if(T.busy)return;T.busy=true;try{while(T.q.length){if(!raw.open()){T.q.length=0;break}while(raw.buffered()>1<<20)await new Promise(r=>setTimeout(r,15));raw.send(T.q.shift())}}finally{T.busy=false}};
 raw.onmessage=s=>{let o;try{o=JSON.parse(s)}catch(e){return}
  if(o.t==='_c'){const P=T.parts[o.id]||(T.parts[o.id]={n:o.n,got:0,a:[]});P.a[o.k]=o.s;P.got++;if(api&&api.onProgress&&P.n>4)api.onProgress(P.got/P.n);if(P.got===P.n){delete T.parts[o.id];try{o=JSON.parse(P.a.join(''))}catch(e){return}}else return}
  if(T.onmsg)T.onmsg(o)};
 raw.onclose=()=>{if(T.onclose)T.onclose()};return T}

// direct RTCPeerConnections with signalling over a BroadcastChannel: for testing several windows on one computer (?coop=local)
function localPeer(code,isHost,onConn){const bc=new BroadcastChannel('pixlz-sig-'+code),pcs=new Map(),me=isHost?'host':Math.random().toString(36).slice(2,10);
 const mk=gid=>{const pc=new RTCPeerConnection({iceServers:[]});let dc=null;const raw={pc,send:s=>dc.send(s),buffered:()=>dc?dc.bufferedAmount:0,open:()=>dc&&dc.readyState==='open',onmessage:null,onclose:null,close:()=>{try{pc.close()}catch(e){}pcs.delete(gid)}};
  const hook=d=>{dc=d;d.onopen=()=>onConn(raw);d.onmessage=e=>raw.onmessage&&raw.onmessage(e.data);d.onclose=()=>raw.onclose&&raw.onclose()};
  pc.onicecandidate=e=>{if(e.candidate)bc.postMessage({k:'ice',from:me,to:isHost?gid:'host',c:e.candidate.toJSON()})};pcs.set(gid,{pc,hook});return{pc,hook}};
 bc.onmessage=async e=>{const m=e.data;if(m.from===me||(m.to&&m.to!==me))return;
  if(m.k==='hello'&&isHost){const{pc,hook}=mk(m.from);const d=pc.createDataChannel('g',{ordered:true});hook(d);const of=await pc.createOffer();await pc.setLocalDescription(of);bc.postMessage({k:'offer',from:me,to:m.from,sdp:pc.localDescription.toJSON()})}
  else if(m.k==='offer'&&!isHost){const{pc}=pcs.get('host');await pc.setRemoteDescription(m.sdp);const an=await pc.createAnswer();await pc.setLocalDescription(an);bc.postMessage({k:'answer',from:me,to:'host',sdp:pc.localDescription.toJSON()})}
  else if(m.k==='answer'&&isHost){const q=pcs.get(m.from);if(q)await q.pc.setRemoteDescription(m.sdp)}
  else if(m.k==='ice'){const q=pcs.get(isHost?m.from:'host');if(q)try{await q.pc.addIceCandidate(m.c)}catch(e){}}};
 if(!isHost){const{pc,hook}=mk('host');pc.ondatachannel=e=>hook(e.channel);bc.postMessage({k:'hello',from:me})}
 return {close:()=>{for(const q of pcs.values())try{q.pc.close()}catch(e){}bc.close()}}}

// PeerJS: a free public broker introduces the two browsers, then they talk directly
let peerLib=null;
function loadPeerJS(){if(window.Peer)return Promise.resolve(window.Peer);if(peerLib)return peerLib;
 peerLib=new Promise((res,rej)=>{const s=document.createElement('script');s.src=PEERJS;s.onload=()=>window.Peer?res(window.Peer):rej(new Error('PeerJS missing'));s.onerror=()=>rej(new Error('blocked'));document.head.appendChild(s)});return peerLib}
function peerRaw(c){const raw={get pc(){return c.peerConnection},send:s=>c.send(s),buffered:()=>c.dataChannel?c.dataChannel.bufferedAmount:0,open:()=>c.open,onmessage:null,onclose:null,close:()=>{try{c.close()}catch(e){}}};
 c.on('data',d=>raw.onmessage&&raw.onmessage(typeof d==='string'?d:JSON.stringify(d)));c.on('close',()=>raw.onclose&&raw.onclose());c.on('error',()=>raw.onclose&&raw.onclose());return raw}
const local=()=>/[?&]coop=local/.test(location.search);
function canNet(){return typeof RTCPeerConnection!=='undefined'&&!/(^|\.)claudeusercontent\.com$|(^|\.)claude\.ai$/.test(location.hostname)}
let peer=null,lp=null;
function closeAll(){try{if(NET.conn)NET.conn.raw.close()}catch(e){}for(const P of NET.peers)try{P.T.raw.close()}catch(e){}NET.peers=[];NET.locks.clear();try{if(peer)peer.destroy()}catch(e){}try{if(lp)lp.close()}catch(e){}peer=null;lp=null;NET.conn=null}
const newCode=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s};
const NOT_HERE='Co-op needs the game opened from its own web address (GitHub Pages, itch.io or a local server). The Claude preview blocks the connection.';

// ---------------- hosting ----------------
export async function startHost(){if(NET.on)return;if(!canNet()){setStatus(NOT_HERE);return}
 NET.code=newCode();NET.host=true;NET.on=true;G.net=NET;setStatus('Preparing the world for co-op…');
 try{await baseline()}catch(e){console.error(e);stopNet();setStatus('Could not prepare the world for co-op');return}
 if(!NET.on)return;
 const accept=raw=>{if(NET.peers.length>=MAXP-1){raw.send(JSON.stringify({t:'full'}));setTimeout(()=>raw.close(),300);return}
  const T=wrap(raw),P={T,id:++NET.pid,name:'',hello:false,ready:false,ns:new WeakMap(),lastRx:Date.now(),at:Date.now(),ping:0,addr:local()?Promise.resolve(null):addrOf(raw.pc)};NET.peers.push(P);
  T.onmsg=o=>{P.lastRx=Date.now();hostMsg(o,P)};T.onclose=()=>dropPeer(P,'left');hostStatus()};
 NET.pid=0;if(local()){lp=localPeer(NET.code,true,accept);hostStatus();return}
 try{const Peer=await loadPeerJS();peer=new Peer(PREFIX+NET.code);
  peer.on('open',()=>hostStatus());
  peer.on('connection',c=>c.on('open',()=>accept(peerRaw(c))));
  peer.on('error',e=>{const t=e&&e.type;setStatus(t==='unavailable-id'?'That code is taken, try again':/network|server-error|socket/.test(t||'')?'Could not reach the matchmaking server. Check your connection, or host from a normal web address':'Connection problem: '+(t||'unknown'))})}
 catch(e){stopNet();setStatus(NOT_HERE)}}
export function stopNet(){closeAll();NET.roster=[];NET.q=[];NET.myChest=-1;NET.joined=false;NET.on=false;NET.host=false;NET.client=false;NET.code='';G.net=null;G.remotes=[];NET.base=null;setStatus('')}

function hostStatus(){const n=NET.peers.filter(P=>P.hello).length;setStatus(`Hosting · code ${NET.code} · ${n?`${n+1}/${MAXP} players`:'waiting for friends'}`)}
// a guest leaves (or is dropped): free what they held and tell the others
function dropPeer(P,why){const i=NET.peers.indexOf(P);if(i<0)return;NET.peers.splice(i,1);try{P.T.raw.close()}catch(e){}
 const ri=(G.remotes||[]).findIndex(r=>r.peer===P);if(ri>=0)G.remotes.splice(ri,1);
 let freed=false;for(const[i2,id]of NET.locks)if(id===P.id){NET.locks.delete(i2);freed=true}if(freed)sendLocks();
 for(const[k,m]of ghostById)if(k.startsWith(P.id+':')){ghostById.delete(k);const j=G.mobs.indexOf(m);if(j>=0)G.mobs.splice(j,1)}G.proj=G.proj.filter(q=>q.net!==P.id);
 if(P.hello){msg(`${P.name} ${why==='kicked'?'was removed from':why==='timeout'?'lost connection to':'left'} the world`,'#ffb070');if(api.saveSoon)api.saveSoon()}hostStatus()}
export function kick(id){const P=NET.peers.find(q=>q.id===id);if(!P)return;sendTo(P,{t:'kicked'});setTimeout(()=>dropPeer(P,'kicked'),250)}
// the address a guest connects from, when the browser can tell (not through a relay)
async function addrOf(pc){if(!pc||!pc.getStats)return null;for(let k=0;k<6;k++){try{const st=await pc.getStats();let pair=null;
  st.forEach(r=>{if(r.type==='transport'&&r.selectedCandidatePairId)pair=st.get(r.selectedCandidatePairId)});if(!pair)st.forEach(r=>{if(r.type==='candidate-pair'&&r.state==='succeeded'&&(r.selected||r.nominated))pair=r});
  if(pair){const c=st.get(pair.remoteCandidateId);if(!c||c.candidateType==='relay')return null;const a=c.address||c.ip||'';return a&&!/\.local$/.test(a)?a:null}}catch(e){return null}await new Promise(r=>setTimeout(r,250))}return null}
// one browser per player: the same device id (two tabs) or the same address (two browsers) can't join twice
function devId(){const t=local()&&location.search.match(/[?&]dev=(\w+)/);if(t)return t[1];// local testing: pretend to be another browser
 try{let d=localStorage.getItem('pixlz-dev');if(!d){d=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('pixlz-dev',d)}return d}catch(e){return''}}
function uniqName(n,P){const taken=new Set([(NET.myName||'Host').toLowerCase(),...NET.peers.filter(Q=>Q!==P&&Q.hello).map(Q=>Q.name.toLowerCase())]);if(!taken.has(n.toLowerCase()))return n;for(let k=2;;k++){const m=n.slice(0,17)+' '+k;if(!taken.has(m.toLowerCase()))return m}}
// chests: one player at a time may have a chest open, so two people can't take the same items
function sendLocks(){send({t:'locks',a:[...NET.locks]})}
G.chestLocked=i=>{const id=NET.locks.get(i);return NET.on&&id!==undefined&&id!==(NET.host?0:NET.myId)};
G.chestGate=(x,y)=>{if(!live())return true;const i=y*G.world.w+x;
 if(NET.host){if(G.chestLocked(i)){msg(`${nameOf(NET.locks.get(i))} is using this chest`,'#ffb070');return false}NET.locks.set(i,0);sendLocks();return true}
 if(NET.granted===i)return true;if(G.chestLocked(i)){msg(`${nameOf(NET.locks.get(i))} is using this chest`,'#ffb070');return false}
 if(NET.asking!==i||G.tick-NET.askT>60){NET.asking=i;NET.askT=G.tick;send({t:'copen',i})}return false};
function nameOf(id){if(id===0)return NET.host?(NET.myName||'Host'):((G.remotes||[]).find(r=>r.id===0)||{}).name||'The host';const r=(G.remotes||[]).find(q=>q.id===id);return r&&r.name||'Someone'}
// a chest changed outside the open-chest window (crafting from nearby chests): everyone gets the new contents
G.netChestTouched=i=>{if(!live())return;const c=G.world.chests.get(i);if(c)send({t:'chest',i,slots:c})};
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
function welcome(P){const W=G.world,B0=NET.base;
 return{t:'welcome',you:P.id,locks:[...NET.locks],seed:W.seed,w:W.w,h:W.h,size:G.size,name:'Host',fg:encLayer(W.fg,B0.fg),bg:encLayer(W.bg,B0.bg),lq:encLayer(W.lq,B0.lq),
  meta:{chests:[...W.chests.entries()],crops:[...W.crops.entries()],saplings:[...W.saplings.entries()],age:W.age,ruins:W.ruins,wrecks:W.wrecks,castles:W.castles,warps:W.warps||[],cursed:[...W.cursed],spawn:W.spawn},
  time:G.time,weather:api.weatherState(),host:pstate(G.player)}}
export function applyWelcome(world,o){decLayer(o.fg,world.fg);decLayer(o.bg,world.bg);decLayer(o.lq,world.lq);const m=o.meta;
 world.chests=new Map(m.chests);world.crops=new Map(m.crops);world.saplings=new Map(m.saplings);world.age=m.age;world.ruins=m.ruins;world.wrecks=m.wrecks;world.castles=m.castles;world.warps=m.warps;world.cursed=new Set(m.cursed);world.spawn=m.spawn;world.computeSky()}

// ---------------- joining ----------------
export async function startJoin(code,name){NET.dev=devId();if(NET.on)return;if(!canNet()){setStatus(NOT_HERE);return}code=(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length<4){setStatus('Type the code your friend sees');return}
 NET.code=code;NET.client=true;NET.on=true;NET.myName=name||'Friend';G.net=NET;setStatus('Connecting…');
 const go=raw=>{const T=wrap(raw);NET.conn=T;T.onmsg=o=>{NET.lastRx=Date.now();clientMsg(o)};T.onclose=()=>{if(NET.conn===T){NET.conn=null;api.onHostLost()}};send({t:'hello',name:NET.myName,dev:NET.dev});NET.lastRx=Date.now();setStatus('Connected. Downloading the world…')};
 if(local()){lp=localPeer(code,false,go);return}
 try{const Peer=await loadPeerJS();peer=new Peer();peer.on('open',()=>{const c=peer.connect(PREFIX+code,{reliable:true,serialization:'raw'});c.on('open',()=>go(peerRaw(c)))});
  peer.on('error',e=>{setStatus(e&&e.type==='peer-unavailable'?'No world is hosted with that code':'Connection problem: '+(e&&e.type||'unknown'));stopNet()})}
 catch(e){stopNet();setStatus(NOT_HERE)}}

// ---------------- what each side sends ----------------
const pstate=p=>({nm:NET.host?(NET.myName||'Host'):(NET.myName||'Friend'),sh:p.shirt||null,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,vx:+p.vx.toFixed(2),vy:+p.vy.toFixed(2),face:p.face,walk:+(p.walk||0).toFixed(2),ground:p.ground?1:0,crawl:p.crawl?1:0,climb:p.climb?1:0,
 useT:p.useT|0,useDur:p.useDur|0,bl:p.blocking?1:0,ba:+(p.blockA||0).toFixed(2),dead:p.dead?1:0,inv0:p.inv0|0,held:p.inv[p.sel]?p.inv[p.sel].k:null,armor:p.armor.map(a=>a?a.k:null),chute:p.chute?1:0,ride:p.riding?1:0,hp:p.hp,mh:p.maxHp,aim:G.mouseW?+Math.atan2(G.mouseW.y-(p.y+13),G.mouseW.x-(p.x+p.w/2)).toFixed(3):null,
 gun:p.gun&&p.gun.mode==='reload'?[p.gun.t,p.gun.T]:null,rc:p.recoilT|0,mi:p.mine&&p.mine.p>0?[p.mine.x,p.mine.y,+p.mine.p.toFixed(2)]:null,
 fi:p.fishing?[Math.round(p.fishing.x),Math.round(p.fishing.y),+(p.fishing.bob||0).toFixed(1),p.fishing.st]:null,gr:p.grap?[Math.round(p.grap.tx),Math.round(p.grap.ty),p.grap.st]:null,bu:p.burn>0?1:0});
function remoteFrom(s,id,name,P){if(!s||typeof s.x!=='number'||typeof s.y!=='number')return null;G.remotes=G.remotes||[];let r=G.remotes.find(q=>q.id===id);if(!r){r={remote:1,id,peer:P||null,name,w:12,h:40,x:s.x,y:s.y,so:0,inv:[null],sel:0,armor:[null,null,null,null],mine:{x:-1,y:-1,p:0}};G.remotes.push(r)}r.last=s;
 r.shirt=typeof s.sh==='string'&&/^#[0-9a-f]{6}$/i.test(s.sh)?s.sh:null;if(typeof s.nm==='string'&&s.nm.trim())name=s.nm.trim().slice(0,20);r.tx=s.x;r.ty=s.y;r.vx=s.vx;r.vy=s.vy;r.face=s.face;r.walk=s.walk;r.ground=!!s.ground;r.crawl=!!s.crawl;r.climb=!!s.climb;r.useT=s.useT;r.useDur=s.useDur||1;r.blocking=!!s.bl;r.blockA=s.ba;r.dead=!!s.dead;r.inv0=s.inv0;r.hp=s.hp;r.maxHp=s.mh||100;
 r.inv[0]=s.held&&IT[s.held]?{k:s.held,n:1}:null;r.armor=(Array.isArray(s.armor)?s.armor:[]).map(k=>k&&IT[k]?{k,n:1}:null);r.chute=s.chute?{t:20}:null;r.name=name;r.aim=s.aim;r.gun=s.gun?{mode:'reload',t:s.gun[0],T:s.gun[1]}:null;r.recoilT=s.rc||0;r.mi=s.mi;r.fishing=s.fi?{x:s.fi[0],y:s.fi[1],bob:s.fi[2],st:s.fi[3]}:null;r.grap=s.gr?{tx:s.gr[0],ty:s.gr[1],st:s.gr[2]}:null;r.burn=s.bu?1:0;if(r.x==null||Math.hypot(r.x-s.x,r.y-s.y)>200){r.x=s.x;r.y=s.y}return r}
const MOBSKIP=new Set(['d','home','swingHit','hit','owner','target','path','hook','line']);
function mobPack(m){const o={};for(const k in m){if(MOBSKIP.has(k)||k[0]==='_')continue;const v=m[k];const t=typeof v;if(t==='number')o[k]=Math.round(v*100)/100;else if(t==='string'||t==='boolean')o[k]=v}return o}
// the host sends each creature in full once, then only what changed (position always), to keep the friend's connection light
const NOISY=new Set(['t','walk','ph','flap','wing','fl']);
function mobDelta(m,P){const full=mobPack(m),rec=P.ns.get(m),last=rec&&rec.s;if(!last||G.tick-rec.t>180){P.ns.set(m,{s:full,t:G.tick});return full}
 const o={nid:full.nid,type:full.type,x:Math.round(full.x*10)/10,y:Math.round(full.y*10)/10};for(const k in full){if(k==='x'||k==='y'||NOISY.has(k))continue;if(last[k]!==full[k])o[k]=full[k]}
 for(const k in last)if(!(k in full)&&!NOISY.has(k))o[k]=null;rec.s=full;return o}
function projPack(q){const o={};for(const k in q){const v=q[k],t=typeof v;if(t==='number')o[k]=Math.round(v*100)/100;else if(t==='string'||t==='boolean')o[k]=v}return o}
function lqRegion(cx,cy){const W=G.world,w=110,h=76,x0=Math.max(0,Math.min(W.w-w,Math.floor(cx-w/2))),y0=Math.max(0,Math.min(W.h-h,Math.floor(cy-h/2)));const r=[];
 for(let y=y0;y<y0+h;y++){const row=y*W.w;let v=W.lq[row+x0],c=0;for(let x=x0;x<x0+w;x++){const u=W.lq[row+x];if(u===v)c++;else{r.push(v,c);v=u;c=1}}r.push(v,c)}return{x0,y0,w,h,r}}

// cells changed this tick, on whichever side changed them
const dirty=new Set();let applying=false;
export function noteCell(i){if(!applying&&live())dirty.add(i)}
export function noteLq(i){if(NET.client&&live())send({t:'lqset',i,v:G.world.lq[i]})}
function flushCells(){if(!dirty.size)return;const W=G.world,a=[];for(const i of dirty)a.push(i,W.fg[i],W.bg[i]);dirty.clear();send({t:'cells',a})}
function applyCells(a){const W=G.world,n0=G.parts.length,p=G.player;applying=true;G._netApply=true;let snd=0;try{for(let k=0;k<a.length;k+=3){const i=a[k],x=i%W.w,y=(i/W.w)|0,f=a[k+1],b=a[k+2];
  if(W.bg[i]!==b)W.setWall(x,y,b);if(W.fg[i]!==f){if(!snd&&Math.abs(x*TS-p.x)<26*TS&&Math.abs(y*TS-p.y)<18*TS)snd=f?2:1;W.set(x,y,f);if(B[f]&&B[f].chest&&!W.chests.has(i))W.chests.set(i,new Array(20).fill(null));if(NET.host&&B[f]&&B[f].urn===2)urnLit(x,y)}}}finally{applying=false;G._netApply=false;G.parts.length=Math.min(G.parts.length,n0)}if(snd)sfx(snd===2?'place':'break',1)}
// the open chest's contents go out the moment they change, and once more as it closes, then its lock is let go
let lastChest='',lastChestI=-1;
function chestSync(){const c=G.openChest,W=G.world,i=c?c.y*W.w+c.x:-1;
 if(lastChestI>=0&&i!==lastChestI){const old=W.chests.get(lastChestI);if(old)send({t:'chest',i:lastChestI,slots:old});
  if(NET.host){if(NET.locks.get(lastChestI)===0){NET.locks.delete(lastChestI);sendLocks()}}else{send({t:'cclose',i:lastChestI});if(NET.granted===lastChestI)NET.granted=-1;if(api.saveSoon)api.saveSoon()}lastChestI=-1}
 // granted but never shown (closed again at once): still let it go
 if(NET.client&&NET.granted>=0&&NET.granted!==i&&NET.granted!==lastChestI){send({t:'cclose',i:NET.granted});NET.granted=-1}
 if(i<0)return;const s=JSON.stringify(c.slots);if(i===lastChestI&&s===lastChest)return;
 if(i===lastChestI)send({t:'chest',i,slots:c.slots});lastChestI=i;lastChest=s}
function applyChest(i,slots){const W=G.world,cur=W.chests.get(i);if(cur){for(let k=0;k<cur.length;k++)cur[k]=slots[k]||null}else W.chests.set(i,slots);
 const c=G.openChest;if(c&&c.y*W.w+c.x===i){lastChest=JSON.stringify(c.slots);if(api.refreshUI)api.refreshUI()}}

// a player who switches away from the game lets go of the chest they had open
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.openChest&&live()){G.openChest=null;chestSync();if(api&&api.refreshUI)api.refreshUI()}});
// ---------------- the host's side ----------------
async function hello(o,P){const nm=String(o.name||'Friend').trim().slice(0,20)||'Friend';P.dev=typeof o.dev==='string'?o.dev.slice(0,40):'';P.ip=await P.addr;if(!NET.peers.includes(P))return;
 const twin=NET.peers.find(Q=>Q!==P&&Q.hello&&((P.dev&&Q.dev===P.dev)||(P.ip&&Q.ip===P.ip)));
 if(twin){P.T.send({t:'dupe'});setTimeout(()=>{const k=NET.peers.indexOf(P);if(k>=0)NET.peers.splice(k,1);try{P.T.raw.close()}catch(e){}},300);return}
 P.name=uniqName(nm,P);P.hello=true;P.lastRx=Date.now();sendTo(P,welcome(P));hostStatus();msg(`${P.name} joined your world`,'#9fe0ff');others(P,{t:'chat',s:`${P.name} joined the world`,sys:1})}
function hostMsg(o,P){const T=o.t;
 if(T==='hello'){if(!P.hello)hello(o,P);return}
 if(!P.hello)return;
 if(T==='hb2'){P.ping=Math.max(0,Date.now()-(+o.ts||0));return}
 if(T==='ready'){P.ready=true;return}
 if(T==='st'){const r=remoteFrom(o.p,P.id,P.name,P);if(r)P.r=r;if(o.proj)syncProj(o.proj,P);syncGhosts(o.lm||[],P)}
 else if(T==='claim'){const i=G.mobs.findIndex(m=>m.nid===o.id&&!m.ghost);if(i>=0)G.mobs.splice(i,1)}
 else if(T==='fx'){addFx(o.a);others(P,{t:'fx',a:o.a})}
 else if(T==='cells'){applyCells(o.a);others(P,{t:'cells',a:o.a})}
 else if(T==='chest'){const W=G.world,cur=W.chests.get(o.i),id=NET.locks.get(o.i);if(!Array.isArray(o.slots)||!B[W.get(o.i%W.w,(o.i/W.w)|0)].chest)return;
  // only the player who has the chest open (or anyone, while nobody does) may change it
  if(id!==undefined&&id!==P.id){if(cur)sendTo(P,{t:'chest',i:o.i,slots:cur});return}
  const slots=o.slots.slice(0,20).map(s=>s&&IT[s.k]&&s.n>0?s:null);applyChest(o.i,slots);others(P,{t:'chest',i:o.i,slots});if(api.saveSoon)api.saveSoon()}
 else if(T==='copen'){const W=G.world,i=o.i,id=NET.locks.get(i);if(typeof i!=='number'||!B[W.get(i%W.w,(i/W.w)|0)].chest)return;
  if(id!==undefined&&id!==P.id){sendTo(P,{t:'cdeny',i,by:nameOf(id)});return}NET.locks.set(i,P.id);sendLocks();sendTo(P,{t:'cok',i,slots:W.chests.get(i)||null})}
 else if(T==='cclose'){if(NET.locks.get(o.i)===P.id){NET.locks.delete(o.i);sendLocks()}}
 else if(T==='lqset'){const W=G.world;W.lq[o.i]=o.v;W.wake(o.i%W.w,(o.i/W.w)|0)}
 else if(T==='hit'){const m=G.mobs.find(q=>q.nid===o.id&&!q.ghost);if(m){G.hitKind=o.kind||null;hurtMob(m,o.dmg,o.kb);G.hitKind=null}}
 else if(T==='drop'){if(IT[o.k]&&o.n>0){const d={x:o.x,y:o.y,w:8,h:8,vx:o.vx||0,vy:o.vy||0,k:o.k,n:Math.min(o.n|0,9999),age:0};const ex=cleanEx(o.ex);if(ex)d.ex=ex;G.drops.push(d)}}
 else if(T==='pick'){const i=G.drops.findIndex(d=>d.nid===o.id);if(i>=0){const d=G.drops[i];G.drops.splice(i,1);sendTo(P,{t:'give',k:d.k,n:d.n,ex:d.ex||null});if(api.saveSoon)api.saveSoon()}}
 // a guest catches a creature (bucket, jar): only the first to ask gets it
 else if(T==='take'){const m=G.mobs.find(q=>q.nid===o.id&&!q.ghost&&!q.dead);if(m)m.dead=1;sendTo(P,{t:'took',id:o.id,ok:m?1:0});if(m&&api.saveSoon)api.saveSoon()}
 else if(T==='tp'){if(o.who===0)tpMe(o);else{const Q=NET.peers.find(q=>q.id===o.who);if(Q)sendTo(Q,{t:'tp',x:o.x,y:o.y,by:o.by})}}
 else if(T==='trauma'){if(G.traumatized&&!G.player.dead)G.traumatized();others(P,{t:'trauma'})}
 else if(T==='fishput'){if(typeof o.x==='number'&&typeof o.y==='number')putFish(o)}
 else if(T==='fuel'){hostFuel(o)}
 else if(T==='ignite'){if(typeof o.x==='number'&&typeof o.y==='number')igniteHost(o.x,o.y)}
 else if(T==='chat'){const s2=String(o.s).slice(0,120);msg(`${P.name}: ${s2}`,'#cfe8ff');others(P,{t:'chat',s:s2,by:P.name})}}
// /tp: the other player moves you to them, or you to someone
function tpMe(o){if(!o)return;const p=G.player;if(typeof o.x!=='number'||typeof o.y!=='number'||p.dead)return;p.x=o.x;p.y=o.y;p.vx=p.vy=0;p.fallStart=p.y;p.grap=null;p.trapped=null;sfx('essence');msg(o.by?`${o.by} teleported you`:'Teleported','#cfe8ff')}
// move player `who` (0 = host, or a guest's id) to x,y
export function netTp(x,y,by,who){if(NET.host){const Q=NET.peers.find(q=>q.id===who);if(Q)sendTo(Q,{t:'tp',x,y,by})}else send({t:'tp',x,y,by,who})}
export function players(){const me={id:NET.host?0:NET.myId,name:myNetName(),me:1,x:G.player.x,y:G.player.y,hp:G.player.hp,shirt:G.player.shirt};return[me,...(G.remotes||[]).map(r=>({id:r.id,name:r.name,x:r.x,y:r.y,hp:r.hp,mh:r.maxHp,shirt:r.shirt,dead:r.dead}))]}
export function pingOf(id){if(NET.host){const P=NET.peers.find(q=>q.id===id);return P?P.ping:0}const e=NET.roster.find(q=>q.id===id);return e?e.ping:0}
// the host plays creatures' calls; the friend hears the ones near them
G.netSound=(n,x,y)=>{if(!NET.host)return;for(const r of G.remotes||[])if(Math.hypot(r.x-x,r.y-y)<30*TS)sendTo(r.peer,{t:'snd',n,x:Math.round(x),y:Math.round(y)})};
export function myNetName(){return NET.host?(NET.myName||'Host'):(NET.myName||'Friend')}
// which player a mob pays attention to: the nearer living one
G.pickTarget=m=>{const R=G.remotes;if(!NET.host||!R||!R.length)return null;
 // a tamed pet follows whoever tamed it
 if(m.tame&&m.owner){if(m.owner==='host')return null;const o=R.find(r=>r.name===m.owner)||(m.owner==='friend'?R[0]:null);return o&&!o.dead?o:null}
 const p=G.player,mx=m.x+m.w/2,my=m.y+m.h/2;let best=p.dead?1e9:Math.hypot(p.x+6-mx,p.y+20-my),who=null;
 for(const r of R){if(r.dead)continue;const d=Math.hypot(r.x+6-mx,r.y+20-my);if(d<best){best=d;who=r}}return who};
// a mob or projectile hitting the friend: they take the damage on their own screen
G.netHurt=(d,from,r)=>{r=r||G._tgt;if(!r||!r.peer)return;// a friend is briefly unhurtable after a hit, like the host: don't flood them with hits they'd ignore
 if(r.inv0>0||G.tick-(r._hurtT||-99)<24)return;r._hurtT=G.tick;sendTo(r.peer,{t:'hurt',d,f:from&&from.x!=null?{x:from.x,y:from.y,w:from.w||0,h:from.h||0}:null})};
G.netProjHit=q=>{if(!NET.host)return false;for(const r of G.remotes||[]){if(r.dead)continue;if(q.x>r.x&&q.x<r.x+r.w&&q.y>r.y&&q.y<r.y+r.h){if(!r.inv0)G.netHurt(q.dmg,q,r);return true}}return false};

// ---------------- the friend's side ----------------
// until the world is built, what the host sends waits in a queue (a block broken mid-download still arrives)
const EARLY=new Set(['welcome','full','dupe','kicked','hb']);
function clientMsg(o){const T=o.t;if(!NET.joined&&!EARLY.has(T)){(NET.q=NET.q||[]).push(o);return}
 if(T==='welcome'){NET.myId=o.you|0;NET.locks=new Map(o.locks||[]);setStatus('Building the world…');Promise.resolve(api.joinWorld(o)).then(()=>{setStatus(`Co-op · in ${o.host&&o.host.nm||'Host'}'s world`);NET.joined=true;NET.lastRx=Date.now();const q=NET.q||[];NET.q=[];for(const m of q)try{clientMsg(m)}catch(e){console.error(e)}send({t:'ready'})})}
 else if(T==='full'){stopNet();setStatus(`That world is full (${MAXP} players)`)}
 else if(T==='dupe'){stopNet();setStatus('You are already in this world from another tab or browser on this connection')}
 else if(T==='kicked'){NET.conn=null;api.onHostLost('The host removed you from the world. Returning to the title…')}
 else if(T==='hb'){send({t:'hb2',ts:o.ts})}
 else if(T==='roster'){NET.roster=Array.isArray(o.a)?o.a:[]}
 else if(T==='locks'){NET.locks=new Map(o.a||[])}
 else if(T==='fuels'){fuelApply(o.a)}
 else if(T==='cok'){NET.asking=-1;NET.granted=o.i;if(Array.isArray(o.slots))applyChest(o.i,o.slots);if(api.openChest)api.openChest(o.i%G.world.w,(o.i/G.world.w)|0);chestSync()}
 else if(T==='cdeny'){NET.asking=-1;msg(`${o.by||'Someone'} is using this chest`,'#ffb070')}
 else if(T==='took'){const f=G.pendTake&&G.pendTake[o.id];if(f){delete G.pendTake[o.id];if(o.ok)f()}}
 else if(T==='st'){const keep=new Set([0]);remoteFrom(o.p,0,'Host');for(const[id,s]of o.ps||[]){if(id===NET.myId)continue;const r=remoteFrom(s,id,'Friend');if(r)keep.add(id)}G.remotes=(G.remotes||[]).filter(r=>keep.has(r.id));if(o.mobs)syncMobs(o.mobs);if(o.proj)syncProj(o.proj)}
 else if(T==='cells')applyCells(o.a);
 else if(T==='lq')applyLq(o);
 else if(T==='chest')applyChest(o.i,o.slots);
 else if(T==='hurt'){G._tgt=null;hurtPlayer(o.d,o.f)}
 else if(T==='give'){const p=G.player,ex=cleanEx(o.ex),left=addItem(p,o.k,o.n,ex);if(left<o.n)sfx('pickup');if(left>0)send({t:'drop',k:o.k,n:left,ex,x:p.x,y:p.y,vx:0,vy:-1});if(api.saveSoon)api.saveSoon()}
 else if(T==='drops')syncDrops(o.a);
 else if(T==='env'){G.time=o.time;if(o.w&&api.loadWeather)api.loadWeather(o.w)}
 else if(T==='fx')addFx(o.a);
 else if(T==='fires')firesApply(o.a||[]);
 else if(T==='snatch'){const p=G.player,s=p.inv[p.sel];if(s&&s.k===o.k){s.n--;if(!s.n)p.inv[p.sel]=null;if(api.saveSoon)api.saveSoon();msg(`A seagull snatched your ${(IT[o.k]&&IT[o.k].n||'snack').toLowerCase()}!`,'#ffd070')}}
 else if(T==='trauma'){if(G.traumatized&&!G.player.dead)G.traumatized()}
 else if(T==='snd'){if(typeof o.n==='string'&&/^[a-z]{2,12}$/.test(o.n))hearAt(o.n,+o.x||0,+o.y||0)}
 else if(T==='tp')tpMe(o);
 else if(T==='trap'){const m=G.mobs.find(q=>q.nid===o.id);if(m&&!G.player.dead){G.player.trapped=m;msg('A Trap Jaw snaps shut on your feet! Cut your way out','#ffb050')}}
 else if(T==='burn'){if(G.ugBurnMe)G.ugBurnMe()}
 else if(T==='chat')msg(o.sys?String(o.s).slice(0,120):`${String(o.by||nameOf(0)).slice(0,20)}: ${String(o.s).slice(0,120)}`,o.sys?'#9fe0ff':'#cfe8ff')}
function applyLq(o){const W=G.world;let k=0,v=0,c=0;for(let y=o.y0;y<o.y0+o.h;y++){const row=y*W.w;for(let x=o.x0;x<o.x0+o.w;x++){if(!c){v=o.r[k++];c=o.r[k++]}c--;const i=row+x;if(W.lq[i]!==v){W.lq[i]=v;W.markDirty(x,y)}}}}
const byId=new Map();
function syncMobs(list){const seen=new Set();
 for(const s of list){if(!MOB[s.type])continue;let m=byId.get(s.nid);if(!m||m.dead||!G.mobs.includes(m)){m=spawnMob(s.type,s.x,s.y);byId.set(s.nid,m)}
  const px=m.x,py=m.y;for(const k in s){if(s[k]===null)delete m[k];else m[k]=s[k]}m.netX=s.x;m.netY=s.y;m.x=px;m.y=py;if(Math.hypot(px-s.x,py-s.y)>64){m.x=s.x;m.y=s.y}seen.add(s.nid)}
 for(const[id,m]of byId)if(!seen.has(id)){byId.delete(id);const i=G.mobs.indexOf(m);if(i>=0)G.mobs.splice(i,1)}}
const dropById=new Map();
// extra stack data from another player: a few plain values only
function cleanEx(e){if(!e||typeof e!=='object')return null;let o=null,c=0;for(const f in e){if(f==='k'||f==='n'||++c>8)continue;const v=e[f];if(typeof v==='number'&&isFinite(v)||typeof v==='boolean'||typeof v==='string'&&v.length<40)(o=o||{})[f]=v}return o}
function syncDrops(a){const keep=G.drops.filter(d=>!d.net),seen=new Set();
 for(const[id,k,n,x,y,age,ex]of a){if(!IT[k])continue;let d=dropById.get(id);if(!d){d={net:1,nid:id,w:8,h:8,vx:0,vy:0};dropById.set(id,d)}d.k=k;d.n=n;d.ex=ex||undefined;d.x=x;d.y=y;d.age=age;seen.add(id);keep.push(d)}
 for(const id of dropById.keys())if(!seen.has(id))dropById.delete(id);G.drops=keep}
// particles: every effect made on one screen near the other player is copied to theirs
function packPart(q){const o={};for(const k in q){const v=q[k],t=typeof v;if(t==='number')o[k]=Math.round(v*100)/100;else if(t==='string'||t==='boolean')o[k]=v}o._s=1;return o}
function addFx(a){for(const q of a){q._s=1;G.parts.push(q)}if(G.parts.length>700)G.parts.splice(0,G.parts.length-700)}
function sendFx(){const R=55*TS;const fresh=G.parts.filter(q=>!q._s);for(const q of fresh)q._s=1;if(!fresh.length)return;
 if(NET.client){const r=(G.remotes||[]).find(q=>q.id===0);if(!r)return;const a=[];for(const q of fresh){if(q.wx||a.length>=90)continue;const x=q.swirl?q.cx:q.x,y=q.swirl?q.cy:q.y;if(Math.abs(x-r.x-6)<R&&Math.abs(y-r.y-20)<R)a.push(packPart(q))}if(a.length)send({t:'fx',a});return}
 for(const r of G.remotes||[]){if(!r.peer)continue;const a=[];for(const q of fresh){if(q.wx||a.length>=90)continue;const x=q.swirl?q.cx:q.x,y=q.swirl?q.cy:q.y;if(Math.abs(x-r.x-6)<R&&Math.abs(y-r.y-20)<R)a.push(packPart(q))}if(a.length)sendTo(r.peer,{t:'fx',a})}}
// the friend's own creatures (a fish they hooked) are shown on the host's screen but left alone there
const ghostById=new Map();
function syncGhosts(list,P){const seen=new Set();for(const s of list){if(!MOB[s.type])continue;const key=P.id+':'+s.nid;let m=ghostById.get(key);if(!m||!G.mobs.includes(m)){m=spawnMob(s.type,s.x,s.y);ghostById.set(key,m)}Object.assign(m,s);m.ghost=1;m.nid=-1;seen.add(key)}
 for(const[id,m]of ghostById)if(id.startsWith(P.id+':')&&!seen.has(id)){ghostById.delete(id);const i=G.mobs.indexOf(m);if(i>=0)G.mobs.splice(i,1)}}
// a fish the friend is about to hook becomes theirs
G.netClaim=m=>{if(!NET.client||m.netX==null)return;send({t:'claim',id:m.nid});byId.delete(m.nid);delete m.netX;delete m.netY};
function syncProj(list,P){const tag=P?P.id:1;G.proj=G.proj.filter(q=>q.net!==tag);for(const s of list){s.net=tag;G.proj.push(s)}}
export function clientMobStep(){for(const m of G.mobs){if(m.netX==null)continue;m.x+=(m.netX-m.x)*.45;m.y+=(m.netY-m.y)*.45;if(m.flash>0)m.flash--;m.t=(m.t||0)+1}}

// ---------------- every tick ----------------
export function netTick(){if(!NET.on)return;const now=Date.now();
 if(NET.host){for(const P of NET.peers.slice()){if(now-P.lastRx>(P.ready?9000:120000))dropPeer(P,'timeout')}}
 else if(NET.joined&&NET.conn&&now-NET.lastRx>15000){const c=NET.conn;NET.conn=null;try{c.raw.close()}catch(e){}api.onHostLost();return}
 if(!live())return;
 for(const r of G.remotes||[]){if(r.tx!=null){r.x+=(r.tx-r.x)*.45;r.y+=(r.ty-r.y)*.45}if(r.useT>0)r.useT--}
 flushCells();sendFx();chestSync();
 if(NET.client){for(let i=G.drops.length-1;i>=0;i--){const d=G.drops[i];if(!d.pend)continue;send({t:'drop',k:d.k,n:d.n,ex:d.ex||null,x:Math.round(d.x),y:Math.round(d.y),vx:+d.vx.toFixed(2),vy:+d.vy.toFixed(2)});G.drops.splice(i,1);if(api.saveSoon)api.saveSoon()}
  if(G.tick%3===0){const o={t:'st',p:pstate(G.player)},h=(G.remotes||[]).find(q=>q.id===0);
   if(h){const cx=h.x+6,cy=h.y+20,R=70*TS;o.proj=G.proj.filter(q=>!q.net&&Math.abs(q.x-cx)<R&&Math.abs(q.y-cy)<R).map(projPack);
    o.lm=G.mobs.filter(m=>m.netX==null&&!m.dead&&Math.abs(m.x-cx)<R).map(m=>{if(!m.nid)m.nid=NET.mid=(NET.mid||0)+1;return mobPack(m)})}send(o)}return}
 // the host: each guest gets the world around them
 if(G.tick%60===0){for(const P of NET.peers)sendTo(P,{t:'hb',ts:now})}
 if(G.tick%120===60)send({t:'roster',a:[{id:0,nm:NET.myName||'Host',ping:0},...NET.peers.filter(P=>P.hello).map(P=>({id:P.id,nm:P.name,ping:P.ping}))]});
 const me=pstate(G.player);
 for(const P of NET.peers){const r=P.r;if(!P.hello||!P.ready||!r)continue;const cx=r.x+6,cy=r.y+20,R=70*TS;
  if(G.tick%3===0){const o={t:'st',p:me,ps:NET.peers.filter(Q=>Q!==P&&Q.r&&Q.r.last).map(Q=>[Q.id,Q.r.last])};
   o.proj=G.proj.filter(q=>q.net!==P.id&&Math.abs(q.x-cx)<R&&Math.abs(q.y-cy)<R).map(projPack);
   o.mobs=[];for(const m of G.mobs){if(m.dead||m.ghost)continue;if(Math.abs(m.x-cx)>R||Math.abs(m.y-cy)>R){P.ns.delete(m);continue}if(!m.nid)m.nid=NET.mid=(NET.mid||0)+1;o.mobs.push(mobDelta(m,P))}
   sendTo(P,o)}
  if(G.tick%6===0){const q=lqRegion(r.x/TS,r.y/TS),key=q.x0+','+q.y0+':'+q.r.join(',');if(key!==P.lqLast||G.tick%120===0){P.lqLast=key;sendTo(P,Object.assign({t:'lq'},q))}}
  if(G.tick%5===0){const R2=60*TS,a=[];for(const d of G.drops){if(Math.abs(d.x-cx)>R2||Math.abs(d.y-cy)>R2)continue;if(!d.nid)d.nid=NET.did=(NET.did||0)+1;a.push([d.nid,d.k,d.n,Math.round(d.x),Math.round(d.y),Math.min(d.age,999),d.ex||0])}sendTo(P,{t:'drops',a})}
  if(G.tick%60===30)sendTo(P,{t:'fuels',a:fuelPack(r.x/TS,r.y/TS)});
  if(G.tick%10===5&&(G.fires.size||P.fireN)){const a=firesPack(r.x/TS,r.y/TS);if(a.length||P.fireN)sendTo(P,{t:'fires',a});P.fireN=a.length}}
 if(G.tick%120===0)send({t:'env',time:G.time,w:api.weatherState()})}
// the host also lets creatures turn up around each friend
export function hostSpawnAround(fn){if(!NET.host)return;const p=G.player;for(const r of G.remotes||[]){if(r.dead)continue;G.player=r;r.p_dead=0;try{fn()}finally{G.player=p}}}
