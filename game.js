import * as T from 'three';
import {Snow} from './snow.js';
import {Clay} from './clay.js';
import {hall,online,zip,unzip,mailbox,mail} from './hall.js';
import {world,FIELD} from './world.js';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),R=(a,b)=>a+Math.random()*(b-a),V=(x,y,z)=>new T.Vector3(x,y,z);
const START=.45,READY=.85,MAX=1.9,KEY='snowman-v1',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- 화면
const canvas=$('c'),gl=new T.WebGLRenderer({canvas,antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setClearColor(0xb8e4fd);gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.3,260);
scene.add(new T.HemisphereLight(0xe9f1ff,0xb9c8ec,2.3));
const sun=new T.DirectionalLight(0xfff1dc,1.65);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:50});sun.shadow.normalBias=.045;sun.shadow.bias=-.0015;sun.shadow.radius=5;scene.add(sun,sun.target);
const W=world();scene.add(W.G);
// 나중에 누룩이가 들어올 자리: friends.add(dog.g) 하면 같은 빛과 화면을 쓴다
export const friends=new T.Group();scene.add(friends);
const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
new ResizeObserver(()=>{size();gl.render(scene,cam)}).observe(canvas);size();

// ---------- 눈덩이 둘
let stage='roll',on=0;
const man=new T.Group();man.visible=false;scene.add(man);
let balls=[];
const fresh=()=>{for(const b of balls){b.s.mesh.removeFromParent();b.s.g.dispose()}man.clear();man.rotation.y=0;man.visible=false;
  balls=[[-.2,3],[3.1,.2]].map(([x,z],i)=>{const s=new Snow(i*13+R(1,90));scene.add(s.mesh);return{s,r:START,x,z,vx:0,vz:0,sq:0,q:new T.Quaternion().random()}});on=0};
const place=b=>{const m=b.s.mesh,k=b.sq*.1;m.material.userData.k.value=b.r;m.quaternion.copy(b.q);m.scale.setScalar(b.r*(1-k*.3));m.position.set(b.x,W.height(b.x,b.z)+b.r*(.9-k*.4),b.z)};

// ---------- 카메라
const eye={at:V(0,1,2),pitch:.3,d:12},want=V(0,0,0),usr={x:0,y:0,zoom:1,tilt:0,back:false},look=V(0,0,0);let ext={top:3,wide:1.5},gext=ext;const guest=new T.Group();guest.visible=false;scene.add(guest);
const camera=(dt,snap)=>{let w,h,p;if(stage==='roll'||stage==='hop'){const b=balls[on];want.set(b.x,W.height(b.x,b.z)+b.r+.55,b.z-.5);w=3.5+b.r*2.5;h=5+b.r*3.2;p=.25}else{const v=stage==='visit',X=v?gext:ext,P=v?guest:man,H=X.top,s=stage!=='carve';want.set(P.position.x,P.position.y+H*(s?.5:.53),P.position.z);w=Math.max(v?0:wide()*(s?1.75:2.15),X.wide*(s?2.9:3));h=H*(s?1.75:1.62);p=s?.09:.12}
  const t=Math.tan(cam.fov*Math.PI/360),d=Math.max(h/2/t,w/2/(t*cam.aspect)),k=snap?1:1-Math.exp(-dt*(stage==='roll'?4.5:3));eye.at.lerp(want,k);eye.pitch+=(p-eye.pitch)*k;eye.d+=(d-eye.d)*k;
  if(usr.back){const q=Math.exp(-dt*9);usr.x*=q;usr.y*=q;usr.tilt*=q;usr.zoom=1+(usr.zoom-1)*q;if(Math.abs(usr.x)+Math.abs(usr.y)+Math.abs(usr.tilt)+Math.abs(usr.zoom-1)<.004){usr.x=usr.y=usr.tilt=0;usr.zoom=1;usr.back=false}}
  const a=clamp(eye.pitch+usr.tilt,0,1.35),D=eye.d*usr.zoom,c=Math.cos(a),n=Math.sin(a);look.copy(eye.at);look.x+=usr.x;look.y+=usr.y*c;look.z-=usr.y*n;
  cam.position.set(look.x,0,look.z+c*D);cam.position.y=Math.max(look.y+n*D,W.land(cam.position.x,cam.position.z)+.75);cam.lookAt(look);cam.updateMatrixWorld();$('home').hidden=usr.back||Math.abs(usr.x)+Math.abs(usr.y)+Math.abs(usr.tilt)+Math.abs(usr.zoom-1)<.06;
  sun.target.position.copy(eye.at);sun.position.copy(eye.at).add(V(-9,13,10))};
const upp=()=>2*eye.d*usr.zoom*Math.tan(cam.fov*Math.PI/360)/canvas.clientHeight;   // 화면 1px이 몇 칸인지
const zoomAt=(x,y,k)=>{const z=clamp(usr.zoom*k,.2,1.7),X=x-canvas.clientWidth/2,Y=y-canvas.clientHeight/2,a=upp();usr.zoom=z;const b=a-upp();usr.x+=X*b;usr.y-=Y*b;fence()};
const pan=(dx,dy)=>{const a=upp();usr.x-=dx*a;usr.y+=dy*a;fence()},fence=()=>{const r=stage==='roll'?6:ext.wide+ext.top*.5;usr.x=clamp(usr.x,-r,r);usr.y=clamp(usr.y,-r,r);usr.back=false};
$('home').onclick=()=>{usr.back=true};

const tall=()=>body.r*.93+(body.r+head.r)*.88+head.r,wide=()=>Math.max(body.r,head.r)*2;
// 두 눈덩이를 하나의 조각용 눈덩어리로 합친다
let clay=null;const mold=()=>{clay??=new Clay(gl);clay.frame(body.r,tall(),wide());clay.fill([body.s,head.s]);for(const b of balls)b.s.mesh.removeFromParent();man.add(clay.G);man.visible=true;ext=clay.extent()};

