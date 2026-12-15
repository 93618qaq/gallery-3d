export async function attachLitDetails(T, root, directory, anisotropy) {
  const gltf = {scene: root}, tvOn = [], tvOff = [];
const tvParts = Promise.all([fetch(directory + 'tv.bin?v=63').then(r => r.arrayBuffer()), new T.TextureLoader().loadAsync(directory + 'tv_off.jpg?v=62'), new T.TextureLoader().loadAsync(directory + 'tv_on.jpg?v=62')]).then(([buf, off, on]) => {
  const n = new Uint32Array(buf, 0, 1)[0], position = new T.BufferAttribute(new Float32Array(buf, 4, n * 3), 3);
  const fade = new Float32Array(buf, 4 + n * 28, n), rgba = new Float32Array(n * 4); for (let i = 0; i < n; i++) rgba.set([1, 1, 1, fade[i]], i * 4);   // 底部接縫漸淡
  const color = new T.BufferAttribute(rgba, 4);
  const make = start => { const g = new T.BufferGeometry(); g.setAttribute('position', position); g.setAttribute('color', color); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(buf, start, n * 2), 2)); g.computeBoundingSphere(); return g; };
  for (const t of [off, on]) { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = anisotropy; }
  return {off: new T.Mesh(make(4 + n * 12), new T.MeshBasicMaterial({map: off, side: T.DoubleSide, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4})), on: new T.Mesh(make(4 + n * 20), new T.MeshBasicMaterial({map: on, side: T.DoubleSide, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}))};
});
// 椅腳與椅底：照片輪廓切出的形狀＋原片顏色
const legParts = Promise.all([fetch(directory + 'leg.bin?v=9').then(r => r.arrayBuffer()), new T.TextureLoader().loadAsync(directory + 'leg.jpg?v=9')]).then(([buf, map]) => {
  const n = new Uint32Array(buf, 0, 1)[0], g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(buf, 4, n * 3), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(buf, 4 + n * 12, n * 2), 2));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(buf, 4 + n * 20, n * 3), 3));
  map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = anisotropy;
  return new T.Mesh(g, new T.MeshStandardMaterial({map, roughness: .92, metalness: 0, side: T.DoubleSide}));
});
  const [tvp, legs] = await Promise.all([tvParts, legParts]);
  legs.name = 'legs'; gltf.scene.add(legs);
  // 天線球：位置與半徑依掃描量測，紋理取自原片
  for (const [file, x, y, z, r] of [['ball_y.jpg', .0106, .3336, .0146, .0043], ['ball_r.jpg', .0432, .3287, .0275, .0046]]) {
    const map = await new T.TextureLoader().loadAsync(directory + file); map.colorSpace = T.SRGBColorSpace;
    const ball = new T.Mesh(new T.SphereGeometry(r, 48, 32), new T.MeshStandardMaterial({map, roughness: .8, metalness: 0}));
    ball.position.set(x, y, z); ball.name = 'ball'; gltf.scene.add(ball);
  }
  // 開關撥桿：位置與角度由四個實拍角度量出
  {
    const a = new T.Vector3(0.07953, 0.07689, 0.00506), c = new T.Vector3(0.08923, 0.08055, 0.00693), d = c.clone().sub(a).normalize(), s = a.clone().addScaledVector(d, -.0015);
    // 金屬反光用的小環境圖：只給撥桿和軸套，不影響作品其他地方
    const env = document.createElement('canvas'); env.width = 256; env.height = 128;
    const ec = env.getContext('2d'), eg = ec.createLinearGradient(0, 0, 0, 128);
    [[0, '#ffffff'], [.3, '#c9c9c6'], [.47, '#4a4a48'], [.56, '#f4f3ee'], [.72, '#8c8a84'], [1, '#3a3834']].forEach(([at, col]) => eg.addColorStop(at, col));
    ec.fillStyle = eg; ec.fillRect(0, 0, 256, 128); ec.fillStyle = '#ffffff'; [30, 118, 200].forEach(x => ec.fillRect(x, 8, 16, 100));
    const envMap = new T.CanvasTexture(env); envMap.mapping = T.EquirectangularReflectionMapping; envMap.colorSpace = T.SRGBColorSpace;
    const steel = new T.MeshStandardMaterial({color: 0xdcdcd8, roughness: .22, metalness: 1, envMap}), lever = new T.Group(), r = .00102;
    const rod = new T.Mesh(new T.CylinderGeometry(r, r, s.distanceTo(c), 24), steel), tip = new T.Mesh(new T.SphereGeometry(r, 24, 16), steel);
    rod.position.copy(s).add(c).multiplyScalar(.5); rod.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); tip.position.copy(c);
    lever.add(rod, tip); lever.name = 'lever'; gltf.scene.add(lever);
    // 撥桿根部的軸套：掃描這裡是中空加碎屑（看得進內部），用深色金屬圓片封起來
    const wn = new T.Vector3(.985, .059, .164).normalize(), bush = new T.Mesh(new T.CylinderGeometry(.00222, .0025, .0019, 40), new T.MeshStandardMaterial({color: 0xa7a296, roughness: .3, metalness: 1, envMap}));
    bush.position.copy(a).addScaledVector(wn, -.00085); bush.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), wn); lever.add(bush);
  }
  tvp.on.name = 'tvOn'; tvp.off.name = 'tvOff'; gltf.scene.add(tvp.on, tvp.off); tvOn.push(tvp.on); tvOff.push(tvp.off);
  // 右壁的小燈（白色圓座＋燈珠）：位置由 14 張開燈實拍量出，開關燈換色
  {
    const at = new T.Vector3(.02186, .2826, .03031), wall = new T.Vector3(.9424, -.2141, .2571).normalize();
    const mat = (color, emissive) => new T.MeshStandardMaterial({color, emissive, roughness: .35, metalness: 0});
    for (const [name, dome, seat, list] of [['bulbOn', mat(0x3a3620, 0xfff0a8), mat(0x8a8250, 0xb3a75a), tvOn], ['bulbOff', mat(0x584c12, 0), mat(0x3c3c36, 0), tvOff]]) {
      const g = new T.Group(); g.name = name;
      const d = new T.Mesh(new T.SphereGeometry(.0019, 32, 20), dome);
      d.position.copy(at).addScaledVector(wall, -.0002);
      const h = new T.Mesh(new T.CylinderGeometry(.0029, .0029, .0022, 40), seat);
      h.position.copy(at).addScaledVector(wall, .0007); h.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), wall);
      g.add(d, h); gltf.scene.add(g); list.push(g);
    }
  }
  for (const part of tvOff) part.removeFromParent();
}
