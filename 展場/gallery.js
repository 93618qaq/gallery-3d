import * as THREE from 'three';
import {OrbitControls} from 'three/addons/OrbitControls.js';
import {WORKS,loadWork} from './works.js';

const renderer=new THREE.WebGLRenderer({antialias:true});
const TOUCH=matchMedia('(pointer:coarse)').matches, Q=new URLSearchParams(location.search);
renderer.setPixelRatio(Math.min(devicePixelRatio,TOUCH?3:2)); renderer.setSize(innerWidth,innerHeight); document.body.prepend(renderer.domElement);
const canvas=renderer.domElement, scene=new THREE.Scene(); scene.background=new THREE.Color(0xe9e5dd);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.03,60); camera.rotation.order='YXZ';

/* ---------- 貼圖工具（牆、地的光影直接畫在貼圖上，不吃即時燈） ---------- */
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function grain(g,w,h,a){for(let i=0;i<w*h/28;i++){g.fillStyle=Math.random()<.5?`rgba(255,255,255,${a})`:`rgba(0,0,0,${a})`;g.fillRect(Math.random()*w,Math.random()*h,2,2);}}
const basic=(o)=>new THREE.MeshBasicMaterial(o);
function mesh(geo,mat,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
function plane(w,h,mat,x,y,z,rx=0,ry=0){const m=mesh(new THREE.PlaneGeometry(w,h),mat,x,y,z);m.rotation.set(rx,ry,0,'YXZ');return m;}
const glowTex=tex(256,256,(g)=>{const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.45,'rgba(255,255,255,.42)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,256,256);});
function pool(x,y,z,w,d,color,op,add=true){const m=plane(w,d,basic({map:glowTex,color,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}),x,y,z,-Math.PI/2);return m;}
function text(lines,w,h,px,x,y,z,ry,color){const t=tex(Math.round(w*px),Math.round(h*px),(g,W,H)=>{g.fillStyle=color;g.textBaseline='top';let yy=4;
  for(const [s,size,sp] of lines){g.font=`${Math.round(size*px)}px "Songti TC","Noto Serif TC",serif`;g.letterSpacing=(sp||0)*px+'px';g.fillText(s,4,yy);yy+=size*px*1.55;}});
  return plane(w,h,basic({map:t,transparent:true,depthWrite:false}),x,y,z,0,ry);}

/* ---------- 一個白色大廳、兩道隔牆、四個停留點 ---------- */
const MOOD=!!document.body.dataset.mood;
const H=3.6, X0=-7, X1=7, Z0=-4.5, Z1=4.5;
const AREAS=[
 {name:'序',en:'I',view:[-4.6,3.4,0,-9]},
 {name:'浮游',en:'II',view:[-.9,2.9,-22,-11]},
 {name:'長台',en:'III',view:[3.1,-1.2,-90,-11]},
 {name:'相遇',en:'IV',view:[4.6,1,180,-11]}];
const wallTex=(washes,len)=>tex(2048,512,(g,w,h)=>{g.fillStyle=MOOD?'#cbc3b5':'#efebe3';g.fillRect(0,0,w,h);
  const top=g.createLinearGradient(0,0,0,h);top.addColorStop(0,MOOD?'rgba(70,54,36,.38)':'rgba(120,105,85,.20)');top.addColorStop(.28,'rgba(120,105,85,0)');top.addColorStop(.75,'rgba(120,105,85,0)');top.addColorStop(1,MOOD?'rgba(70,54,36,.16)':'rgba(120,105,85,.08)');g.fillStyle=top;g.fillRect(0,0,w,h);
  grain(g,w,h,.008);});
function wall(len,x,z,ry,washes){plane(len,H,basic({map:wallTex(washes,len)}),x,H/2,z,0,ry);
  const n=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry));                 /* 牆腳陰影縫 */
  plane(len,.022,basic({color:0xbab3a6}),x+n.x*.004,.0175,z+n.z*.004,0,ry);}
wall(14,0,Z0,0,[.16,.5,.84]); wall(14,0,Z1,Math.PI,[.17,.5,.83]);
wall(9,X0,0,Math.PI/2,[.3,.7]); wall(9,X1,0,-Math.PI/2,[.2,.45,.7]);
const WALLS=[[-2.6,-4.5,.8],[2.6,-.8,4.5]];                               /* [x, z起, z迄] */
for(const [x,a,b] of WALLS){const L=b-a,c=(a+b)/2,T=.16,end=a<=Z0?b:a;
  wall(L,x-T/2,c,-Math.PI/2,[.5]); wall(L,x+T/2,c,Math.PI/2,[.5]);
  plane(T,H,basic({color:0xd8d2c6}),x,H/2,end,0,end===b?0:Math.PI);
  pool(x,.0045,c,.8,L+.3,0x2a2015,.22,false);}
plane(14,9,basic({color:MOOD?0xbab2a6:0xe4e0d8}),0,H,0,Math.PI/2);
/* 亮面地板：下面放一份倒影，地板半透明蓋上去 */
const mirror=new THREE.Group(); mirror.scale.y=-1; scene.add(mirror);
const floorTex=tex(1024,660,(g,w,h)=>{g.fillStyle=MOOD?'#b8afa0':'#cdc6ba';g.fillRect(0,0,w,h);const r=g.createRadialGradient(w/2,h/2,h*.1,w/2,h/2,w*.6);r.addColorStop(0,'rgba(255,250,238,.22)');r.addColorStop(1,MOOD?'rgba(55,40,24,.27)':'rgba(70,58,40,.16)');g.fillStyle=r;g.fillRect(0,0,w,h);grain(g,w,h,.012);});
const floor=plane(14,9,basic({map:floorTex,transparent:true,opacity:.86,depthWrite:false}),0,0,0,-Math.PI/2); floor.renderOrder=-1;

const obstacles=[], slots={}, bobbers=[], hit=[], plates=[];
const fall=(a,b)=>basic({map:tex(8,256,(g,w,h)=>{const G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,a);G.addColorStop(1,b);g.fillStyle=G;g.fillRect(0,0,w,h);})});
const FACE=MOOD?[fall('#e7dfd0','#b5ab9b'),fall('#dad1c0','#a79d8d'),basic({color:0xfff4df}),basic({color:0x968d7f}),fall('#efe8da','#bfb5a5'),fall('#ddd4c4','#aaa090')]
  :[0xe4dfd5,0xd6d0c4,0xfaf8f3,0xbdb6a9,0xece8df,0xdbd5ca].map(c=>basic({color:c}));