// ---------- 눈가루
const pg=new T.SphereGeometry(1,10,8),pm=[0xffffff,0xe3ecfd,0xcfdcf8].map(c=>new T.MeshLambertMaterial({color:c})),bits=[...Array(60)].map((_,i)=>{const m=new T.Mesh(pg,pm[i%3]);m.visible=false;scene.add(m);return{m,l:0,v:V(0,0,0)}});
const puff=(p,n,sp,sz)=>{for(const o of bits){if(n<=0)break;if(o.l>0)continue;n--;o.l=o.t=R(.35,.7);o.z=sz*R(.5,1.2);o.m.position.set(p.x+R(-.1,.1),p.y+R(0,.1),p.z+R(-.1,.1));const a=R(0,6.283);o.v.set(Math.cos(a)*sp*R(.4,1),R(.6,1.4)*sp,Math.sin(a)*sp*R(.4,1));o.m.visible=true}};
const flakes=(()=>{const n=calm?0:130,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=R(-12,12);a[i*3+1]=R(0,11);a[i*3+2]=R(-14,9)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));const p=new T.Points(g,new T.PointsMaterial({color:0xffffff,size:.11,transparent:true,depthWrite:false,alphaMap:(()=>{const c=document.createElement('canvas');c.width=c.height=32;const q=c.getContext('2d'),r=q.createRadialGradient(16,16,4,16,16,15);r.addColorStop(0,'#fff');r.addColorStop(1,'#000');q.fillStyle=r;q.fillRect(0,0,32,32);return new T.CanvasTexture(c)})()}));p.frustumCulled=false;scene.add(p);return{p,a,n}})();

// ---------- 글과 버튼
let said='';const tip=s=>{if(s===said)return;said=s;$('tip').hidden=!s;$('tip').textContent=s};let hold=0;const say=(s,t=2.4)=>{tip(s);hold=t};
const icons=[0,1].map(i=>{const b=document.createElement('button');b.type='button';b.ariaLabel=(i?'두':'첫')+' 번째 눈덩이 굴리기';b.onclick=()=>{on=i};$('balls').append(b);return{b,k:''}});
const hud=()=>icons.forEach((o,i)=>{const b=balls[i],f=r=>(8+(r-START)/(MAX-START)*15).toFixed(1),k=f(b.r)+'|'+(on===i);if(k===o.k)return;o.k=k;o.b.setAttribute('aria-pressed',on===i);o.b.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true">${b.r<READY?`<circle cx="28" cy="28" r="${+f(READY)+2}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="3 5" stroke-linecap="round"/>`:''}<circle cx="28" cy="28" r="${f(b.r)}" fill="#dfe9fb"/><circle cx="27" cy="27" r="${f(b.r)-1.6}" fill="#fff"/></svg>`});

// ---------- 손가락
const ptr={on:false,x:0,y:0,px:0,py:0,vx:0,vy:0,id:null,mode:''},keys=new Set(),tmp=V(0,0,0),ray=new T.Raycaster();
const onScreen=(b)=>{tmp.copy(b.s.mesh.position).project(cam);const w=canvas.clientWidth,h=canvas.clientHeight,x=(tmp.x+1)/2*w,y=(1-tmp.y)/2*h,behind=tmp.z>1,d=cam.position.distanceTo(b.s.mesh.position);return{x,y,behind,r:b.r/(d*Math.tan(cam.fov*Math.PI/360))*h/2}};
const xy=e=>{const r=canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
// 손가락 하나는 굴리기·조각·돌리기, 두 손가락은 확대와 화면 이동
const DEAD=8,REACH=84,pts=new Map();let two=null;const pair=()=>{const[a,b]=[...pts.values()];return{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]))}};
canvas.addEventListener('pointerdown',e=>{const p=xy(e);if(!$('panel').hidden){shut();return}try{canvas.setPointerCapture(e.pointerId)}catch{}pts.set(e.pointerId,p);
  if(pts.size===2){if(ptr.on&&ptr.mode==='tool')stopStroke(performance.now()-ptr.t<350);ptr.on=false;two=pair();return}if(pts.size>2)return;
  [ptr.x,ptr.y]=p;ptr.px=ptr.x;ptr.py=ptr.y;ptr.vx=ptr.vy=0;ptr.on=true;ptr.id=e.pointerId;ptr.t=performance.now();
  if(e.button===2||e.button===1||e.shiftKey){ptr.mode='pan';return}
  if(stage==='roll'){ptr.mode='push';if(usr.x||usr.y||usr.tilt){const z=usr.zoom;usr.x=usr.y=usr.tilt=0;usr.zoom=z}ptr.ox=ptr.x;ptr.oy=ptr.y;ptr.far=0}
  else if(stage==='carve'&&hit(ptr.x,ptr.y)){ptr.mode='tool';startStroke()}else ptr.mode='spin'});
canvas.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const[x,y]=xy(e);pts.set(e.pointerId,[x,y]);
  if(two&&pts.size>=2){const n=pair();pan(n.x-two.x,n.y-two.y);zoomAt(n.x,n.y,two.d/n.d);two=n;return}
  if(!ptr.on||e.pointerId!==ptr.id)return;if(ptr.mode==='spin'){turnBy((x-ptr.x)*.011);usr.back=false;usr.tilt=clamp(usr.tilt+(y-ptr.y)*.006,-.12,1.2)}else if(ptr.mode==='pan')pan(x-ptr.x,y-ptr.y);ptr.x=x;ptr.y=y});
const up=e=>{pts.delete(e.pointerId);if(pts.size<2)two=null;if(e.pointerId!==ptr.id||!ptr.on)return;ptr.on=false;if(ptr.mode==='tool')stopStroke();else if(ptr.mode==='push'&&stage==='roll'&&ptr.far<DEAD&&e.type==='pointerup'){const o=onScreen(balls[1-on]);if(!o.behind&&Math.hypot(o.x-ptr.x,o.y-ptr.y)<Math.max(o.r,26)*1.15)on=1-on}};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=xy(e);zoomAt(x,y,Math.exp(clamp(e.deltaY,-60,60)*(e.ctrlKey?.012:.0035)))},{passive:false});
for(const k of['gesturestart','gesturechange'])canvas.addEventListener(k,e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')){keys.add(e.key);if(document.activeElement===canvas||document.activeElement===document.body)e.preventDefault()}});addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>keys.clear());
canvas.addEventListener('contextmenu',e=>e.preventDefault());
let spin=0,goal=null;let turnee=man,front=0;const turnBy=a=>{turnee.rotation.y+=a;spin=a*30;goal=null};
{const b=$("turn");let x=null,m=0;b.addEventListener('pointerdown',e=>{x=e.clientX;m=0;b.setPointerCapture(e.pointerId)});b.addEventListener('pointermove',e=>{if(x===null)return;m+=Math.abs(e.clientX-x);turnBy((e.clientX-x)*.016);x=e.clientX});b.addEventListener('pointerup',()=>{x=null});b.addEventListener('pointercancel',()=>{x=null});b.onclick=()=>{if(m<6){goal=(goal??turnee.rotation.y)+Math.PI/4;spin=0}m=0}}

// ---------- 굴리기
let steer=false,rolled=false;
const dots=[0,1,2].map(i=>{const g=new T.CircleGeometry(1,28);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x86a8e6,transparent:true,opacity:0,depthWrite:false}));m.renderOrder=2;m.visible=false;scene.add(m);return m});
// 가는 방향으로 눈에 살짝 눌린 점 세 개, 그리고 손가락 자리 표시
function guide(b,x,z,go,drag){steer=go>0;dots.forEach((m,i)=>{const a=m.material;a.opacity+=((steer?[.62,.46,.3][i]:0)-a.opacity)*.18;m.visible=a.opacity>.01;if(steer){const X=x/go,Z=z/go,d=b.r+.42+i*(.3+go*.16);m.position.set(b.x+X*d,W.height(b.x+X*d,b.z+Z*d)+.09,b.z+Z*d);m.scale.setScalar(.115-i*.02)}});
  const j=$('stick');j.hidden=!drag;if(drag){j.style.transform=`translate(${ptr.ox}px,${ptr.oy}px)`;j.firstElementChild.style.transform=`translate(${ptr.x-ptr.ox}px,${ptr.y-ptr.oy}px)`}$('demo').hidden=rolled||drag||balls.some(q=>q.r>START+.03)}
