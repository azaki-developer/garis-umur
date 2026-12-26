// Finds the age scale (2 4 6 9 12 15 18 24 months, 3 4 5 6 years) in a picture of the chart, on the phone itself.
// It does not read the digits. It looks for a row of small text with exactly these distances between them.
const M=[2,4,6,9,12,15,18,24];
// two kinds of sheets: distances in months, or the same distance between all printed numbers
const KINDS=[{u:M,tol:.3,sure:.12,near:.8,eq:false},{u:[0,1,2,3,4,5,6,7],tol:.1,sure:.05,near:.3,eq:true}];
const med=a=>[...a].sort((p,q)=>p-q)[a.length>>1];
// dark text on a lighter ground, also with shadows in the photo
function ink(g,w,h){const W=w+1,I=new Float64Array(W*(h+1));for(let y=0;y<h;y++){let s=0;for(let x=0;x<w;x++){s+=g[y*w+x];I[(y+1)*W+x+1]=I[y*W+x+1]+s}}
 const r=Math.max(8,Math.round(Math.max(w,h)/70)),o=new Uint8Array(w*h);for(let y=0;y<h;y++){const a=Math.max(0,y-r),b=Math.min(h,y+r+1);for(let x=0;x<w;x++){const c=Math.max(0,x-r),d=Math.min(w,x+r+1);if(g[y*w+x]<(I[b*W+d]-I[a*W+d]-I[b*W+c]+I[a*W+c])/((b-a)*(d-c))*.86-2)o[y*w+x]=1}}return o}
// connected dark spots that have the size of a digit
function spots(o,w,h){const st=new Int32Array(w*h),out=[],top=Math.max(w,h)*.045;for(let i=0;i<o.length;i++){if(o[i]!==1)continue;let n=0,k=0,x0=w,x1=0,y0=h,y1=0;st[n++]=i;o[i]=2;
  while(n){const p=st[--n],x=p%w,y=(p-x)/w;k++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&o[Y*w+X]===1){o[Y*w+X]=2;st[n++]=Y*w+X}}}
  const H=y1-y0+1,B=x1-x0+1;if(H>=6&&H<=top&&B<=H*2.4&&k>=H)out.push({x0,x1,y0,y1,h:H})}return out}
// neighbours on one line become one piece of text; only pieces with the length of 1 or 2 digits stay
function pieces(c){c.sort((a,b)=>a.x0-b.x0);const used=new Uint8Array(c.length),out=[];for(let i=0;i<c.length;i++){if(used[i])continue;const t={...c[i],n:1};used[i]=1;for(let j=i+1;j<c.length;j++){const d=c[j];if(d.x0-t.x1>t.h*.75)break;if(used[j])continue;const ov=Math.min(t.y1,d.y1)-Math.max(t.y0,d.y0);if(ov>.55*Math.min(t.h,d.h)&&d.h<t.h*1.6&&t.h<d.h*1.6){t.x1=Math.max(t.x1,d.x1);t.y0=Math.min(t.y0,d.y0);t.y1=Math.max(t.y1,d.y1);t.h=Math.max(t.h,d.h);t.n++;used[j]=1}}
  const b=t.x1-t.x0+1;if(b<=t.h*2.5)out.push({x:(t.x0+t.x1)/2,y:(t.y0+t.y1)/2,h:t.h,b})}return out}
// least squares: x=(a+b*m)/(1+c*m), so that a photo from the side also fits
function solve(A,v){const n=v.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[v[i],v[p]]=[v[p],v[i]];if(Math.abs(A[i][i])<1e-12)return null;for(let r=0;r<n;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let k=i;k<n;k++)A[r][k]-=f*A[i][k];v[r]-=f*v[i]}}return v.map((q,i)=>q/A[i][i])}
function lsq(R,y){const n=R[0].length,A=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>R.reduce((s,r)=>s+r[i]*r[j],0)));return solve(A,Array.from({length:n},(_,i)=>R.reduce((s,r,k)=>s+r[i]*y[k],0)))}
function fitX(p,s){const q=lsq(p.map(([m,t])=>[1,m/10,-m/10*t.x/s]),p.map(([,t])=>t.x/s));return q&&(m=>s*(q[0]+q[1]*m/10)/(1+q[2]*m/10))}
function fitY(p){const q=lsq(p.map(([,t])=>[1,t.x/1e3]),p.map(([,t])=>t.y));return q&&{c:q[0],d:q[1]/1e3}}
function rows(T,w,h){const cell=Math.max(w,h)/60,grid=new Map(),key=(x,y)=>Math.floor(x/cell)*4096+Math.floor(y/cell);T.forEach(t=>{const k=key(t.x,t.y);grid.has(k)?grid.get(k).push(t):grid.set(k,[t])});
 const near=(x,y,tx,ty,H)=>{let best=null,bd=1;for(let i=Math.floor((x-tx)/cell);i<=Math.floor((x+tx)/cell);i++)for(let j=Math.floor((y-ty)/cell);j<=Math.floor((y+ty)/cell);j++)for(const t of grid.get(i*4096+j)||[]){if(t.h>H*1.45||t.h<H/1.45)continue;const e=Math.max(Math.abs(t.x-x)/tx,Math.abs(t.y-y)/ty);if(e<bd){bd=e;best=t}}return best};
 const found=[],P=[[0,7],[0,6],[1,7],[1,6],[2,7],[0,5]];
 for(const A of T)for(const B of T){const dx=B.x-A.x;if(dx<w*.18||Math.abs(B.y-A.y)>dx*.22||B.h>A.h*1.4||A.h>B.h*1.4||B.b<A.b*1.25)continue;
  for(const K of KINDS)for(const[i,j]of P){const U=K.u,b=dx/(U[j]-U[i]),a=A.x-b*U[i],xe=a+b*U[7];if(xe-a-b*U[0]<w*.25||xe>w*1.02||a+b*U[0]<0)continue;const sl=(B.y-A.y)/dx,H=Math.max(A.h,B.h);let hit=[],miss=0;
   for(let k=0;k<8&&miss<2;k++){const x=a+b*U[k],t=k===i?A:k===j?B:near(x,A.y+sl*(x-A.x),b*K.near,H*.9,H);if(t)hit.push([U[k],t,k]);else miss++}
   if(miss>1)continue;const one=hit.filter(q=>q[2]<4).map(([,t])=>t.b/t.h),two=hit.filter(q=>q[2]>3).map(([,t])=>t.b/t.h);if(med(two)<med(one)*1.35)continue;const wide=Math.min(...two)>Math.max(...one)*1.1; // 12 15 18 24 are wider than 2 4 6 9
   const f=fitX(hit,w),q=fitY(hit);if(!f||!q)continue;const step=(f(U[7])-f(U[0]))/(U[7]-U[0]),e=Math.max(...hit.map(([m,t])=>Math.abs(f(m)-t.x)/step)),ey=Math.max(...hit.map(([,t])=>Math.abs(q.c+q.d*t.x-t.y)/H));
   if(!(e<K.tol&&ey<.6))continue;found.push({wide,f,q,step,H,K,hit,sure:hit.length===8&&e<K.sure&&ey<.35,score:hit.length-e/K.tol-ey,near})}}
 return found.sort((p,q)=>q.score-p.score)}
