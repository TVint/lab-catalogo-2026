import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function createSoftShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSheenMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uIntensity: { value: 0.24 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec2 uPointer;
      uniform float uIntensity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 center = uPointer;
        float dist = distance(vUv, center);
        float glow = smoothstep(0.68, 0.0, dist);
        // Subtle diagonal glass reflection stripe moving softly with pointer
        float diag = (vUv.x * 0.72 + vUv.y * 0.48) - (center.x * 0.65 + center.y * 0.45);
        float band = exp(-pow(diag * 7.5, 2.0)) * 0.45;
        float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
                   * smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float alpha = (glow * 0.65 + band) * uIntensity * edge;
        vec3 col = mix(vec3(0.88, 0.93, 1.0), vec3(1.0, 0.95, 0.86), vUv.y);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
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
    this.btnMode = document.getElementById('s3d-mode-toggle');
    this.btnAuto = document.getElementById('s3d-autorotate');
    this.btnReset = document.getElementById('s3d-reset');
    this.btnClose = document.getElementById('s3d-close');

    this.renders = [];
    this.activeIndex = 0;
    this.cardMode = true; // true = Tavola Vetro (extruded 3D card), false = Scontornato 3D relief
    this.autoRotate = true;
    this.initialized = false;
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.pointer = new THREE.Vector2(0, 0);
    this.pointerUv = new THREE.Vector2(0.5, 0.5);
    this.smoothPointer = new THREE.Vector2(0, 0);

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.pivot = null;
    this.currentObject = null;
    this.shadowMesh = null;
    this.sheenMat = null;
    this.cursorLight = null;
    this.texLoader = new THREE.TextureLoader();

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
    this.btnMode.addEventListener('click', () => {
      this.cardMode = !this.cardMode;
      this.updateModeButton();
      if (this.renders[this.activeIndex]?.type !== 'model') {
        this.loadRender(this.renders[this.activeIndex]);
      }
    });

    this.viewport.addEventListener('pointermove', (e) => {
      const rect = this.viewport.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      this.pointer.set(nx * 2 - 1, -(ny * 2 - 1));
      this.pointerUv.set(nx, 1 - ny);
    });

    window.addEventListener('resize', () => this.handleResize());
  }

  updateModeButton() {
    this.btnMode.textContent = this.cardMode ? 'Tavola Vetro' : 'Scontornato 3D';
    this.btnMode.setAttribute('aria-pressed', String(this.cardMode));
  }

  initScene() {
    if (this.initialized) return;
    this.initialized = true;

    this.scene = new THREE.Scene();

    const w = this.viewport.clientWidth || window.innerWidth;
    const h = this.viewport.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    this.camera.position.set(0.45, 0.35, 5.4);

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

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.1;
    this.controls.maxDistance = 10.5;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 1.1;

    // Soft studio lighting rig
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x26221e, 1.35);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
    key.position.set(3.5, 4.5, 4.0);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xaad4f5, 1.15);
    rim.position.set(-4.0, 2.5, -3.5);
    this.scene.add(rim);

    this.cursorLight = new THREE.PointLight(0xffe9c8, 1.6, 12);
    this.cursorLight.position.set(0, 0, 3.6);
    this.scene.add(this.cursorLight);

    // Subtle studio floor shadow plane
    const shadowTex = createSoftShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(4.4, 2.4);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = -1.95;
    this.scene.add(this.shadowMesh);

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);

    this.updateModeButton();
  }

  handleResize() {
    if (!this.initialized || this.modal.hidden) return;
    const w = this.viewport.clientWidth || window.innerWidth;
    const h = this.viewport.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  open(renders, startIndex = 0) {
    if (!renders || renders.length === 0) return;
    this.renders = renders;
    this.activeIndex = Math.max(0, Math.min(startIndex, renders.length - 1));
    this.modal.hidden = false;

    this.initScene();
    this.handleResize();
    this.renderStrip();
    this.showRender(this.activeIndex);
    this.startLoop();
  }

  close() {
    this.modal.hidden = true;
    this.stopLoop();
  }

  isOpen() {
    return !this.modal.hidden;
  }

  showRender(index) {
    const item = this.renders[index];
    if (!item) return;
    this.activeIndex = index;

    this.titleEl.textContent = item.label || item.source_file;
    const kind = item.type === 'model' ? `Modello 3D (.${item.format})` : `Render Studio 3D · ${item.category}`;
    this.metaEl.textContent = `${kind} · ${item.width ? `${item.width}×${item.height} px` : item.source_file}`;
    this.btnMode.hidden = item.type === 'model';

    const thumbs = this.strip.querySelectorAll('.strip-thumb');
    thumbs.forEach((el, i) => el.classList.toggle('is-active', i === index));
    if (thumbs[index]) {
      thumbs[index].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    this.loadRender(item);
  }

  next() {
    if (this.renders.length <= 1) return;
    this.showRender((this.activeIndex + 1) % this.renders.length);
  }

  prev() {
    if (this.renders.length <= 1) return;
    this.showRender((this.activeIndex - 1 + this.renders.length) % this.renders.length);
  }

  clearCurrent() {
    if (!this.currentObject) return;
    this.pivot.remove(this.currentObject);
    this.currentObject.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    this.currentObject = null;
    this.sheenMat = null;
  }

  async loadRender(item) {
    this.loadingEl.hidden = false;
    this.clearCurrent();

    const url = `${this.baseUrl}${item.file}`;
    try {
      if (item.type === 'model') {
        await this.buildModelObject(url, item.format);
      } else {
        await this.buildImageObject(url, item);
      }
      this.resetCamera();
    } catch (err) {
      console.error('Errore caricamento stage 3D:', err);
    } finally {
      this.loadingEl.hidden = true;
    }
  }

  async buildModelObject(url, format) {
    let loaded;
    if (format === 'obj') {
      const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js');
      const loader = new OBJLoader();
      loaded = await loader.loadAsync(url);
    } else {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(url);
      loaded = gltf.scene;
    }

    const box = new THREE.Box3().setFromObject(loaded);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 3.1 / maxDim;

    const group = new THREE.Group();
    loaded.position.sub(center);
    loaded.scale.setScalar(scale);
    group.add(loaded);

    this.currentObject = group;
    this.pivot.add(group);
    if (this.shadowMesh) {
      this.shadowMesh.position.y = -1.78;
      this.shadowMesh.scale.set(1.0, 1.0, 1.0);
    }
  }

  async buildImageObject(url, item) {
    const texture = await this.texLoader.loadAsync(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const aspect = (texture.image.width || item.width || 1) / (texture.image.height || item.height || 1);
    const maxH = 3.0;
    const maxW = 3.2;
    let height = maxH;
    let width = height * aspect;
    if (width > maxW) {
      width = maxW;
      height = width / aspect;
    }

    const group = new THREE.Group();
    this.sheenMat = createSheenMaterial();

    if (this.cardMode) {
      // Extruded thin studio glass plaque with clearcoat edge & parallax render layer
      const padX = Math.max(0.42, width * 0.24);
      const padY = Math.max(0.34, height * 0.14);
      const cardW = width + padX * 2;
      const cardH = height + padY * 2;
      const depth = 0.085;

      const edgeMat = new THREE.MeshPhysicalMaterial({
        color: 0x3a3e48,
        metalness: 0.45,
        roughness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      });

      const faceMat = new THREE.MeshPhysicalMaterial({
        color: 0x1b1c22,
        metalness: 0.18,
        roughness: 0.24,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        reflectivity: 0.85,
      });

      const slabGeo = new THREE.BoxGeometry(cardW, cardH, depth);
      const slab = new THREE.Mesh(slabGeo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]);
      group.add(slab);

      // Hairline metallic frame bevel accent
      const edges = new THREE.EdgesGeometry(slabGeo);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0xd9b88c, transparent: true, opacity: 0.28 })
      );
      group.add(line);

      // Subtle architectural backdrop grid plane inside the card
      const innerGridGeo = new THREE.PlaneGeometry(cardW - 0.14, cardH - 0.14);
      const innerGridMat = new THREE.MeshBasicMaterial({
        color: 0x262830,
        transparent: true,
        opacity: 0.25,
      });
      const backAccent = new THREE.Mesh(innerGridGeo, innerGridMat);
      backAccent.position.z = depth / 2 + 0.002;
      group.add(backAccent);

      // Render front image slightly popped forward for real 3D parallax
      const imgGeo = new THREE.PlaneGeometry(width, height);
      const imgMat = new THREE.MeshStandardMaterial({
        map: texture,
        transparent: true,
        roughness: 0.55,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      const frontMesh = new THREE.Mesh(imgGeo, imgMat);
      frontMesh.position.z = depth / 2 + 0.055;
      group.add(frontMesh);

      // Subtle back-side mirror image so 360° orbit always looks intentional
      const backMesh = new THREE.Mesh(imgGeo, imgMat.clone());
      backMesh.position.z = -(depth / 2 + 0.02);
      backMesh.rotation.y = Math.PI;
      backMesh.material.opacity = 0.22;
      group.add(backMesh);

      // Dynamic cursor-driven specular sheen across front card face
      const sheenGeo = new THREE.PlaneGeometry(cardW, cardH);
      const sheenMesh = new THREE.Mesh(sheenGeo, this.sheenMat);
      sheenMesh.position.z = depth / 2 + 0.072;
      group.add(sheenMesh);

      if (this.shadowMesh) {
        this.shadowMesh.position.y = -(cardH / 2) - 0.36;
        this.shadowMesh.scale.set(cardW / 2.9, 1.0, 1.0);
      }
    } else {
      // Pure floating cutout architectural relief with layered depth extrusion
      const imgGeo = new THREE.PlaneGeometry(width, height);
      const layerCount = 7;
      for (let i = layerCount; i >= 1; i--) {
        const layerMat = new THREE.MeshBasicMaterial({
          map: texture,
          color: 0x1e1f24,
          transparent: true,
          alphaTest: 0.2,
          opacity: 0.36,
          side: THREE.DoubleSide,
        });
        const slice = new THREE.Mesh(imgGeo, layerMat);
        slice.position.z = -i * 0.018;
        group.add(slice);
      }

      const mainMat = new THREE.MeshStandardMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.06,
        roughness: 0.42,
        metalness: 0.08,
        side: THREE.DoubleSide,
      });
      const mainMesh = new THREE.Mesh(imgGeo, mainMat);
      mainMesh.position.z = 0.01;
      group.add(mainMesh);

      const sheenMesh = new THREE.Mesh(imgGeo, this.sheenMat);
      sheenMesh.position.z = 0.03;
      group.add(sheenMesh);

      if (this.shadowMesh) {
        this.shadowMesh.position.y = -(height / 2) - 0.38;
        this.shadowMesh.scale.set(Math.max(0.7, width / 2.6), 0.9, 1.0);
      }
    }

    this.currentObject = group;
    this.pivot.add(group);
  }

  resetCamera() {
    if (!this.camera || !this.controls) return;
    this.camera.position.set(0.55, 0.32, 5.4);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      if (this.modal.hidden) return;

      const t = this.clock.getElapsedTime();
      this.smoothPointer.lerp(this.pointer, 0.08);

      // Gentle floating oscillation & ambient shadow breathing
      if (this.pivot) {
        this.pivot.position.y = Math.sin(t * 1.15) * 0.085;
        this.pivot.rotation.z = Math.sin(t * 0.7) * 0.012;
      }
      if (this.shadowMesh) {
        const s = 1 - Math.sin(t * 1.15) * 0.045;
        this.shadowMesh.material.opacity = 0.56 + (1 - s) * 2.2;
      }

      // Dynamic cursor-tracked specular reflection light & GLSL sheen
      if (this.cursorLight) {
        this.cursorLight.position.x = this.smoothPointer.x * 2.6;
        this.cursorLight.position.y = this.smoothPointer.y * 2.0;
      }
      if (this.sheenMat) {
        this.sheenMat.uniforms.uPointer.value.lerp(this.pointerUv, 0.12);
        this.sheenMat.uniforms.uTime.value = t;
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
    this.renders.forEach((r, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'strip-thumb' + (i === this.activeIndex ? ' is-active' : '');
      if (r.type === 'image') {
        const img = document.createElement('img');
        img.src = `${this.baseUrl}${r.file}`;
        img.alt = r.label;
        img.loading = 'lazy';
        btn.appendChild(img);
      }
      const lbl = document.createElement('span');
      lbl.textContent = r.label;
      btn.appendChild(lbl);
      btn.addEventListener('click', () => this.showRender(i));
      this.strip.appendChild(btn);
    });
  }
}