function block(w,h,d,x,y,z,ry=0){const m=mesh(new THREE.BoxGeometry(w,h,d),FACE,x,y+h/2,z);m.rotation.y=ry;const r=m.clone();r.position.y=m.position.y;mirror.add(r);return m;}
const SOLD=new Set(['世界另一邊的思念','我們在不同時光中相遇']);   // 已售出紅點
function plate(name,x,y,z,ry){const px=900,w=.4,t=tex(w*px,.1*px,(g,W,H)=>{g.fillStyle='#4a443b';g.textAlign='left';g.textBaseline='middle';
    g.font=`${.028*px}px "PingFang TC",sans-serif`;g.fillText(name,8,H*.3);
    if(SOLD.has(name)){const c=g.fillStyle;g.fillStyle='#c8161d';g.beginPath();g.arc(8+g.measureText(name).width+18,H*.3,10,0,7);g.fill();g.fillStyle=c;}g.globalAlpha=.6;g.font=`${.02*px}px "PingFang TC",sans-serif`;g.fillText('宋立',8,H*.72);});
  plates.push(plane(w,.1,basic({map:t,transparent:true,depthWrite:false}),x,y,z,0,ry));}
const DEG=Math.PI/180;
function slot(name,room,x,y,z,a){slots[name]={room,pos:new THREE.Vector3(x,y,z),face:a*DEG};}
const stations={}, unit=new THREE.BoxGeometry(1,1,1);
function makeStation(name,room,d){
  const st={name,room,...d}; st.def={x:d.x,z:d.z,h:d.h,a:d.a,s:d.s};
  st.box=mesh(unit,FACE,0,0,0); st.box.userData.name=name; st.ref=st.box.clone(); mirror.add(st.ref);
  st.top=pool(0,0,0,.4,.4,0x2a2015,.3,false);
  if(MOOD&&!st.base){ st.light=pool(0,.0042,0,2,2,0xffdcae,.3); }
  if(!st.base){ st.floor=pool(0,.003,0,1,1,0x2a2015,.34,false); st.ob=[0,0,.3]; obstacles.push(st.ob); }
  plate(name,0,0,0,0); st.plate=plates[plates.length-1];
  slot(name,room,0,0,0,0); stations[name]=st; apply(st); return st; }
