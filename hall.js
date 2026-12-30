// 명예의 전당 저장소: Firebase가 설정되면 모두의 전당, 아니면 이 기기만의 연습 전당
import {firebase,HIDE_AT} from './config.js';
const V='13.5.1',CDN=`https://www.gstatic.com/firebasejs/${V}/`,PAGE=24,MAXRAW=40e6;
export const online=!!firebase;
// ---- 압축
const pipe=(b,s)=>new Response(new Blob([b]).stream().pipeThrough(s));
export const zip=async b=>new Uint8Array(await pipe(b,new CompressionStream('gzip')).arrayBuffer());
export const unzip=async b=>{const r=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),out=[];let n=0;for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>MAXRAW){r.cancel();throw Error('too big')}out.push(value)}const o=new Uint8Array(n);let i=0;for(const c of out){o.set(c,i);i+=c.length}return o};
const okThumb=t=>typeof t==='string'&&/^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(t);
const clean=(id,d,uid)=>({id,name:String(d.name).slice(0,12),by:String(d.by).slice(0,10),thumb:okThumb(d.thumb)?d.thumb:'',turn:Number(d.turn)||0,flags:d.flags|0,likes:Math.max(0,d.likes|0),at:d.at?.toMillis?.()??(+d.at||0),mine:d.uid===uid});

// 게임에 함께 실린 전시품 (exhibits/list.json). 누구에게나 보인다
let fixed=null;const exhibits=()=>fixed??=(self.claude?Promise.resolve([]):fetch('./exhibits/list.json').then(r=>r.ok?r.json():[]).catch(()=>[])).then(l=>Array.isArray(l)?l:[]);
const text=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
function local(store){const all=async()=>await store('readonly',o=>o.get('hall'))||[],put=v=>store('readwrite',o=>o.put(v,'hall')),extra=()=>{try{return JSON.parse(localStorage.getItem('snowman-fixed-likes'))||{}}catch{return{}}};
  return{admin:false,async list(sort,after){if(after)return[];const x=extra(),own=await all().catch(()=>[]);return[...own.map(d=>clean(d.id,{...d,at:d.at??parseInt(d.id,36),uid:1},1)),...(await exhibits()).map(d=>clean('x-'+d.file,{...d,likes:(d.likes|0)+(x[d.file]?1:0)},1))].sort((a,b)=>sort==='top'&&b.likes-a.likes||b.at-a.at)},
    async like(id,on){if(id.startsWith('x-')){const x=extra();if(on)x[id.slice(2)]=1;else delete x[id.slice(2)];localStorage.setItem('snowman-fixed-likes',JSON.stringify(x));return}const l=await all(),d=l.find(d=>d.id===id);if(d){d.likes=Math.max(0,(d.likes|0)+(on?1:-1));await put(l)}},
    async shape(id){if(id.startsWith('x-')){const f=(await exhibits()).find(d=>d.file===id.slice(2))?.file;if(!/^[a-z0-9-]+$/.test(f||''))throw Error('gone');const r=await fetch('./exhibits/'+f+'.bin');if(!r.ok)throw Error('gone');return new Uint8Array(await r.arrayBuffer())}return(await all()).find(d=>d.id===id).data},
    async add(d){const l=await all();l.unshift({id:Date.now().toString(36),...d});await put(l.slice(0,20))},async remove(id){await put((await all()).filter(d=>d.id!==id))},async report(){},all}}
// 클로드 안에서 열었을 때: 만든 작품을 공개 전당에 실을 수 있게 보낸다
export const mailbox=()=>self.claude?.use?Promise.race([self.claude.use('db'),new Promise(r=>setTimeout(r,20000,null))]).catch(()=>null):Promise.resolve(null);
export async function mail(db,l){for(const d of l){const id='s'+d.id,s=text(d.data),n=Math.ceil(s.length/150000);for(let i=0;i<n;i++)await db.doc('outboxdata/'+id+'-'+i).set({part:s.slice(i*150000,(i+1)*150000)});await db.doc('outbox/'+id).set({name:d.name,by:d.by,turn:d.turn,thumb:d.thumb,at:parseInt(d.id,36)||0,parts:n,size:d.data.length})}return l.length}

async function remote(){
  const[A,F,U]=await Promise.all([import(CDN+'firebase-app.js'),import(CDN+'firebase-firestore-lite.js'),import(CDN+'firebase-auth.js')]);
  const app=A.initializeApp(firebase),db=F.getFirestore(app),auth=U.getAuth(app);await auth.authStateReady();
  const D=(c,id)=>F.doc(db,c,id),user=async()=>auth.currentUser||(await U.signInAnonymously(auth)).user;let last=null;
  const S={admin:false,uid:()=>auth.currentUser?.uid,
    async list(sort,after){const q=[F.orderBy(sort==='top'?'likes':'at','desc')];if(after&&last)q.push(F.startAfter(last));const r=await F.getDocs(F.query(F.collection(db,'snowmen'),...q,F.limit(PAGE)));last=r.docs.at(-1)||last;const l=r.docs.map(d=>clean(d.id,d.data(),auth.currentUser?.uid)).filter(d=>S.admin||d.mine||d.flags<HIDE_AT);l.more=r.docs.length===PAGE;return l},
    async shape(id){const d=await F.getDoc(D('shapes',id));if(!d.exists())throw Error('gone');return d.data().data.toUint8Array()},
    async add({name,by,thumb,turn,data}){const u=(await user()).uid,id=F.doc(F.collection(db,'snowmen')).id,q=await F.getDoc(D('quota',u)),day=Math.floor(Date.now()/864e5),n=q.exists()&&q.data().day===day?q.data().n+1:1;if(n>5)throw Error('quota');
      const b=F.writeBatch(db);b.set(D('quota',u),{day,n,last:id});b.set(D('snowmen',id),{uid:u,name,by,thumb,turn,at:F.serverTimestamp(),flags:0,likes:0});b.set(D('shapes',id),{uid:u,data:F.Bytes.fromUint8Array(data)});await b.commit()},
    async remove(id){await user();const b=F.writeBatch(db);b.delete(D('snowmen',id));b.delete(D('shapes',id));await b.commit()},
    async like(id,on){const u=(await user()).uid,b=F.writeBatch(db),L=D('likes',id+'_'+u);if(on)b.set(L,{id,uid:u});else b.delete(L);b.update(D('snowmen',id),{likes:F.increment(on?1:-1)});await b.commit()},
    async report(id){const u=(await user()).uid,b=F.writeBatch(db);b.set(D('reports',id+'_'+u),{id,uid:u,at:F.serverTimestamp()});b.update(D('snowmen',id),{flags:F.increment(1)});await b.commit()},
    async check(){const u=auth.currentUser;S.admin=!!u&&(await F.getDoc(D('admins',u.uid)).catch(()=>null))?.exists()===true},
    async signIn(){await U.signInWithPopup(auth,new U.GoogleAuthProvider());await S.check();return S.admin}};
  if(location.hash==='#admin')await S.check();return S}
let made=null;export const hall=store=>made??=(online?remote():Promise.resolve(local(store))).catch(e=>{made=null;throw e});
