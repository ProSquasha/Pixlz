// Pixlz — generative lo-fi soundtrack + sound effects (Web Audio, no samples)
let MOB=false,ctx=null,master,musicBus,musicLP,sfxBus,revIn,noiseBuf,crackleGain,comp;
const vol={music:.6,sfx:.7};
try{const v=JSON.parse(localStorage.getItem('pixlz-vol')||'null');if(v){vol.music=v.music;vol.sfx=v.sfx}}catch(e){}
export const getVol=()=>({...vol});
export function setVol(m,s){vol.music=m;vol.sfx=s;try{localStorage.setItem('pixlz-vol',JSON.stringify(vol))}catch(e){}if(ctx){musicBus.gain.setTargetAtTime(m*.55,ctx.currentTime,.1);sfxBus.gain.setTargetAtTime(s,ctx.currentTime,.1)}}
const mtof=m=>440*Math.pow(2,(m-69)/12);
const CH={M:[0,4,7],m:[0,3,7],M7:[0,4,7,11],m7:[0,3,7,10],'7':[0,4,7,10],M9:[0,4,7,11,14],m9:[0,3,7,10,14],add9:[0,4,7,14],madd9:[0,3,7,14],sus2:[0,2,7,14],sus4:[0,5,7,10]};
const SC={maj:[0,2,4,5,7,9,11],min:[0,2,3,5,7,8,10],dor:[0,2,3,5,7,9,10],lyd:[0,2,4,6,7,9,11],pent:[0,2,4,7,9],mpent:[0,3,5,7,10],hij:[0,1,4,5,7,8,10],phr:[0,1,3,5,7,8,10],hm:[0,2,3,5,7,8,11]};
// ---- track definitions ----
const TRACKS={
 day_a:{name:'Meadow Light',bpm:80,root:53,scale:'maj',prog:[[0,'M9'],[4,'m7'],[-3,'m9'],[5,'M7']],cb:1,swing:.16,pad:.05,keys:.17,comp:[0,7,10],bass:.2,bassPat:[0,10],mel:.12,melInst:'keys',melDen:.55,drums:{k:'x.........x.....',s:'....x.......x...',h:'x.x.x.x.x.xxx.x.'},dv:.55,lp:6200,rev:.22,crackle:1},
 day_b:{name:'Sunbeam Steps',bpm:86,root:48,scale:'maj',prog:[[0,'M7'],[-3,'m9'],[5,'M7'],[7,'7']],cb:1,swing:.14,pad:.06,keys:.15,comp:[0,6,12],bass:.22,bassPat:[0,6,10],mel:.13,melInst:'pluck',melDen:.6,drums:{k:'x......x..x.....',s:'....x.......x..x',h:'x.x.x.x.x.x.x.x.'},dv:.55,lp:6800,rev:.2,crackle:1},
 night_a:{name:'Moonwater',bpm:66,root:45,scale:'min',prog:[[0,'m9'],[-4,'M7'],[3,'M7'],[7,'m7']],cb:2,swing:.1,pad:.13,keys:.1,comp:[0],bass:.14,bassPat:[0],mel:.1,melInst:'bell',melDen:.3,drums:{k:'x...............',s:'........x.......',h:'..x...x...x...x.'},dv:.3,lp:3800,rev:.45,crackle:1},
 night_b:{name:'Fireflies',bpm:62,root:50,scale:'dor',prog:[[0,'m9'],[-4,'M7'],[5,'m9'],[7,'sus4']],cb:2,swing:.08,pad:.15,keys:.08,comp:[0,8],bass:.13,bassPat:[0],mel:.1,melInst:'bell',melDen:.25,drums:{h:'x.......x.......'},dv:.25,lp:3400,rev:.5,crackle:1},
 cave:{name:'Hollow Echoes',bpm:56,root:40,scale:'min',prog:[[0,'madd9'],[-4,'M7'],[5,'m9'],[7,'sus2']],cb:2,pad:.17,keys:0,bass:.11,bassPat:[0],drone:1,mel:.1,melInst:'pluck',melDen:.2,drums:{r:'......x.......x.'},dv:.2,lp:2600,rev:.65,crackle:.4,drip:1},
 water:{name:'Sunken Garden',bpm:70,root:51,scale:'lyd',prog:[[0,'M9'],[2,'add9'],[4,'m7'],[0,'M7']],cb:2,pad:.17,keys:.07,comp:[0],bass:.11,bassPat:[0,8],arp:.09,arpInst:'bell',arpRate:2,drums:{h:'x...x...x...x...'},dv:.18,lp:1500,rev:.65,crackle:0},
 // the Ocean: on the surface by biome, under the water by depth, and its own fights
 ocean_shallows:{name:'Coral Tides',bpm:92,root:55,scale:'lyd',prog:[[0,'M9'],[2,'add9'],[-3,'m9'],[5,'M7']],cb:1,swing:.12,pad:.07,keys:.1,comp:[0,6,10],bass:.18,bassPat:[0,6,10],arp:.1,arpInst:'bell',arpRate:2,mel:.1,melInst:'pluck',melDen:.5,drums:{k:'x.....x...x.....',s:'....x.......x...',sh:'x.xxx.xxx.xxx.xx'},dv:.4,lp:7000,rev:.3,crackle:.2},
 ocean_open:{name:'Open Water',bpm:68,root:50,scale:'maj',prog:[[0,'sus2'],[5,'M9'],[-3,'m9'],[7,'sus4']],cb:2,pad:.14,keys:.06,comp:[0],bass:.14,bassPat:[0,8],mel:.1,melInst:'bell',melDen:.3,drums:{k:'x...............',h:'....x.......x...'},dv:.25,lp:5200,rev:.5,crackle:.2},
 ocean_kelp:{name:'Kelp Cathedral',bpm:60,root:48,scale:'dor',prog:[[0,'m9'],[5,'m9'],[3,'M7'],[-2,'add9']],cb:2,pad:.17,keys:.05,comp:[0],bass:.12,bassPat:[0],drone:1,arp:.07,arpInst:'bell',arpRate:1,drums:{h:'x.......x.......'},dv:.15,lp:2600,rev:.6,crackle:0},
 ocean_sargasso:{name:'Becalmed',bpm:56,root:46,scale:'phr',prog:[[0,'m9'],[1,'M7'],[-2,'m7'],[0,'sus4']],cb:2,pad:.16,keys:.06,comp:[0],bass:.12,bassPat:[0],drone:1,mel:.08,melInst:'bell',melDen:.2,drums:{r:'........x.......'},dv:.15,lp:3000,rev:.6,crackle:.3},
 ocean_night:{name:'Starlit Swell',bpm:60,root:47,scale:'min',prog:[[0,'m9'],[-4,'M7'],[-2,'add9'],[3,'M7']],cb:2,pad:.15,keys:.08,comp:[0,8],bass:.12,bassPat:[0],mel:.09,melInst:'bell',melDen:.25,drums:{h:'x.......x.......'},dv:.2,lp:3600,rev:.55,crackle:.3},
 under_sunlit:{name:'Sunlit Shoals',bpm:72,root:53,scale:'lyd',prog:[[0,'M9'],[4,'m7'],[2,'add9'],[7,'sus2']],cb:2,pad:.16,keys:.06,comp:[0],bass:.1,bassPat:[0,8],arp:.1,arpInst:'bell',arpRate:2,drums:{h:'x...x...x...x...'},dv:.15,lp:1800,rev:.65,crackle:0},
 under_twilight:{name:'Twilight Drift',bpm:58,root:45,scale:'min',prog:[[0,'madd9'],[-4,'M7'],[-2,'sus2'],[0,'m9']],cb:2,pad:.18,keys:0,bass:.1,bassPat:[0],drone:1,mel:.07,melInst:'bell',melDen:.15,drums:{},dv:.1,lp:1300,rev:.75,crackle:0},
 under_midnight:{name:'The Deep Dark',bpm:48,root:38,scale:'phr',prog:[[0,'m'],[1,'M'],[0,'sus2'],[-2,'m']],cb:4,pad:.2,keys:0,bass:.12,bassPat:[0],drone:1,mel:.05,melInst:'bell',melDen:.08,drums:{},dv:.05,lp:900,rev:.85,crackle:0},
 combat_ocean:{name:'Riptide',bpm:128,root:43,scale:'dor',prog:[[0,'m'],[-2,'M'],[3,'M'],[5,'m']],cb:1,pad:.07,keys:0,bass:.27,bassPat:[0,3,6,8,11,14],bassOct:1,arp:.1,arpInst:'saw',arpRate:1,mel:.11,melInst:'saw',melDen:.65,drums:{k:'x..x..x...x..x..',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx'},dv:.72,lp:7000,rev:.25,crackle:0},
 combat_deep_sea:{name:'Pressure',bpm:112,root:38,scale:'phr',prog:[[0,'m'],[1,'M'],[-2,'m'],[1,'M']],cb:1,pad:.1,keys:0,bass:.3,bassPat:[0,2,4,6,8,10,12,14],bassOct:1,drone:1,mel:.09,melInst:'saw',melDen:.45,drums:{k:'x.......x.x.....',s:'....x.......x...',h:'x...x...x...x...'},dv:.6,lp:3500,rev:.4,crackle:0},
 sky:{name:'Above the Clouds',bpm:74,root:55,scale:'lyd',prog:[[0,'M9'],[-3,'m9'],[5,'M9'],[7,'add9']],cb:1,pad:.1,keys:.06,comp:[0],bass:.11,bassPat:[0,8],arp:.1,arpInst:'bell',arpRate:1,mel:.07,melInst:'bell',melDen:.3,drums:{k:'x.......x.......',h:'..x...x...x...x.',sh:'xxxxxxxxxxxxxxxx'},dv:.3,lp:9000,rev:.5,crackle:0},
 hell:{name:'Embers Below',bpm:72,root:36,scale:'min',prog:[[0,'m9'],[-4,'M7'],[5,'m9'],[7,'7']],cb:1,pad:.12,keys:.07,comp:[0,10],bass:.26,bassPat:[0,2,4,6,8,10,12,14],mel:.08,melInst:'saw',melDen:.4,drums:{k:'x.....x.x.......',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx'},dv:.45,lp:4200,rev:.4,crackle:.5},
 // combat music: one per place, only after you take damage
 combat_night:{name:'Moonlit Pursuit',bpm:124,root:45,scale:'hm',prog:[[0,'m'],[-4,'M'],[-2,'M'],[-5,'7']],cb:1,pad:.09,keys:0,bass:.26,bassPat:[0,3,6,8,11,14],arp:.09,arpInst:'bell',arpRate:1,mel:.11,melInst:'saw',melDen:.55,drums:{k:'x..x..x...x..x..',s:'....x.......x...',h:'x.x.x.x.x.x.x.xx'},dv:.7,lp:7000,rev:.3,crackle:0},
 combat_desert:{name:'Sandstorm Duel',bpm:128,root:43,scale:'hij',prog:[[0,'M'],[1,'M'],[0,'M'],[-2,'m']],cb:1,pad:.05,keys:0,bass:.27,bassPat:[0,3,6,10,12],arp:.1,arpInst:'pluck',arpRate:1,mel:.13,melInst:'pluck',melDen:.75,drums:{k:'x.....x...x.....',r:'..x.x..xx.x.x..x',t:'x..x....x.x.....',h:'x...x...x...x...'},dv:.72,lp:8000,rev:.2,crackle:0},
 combat_frost:{name:'Whiteout',bpm:136,root:42,scale:'min',prog:[[0,'m'],[-4,'M'],[-7,'M'],[-2,'M']],cb:1,pad:.1,keys:0,bass:.24,bassPat:[0,2,4,6,8,10,12,14],arp:.11,arpInst:'bell',arpRate:1,mel:.1,melInst:'bell',melDen:.5,drums:{k:'x...x...x...x...',s:'....x.......x...',sh:'xxxxxxxxxxxxxxxx',h:'..x...x...x...x.'},dv:.7,lp:9000,rev:.35,crackle:0},
 combat_wild:{name:'Drums of the Canopy',bpm:118,root:41,scale:'mpent',prog:[[0,'m7'],[-2,'M'],[-4,'M'],[-2,'M']],cb:1,pad:.06,keys:0,bass:.27,bassPat:[0,3,8,11],mel:.12,melInst:'pluck',melDen:.65,drums:{k:'x..x...x..x.....',t:'..x..xx...x.x.xx',r:'x...x.x.x...x.x.',sh:'x.xxx.xxx.xxx.xx'},dv:.75,lp:7600,rev:.25,crackle:0},
 combat_cave:{name:'Tunnel Fight',bpm:120,root:38,scale:'phr',prog:[[0,'m'],[1,'M'],[0,'m'],[-2,'M']],cb:2,pad:.1,keys:0,bass:.3,bassPat:[0,2,3,6,8,10,11,14],drone:0,mel:.08,melInst:'saw',melDen:.45,drums:{k:'x.....x.x.......',r:'....x.......x..x',h:'x.x.x.x.x.x.x.x.'},dv:.7,lp:4200,rev:.55,crackle:0,drip:1},
 combat_deep:{name:'Pressure',bpm:96,root:33,scale:'phr',prog:[[0,'m'],[1,'M'],[3,'m'],[1,'M']],cb:2,pad:.14,keys:0,bass:.34,bassPat:[0,1,8,9,12],bassOct:1,mel:.09,melInst:'saw',melDen:.35,drums:{k:'x.......x.x.....',s:'........x.......',t:'....x.......x.xx',h:'x...x...x...x...'},dv:.8,lp:3400,rev:.6,crackle:0},
 combat_hell:{name:'Brimstone',bpm:152,root:38,scale:'hm',prog:[[0,'m'],[-4,'M'],[-1,'7'],[0,'m']],cb:1,pad:.07,keys:0,bass:.32,bassPat:[0,2,4,6,8,10,12,14],bassOct:1,arp:.12,arpInst:'saw',arpRate:1,mel:.13,melInst:'saw',melDen:.8,drums:{k:'x.x.x.x.x.x.x.x.',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx'},dv:.82,lp:6000,rev:.25,crackle:.4},
 combat_sky:{name:'Wings of Thunder',bpm:130,root:50,scale:'lyd',prog:[[0,'M'],[2,'M'],[-5,'M'],[-3,'m']],cb:1,pad:.1,keys:.08,comp:[0,6,12],bass:.24,bassPat:[0,4,8,10,12],arp:.11,arpInst:'bell',arpRate:1,mel:.12,melInst:'bell',melDen:.6,drums:{k:'x...x...x...x...',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx'},dv:.72,lp:10000,rev:.4,crackle:0},
 // intro cinematic and title screen
 intro_calm:{name:'Dawn',bpm:84,root:53,scale:'maj',prog:[[0,'M9'],[-3,'m7'],[5,'M7'],[7,'7']],cb:1,swing:.1,pad:.08,keys:.16,comp:[0,7,10],bass:.2,bassPat:[0,6,10],arp:.07,arpInst:'bell',arpRate:2,mel:.13,melInst:'keys',melDen:.6,drums:{k:'x.........x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},dv:.5,lp:7000,rev:.28,crackle:.35},
 intro_dread:{name:'Something in the Dark',bpm:84,root:41,scale:'phr',prog:[[0,'m'],[1,'M'],[0,'m'],[-2,'M']],cb:2,pad:.16,keys:0,bass:.3,bassPat:[0,3,8,11],mel:.06,melInst:'bell',melDen:.25,drums:{k:'x.......x.......',t:'..........x..x.x',h:'....x.......x...'},dv:.7,lp:3600,rev:.55,crackle:0},
 intro_forge:{name:'The Forge',bpm:96,root:40,scale:'min',prog:[[0,'m'],[0,'m'],[-4,'M'],[-2,'M']],cb:1,pad:.06,keys:0,bass:.24,bassPat:[0,8],drums:{k:'x.......x.......',r:'x...x...x...x...'},dv:.6,lp:5000,rev:.4,crackle:0},
 intro_action:{name:'Steel and Smoke',bpm:144,root:40,scale:'hm',prog:[[0,'m'],[-4,'M'],[-2,'M'],[-5,'7']],cb:1,pad:.07,keys:0,bass:.3,bassPat:[0,2,4,6,8,10,12,14],bassOct:1,arp:.11,arpInst:'saw',arpRate:1,mel:.13,melInst:'saw',melDen:.8,drums:{k:'x.x.x.x.x.x.x.x.',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx',t:'..............xx'},dv:.82,lp:9000,rev:.2,crackle:0},
 intro_finale:{name:'The Deep Below',bpm:72,root:38,scale:'phr',prog:[[0,'m'],[1,'M'],[3,'m'],[1,'M']],cb:1,pad:.18,keys:0,bass:.34,bassPat:[0,8],bassOct:1,arp:.09,arpInst:'bell',arpRate:1,mel:.1,melInst:'saw',melDen:.4,drums:{k:'x.......x.......',s:'........x.......',t:'............x.xx'},dv:.85,lp:5500,rev:.5,crackle:.2},
 menu:{name:'Pixlz',bpm:78,root:50,scale:'maj',prog:[[0,'M9'],[5,'M7'],[-3,'m9'],[7,'7']],cb:1,swing:.14,pad:.08,keys:.17,comp:[0,7,10],bass:.18,bassPat:[0,10],arp:.06,arpInst:'bell',arpRate:2,mel:.12,melInst:'keys',melDen:.5,drums:{k:'x.........x.....',s:'....x.......x...',h:'x.x.x.x.x.xxx.x.'},dv:.45,lp:5600,rev:.3,crackle:.35},
 // the Missing's chase: no melody, just dread
 missing:{name:'It Found You',bpm:132,root:37,scale:'phr',horror:1,prog:[[0,'m']],cb:1,pad:0,lp:5200,rev:.55,crackle:.6},
 combat:{name:'Clash',bpm:132,root:40,scale:'min',prog:[[0,'m'],[-4,'M'],[3,'M'],[-2,'M']],cb:1,pad:.07,keys:0,bass:.28,bassPat:[0,2,4,6,8,10,12,14],bassOct:1,arp:.1,arpInst:'saw',arpRate:1,mel:.12,melInst:'saw',melDen:.7,drums:{k:'x...x...x...x...',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx'},dv:.75,lp:9000,rev:.18,crackle:0}};
export const isCombat=k=>!!k&&k.startsWith('combat');
export const TRACK_NAMES=Object.fromEntries(Object.entries(TRACKS).map(([k,v])=>[k,v.name]));
const ST={};let want=null,current=null;
export function initAudio(){if(ctx){if(ctx.state==='suspended')ctx.resume();return}const mobile=MOB=matchMedia('(pointer:coarse)').matches||innerWidth<820;try{const AC=window.AudioContext||window.webkitAudioContext;try{ctx=new AC({latencyHint:mobile?'playback':'interactive'})}catch(e){ctx=new AC()}}catch(e){return}
 for(const ev of['pointerdown','touchend','keydown'])addEventListener(ev,()=>{if(ctx&&ctx.state!=='running'&&!document.hidden)ctx.resume()},true);document.addEventListener('visibilitychange',()=>{if(ctx&&!document.hidden&&ctx.state!=='running')ctx.resume()});
 comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;comp.connect(ctx.destination);
 master=ctx.createGain();master.gain.value=.9;master.connect(comp);
 musicLP=ctx.createBiquadFilter();musicLP.type='lowpass';musicLP.frequency.value=18000;musicLP.connect(master);
 const sat=ctx.createWaveShaper();const cu=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cu[i]=Math.tanh(x*1.4)/Math.tanh(1.4)}sat.curve=cu;sat.connect(musicLP);
 musicBus=ctx.createGain();musicBus.gain.value=vol.music*.55;musicBus.connect(sat);
 sfxBus=ctx.createGain();sfxBus.gain.value=vol.sfx;sfxBus.connect(master);
 const len=Math.floor(ctx.sampleRate*(mobile?1.7:2.8)),ir=ctx.createBuffer(2,len,ctx.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
 const conv=ctx.createConvolver();conv.buffer=ir;conv.connect(musicBus);revIn=conv;
 noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);{const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const cb=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),cd=cb.getChannelData(0);for(let i=0;i<cd.length;i++)cd[i]=(Math.random()<.0005?(Math.random()*2-1)*.85:0)+(Math.random()*2-1)*.012;
 const cs=ctx.createBufferSource();cs.buffer=cb;cs.loop=true;const chp=ctx.createBiquadFilter();chp.type='highpass';chp.frequency.value=900;crackleGain=ctx.createGain();crackleGain.gain.value=0;cs.connect(chp);chp.connect(crackleGain);crackleGain.connect(musicBus);cs.start();
 for(const k in TRACKS){const t=TRACKS[k],g=ctx.createGain();g.gain.value=0;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=t.lp;g.connect(lp);lp.connect(musicBus);const rs=ctx.createGain();rs.gain.value=t.rev;lp.connect(rs);rs.connect(revIn);
  ST[k]={t,g,on:false,step:0,next:0,bar:0,motif:null,prevNote:null,level:0}}
 setInterval(schedule,25)}
export function setMusic(name,underwater,fast){if(!ctx)return;if(name!==want){want=name}
 const now=ctx.currentTime;musicLP.frequency.setTargetAtTime(underwater?1100:18000,now,.4);
 for(const k in ST){const s=ST[k],on=k===want,tgt=on?1:0;if(on&&!s.on){s.on=true;s.step=0;s.bar=0;s.next=now+.08;s.motif=null}
  if(s.level!==tgt){s.g.gain.cancelScheduledValues(now);const tc=fast?(on?.15:.12):on?(isCombat(k)?.5:1.6):(isCombat(k)?1.8:want==='none'?3:1.4);s.g.gain.setTargetAtTime(tgt,now,tc);s.level=tgt;s.offAt=on?0:now+tc*4.5+.3}}
 current=want;let cr=0;for(const k in ST)if(ST[k].level)cr=Math.max(cr,TRACKS[k].crackle||0);crackleGain.gain.setTargetAtTime(cr*.34,now,1.5)}
export const nowPlaying=()=>current&&TRACKS[current]?TRACKS[current].name:'';
function schedule(){if(!ctx)return;const now=ctx.currentTime;for(const k in ST){const s=ST[k];if(!s.on)continue;if(!s.level&&s.offAt&&now>s.offAt){s.on=false;continue}
 const t=s.t,sd=60/t.bpm/4;
 // if the timer fell behind (tab in the background, a long frame), skip the missed steps instead of playing them all at once
 if(s.next<now-.05){const miss=Math.ceil((now-s.next)/sd);for(let i=0;i<miss;i++){s.step++;if(s.step%16===0)s.bar++}s.next=now+.05}
 while(s.next<now+.2){const st=s.step%16;playStep(s,st,s.next);const sw=(st%2===0)?sd*(1+(t.swing||0)):sd*(1-(t.swing||0));s.next+=sw;s.step++;if(s.step%16===0)s.bar++}}}
function voice(chordRoot,iv,lo,hi){return iv.map(i=>{let m=chordRoot+i;while(m<lo)m+=12;while(m>hi)m-=12;return m}).sort((a,b)=>a-b)}
function horrorStep(s,st,time){const t=s.t,out=s.g,beat=60/t.bpm,r=t.root,bar=s.bar;
 // a low cluster that grinds against itself, a racing heartbeat, and shrieking strings that come and go
 if(st===0&&bar%2===0){bass(time,r-12,beat*8*.98,.22,out);bass(time,r-11,beat*8*.98,.14,out);padChord(time,[r+12,r+13,r+18],beat*8*.97,.07,out)}
 if(st===0||st===3||st===8||st===11)kick(time,st%8===0?.9:.6,out);
 if(st%4===2&&Math.random()<.5)hat(time,.12,out,Math.random()<.5);
 if(Math.random()<.035){const f=1300+Math.random()*1500,d=.5+Math.random()*1.4,g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='bandpass';lp.frequency.value=f;lp.Q.value=3;lp.connect(g);g.connect(out);g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(.06,time+d*.4);g.gain.exponentialRampToValueAtTime(.001,time+d);
  for(const det of[-18,9,31]){const o=osc('sawtooth',f*.5,time,d,lp,det);o.frequency.setValueAtTime(f*.5,time);o.frequency.exponentialRampToValueAtTime(f*(Math.random()<.5?.36:.7),time+d)}}
 if(st===12&&bar%4===3){const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(.12,time);g.gain.exponentialRampToValueAtTime(.001,time+1.6);noise(time,1.6,g)}
 if(st%2===0&&bar%2===1){const n=r+24+(st%4?1:0);inst('saw',time,n,beat*.45,.035,out)}}
function playStep(s,st,time){if(s.t.horror){horrorStep(s,st,time);return}const t=s.t,bars=t.cb||1,ci=Math.floor(s.bar/bars)%t.prog.length,[off,q]=t.prog[ci],cr=t.root+off,iv=CH[q],sc=SC[t.scale];const out=s.g,beat=60/t.bpm;
 const chordStart=st===0&&s.bar%bars===0;
 if(chordStart&&t.pad)padChord(time,voice(cr,iv,50,70),beat*4*bars*.98,t.pad,out);
 if(t.keys&&t.comp&&t.comp.includes(st)&&(st!==0||true)){const v=voice(cr,iv,55,72);keysChord(time,v,beat*(st===0?1.6:.9),t.keys*(st===0?1:.7),out)}
 if(t.bass&&t.bassPat&&t.bassPat.includes(st)){let n=cr;while(n>47)n-=12;while(n<36)n+=12;if(t.bassOct&&st%4===2)n+=12;if(t.bassPat.length>2&&st===10&&!t.bassOct)n+=7;bass(time,n,t.drone?beat*3.6:beat*(t.bassPat.length>3?.45:1.5),t.bass*(t.drone?.7:1),out)}
 if(t.drone&&chordStart){bass(time,cr-12>=28?cr-12:cr,beat*4*bars*.95,t.bass*.45,out)}
 if(t.arp){const rate=t.arpRate||1;if(st%rate===0){const notes=voice(cr,iv,60,84);const idx=(st/rate)%(notes.length*2-2);const n=idx<notes.length?notes[idx]:notes[notes.length*2-2-idx];inst(t.arpInst,time,n+12*(t.arpInst==='bell'?0:-1),beat*.4*rate,t.arp*.8,out)}}
 if(t.mel){if(s.bar%4===0&&st===0||!s.motif)s.motif=makeMotif(t,sc);const m=s.motif[(s.bar%2)*16+st];if(m!=null){const vary=(s.bar%4===3&&Math.random()<.4)?(Math.random()<.5?2:-1):0;const deg=m+vary;const n=t.root+12+degToSemi(sc,deg);inst(t.melInst,time,n,beat*(t.melInst==='bell'?1.2:.7),t.mel,out)}}
 if(t.drip&&Math.random()<.04)inst('drip',time,t.root+36+sc[Math.floor(Math.random()*sc.length)],.3,.06,out);
 const d=t.drums||{},dv=t.dv||.5;if(d.k&&d.k[st]==='x')kick(time,dv*(t.bpm>110?1:.8),out);if(d.s&&d.s[st]==='x')snare(time,dv*.6,out);if(d.h&&d.h[st]==='x')hat(time,dv*(st%4===0?.32:.2),out);if(d.sh&&d.sh[st]==='x')hat(time,dv*.08,out,true);if(d.r&&d.r[st]==='x')rim(time,dv*.5,out);if(d.t&&d.t[st]==='x')tom(time,dv*.7,out,st)}
function degToSemi(sc,deg){const o=Math.floor(deg/sc.length),i=((deg%sc.length)+sc.length)%sc.length;return sc[i]+12*o}
function makeMotif(t,sc){const m=new Array(32).fill(null);const den=t.melDen||.4;const grid=t.bpm>110?[0,2,4,6,8,10,12,14]:[0,3,6,8,10,12,14];let deg=Math.floor(Math.random()*5);
 for(let b=0;b<2;b++)for(const g of grid){if(Math.random()<den){deg+=[-2,-1,-1,0,1,1,2][Math.floor(Math.random()*7)];deg=Math.max(-2,Math.min(9,deg));m[b*16+g]=deg}}return m}
// ---- instruments ----
function env(g,t,a,peak,d,sus,rel,dur){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setTargetAtTime(peak*sus,t+a,d);g.gain.setTargetAtTime(0,t+dur,rel)}
function osc(type,f,t,dur,dest,det){const o=ctx.createOscillator();o.type=type;o.frequency.value=f;if(det)o.detune.value=det;o.connect(dest);o.start(t);o.stop(t+dur+1.5);return o}
function keysChord(t,notes,dur,v,out){for(const n of notes)keys(t+Math.random()*.012,n,dur,v/notes.length*1.6,out)}
function keys(t,n,dur,v,out){const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;g.connect(lp);lp.connect(out);env(g,t,.006,v,.5,.35,.35,dur);const f=mtof(n);osc('sine',f,t,dur,g);const g2=ctx.createGain();g2.gain.setValueAtTime(v*.5,t);g2.gain.setTargetAtTime(0,t,.12);g2.connect(lp);osc('sine',f*2.001,t,dur,g2);osc('triangle',f,t,dur,g,4)}
function padChord(t,notes,dur,v,out){const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;lp.Q.value=.5;g.connect(lp);lp.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v/notes.length*(MOB?2.3:1.4),t+1.2);g.gain.setTargetAtTime(0,t+dur-.3,.9);
 for(const n of notes){const f=mtof(n);if(MOB){osc('sawtooth',f,t,dur+1.5,g,0);continue}osc('sawtooth',f,t,dur+1.5,g,-7);osc('sawtooth',f,t,dur+1.5,g,7)}}
function bass(t,n,dur,v,out){const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;g.connect(lp);lp.connect(out);env(g,t,.01,v,.25,.6,.12,dur);osc('sine',mtof(n),t,dur,g);osc('triangle',mtof(n),t,dur,g)}
function inst(kind,t,n,dur,v,out){const f=mtof(n);
 if(kind==='keys')return keys(t,n,dur,v,out);
 if(kind==='bell'){const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.setTargetAtTime(0,t+.01,dur*.6);const c=osc('sine',f,t,dur*3,g);const m=ctx.createOscillator(),mg=ctx.createGain();m.frequency.value=f*3.5;mg.gain.setValueAtTime(f*1.6,t);mg.gain.setTargetAtTime(0,t,.25);m.connect(mg);mg.connect(c.frequency);m.start(t);m.stop(t+dur*3+1);return}
 if(kind==='pluck'){const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(3200,t);lp.frequency.setTargetAtTime(600,t,.12);g.connect(lp);lp.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.setTargetAtTime(0,t+.01,.22);osc('triangle',f,t,1.5,g);osc('square',f,t,1.5,g,3);return}
 if(kind==='saw'){const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(2600,t);lp.frequency.setTargetAtTime(900,t,.1);lp.Q.value=4;g.connect(lp);lp.connect(out);env(g,t,.005,v*.7,.15,.4,.08,dur);osc('sawtooth',f,t,dur,g);osc('sawtooth',f,t,dur,g,9);return}
 if(kind==='drip'){const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.setTargetAtTime(0,t+.003,.06);const o=osc('sine',f,t,.4,g);o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.8,t+.08)}}
function noise(t,dur,dest){const s=ctx.createBufferSource();s.buffer=noiseBuf;s.connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur);return s}
function kick(t,v,out){const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);const o=osc('sine',140,t,.4,g);o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.12)}
function snare(t,v,out){const g=ctx.createGain(),bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1700;bp.Q.value=.8;g.connect(out);bp.connect(g);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);noise(t,.22,bp);const g2=ctx.createGain();g2.connect(out);g2.gain.setValueAtTime(v*.5,t);g2.gain.exponentialRampToValueAtTime(.001,t+.09);osc('triangle',190,t,.1,g2)}
function hat(t,v,out,soft){const g=ctx.createGain(),hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=soft?5000:7200;hp.connect(g);g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+(soft?.06:.045));noise(t,.08,hp)}
function tom(t,v,out,st){const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(v*.8,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);const f=st%8<4?150:110;const o=osc('sine',f,t,.3,g);o.frequency.exponentialRampToValueAtTime(f*.55,t+.25)}
function rim(t,v,out){const g=ctx.createGain(),bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2400;bp.Q.value=6;bp.connect(g);g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);noise(t,.06,bp)}
// ---- sound effects ----
let lastSfx={};
// v: optional loudness (0-1), used to make far-off animals quieter
export function sfx(name,p,v){if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime;if(lastSfx[name]&&t-lastSfx[name]<.03)return;lastSfx[name]=t;let out=sfxBus;if(v!=null){if(v<=.02)return;out=ctx.createGain();out.gain.value=v;out.connect(sfxBus)}
 const nz=(dur,type,f,q,v,sweep)=>{const g=ctx.createGain(),fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(sweep)fl.frequency.exponentialRampToValueAtTime(sweep,t+dur);fl.Q.value=q;fl.connect(g);g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);noise(t,dur,fl)};
 const tone=(type,f,f2,dur,v)=>{const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);const o=osc(type,f,t,dur,g);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur)};
 switch(name){
  case'groan':tone('sawtooth',62,34,1.3,.22);tone('sine',48,26,1.5,.32);nz(1.2,'lowpass',260,2,.38,70);break;
  case'seeker':tone('triangle',1400,2200,.07,.05);nz(.05,'bandpass',3000,4,.08);break;
  case'rootspike':nz(.18,'bandpass',600,2,.25,1600);tone('square',140,80,.12,.06);break;
  case'dig':nz(.07,'bandpass',p?1400+Math.random()*500:500+Math.random()*200,1.5,.22);break;
  case'break':nz(.14,'lowpass',p?2200:900,1,.32);tone('square',p?160:110,60,.08,.06);break;
  case'tree':nz(.5,'lowpass',700,1,.4,180);tone('triangle',120,50,.4,.15);break;
  case'place':nz(.06,'lowpass',800,1,.3);tone('sine',180,90,.08,.15);break;
  case'swing':nz(.12,'bandpass',900,2,.12,2400);break;
  case'block':tone('square',980,420,.05,.09);tone('triangle',1500,900,.04,.06);nz(.06,'highpass',2500,1,.18);break;
  case'hit':nz(.08,'lowpass',1200,1,.3);tone('square',200,90,.08,.08);break;
  case'mobdie':tone('square',300,60,.25,.1);nz(.2,'lowpass',900,1,.2);break;
  case'hurt':tone('sawtooth',220,90,.22,.14);nz(.1,'lowpass',700,1,.2);break;
  case'pickup':tone('triangle',660,1320,.08,.1);break;
  case'jump':tone('sine',260,420,.08,.05);break;
  case'eat':for(let i=0;i<3;i++){const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t+i*.09);g.gain.linearRampToValueAtTime(.2,t+i*.09+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.09+.07);noise(t+i*.09,.08,f)}break;
  case'craft':tone('triangle',520,0,.1,.12);setTimeout(()=>sfx('craft2'),90);break;
  case'craft2':tone('triangle',780,0,.14,.12);break;
  case'chest':tone('square',220,330,.12,.06);nz(.12,'lowpass',600,1,.15);break;
  case'door':nz(.15,'lowpass',500,1,.25);tone('triangle',140,100,.12,.1);break;
  case'bow':nz(.1,'highpass',2000,1,.15);tone('triangle',400,200,.1,.1);break;
  case'shoot':tone('sine',500,200,.15,.08);break;
  case'boom':nz(.9*(p||1),'lowpass',600,1,.7*(p||1),80);tone('sine',90,30,.6,.4*(p||1));break;
  case'gun':{const k=p||1;nz(.07,'highpass',2400,1,.35);nz(1.1/Math.sqrt(k),'lowpass',260+k*260,1,.85,60);tone('sine',75/Math.sqrt(k)+20,28,.7/Math.sqrt(k),.55);tone('triangle',140*k,50,.18,.18);break}
  case'pan':nz(.12,'bandpass',3200,2,.18,1500);break;
  case'ramrod':nz(.05,'bandpass',1800,4,.14);tone('square',900,700,.03,.03);break;
  case'cock':tone('square',1200,800,.03,.06);setTimeout(()=>sfx('click'),70);break;
  case'drink':for(let i=0;i<3;i++){const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t+i*.16);g.gain.linearRampToValueAtTime(.18,t+i*.16+.02);g.gain.exponentialRampToValueAtTime(.001,t+i*.16+.12);const o=osc('sine',240-i*20,t+i*.16,.12,g);o.frequency.exponentialRampToValueAtTime(140,t+i*.16+.12)}break;
  case'splash':nz(.3,'bandpass',800,1,.25,300);break;
  case'scream':{const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+.05);g.gain.setValueAtTime(.32,t+.7);g.gain.exponentialRampToValueAtTime(.001,t+1.3);for(const[f,d]of[[1180,0],[1240,12],[870,-9]]){const o=osc('sawtooth',f,t,1.3,g,d);o.frequency.setValueAtTime(f*.85,t);o.frequency.linearRampToValueAtTime(f*1.15,t+.25);o.frequency.exponentialRampToValueAtTime(f*.45,t+1.25)}nz(1.1,'bandpass',2600,3,.25,900);break}
  // the Missing: a sharp, shaky breath in as it goes still...
  case'gasp':{const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(700,t);f.frequency.exponentialRampToValueAtTime(2600,t+.55);f.connect(g);g.connect(out);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.45);g.gain.setValueAtTime(.18,t+.55);g.gain.linearRampToValueAtTime(0,t+.6);const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;s.connect(f);s.start(t);s.stop(t+.7);
   const vg=ctx.createGain();vg.connect(out);vg.gain.setValueAtTime(0,t+.1);vg.gain.linearRampToValueAtTime(.03,t+.4);vg.gain.linearRampToValueAtTime(0,t+.58);const o=osc('triangle',380,t+.1,.5,vg);o.frequency.linearRampToValueAtTime(560,t+.55);break}
  // ...then the shriek: a torn, wavering human-ish scream over a low growl, breaking into sobs at the end
  case'shriek':{const D=2.8,dist=ctx.createWaveShaper(),cv=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;cv[i]=Math.tanh(x*6)*.9+Math.sin(x*9)*.1}dist.curve=cv;
   const f1=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter(),f3=ctx.createBiquadFilter(),g=ctx.createGain(),pre=ctx.createGain();f1.type=f2.type=f3.type='bandpass';f1.frequency.value=1150;f1.Q.value=3;f2.frequency.value=2700;f2.Q.value=4;f3.frequency.value=600;f3.Q.value=2;
   pre.gain.value=.5;pre.connect(dist);for(const q of[f1,f2,f3]){dist.connect(q);q.connect(g)}g.connect(out);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.06);g.gain.setValueAtTime(.5,t+1.7);g.gain.linearRampToValueAtTime(.32,t+2.1);g.gain.exponentialRampToValueAtTime(.001,t+D);
   // a tremble that turns into sobbing breaks near the end
   const trem=ctx.createGain();trem.gain.value=1;trem.connect(pre);const lfo=ctx.createOscillator(),ld=ctx.createGain();lfo.type='square';lfo.frequency.setValueAtTime(7,t);lfo.frequency.linearRampToValueAtTime(13,t+D);ld.gain.setValueAtTime(0,t);ld.gain.setValueAtTime(0,t+1.6);ld.gain.linearRampToValueAtTime(.8,t+2.1);lfo.connect(ld);ld.connect(trem.gain);lfo.start(t);lfo.stop(t+D+.1);
   const vib=ctx.createOscillator(),vd=ctx.createGain();vib.frequency.setValueAtTime(5,t);vib.frequency.linearRampToValueAtTime(9,t+D);vd.gain.setValueAtTime(20,t);vd.gain.linearRampToValueAtTime(90,t+D);vib.connect(vd);vib.start(t);vib.stop(t+D+.1);
   for(const[r,det]of[[1,0],[1.012,9],[.5,-6],[1.5,4]]){const o=osc('sawtooth',620*r,t,D,trem,det);vd.connect(o.frequency);o.frequency.setValueAtTime(560*r,t);o.frequency.exponentialRampToValueAtTime(1480*r,t+.28);o.frequency.linearRampToValueAtTime(1350*r,t+1.2);o.frequency.linearRampToValueAtTime(1550*r,t+1.6);o.frequency.exponentialRampToValueAtTime(420*r,t+D)}
   // the growl underneath and the raw breath through it
   const lg=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=320;lp.connect(lg);lg.connect(out);lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(.22,t+.15);lg.gain.exponentialRampToValueAtTime(.001,t+D);for(const det of[-15,15]){const o=osc('sawtooth',62,t,D,lp,det);o.frequency.linearRampToValueAtTime(48,t+D)}
   const bg=ctx.createGain(),bf=ctx.createBiquadFilter();bf.type='bandpass';bf.frequency.value=3200;bf.Q.value=.8;bf.connect(bg);bg.connect(out);bg.gain.setValueAtTime(.12,t);bg.gain.exponentialRampToValueAtTime(.001,t+D);const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;s.connect(bf);s.start(t);s.stop(t+D);break}
  case'stomp':nz(.12,'lowpass',300,1,.35);tone('sine',90,45,.12,.2);break;
  case'bleat':{const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.45);const o=osc('sawtooth',420,t,.5,g);const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=28;lg.gain.value=40;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+.5);break}
  case'horn':{const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(300,t);f.frequency.linearRampToValueAtTime(1400,t+.35);f.frequency.setValueAtTime(1400,t+1.4);f.frequency.linearRampToValueAtTime(400,t+2);f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.25);g.gain.setValueAtTime(.3,t+1.5);g.gain.exponentialRampToValueAtTime(.001,t+2.2);for(const[fr,d]of[[110,0],[110,8],[165,-5]]){const o=osc('sawtooth',fr,t,2.3,f,d);o.frequency.setValueAtTime(fr*.94,t);o.frequency.linearRampToValueAtTime(fr,t+.2)}break}
  case'essence':tone('sine',330,990,.6,.12);tone('triangle',495,1480,.8,.08);break;
  case'click':tone('square',700,0,.04,.05);break
  case'page':{const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;f.type='bandpass';f.frequency.setValueAtTime(1800,t);f.frequency.linearRampToValueAtTime(4200,t+.18);f.Q.value=.7;s.connect(f);f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.04);g.gain.exponentialRampToValueAtTime(.001,t+.24);s.start(t,Math.random()*.5);s.stop(t+.26);break}
  case'thunder':{const v=p||1,dur=v<.8?3.6+(1-v)*2:2.2+v*1.6,s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900*v,t);lp.frequency.exponentialRampToValueAtTime(70,t+dur);const g=ctx.createGain();
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.9*v,t+.04);g.gain.exponentialRampToValueAtTime(.3*v,t+.5);g.gain.setValueAtTime(.32*v,t+.9);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(lp);lp.connect(g);g.connect(out);s.start(t);s.stop(t+dur+.1);
   tone('sine',55,30,dur*.8,.45*v);break}
  case'drip':{const v=Math.max(.05,p||.5),f=1500+Math.random()*900,g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12*v,t+.003);g.gain.setTargetAtTime(0,t+.004,.05);const o=osc('sine',f,t,.25,g);o.frequency.exponentialRampToValueAtTime(f*1.6,t+.08);break}
  case'ignite':nz(.35,'bandpass',900,.8,.25,300);tone('triangle',180,90,.25,.08);break
  case'rumble':{const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=160;const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.3);g.gain.exponentialRampToValueAtTime(.001,t+2.2);s.connect(lp);lp.connect(g);g.connect(out);s.start(t);s.stop(t+2.3);tone('sine',48,36,1.8,.3);break}
  case'sand':{const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(2400,t);bp.frequency.exponentialRampToValueAtTime(700,t+1.4);bp.Q.value=.7;const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22,t+.25);g.gain.exponentialRampToValueAtTime(.001,t+1.6);s.connect(bp);bp.connect(g);g.connect(out);s.start(t);s.stop(t+1.7);break}
  case'moo':tone('sawtooth',90,70,1.1,.06);tone('sine',95,72,1.1,.08);break
  case'chomp':nz(.12,'lowpass',900,1,.35,200);tone('square',140,70,.1,.08);break
  case'chirp':{const f=2600+Math.random()*1400;tone('sine',f,f*1.3,.07,.05);setTimeout(()=>{try{sfx('chirp2')}catch(e){}},90);break}
  case'chirp2':{const f=2800+Math.random()*1200;tone('sine',f,f*.8,.06,.04);break}
  case'screech':nz(.5,'bandpass',2600,4,.12,1800);tone('sawtooth',1800,1100,.45,.03);break
  case'cast':nz(.25,'bandpass',1800,2,.08,600);break
  case'plop':tone('sine',520,180,.12,.12);nz(.12,'lowpass',1200,1,.08);break
  case'reel':tone('square',900+Math.random()*200,0,.03,.03);break
  case'snap':tone('triangle',1400,300,.12,.12);break
  case'snore':tone('sine',180,120,.8,.04);break
  // ---- the Missing ----
  case'sob':{for(let i=0;i<3+Math.floor(Math.random()*2);i++){const t0=t+i*.32+Math.random()*.08,g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=2.5;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.12,t0+.04);g.gain.exponentialRampToValueAtTime(.001,t0+.26);noise(t0,.28,f);const vg=ctx.createGain();vg.connect(out);vg.gain.setValueAtTime(0,t0);vg.gain.linearRampToValueAtTime(.05,t0+.05);vg.gain.exponentialRampToValueAtTime(.001,t0+.28);const o=osc('triangle',520-i*30,t0,.3,vg);o.frequency.exponentialRampToValueAtTime(380-i*30,t0+.26)}break}
  case'wail':{const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1700;f.Q.value=1.4;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.15);g.gain.setValueAtTime(.2,t+.9);g.gain.exponentialRampToValueAtTime(.001,t+1.6);for(const det of[-25,0,22]){const o=osc('sawtooth',760,t,1.7,f,det);o.frequency.setValueAtTime(700,t);o.frequency.exponentialRampToValueAtTime(1350,t+.35);o.frequency.exponentialRampToValueAtTime(520,t+1.6)}const ng=ctx.createGain();ng.connect(out);ng.gain.setValueAtTime(.08,t);ng.gain.exponentialRampToValueAtTime(.001,t+1.4);noise(t,1.4,ng);break}
  case'claw':nz(.16,'bandpass',2600,3,.18,900);nz(.1,'highpass',3500,1,.08);break
  // ---- animal calls ----
  case'bat':{for(let i=0;i<3;i++){const t0=t+i*.06,g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(.05,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.04);const o=osc('sine',5200,t0,.05,g);o.frequency.exponentialRampToValueAtTime(3800,t0+.04)}break}
  case'caw':{const n=2+Math.floor(Math.random()*2);for(let i=0;i<n;i++){const t0=t+i*.34,g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1300;f.Q.value=1.6;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.2,t0+.02);g.gain.exponentialRampToValueAtTime(.001,t0+.24);const o=osc('sawtooth',640,t0,.26,f);o.frequency.setValueAtTime(640,t0);o.frequency.exponentialRampToValueAtTime(410,t0+.24);const nf=ctx.createBiquadFilter();nf.type='bandpass';nf.frequency.value=1800;nf.Q.value=2;const ng=ctx.createGain();nf.connect(ng);ng.connect(out);ng.gain.setValueAtTime(.08,t0);ng.gain.exponentialRampToValueAtTime(.001,t0+.2);noise(t0,.22,nf)}break}
  // jungle: whooping calls, trills, toucan croaks and parrot squawks; swamp frogs
  case'jwhoop':{const n=2+(Math.random()*2|0),b=750+Math.random()*300;for(let i=0;i<n;i++){const t0=t+i*.32,g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.06,t0+.05);g.gain.exponentialRampToValueAtTime(.001,t0+.28);const o=osc('sine',b,t0,.3,g);o.frequency.setValueAtTime(b,t0);o.frequency.exponentialRampToValueAtTime(b*(1.9+i*.1),t0+.22)}break}
  case'jtrill':{const g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.04);g.gain.setValueAtTime(.035,t+.45);g.gain.exponentialRampToValueAtTime(.001,t+.6);const b=2300+Math.random()*700,o=osc('sine',b,t,.62,g),l=ctx.createOscillator(),ld=ctx.createGain();l.frequency.value=22+Math.random()*8;ld.gain.value=b*.12;l.connect(ld);ld.connect(o.frequency);l.start(t);l.stop(t+.65);o.frequency.setValueAtTime(b,t);o.frequency.linearRampToValueAtTime(b*1.15,t+.6);break}
  case'croak':{const n=3+(Math.random()*3|0);for(let i=0;i<n;i++){const t0=t+i*.13,g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=2;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.07,t0+.015);g.gain.exponentialRampToValueAtTime(.001,t0+.09);const o=osc('square',420+Math.random()*40,t0,.1,f);o.frequency.exponentialRampToValueAtTime(330,t0+.09)}break}
  case'squawk':{const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1500;f.Q.value=1.5;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.3);for(const d of[0,18]){const o=osc('sawtooth',1150,t,.32,f,d);o.frequency.setValueAtTime(1050,t);o.frequency.linearRampToValueAtTime(1300,t+.06);o.frequency.exponentialRampToValueAtTime(700,t+.3)}nz(.2,'bandpass',2600,2,.05);break}
  case'frog':{const n=1+(Math.random()*2|0);for(let i=0;i<n;i++){const t0=t+i*.24,g=ctx.createGain(),am=ctx.createGain();g.connect(out);am.connect(g);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.09,t0+.02);g.gain.exponentialRampToValueAtTime(.001,t0+.17);const l=ctx.createOscillator(),ld=ctx.createGain();l.type='square';l.frequency.value=34;ld.gain.value=.5;am.gain.value=.5;l.connect(ld);ld.connect(am.gain);l.start(t0);l.stop(t0+.2);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;lp.connect(am);const o=osc('sawtooth',150+Math.random()*30,t0,.18,lp);o.frequency.exponentialRampToValueAtTime(115,t0+.17)}break}
  case'tweet':{const n=2+Math.floor(Math.random()*3),b=3000+Math.random()*900;for(let i=0;i<n;i++){const t0=t+i*.085,g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.05,t0+.008);g.gain.exponentialRampToValueAtTime(.001,t0+.06);const o=osc('sine',b,t0,.07,g);o.frequency.setValueAtTime(b*(i%2?1.15:.9),t0);o.frequency.exponentialRampToValueAtTime(b*(i%2?.85:1.3),t0+.06)}break}
  case'hoot':{for(const[d0,f0]of[[0,390],[.42,360],[.62,350]]){const t0=t+d0,g=ctx.createGain();g.connect(out);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.11,t0+.05);g.gain.exponentialRampToValueAtTime(.001,t0+(d0?.3:.36));const o=osc('sine',f0,t0,.38,g);o.frequency.setValueAtTime(f0*1.04,t0);o.frequency.exponentialRampToValueAtTime(f0*.94,t0+.3)}break}
  case'deercall':{const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=1100;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09,t+.12);g.gain.setValueAtTime(.09,t+.75);g.gain.exponentialRampToValueAtTime(.001,t+1.15);const o=osc('sawtooth',260,t,1.2,f);o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(820,t+.45);o.frequency.exponentialRampToValueAtTime(560,t+1.1);const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=7;lg.gain.value=18;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+1.2);break}
  case'growl':{const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=420;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.1);g.gain.setValueAtTime(.16,t+.55);g.gain.exponentialRampToValueAtTime(.001,t+.85);const o=osc('sawtooth',78,t,.9,f);const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=21;lg.gain.value=14;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+.9);const nf=ctx.createBiquadFilter();nf.type='lowpass';nf.frequency.value=600;const ng=ctx.createGain();nf.connect(ng);ng.connect(out);ng.gain.setValueAtTime(.09,t);ng.gain.exponentialRampToValueAtTime(.001,t+.8);noise(t,.85,nf);break}
  case'bark':{for(let i=0;i<2;i++){const t0=t+i*.2,g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=1.2;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.22,t0+.01);g.gain.exponentialRampToValueAtTime(.001,t0+.13);const o=osc('square',460,t0,.14,f);o.frequency.setValueAtTime(460,t0);o.frequency.exponentialRampToValueAtTime(210,t0+.12);const ng=ctx.createGain();ng.connect(out);ng.gain.setValueAtTime(.1,t0);ng.gain.exponentialRampToValueAtTime(.001,t0+.08);noise(t0,.09,ng)}break}
  case'howl':{const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=1600;f.connect(g);g.connect(out);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.35);g.gain.setValueAtTime(.12,t+1.7);g.gain.exponentialRampToValueAtTime(.001,t+2.5);const o=osc('triangle',360,t,2.6,f),o2=osc('sine',362,t,2.6,f);for(const q of[o,o2]){q.frequency.setValueAtTime(360,t);q.frequency.exponentialRampToValueAtTime(720,t+.7);q.frequency.setValueAtTime(720,t+1.4);q.frequency.exponentialRampToValueAtTime(470,t+2.4)}const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=5;lg.gain.value=10;l.connect(lg);lg.connect(o.frequency);l.start(t+.5);l.stop(t+2.6);break}}}