function apply(st){ const a=st.a*DEG, f=[Math.sin(a),Math.cos(a)], y=st.base+st.h;
  for(const m of [st.box,st.ref]){ m.position.set(st.x,st.base+st.h/2,st.z); m.scale.set(st.s,st.h,st.s); m.rotation.y=a; }
  st.top.position.set(st.x,y+.002,st.z);
  if(st.light){ st.light.position.set(st.x,.0042,st.z); }
  if(st.floor){ st.floor.position.set(st.x,.003,st.z); st.floor.scale.set(st.s*2.6,st.s*2.6,1); st.ob[0]=st.x; st.ob[1]=st.z; st.ob[2]=st.s*.66; }
  st.plate.position.set(st.x+f[0]*(st.s/2+.003),y-Math.min(.1,st.h/2),st.z+f[1]*(st.s/2+.003)); st.plate.rotation.y=a;
  slots[st.name].pos.set(st.x,y,st.z); slots[st.name].face=a;
  if(st.work){ st.work.position.copy(slots[st.name].pos); st.work.rotation.y=a; st.hit.position.set(st.x,y+st.hy,st.z); st.hit.rotation.y=a; } }
function stand(name,room,x,z,h,a,s=.46){ makeStation(name,room,{x,z,h,a,s,base:0}); }
/* I 序：一高三低，錯落 */
stand('森林記事官',0,-4.8,-1.5,1.18,0,.5); stand('沒有靠岸的思念',0,-6,0,.86,25); stand('尚未結束的遊戲',0,-3.6,-.3,.98,-20); stand('旁觀者',0,-5.8,1.6,.74,35);
/* II 浮游：三隻鯨魚，三種高度 */
stand('風穿過古城之後',1,-.8,-1,1.02,8,.6); stand('天空長出了島',1,.9,-2.1,.72,-12,.66); stand('鐘聲消失之前',1,1.6,.7,1.22,-30,.54);
/* III 長台：一座長白台，四件各墊不同高度 */
block(.9,.42,4.9,6.35,0,-1.1); pool(6.3,.003,-1.1,1.9,6,0x2a2015,.3,false);
for(let z=-3.2;z<1.1;z+=.6) obstacles.push([6.35,z,.5]);
[['昔日的故事',-3,.3,.44],['深夜華爾滋',-1.75,.62,.4],['世界另一邊的思念',-.5,.18,.5],['成為王的前夕',.75,.48,.4]].forEach(([n,z,r,w])=>makeStation(n,2,{x:6.3,z,h:r,a:-90,s:w,base:.42}));
/* IV 相遇：一件、一面牆、一大片地 */
stand('我們在不同時光中相遇',3,4.6,3,.96,180,.5);
function words(lines,w,h,x,y,z,ry){const t=tex(w*600,h*600,(g)=>{g.fillStyle='#38332c';g.textBaseline='top';let yy=4;for(const [s,size,sp,al] of lines){g.globalAlpha=al;g.font=`300 ${size*600}px "PingFang TC",sans-serif`;g.letterSpacing=sp*600+'px';g.fillText(s,4,yy);yy+=size*600*1.6;}});
  plane(w,h,basic({map:t,transparent:true,depthWrite:false}),x,y,z,0,ry);}

words([['浮　游',.1,.04,.85]],.6,.2,.1,2.2,-4.49,0);
words([['相　遇',.1,.04,.85]],.6,.2,4.65,2.15,4.49,Math.PI);

/* ---------- 均勻柔光 ---------- */
scene.add(new THREE.HemisphereLight(0xfffdfa,MOOD?0x8f806a:0xb6b4b2,MOOD?1.45:1.9));
const spots=MOOD?Array.from({length:WORKS.length},()=>{const l=new THREE.SpotLight(0xffdcaa,0,0,.3,.8,2);scene.add(l,l.target);return l;}):[];
function aim(){ const here=Object.values(stations);   // 每件固定一盞，不隨站的區域開關
  spots.forEach((l,k)=>{const st=here[k]; if(!st){l.intensity=0;return;} const t=slots[st.name]; l.position.set(t.pos.x,t.pos.y+1.5,t.pos.z); l.target.position.copy(t.pos); l.intensity=13;}); }

