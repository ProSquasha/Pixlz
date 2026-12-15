// Pixlz — shared helpers: math, seeded random, Perlin noise
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export function mulberry32(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function hash2(x,y,s=0){let h=(x*374761393+y*668265263+s*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
export function makeNoise(seed){
 const r=mulberry32(seed),perm=[];for(let i=0;i<256;i++)perm[i]=i;
 for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));const t=perm[i];perm[i]=perm[j];perm[j]=t}
 const p=new Uint8Array(512);for(let i=0;i<512;i++)p[i]=perm[i&255];
 const GX=[1,-1,1,-1,1,-1,0,0],GY=[1,1,-1,-1,0,0,1,-1];
 const fade=t=>t*t*t*(t*(t*6-15)+10);
 function n2(x,y){const X=Math.floor(x),Y=Math.floor(y);x-=X;y-=Y;const xi=X&255,yi=Y&255,u=fade(x),v=fade(y);
  const a=p[p[xi]+yi]&7,b=p[p[xi+1]+yi]&7,c=p[p[xi]+yi+1]&7,d=p[p[xi+1]+yi+1]&7;
  const ga=GX[a]*x+GY[a]*y,gb=GX[b]*(x-1)+GY[b]*y,gc=GX[c]*x+GY[c]*(y-1),gd=GX[d]*(x-1)+GY[d]*(y-1);
  const x1=ga+(gb-ga)*u,x2=gc+(gd-gc)*u;return(x1+(x2-x1)*v)*1.1}
 function fbm(x,y,o=4){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){s+=a*n2(x*f,y*f);n+=a;a*=.5;f*=2}return s/n}
 return{n2,fbm}}
export function hexRGB(c){const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]}
export function shade(c,f){const[r,g,b]=hexRGB(c);const k=v=>Math.max(0,Math.min(255,Math.round(v*f)));return'#'+((1<<24)|(k(r)<<16)|(k(g)<<8)|k(b)).toString(16).slice(1)}