const q1=new T.Quaternion(),ax=V(0,0,0);let trail=0,bump=0;
function move(b,dt){
  const v=Math.hypot(b.vx,b.vz);const drag=Math.exp(-dt*(b===balls[on]&&steer?.2:2.4));b.vx*=drag;b.vz*=drag;if(v<.02&&!steer){b.vx=b.vz=0;return}
  const dx=b.vx*dt,dz=b.vz*dt,d=Math.hypot(dx,dz);b.x+=dx;b.z+=dz;
  if(d>1e-6){b.q.premultiply(q1.setFromAxisAngle(ax.set(dz/d,0,-dx/d),d/b.r)).normalize();
    // 새 눈 위를 구르면 빨리, 이미 눌린 길에서는 천천히 커진다
    const f=W.fresh(b.x+dx/d*b.r*.95,b.z+dz/d*b.r*.95);b.r=Math.min(MAX,b.r+d*.052*f*(1.12-b.r/MAX));W.press(b.x,b.z,b.r);trail+=d;if(trail>.42){trail=0;puff(tmp.set(b.x-dx/d*b.r*.4,W.height(b.x,b.z)+.08,b.z-dz/d*b.r*.4),v>2?3:1,1.1,.05+b.r*.035)}}
  const l=Math.hypot(b.x,b.z);if(l>FIELD){const nx=b.x/l,nz=b.z/l,o=b.vx*nx+b.vz*nz;b.x=nx*FIELD;b.z=nz*FIELD;if(o>0){b.vx-=nx*o*1.3;b.vz-=nz*o*1.3}}
  for(const k of W.block){const nx=b.x-k.x,nz=b.z-k.z,q=Math.hypot(nx,nz)||1,m=k.w+b.r*.85;if(q<m){b.x=k.x+nx/q*m;b.z=k.z+nz/q*m;const X=nx/q,Z=nz/q,o=b.vx*X+b.vz*Z;if(o<0){const side=(b.vx*-Z+b.vz*X)<0?-1:1;b.vx-=X*o-side*-Z*-o*.55;b.vz-=Z*o-side*X*-o*.55;if(o<-1.5&&bump<=0){bump=.6;puff(tmp.set(b.x-X*b.r,b.r,b.z-Z*b.r),6,1.4,.06)}}}}
}
function roll(dt){bump-=dt;const b=balls[on],o=balls[1-on];let fx=0,fz=0;
  // 손가락을 댄 자리에서 끈 방향으로, 멀리 끌수록 빠르게
  const drag=ptr.on&&ptr.mode==='push';if(drag){let dx=ptr.x-ptr.ox,dy=ptr.y-ptr.oy,l=Math.hypot(dx,dy);ptr.far=Math.max(ptr.far,l);if(l>REACH){ptr.ox=ptr.x-dx/l*REACH;ptr.oy=ptr.y-dy/l*REACH;dx*=REACH/l;dy*=REACH/l;l=REACH}if(l>DEAD){const t=.3+.7*(l-DEAD)/(REACH-DEAD);fx=dx/l*t;fz=dy/l*t}}
  b.sq*=Math.exp(-dt*8);o.sq*=Math.exp(-dt*8);
  if(keys.size){fx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);fz=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l}
  const go=Math.hypot(fx,fz);if(go){const s=4.7/(1+b.r*.12),k=1-Math.exp(-dt*5.5);b.vx+=(fx*s-b.vx)*k;b.vz+=(fz*s-b.vz)*k;rolled=true}
  // 둘 다 컸으면 가까이 다가갈 때 살짝 끌어당긴다
  {const nx=o.x-b.x,nz=o.z-b.z,d=Math.hypot(nx,nz)||1,gap=d-(b.r+o.r)*.96;if(b.r>=READY&&o.r>=READY&&gap>0&&gap<1.3&&(b.vx*nx+b.vz*nz)/d>.5){b.vx+=nx/d*9*dt;b.vz+=nz/d*9*dt;o.vx-=nx/d*7*dt;o.vz-=nz/d*7*dt}}
  guide(b,fx,fz,go,drag);
  for(const c of balls){move(c,dt);place(c)}
  const nx=o.x-b.x,nz=o.z-b.z,d=Math.hypot(nx,nz)||1,m=(b.r+o.r)*.96;
  if(d<m){if(b.r>=READY&&o.r>=READY){hop();return}const p=(m-d);o.x+=nx/d*p;o.z+=nz/d*p;const rel=((b.vx-o.vx)*nx+(b.vz-o.vz)*nz)/d;if(rel>0){b.vx-=nx/d*rel*.8;b.vz-=nz/d*rel*.8;o.vx+=nx/d*rel*.7;o.vz+=nz/d*rel*.7}if(hold<=0&&rel>.4)say('둘 다 조금 더 커져야 쌓을 수 있어요')}
  if(hold<=0)tip(b.r<START+.06&&o.r<START+.06?'손가락을 끌면 그쪽으로 눈덩이가 굴러가요':b.r<READY?'':o.r<READY?'잘 컸어요! 다른 눈덩이도 굴려 주세요':'머리가 될 눈덩이를 굴려서 다른 눈덩이에 부딪쳐 보세요');
  hud();save(1);
  const s=onScreen(o),w=canvas.clientWidth,h=canvas.clientHeight,out=s.behind||s.x+s.r*.6<0||s.x-s.r*.6>w||s.y+s.r*.6<0||s.y-s.r*.6>h,e=$('point');e.hidden=!out;if(out){const g=Math.atan2(o.z-b.z,o.x-b.x),cx=w/2,cy=h/2,t=Math.min((cx-34)/Math.max(1e-3,Math.abs(Math.cos(g))),(cy-96)/Math.max(1e-3,Math.abs(Math.sin(g))));e.style.transform=`translate(${cx+Math.cos(g)*t}px,${cy+Math.sin(g)*t}px) rotate(${g}rad)`}
}

