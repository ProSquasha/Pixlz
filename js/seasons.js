// Pixlz — seasons: spring, summer, fall and winter, ten days each, round and round forever. The calendar runs with
// the day (sleeping skips ahead with it), and each new season comes in over a day and a half rather than all at once:
// everything seasonal reads a blend, so the snow, the colours and the cold creep in and out.
import {G,msg} from './entities.js';
import {WX} from './weather.js';

export const SEASONS=['spring','summer','fall','winter'];
export const SNAME=['Spring','Summer','Fall','Winter'];
export const SEASON_DAYS=10;
const DAY=60*60*14,FADE=1.5;
const cal=()=>{const S=G.stats||(G.stats={});if(S.calT==null)S.calT=0;return S};

// where we are: the season, the day within it, and how far each season is felt right now (weights add up to 1)
export function season(){const t=cal().calT,yearDay=((t%(SEASON_DAYS*4))+SEASON_DAYS*4)%(SEASON_DAYS*4),s=Math.floor(yearDay/SEASON_DAYS),d=yearDay-s*SEASON_DAYS;
 const w=[0,0,0,0],k=Math.min(1,d/FADE),prev=(s+3)%4;w[s]=k*k*(3-2*k);w[prev]+=1-w[s];
 return{s,name:SEASONS[s],day:Math.floor(d)+1,dayF:d,year:Math.floor(t/(SEASON_DAYS*4))+1,w}}
G.season=season;
// how strongly a season is felt, 0..1
export const sw=name=>season().w[SEASONS.indexOf(name)];
G.sw=sw;

// the lands with a real winter (plains, forest, swamp; tundra and mountains are cold all year)
export const WINTRY=b=>b===1||b===2||b===7;
// winter freezes farmland that's open to the sky in the cold lands: nothing can be tilled or planted, and crops stop
// growing until spring (a farm under a roof, or underground, carries on)
G.frozenAt=(W,x,y)=>{if(W.obio||sw('winter')<=.5)return false;const b=W.biome[x];if(!(WINTRY(b)||b===4||b===6))return false;return W.skyH[x]>=y};
// crops grow more slowly as the days shorten in fall
G.cropSlow=()=>1+.7*sw('fall');
// does precipitation fall as snow in this biome right now?
// 1 plains, 2 forest, 4 tundra, 5 jungle, 6 mountains, 7 swamp, 3 desert, 0 shore
export function snowy(b){return snowy0(b)}
G.snowyAt=b=>snowy0(b);
function snowy0(b){if(b===6)return true;if(b===4)return sw('spring')+sw('summer')<.5;if(b===1||b===2||b===7)return sw('winter')>.5;return false}

// snow settles while it snows in winter and melts away through the spring thaw
export function seasonTick(){const S=cal();S.calT+=1/DAY;if(G.tick%10)return;const w=season().w;let c=S.snowC||0;
 if(w[3]>.5&&WX.p>.15)c=Math.min(1,c+WX.p*10/(60*60*2));else if(w[0]>.2)c=Math.max(0,c-w[0]*10/(DAY*1.2));else if(w[1]>.5)c=0;S.snowC=c}
// sleeping or anything else that skips time moves the calendar too
export function seasonSkip(ticks){cal().calT+=ticks/DAY}

// /season <name>: jump to that season, already fully settled in
// /season <name> jumps into the heart of that season, with its look already in place: spring's leaves back and snow
// gone, fall in full colour, winter snowed in and its lakes frozen. /season <name> <day> goes to an exact day instead
const HEART=[4,3,6,3];
export function setSeason(name,day){const i=SEASONS.indexOf((name||'').toLowerCase());if(i<0)return false;const S=cal(),year=Math.floor(S.calT/(SEASON_DAYS*4));
 let d=day==null||day===''?HEART[i]:Math.round(+day);if(!(d>=1&&d<=SEASON_DAYS))return false;
 S.calT=year*SEASON_DAYS*4+i*SEASON_DAYS+(d===1?.99:d-1+.5);
 S.snowC=i===3?1:i===0?Math.max(0,1-(d-1)/2.5)*.8:0;G.freezeInstant=1;lastS=i;
 msg(`It is now ${SNAME[i]}, day ${d}`,'#cfe8ff');return true}
export function seasonInfo(){const q=season();return`${SNAME[q.s]}, day ${q.day} of ${SEASON_DAYS} (year ${q.year+1})`}

// a note when a new season begins
let lastS=-1;export function seasonNotes(){const q=season();if(lastS<0){lastS=q.s;return}if(q.s!==lastS){lastS=q.s;msg({spring:'Spring arrives: the thaw begins',summer:'Summer arrives: long, hot days ahead',fall:'Fall arrives: the leaves are turning',winter:'Winter arrives: stock up, the cold is coming'}[q.name],'#e8d8a8')}}