const key=new THREE.DirectionalLight(0xfffaf4,.9); camera.add(key,key.target); key.position.set(.7,.9,.5); key.target.position.set(0,0,-2); scene.add(camera);
let room=-1;
function setRoom(i){ if(i===room) return; room=i; const r=AREAS[i], z=document.getElementById('zone');
  z.children[0].textContent=r.en; z.children[1].textContent=r.name; document.querySelectorAll('#dots button').forEach((b,k)=>b.classList.toggle('on',k===i)); aim(); }

/* ---------- 作品載入 ---------- */
const groups={}; let done=0, failed=[]; const loadEl=document.getElementById('load');
for(const w of WORKS){ loadWork(w,renderer).then(g=>{ const tint={"沒有靠岸的思念": [0.969, 1.006, 1.039], "尚未結束的遊戲": [0.895, 1.099, 1.078], "旁觀者": [1.016, 0.981, 1.0], "世界另一邊的思念": [1.035, 0.995, 0.959], "成為王的前夕": [0.891, 0.999, 1.174], "我們在不同時光中相遇": [0.941, 1.039, 1.061], "森林記事官": [0.931, 1.016, 1.105], "昔日的故事": [0.993, 0.94, 1.082], "深夜華爾滋": [1.09, 0.984, 0.958], "天空長出了島": [1.089, 0.993, 0.89]}[w.name]; if(tint){ const seen=new Set(); g.traverse(o=>{ for(const m of [].concat(o.material||[])) if(m.color&&!seen.has(m)){ seen.add(m); m.color.r*=tint[0]; m.color.g*=tint[1]; m.color.b*=tint[2]; } }); }const s=slots[w.name]; g.position.copy(s.pos); g.rotation.y=s.face; scene.add(g); groups[w.name]=g;
    const sz=g.userData.size, box=new THREE.Mesh(new THREE.BoxGeometry(Math.max(sz.x,.36),sz.y+.3,Math.max(sz.z,.36)),new THREE.MeshBasicMaterial({visible:false}));
    box.position.copy(s.pos).y+=(sz.y-.3)/2; box.rotation.y=s.face; box.userData.name=w.name; scene.add(box); hit.push(box);
    const st=stations[w.name]; st.work=g; st.hit=box; st.hy=(sz.y-.3)/2; apply(st);
  }).catch(e=>{console.error(w.name,e);failed.push(w.name);}).finally(()=>{done++;loadEl.textContent=failed.length?`載入失敗：${failed.join('、')}`:done<WORKS.length?`作品載入中 ${done}／${WORKS.length}`:'';window.hallDone=done;window.hallFailed=failed;}); }

/* ---------- 走動 ---------- */
const pos=new THREE.Vector3(-4.6,1.5,3.4); let yaw=0,pitch=-6*DEG, path=[], inspecting=null, saved=null;
const PAD=.25;
function free(x,z){ return x>X0+PAD&&x<X1-PAD&&z>Z0+PAD&&z<Z1-PAD
  &&!WALLS.some(([wx,a,b])=>Math.abs(x-wx)<.08+PAD&&z>a-PAD&&z<b+PAD)
  &&!obstacles.some(([ox,oz,r])=>(x-ox)**2+(z-oz)**2<(r+.12)**2); }