const guideOff=()=>{steer=false;for(const m of dots){m.visible=false;m.material.opacity=0}$('stick').hidden=$('demo').hidden=true};
// ---------- 쌓기: 굴리던 쪽이 폴짝 올라탄다 (머리가 더 커도 된다)
let body,head,ht=0;const from=V(0,0,0),to=V(0,0,0);
function hop(){$('trophy').hidden=true;guideOff();stage='hop';usr.back=true;ht=0;ptr.on=false;body=balls[1-on];head=balls[on];on=balls.indexOf(body);from.set(head.x,head.s.mesh.position.y,head.z);$('balls').hidden=$('point').hidden=true;tip('');body.vx=body.vz=head.vx=head.vz=0;body.sq=head.sq=0;place(body);to.set(body.x,W.height(body.x,body.z)+body.r*.93+(body.r+head.r)*.88,body.z);puff(from,10,1.6,.08)}
function hopping(dt){ht+=dt/.75;const t=Math.min(1,ht),e=t*t*(3-2*t),m=head.s.mesh;m.position.lerpVectors(from,to,e);m.position.y=from.y+(to.y-from.y)*e+Math.sin(t*Math.PI)*1.5*(1-t*.4);if(t===1)land()}
function land(){const y=W.height(body.x,body.z)-.02;man.position.set(body.x,y,body.z);man.rotation.y=0;body.s.bake(body.r,body.q,V(0,body.r*.93,0));head.s.bake(head.r,head.q,V(0,body.r*.93+(body.r+head.r)*.88,0));mold();
  puff(to.clone().setY(to.y-head.r),26,2.4,.1);const k=head.r/body.r;carve();say(k>1.12?'대두 눈사람이에요! 이제 조각해 보세요':k>.72&&k<.9?'비율이 딱 좋은 눈사람이에요! 이제 조각해 보세요':k>=.9?'머리가 큼직한 눈사람이에요! 이제 조각해 보세요':'몸집이 든든한 눈사람이에요! 이제 조각해 보세요',4);save()}

// ---------- 조각
const PAL=['#38343a','#6b6670','#a7a3ab','#dcdde4','#ffffff','#5b3a26','#8a5a3a','#b98055','#dcb08a','#f6dcc0',
  '#8f1f2b','#d23b3b','#f0694c','#ff9a8a','#ffd3cb','#b3541e','#ee7f2b','#ffa94d','#ffc98a','#ffe6c7','#a87b10','#e8b21e','#ffd45e','#ffe796','#fff5cf',
  '#2f6b3a','#4f9d57','#7cc576','#b0dd9f','#ddf2d0','#135f66','#1f959b','#4fc4c4','#98e0dc','#d3f4f1','#1f3f8f','#3f74d6','#5aa9ee','#9acdf7','#d5ebfd',
  '#4b2c82','#7d53c0','#a886e0','#cbb6f1','#eae0fb','#8c2464','#d3458f','#f57fb2','#ffb0d0','#ffdcea'];
