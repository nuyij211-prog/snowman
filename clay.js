// 조각할 눈덩어리: 속까지 찬 3차원 칸(shape)과, 겉에 칠한 색 칸(ink)
// 붙이기는 눈뭉치를 더하고 깎기는 덜어내므로 팔, 구멍, 고리처럼 어떤 모양도 된다
import * as T from 'three';
import {noise,snowy} from './snow.js';
const NX=100,NY=120,NZ=100,B=20,CX=NX/B,CY=NY/B,CZ=NZ/B,NN=NX*NY*NZ,SY=NX,SZ=NX*NY;      // 모양 칸
const IX=180,IY=216,IZ=180,IB=18,JX=IX/IB,JY=IY/IB,JZ=IZ/IB,BV=IB**3;                      // 색 칸
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export class Clay{
  constructor(gl,view){this.gl=gl;this.G=new T.Group();this.f=new Float32Array(NN);if(!view){this.f0=new Float32Array(NN);this.blob=new Float32Array(NN)}this.org=new T.Vector3();this.h=.06;
    this.ink=new Uint8Array(IX*IY*IZ*4);const t=this.tex=new T.Data3DTexture(this.ink,IX,IY,IZ);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=4;
    const m=this.mat=snowy(new T.MeshLambertMaterial({color:0xffffff,shadowSide:T.FrontSide}),{ink:t});this.chunks=[];
    for(let i=0;i<CX*CY*CZ;i++){const o=new T.Mesh(new T.BufferGeometry(),m);o.castShadow=o.receiveShadow=true;o.visible=false;o.top=o.wide=0;this.chunks.push(o);this.G.add(o)}
    this.dirty=new Set();this.touched=new Set();this.used=new Set();this.wet=new Map();this.up=new Set();this.buf=new Uint8Array(BV*4)}
  frame(bodyR,tall,wide){const h=this.h=Math.max(wide*2.15/NX,tall*1.32/NY);this.org.set(-h*(NX-1)/2,-bodyR*.075-h*3,-h*(NZ-1)/2);this.uni()}
  uni(){const k=this.mat.userData;k.org.value.copy(this.org);k.box.value.set(this.h*NX,this.h*NY,this.h*NZ);this.lim=this.h*3}
  clean(){this.ink.fill(0);this.tex.needsUpdate=true;this.used.clear();this.wet.clear();this.up.clear();this.dirty.clear();this.touched.clear()}
  // 굴려 만든 눈덩이 그물을 칸으로 옮긴다
  fill(list){this.clean();const{f,h,org,lim}=this;f.fill(lim);const best=new Float32Array(NN),d=new Float32Array(NN),st=new Int32Array(NN);
    for(const s of list){best.fill(1e9);d.fill(-lim);const p=s.fp,n=s.fn;
      for(let v=0;v<p.length;v+=3){const x=(p[v]-org.x)/h,y=(p[v+1]-org.y)/h,z=(p[v+2]-org.z)/h,i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
        for(let c=Math.max(0,k-1);c<=k+2&&c<NZ;c++)for(let b=Math.max(0,j-1);b<=j+2&&b<NY;b++)for(let a=Math.max(0,i-1);a<=i+2&&a<NX;a++){const X=a-x,Y=b-y,Z=c-z,q=X*X+Y*Y+Z*Z,e=a+SY*b+SZ*c;if(q<best[e]){best[e]=q;d[e]=(X*n[v]+Y*n[v+1]+Z*n[v+2])*h}}}
      // 바깥 채우기
      let t=0;st[t++]=0;d[0]=lim;best[0]=-1;const go=e=>{if(best[e]===1e9){best[e]=-1;d[e]=lim;st[t++]=e}else if(best[e]>=0&&d[e]>0){best[e]=-1;st[t++]=e}};
      while(t){const e=st[--t],a=e%NX,b=(e/SY|0)%NY,c=e/SZ|0;if(a)go(e-1);if(a<NX-1)go(e+1);if(b)go(e-SY);if(b<NY-1)go(e+SY);if(c)go(e-SZ);if(c<NZ-1)go(e+SZ)}
      for(let e=0;e<NN;e++)f[e]=cl(smin(f[e],d[e],h*.8),-lim,lim)}
    this.all();this.mesh()}
  all(){for(let i=0;i<this.chunks.length;i++)this.dirty.add(i)}
  at(f,x,y,z){const{h,org}=this;x=cl((x-org.x)/h,0,NX-1.001);y=cl((y-org.y)/h,0,NY-1.001);z=cl((z-org.z)/h,0,NZ-1.001);const i=x|0,j=y|0,k=z|0,u=x-i,v=y-j,w=z-k,e=i+SY*j+SZ*k;
    const a=f[e]+(f[e+1]-f[e])*u,b=f[e+SY]+(f[e+SY+1]-f[e+SY])*u,c=f[e+SZ]+(f[e+SZ+1]-f[e+SZ])*u,d=f[e+SZ+SY]+(f[e+SZ+SY+1]-f[e+SZ+SY])*u,m=a+(b-a)*v;return m+(c+(d-c)*v-m)*w}
  grad(f,x,y,z,o){const e=this.h*.9;o.set(this.at(f,x+e,y,z)-this.at(f,x-e,y,z),this.at(f,x,y+e,z)-this.at(f,x,y-e,z),this.at(f,x,y,z+e)-this.at(f,x,y,z-e));const l=o.length();return l>1e-9?o.multiplyScalar(1/l):o.set(0,1,0)}
  // 손가락 아래 표면 찾기. first=true면 획을 시작할 때의 모양을 기준으로
  pick(o,d,first){const f=first?this.f0:this.f,{h,org}=this,hi=[org.x+h*(NX-1),org.y+h*(NY-1),org.z+h*(NZ-1)],lo=org.toArray(),O=o.toArray(),D=d.toArray();let t0=0,t1=1e9;for(let a=0;a<3;a++){let p=(lo[a]-O[a])/D[a],q=(hi[a]-O[a])/D[a];if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q)}if(t0>=t1)return null;
    const V=t=>this.at(f,O[0]+D[0]*t,O[1]+D[1]*t,O[2]+D[2]*t);for(let t=t0;t<t1;t+=h*.6)if(V(t)<0){let a=t-h*.6,b=t;for(let i=0;i<7;i++){const m=(a+b)/2;V(m)<0?b=m:a=m}return new T.Vector3(O[0]+D[0]*b,O[1]+D[1]*b,O[2]+D[2]*b)}return null}
  // ---- 획
  begin(tool){this.f0.set(this.f);if(tool==='add')this.blob.fill(9);this.touched.clear()}
  range(c,r){const{h,org}=this,a=(v,o,n)=>[Math.max(0,Math.floor((v-r-o)/h)),Math.min(n-1,Math.ceil((v+r-o)/h))];return[a(c.x,org.x,NX),a(c.y,org.y,NY),a(c.z,org.z,NZ)]}
  mark([X,Y,Z]){for(let c=Math.floor(Math.max(0,Z[0]-2)/B);c<=Math.min(NZ-1,Z[1]+2)/B;c++)for(let b=Math.floor(Math.max(0,Y[0]-2)/B);b<=Math.min(NY-1,Y[1]+2)/B;b++)for(let a=Math.floor(Math.max(0,X[0]-2)/B);a<=Math.min(NX-1,X[1]+2)/B;a++){const i=(a|0)+CX*((b|0)+CY*(c|0));this.dirty.add(i);this.touched.add(i)}}
  add(c,r){const{f,f0,blob,h,org,lim}=this,k=r*.3,g=this.range(c,r*1.1+k+h*3),[X,Y,Z]=g,s=1.6/r;
    for(let q=Z[0];q<=Z[1];q++)for(let j=Y[0];j<=Y[1];j++)for(let i=X[0];i<=X[1];i++){const x=org.x+i*h,y=org.y+j*h,z=org.z+q*h,e=i+SY*j+SZ*q;let d=Math.hypot(x-c.x,y-c.y,z-c.z)-r;if(d>blob[e]+r*.1)continue;d-=(noise(x*s+7,y*s,z*s)-.5)*r*.16;
      const edge=Math.min(i,NX-1-i,NY-1-j,q,NZ-1-q);d=Math.max(d,(2.5-edge)*h);if(d>=blob[e])continue;blob[e]=d;f[e]=cl(smin(f0[e],d,k),-lim,lim)}
    this.mark(g);this.wipe(c,r*1.1+h)}
  cut(c,r){const{f,h,org,lim}=this,g=this.range(c,r+h*3),[X,Y,Z]=g;for(let q=Z[0];q<=Z[1];q++)for(let j=Y[0];j<=Y[1];j++)for(let i=X[0];i<=X[1];i++){const e=i+SY*j+SZ*q,d=r-Math.hypot(org.x+i*h-c.x,org.y+j*h-c.y,org.z+q*h-c.z);if(d>f[e])f[e]=Math.min(d,lim)}this.mark(g)}
  // 손바닥으로 문지르듯: 모서리 없이 살짝 눌리고 겉이 고르게 된다
  rub(c,r,amt){const{f,h,org,lim}=this,g=this.range(c,r),[X,Y,Z]=g;for(let q=Math.max(1,Z[0]);q<=Math.min(NZ-2,Z[1]);q++)for(let j=Math.max(1,Y[0]);j<=Math.min(NY-2,Y[1]);j++)for(let i=Math.max(1,X[0]);i<=Math.min(NX-2,X[1]);i++){const e=i+SY*j+SZ*q,d=((org.x+i*h-c.x)**2+(org.y+j*h-c.y)**2+(org.z+q*h-c.z)**2)/(r*r);if(d>=1)continue;const w=(1-d)**2,m=(f[e-1]+f[e+1]+f[e-SY]+f[e+SY]+f[e-SZ]+f[e+SZ])/6;f[e]=cl(f[e]+(m-f[e])*w*.12+amt*w,-lim,lim)}this.mark(g)}
  // 문질러 펴기: 튀어나온 곳은 눌리고 패인 곳은 메워진다. 강도가 높을수록 평평해진다
  smooth(c,r,s){const{f,h,org,lim}=this,g=this.range(c,r),[X,Y,Z]=g,x0=Math.max(1,X[0]),x1=Math.min(NX-2,X[1]),y0=Math.max(1,Y[0]),y1=Math.min(NY-2,Y[1]),z0=Math.max(1,Z[0]),z1=Math.min(NZ-2,Z[1]),rr=r*r;
    const each=fn=>{for(let q=z0;q<=z1;q++)for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const x=org.x+i*h,y=org.y+j*h,z=org.z+q*h,d=((x-c.x)**2+(y-c.y)**2+(z-c.z)**2)/rr;if(d<1)fn(i+SY*j+SZ*q,(1-d)**2,x,y,z)}};
    // 손 밑 겉면의 평균 위치와 방향
    let nx=0,ny=0,nz=0,px=0,py=0,pz=0,m=0;each((e,w,x,y,z)=>{if(Math.abs(f[e])>h)return;const a=f[e+1]-f[e-1],b=f[e+SY]-f[e-SY],k=f[e+SZ]-f[e-SZ],l=Math.hypot(a,b,k)||1,v=f[e];nx+=a/l*w;ny+=b/l*w;nz+=k/l*w;px+=(x-a/l*v)*w;py+=(y-b/l*v)*w;pz+=(z-k/l*v)*w;m+=w});if(!m)return;
    const l=Math.hypot(nx,ny,nz)/m;nx/=m*l||1;ny/=m*l||1;nz/=m*l||1;px/=m;py/=m;pz/=m;const flat=l>.55?.05+.3*s*s:0,soft=.25+.45*s;
    each((e,w,x,y,z)=>{const a=(f[e-1]+f[e+1]+f[e-SY]+f[e+SY]+f[e-SZ]+f[e+SZ])/6;let v=f[e]+(a-f[e])*w*soft;if(flat){const d=(x-px)*nx+(y-py)*ny+(z-pz)*nz;if(Math.abs(d)<r*.75)v+=(d-v)*w*flat}f[e]=cl(v,-lim,lim)});this.mark(g);this.follow(c,r)}
  // 겉면이 움직인 만큼 칠해 둔 색도 따라온다
  follow(c,r){if(!this.used.size)return;const q=this.h*NX/IX,o=this.org,I=(v,a,n)=>cl(Math.floor((v-a)/q),0,n-1);this.dab(c,r,true,(b,n,e,v,X,Y,Z)=>{const d=this.at(this.f0,X,Y,Z);if(Math.abs(d)<q*1.6||Math.abs(d)>this.lim*.95)return;this.grad(this.f0,X,Y,Z,G);const s=(I(X-G.x*d,o.x,IX)+IX*(I(Y-G.y*d,o.y,IY)+IY*I(Z-G.z*d,o.z,IZ)))*4;if(!this.ink[s+3]&&!this.ink[e+3])return;this.block(b);for(let k=0;k<4;k++)this.ink[e+k]=this.ink[s+k];this.used.add(b);this.up.add(b)})}
  // 깎다가 떨어져 나간 작은 조각은 치운다
  crumbs(){const{f,h,org,lim}=this,seen=new Uint8Array(NN),st=new Int32Array(NN),parts=[];for(let s=0;s<NN;s++){if(seen[s]||f[s]>=0)continue;const cells=[];let t=0;st[t++]=s;seen[s]=1;const go=e=>{if(!seen[e]&&f[e]<0){seen[e]=1;st[t++]=e}};while(t){const e=st[--t];cells.push(e);const a=e%NX,b=(e/SY|0)%NY,c=e/SZ|0;if(a)go(e-1);if(a<NX-1)go(e+1);if(b)go(e-SY);if(b<NY-1)go(e+SY);if(c)go(e-SZ);if(c<NZ-1)go(e+SZ)}parts.push(cells)}
    const big=Math.max(0,...parts.map(p=>p.length)),out=[];for(const p of parts)if(p.length<big*.02){let x=0,y=0,z=0;for(const e of p){f[e]=h*.5;const a=e%NX,b=(e/SY|0)%NY,c=e/SZ|0;x+=a;y+=b;z+=c;this.mark([[a,a],[b,b],[c,c]])}out.push(new T.Vector3(org.x+x/p.length*h,org.y+y/p.length*h,org.z+z/p.length*h))}return out}
  // ---- 색: 투명도까지 담아 칸에 저장(한 획 안에서는 겹쳐도 진해지지 않는다)
  block(b){let w=this.wet.get(b);if(!w){w={base:this.take(b),cov:new Uint8Array(BV)};this.wet.set(b,w)}return w}
  each(b,fn){const a=b%JX*IB,c=(b/JX|0)%JY*IB,d=(b/(JX*JY)|0)*IB;for(let z=0,n=0;z<IB;z++)for(let y=0;y<IB;y++,n+=IB)fn((a+IX*((c+y)+IY*(d+z)))*4,n*4)}
  take(b){const o=new Uint8Array(BV*4);this.each(b,(e,n)=>o.set(this.ink.subarray(e,e+IB*4),n));return o}
  give(b,o){this.each(b,(e,n)=>this.ink.set(o.subarray(n,n+IB*4),e));this.up.add(b)}
  dab(c,r,near,fn){const{org}=this,q=this.h*NX/IX,R=r+q,lo=[],hi=[],N=[IX,IY,IZ],C=c.toArray(),O=org.toArray();for(let a=0;a<3;a++){lo[a]=Math.max(0,Math.floor((C[a]-R-O[a])/q-.5));hi[a]=Math.min(N[a]-1,Math.ceil((C[a]+R-O[a])/q-.5))}
    for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){const X=O[0]+(x+.5)*q,Y=O[1]+(y+.5)*q,Z=O[2]+(z+.5)*q,v=(r-Math.hypot(X-C[0],Y-C[1],Z-C[2]))/q+.5;if(v<=0||near&&Math.abs(this.at(this.f,X,Y,Z))>q*3)continue;
      const b=(x/IB|0)+JX*((y/IB|0)+JY*(z/IB|0)),n=x%IB+IB*(y%IB+IB*(z%IB));fn(b,n,(x+IX*(y+IY*z))*4,Math.min(1,v),X,Y,Z)}}
  paint(c,r,rgb,op){this.dab(c,r,true,(b,n,e,v)=>{if(!rgb&&!this.used.has(b))return;const w=this.block(b),k=v*255|0;if(k<=w.cov[n])return;w.cov[n]=k;const a=k/255*(rgb?op:1),o=w.base,i=n*4;for(let j=0;j<3;j++)this.ink[e+j]=(rgb?rgb[j]*a:0)+o[i+j]*(1-a);this.ink[e+3]=(rgb?255*a:0)+o[i+3]*(1-a);this.used.add(b);this.up.add(b)})}
  wipe(c,r){if(!this.used.size)return;this.dab(c,r,false,(b,n,e,v,X,Y,Z)=>{if(!this.used.has(b)||!this.ink[e+3]||this.at(this.f0,X,Y,Z)<this.h*.35)return;this.block(b);this.ink.fill(0,e,e+4);this.up.add(b)})}
  // 획을 마치며 되돌리기용 이전 상태를 돌려준다
  end(){const u={f:[...this.touched].map(i=>[i,this.grab(this.f0,i)]),k:[...this.wet].map(([b,w])=>[b,w.base])};this.wet.clear();this.touched.clear();return u}
  span(i,fn){const a=i%CX*B,b=(i/CX|0)%CY*B,c=(i/(CX*CY)|0)*B;for(let z=0,n=0;z<B;z++)for(let y=0;y<B;y++,n+=B)fn(a+SY*(b+y)+SZ*(c+z),n)}
  grab(f,i){const o=new Float32Array(B**3);this.span(i,(e,n)=>o.set(f.subarray(e,e+B),n));return o}
  undo(u){for(const[i,o]of u.f){this.span(i,(e,n)=>this.f.set(o.subarray(n,n+B),e));const a=i%CX,b=(i/CX|0)%CY,c=i/(CX*CY)|0;this.mark([[a*B,a*B+B-1],[b*B,b*B+B-1],[c*B,c*B+B-1]])}this.touched.clear();for(const[b,o]of u.k)this.give(b,o);this.flush()}
  flush(){if(this.dirty.size)this.mesh();if(!this.up.size)return;const p=this.gl.properties.get(this.tex).__webglTexture;if(!p||this.gl.properties.get(this.tex).__version!==this.tex.version){this.tex.needsUpdate=true;this.up.clear();return}
    const c=this.gl.getContext();this.gl.state.bindTexture(c.TEXTURE_3D,p);c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL,false);c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);c.pixelStorei(c.UNPACK_ALIGNMENT,4);
    for(const b of this.up){this.each(b,(e,n)=>this.buf.set(this.ink.subarray(e,e+IB*4),n));c.texSubImage3D(c.TEXTURE_3D,0,b%JX*IB,(b/JX|0)%JY*IB,(b/(JX*JY)|0)*IB,IB,IB,IB,c.RGBA,c.UNSIGNED_BYTE,this.buf)}this.up.clear()}
  // ---- 칸을 매끈한 겉면으로
  mesh(){for(const i of this.dirty)this.skin(i);this.dirty.clear()}
  skin(i){const o=this.chunks[i],{f,h,org}=this,x0=i%CX*B,y0=(i/CX|0)%CY*B,z0=(i/(CX*CY)|0)*B,W=B+1,id=Skin,P=[],Q=[],I=[];id.fill(-1);
    for(let z=-1;z<B;z++)for(let y=-1;y<B;y++)for(let x=-1;x<B;x++){const a=x0+x,b=y0+y,c=z0+z;if(a<0||b<0||c<0||a>NX-2||b>NY-2||c>NZ-2)continue;const e=a+SY*b+SZ*c;let m=0;for(let k=0;k<8;k++){const v=f[e+(k&1)+(k&2?SY:0)+(k&4?SZ:0)];K[k]=v;if(v<0)m++}if(m===0||m===8)continue;
      let X=0,Y=0,Z=0,n=0;for(let k=0;k<24;k+=2){const p=E[k],q=E[k+1],u=K[p],v=K[q];if(u<0===v<0)continue;const t=u/(u-v);X+=(p&1)+((q&1)-(p&1))*t;Y+=(p>>1&1)+((q>>1&1)-(p>>1&1))*t;Z+=(p>>2&1)+((q>>2&1)-(p>>2&1))*t;n++}
      id[x+1+W*(y+1+W*(z+1))]=P.length/3;const px=org.x+(a+X/n)*h,py=org.y+(b+Y/n)*h,pz=org.z+(c+Z/n)*h;P.push(px,py,pz);this.grad(f,px,py,pz,G);Q.push(G.x,G.y,G.z)}
    const g=(x,y,z)=>id[x+1+W*(y+1+W*(z+1))];
    if(P.length)for(let z=0;z<B;z++)for(let y=0;y<B;y++)for(let x=0;x<B;x++){const a=x0+x,b=y0+y,c=z0+z,e=a+SY*b+SZ*c,s=f[e]<0,q=(p,r,t,u)=>{if(p<0||r<0||t<0||u<0)return;s?I.push(p,r,t,p,t,u):I.push(p,t,r,p,u,t)};
      if(a<NX-1&&s!==f[e+1]<0)q(g(x,y-1,z-1),g(x,y,z-1),g(x,y,z),g(x,y-1,z));
      if(b<NY-1&&s!==f[e+SY]<0)q(g(x-1,y,z-1),g(x-1,y,z),g(x,y,z),g(x,y,z-1));
      if(c<NZ-1&&s!==f[e+SZ]<0)q(g(x-1,y-1,z),g(x,y-1,z),g(x,y,z),g(x-1,y,z))}
    o.geometry.dispose();o.visible=I.length>0;o.top=o.wide=0;if(!o.visible)return;const G2=o.geometry=new T.BufferGeometry();G2.setAttribute('position',new T.Float32BufferAttribute(P,3));G2.setAttribute('normal',new T.Float32BufferAttribute(Q,3));G2.setIndex(new T.Uint16BufferAttribute(I,1));G2.boundingSphere=new T.Sphere(new T.Vector3(org.x+(x0+B/2)*h,org.y+(y0+B/2)*h,org.z+(z0+B/2)*h),B*h);
    for(let k=0;k<P.length;k+=3){o.top=Math.max(o.top,P[k+1]);o.wide=Math.max(o.wide,Math.hypot(P[k],P[k+2]))}}
  extent(){let top=.5,wide=.3;for(const o of this.chunks)if(o.visible){top=Math.max(top,o.top);wide=Math.max(wide,o.wide)}return{top,wide}}
  save(){const{f,lim}=this,a=new Int8Array(NN);for(let i=0;i<NN;i++)a[i]=Math.round(f[i]/lim*127);return{h:this.h,org:this.org.toArray(),f:a,ink:[...this.used].map(b=>[b,this.take(b)])}}
  load(d){if(d.f.length!==NN)throw Error('size');this.h=d.h;this.org.fromArray(d.org);this.uni();this.clean();for(let i=0;i<NN;i++)this.f[i]=d.f[i]/127*this.lim;for(const[b,o]of d.ink){this.give(b,o);this.used.add(b)}this.up.clear();this.all();this.mesh()}
  // 전당에 올릴 때 쓰는 작은 묶음
  pack(){const{f,h,lim}=this,k=[...this.used].map(b=>[b,this.take(b)]).filter(([,d])=>d.some(v=>v)),o=new Uint8Array(20+NN+k.length*(2+BV*4)),v=new DataView(o.buffer);v.setFloat32(0,1);v.setFloat32(4,h);this.org.toArray().forEach((q,i)=>v.setFloat32(8+i*4,q));for(let i=0;i<NN;i++)o[20+i]=Math.round(cl(f[i]/h/1.6,-1,1)*12)+12;let e=20+NN;for(const[b,d]of k){v.setUint16(e,b);for(let i=0;i<d.length;i++)o[e+2+i]=d[i]>250?255:d[i]&0xf8;e+=2+BV*4}return o}
  unpack(o){const v=new DataView(o.buffer,o.byteOffset,o.length),h=v.getFloat32(4),g=[8,12,16].map(i=>v.getFloat32(i)),n=(o.length-20-NN)/(2+BV*4);if(v.getFloat32(0)!==1||!(h>.01&&h<.3)||!g.every(q=>Math.abs(q)<30)||!Number.isInteger(n)||n<0||n>JX*JY*JZ)throw Error('format');this.h=h;this.org.fromArray(g);this.uni();this.clean();for(let i=0;i<NN;i++)this.f[i]=(Math.min(24,o[20+i])-12)/12*1.6*h;let e=20+NN;for(let i=0;i<n;i++,e+=2+BV*4){const b=v.getUint16(e);if(b>=JX*JY*JZ)throw Error('format');this.give(b,o.subarray(e+2,e+2+BV*4));this.used.add(b)}this.up.clear();this.all();this.mesh()}
  // 첫 버전에서 저장한 그림 옮기기
  dye(s,ink){const q=this.h*NX/IX;for(let i=0;i<ink.length;i+=4)if(ink[i+3]>127){G.fromArray(s.fp,i/4*3);this.dab(G,q*1.5,true,(b,n,e)=>{this.ink[e]=ink[i];this.ink[e+1]=ink[i+1];this.ink[e+2]=ink[i+2];this.ink[e+3]=255;this.used.add(b)})}this.tex.needsUpdate=true}
}
const Skin=new Int32Array((B+1)**3),K=new Float32Array(8),G=new T.Vector3(),E=[0,1,2,3,4,5,6,7,0,2,1,3,4,6,5,7,0,4,1,5,2,6,3,7];
