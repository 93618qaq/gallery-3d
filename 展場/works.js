import * as THREE from 'three';
import {GLTFLoader} from '../作品2_藍鳥/viewer/GLTFLoader.js';
import {MeshoptDecoder} from '../作品2_藍鳥/viewer/meshopt_decoder.module.js';
const R='https://93618qaq.github.io/', L='../';
export const WORKS=[
 {no:115,name:'風穿過古城之後',dir:L+'風穿過古城之後/',tilt:0},
 {no:114,name:'沒有靠岸的思念',dir:L+'兔子白圓柱/',tilt:45},
 {no:116,name:'尚未結束的遊戲',dir:L+'尚未結束的遊戲/',tilt:0},
 {no:117,name:'旁觀者',dir:L+'旁觀者/',tilt:135,up:[-0.0774,0.9961,-0.0411],height:.3},
 {no:118,name:'世界另一邊的思念',dir:L+'世界另一邊的思念/',model:'model-gallery.glb',tilt:0,up:[0.019,1,0.01246],height:.36,fridge:'fridge.json'},
 {no:119,name:'成為王的前夕',dir:L+'成為王的前夕/',tilt:0,height:.34,lit:'details.js'},
 {no:120,name:'我們在不同時光中相遇',dir:L+'我們在不同時光中相遇/',tilt:-168.8,up:[-0.0358,0.99574,-0.08501],height:.29},
 {no:121,name:'森林記事官',dir:L+'森林記事官/',tilt:17,height:.43},
 {no:122,name:'昔日的故事',dir:R+'gallery-story/',tilt:0,height:.3},
 {no:123,name:'鐘聲消失之前',dir:R+'gallery-bell/',tilt:-120,up:[-0.168,0.9625,0.2127],height:.36},
 {no:124,name:'深夜華爾滋',relight:true,dir:R+'gallery-waltz/',tilt:0,height:.32,lit:'hall-details.js'},
 {no:125,name:'天空長出了島',dir:R+'gallery-island/',tilt:28,height:.43}
];
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function addFridge(root,work){
  const res=await fetch(work.dir+work.fridge); if(!res.ok) throw new Error('fridge');
  const fridge=await res.json(), legs=root.getObjectByName('legfill'); if(legs) legs.removeFromParent();
  const box=new THREE.Box3().setFromObject(root,true); if(legs) root.add(legs);
  const off=box.getCenter(new THREE.Vector3()); off.y=box.min.y;
  let body; root.traverse(p=>{if(!body&&p.isMesh) body=p.material;});
  for(const [name,part] of [['fridgeDoor',fridge.door],['fridgeEdge',fridge.crumb]]){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(part.position,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(part.uv,2));
    if(part.index) g.setIndex(part.index);
    if(part.normal) g.setAttribute('normal',new THREE.Float32BufferAttribute(part.normal,3)); else g.computeVertexNormals();
    const mat=body.clone(); mat.side=THREE.DoubleSide;
    const m=new THREE.Mesh(g,mat); m.name=name; m.position.copy(off); root.add(m);
  }
}
// 原本是不受光材質的作品，換成和其他件一樣會吃展場燈光的材質
function lit(g,old){
  const o={roughness:.85,metalness:0,side:old.side};
  if(old.isShaderMaterial){   // 原片顏色存在頂點上（_cd×_cs，sRGB）
    const d=g.attributes._cd, k=g.attributes._cs, col=new Float32Array(d.count*3), c=new THREE.Color();
    for(let i=0;i<d.count;i++){ const a=k.getX(i); c.setRGB(Math.min(1,d.getX(i)*a),Math.min(1,d.getY(i)*a),Math.min(1,d.getZ(i)*a),THREE.SRGBColorSpace); c.toArray(col,i*3); }
    g.setAttribute('color',new THREE.BufferAttribute(col,3)); o.vertexColors=true;
  } else { o.map=old.map; o.color=old.color.clone(); o.vertexColors=old.vertexColors; o.transparent=old.transparent; o.alphaTest=old.alphaTest; o.opacity=old.opacity; }
  const mat=new THREE.MeshStandardMaterial(o); mat.color.multiplyScalar(1.5); return mat;   // 補回改成受光後變暗的部分
}
// 展場用瘦身模型放在 展場/models/（檔名＝作品資料夾名）；貼圖以外的附檔仍讀各作品資料夾
/* 回傳的 group：底面中心在原點，尺寸與現行展場相同 */
export async function loadWork(work,renderer){
  const gltf=await loader.loadAsync('models/'+work.dir.split('/').filter(Boolean).pop()+'.glb'), root=gltf.scene;
  if(work.fridge) await addFridge(root,work);
  if(work.lit){const {attachLitDetails}=await import(new URL(work.dir+work.lit,document.baseURI).href);
    await attachLitDetails(THREE,root,new URL(work.dir,document.baseURI).href,renderer.capabilities.getMaxAnisotropy());}
  const up=work.up?new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...work.up).normalize(),new THREE.Vector3(0,1,0)):null;
  const parts=[], bb=new THREE.Box3(); root.updateMatrixWorld(true);
  root.traverse(m=>{ if(!m.isMesh||m.name==='liner') return;
    const g=m.geometry.clone().applyMatrix4(m.matrixWorld); if(!g.attributes.normal) g.computeVertexNormals();
    g.rotateY(work.tilt*Math.PI/180); if(up) g.applyQuaternion(up); g.computeBoundingBox(); bb.union(g.boundingBox);
    const mat=work.relight?lit(g,m.material):m.material.clone(); if(mat.map) mat.map.anisotropy=8; parts.push([g,mat,m.name]); });
  const k=work.height?work.height/(bb.max.y-bb.min.y):1, group=new THREE.Group();
  for(const [g,mat,name] of parts){ const m=new THREE.Mesh(g,mat); m.name=name;
    m.position.set(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2); group.add(m); }
  group.scale.setScalar(k);
  group.userData.size=new THREE.Vector3().subVectors(bb.max,bb.min).multiplyScalar(k);
  return group;
}