const SIZE={cut:[.1,.66],add:[.11,.74],draw:[.028,.4],smooth:[.16,.85]},scale={cut:46,add:47,draw:48,smooth:50};   // 가장 가는 붓과 굵은 붓, 그리고 막대 위치(0~100)
let tool='cut',ink='#38343a',wipe=false,opa=100,quick=['#38343a','#f0694c','#ffd45e','#5aa9ee'],undo=[],last=null;
try{const c=JSON.parse(localStorage.getItem('snowman-color'));if(/^#[0-9a-f]{6}$/i.test(c.ink)&&c.quick.length===4&&c.quick.every(q=>/^#[0-9a-f]{6}$/i.test(q)))({ink,quick}=c),opa=clamp(+c.opa||100,10,100)}catch{}
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const press=(l,i)=>[...l].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
const shut=()=>{$('panel').hidden=true;$('pal').setAttribute('aria-expanded',false)};
const swatches=()=>{document.querySelectorAll('.q').forEach((b,i)=>{b.style.background=quick[i];b.ariaLabel='최근 색 '+quick[i];b.setAttribute('aria-pressed',!wipe&&quick[i]===ink)});$('rub').setAttribute('aria-pressed',wipe);$('now').style.background=ink;$('now').style.opacity=opa/100;$('opa').value=opa;$('pct').textContent=opa+'%';$('opa').style.setProperty('--c',ink);$('any').value=ink;[...$('grid').children].forEach((b,i)=>b.setAttribute('aria-pressed',PAL[i]===ink));try{localStorage.setItem('snowman-color',JSON.stringify({ink,quick,opa}))}catch{}};
const setInk=(c,keep)=>{ink=c;wipe=false;if(!quick.includes(c)){if(keep)quick[0]=c;else quick=[c,...quick.slice(0,3)]}swatches()};
PAL.forEach(c=>{const b=document.createElement('button');b.type='button';b.style.background=c;b.ariaLabel=c;b.onclick=()=>setInk(c);$('grid').append(b)});
document.querySelectorAll('.q').forEach((b,i)=>{b.onclick=()=>setInk(quick[i])});
$('rub').onclick=()=>{wipe=true;swatches()};$('pal').onclick=()=>{const o=$('panel').hidden;$('panel').hidden=!o;$('pal').setAttribute('aria-expanded',o);if(o&&wipe){wipe=false;swatches()}};$('close').onclick=shut;
let picking=false;$('any').oninput=e=>{setInk(e.target.value,picking);picking=true};$('any').onchange=()=>{picking=false};$('opa').oninput=e=>{opa=+e.target.value;swatches()};swatches();
// 크기 막대: 위로 밀수록 굵어지고, 미는 동안 실제 굵기를 동그라미로 보여 준다
try{const v=JSON.parse(localStorage.getItem('snowman-size'));for(const k in scale)if(v?.[k]>=0&&v[k]<=100)scale[k]=+v[k]}catch{}
const brush=()=>{const[a,b]=SIZE[tool];return Math.max(a*(b/a)**(scale[tool]/100)*clamp(wide()/3,.7,1.25)*clamp(usr.zoom,.3,1),clay.h*(tool==='draw'?.6:1.6))};
let peek=0;const sizer=$('size');
const setSize=(v,show)=>{scale[tool]=Math.round(clamp(v,0,100));const s=scale[tool]/100;sizer.setAttribute('aria-valuenow',scale[tool]);$('knob').style.top=(1-s)*100+'%';$('knob').style.transform=`translate(-50%,-50%) scale(${.55+s*.45})`;const r=$('ring');r.hidden=!show;if(show&&clay){const d=Math.max(3,brush()/upp()*2);r.style.width=r.style.height=d+'px';r.style.background=tool==='draw'&&!wipe?ink:'#fff';r.style.opacity=tool==='draw'&&!wipe?Math.max(.35,opa/100):.8}
  if(show)try{localStorage.setItem('snowman-size',JSON.stringify(scale))}catch{}};
{let y0=null,v0=0;const at=e=>{const r=$('rail').getBoundingClientRect();return(1-(e.clientY-r.top)/r.height)*100};
  sizer.addEventListener('pointerdown',e=>{e.preventDefault();shut();sizer.setPointerCapture(e.pointerId);const v=at(e);y0=e.clientY;v0=Math.abs(v-scale[tool])<14?scale[tool]:v;clearTimeout(peek);sizer.classList.add('on');setSize(v0,true)});
  sizer.addEventListener('pointermove',e=>{if(y0===null)return;setSize(v0+(y0-e.clientY)/$('rail').clientHeight*100,true)});
  const end=()=>{y0=null;sizer.classList.remove('on');$('ring').hidden=true};sizer.addEventListener('pointerup',end);sizer.addEventListener('pointercancel',end);
  sizer.addEventListener('keydown',e=>{const d={ArrowUp:4,ArrowRight:4,ArrowDown:-4,ArrowLeft:-4}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();setSize(scale[tool]+d,true);clearTimeout(peek);peek=setTimeout(()=>{$('ring').hidden=true},700)})}
// 강도: 깎기는 파이는 깊이와 속도, 붙이기는 도톰한 정도. 도구마다 따로 기억한다
const power={cut:50,add:50,smooth:50};try{const v=JSON.parse(localStorage.getItem('snowman-power'));for(const k in power)if(v?.[k]>=10&&v[k]<=100)power[k]=+v[k]}catch{}
const force=()=>{const v=power[tool];if(v===undefined)return;$('power').value=v;$('powerN').textContent=v;$('power').style.setProperty('--v',(v-10)/90);$('power').ariaLabel=({cut:'깎기',add:'붙이기',smooth:'문지르기'})[tool]+' 강도'};
$('power').oninput=e=>{power[tool]=+e.target.value;force();try{localStorage.setItem('snowman-power',JSON.stringify(power))}catch{}};
const pickTool=t=>{tool=t;force();setSize(scale[t]);$('force').hidden=t==='draw';['cut','add','smooth','draw'].forEach(i=>$(i).setAttribute('aria-pressed',i===t));$('colors').hidden=t!=='draw';shut()};
for(const t of['cut','add','smooth','draw'])$(t).onclick=()=>{pickTool(t);say({cut:'문지르면 깎여요. 강도를 낮추면 손바닥처럼 살살 눌려요',add:'톡 누르면 눈뭉치가 붙고, 바깥으로 끌면 길게 이어져요',smooth:'울퉁불퉁한 곳을 문지르면 고르게 펴져요',draw:'손가락으로 그려 보세요'}[t],2.6)};
function carve(){stage='carve';$('redo').hidden=false;$('trophy').hidden=true;$('wait').hidden=true;$('balls').hidden=$('point').hidden=true;$('nav').hidden=$('tools').hidden=$('turn').hidden=$('acts').hidden=$('size').hidden=false;$('ends').hidden=true;pickTool(tool);$('undo').disabled=!undo.length}
const inv=new T.Matrix4(),lo=V(0,0,0),ld=V(0,0,0),dir=V(0,0,0),spot=V(0,0,0),prev=V(0,0,0);
function aim(x,y){man.updateMatrixWorld();ray.setFromCamera(new T.Vector2(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2),cam);inv.copy(man.matrixWorld).invert();lo.copy(ray.ray.origin).applyMatrix4(inv);ld.copy(ray.ray.direction).transformDirection(inv)}
function hit(x,y,first){aim(x,y);return clay.pick(lo,ld,first)}
let still=0,stroke=false;
function startStroke(){clay.begin(tool);last=null;still=0;stroke=true}
function stopStroke(cancel){if(!stroke)return;stroke=false;last=null;if(tool==='cut'&&!cancel)for(const p of clay.crumbs())puff(p.applyMatrix4(man.matrixWorld),8,1.4,.07);const u=clay.end();if(cancel)clay.undo(u);else if(u.f.length||u.k.length){undo.push(u);if(undo.length>20)undo.shift();$('undo').disabled=false;save()}clay.flush();ext=clay.extent()}
$('undo').onclick=()=>{const u=undo.pop();if(u){clay.undo(u);ext=clay.extent();save()}$('undo').disabled=!undo.length};
let crumb=0;
function work(dt){if(!stroke||!ptr.on)return;const start=!last,S=(power[tool]??50)/50-1,kick=3.2**S;if(start)last=[ptr.x,ptr.y];
  const b=brush(),px=b/upp();   // 확대하면 붓도 함께 가늘어진다
  const d=Math.hypot(ptr.x-last[0],ptr.y-last[1]),moved=d>1.2;still=moved?0:still+dt;
  if(tool!=='cut'&&tool!=='smooth'&&!start&&!moved&&!(tool==='add'&&still>.18))return;
  const n=moved?Math.min(tool==='add'?14:tool==='smooth'?10:30,Math.max(1,Math.ceil(d/Math.max(1.5,px*(tool==='draw'?.35:tool==='cut'?.18:tool==='smooth'?.25:.4))))):1;
  for(let i=1;i<=n;i++){const x=last[0]+(ptr.x-last[0])*i/n,y=last[1]+(ptr.y-last[1])*i/n;
    if(tool==='add'){
      // 처음 모양 위면 그 표면에, 벗어나면 허공으로 이어 붙인다
      let h=hit(x,y,true);if(h){clay.grad(clay.f0,h.x,h.y,h.z,dir);spot.copy(h).addScaledVector(dir,b*(S<0?.45+S*1.2:.45+S*.4))}else{const f=cam.getWorldDirection(dir).transformDirection(inv),t=f.dot(tmp.copy(prev).sub(lo))/f.dot(ld);spot.copy(lo).addScaledVector(ld,t)}
      spot.y=Math.max(spot.y,b*.3);clay.add(spot,b*(1+Math.min(.8*Math.min(kick,1.6),Math.max(0,still-.18)*.7*kick)));prev.copy(spot)}
    else{const h=hit(x,y);if(!h)continue;
      if(tool==='smooth'){clay.smooth(h,b,(power.smooth-10)/90);continue}
      if(tool==='draw'){clay.paint(h,b,wipe?null:rgb(ink),opa/100);continue}
      if(power.cut<40){const soft=(power.cut-10)/30,R=b*(1.55-soft*.3);clay.rub(h,R,moved||start?b*(.011+soft*.034):b*dt*(.2+soft*.6));spot.copy(h);if(Math.random()>.25){crumb+=.01;continue}}
      else{clay.grad(clay.f,h.x,h.y,h.z,dir).multiplyScalar(.6).addScaledVector(ld,-.4).normalize();const deep=Math.min(b*.8,(moved||start?b*(start?.16:.075):b*1.5*dt)*kick);clay.cut(spot.copy(h).addScaledVector(dir,b-deep),b)}}
    crumb+=moved||start?.03:dt;if(crumb>.09){crumb=0;tmp.copy(spot).applyMatrix4(man.matrixWorld);puff(tmp,tool==='cut'?2:1,tool==='cut'?1.2:.5,.045)}}
  clay.flush();last=[ptr.x,ptr.y]}
$('done').onclick=()=>{stage='show';$('redo').hidden=true;front=man.rotation.y;$('trophy').hidden=false;usr.back=true;shut();spin=0;goal=null;$('tools').hidden=$('turn').hidden=$('acts').hidden=$('size').hidden=$('colors').hidden=$('force').hidden=true;$('ends').hidden=false;say('눈사람 완성!',3);puff(tmp.set(man.position.x,man.position.y+ext.top,man.position.z),24,2.2,.09);save()};
$('more').onclick=()=>{carve();tip('');save()};
let sure=0;$('again').onclick=()=>{if(sure<=0){sure=3;$('again').textContent='정말 새로?';return}sure=0;$('again').textContent='새로 만들기';begin()};
// 다시 쌓기: 눈덩이 둘로 돌아가 크기를 고친다
function unstack(which){const a=which==='body'?START:body.r,b=which==='head'?START:head.r;$('ask').hidden=true;begin();Object.assign(balls[0],{r:a,x:-2.7,z:.6});Object.assign(balls[1],{r:b,x:2.7,z:.6});on=which==='body'?0:1;balls.forEach(place);camera(0,true);save();say(which==='body'?'새 몸통을 굴린 다음, 머리를 굴려 올려 주세요':which?'새 머리를 원하는 크기만큼 굴려 주세요':'굴려서 부딪치는 쪽이 머리가 돼요',3.5)}
$('redo').onclick=()=>{shut();$('ask').hidden=false};$('askNo').onclick=()=>{$('ask').hidden=true};$('askSame').onclick=()=>unstack();$('askHead').onclick=()=>unstack('head');$('askBody').onclick=()=>unstack('body');
function begin(){$('redo').hidden=$('size').hidden=true;$('trophy').hidden=false;rolled=false;undo=[];usr.back=true;shut();stage='roll';ptr.on=false;W.reset();fresh();balls.forEach(place);$('nav').hidden=$('tools').hidden=$('turn').hidden=true;$('balls').hidden=false;icons.forEach(i=>i.k='');tip('');hold=0;camera(0,true);save()}

// ---------- 저장: 이 기기 브라우저에만
let sv=0,queue=0;
const db=new Promise((ok,no)=>{try{const r=indexedDB.open('snowman',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});db.catch(()=>{});
const store=async(mode,f)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('s',mode),q=f(t.objectStore('s'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
const memo=v=>{try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}};
async function keep(){clearTimeout(queue);queue=0;if(stage!=='carve'&&stage!=='show'||stroke)return;const s=stage;try{await store('readwrite',o=>o.put({at:[man.position.x,man.position.z],turn:stage==='show'?front:man.rotation.y,r:[body.r,head.r],clay:clay.save()},'man'));if(stage===s)memo({stage:s,v:2})}catch(e){console.warn('저장 실패',e)}}
function save(slow){if(stage==='roll'){if(slow&&performance.now()-sv<1500)return;sv=performance.now();memo({stage,on,b:balls.map(b=>[b.r,b.x,b.z])})}else if(stage!=='hop'){clearTimeout(queue);queue=setTimeout(keep,500)}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&queue)keep()});
fresh();
try{const d=JSON.parse(localStorage.getItem(KEY));if(d?.stage==='roll'){d.b.forEach(([r,x,z],i)=>{if([r,x,z].every(Number.isFinite))Object.assign(balls[i],{r:clamp(r,START,MAX),x,z})});on=d.on?1:0}
  else if(d?.v===2||d?.body&&d.head){[body,head]=balls;let m=d;
    if(d.v===2){m=await store('readonly',o=>o.get('man'));[body.r,head.r]=m.r;clay=new Clay(gl);clay.load(m.clay);for(const b of balls)b.s.mesh.removeFromParent();man.add(clay.G);man.visible=true;ext=clay.extent()}
    else{const a=body.s.load(d.body),b=head.s.load(d.head);body.r=body.s.r;head.r=head.s.r;mold();clay.dye(body.s,a);clay.dye(head.s,b)}
    [body.x,body.z]=m.at;man.position.set(m.at[0],W.height(...m.at)-.02,m.at[1]);man.rotation.y=m.turn||0;W.press(m.at[0],m.at[1],body.r*1.15);carve();if(d.stage==='show')$('done').onclick();save()}
}catch(e){console.warn(e);begin()}
if(stage==='roll'){balls.forEach(place);$('balls').hidden=$('trophy').hidden=false}

// ---------- 명예의 전당
const stoneTex=(name,by)=>{const c=document.createElement('canvas');c.width=1024;c.height=300;const q=c.getContext('2d');q.fillStyle='#f3ead6';q.fillRect(0,0,1024,300);q.fillStyle='#fffaf0';q.strokeStyle='#cdbb97';q.lineWidth=8;q.beginPath();q.roundRect(60,56,560,188,34);q.fill();q.stroke();q.fillStyle='#5f4630';q.textBaseline='middle';const fit=(s,z,w)=>{do q.font=`${z}px Jua,sans-serif`;while(q.measureText(s).width>w&&(z-=4)>30)};q.textAlign='center';fit(name,92,500);q.fillText(name,340,154);q.textAlign='right';fit('by '+by,62,310);q.fillText('by '+by,968,156);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
function plinth(r,name,by){const G=new T.Group(),m=new T.MeshLambertMaterial({color:0xf3ead6}),w=r*2.35,bar=(W,H,y,o=.06)=>{const s=new T.Shape(),a=W/2-o,k=.12;s.moveTo(-a+k,-a);s.lineTo(a-k,-a);s.quadraticCurveTo(a,-a,a,-a+k);s.lineTo(a,a-k);s.quadraticCurveTo(a,a,a-k,a);s.lineTo(-a+k,a);s.quadraticCurveTo(-a,a,-a,a-k);s.lineTo(-a,-a+k);s.quadraticCurveTo(-a,-a,-a+k,-a);const g=new T.ExtrudeGeometry(s,{depth:H-o*2,bevelEnabled:true,bevelSize:o,bevelThickness:o,bevelSegments:4,curveSegments:6});g.rotateX(-Math.PI/2);const e=new T.Mesh(g,m);e.position.y=y+o;e.castShadow=e.receiveShadow=true;G.add(e)};
  const h=w*.27;bar(w*1.14,.24,-.1);bar(w,h,.12);bar(w*1.05,.16,.1+h);const f=new T.Mesh(new T.PlaneGeometry(w*.94,w*.94*300/1024*.86),new T.MeshLambertMaterial({map:stoneTex(name,by)}));f.position.set(0,.12+h/2,w/2+.012);G.add(f);G.userData.h=.24+h;return G}
// 작품을 배경 없이 작은 그림으로 찍는다
function portrait(){const w=240,h=280,rt=new T.WebGLRenderTarget(w,h,{samples:4}),S=new T.Scene(),P=new T.Group(),e=clay.extent(),c=new T.PerspectiveCamera(30,w/h,.1,60);S.add(new T.HemisphereLight(0xe9f1ff,0xb9c8ec,2.3),P);const l=new T.DirectionalLight(0xfff1dc,1.65);l.position.set(-9,13,10);S.add(l);
  const from=clay.G.parent;P.rotation.y=front;P.add(clay.G);const t=Math.tan(Math.PI/12),d=Math.min(14.5,Math.max(e.top/2*1.08/t,e.wide*1.06/(t*w/h)));c.position.set(0,e.top*.5+d*.1,d);c.lookAt(0,e.top*.5,0);const a=gl.getClearAlpha(),sh=gl.shadowMap.enabled;gl.setClearAlpha(0);gl.setRenderTarget(rt);gl.clear();gl.render(S,c);const px=new Uint8Array(w*h*4);gl.readRenderTargetPixels(rt,0,0,w,h,px);gl.setRenderTarget(null);gl.setClearAlpha(a);rt.dispose();from.add(clay.G);
  const v=document.createElement('canvas');v.width=w;v.height=h;const q=v.getContext('2d'),im=q.createImageData(w,h),s=x=>{x=Math.min(1,x);return 255*(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055)};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4,A=px[j+3]/255;if(A)for(let k=0;k<3;k++)im.data[i+k]=s(px[j+k]/255/A);im.data[i+3]=px[j+3]}q.putImageData(im,0,0);const u=v.toDataURL('image/webp',.85);return u.startsWith('data:image/webp')?u:v.toDataURL('image/png')}
let seen0=null,shown=null,gclay=null,busy=false;const list=$('list'),note=s=>{$('hallNote').textContent=s;$('hallNote').hidden=!s};
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6.200a5 5 0 0 1 9.500 2.100c0 3.700-2.500 7.200-9.500 12.200z"/></svg>';
let sort='top',rows=[],turnNo=0;const liked=new Set();try{for(const i of JSON.parse(localStorage.getItem('snowman-likes'))||[])liked.add(String(i))}catch{}
// 좋아요: 누르면 바로 바뀌고, 저장이 안 되면 되돌린다
const heart=(b,d)=>{const on=liked.has(d.id);b.innerHTML=HEART;b.append(String(d.likes));b.setAttribute('aria-pressed',on);b.ariaLabel=(on?'좋아요 취소, ':'좋아요, ')+d.likes+'개'};
const hearts=d=>{heart($('love'),d);if(d.el)heart(d.el,d)},keepLikes=()=>{try{localStorage.setItem('snowman-likes',JSON.stringify([...liked].slice(-2000)))}catch{}};
async function love(d){if(d.wait)return;d.wait=true;const on=!liked.has(d.id),flip=v=>{v?liked.add(d.id):liked.delete(d.id);d.likes=Math.max(0,d.likes+(v?1:-1));hearts(d);keepLikes()};flip(on);try{await(await hall(store)).like(d.id,on)}catch(e){console.warn(e);flip(!on);if($('hall').hidden)say('좋아요를 저장하지 못했어요')}d.wait=false}
const card=(d,rank)=>{const c=document.createElement('div'),b=document.createElement('button'),k=document.createElement('button');c.className='piece';b.type=k.type='button';b.className='open';k.className='love';const i=document.createElement('img');i.alt='';if(d.thumb)i.src=d.thumb;const s=document.createElement('span'),n=document.createElement('b'),y=document.createElement('small');n.textContent=d.name;y.textContent='by '+d.by;s.append(n,y);b.append(i,s);if(rank){const r=document.createElement('em');r.textContent=rank;r.className='r'+Math.min(rank,4);r.ariaLabel=rank+'위';b.append(r)}b.onclick=()=>visit(d,c);k.onclick=()=>love(d);d.el=k;heart(k,d);c.append(b,k);return c};
async function browse(more){const me=++turnNo;for(const k of['top','new'])$(k).setAttribute('aria-pressed',sort===k);if(!more){list.replaceChildren();rows=[];note('불러오는 중…')}$('next').hidden=true;try{const H=await hall(store),l=await H.list(sort,more);if(me!==turnNo)return;rows.push(...l);if(sort==='top')l.sort((a,b)=>b.likes-a.likes||b.at-a.at);
    // 같은 좋아요 수는 같은 순위
    list.append(...l.map(d=>card(d,sort==='top'&&d.likes?1+rows.filter(q=>q.likes>d.likes).length:0)));$('next').hidden=!l.more;note(list.children.length?'':'아직 전시된 눈사람이 없어요. 첫 작품을 올려 보세요!');$('adminIn').hidden=!online||location.hash!=='#admin'||H.admin}catch(e){console.warn(e);if(me===turnNo)note('명예의 전당을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.')}}
for(const k of['top','new'])$(k).onclick=()=>{if(sort!==k){sort=k;browse()}};$('love').onclick=()=>love(shown);
$('trophy').onclick=()=>{$('hall').hidden=false;browse()};$('leave').onclick=()=>{$('hall').hidden=true};$('next').onclick=()=>browse(true);$('practice').hidden=online;let post=null;mailbox().then(d=>{post=d;$('mail').hidden=!d});
$('mail').onclick=async()=>{const b=$('mail'),H=await hall(store),l=await H.all();if(!l.length){note('먼저 눈사람을 완성해서 여기에 올려 주세요.');return}b.disabled=true;b.textContent='보내는 중…';try{const n=await mail(post,l);b.textContent=n+'개를 보냈어요! 채팅에 "보냈어"라고 알려 주세요'}catch(e){console.warn(e);b.textContent='보내지 못했어요. 다시 눌러 주세요'}b.disabled=false};
$('adminIn').onclick=async()=>{try{const H=await hall(store);if(await H.signIn())browse();else note('관리자 명단에 아직 없어요. 내 관리자 번호: '+H.uid())}catch(e){console.warn(e);note('로그인하지 못했어요.')}};
async function visit(d,b){if(busy)return;busy=true;b.classList.add('wait');try{const H=await hall(store),raw=await unzip(await H.shape(d.id));gclay??=new Clay(gl,true);gclay.unpack(raw);const e=gclay.extent();for(const o of[...guest.children])if(o!==gclay.G){guest.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose()})}
    let foot=.5;for(const o of gclay.chunks)if(o.visible){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<e.top*.32)foot=Math.max(foot,Math.hypot(p.getX(i),p.getZ(i)))}
    const P=plinth(foot,d.name,d.by),low=gclay.org.y+gclay.h*3;guest.add(P,gclay.G);gclay.G.position.y=P.userData.h-low-.05;gclay.G.rotation.y=d.turn;guest.position.set(0,W.land(0,0)+.05,0);guest.rotation.y=0;guest.visible=true;gext={top:e.top+P.userData.h-low,wide:Math.max(e.wide,foot*1.35)};
    hearts(d);seen0={stage,man:man.visible,nav:$('nav').hidden,ends:$('ends').hidden,balls:$('balls').hidden};shown=d;stage='visit';turnee=guest;spin=0;goal=null;usr.x=usr.y=usr.tilt=0;usr.zoom=1;man.visible=false;for(const q of balls)q.s.mesh.visible=false;guideOff();tip('');$('point').hidden=$('balls').hidden=$('ends').hidden=$('trophy').hidden=true;$('nav').hidden=$('guestbar').hidden=false;$('acts').hidden=$('size').hidden=$('colors').hidden=$('force').hidden=true;$('drop').hidden=d.id.startsWith('x-')||!(d.mine||H.admin);$('flag').hidden=d.mine||!online;$('drop').textContent='지우기';$('flag').textContent='신고';$('flag').disabled=false;$('hall').hidden=true;size();camera(0,true)}
  catch(e){console.warn(e);note('이 눈사람을 열지 못했어요.')}finally{busy=false;b.classList.remove('wait')}}