function move(dx,dz){ if(free(pos.x+dx,pos.z+dz)){pos.x+=dx;pos.z+=dz;return true;} if(free(pos.x+dx,pos.z)){pos.x+=dx;return Math.abs(dx)>1e-4;} if(free(pos.x,pos.z+dz)){pos.z+=dz;return Math.abs(dz)>1e-4;} return false; }
const roomAt=(x,z)=>x<-2.6?0:x<2.6?1:z>.2&&x>3.4?3:2;
function viewOf(i){const [x,z,a,p]=AREAS[i].view;return {x,z,yaw:a*DEG,pitch:p*DEG};}
const GATES=[[[-3.2,2.6],[-2,2.6]],[[2,-2.6],[3.2,-2.6]],[]];   /* 區與區之間要經過的點 */
function goRoom(i,instant){ leave(); const to=viewOf(i);
  if(instant){pos.x=to.x;pos.z=to.z;yaw=to.yaw;pitch=to.pitch;path=[];return;}
  let k=Math.max(0,room); const pts=[];
  while(k!==i){const step=i>k?1:-1, g=GATES[Math.min(k,k+step)]; pts.push(...(step>0?g:[...g].reverse())); k+=step;}
  path=pts.map(([x,z])=>({x,z})); path.push({x:to.x,z:to.z,yaw:to.yaw,pitch:to.pitch});
}
const dots=document.getElementById('dots');
AREAS.forEach((r,i)=>{const b=document.createElement('button');b.textContent=i+1;b.title=r.name;b.onclick=()=>goRoom(i);dots.appendChild(b);});
document.getElementById('prev').onclick=()=>goRoom(Math.max(0,room-1));
document.getElementById('next').onclick=()=>goRoom(Math.min(3,room+1));

/* ---------- 近看 ---------- */
const orbit=new OrbitControls(camera,canvas); orbit.enabled=false; orbit.enableDamping=true; orbit.enablePan=false; orbit.minDistance=.3; orbit.maxDistance=1.2; orbit.maxPolarAngle=87.7*DEG; orbit.minPolarAngle=25*DEG;
const cap=document.getElementById('cap'), back=document.getElementById('back'), nav=document.getElementById('nav');
const pageLink=document.createElement('a'); pageLink.textContent='看作品頁 ↗'; pageLink.target='_blank'; pageLink.rel='noopener';
pageLink.style.cssText='position:fixed;right:20px;top:66px;display:none;background:#ffffffd0;border:1px solid #0002;border-radius:30px;padding:8px 14px;font:14px "PingFang TC",sans-serif;color:#2f2c28;text-decoration:none'; document.body.appendChild(pageLink);
function enter(name){ const s=slots[name], g=groups[name]; if(!g) return; path=[]; const pw=WORKS.find(x=>x.name===name); if(pw){ pageLink.href=pw.dir+'index.html'; pageLink.style.display='block'; } inspecting=name; document.body.classList.add('near'); saved={x:pos.x,z:pos.z,yaw,pitch};
  setRoom(s.room); plates.forEach(p=>p.visible=false); const h=g.userData.size.y, f=new THREE.Vector3(Math.sin(s.face),0,Math.cos(s.face)), c=g.position.clone(); c.y+=h/2;
  camera.position.copy(c).addScaledVector(f,Math.max(.55,h*1.9)*(innerWidth<innerHeight?1.35:1)); camera.position.y+=.1; orbit.target.copy(c); orbit.enabled=true; orbit.update();
  cap.innerHTML=`${name}${SOLD.has(name)?'<i title="已售出" style="display:inline-block;width:.55em;height:.55em;border-radius:50%;background:#c8161d"></i>':''}<small>宋立・拖曳旋轉，滾輪或雙指縮放</small>`; cap.style.display='block'; back.style.display='block'; nav.style.display='none'; editBtn.style.display='none'; }
function leave(){ if(!inspecting) return; inspecting=null; document.body.classList.remove('near'); pageLink.style.display='none'; orbit.enabled=false; plates.forEach(p=>p.visible=true); Object.assign(pos,{x:saved.x,z:saved.z}); yaw=saved.yaw; pitch=saved.pitch; cap.style.display=back.style.display='none'; nav.style.display='flex'; editBtn.style.display=''; }
back.onclick=leave;

