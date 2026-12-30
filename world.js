// 눈밭: 굴린 자국이 남는 땅, 하늘, 눈 덮인 나무와 바위
import * as T from 'three';
import {noise,snowy} from './snow.js';
export const FIELD=15;
const N=200,S=36,D=S/N,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ground=(x,z)=>{const r=Math.hypot(x,z),k=clamp((r-19)/24,0,1);return(noise(x*.22+9,0,z*.22)-.5)*.42*clamp((19-r)/5,0,1)+k*k*(3-2*k)*(2.6+noise(x*.06,3,z*.06)*2.4)};
const canvasTex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.colorSpace=T.SRGBColorSpace;return t};
const col=c=>new T.Color(c),mat=(c,flat)=>new T.MeshLambertMaterial({color:c,flatShading:!!flat});
export function world(){
  const G=new T.Group();let s0=71;const rnd=()=>(s0=(s0*16807)%2147483647)/2147483647,R=(a,b)=>a+rnd()*(b-a);
  // 가까운 땅: 눌린 만큼 off에 기록
  const W=N+1,off=new Float32Array(W*W),base=new Float32Array(W*W),pos=new Float32Array(W*W*3),nor=new Float32Array(W*W*3),kol=new Float32Array(W*W*3),ix=new Uint32Array(N*N*6),grain=new Float32Array(W*W);
  const lit=col('#ffffff'),dim=col('#e6eefc'),deep=col('#c3d4f3');
  for(let j=0,q=0;j<W;j++)for(let i=0;i<W;i++){const k=j*W+i,x=i*D-S/2,z=j*D-S/2;base[k]=ground(x,z)+(noise(x*1.1,5,z*1.1)-.5)*.1;grain[k]=clamp(noise(x*2.1,1,z*2.1)*.7+noise(x*.5,2,z*.5)*.9-.45,0,1);pos[k*3]=x;pos[k*3+2]=z;if(i<N&&j<N){ix[q++]=k;ix[q++]=k+W;ix[q++]=k+1;ix[q++]=k+1;ix[q++]=k+W;ix[q++]=k+W+1}}
  const g=new T.BufferGeometry();g.setIndex(new T.BufferAttribute(ix,1));const at={};for(const[k,a]of[['position',pos],['normal',nor],['color',kol]])g.setAttribute(k,at[k]=new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage));
  const refresh=(i0,i1,j0,j1)=>{i0=Math.max(0,i0);j0=Math.max(0,j0);i1=Math.min(N,i1);j1=Math.min(N,j1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*W+i;pos[k*3+1]=base[k]+off[k];const t=clamp(-off[k]*13,0,1),a=grain[k];kol[k*3]=(lit.r+(dim.r-lit.r)*a)*(1-t)+deep.r*t;kol[k*3+1]=(lit.g+(dim.g-lit.g)*a)*(1-t)+deep.g*t;kol[k*3+2]=(lit.b+(dim.b-lit.b)*a)*(1-t)+deep.b*t}
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*W+i,h=(a,b)=>{const m=clamp(b,0,N)*W+clamp(a,0,N);return base[m]+off[m]},x=h(i-1,j)-h(i+1,j),z=h(i,j-1)-h(i,j+1),l=Math.hypot(x,2*D,z);nor[k*3]=x/l;nor[k*3+1]=2*D/l;nor[k*3+2]=z/l}
    for(const k in at){at[k].addUpdateRange(j0*W*3,(j1-j0+1)*W*3);at[k].needsUpdate=true}};
  refresh(0,N,0,N);const near=new T.Mesh(g,snowy(new T.MeshLambertMaterial({vertexColors:true}),{amp:.8}));near.receiveShadow=true;near.frustumCulled=false;near.onAfterRender=()=>{for(const k in at)at[k].clearUpdateRanges()};G.add(near);
  const cell=(x,z)=>clamp(Math.round((z+S/2)/D),0,N)*W+clamp(Math.round((x+S/2)/D),0,N);
  const height=(x,z)=>base[cell(x,z)]*.5+ground(x,z)*.5;
  // 눈덩이가 지나간 자리: 가운데는 눌리고 가장자리는 밀려 올라온다
  const press=(x,z,r)=>{const w=Math.max(.38,r*.72),o=w*1.45,dep=Math.min(.11,r*.07),i0=Math.floor((x-o+S/2)/D),i1=Math.ceil((x+o+S/2)/D),j0=Math.floor((z-o+S/2)/D),j1=Math.ceil((z+o+S/2)/D);
    for(let j=Math.max(0,j0);j<=Math.min(N,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(N,i1);i++){const k=j*W+i,d=Math.hypot(i*D-S/2-x,j*D-S/2-z);if(d<w)off[k]=Math.min(off[k]>0?0:off[k],-dep*(1-(d/w)**2));else if(d<o&&off[k]>=0)off[k]=Math.max(off[k],dep*.6*Math.sin((d-w)/(o-w)*Math.PI))}
    refresh(i0-1,i1+1,j0-1,j1+1)};
  const fresh=(x,z)=>off[cell(x,z)]>-.015?1:.4;
  const reset=()=>{off.fill(0);refresh(0,N,0,N)};
  // 먼 언덕
  {const p=new T.PlaneGeometry(200,200,100,100);p.rotateX(-Math.PI/2);const a=p.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setY(i,ground(x,z)-(Math.max(Math.abs(x),Math.abs(z))<17.5?.9:.012))}p.computeVertexNormals();const m=new T.Mesh(p,snowy(mat('#f8faff'),{amp:.8}));m.receiveShadow=true;G.add(m)}
  // 하늘: 결이 있는 흰 구름과 보랏빛 낮은 구름
  const sky=canvasTex(1024,384,(c,w,h)=>{const id=c.createImageData(w,h),top=[70,122,236],bot=[184,228,253],px=(x,y,z)=>noise(x,y,z);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=Math.min(1,y/280),a=x/w*Math.PI*2,X=Math.cos(a)*9,Z=Math.sin(a)*9,A=a+y*.0034;
      let s=px(Math.cos(A)*26,y*.006,Math.sin(A)*26)*.42+px(Math.cos(A)*60,y*.01,Math.sin(A)*60)*.16+px(X*.9,y*.013+7,Z*.9)*.5;s=clamp((s-.52)*3.6,0,1)*clamp(1.35-y/260,0,1);const l=clamp((px(X*1.3,y*.055+20,Z*1.3)-.68)*7,0,1)*clamp((y-150)/40,0,1);
      const q=(y*w+x)*4;for(let e=0;e<3;e++){let v=top[e]+(bot[e]-top[e])*t;v+=(255-v)*s*.9;v+=([222,214,246][e]-v)*l*.85;id.data[q+e]=v}id.data[q+3]=255}c.putImageData(id,0,0)});
  sky.wrapS=T.RepeatWrapping;const dome=new T.Mesh(new T.CylinderGeometry(92,92,74,48,1,true),(()=>{const m=new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;')};return m})());dome.position.y=30;G.add(dome);
  // 나무와 바위
  const bark=mat('#9a6a48'),pine=['#62ab80','#6fb688','#569c77'].map(c=>mat(c)),cap=mat('#ffffff'),stone=mat('#b3bccd'),hide=[],block=[];
  const put=(o,x,z,r,w)=>{o.position.set(x,ground(x,z)-.05,z);o.traverse(m=>{m.castShadow=m.receiveShadow=true});G.add(o);hide.push({o,x,z,r,v:1});if(w)block.push({x,z,w,o})};
  // 도톰하게 처진 가지 세 단, 위에는 물결 모양으로 덮인 눈
  const lathe=(pts,wave)=>{const g=new T.LatheGeometry([...pts].reverse().map(p=>new T.Vector2(...p)),40),a=g.attributes.position,n=pts.length;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),r=Math.hypot(x,z);if(r<.01)continue;const t=Math.atan2(z,x),k=i%n,e=wave(1-k/(n-1),t);a.setXYZ(i,x*(1+e[0]),a.getY(i)+e[1],z*(1+e[0]))}g.computeVertexNormals();return g};
  const tiers=[[1.0,1.5,1.75],[1.95,1.18,1.5],[2.8,.84,1.35]].map(([y,r,h],j)=>[y,lathe([[0,-.02],[r*.8,-.06],[r*.97,-.04],[r,.06],[r*.93,.2],[r*.66,h*.4],[r*.34,h*.72],[r*.1,h*.96],[.001,h]].reverse(),(k,t)=>{const s=k>.4?(k-.4)/.6:0;return[Math.cos(t*8+j)*.045*s,Math.cos(t*8+j)*-.05*s]}),lathe([[.001,h+.1],[r*.12,h+.05],[r*.27,h*.9],[r*.5,h*.7],[r*.74,h*.5],[r*.93,h*.33],[r*.97,h*.25],[r*.92,h*.19],[r*.6,h*.3]],(k,t)=>{const s=k>.45&&k<.95?1:0,q=Math.cos(t*5+j*2);return[q*.05*s,q*-.09*s]})]),stem=new T.CylinderGeometry(.2,.3,1.2,16);
  const tree=(x,z,k,w)=>{const t=new T.Group(),M=(g,m,y)=>{const o=new T.Mesh(g,m);o.position.y=y;t.add(o)},m=pine[rnd()*3|0];M(stem,bark,.55);for(const[y,a,b]of tiers){M(a,m,y);M(b,cap,y)}t.rotation.y=R(0,6);t.scale.setScalar(k);put(t,x,z,1.6*k,w)};
  for(const[x,z]of[[-9.5,-6],[8.5,-9.5],[10.5,5]])tree(x,z,1,.55);
  for(const[x,z,r]of[[-6.5,7.5,.75],[3.5,-12,.9]]){const o=new T.Group(),a=new T.Mesh(new T.SphereGeometry(r,24,16),stone),b=new T.Mesh(new T.SphereGeometry(r*.95,24,16),cap);a.scale.y=.8;b.position.y=r*.3;b.scale.y=.62;o.add(a,b);put(o,x,z,r,r*.9)}
  const far=[];for(let i=0;i<900&&far.length<46;i++){const a=R(0,6.283),r=R(18,44),x=Math.cos(a)*r,z=Math.sin(a)*r;if(far.some(f=>Math.hypot(f[0]-x,f[1]-z)<4.2))continue;far.push([x,z]);tree(x,z,R(1,1.7))}
  const clear=(c,d,dt)=>{const vx=d.x-c.x,vz=d.z-c.z,L=vx*vx+vz*vz;for(const h of hide){const t=((h.x-c.x)*vx+(h.z-c.z)*vz)/L,u=clamp(t,0,1),q=Math.hypot(c.x+vx*u-h.x,c.z+vz*u-h.z),w=q<h.r+1.1&&t<.96?0:1;if(h.k===undefined)h.k=h.o.scale.x;if(h.v!==w){h.v=clamp(h.v+Math.sign(w-h.v)*dt*4,0,1);h.o.scale.setScalar(h.k*Math.max(.001,h.v));h.o.visible=h.v>.02}}};
  return{G,height,land:ground,press,fresh,reset,clear,block};
}
