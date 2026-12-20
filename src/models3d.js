import * as THREE from 'three';

/**
 * Procedural PBR material library matching LAB Bittolo's actual architectural materials
 * (EPS Grafite CAM, XPS Celeste, OSB3, Fibrocemento, Marmo bianco venato, Laterizio,
 * Calcestruzzo, Alluminio anodizzato, Abete/Legno, MDF laccato).
 */

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildMaterials() {
  // 1. Graphite EPS beads (iconic dark/light silver-grey foam cells)
  const epsMap = makeCanvasTexture(512, (ctx, S) => {
    const rnd = seededRandom(11);
    ctx.fillStyle = '#5f6368';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = 3 + rnd() * 6.5;
      const v = Math.floor(70 + rnd() * 135);
      const shade = rnd() > 0.85 ? 210 : v;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${shade},${shade + 1},${shade + 3})`;
      ctx.fill();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = 'rgba(22,24,28,0.48)';
      ctx.stroke();
    }
  }, 2, 2, true);

  const epsBump = makeCanvasTexture(512, (ctx, S) => {
    const rnd = seededRandom(11);
    ctx.fillStyle = '#555';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = 3 + rnd() * 6.5;
      const g = Math.floor(140 + rnd() * 110);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = '#181818';
      ctx.stroke();
    }
  }, 2, 2, false);

  // 2. XPS extruded mint-teal foam (LAB Bittolo signature color)
  const xpsMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seededRandom(22);
    ctx.fillStyle = '#8ec2bb';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 5000; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = 0.8 + rnd() * 2.2;
      const delta = Math.floor((rnd() - 0.5) * 26);
      ctx.fillStyle = `rgba(${132 + delta},${186 + delta},${180 + delta},0.55)`;
      ctx.fillRect(x, y, r, r);
    }
  }, 2, 2, true);

  // 3. OSB3 pressed wood flakes
  const osbMap = makeCanvasTexture(512, (ctx, S) => {
    const rnd = seededRandom(33);
    ctx.fillStyle = '#c58f4e';
    ctx.fillRect(0, 0, S, S);
    const palette = ['#d8a968', '#b87d3d', '#e0b878', '#9e6830', '#caa062', '#8f5b28'];
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const w = 10 + rnd() * 38;
      const h = 4 + rnd() * 14;
      const ang = (rnd() - 0.5) * Math.PI;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = 'rgba(72,42,14,0.22)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }, 1.5, 1.5, true);

  // 4. White veined marble sill
  const marbleMap = makeCanvasTexture(512, (ctx, S) => {
    const rnd = seededRandom(44);
    ctx.fillStyle = '#ecebe7';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      let x = rnd() * S;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < S) {
        x += (rnd() - 0.42) * 32;
        y += 18 + rnd() * 28;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(140,145,152,${0.08 + rnd() * 0.22})`;
      ctx.lineWidth = 0.8 + rnd() * 3.5;
      ctx.stroke();
    }
  }, 1, 1, true);

  // 5. Concrete lintel
  const concreteMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seededRandom(55);
    ctx.fillStyle = '#cac8c2';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 3500; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const v = Math.floor(155 + rnd() * 85);
      ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.45)`;
      ctx.fillRect(x, y, 1.5 + rnd() * 2, 1.5 + rnd() * 2);
    }
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = 'rgba(55,54,50,0.42)';
      ctx.beginPath();
      ctx.arc(rnd() * S, rnd() * S, 1 + rnd() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 1, true);

  // 6. Perforated terracotta brick
  const brickMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seededRandom(66);
    ctx.fillStyle = '#c17b54';
    ctx.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 24) {
      ctx.fillStyle = 'rgba(84,42,24,0.45)';
      ctx.fillRect(x, 0, 8, S);
      ctx.fillStyle = 'rgba(220,165,130,0.18)';
      ctx.fillRect(x + 8, 0, 6, S);
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,220,190,0.12)' : 'rgba(65,30,15,0.18)';
      ctx.fillRect(rnd() * S, rnd() * S, 2, 4);
    }
  }, 2, 1, true);

  // 7. Fibrocemento / plaster finish
  const fibroMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seededRandom(77);
    ctx.fillStyle = '#dad4c8';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4000; i++) {
      const v = Math.floor(190 + rnd() * 45);
      ctx.fillStyle = `rgba(${v},${v - 5},${v - 12},0.35)`;
      ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
  }, 2, 2, true);

  // 8. Warm spruce/pine wood (thermal break / finished cover)
  const woodMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seededRandom(88);
    ctx.fillStyle = '#d3b289';
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 2) {
      const wave = Math.sin(y * 0.11) * 10 + (rnd() - 0.5) * 6;
      const r = Math.min(255, Math.max(0, 208 + wave));
      const g = Math.min(255, Math.max(0, 174 + wave * 0.85));
      const b = Math.min(255, Math.max(0, 132 + wave * 0.7));
      ctx.fillStyle = `rgb(${r|0},${g|0},${b|0})`;
      ctx.fillRect(0, y, S, 2);
    }
  }, 1, 1, true);

  return {
    eps: new THREE.MeshStandardMaterial({
      map: epsMap,
      bumpMap: epsBump,
      bumpScale: 0.035,
      roughness: 0.92,
      metalness: 0.02,
    }),
    epsWhite: new THREE.MeshStandardMaterial({
      color: 0xe7ecee,
      bumpMap: epsBump,
      bumpScale: 0.018,
      roughness: 0.88,
      metalness: 0.0,
    }),
    xps: new THREE.MeshStandardMaterial({
      map: xpsMap,
      roughness: 0.82,
      metalness: 0.0,
    }),
    osb: new THREE.MeshStandardMaterial({
      map: osbMap,
      roughness: 0.78,
      metalness: 0.02,
    }),
    fibro: new THREE.MeshStandardMaterial({
      map: fibroMap,
      roughness: 0.86,
      metalness: 0.0,
    }),
    marble: new THREE.MeshPhysicalMaterial({
      map: marbleMap,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: concreteMap,
      roughness: 0.92,
      metalness: 0.02,
    }),
    brick: new THREE.MeshStandardMaterial({
      map: brickMap,
      roughness: 0.9,
      metalness: 0.0,
    }),
    wood: new THREE.MeshStandardMaterial({
      map: woodMap,
      roughness: 0.66,
      metalness: 0.0,
    }),
    alu: new THREE.MeshStandardMaterial({
      color: 0xc9ced4,
      roughness: 0.28,
      metalness: 0.82,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x454c58,
      roughness: 0.38,
      metalness: 0.62,
    }),
    greenBreak: new THREE.MeshStandardMaterial({
      color: 0x62b82a,
      roughness: 0.62,
      metalness: 0.04,
    }),
    mdfFinished: new THREE.MeshStandardMaterial({
      color: 0xc97f62,
      roughness: 0.45,
      metalness: 0.04,
    }),
    fabricBlind: new THREE.MeshStandardMaterial({
      color: 0xb7bdc4,
      roughness: 0.86,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    slatMetal: new THREE.MeshStandardMaterial({
      color: 0x8f969e,
      roughness: 0.34,
      metalness: 0.72,
      side: THREE.DoubleSide,
    }),
  };
}

/**
 * Helper to create a shadow-casting mesh registered for Exploded View offset.
 */
function addPart(group, parts, geo, mat, pos = [0, 0, 0], explodeVec = [0, 0, 0], name = '') {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  mesh.userData.basePos = mesh.position.clone();
  mesh.userData.explodeVec = new THREE.Vector3(explodeVec[0], explodeVec[1], explodeVec[2]);
  group.add(mesh);
  parts.push(mesh);
  return mesh;
}

/**
 * Helper: hollow arched shutter box (iconic EPS CAM Termo-Iso profile extruded along X).
 */
function makeHollowBoxGeometry(depth, height, archR, innerX, width, wallBottom = 0.08) {
  const shape = new THREE.Shape();
  // Outer rectangle (centered Y=0..height, Z=0..depth in 2D shape coords x=Z, y=Y)
  shape.moveTo(0, 0);
  shape.lineTo(depth, 0);
  shape.lineTo(depth, height);
  shape.lineTo(0, height);
  shape.closePath();

  // Inner arch cavity cutout
  const cx = innerX;
  const cy = wallBottom;
  const hw = archR;
  const straightH = Math.max(0.18, height - 0.16 - archR);
  const hole = new THREE.Path();
  hole.moveTo(cx - hw, 0);
  hole.lineTo(cx - hw, straightH);
  hole.absarc(cx, straightH, hw, Math.PI, 0, true);
  hole.lineTo(cx + hw, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 24,
  });
  // Rotate +90° around Y: shape X (0..depth) maps to -Z (-depth..0), extrude Z (0..width) maps to +X (0..width)
  geo.rotateY(Math.PI / 2);
  geo.translate(-width / 2, 0, depth / 2);
  return geo;
}

/**
 * Helper: hollow rectangular EPS box (for Frangisole / Tenda Tecnica).
 */
function makeRectHollowBox(depth, height, cavityW, cavityOffset, width) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(depth, 0);
  shape.lineTo(depth, height);
  shape.lineTo(0, height);
  shape.closePath();

  const x0 = cavityOffset;
  const x1 = cavityOffset + cavityW;
  const yTop = height - 0.16;
  const hole = new THREE.Path();
  hole.moveTo(x0, 0);
  hole.lineTo(x0, yTop);
  hole.lineTo(x1, yTop);
  hole.lineTo(x1, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-width / 2, 0, depth / 2);
  return geo;
}

/**
 * Helper: add common cutaway masonry sill base + marble sill + green thermal break.
 */
function addSillBase(group, parts, m, opts = {}) {
  const { width = 1.65, depth = 1.25, y = -1.35, hasSubSill = true, hasBrick = true } = opts;

  if (hasBrick) {
    addPart(
      group,
      parts,
      new THREE.BoxGeometry(width, 0.24, depth * 0.56),
      m.brick,
      [0, y - 0.22, depth * 0.22],
      [0, -0.55, 0.15],
      'Laterizio forato'
    );
  }
  if (hasSubSill) {
    // EPS sub-sill front + XPS thermal pad + green break
    addPart(
      group,
      parts,
      new THREE.BoxGeometry(width, 0.2, depth * 0.44),
      m.eps,
      [0, y - 0.2, -depth * 0.28],
      [0, -0.45, -0.25],
      'Sottobancale EPS'
    );
    addPart(
      group,
      parts,
      new THREE.BoxGeometry(width * 0.99, 0.11, depth * 0.52),
      m.xps,
      [0, y - 0.05, 0.12],
      [0, -0.28, 0.0],
      'Isolante XPS sottobancale'
    );
  }
  // White marble sill slab
  addPart(
    group,
    parts,
    new THREE.BoxGeometry(width * 1.02, 0.075, depth * 0.5),
    m.marble,
    [0, y + 0.04, -depth * 0.05],
    [0, -0.14, -0.22],
    'Davanzale in marmo'
  );
}

/**
 * Helper: aluminum L-profile running vertically along jamb.
 */
function addLProfile(group, parts, m, height, pos, explodeVec) {
  const g = new THREE.Group();
  const legA = new THREE.Mesh(new THREE.BoxGeometry(0.018, height, 0.11), m.alu);
  const legB = new THREE.Mesh(new THREE.BoxGeometry(0.11, height, 0.018), m.alu);
  legB.position.set(0.046, 0, -0.046);
  legA.castShadow = legB.castShadow = true;
  g.add(legA, legB);
  g.position.set(pos[0], pos[1], pos[2]);
  g.userData.basePos = g.position.clone();
  g.userData.explodeVec = new THREE.Vector3(...explodeVec);
  group.add(g);
  parts.push(g);
}

/**
 * Helper: add rolled shutter drum inside box cavity.
 */
function addShutterRoll(group, parts, m, width, pos, radius = 0.25, explodeVec = [0, 0.28, -0.45]) {
  const drumGroup = new THREE.Group();
  // Core axle
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, width * 1.04, 20), m.darkSteel);
  axle.rotation.z = Math.PI / 2;
  drumGroup.add(axle);

  // Spiral slat layers (multiple concentric rings with subtle grooves)
  for (let i = 0; i < 4; i++) {
    const r = radius - i * 0.036;
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, width * 0.92, 32, 1, true),
      i % 2 === 0 ? m.slatMetal : m.alu
    );
    ring.rotation.z = Math.PI / 2;
    drumGroup.add(ring);
  }
  // End caps
  [-width * 0.46, width * 0.46].forEach((x) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.025, 28), m.darkSteel);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = x;
    drumGroup.add(cap);
  });

  drumGroup.position.set(...pos);
  drumGroup.userData.basePos = drumGroup.position.clone();
  drumGroup.userData.explodeVec = new THREE.Vector3(...explodeVec);
  group.add(drumGroup);
  parts.push(drumGroup);
}

/**
 * Helper: add steel bracket / wall anchor.
 */
function addBracket(group, parts, m, pos, explodeVec) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.06), m.darkSteel);
  b.position.set(...pos);
  b.castShadow = true;
  b.userData.basePos = b.position.clone();
  b.userData.explodeVec = new THREE.Vector3(...explodeVec);
  group.add(b);
  parts.push(b);
}

// =====================================================================
//  CATALOG OF 11 REAL 3D ARCHITECTURAL PRODUCT ASSEMBLIES
// =====================================================================

export const PROCEDURAL_MODELS = [
  {
    id: 'ct-dritta',
    title: 'Controtelaio a Spalla Dritta',
    category: 'Controtelai',
    subtitle: 'OSB3 18 mm · EPS grafite · Taglio termico · Profilo L',
    pages: [7, 8, 9, 14, 15],
  },
  {
    id: 'ct-angolo',
    title: 'Controtelaio ad Angolo',
    category: 'Controtelai',
    subtitle: 'Spalle a L OSB3 18 mm · Doppio profilo · EPS',
    pages: [10, 11],
  },
  {
    id: 'ct-tenda',
    title: 'Controtelaio Tenda Tecnica',
    category: 'Controtelai',
    subtitle: 'Sede superiore tenda · Spessori 4/12/18 mm',
    pages: [12, 13],
  },
  {
    id: 'ti-avvolgibile',
    title: 'Monoblocco Termo-Iso Avvolgibile',
    category: 'Monoblocchi Termo-Iso',
    subtitle: 'Cassonetto EPS CAM curvo · Spalle OSB3/XPS · Cielino · Sottobancale',
    pages: [16, 17, 18, 19, 20, 21],
  },
  {
    id: 'ti-frangisole',
    title: 'Monoblocco Termo-Iso Frangisole',
    category: 'Monoblocchi Termo-Iso',
    subtitle: 'Vano frangisole EPS · Lamelle orientabili · Guide incasso',
    pages: [22, 23, 24, 25, 42],
  },
  {
    id: 'ti-tenda',
    title: 'Monoblocco Termo-Iso Tenda Tecnica',
    category: 'Monoblocchi Termo-Iso',
    subtitle: 'Cassonetto compatto EPS · Rullo tenda · Profilo filo intonaco',
    pages: [26, 27, 28, 29, 43],
  },
  {
    id: 'ti-scuro-cardine',
    title: 'Monoblocco Scuro a Cardine',
    category: 'Monoblocchi Termo-Iso',
    subtitle: 'Montanti multistrato esterni · Cardini · Isolamento XPS',
    pages: [30, 31, 32, 33],
  },
  {
    id: 'ti-scuro-telaio',
    title: 'Monoblocco Scuro a Telaio',
    category: 'Monoblocchi Termo-Iso',
    subtitle: 'Incasso perimetrale 3 lati · Spalla isolata · Taglio termico',
    pages: [34, 35, 36, 37],
  },
  {
    id: 'comp-cassonetto',
    title: 'Cassonetto Avvolgibile EPS CAM',
    category: 'Componenti',
    subtitle: 'Spaccato camera avvolgibile · Cielino ispezione rimovibile',
    pages: [38, 39, 40, 41],
  },
  {
    id: 'comp-sottobancale',
    title: 'Sottobancale & Sottosoglia',
    category: 'Componenti',
    subtitle: 'Pendenza 1% · Taglio termico verde · Marmo · Laterizio',
    pages: [44, 45],
  },
  {
    id: 'pf-cassonetto',
    title: 'Cassonetto Interno & Davanzale',
    category: 'Prodotti Finiti',
    subtitle: 'Rivestimento MDF/legno · Isolamento EPS · Davanzale toro',
    pages: [46, 47, 48, 49, 50],
  },
];

let sharedMaterials = null;
function getMats() {
  if (!sharedMaterials) sharedMaterials = buildMaterials();
  return sharedMaterials;
}

export function createMaterials() {
  return buildMaterials();
}

export function disposeMaterials(mats) {
  if (!mats) return;
  const disposedTex = new Set();
  Object.values(mats).forEach((mat) => {
    if (!mat) return;
    if (mat.map && !disposedTex.has(mat.map)) {
      disposedTex.add(mat.map);
      mat.map.dispose();
    }
    if (mat.bumpMap && !disposedTex.has(mat.bumpMap)) {
      disposedTex.add(mat.bumpMap);
      mat.bumpMap.dispose();
    }
    mat.dispose?.();
  });
}

export function buildProceduralModel(modelId, customMats = null) {
  const m = customMats || getMats();
  const group = new THREE.Group();
  const parts = [];

  switch (modelId) {
    case 'ct-dritta': {
      // Right-hand & left-hand OSB3 18mm jambs (cutaway reveals interior)
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.38, 0.95), m.osb, [-0.62, -0.05, 0], [-0.42, 0, 0], 'Spalla sinistra OSB3');
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.38, 0.95), m.osb, [0.62, -0.05, 0], [0.42, 0, 0], 'Spalla destra OSB3');
      // External graphite EPS insulation backing
      addPart(group, parts, new THREE.BoxGeometry(0.14, 2.42, 0.92), m.eps, [-0.75, -0.03, 0.02], [-0.78, 0, 0], 'Isolamento EPS esterno');
      addPart(group, parts, new THREE.BoxGeometry(0.14, 2.42, 0.92), m.eps, [0.75, -0.03, 0.02], [0.78, 0, 0], 'Isolamento EPS esterno');
      // Top header beam OSB3
      addPart(group, parts, new THREE.BoxGeometry(1.36, 0.12, 0.95), m.osb, [0, 1.18, 0], [0, 0.42, 0], 'Traverso superiore OSB3');
      // Concrete lintel slab on top
      addPart(group, parts, new THREE.BoxGeometry(1.68, 0.16, 0.96), m.concrete, [0, 1.33, 0.02], [0, 0.72, 0], 'Architrave');
      // Thermal-break spruce batten
      addPart(group, parts, new THREE.BoxGeometry(1.22, 0.09, 0.18), m.wood, [0, -1.24, 0.24], [0, -0.08, 0.4], 'Listello taglio termico');
      // Aluminum L-profiles
      addLProfile(group, parts, m, 2.36, [-0.57, -0.05, -0.45], [-0.36, 0, -0.42]);
      addLProfile(group, parts, m, 2.36, [0.57, -0.05, -0.45], [0.36, 0, -0.42]);
      // Mounting anchors
      addBracket(group, parts, m, [-0.88, 0.45, 0.1], [-1.05, 0, 0]);
      addBracket(group, parts, m, [-0.88, -0.55, 0.1], [-1.05, 0, 0]);
      addBracket(group, parts, m, [0.88, 0.45, 0.1], [1.05, 0, 0]);
      addBracket(group, parts, m, [0.88, -0.55, 0.1], [1.05, 0, 0]);
      addSillBase(group, parts, m, { width: 1.66, depth: 1.05, y: -1.32 });
      break;
    }

    case 'ct-angolo': {
      // L-shaped stepped corner jambs
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.38, 0.65), m.osb, [-0.62, -0.05, 0.16], [-0.45, 0, 0.1], 'Spalla interna OSB3');
      addPart(group, parts, new THREE.BoxGeometry(0.28, 2.38, 0.11), m.osb, [-0.54, -0.05, -0.22], [-0.52, 0, -0.25], 'Battuta angolo');
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.38, 0.92), m.osb, [0.62, -0.05, 0], [0.45, 0, 0], 'Spalla destra OSB3');
      // Corner EPS return
      addPart(group, parts, new THREE.BoxGeometry(0.18, 2.42, 0.52), m.eps, [-0.76, -0.03, -0.18], [-0.88, 0, -0.28], 'Cappotto EPS angolo');
      addPart(group, parts, new THREE.BoxGeometry(0.32, 2.42, 0.16), m.eps, [-0.62, -0.03, -0.44], [-0.68, 0, -0.55], 'Risvolto EPS');
      // Double corner plaster profile
      addLProfile(group, parts, m, 2.38, [-0.41, -0.05, -0.29], [-0.28, 0, -0.58]);
      addLProfile(group, parts, m, 2.38, [0.57, -0.05, -0.45], [0.38, 0, -0.42]);
      // Top header
      addPart(group, parts, new THREE.BoxGeometry(1.38, 0.12, 0.92), m.osb, [0, 1.18, 0], [0, 0.48, 0], 'Traverso superiore');
      addPart(group, parts, new THREE.BoxGeometry(1.66, 0.16, 0.96), m.concrete, [0, 1.33, 0.02], [0, 0.78, 0], 'Architrave');
      addSillBase(group, parts, m, { width: 1.66, depth: 1.05, y: -1.32 });
      break;
    }

    case 'ct-tenda': {
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.35, 0.96), m.osb, [-0.62, -0.08, 0], [-0.44, 0, 0], 'Spalla sinistra OSB3');
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.35, 0.96), m.osb, [0.62, -0.08, 0], [0.44, 0, 0], 'Spalla destra OSB3');
      // Upper recessed channel / hat spacer for blind
      addPart(group, parts, new THREE.BoxGeometry(1.36, 0.11, 0.56), m.osb, [0, 1.15, 0.2], [0, 0.45, 0.18], 'Traverso posteriore');
      addPart(group, parts, new THREE.BoxGeometry(1.36, 0.08, 0.4), m.wood, [0, 1.24, -0.26], [0, 0.65, -0.2], 'Cappello sp.12/18mm');
      addPart(group, parts, new THREE.BoxGeometry(1.62, 0.15, 0.96), m.concrete, [0, 1.37, 0], [0, 0.95, 0], 'Architrave');
      // Technical blind roller + dropped screen
      addShutterRoll(group, parts, m, 1.12, [0, 0.95, -0.26], 0.12, [0, 0.25, -0.58]);
      addPart(group, parts, new THREE.BoxGeometry(1.06, 1.15, 0.014), m.fabricBlind, [0, 0.32, -0.35], [0, 0.05, -0.72], 'Telo tenda tecnica');
      addPart(group, parts, new THREE.BoxGeometry(1.08, 0.04, 0.04), m.darkSteel, [0, -0.26, -0.35], [0, -0.05, -0.72], 'Terminale tenda');
      // Side guide channels
      addPart(group, parts, new THREE.BoxGeometry(0.05, 2.1, 0.08), m.alu, [-0.55, -0.04, -0.35], [-0.26, 0, -0.5], 'Guida sinistra');
      addPart(group, parts, new THREE.BoxGeometry(0.05, 2.1, 0.08), m.alu, [0.55, -0.04, -0.35], [0.26, 0, -0.5], 'Guida destra');
      addSillBase(group, parts, m, { width: 1.66, depth: 1.05, y: -1.32 });
      break;
    }

    case 'ti-avvolgibile': {
      // Hero full cutaway of LAB Bittolo Termo-Iso Avvolgibile (matches esempio-render.tif!)
      const boxGeo = makeHollowBoxGeometry(1.06, 0.88, 0.28, 0.48, 1.62);
      addPart(group, parts, boxGeo, m.eps, [0, 0.56, 0], [0, 0.55, 0], 'Cassonetto EPS CAM');

      // Concrete lintel on top rear
      addPart(group, parts, new THREE.BoxGeometry(1.66, 0.2, 0.72), m.concrete, [0, 1.56, 0.18], [0, 0.92, 0.18], 'Architrave calcestruzzo');

      // Internal shutter drum
      addShutterRoll(group, parts, m, 1.38, [0, 0.98, -0.05], 0.23, [0, 0.3, -0.7]);

      // Removable Cielino inspection panel (XPS + fibrocemento)
      addPart(group, parts, new THREE.BoxGeometry(1.42, 0.065, 0.48), m.xps, [0, 0.52, -0.05], [0, -0.1, -0.82], 'Cielino XPS');
      addPart(group, parts, new THREE.BoxGeometry(1.42, 0.025, 0.48), m.fibro, [0, 0.475, -0.05], [0, -0.22, -0.86], 'Fibrocemento cielino');

      // Left insulated jamb cutaway (multi-layer OSB3 + XPS CAM + Fibrocemento)
      addPart(group, parts, new THREE.BoxGeometry(0.11, 1.88, 1.02), m.eps, [-0.74, -0.36, 0], [-0.88, 0, 0], 'Cappotto EPS spalla');
      addPart(group, parts, new THREE.BoxGeometry(0.08, 1.88, 0.96), m.xps, [-0.64, -0.36, 0.02], [-0.56, 0, 0], 'Isolamento XPS spalla');
      addPart(group, parts, new THREE.BoxGeometry(0.055, 1.88, 0.96), m.osb, [-0.57, -0.36, 0.02], [-0.32, 0, 0], 'Telaio OSB3 22mm');
      addPart(group, parts, new THREE.BoxGeometry(0.032, 1.88, 0.9), m.fibro, [-0.52, -0.36, 0.04], [-0.14, 0, 0], 'Rivestimento interno');

      // Right half cutaway jamb (shorter/lower visual so you look straight inside!)
      addPart(group, parts, new THREE.BoxGeometry(0.11, 1.88, 0.36), m.eps, [0.74, -0.36, 0.32], [0.85, 0, 0.12], 'Spalla dx EPS (sezione)');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 1.88, 0.34), m.osb, [0.65, -0.36, 0.32], [0.46, 0, 0.1], 'Spalla dx OSB3');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 1.88, 0.34), m.xps, [0.59, -0.36, 0.32], [0.22, 0, 0.08], 'Spalla dx XPS');

      // Aluminum guide rail inset
      addPart(group, parts, new THREE.BoxGeometry(0.045, 1.82, 0.08), m.alu, [-0.5, -0.36, -0.22], [-0.1, 0, -0.55], 'Guida avvolgibile');

      // Green thermal break at sill
      addPart(group, parts, new THREE.BoxGeometry(1.48, 0.12, 0.12), m.greenBreak, [0, -1.24, 0.25], [0, -0.1, 0.45], 'Taglio termico verde');
      addSillBase(group, parts, m, { width: 1.68, depth: 1.16, y: -1.32 });
      break;
    }

    case 'ti-frangisole': {
      // Hollow rectangular EPS box
      const boxGeo = makeRectHollowBox(1.06, 0.86, 0.46, 0.24, 1.62);
      addPart(group, parts, boxGeo, m.eps, [0, 0.58, 0], [0, 0.52, 0], 'Cassonetto Frangisole EPS');
      addPart(group, parts, new THREE.BoxGeometry(1.66, 0.18, 0.72), m.concrete, [0, 1.54, 0.18], [0, 0.88, 0.15], 'Architrave');

      // Articulated metallic Venetian blind slats inside + descending stack
      for (let i = 0; i < 11; i++) {
        const y = 1.18 - i * 0.135;
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.012, 0.16), i % 2 === 0 ? m.slatMetal : m.alu);
        slat.rotation.x = 0.48;
        slat.position.set(0, y, -0.14);
        slat.castShadow = true;
        slat.userData.basePos = slat.position.clone();
        slat.userData.explodeVec = new THREE.Vector3(0, (i < 4 ? 0.22 : -0.02), -0.62 - i * 0.02);
        group.add(slat);
        parts.push(slat);
      }
      // Side guide rails
      addPart(group, parts, new THREE.BoxGeometry(0.05, 1.88, 0.09), m.darkSteel, [-0.52, -0.34, -0.14], [-0.2, 0, -0.46], 'Guida frangisole sx');
      addPart(group, parts, new THREE.BoxGeometry(0.05, 1.88, 0.09), m.darkSteel, [0.52, -0.34, -0.14], [0.2, 0, -0.46], 'Guida frangisole dx');

      // Jambs
      addPart(group, parts, new THREE.BoxGeometry(0.11, 1.88, 1.0), m.eps, [-0.74, -0.36, 0], [-0.85, 0, 0], 'EPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.08, 1.88, 0.94), m.xps, [-0.64, -0.36, 0.02], [-0.5, 0, 0], 'XPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.055, 1.88, 0.94), m.osb, [-0.57, -0.36, 0.02], [-0.24, 0, 0], 'OSB3 spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.11, 1.88, 0.36), m.eps, [0.74, -0.36, 0.32], [0.85, 0, 0.1], 'EPS spalla dx');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 1.88, 0.34), m.osb, [0.64, -0.36, 0.32], [0.46, 0, 0.08], 'OSB3 spalla dx');

      addPart(group, parts, new THREE.BoxGeometry(1.48, 0.12, 0.12), m.greenBreak, [0, -1.24, 0.25], [0, -0.1, 0.45], 'Taglio termico verde');
      addSillBase(group, parts, m, { width: 1.68, depth: 1.16, y: -1.32 });
      break;
    }

    case 'ti-tenda': {
      const boxGeo = makeRectHollowBox(1.02, 0.72, 0.36, 0.22, 1.62);
      addPart(group, parts, boxGeo, m.eps, [0, 0.72, 0], [0, 0.52, 0], 'Cassonetto Tenda EPS');
      addPart(group, parts, new THREE.BoxGeometry(1.66, 0.18, 0.74), m.concrete, [0, 1.54, 0.16], [0, 0.9, 0.15], 'Architrave');

      // Roller blind tube & vertical screen
      addShutterRoll(group, parts, m, 1.32, [0, 1.02, -0.16], 0.12, [0, 0.28, -0.62]);
      addPart(group, parts, new THREE.BoxGeometry(1.16, 1.35, 0.015), m.fabricBlind, [0, 0.28, -0.26], [0, 0.04, -0.78], 'Telo tenda tecnica');
      addPart(group, parts, new THREE.BoxGeometry(1.18, 0.045, 0.045), m.alu, [0, -0.4, -0.26], [0, -0.06, -0.78], 'Barra fondale');

      // Flush-plaster aluminum edge strip
      addPart(group, parts, new THREE.BoxGeometry(1.62, 0.05, 0.03), m.alu, [0, 0.72, -0.52], [0, 0.4, -0.52], 'Profilo filo intonaco');

      // Jambs
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.02, 0.98), m.eps, [-0.74, -0.29, 0], [-0.85, 0, 0], 'EPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.08, 2.02, 0.92), m.xps, [-0.64, -0.29, 0.02], [-0.5, 0, 0], 'XPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.055, 2.02, 0.92), m.osb, [-0.57, -0.29, 0.02], [-0.24, 0, 0], 'OSB3 spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.11, 2.02, 0.36), m.eps, [0.74, -0.29, 0.32], [0.85, 0, 0.1], 'EPS spalla dx');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 2.02, 0.34), m.osb, [0.64, -0.29, 0.32], [0.46, 0, 0.08], 'OSB3 spalla dx');
      addSillBase(group, parts, m, { width: 1.68, depth: 1.16, y: -1.32 });
      break;
    }

    case 'ti-scuro-cardine': {
      // Deep insulated jambs + external plywood hinge-mounting uprights
      addPart(group, parts, new THREE.BoxGeometry(0.12, 2.38, 0.98), m.eps, [-0.74, -0.05, 0], [-0.85, 0, 0], 'EPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.08, 2.38, 0.94), m.xps, [-0.63, -0.05, 0.02], [-0.52, 0, 0], 'XPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 2.38, 0.94), m.osb, [-0.56, -0.05, 0.02], [-0.26, 0, 0], 'OSB3 spalla sx');

      addPart(group, parts, new THREE.BoxGeometry(0.12, 2.38, 0.98), m.eps, [0.74, -0.05, 0], [0.85, 0, 0], 'EPS spalla dx');
      addPart(group, parts, new THREE.BoxGeometry(0.08, 2.38, 0.94), m.xps, [0.63, -0.05, 0.02], [0.52, 0, 0], 'XPS spalla dx');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 2.38, 0.94), m.osb, [0.56, -0.05, 0.02], [0.26, 0, 0], 'OSB3 spalla dx');

      // External plywood hinge uprights (montanti multistrato)
      addPart(group, parts, new THREE.BoxGeometry(0.14, 2.36, 0.14), m.wood, [-0.58, -0.05, -0.46], [-0.45, 0, -0.52], 'Montante multistrato sx');
      addPart(group, parts, new THREE.BoxGeometry(0.14, 2.36, 0.14), m.wood, [0.58, -0.05, -0.46], [0.45, 0, -0.52], 'Montante multistrato dx');

      // Black steel pintle hinges (cardini)
      [0.65, -0.62].forEach((y) => {
        addPart(group, parts, new THREE.CylinderGeometry(0.026, 0.026, 0.14, 16), m.darkSteel, [-0.62, y, -0.58], [-0.55, 0, -0.82], 'Cardine sx');
        addPart(group, parts, new THREE.CylinderGeometry(0.026, 0.026, 0.14, 16), m.darkSteel, [0.62, y, -0.58], [0.55, 0, -0.82], 'Cardine dx');
      });

      // Upper transom
      addPart(group, parts, new THREE.BoxGeometry(1.6, 0.24, 0.98), m.eps, [0, 1.24, 0], [0, 0.48, 0], 'Traverso EPS');
      addPart(group, parts, new THREE.BoxGeometry(1.42, 0.08, 0.92), m.osb, [0, 1.1, 0], [0, 0.25, 0], 'Traverso OSB3');
      addPart(group, parts, new THREE.BoxGeometry(1.66, 0.16, 0.98), m.concrete, [0, 1.44, 0], [0, 0.85, 0], 'Architrave');
      addSillBase(group, parts, m, { width: 1.68, depth: 1.16, y: -1.32 });
      break;
    }

    case 'ti-scuro-telaio': {
      // Main insulated frame with 3-sided recessed outer rabbet (incasso telaio scuro)
      addPart(group, parts, new THREE.BoxGeometry(0.14, 2.38, 0.98), m.eps, [-0.74, -0.05, 0], [-0.85, 0, 0], 'EPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.1, 2.38, 0.72), m.xps, [-0.62, -0.05, 0.12], [-0.52, 0, 0.1], 'XPS spalla sx');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 2.38, 0.72), m.osb, [-0.54, -0.05, 0.12], [-0.26, 0, 0.08], 'OSB3 spalla sx');

      addPart(group, parts, new THREE.BoxGeometry(0.14, 2.38, 0.98), m.eps, [0.74, -0.05, 0], [0.85, 0, 0], 'EPS spalla dx');
      addPart(group, parts, new THREE.BoxGeometry(0.1, 2.38, 0.72), m.xps, [0.62, -0.05, 0.12], [0.52, 0, 0.1], 'XPS spalla dx');
      addPart(group, parts, new THREE.BoxGeometry(0.06, 2.38, 0.72), m.osb, [0.54, -0.05, 0.12], [0.26, 0, 0.08], 'OSB3 spalla dx');

      // Recessed dark-metal/wood shutter sub-frame seated in the 3-sided pocket
      addPart(group, parts, new THREE.BoxGeometry(0.1, 2.26, 0.18), m.darkSteel, [-0.56, -0.05, -0.36], [-0.36, 0, -0.68], 'Telaio scuro sx');
      addPart(group, parts, new THREE.BoxGeometry(0.1, 2.26, 0.18), m.darkSteel, [0.56, -0.05, -0.36], [0.36, 0, -0.68], 'Telaio scuro dx');
      addPart(group, parts, new THREE.BoxGeometry(1.22, 0.1, 0.18), m.darkSteel, [0, 1.04, -0.36], [0, 0.36, -0.68], 'Traverso telaio scuro');

      addPart(group, parts, new THREE.BoxGeometry(1.6, 0.24, 0.98), m.eps, [0, 1.24, 0], [0, 0.55, 0], 'Traverso superiore EPS');
      addPart(group, parts, new THREE.BoxGeometry(1.66, 0.16, 0.98), m.concrete, [0, 1.44, 0], [0, 0.9, 0], 'Architrave');
      addSillBase(group, parts, m, { width: 1.68, depth: 1.16, y: -1.32 });
      break;
    }

    case 'comp-cassonetto': {
      // Hero standalone cutaway of Cassonetto Avvolgibile EPS CAM
      const boxGeo = makeHollowBoxGeometry(1.42, 1.24, 0.42, 0.64, 2.05, 0.1);
      addPart(group, parts, boxGeo, m.eps, [0, -0.35, 0], [0, 0.18, 0], 'Corpo EPS CAM');
      // End OSB3 head cheek on left side
      addPart(group, parts, new THREE.BoxGeometry(0.08, 1.22, 1.38), m.osb, [-1.07, 0.26, 0], [-0.58, 0, 0], 'Pannello di testa OSB3');
      // Internal shutter drum
      addShutterRoll(group, parts, m, 1.82, [0, 0.26, -0.08], 0.32, [0, 0.15, -0.88]);
      // Removable Cielino (XPS + fibrocemento)
      addPart(group, parts, new THREE.BoxGeometry(1.88, 0.085, 0.68), m.xps, [0, -0.44, -0.06], [0, -0.38, -0.62], 'Cielino XPS alta densità');
      addPart(group, parts, new THREE.BoxGeometry(1.88, 0.032, 0.68), m.fibro, [0, -0.5, -0.06], [0, -0.58, -0.65], 'Lastra fibrocemento');
      // Aluminum plaster-edge strips
      addPart(group, parts, new THREE.BoxGeometry(2.05, 0.055, 0.04), m.alu, [0, -0.34, -0.71], [0, -0.1, -0.55], 'Profilo porta-intonaco');
      addPart(group, parts, new THREE.BoxGeometry(2.05, 0.055, 0.04), m.alu, [0, -0.34, 0.71], [0, -0.1, 0.55], 'Profilo interno');
      // Top concrete reinforcement bar
      addPart(group, parts, new THREE.BoxGeometry(2.05, 0.16, 0.22), m.concrete, [0, 0.98, 0], [0, 0.58, 0], 'Angolare di rinforzo');
      break;
    }

    case 'comp-sottobancale': {
      // Hero true 3D sloped 1% sub-sill + green thermal break + marble sill + brick base
      addPart(group, parts, new THREE.BoxGeometry(2.2, 0.38, 1.25), m.brick, [0, -0.46, 0.2], [0, -0.65, 0.1], 'Muratura laterizio');
      // Sloped 1% EPS sub-sill wedge
      const wedge = new THREE.Shape();
      wedge.moveTo(0, 0);
      wedge.lineTo(1.18, 0);
      wedge.lineTo(1.18, 0.28);
      wedge.lineTo(0, 0.34);
      wedge.closePath();
      const wedgeGeo = new THREE.ExtrudeGeometry(wedge, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008 });
      wedgeGeo.rotateY(Math.PI / 2);
      wedgeGeo.translate(-1.1, 0, 0.59);
      addPart(group, parts, wedgeGeo, m.eps, [0, -0.22, -0.18], [0, -0.12, -0.35], 'Sottobancale EPS (pendenza 1%)');

      // XPS top insulation pad
      addPart(group, parts, new THREE.BoxGeometry(2.18, 0.16, 0.78), m.xps, [0, 0.14, 0.22], [0, 0.22, 0.22], 'Isolamento XPS');
      // Green thermal break insert (30×60)
      addPart(group, parts, new THREE.BoxGeometry(2.18, 0.32, 0.18), m.greenBreak, [0, 0.08, -0.26], [0, 0.48, -0.22], 'Taglio termico 30×60');
      // Aluminum L-profile with mesh edge
      addPart(group, parts, new THREE.BoxGeometry(2.2, 0.14, 0.03), m.alu, [0, 0.28, -0.42], [0, 0.56, -0.65], 'Profilo L porta-intonaco');
      addPart(group, parts, new THREE.BoxGeometry(2.2, 0.03, 0.16), m.alu, [0, 0.35, -0.35], [0, 0.56, -0.65], 'Aletta profilo L');
      // Marble sill resting gently on sloped sub-sill
      addPart(group, parts, new THREE.BoxGeometry(2.24, 0.12, 0.88), m.marble, [0, 0.3, -0.08], [0, 0.72, -0.4], 'Davanzale in marmo');
      break;
    }

    case 'pf-cassonetto': {
      // Finished internal shutter cover (L-shaped MDF/wood + EPS lining) + internal bullnose sill
      addPart(group, parts, new THREE.BoxGeometry(1.88, 0.92, 0.08), m.mdfFinished, [0, 0.45, 0.42], [0, 0.1, 0.58], 'Frontale cassonetto interno');
      addPart(group, parts, new THREE.BoxGeometry(1.88, 0.08, 0.74), m.mdfFinished, [0, -0.02, 0.08], [0, -0.32, 0.38], 'Cielino finito inferiore');
      addPart(group, parts, new THREE.BoxGeometry(1.88, 0.08, 0.74), m.mdfFinished, [0, 0.92, 0.08], [0, 0.48, 0.32], 'Cappello superiore');
      // Internal EPS thermal lining
      addPart(group, parts, new THREE.BoxGeometry(1.84, 0.8, 0.08), m.epsWhite, [0, 0.45, 0.33], [0, 0.1, 0.25], 'Coibentazione EPS interna');
      addPart(group, parts, new THREE.BoxGeometry(1.84, 0.08, 0.64), m.epsWhite, [0, 0.06, 0.05], [0, -0.18, 0.12], 'Coibentazione EPS cielo');

      // Shutter drum behind the finished cover
      addShutterRoll(group, parts, m, 1.62, [0, 0.48, -0.12], 0.26, [0, 0.22, -0.58]);

      // Internal bullnose window sill (davanzale interno arrotondato) below
      const sillShape = new THREE.Shape();
      sillShape.moveTo(0, 0);
      sillShape.lineTo(0.84, 0);
      sillShape.absarc(0.84, 0.065, 0.065, -Math.PI / 2, Math.PI / 2, false);
      sillShape.lineTo(0, 0.13);
      sillShape.closePath();
      const sillGeo = new THREE.ExtrudeGeometry(sillShape, { depth: 2.02, bevelEnabled: false, curveSegments: 20 });
      sillGeo.rotateY(Math.PI / 2);
      sillGeo.translate(-1.01, 0, 0.42);
      addPart(group, parts, sillGeo, m.wood, [0, -0.78, 0.06], [0, -0.42, 0.45], 'Davanzale interno MDF/Legno');
      addPart(group, parts, new THREE.BoxGeometry(1.96, 0.05, 0.72), m.epsWhite, [0, -0.84, -0.02], [0, -0.62, 0.18], 'Isolamento EPS sp.10 (opz.)');
      break;
    }

    default:
      return buildProceduralModel('ti-avvolgibile');
  }

  // Auto-center bounding box nicely around origin
  const box = new THREE.Box3().setFromObject(group);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const normScale = 3.1 / maxDim;

  const root = new THREE.Group();
  group.position.sub(center);
  root.add(group);
  root.scale.setScalar(normScale);

  const floorY = -(size.y * normScale) / 2 - 0.18;

  return { root, parts, floorY };
}

export function getModelForPage(pageNumber) {
  return (
    PROCEDURAL_MODELS.find((m) => m.pages.includes(pageNumber)) ||
    PROCEDURAL_MODELS.find((m) => m.id === 'ti-avvolgibile')
  );
}