/* ---------- 調整展台 ---------- */
const KEY='songli-white-layout', KEYS=['x','z','h','a','s'];
try{ const saved0=JSON.parse(localStorage.getItem(KEY)||'{}'); for(const [n,v] of Object.entries(saved0)) if(stations[n]){ for(const k of KEYS) if(Number.isFinite(v[k])) stations[n][k]=v[k]; apply(stations[n]); } }catch(e){ console.warn('配置讀取失敗',e); }
const layout=()=>Object.fromEntries(Object.values(stations).map(st=>[st.name,Object.fromEntries(KEYS.map(k=>[k,+st[k].toFixed(3)]))]));
const save=()=>localStorage.setItem(KEY,JSON.stringify(layout()));
const css=document.createElement('style'); css.textContent='#editBtn{position:fixed;right:20px;top:20px;background:#ffffffd0;border:1px solid #0002}#editor{position:fixed;right:20px;top:66px;width:212px;display:none;background:#fffffff0;border:1px solid #0002;border-radius:16px;padding:12px;font:13px/1.6 "PingFang TC",sans-serif}#editor b{display:block;font-size:15px}#editor .row{display:flex;justify-content:space-between;align-items:center}#editor button{border:1px solid #0002;margin:3px 0;padding:4px 12px}@media(max-width:700px){#editor{left:12px;right:12px;width:auto;top:auto;bottom:90px}}'; document.head.appendChild(css);
const editBtn=document.createElement('button'); editBtn.id='editBtn'; editBtn.textContent='調整展台'; document.body.appendChild(editBtn);
if(!Q.has('edit')) editBtn.remove(); /* 公開版預設不顯示「調整展台」，網址加 ?edit=1 才出現 */
const panel=document.createElement('div'); panel.id='editor'; document.body.appendChild(panel);
panel.innerHTML='<b></b><span></span><div class="row">高度<span><button data-h="-0.05">矮</button> <button data-h="0.05">高</button></span></div><div class="row">大小<span><button data-s="-0.04">小</button> <button data-s="0.04">大</button></span></div><div class="row">轉向<span><button data-a="15">左</button> <button data-a="-15">右</button></span></div><div class="row"><button data-do="copy">複製配置</button><button data-do="reset">還原預設</button></div><small></small>';
let editing=false, sel=null;
const edges=new THREE.LineSegments(new THREE.EdgesGeometry(unit),new THREE.LineBasicMaterial({color:0xc8702f})); edges.visible=false; scene.add(edges);
const msg=t=>panel.querySelector('small').textContent=t;
function select(st){ sel=st; edges.visible=!!st; panel.querySelector('b').textContent=st?st.name:'點一個展台';
  panel.querySelector('span').textContent=st?`高 ${Math.round(st.h*100)}・寬 ${Math.round(st.s*100)} 公分`:'按住拖曳就能搬'; outline(); }
function outline(){ if(!sel) return; edges.position.copy(sel.box.position); edges.scale.copy(sel.box.scale).multiplyScalar(1.01); edges.rotation.y=sel.box.rotation.y; }
function setEditing(v){ leave(); editing=v; editBtn.textContent=v?'完成':'調整展台'; panel.style.display=v?'block':'none'; if(!v) select(null); else { select(null); msg('自動存在這個瀏覽器'); } }
editBtn.onclick=()=>setEditing(!editing);
panel.onclick=e=>{ const d=e.target.dataset; if(!d) return;
  if(d.do==='reset'){ for(const st of Object.values(stations)){ Object.assign(st,st.def); apply(st); } localStorage.removeItem(KEY); select(sel); msg('已還原'); return; }
  if(d.do==='copy'){ const t=JSON.stringify(layout()); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>msg('已複製，貼給我就能定案')).catch(()=>prompt('全選複製這段',t)); return; }
  if(!sel||!(d.h||d.s||d.a)) return;
  if(d.h) sel.h=THREE.MathUtils.clamp(sel.h+ +d.h,sel.base?.1:.3,sel.base?.9:1.45);
  if(d.s) sel.s=THREE.MathUtils.clamp(sel.s+ +d.s,.32,sel.base?.6:1);
  if(d.a) sel.a=(sel.a+ +d.a)%360;
  apply(sel); select(sel); save(); aim(); };
const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0), hitPt=new THREE.Vector3(); let grab=null;
function castAt(e){ ptr.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2); ray.setFromCamera(ptr,camera); }
function grabStation(e){ castAt(e); const h=ray.intersectObjects([...hit,...Object.values(stations).map(s=>s.box)])[0]; if(!h) return false;
  const st=stations[h.object.userData.name]; select(st); floorPlane.constant=-h.point.y; grab={st,dx:st.x-h.point.x,dz:st.z-h.point.z}; return true; }
