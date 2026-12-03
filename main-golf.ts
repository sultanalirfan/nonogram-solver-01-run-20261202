import{mkdirSync,readdirSync,readFileSync,writeFileSync}from'node:fs';
import{join}from'node:path';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output',U=0,F=1,E=2;
let G=0;const K=8e5;let Q=0;const $=(a)=>[...a].reverse(),A8=Int8Array,F6=Float64Array,I3=Int32Array,U8=Uint8Array;
function D(l,c,w,B){
const L=l.length,k=c.length,a=new I3(L+1),pr=new F6(L+1);
pr[0]=1;
for(let i=0;i<L;i++){a[i+1]=a[i]+(l[i]==E);if(!B)pr[i+1]=pr[i]*w[i]}
const nE=(x,y)=>a[y]-a[x]==0,W1=L+1,f=new F6((k+1)*W1);
f[0]=1;
for(let i=0;i<L;i++)f[i+1]=l[i]!=F?f[i]*(B?1:1-w[i]):0;
for(let j=1;j<=k;j++){const n=c[j-1];
for(let i=1;i<=L;i++){let s=0;
if(l[i-1]!=F)s+=B?f[j*W1+i-1]:f[j*W1+i-1]*(1-w[i-1]);
const t=i-n;
if(t>=0&&nE(t,i)){const v=B?1:pr[i]/pr[t];
if(j==1)s+=B?f[t]:f[t]*v;
else if(t>=1&&l[t-1]!=F)s+=B?f[(j-1)*W1+t-1]:(f[(j-1)*W1+t-1]*(1-w[t-1])*v)}
f[j*W1+i]=B?s?1:0:s}}
f.a=a;f.p=pr;return f}
function S(l,c,o){
const L=l.length,k=c.length,f=D(l,c,0,1),R=D($(l),$(c),0,1),W1=L+1;
const bw=(j,i)=>R[(k-j)*W1+L-i],nE=(x,y)=>f.a[y]-f.a[x]==0;
if(!f[k*W1+L])return 0;
const e2=new U8(L),m=new I3(L+1);
for(let t=0;t<L;t++){if(l[t]==F)continue;
for(let j=0;j<=k;j++)if(f[j*W1+t]&&bw(j,t+1)){e2[t]=1;break}}
for(let j=0;j<k;j++){const n=c[j];
for(let s=0;s+n<=L;s++){if(!nE(s,s+n))continue;
const z=j==0?f[s]:s>=1&&l[s-1]!=F&&f[j*W1+s-1];if(!z)continue;
const e=s+n,r=j==k-1?bw(k,e):e<L&&l[e]!=F&&bw(j+1,e+1);if(!r)continue;
m[s]++;m[e]--}}
let r=0;
for(let t=0;t<L;t++){r+=m[t];const a2=r>0,e3=e2[t]==1;
if(!a2&&!e3)return 0;
o[t]=a2&&e3?U:a2?F:E}
return 1}
function T(p,g){
const{width:A,height:B,rows:Y,cols:Z}=p;
const b1=new A8(A),o1=new A8(A),b2=new A8(B),o2=new A8(B),d1=new U8(B).fill(1),d2=new U8(A).fill(1);
let w=0;
const J=(r)=>{let ch=0;
for(let y=0;y<(r?B:A);y++){
if(r?!d1[y]:!d2[y])continue;
if(r)d1[y]=0;else d2[y]=0;
const n=r?A:B,bu=r?b1:b2,ou=r?o1:o2,cl=(r?Y:Z)[y];
let u=0;
for(let t=0;t<n;t++){bu[t]=g[r?y*A+t:t*A+y];if(bu[t]==U)u++}
if(!u)continue;
if(++w>1e9)return-2;
if(!S(bu,cl,ou))return-1;
for(let t=0;t<n;t++)if(ou[t]!=bu[t]){g[r?y*A+t:t*A+y]=ou[t];if(r)d2[t]=1;else d1[t]=1;ch=1}}
return ch};
for(let m=1;m;){m=0;let a=J(1);if(a<0){Q=w;return a==-1?0:2}if(a)m=1;let b=J(0);if(b<0){Q=w;return b==-1?0:2}if(b)m=1}
for(let i=0;i<g.length;i++)if(g[i]==U){Q=w;return 2}
for(let r=0;r<2;r++)for(let y=0;y<(r?B:A);y++){const bu=r?b1:b2,ou=r?o1:o2,n=r?A:B;
for(let t=0;t<n;t++)bu[t]=g[r?y*A+t:t*A+y];
if(!S(bu.subarray(0,n),(r?Y:Z)[y],ou.subarray(0,n))){Q=w;return 0}}
Q=w;return 1}
function M(l,c,w){
const L=l.length,k=c.length,f=D(l,c,w,0),R=D($(l),$(c),$(w),0),W1=L+1,pr=f.p;
const bw=(j,i)=>R[(k-j)*W1+L-i],nE=(x,y)=>f.a[y]-f.a[x]==0;
const t0=f[k*W1+L];
if(!t0||!isFinite(t0))return null;
const m=new F6(L);
for(let j=0;j<k;j++){const n=c[j];
for(let s=0;s+n<=L;s++){if(!nE(s,s+n))continue;
const e=s+n,v=pr[e]/pr[s];
const x=j==0?f[s]:s>=1&&l[s-1]!=F?f[j*W1+s-1]*(1-w[s-1]):0;
if(!x)continue;
const z=j==k-1?bw(k,e):e<L&&l[e]!=F?bw(j+1,e+1)*(1-w[e]):0;
if(!z)continue;
const q=x*z*v/t0;
for(let t=s;t<e;t++)m[t]+=q}}
return m}
function P(p,g,B){
let w=0;
const t=(c,v)=>{const n=g.slice();n[c]=v;const s=T(p,n);w+=Q;return[s,n]};
let s=T(p,g);w+=Q;
if(s!=2||w>B)return[s,w];
for(let m=1;m;){m=0;
for(let c=0;c<g.length;c++){
if(g[c]!=U)continue;
const a=t(c,F);
if(a[0]==1){g.set(a[1]);return[1,w]}
const b=t(c,E);
if(w>B)return[2,w];
if(b[0]==1&&a[0]==0){g.set(b[1]);return[1,w]}
if(a[0]==0&&b[0]==0)return[0,w];
let ch=0;
if(a[0]==0){g.set(b[1]);ch=1}
else if(b[0]==0){g.set(a[1]);ch=1}
else{for(let i=0;i<g.length;i++)if(g[i]==U&&a[1][i]!=U&&a[1][i]==b[1][i]){g[i]=a[1][i];ch=1}
if(ch){const r=T(p,g);w+=Q;if(r!=2)return[r,w]}}
if(ch)m=1}}
return[2,w]}
function X(p,J){
const{width:W,height:H,rows:Y,cols:Z}=p,g=new A8(W*H),A=new F6(W*H).fill(.5),D=A.slice();
let y=0,bl=null;
const s=()=>{const r=T(p,g);y+=Q;G+=Q;return r};
const z=new A8(Math.max(W,H)),q=new F6(Math.max(W,H));
const V=(r)=>{for(let y2=0;y2<(r?H:W);y2++){
for(let t=0;t<(r?W:H);t++){z[t]=g[r?y2*W+t:t*W+y2];q[t]=Math.min(.999,Math.max(.001,(r?D:A)[r?y2*W+t:t*W+y2]))}
const m=M(z.subarray(0,r?W:H),(r?Y:Z)[y2],q.subarray(0,r?W:H));
if(!m)return 0;
for(let t=0;t<(r?W:H);t++){const w=q[t],u=m[t]/w,e=(1-m[t])/(1-w),K=r?A:D;K[r?y2*W+t:t*W+y2]=.5*K[r?y2*W+t:t*W+y2]+.5*(u/(u+e))}}
return 1};
if(s()==1)return g;
const bs=g.slice();
for(const TH of[.998,.9999,.99999]){
g.set(bs);A.fill(.5);D.fill(.5);
let ok=1;
for(let rd=0;rd<2;rd++){
for(let b=0;b<(rd?10:30);b++)if(!V(1)||!V(0)){ok=0;break}
if(!ok)break;
bl=new F6(W*H);
for(let i=0;i<W*H;i++){const a=A[i]*D[i],e=(1-A[i])*(1-D[i]);bl[i]=a+e==0?.5:a/(a+e)}
const ex=[];
for(let i=0;i<g.length;i++){if(g[i]!=U)continue;const b2=bl[i];
if(b2>=TH)ex.push([i,F,b2]);else if(b2<=1-TH)ex.push([i,E,1-b2])}
if(!ex.length)break;
ex.sort((a,b)=>b[2]-a[2]);
for(let st=0;st<ex.length;st+=64){
const gr=ex.slice(st,st+64),sn=g.slice();
for(const[i,v]of gr)if(g[i]==U)g[i]=v;
let r=s();
if(r==1)return g;
if(r==0){g.set(sn);
for(const[i,v]of gr){if(g[i]!=U)continue;const s2=g.slice();g[i]=v;const r2=s();
if(r2==0)g.set(s2);else if(r2==1)return g}}
if(y>J){ok=0;break}}
if(!ok)break;
if(s()==1)return g}
if(!ok)continue;
const tr=g.slice(),pr=P(p,tr,J-y);y+=pr[1];G+=pr[1];
if(pr[0]==1)return tr;
if(pr[0]==0)continue;
g.set(tr);
if(s()==1)return g;
break}
if(y>J)return g;
let nd=0;
const L=(r,y2)=>{const n=r?W:H,l=new A8(n);for(let t=0;t<n;t++)l[t]=g[r?y2*W+t:t*W+y2];return l};
const d=()=>{
if(++nd>3000||y>J)return null;
const st=s();
if(st==1)return g.slice();
if(st==0)return null;
const cs=[];
for(let r=0;r<2;r++)for(let y2=0;y2<(r?H:W);y2++){
const ln=L(r,y2);let u=0,f=-1;
for(let t=0;t<ln.length;t++)if(ln[t]==U){u++;if(f<0)f=t}
if(u)cs.push([r,y2,u,f,ln])}
cs.sort((a,b)=>a[2]-b[2]);
if(!cs.length)return null;
const c=cs[0],cl3=c[0]?c[1]*W+c[3]:c[3]*W+c[1];
const sn=g.slice(),cb=bl?bl[cl3]:.5;
for(const v of cb>=.5?[F,E]:[E,F]){g.set(sn);g[cl3]=v;const s3=d();if(s3)return s3;if(y>J||nd>3000){g.set(sn);return null}}
g.set(sn);return null};
return d()??g}
for(const id of readdirSync(I).sort()){
const ls=readFileSync(join(I,id,'puzzle.txt'),'utf8').trim().split('\n'),[W,H]=ls[0].split(' ').map(Number);
const cl=(l)=>l.trim()=='0'?[]:l.trim().split(/\s+/).map(Number);
const Y=ls.slice(1,1+H).map(cl),Z=ls.slice(1+H,1+H+W).map(cl);
const rm=K-G,bd=Math.max(5e4,Math.min(6e5,rm)),s3=X({width:W,height:H,rows:Y,cols:Z},bd),o=[];
for(let y=0;y<H;y++){let r='';for(let x=0;x<W;x++)r+=s3[y*W+x]==F?'#':'.';o.push(r)}
mkdirSync(join(O,id),{recursive:true});
writeFileSync(join(O,id,'solution.txt'),o.join('\n')+'\n')}