// ---- weather ambience: steady rain hiss and gusting wind, muffled when indoors/underground ----
let wxNodes=null;
function wxInit(){const mk=(type,f,q)=>{const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);s.start();return{s,fl,g}};
 const mute=ctx.createBiquadFilter();mute.type='lowpass';mute.frequency.value=16000;mute.connect(sfxBus);
 const rain=mk('highpass',1400,.4),rain2=mk('bandpass',600,.6),wind=mk('bandpass',380,1.6);rain.g.connect(mute);rain2.g.connect(mute);wind.g.connect(mute);wxNodes={rain,rain2,wind,mute,phase:0}}
export function setWeatherAudio(rain,wind,muffled){if(!ctx||ctx.state!=='running')return;if(!wxNodes)wxInit();const n=wxNodes,t=ctx.currentTime;n.phase+=.064;
 n.rain.g.gain.setTargetAtTime(rain*.16,t,.5);n.rain2.g.gain.setTargetAtTime(rain*rain*.12,t,.5);
 const gust=.7+.3*Math.sin(n.phase*.9)+.15*Math.sin(n.phase*2.3);n.wind.g.gain.setTargetAtTime(Math.pow(wind,1.6)*.5*gust,t,.3);n.wind.fl.frequency.setTargetAtTime(220+wind*420*gust,t,.4);
 n.mute.frequency.setTargetAtTime(muffled?900:16000,t,.6)}

export function pauseAudio(hidden){if(!ctx)return;if(hidden)ctx.suspend();else ctx.resume()}