$('exit').onclick=()=>{const s=seen0;stage=s.stage;turnee=man;guest.visible=false;man.visible=s.man;for(const q of balls)q.s.mesh.visible=true;$('guestbar').hidden=true;$('nav').hidden=s.nav;$('ends').hidden=s.ends;$('balls').hidden=s.balls;$('trophy').hidden=false;spin=0;usr.x=usr.y=usr.tilt=0;usr.zoom=1;size();camera(0,true);$('hall').hidden=false};
const again=(b,ask,f)=>{b.onclick=async()=>{if(b.textContent!==ask){const t=b.textContent;b.textContent=ask;setTimeout(()=>{if(b.textContent===ask)b.textContent=t},3000);return}b.disabled=true;try{await f(await hall(store))}catch(e){console.warn(e);say('잘 안 됐어요. 잠시 뒤 다시 해 주세요')}b.disabled=false}};
again($('drop'),'정말 지울까요?',async H=>{await H.remove(shown.id);$('exit').onclick();browse()});again($('flag'),'정말 신고할까요?',async H=>{await H.report(shown.id);$('flag').textContent='신고함';say('알려 줘서 고마워요')});
$('post').onclick=()=>{$('shot').src=portrait();$('oops').hidden=true;try{$('oops').hidden=true;$('nick').value||=localStorage.getItem('snowman-nick')||''}catch{}$('form').hidden=false};$('cancel').onclick=()=>{$('form').hidden=true};
$('form').onsubmit=async e=>{e.preventDefault();const name=$('title').value.trim(),by=$('nick').value.trim(),oops=s=>{$('oops').textContent=s;$('oops').hidden=!s};if(!name||!by)return oops('눈사람 이름과 별명을 모두 적어 주세요.');const b=$('send');b.disabled=true;b.textContent='올리는 중…';
  try{const data=await zip(clay.pack());if(data.length>880000)throw Error('size');await(await hall(store)).add({name,by,thumb:$('shot').src,turn:front%(Math.PI*2),data});try{localStorage.setItem('snowman-nick',by)}catch{}$('form').hidden=true;$('title').value='';sort='new';$('hall').hidden=false;browse()}
  catch(x){console.warn(x);oops(x.message==='quota'?'오늘은 다섯 개를 모두 올렸어요. 내일 또 올려 주세요.':x.message==='size'?'눈사람이 너무 복잡해서 올리지 못했어요.':'올리지 못했어요. 인터넷 연결을 확인해 주세요.')}b.disabled=false;b.textContent='올리기'};

