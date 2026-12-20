import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  PROCEDURAL_MODELS,
  buildProceduralModel,
  createMaterials,
  disposeMaterials,
} from './models3d.js';

const previewCache = new Map();
let previewPromise = null;

function generateModelPreviews(size = 320) {
  if (previewPromise) return previewPromise;
  previewPromise = new Promise((resolve) => {
    // Yield one frame so the drawer opens immediately with smooth shimmer placeholders
    requestAnimationFrame(() => {
      let renderer = null;
      let mats = null;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;

        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'default',
        });
        renderer.setPixelRatio(1);
        renderer.setSize(size, size, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
        camera.position.set(4.6, 2.75, 6.2);
        camera.lookAt(0, 0, 0);

        const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x332d26, 1.35);
        scene.add(hemi);
        const key = new THREE.DirectionalLight(0xfff4e4, 2.5);
        key.position.set(4.8, 6.2, 4.2);
        scene.add(key);
        const fill = new THREE.DirectionalLight(0xb2d4f0, 1.0);
        fill.position.set(-4.5, 2.6, 2.2);
        scene.add(fill);
        const rim = new THREE.DirectionalLight(0xffe1b8, 0.9);
        rim.position.set(-2.5, 3.2, -4.5);
        scene.add(rim);

        mats = createMaterials();

        for (const model of PROCEDURAL_MODELS) {
          if (previewCache.has(model.id)) continue;
          const { root } = buildProceduralModel(model.id, mats);
          scene.add(root);
          renderer.clear();
          renderer.render(scene, camera);

          let url = canvas.toDataURL('image/webp', 0.88);
          if (!url.startsWith('data:image/webp')) {
            url = canvas.toDataURL('image/png');
          }
          previewCache.set(model.id, url);

          scene.remove(root);
          root.traverse((node) => {
            if (node.geometry) node.geometry.dispose();
          });
        }
      } catch (err) {
        console.warn('Preview WebGL non disponibili:', err);
      } finally {
        if (mats) disposeMaterials(mats);
        if (renderer) {
          renderer.dispose();
          renderer.forceContextLoss?.();
        }
      }
      resolve(previewCache);
    });
  });
  return previewPromise;
}

export function getModelPreviewUrl(modelId) {
  return previewCache.get(modelId) || null;
}

export function ensureModelPreviews() {
  return generateModelPreviews(320);
}

export class Stage3D {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.modal = document.getElementById('stage3d-modal');
    this.viewport = document.getElementById('s3d-viewport');
    this.canvas = document.getElementById('s3d-canvas');
    this.loadingEl = document.getElementById('s3d-loading');
    this.titleEl = document.getElementById('s3d-title');
    this.metaEl = document.getElementById('s3d-meta');
    this.strip = document.getElementById('s3d-strip');
    this.explodeInput = document.getElementById('s3d-explode');
    this.explodeVal = document.getElementById('s3d-explode-val');
    this.btnAuto = document.getElementById('s3d-autorotate');
    this.btnReset = document.getElementById('s3d-reset');
    this.btnClose = document.getElementById('s3d-close');

    this.items = [];
    this.activeIndex = 0;
    this.autoRotate = true;
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.initialized = false;
    this.rafId = null;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.pivot = null;
    this.floorMesh = null;
    this.gridHelper = null;
    this.currentRoot = null;
    this.currentParts = [];