function finish(r,w){const x={},K=r.K;M.forEach((m,k)=>x[m]=r.f(K.u[k]));r.hit.forEach(([,t,k])=>x[M[k]]=t.x);let best=null; // years: four numbers with equal distances after 24
 const lo=r.step*(K.eq?.75:1.2),hi=r.step*(K.eq?1.3:12.5),ds=r.step*(K.eq?.02:.12),tx=r.step*(K.eq?.12:.5),E=r.f(K.u[7]);
 for(let d=lo;d<hi;d+=ds){let n=0,e=0;const g=[];for(let k=1;k<5;k++){const X=E+d*k;if(X>w)break;const t=r.near(X,r.q.c+r.q.d*X,tx,r.H*.8,r.H);if(t&&t.b<t.h*1.2){n++;e+=Math.abs(t.x-X)/r.step;g.push([k,t.x])}}if(n===4&&(!best||e<best.e))best={e,g}}
 if(best)best.g.forEach(([k,X])=>x[24+12*k]=X);return{x,c:r.q.c,d:r.q.d}}
export function detectGray(g,w,h,turn=0){const T=pieces(spots(ink(g,w,h),w,h));if(T.length>2500)return null;const R=rows(T,w,h);if(!R.length)return null;const A=R.find(r=>r.wide),mid=w/2;if(!A)return null;const ya=A.q.c+A.q.d*mid;
 // the form has the scale twice, above and below: with both, the line can follow a photo that is not straight
 const at=r=>r.f(A.K.u[4]),gap=A.step*(A.K.eq?1:3),off=r=>Math.abs(at(r)-at(A)+A.q.d*(r.q.c+r.q.d*mid-ya)); // how far the 12 is from a right angle
 const B=R.find(r=>r.K===A.K&&(r.wide||off(r)<gap*.45)&&Math.abs(r.q.c+r.q.d*mid-ya)>h*.25&&Math.abs(r.step/A.step-1)<.3&&Math.abs(r.f(A.K.u[4])-A.f(A.K.u[4]))<w*.2);
 const F=[A,B].filter(Boolean).map(r=>finish(r,w));
 // a row without the years can be chance: better no line than a wrong line
 if(!F.some(r=>r.x[72])&&!(turn===0&&B&&A.sure&&B.sure))return null;
 return F.sort((p,q)=>p.c+p.d*mid-q.c-q.d*mid)}
// src: image or canvas. turns: quarter turns to try. Gives {turn,rows} in pixels of the (turned) picture, or null
export async function findScale(src,W,H,turns=[0,1,3,2]){const s=Math.min(2,2400/Math.max(W,H));for(const turn of turns){const c=document.createElement('canvas'),q=turn%2,w=Math.round((q?H:W)*s),h=Math.round((q?W:H)*s);c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.translate(w/2,h/2);x.rotate(turn*Math.PI/2);x.drawImage(src,-W*s/2,-H*s/2,W*s,H*s);
  const d=x.getImageData(0,0,w,h).data,g=new Uint8Array(w*h);for(let i=0;i<g.length;i++)g[i]=Math.max(d[i*4],d[i*4+1],d[i*4+2]) /* the brightest colour: black text stays dark, a coloured marker pen disappears */;c.width=0;const r=detectGray(g,w,h,turn);if(r)return{turn,rows:r.map(o=>({c:o.c/s,d:o.d,x:Object.fromEntries(Object.entries(o.x).map(([m,v])=>[m,v/s]))}))};await new Promise(k=>setTimeout(k))}return null}
