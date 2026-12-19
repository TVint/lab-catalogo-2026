import Panzoom from '@panzoom/panzoom';

export class CadInspector {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.modal = document.getElementById('cad-modal');
    this.eyebrowEl = this.modal.querySelector('.eyebrow');
    this.titleEl = document.getElementById('cad-title');
    this.metaEl = document.getElementById('cad-meta');
    this.viewport = document.getElementById('cad-viewport');
    this.target = document.getElementById('cad-panzoom-target');
    this.img = document.getElementById('cad-image');
    this.zoomPctEl = document.getElementById('cad-zoom-pct');
    this.strip = document.getElementById('cad-strip');
    this.btnBlueprint = document.getElementById('cad-blueprint');
    this.btnZoomIn = document.getElementById('cad-zoom-in');
    this.btnZoomOut = document.getElementById('cad-zoom-out');
    this.btnReset = document.getElementById('cad-reset');
    this.btnClose = document.getElementById('cad-close');

    this.drawings = [];
    this.activeIndex = 0;
    this.blueprint = false;
    this.panzoom = null;

    this.bindEvents();
  }

  bindEvents() {
    this.btnClose.addEventListener('click', () => this.close());
    this.btnReset.addEventListener('click', () => this.resetView());
    this.btnZoomIn.addEventListener('click', () => this.zoomBy(1.35));
    this.btnZoomOut.addEventListener('click', () => this.zoomBy(1 / 1.35));
    this.btnBlueprint.addEventListener('click', () => this.toggleBlueprint());

    this.viewport.addEventListener(
      'wheel',
      (e) => {
        if (!this.panzoom) return;
        e.preventDefault();
        this.panzoom.zoomWithWheel(e, { step: 0.22 });
      },
      { passive: false }
    );

    this.viewport.addEventListener('dblclick', (e) => {
      if (!this.panzoom) return;
      const scale = this.panzoom.getScale();
      if (scale > 1.2) {
        this.resetView();
      } else {
        this.panzoom.zoomToPoint(2.5, e, { animate: true });
      }
    });
  }

  ensurePanzoom() {
    if (this.panzoom) return;
    this.panzoom = Panzoom(this.target, {
      minScale: 0.6,
      maxScale: 6,
      step: 0.3,
      contain: false,
      animate: false,
      cursor: 'grab',
    });

    this.target.addEventListener('panzoomchange', (event) => {
      const pct = Math.round((event.detail.scale || 1) * 100);
      this.zoomPctEl.textContent = `${pct}%`;
    });
  }

  open(drawings, startIndex = 0) {
    if (!drawings || drawings.length === 0) return;
    this.drawings = drawings;
    this.activeIndex = Math.max(0, Math.min(startIndex, drawings.length - 1));
    this.modal.hidden = false;
    this.ensurePanzoom();
    this.renderStrip();
    this.showDrawing(this.activeIndex);
  }

  close() {
    this.modal.hidden = true;
    this.drawings = [];
  }

  isOpen() {
    return !this.modal.hidden;
  }

  showDrawing(index) {
    if (!this.drawings[index]) return;
    this.activeIndex = index;
    const d = this.drawings[index];

    this.titleEl.textContent = d.title || d.source_file;
    if (d.isPage) {
      if (this.eyebrowEl) this.eyebrowEl.textContent = 'ZOOM PAGINA · 200 DPI';
      this.metaEl.textContent = `${d.section || 'Catalogo'} · Pag. ${d.page_number ?? '—'} · ${d.width}×${d.height} px · 200 DPI`;
      this.btnBlueprint.hidden = true;
      if (this.blueprint) this.toggleBlueprint();
    } else {
      if (this.eyebrowEl) this.eyebrowEl.textContent = 'CAD INSPECTOR';
      this.metaEl.textContent = `Pag. ${d.page_number ?? '—'} · ${d.width}×${d.height} px · ${d.dpi} DPI · Scala ${d.scale_pct}%`;
      this.btnBlueprint.hidden = false;
    }

    this.img.onload = () => {
      this.resetView();
    };
    this.img.src = `${this.baseUrl}${d.file}`;
    this.img.alt = d.title || 'Disegno tecnico CAD';

    const tabs = this.strip.querySelectorAll('.strip-tab');
    tabs.forEach((tab, i) => tab.classList.toggle('is-active', i === index));
    if (tabs[index]) {
      tabs[index].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  next() {
    if (this.drawings.length <= 1) return;
    this.showDrawing((this.activeIndex + 1) % this.drawings.length);
  }

  prev() {
    if (this.drawings.length <= 1) return;
    this.showDrawing((this.activeIndex - 1 + this.drawings.length) % this.drawings.length);
  }

  zoomBy(factor) {
    if (!this.panzoom) return;
    const next = Math.max(0.6, Math.min(6, this.panzoom.getScale() * factor));
    this.panzoom.zoom(next, { animate: true });
  }

  resetView() {
    if (!this.panzoom) return;
    this.panzoom.reset({ animate: true });
    this.zoomPctEl.textContent = '100%';
  }

  toggleBlueprint() {
    this.blueprint = !this.blueprint;
    this.modal.classList.toggle('is-blueprint', this.blueprint);
    this.btnBlueprint.setAttribute('aria-pressed', String(this.blueprint));
  }

  renderStrip() {
    this.strip.innerHTML = '';
    this.drawings.forEach((d, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'strip-tab' + (i === this.activeIndex ? ' is-active' : '');
      const title = document.createElement('span');
      title.className = 'strip-tab-title';
      title.textContent = d.title || d.source_file;
      const meta = document.createElement('span');
      meta.className = 'strip-tab-meta';
      meta.textContent = `Pag. ${d.page_number ?? '—'} · ${d.dpi} DPI`;
      btn.append(title, meta);
      btn.addEventListener('click', () => this.showDrawing(i));
      this.strip.appendChild(btn);
    });
  }
}