    this.bindEvents();
  }

  bindEvents() {
    this.btnClose.addEventListener('click', () => this.close());
    this.btnReset.addEventListener('click', () => this.resetCamera());

    this.btnAuto.addEventListener('click', () => {
      this.autoRotate = !this.autoRotate;
      this.btnAuto.setAttribute('aria-pressed', String(this.autoRotate));
      if (this.controls) this.controls.autoRotate = this.autoRotate;
    });

    this.explodeInput.addEventListener('input', () => {
      const pct = Number(this.explodeInput.value);
      this.explodeTarget = pct / 100;
      this.explodeVal.textContent = `${pct}%`;
    });

    window.addEventListener('resize', () => this.handleResize());
  }

  initScene() {
    if (this.initialized) return;
    this.initialized = true;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x101014, 0.065);

    const w = this.viewport.clientWidth || window.innerWidth;
    const h = this.viewport.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    this.camera.position.set(4.5, 2.7, 6.2);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 16.0;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 1.1;

    // 3-point architectural studio lighting + hemisphere fill
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x2b2620, 1.15);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e4, 2.4);
    key.position.set(4.8, 6.2, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 18;
    const d = 3.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xb2d4f0, 0.9);
    fill.position.set(-4.5, 2.6, 2.2);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffe1b8, 0.85);
    rim.position.set(-2.5, 3.2, -4.5);
    this.scene.add(rim);

    // Shadow-receiving studio floor + subtle technical drafting grid
    const floorGeo = new THREE.CircleGeometry(7.5, 64);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.42 });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -1.72;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    this.gridHelper = new THREE.GridHelper(9, 18, 0x3b3b44, 0x24242b);
    this.gridHelper.position.y = -1.725;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.42;
    this.scene.add(this.gridHelper);

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
  }

  handleResize() {
    if (!this.initialized || this.modal.hidden) return;
    const w = this.viewport.clientWidth || window.innerWidth;
    const h = this.viewport.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  open(items = PROCEDURAL_MODELS, startIdOrIndex = 0) {
    this.items = items && items.length ? items : PROCEDURAL_MODELS;
    if (typeof startIdOrIndex === 'string') {
      const idx = this.items.findIndex((it) => it.id === startIdOrIndex);
      this.activeIndex = idx >= 0 ? idx : 0;
    } else {
      this.activeIndex = Math.max(0, Math.min(startIdOrIndex, this.items.length - 1));
    }

    this.modal.hidden = false;
    this.initScene();
    this.handleResize();
    this.renderStrip();
    this.showModel(this.activeIndex);
    this.startLoop();
  }

  close() {
    this.modal.hidden = true;
    this.stopLoop();
  }

  isOpen() {
    return !this.modal.hidden;
  }

  next() {
    if (this.items.length <= 1) return;
    this.showModel((this.activeIndex + 1) % this.items.length);
  }

  prev() {
    if (this.items.length <= 1) return;
    this.showModel((this.activeIndex - 1 + this.items.length) % this.items.length);
  }

  clearCurrent() {
    if (!this.currentRoot) return;
    this.pivot.remove(this.currentRoot);
    this.currentRoot.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
    });
    this.currentRoot = null;
    this.currentParts = [];
  }

  async showModel(index) {
    const item = this.items[index];
    if (!item) return;
    this.activeIndex = index;

    // Reset exploded view smoothly on switch
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.explodeInput.value = '0';
    this.explodeVal.textContent = '0%';

    this.titleEl.textContent = item.title || item.label || 'Modello 3D';
    this.metaEl.textContent =
      item.type === 'model'
        ? `Modello 3D (.${item.format}) · ${item.source_file}`
        : `${item.category} · ${item.subtitle || 'Modello 3D interattivo'}`;

    const thumbs = this.strip.querySelectorAll('.strip-thumb');
    thumbs.forEach((el, i) => el.classList.toggle('is-active', i === index));
    if (thumbs[index]) {
      thumbs[index].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    this.loadingEl.hidden = false;
    this.clearCurrent();

    try {
      if (item.type === 'model' && item.file) {
        await this.loadExternalModel(item);
      } else {
        const built = buildProceduralModel(item.id);
        this.currentRoot = built.root;
        this.currentParts = built.parts;
        this.pivot.add(this.currentRoot);
        if (this.floorMesh && this.gridHelper) {
          this.floorMesh.position.y = built.floorY;
          this.gridHelper.position.y = built.floorY - 0.005;
        }
      }
      this.resetCamera();
    } catch (err) {
      console.error('Errore modello 3D:', err);
    } finally {
      this.loadingEl.hidden = true;
    }
  }

  async loadExternalModel(item) {
    const url = `${this.baseUrl}${item.file}`;
    let loaded;
    if (item.format === 'obj') {
      const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js');
      loaded = await new OBJLoader().loadAsync(url);
    } else {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(url);
      loaded = gltf.scene;
    }
    const box = new THREE.Box3().setFromObject(loaded);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 3.1 / maxDim;

    const root = new THREE.Group();
    loaded.position.sub(center);
    loaded.scale.setScalar(scale);
    loaded.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    root.add(loaded);
    this.currentRoot = root;
    this.currentParts = [];
    this.pivot.add(root);

    const floorY = -(size.y * scale) / 2 - 0.18;
    if (this.floorMesh && this.gridHelper) {
      this.floorMesh.position.y = floorY;
      this.gridHelper.position.y = floorY - 0.005;
    }
  }

  resetCamera() {
    if (!this.camera || !this.controls) return;
    const aspect = this.camera.aspect || 1;
    // Pull further back on portrait mobile viewports so the entire 3D model has generous breathing room
    const distScale = aspect < 1 ? Math.min(1.55, 1.08 / aspect * 0.72) : 1.0;
    this.camera.position.set(4.5 * distScale, 2.65 * distScale, 6.2 * distScale);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      if (this.modal.hidden) return;

      // Smoothly interpolate Exploded View factor for every architectural component
      if (Math.abs(this.explodeCurrent - this.explodeTarget) > 0.001) {
        this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * 0.14;
        for (const part of this.currentParts) {
          part.position.copy(part.userData.basePos).addScaledVector(part.userData.explodeVec, this.explodeCurrent);
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  renderStrip() {
    this.strip.innerHTML = '';
    this.items.forEach((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'strip-thumb strip-thumb--model' + (i === this.activeIndex ? ' is-active' : '');
      const previewUrl = getModelPreviewUrl(item.id);
      if (previewUrl) {
        const img = document.createElement('img');
        img.src = previewUrl;
        img.alt = '';
        btn.appendChild(img);
      }
      const textWrap = document.createElement('div');
      textWrap.className = 'strip-thumb-text';
      const title = document.createElement('strong');
      title.textContent = item.title || item.label;
      const sub = document.createElement('small');
      sub.textContent = item.category;
      textWrap.append(title, sub);
      btn.appendChild(textWrap);
      btn.addEventListener('click', () => this.showModel(i));
      this.strip.appendChild(btn);
    });

    // Populate real WebGL previews into the strip once generated
    if (this.items.some((it) => !previewCache.has(it.id))) {
      ensureModelPreviews().then(() => {
        if (this.isOpen()) this.renderStrip();
      });
    }
  }
}