function dragStation(e){ castAt(e); if(!ray.ray.intersectPlane(floorPlane,hitPt)) return; const st=grab.st, m=st.s/2+.05;
  if(st.base){ st.z=THREE.MathUtils.clamp(hitPt.z+grab.dz,-3.55+st.s/2,1.35-st.s/2); st.x=THREE.MathUtils.clamp(hitPt.x+grab.dx,5.9+st.s/2,6.8-st.s/2); }
  else{ const x=THREE.MathUtils.clamp(hitPt.x+grab.dx,X0+m,X1-m), z=THREE.MathUtils.clamp(hitPt.z+grab.dz,Z0+m,Z1-m);
    const blocked=(x>5.9-m&&z>-3.55-m&&z<1.35+m)||WALLS.some(([wx,a,b])=>Math.abs(x-wx)<.08+m&&z>a-m&&z<b+m); if(blocked) return; st.x=x; st.z=z; }
  st.room=slots[st.name].room=st.base?2:roomAt(st.x,st.z); apply(st); outline(); aim(); }

/* ---------- 輸入 ---------- */
const keys={}; let drag=null; const ray=new THREE.Raycaster(), ptr=new THREE.Vector2();
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'){if(editing)setEditing(false);else leave();}if(e.code.startsWith('Arrow'))e.preventDefault();});
addEventListener('keyup',e=>keys[e.code]=false); addEventListener('blur',()=>{for(const k in keys)keys[k]=false;drag=null;});
canvas.addEventListener('pointerdown',e=>{if(!inspecting){ if(editing&&grabStation(e)){canvas.setPointerCapture(e.pointerId);path=[];return;} drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(grab){dragStation(e);return;}if(!drag||inspecting)return;yaw-=(e.clientX-drag.x)*.0042;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-drag.y)*.0032,-.7,.55);drag.x=e.clientX;drag.y=e.clientY;path=[];});
canvas.addEventListener('pointercancel',()=>{drag=null;grab=null;});
canvas.addEventListener('pointerup',e=>{if(grab){grab=null;save();select(sel);return;}const d=drag;drag=null;if(!d||inspecting||Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>7)return;
  ptr.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ptr,camera);
  const h=ray.intersectObjects(hit)[0];
  if(!editing&&h&&h.distance<6&&slots[h.object.userData.name].room===room){enter(h.object.userData.name);return;}
  const t=-ray.ray.origin.y/ray.ray.direction.y;            /* 點地板＝走過去 */
  if(t>0&&t<9){const p=ray.ray.at(t,new THREE.Vector3());path=[{x:p.x,z:p.z}];}});
canvas.addEventListener('wheel',e=>{if(inspecting)return;e.preventDefault();path=[];const s=-Math.sign(e.deltaY)*Math.min(.25,Math.abs(e.deltaY)*.002);move(-Math.sin(yaw)*s,-Math.cos(yaw)*s);},{passive:false});
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?74:62;camera.updateProjectionMatrix();});
dispatchEvent(new Event('resize'));

/* ---------- 每幀 ---------- */
const lerpAng=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
let last=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!inspecting){
    const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0), s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
    yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*1.8*dt;
    if(f||s){path=[];const v=1.7*dt;move((-Math.sin(yaw)*f+Math.cos(yaw)*s)*v,(-Math.cos(yaw)*f-Math.sin(yaw)*s)*v);}
    if(path.length){const p=path[0],dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz),v=Math.min(d,2.2*dt);
      if(d<.04){if(p.yaw!==undefined){yaw=lerpAng(yaw,p.yaw,1-Math.exp(-5*dt));pitch+=(p.pitch-pitch)*(1-Math.exp(-5*dt));if(Math.abs(Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw)))<.01)path.shift();}else path.shift();}
      else{ yaw=lerpAng(yaw,Math.atan2(-dx,-dz),1-Math.exp(-4*dt));
        if(p.yaw!==undefined||path.length>1){pos.x+=dx/d*v;pos.z+=dz/d*v;} else if(!move(dx/d*v,dz/d*v)) path=[]; }}
    camera.position.copy(pos); camera.rotation.set(pitch,yaw,0);
    const r=roomAt(pos.x,pos.z); if(r>=0) setRoom(r);
  } else orbit.update();
  renderer.render(scene,camera);
});
goRoom(THREE.MathUtils.clamp((+Q.get('room')||1)-1,0,3),true);
window.hall={stations,goRoom,enter,leave,free,roomAt,pos,slots};