// ---------- 매 순간
let then=performance.now();camera(0,true);
let slow=0,seen=0;
function frame(now){const dt=clamp((now-then)/1000,.001,.05);
  // 느린 기기에서는 해상도를 조금씩 낮춰 부드럽게
  if(!document.hidden&&now-then<400){slow+=now-then;if(++seen===45){const p=gl.getPixelRatio();if(slow/seen>25&&p>1)gl.setPixelRatio(Math.max(1,p-.35));slow=seen=0}}
  then=now;hold-=dt;
  if(stage==='roll'){if($('hall').hidden)roll(dt)}else if(stage==='hop')hopping(dt);else{if(stage==='carve')work(dt);if(goal!==null){const a=goal-turnee.rotation.y;turnee.rotation.y+=a*(1-Math.exp(-dt*9));if(Math.abs(a)<.004)goal=null}else if(!ptr.on){turnee.rotation.y+=spin*dt;spin*=Math.exp(-dt*5);if(stage!=='carve'&&!calm)turnee.rotation.y+=dt*.45}if(hold<=0)tip('');if(sure>0&&(sure-=dt)<=0)$('again').textContent='새로 만들기'}
  camera(dt);W.clear(cam.position,look,dt);
  for(const o of bits)if(o.l>0){o.l-=dt;o.v.y-=6*dt;o.m.position.addScaledVector(o.v,dt);o.m.scale.setScalar(Math.max(.001,o.z*Math.min(1,o.l/o.t*1.6)));if(o.l<=0)o.m.visible=false}
  if(flakes.n){const{a,n,p}=flakes;p.position.set(eye.at.x,0,eye.at.z);for(let i=0;i<n;i++){a[i*3+1]-=dt*(.8+i%5*.14);a[i*3]+=Math.sin(now*.0008+i)*dt*.3;if(a[i*3+1]<0)a[i*3+1]=11}p.geometry.attributes.position.needsUpdate=true}
  if($('hall').hidden)gl.render(scene,cam);requestAnimationFrame(frame)}
$('wait').hidden=true;requestAnimationFrame(frame);
