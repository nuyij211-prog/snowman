// 굴리는 눈덩이와 눈 표면 (쌓은 뒤의 조각은 clay.js)
import * as T from 'three';
const hash=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295};
const sm=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
export function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=sm(x-X),v=sm(y-Y),w=sm(z-Z),h=(a,b,c)=>hash(X+a,Y+b,Z+c);
  return mix(mix(mix(h(0,0,0),h(1,0,0),u),mix(h(0,1,0),h(1,1,0),u),v),mix(mix(h(0,0,1),h(1,0,1),u),mix(h(0,1,1),h(1,1,1),u),v),w)}

// 멀리 갈수록 땅이 둥글게 말려 내려가는 화면
T.ShaderChunk.project_vertex=T.ShaderChunk.project_vertex.replace('gl_Position =','float bend=max(0.,-mvPosition.z-15.);mvPosition.y-=bend*bend*.0024;\ngl_Position =');
// 눈 표면: 폭신한 굴곡과 잔알갱이. ink(3차원 색 칸)가 있으면 색이 눈에 스민 것처럼 알갱이가 비쳐 보인다
export function snowy(m,{ink=null,amp=1}={}){const u=m.userData;u.k={value:1};u.org={value:new T.Vector3()};u.box={value:new T.Vector3(1,1,1)};m.customProgramCacheKey=()=>'snow'+!!ink+amp;m.onBeforeCompile=s=>{s.uniforms.uK=u.k;if(ink){s.uniforms.uInk={value:ink};s.uniforms.uOrg=u.org;s.uniforms.uBox=u.box}
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vS;uniform float uK;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=position*uK;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vS;uniform mat3 normalMatrix;${ink?'uniform highp sampler3D uInk;uniform vec3 uOrg,uBox;':''}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 g3(vec3 p){float a=n3(p);return vec3(n3(p+vec3(.12,0,0))-a,n3(p+vec3(0,.12,0))-a,n3(p+vec3(0,0,.12))-a)/.12;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>\nfloat dyed=0.;vec3 vivid=vec3(0.);${ink?`vec4 I=texture(uInk,(vS-uOrg)/uBox);if(I.a>.004){vec3 c=pow(I.rgb/I.a,vec3(2.2));float fine=n3(vS*42.+40.)*.5+n3(vS*90.+40.)*.5,soft=n3(vS*9.+40.);
    dyed=I.a;c*=mix(.97,1.07,soft);c+=c*.1*(fine-.4);vivid=c*I.a;diffuseColor.rgb=mix(diffuseColor.rgb,c,I.a*(1.-(.05+.22*dot(c,vec3(.33)))*smoothstep(.35,.85,fine)));}`:''}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vivid*.17;')   // 그늘에서도 색이 탁해지지 않게
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nfloat far=1./(1.+vViewPosition.z*vViewPosition.z*.0016);normal=normalize(normal-normalMatrix*(g3(vS*2.6+40.)*.075+g3(vS*8.+40.)*(.05-.012*dyed)*far+g3(vS*24.+40.)*(.035+.022*dyed)*far*far)*${amp.toFixed(2)});`)};return m}

// 그물 두 겹: 모양은 성긴 그물이 정하고, 고운 그물이 그 사이를 메운다
const M=33,Q=2,N=M*Q;
const net=(()=>{
  const ico=new T.IcosahedronGeometry(1,0).attributes.position.array;
  const grid=(L)=>{const map=new Map(),P=[],I=[],at=[];for(let f=0;f<20;f++){const v=[...ico.slice(f*9,f*9+9)],id=(i,j)=>{const u=i/L,w=j/L,p=[0,1,2].map(e=>v[e]+(v[3+e]-v[e])*u+(v[6+e]-v[e])*w),k=p.map(x=>Math.round(x*2e4)).join();let n=map.get(k);if(n===undefined){n=P.length/3;map.set(k,n);const l=Math.hypot(...p);P.push(p[0]/l,p[1]/l,p[2]/l)}return n};
    const row=[];for(let i=0;i<=L;i++){row[i]=[];for(let j=0;j<=L-i;j++)row[i][j]=id(i,j)}at.push(row);for(let i=0;i<L;i++)for(let j=0;j<L-i;j++){I.push(row[i][j],row[i+1][j],row[i][j+1]);if(i+j<L-1)I.push(row[i+1][j],row[i+1][j+1],row[i][j+1])}}return{P:new Float32Array(P),I:new Uint32Array(I),at,n:P.length/3}};
  const C=grid(M),F=grid(N),who=new Uint16Array(F.n*3),wt=new Float32Array(F.n*3);
  for(let f=0;f<20;f++)for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++){const k=F.at[f][i][j]*3,a=i/Q|0,b=j/Q|0,u=i%Q/Q,w=j%Q/Q,g=C.at[f],up=u+w<=1,t=up?[[a,b,1-u-w],[a+1,b,u],[a,b+1,w]]:[[a+1,b+1,u+w-1],[a,b+1,1-u],[a+1,b,1-w]];t.forEach(([x,y,z],e)=>{who[k+e]=g[x]?.[y]??0;wt[k+e]=z})}
  const cnt=new Uint32Array(C.n+1);for(const i of C.I)cnt[i+1]++;for(let i=0;i<C.n;i++)cnt[i+1]+=cnt[i];const at=cnt.slice(),vf=new Uint32Array(C.I.length);C.I.forEach((v,k)=>{vf[at[v]++]=k/3|0});
  return{n:C.n,P:C.P,I:C.I,cnt,vf,F,who,wt}})();

export class Snow{
  constructor(seed){
    const{n,P,F}=net,m=F.n;this.n=n;this.r=1;this.c=new T.Vector3();this.p=new Float32Array(n*3);this.nor=new Float32Array(n*3);this.fp=new Float32Array(m*3);this.fn=new Float32Array(m*3);
    for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],k=1+(noise(x*2.3+seed,y*2.3,z*2.3)-.5)*.07+(noise(x*5+seed,y*5,z*5)-.5)*.028;this.p[i*3]=x*k;this.p[i*3+1]=y*k;this.p[i*3+2]=z*k}
    const g=this.g=new T.BufferGeometry();g.setIndex(new T.BufferAttribute(F.I,1));g.setAttribute('position',new T.BufferAttribute(this.fp,3));g.setAttribute('normal',new T.BufferAttribute(this.fn,3));
    this.mesh=new T.Mesh(g,snowy(new T.MeshLambertMaterial({color:0xffffff,shadowSide:T.FrontSide})));this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.shape();
  }
  // 성긴 그물이 바뀌면 고운 그물을 그 면 위에 다시 펼친다
  shape(){const{p,nor,fp,fn}=this,{I,cnt,vf,who,wt}=net;
    for(let i=0;i<this.n;i++){let x=0,y=0,z=0;for(let k=cnt[i];k<cnt[i+1];k++){const f=vf[k]*3,a=I[f]*3,b=I[f+1]*3,c=I[f+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];x+=uy*vz-uz*vy;y+=uz*vx-ux*vz;z+=ux*vy-uy*vx}const l=Math.hypot(x,y,z)||1;nor[i*3]=x/l;nor[i*3+1]=y/l;nor[i*3+2]=z/l}
    for(let j=0;j<fp.length;j+=3){const a=who[j]*3,b=who[j+1]*3,c=who[j+2]*3,u=wt[j],v=wt[j+1],w=wt[j+2];for(let e=0;e<3;e++){fp[j+e]=p[a+e]*u+p[b+e]*v+p[c+e]*w;fn[j+e]=nor[a+e]*u+nor[b+e]*v+nor[c+e]*w}}
    this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}
  // 굴러온 크기와 방향을 그대로 굳혀서 조각할 덩어리로 만든다
  bake(r,q,c){this.r=r;this.c.copy(c);const v=new T.Vector3(),p=this.p;for(let i=0;i<this.n;i++){v.fromArray(p,i*3).multiplyScalar(r).applyQuaternion(q).add(c);v.toArray(p,i*3)}
    this.mesh.material.userData.k.value=1;this.mesh.scale.setScalar(1);this.mesh.quaternion.identity();this.mesh.position.set(0,0,0);this.shape()}
  // 첫 버전 저장본 읽기: 모양을 되살리고 색을 돌려준다
  load(d){const a=new Int16Array(un(d.p)),b=new Uint8Array(un(d.k));if(a.length!==this.p.length||b.length!==this.fp.length/3*4)throw Error('size');this.r=d.r;this.c.fromArray(d.c);this.p.set(Array.from(a,v=>v/4000));this.shape();return b}
}
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