// 藝術家介紹（牆上＋按鈕）與作品介紹卡；資料來自松風閣官網
(() => {
  const D = window.INTRO, canvas = renderer.domElement;
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const dlg = el('dialog', {id: 'bio'}, el('h2', {tabIndex: -1, autofocus: true, textContent: D.full}), el('p', {textContent: D.born}), ...D.intro.map(t => el('p', {textContent: t})),
    ...D.secs.flatMap(([h, items]) => [el('h3', {textContent: h}), el('ul', {}, ...items.map(t => el('li', {textContent: t})))]),
    el('form', {method: 'dialog'}, el('button', {textContent: '關閉'})));
  const btn = el('button', {id: 'bioBtn', textContent: '藝術家介紹', onclick: () => dlg.showModal()});
  const body = el('div', {id: 'descBody'}), toggle = el('button', {id: 'descBtn', textContent: '收起介紹'});
  const card = el('section', {id: 'desc', hidden: true}, toggle, body);
  toggle.onclick = () => { body.hidden = !body.hidden; toggle.textContent = body.hidden ? '作品介紹' : '收起介紹'; frame(); };
  document.body.append(btn, card, dlg);
  const cap = document.getElementById('cap');
  // 直式畫面：卡片展開時把畫面上移、拉遠，讓整幅畫露在卡片上方
  const frame = () => { const open = document.body.classList.contains('near') && !card.hidden && !body.hidden && body.children.length > 1, narrow = innerWidth < 700;   // 只有材質尺寸一行就不縮
    const wk = window.hall?.works?.find(w => w.name === cap.textContent.split('｜').pop()), wide = wk?.w > wk?.h * 1.25;   // 手機看橫幅畫：上下本來就有空間，不縮小
    camera.zoom = !open ? 1 : narrow ? (wide ? 1 : .66) : .78;   // 直式往上讓、橫式往左讓
    if (open) camera.setViewOffset(innerWidth, innerHeight, narrow ? 0 : 170, narrow ? innerHeight * .13 : 0, innerWidth, innerHeight); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); };
  addEventListener('resize', frame);
  const sync = () => {
    const near = document.body.classList.contains('near'), info = near && D.works[cap.firstChild?.textContent];
    card.hidden = !info; frame(); if (!info) return;
    body.replaceChildren(el('p', {className: 'meta', textContent: info.meta}), ...info.text.map(t => el('p', {textContent: t}))); body.scrollTop = 0; frame();
  };
  // 只看標題與近看狀態，不能監看整頁（卡片自己改內容會不斷觸發自己）
  const mo = new MutationObserver(sync); mo.observe(cap, {childList: true, characterData: true, subtree: true}); mo.observe(document.body, {attributes: true, attributeFilter: ['class']});
  // 牆上的藝術家介紹：掛在沒有畫的那面牆
  const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const g = c.getContext('2d'); g.textBaseline = 'top'; g.textAlign = 'center';
  const sec = h => (D.secs.find(([n]) => n === h) || [h, []])[1];
  let y = 10;
  const write = (t, size, alpha, gap, font = '"PingFang TC",sans-serif', sp = 0) => { g.font = `${size}px ${font}`; g.letterSpacing = sp + 'px'; g.fillStyle = `rgba(56,51,44,${alpha})`; g.fillText(t, 800 + sp / 2, y, 1560); y += size + gap; };
  const serif = '"Songti TC","Noto Serif TC",serif';
  write('宋　立', 180, 1, 46, serif, 16); write('雕件作品十二件', 56, .7, 62, serif, 10);
  write('陶瓷　｜　1990 年生於臺灣　｜　國立臺南藝術大學 碩士', 50, .95, 40);
  for (const t of sec('獎項').slice(0, 3)) write(t.replace(/\s+/g, ' '), 42, .82, 20);
  y += 26; write('點一下看完整經歷', 36, .5, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8 * 900 / 1600), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false}));
  panel.position.set(-4.65, 2.3, Z0 + .006); scene.add(panel);
  window.introPanel = panel;
  const ray = new THREE.Raycaster(); let down = null;
  canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  canvas.addEventListener('pointerup', e => { if (!down || document.body.classList.contains('near') || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); if (ray.intersectObject(panel).length) dlg.showModal(); });
})();
