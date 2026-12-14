import * as T from 'three';

export function addPedestal(scene, {top, radius, orientation = new T.Quaternion()}) {
  const height = .70;
  const stage = new T.Group();
  stage.position.copy(top);
  stage.quaternion.copy(orientation);
  scene.add(stage);
  const edge = .003;
  const points = [[0,-height],[radius-edge,-height],[radius,-height+edge],
    [radius,-edge],[radius-edge,0],[0,0]];
  const plinth = new T.Mesh(
    new T.LatheGeometry(points.map(p => new T.Vector2(...p)),96),
    new T.MeshStandardMaterial({color:0xf8f7f3,roughness:.91})
  );
  stage.add(plinth);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(48,48,0,48,48,48);
  fade.addColorStop(0,'rgba(36,25,18,.65)');
  fade.addColorStop(.45,'rgba(36,25,18,.43)');
  fade.addColorStop(1,'rgba(36,25,18,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0,0,96,96);
  const map = new T.CanvasTexture(canvas);
  for (const [y,width,depth,opacity] of [[.0006,1.78,1.62,.51],[-height-.002,3.2,2.75,.85]]) {
    const shadow = new T.Mesh(new T.PlaneGeometry(radius*width,radius*depth),
      new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}));
    shadow.rotation.x = -Math.PI/2;
    shadow.position.y = y;
    stage.add(shadow);
  }
  stage.updateMatrixWorld(true);
  document.documentElement.dataset.pedestalCm = String(height*100);
  const bounds = new T.Box3().setFromObject(plinth,true);
  return {plinth,bounds};
}

export function installOverview(camera, controls, fitBounds, home, yaw = 0) {
  const button = document.querySelector('#overview');
  let before = null;
  const up = camera.up.clone().normalize();
  const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),up);
  const direction = new T.Vector3(Math.sin(yaw)*Math.cos(.454),Math.sin(.454),Math.cos(yaw)*Math.cos(.454))
    .applyQuaternion(rotation);
  function fit() {
    const box = fitBounds();
    const target = box.getCenter(new T.Vector3());
    const test = camera.clone();
    const corners = [];
    for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) {
      for (const z of [box.min.z,box.max.z]) corners.push(new T.Vector3(x,y,z));
    }
    let lo = .3, hi = 3.4;
    for (let i = 0; i < 18; i++) {
      const mid = (lo+hi)/2;
      test.position.copy(target).addScaledVector(direction,mid);
      test.lookAt(target);
      test.updateMatrixWorld();
      const fits = corners.every(p => {
        const v = p.clone().project(test);
        return Math.abs(v.x)<.85 && Math.abs(v.y)<.77 && Math.abs(v.z)<1;
      });
      if (fits) hi = mid;
      else lo = mid;
    }
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(direction,hi);
    controls.update();
  }
  function clear() {
    before = null;
    button.textContent = '看全景';
    button.setAttribute('aria-pressed','false');
  }
  button.onclick = () => {
    controls.autoRotate = false;
    const spin = document.querySelector('#spin');
    spin?.setAttribute('aria-pressed','false');
    if (before) {
      const {position,target,aspect} = before;
      clear();
      if (aspect === camera.aspect) {
        camera.position.copy(position);
        controls.target.copy(target);
        controls.update();
      } else home();
      return;
    }
    before = {position:camera.position.clone(),target:controls.target.clone(),aspect:camera.aspect};
    button.textContent = '回作品';
    button.setAttribute('aria-pressed','true');
    fit();
  };
  button.disabled = false;
  return {clear,resize() { if (before) fit(); else home(); }};
}
