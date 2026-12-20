import './styles.css';
import { PageFlip } from 'page-flip';
import { CadInspector } from './cadInspector.js';
import { Stage3D, getModelPreviewUrl, ensureModelPreviews } from './stage3d.js';
import { PROCEDURAL_MODELS, getModelForPage } from './models3d.js';

const BASE_URL = import.meta.env.BASE_URL;
const MOBILE_BREAKPOINT = 820;

const els = {
  loader: document.getElementById('loader'),
  btnHome: document.getElementById('btn-home'),
  metaSection: document.getElementById('meta-section'),
  metaLabel: document.getElementById('meta-label'),
  btnFullscreen: document.getElementById('btn-fullscreen'),
  navPrev: document.getElementById('nav-prev'),
  navNext: document.getElementById('nav-next'),
  dockPrev: document.getElementById('dock-prev'),
  dockNext: document.getElementById('dock-next'),
  bookFrame: document.getElementById('book-frame'),
  flipbook: document.getElementById('flipbook'),
  spineShadow: document.getElementById('spine-shadow'),
  btnZoomPage: document.getElementById('btn-zoom-page'),
  btnOpenCad: document.getElementById('btn-open-cad'),
  cadBadge: document.getElementById('cad-badge'),
  btnOpen3d: document.getElementById('btn-open-3d'),
  renderBadge: document.getElementById('render-badge'),
  sectionRibbon: document.getElementById('section-ribbon'),
  sectionPills: document.getElementById('section-pills'),
  scrubberWrap: document.querySelector('.scrubber-wrap'),
  slider: document.getElementById('page-slider'),
  ticks: document.getElementById('scrubber-ticks'),
  tooltip: document.getElementById('scrubber-tooltip'),
  counter: document.getElementById('page-counter'),
  // Bottom Nav
  bnavToc: document.getElementById('bnav-toc'),
  bnavGrid: document.getElementById('bnav-grid'),
  bnavSections: document.getElementById('bnav-sections'),
  bnavCad: document.getElementById('bnav-cad'),
  bnavCadBadge: document.getElementById('bnav-cad-badge'),
  bnav3d: document.getElementById('bnav-3d'),
  bnav3dBadge: document.getElementById('bnav-3d-badge'),
  // Sheets
  sheetBackdrop: document.getElementById('sheet-backdrop'),
  tocDrawer: document.getElementById('toc-drawer'),
  tocSearch: document.getElementById('toc-search'),
  tocContent: document.getElementById('toc-content'),
  gridDrawer: document.getElementById('grid-drawer'),
  gridFilters: document.getElementById('grid-filters'),
  gridContent: document.getElementById('grid-content'),
  cadListDrawer: document.getElementById('cad-list-drawer'),
  cadListTitle: document.getElementById('cad-list-title'),
  cadSearch: document.getElementById('cad-search'),
  cadListContent: document.getElementById('cad-list-content'),
  galleryDrawer: document.getElementById('gallery-drawer'),
  galleryCount: document.getElementById('gallery-count'),
  galleryFilters: document.getElementById('gallery-filters'),
  galleryGrid: document.getElementById('gallery-grid'),
};

let manifest = null;
let renderById = new Map();
let allDrawings = [];
let sectionStarts = [];
let pageFlip = null;
let isMobile = window.innerWidth <= MOBILE_BREAKPOINT;
let currentIndex = 0;
let activeSpreadDrawings = [];
let activeSpreadRenders = [];
let galleryCategory = 'Tutti';
let gridCategory = 'Tutte';
let ribbonOpen = false;
let resizeTimer = null;

const cadInspector = new CadInspector(BASE_URL);
const stage3d = new Stage3D(BASE_URL);

function pad2(n) {
  return String(n).padStart(2, '0');
}

function shortSectionName(name) {
  if (name === 'Monoblocchi Termo-Iso') return 'Monoblocchi';
  if (name === 'Introduzione') return 'Intro';
  return name;
}

function computePageDimensions(aspect) {
  isMobile = window.innerWidth <= MOBILE_BREAKPOINT;
  const topEl = document.querySelector('.topbar');
  const bottomEl = document.querySelector('.bottom-shell');
  const topH = (topEl?.offsetHeight || (isMobile ? 48 : 52)) + 8;
  const bottomH = (bottomEl?.offsetHeight || (isMobile ? 104 : 112)) + (isMobile ? 8 : 22);
  const contextH = 38;
  const sidePad = isMobile ? 18 : 138;

  const availW = Math.max(220, window.innerWidth - sidePad);
  const availH = Math.max(240, window.innerHeight - topH - bottomH - contextH);

  if (isMobile) {
    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }
    return { width: Math.floor(w), height: Math.floor(h) };
  }

  let pageH = availH;
  let pageW = pageH * aspect;
  if (pageW * 2 > availW) {
    pageW = availW / 2;
    pageH = pageW / aspect;
  }
  return { width: Math.floor(pageW), height: Math.floor(pageH) };
}

function buildFlipbookDOM() {
  els.flipbook.innerHTML = '';
  manifest.pages.forEach((p, idx) => {
    const isCover = idx === 0 || idx === manifest.pages.length - 1;
    const sheet = document.createElement('div');
    sheet.className = 'page-sheet' + (isCover ? ' page-sheet--cover' : '');
    if (isCover) {
      sheet.dataset.density = 'hard';
    }

    const img = document.createElement('img');
    img.src = `${BASE_URL}${p.image}`;
    img.alt = `Pagina ${p.page_number} — ${p.label}`;
    img.decoding = 'async';
    img.loading = idx < 6 || idx >= manifest.pages.length - 2 ? 'eager' : 'lazy';
    img.draggable = false;

    sheet.appendChild(img);
    els.flipbook.appendChild(sheet);
  });
}

function initFlipbook(startIndex = 0) {
  const aspect = manifest.page_size?.aspect_ratio || 0.7069;
  const { width, height } = computePageDimensions(aspect);

  if (pageFlip) {
    try {
      pageFlip.destroy();
    } catch {
      // ignore
    }
    pageFlip = null;
  }

  const freshContainer = document.createElement('div');
  freshContainer.id = 'flipbook';
  freshContainer.className = 'flipbook';
  els.bookFrame.innerHTML = '';
  els.bookFrame.appendChild(freshContainer);
  els.bookFrame.appendChild(els.spineShadow);
  els.flipbook = freshContainer;

  buildFlipbookDOM();

  pageFlip = new PageFlip(els.flipbook, {
    width,
    height,
    size: 'fixed',
    minWidth: 200,
    maxWidth: 1200,
    minHeight: 260,
    maxHeight: 1600,
    maxShadowOpacity: 0.48,
    showCover: true,
    usePortrait: isMobile,
    showPageCorners: !isMobile,
    mobileScrollSupport: false,
    swipeDistance: 26,
    clickEventForward: true,
    flippingTime: 620,
    startPage: startIndex,
    drawShadow: true,
    autoSize: false,
  });

  const sheets = els.flipbook.querySelectorAll('.page-sheet');
  pageFlip.loadFromHTML(sheets);

  pageFlip.on('flip', (e) => {
    currentIndex = e.data;
    updateUI(currentIndex);
  });

  pageFlip.on('changeState', () => {
    updateSpineShadow(currentIndex);
  });

  currentIndex = startIndex;
  updateUI(currentIndex);
}

function getVisiblePageIndices(index) {
  const total = manifest.pages.length;
  if (isMobile || index === 0 || index === total - 1) {
    return [index];
  }
  const left = index % 2 === 1 ? index : index - 1;
  const right = left + 1;
  const result = [];
  if (left >= 1 && left < total - 1) result.push(left);
  if (right >= 1 && right < total - 1) result.push(right);
  return result.length ? result : [index];
}

function updateSpineShadow(index) {
  const total = manifest.pages.length;
  const show = !isMobile && index > 0 && index < total - 1;
  els.spineShadow.classList.toggle('is-visible', show);
}

function updateUI(index) {
  const total = manifest.pages.length;
  const vis = getVisiblePageIndices(index);
  const pages = vis.map((i) => manifest.pages[i]).filter(Boolean);
  const first = pages[0];
  const last = pages[pages.length - 1];

  // Top bar metadata
  if (first) {
    els.metaSection.textContent = first.section;
    if (pages.length === 2 && first.label !== last.label) {
      els.metaLabel.textContent = `${first.label} · ${last.label}`;
    } else {
      els.metaLabel.textContent = first.label;
    }
  }

  // Counter & slider
  if (pages.length === 2) {
    els.counter.textContent = `${pad2(first.page_number)}—${pad2(last.page_number)}/${total}`;
  } else {
    els.counter.textContent = `${pad2(first.page_number)}/${total}`;
  }
  els.slider.value = String(first.page_number);

  // Navigation buttons
  const atStart = index <= 0;
  const atEnd = vis.includes(total - 1);
  els.navPrev.disabled = atStart;
  els.dockPrev.disabled = atStart;
  els.navNext.disabled = atEnd;
  els.dockNext.disabled = atEnd;

  updateSpineShadow(index);

  // CAD drawings on active spread
  activeSpreadDrawings = [];
  pages.forEach((p) => {
    (p.drawings || []).forEach((d) => {
      activeSpreadDrawings.push({ ...d, page_number: p.page_number });
    });
  });

  if (activeSpreadDrawings.length > 0) {
    els.btnOpenCad.hidden = false;
    els.cadBadge.textContent = String(activeSpreadDrawings.length);
    els.bnavCad.classList.add('has-content');
    els.bnavCadBadge.hidden = false;
    els.bnavCadBadge.textContent = String(activeSpreadDrawings.length);
  } else {
    els.btnOpenCad.hidden = true;
    els.bnavCad.classList.remove('has-content');
    els.bnavCadBadge.hidden = true;
  }

  // Real 3D model available for current spread (pages 7–50)
  const spreadModelIds = new Set();
  activeSpreadRenders = [];
  pages.forEach((p) => {
    const matched = PROCEDURAL_MODELS.find((m) => m.pages.includes(p.page_number));
    if (matched && !spreadModelIds.has(matched.id)) {
      spreadModelIds.add(matched.id);
      activeSpreadRenders.push(matched);
    }
  });

  if (activeSpreadRenders.length > 0) {
    els.btnOpen3d.hidden = false;
    els.renderBadge.textContent = '3D';
    els.bnav3d.classList.add('has-content');
    els.bnav3dBadge.hidden = false;
    els.bnav3dBadge.textContent = '3D';
  } else {
    els.btnOpen3d.hidden = true;
    els.bnav3d.classList.remove('has-content');
    els.bnav3dBadge.hidden = true;
  }

  // Highlight active page in section chips, TOC, and grid
  const activeNums = new Set(pages.map((p) => p.page_number));
  els.sectionPills.querySelectorAll('.section-chip').forEach((chip) => {
    chip.classList.toggle('is-active', first && chip.dataset.section === first.section);
  });
  els.tocContent.querySelectorAll('.toc-item').forEach((btn) => {
    btn.classList.toggle('is-active', activeNums.has(Number(btn.dataset.page)));
  });
  els.gridContent.querySelectorAll('.pgrid-card').forEach((card) => {
    card.classList.toggle('is-active', activeNums.has(Number(card.dataset.page)));
  });
}

function goToPage(pageNumber) {
  if (!pageFlip) return;
  const clamped = Math.max(1, Math.min(manifest.page_count, pageNumber));
  pageFlip.flip(clamped - 1);
}

function buildSectionRibbonAndTicks() {
  els.slider.max = String(manifest.page_count);
  els.ticks.innerHTML = '';
  els.sectionPills.innerHTML = '';
  sectionStarts = [];

  const total = manifest.page_count - 1;
  let lastSec = null;
  manifest.pages.forEach((p, idx) => {
    if (p.section !== lastSec) {
      lastSec = p.section;
      sectionStarts.push({ section: p.section, page: p.page_number });
      if (idx > 0) {
        const tick = document.createElement('div');
        tick.className = 'scrubber-tick';
        tick.style.left = `${(idx / total) * 100}%`;
        els.ticks.appendChild(tick);
      }
    }
  });

  sectionStarts.forEach(({ section, page }) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'section-chip';
    chip.dataset.section = section;
    chip.innerHTML = `<span>${shortSectionName(section)}</span><span class="section-chip-num">p.${pad2(page)}</span>`;
    chip.addEventListener('click', () => {
      toggleSectionRibbon(false);
      goToPage(page);
    });
    els.sectionPills.appendChild(chip);
  });
}

function toggleSectionRibbon(force) {
  ribbonOpen = typeof force === 'boolean' ? force : !ribbonOpen;
  els.sectionRibbon.hidden = !ribbonOpen;
  els.bnavSections.setAttribute('aria-expanded', String(ribbonOpen));
  if (ribbonOpen) {
    const activeChip = els.sectionPills.querySelector('.is-active');
    activeChip?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

function buildTOC(query = '') {
  const q = query.trim().toLowerCase();
  els.tocContent.innerHTML = '';
  const sections = new Map();

  manifest.pages.forEach((p) => {
    if (q) {
      const hay = `${p.page_number} ${p.section} ${p.label}`.toLowerCase();
      if (!hay.includes(q)) return;
    }
    if (!sections.has(p.section)) sections.set(p.section, []);
    sections.get(p.section).push(p);
  });

  if (sections.size === 0) {
    els.tocContent.innerHTML = '<div class="empty-state">Nessuna pagina trovata</div>';
    return;
  }

  sections.forEach((pages, sectionName) => {
    const block = document.createElement('div');
    block.className = 'toc-section';

    const title = document.createElement('div');
    title.className = 'toc-section-title';
    title.textContent = sectionName;
    block.appendChild(title);

    pages.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toc-item';
      btn.dataset.page = String(p.page_number);

      const thumb = document.createElement('div');
      thumb.className = 'toc-thumb';
      const img = document.createElement('img');
      img.src = `${BASE_URL}${p.image}`;
      img.alt = '';
      img.loading = 'lazy';
      thumb.appendChild(img);

      const info = document.createElement('div');
      const label = document.createElement('div');
      label.className = 'toc-label';
      label.textContent = p.label;
      info.appendChild(label);

      if (p.drawings.length > 0 || p.renders.length > 0) {
        const sub = document.createElement('div');
        sub.className = 'toc-sub';
        if (p.drawings.length > 0) {
          const t = document.createElement('span');
          t.className = 'toc-tag-cad';
          t.textContent = `${p.drawings.length} CAD`;
          sub.appendChild(t);
        }
        if (p.renders.length > 0) {
          const t = document.createElement('span');
          t.className = 'toc-tag-3d';
          t.textContent = `${p.renders.length} 3D`;
          sub.appendChild(t);
        }
        info.appendChild(sub);
      }

      const num = document.createElement('span');
      num.className = 'toc-num';
      num.textContent = pad2(p.page_number);

      btn.append(thumb, info, num);
      btn.addEventListener('click', () => {
        closeSheets();
        goToPage(p.page_number);
      });
      block.appendChild(btn);
    });

    els.tocContent.appendChild(block);
  });
}

function buildPageGrid() {
  const cats = ['Tutte', ...new Set(manifest.pages.map((p) => p.section))];
  els.gridFilters.innerHTML = '';
  cats.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-pill' + (cat === gridCategory ? ' is-active' : '');
    btn.textContent = shortSectionName(cat);
    btn.addEventListener('click', () => {
      gridCategory = cat;
      els.gridFilters.querySelectorAll('.filter-pill').forEach((el) => {
        el.classList.toggle('is-active', el.textContent === shortSectionName(cat));
      });
      renderPageGridItems();
    });
    els.gridFilters.appendChild(btn);
  });
  renderPageGridItems();
}

function renderPageGridItems() {
  els.gridContent.innerHTML = '';
  const pages = manifest.pages.filter(
    (p) => gridCategory === 'Tutte' || p.section === gridCategory
  );

  pages.forEach((p) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'pgrid-card';
    card.dataset.page = String(p.page_number);

    const thumb = document.createElement('div');
    thumb.className = 'pgrid-thumb';
    const img = document.createElement('img');
    img.src = `${BASE_URL}${p.image}`;
    img.alt = `Pagina ${p.page_number}`;
    img.loading = 'lazy';
    thumb.appendChild(img);

    if (p.drawings.length > 0 || p.renders.length > 0) {
      const dots = document.createElement('div');
      dots.className = 'pgrid-dots';
      if (p.drawings.length > 0) {
        const d = document.createElement('span');
        d.className = 'pgrid-dot pgrid-dot--cad';
        d.title = `${p.drawings.length} CAD`;
        dots.appendChild(d);
      }
      if (p.renders.length > 0) {
        const d = document.createElement('span');
        d.className = 'pgrid-dot pgrid-dot--3d';
        d.title = `${p.renders.length} 3D`;
        dots.appendChild(d);
      }
      thumb.appendChild(dots);
    }

    const meta = document.createElement('div');
    meta.className = 'pgrid-meta';
    const num = document.createElement('span');
    num.className = 'pgrid-num';
    num.textContent = pad2(p.page_number);
    const lbl = document.createElement('span');
    lbl.className = 'pgrid-label';
    lbl.textContent = p.label;
    meta.append(num, lbl);

    card.append(thumb, meta);
    card.addEventListener('click', () => {
      closeSheets();
      goToPage(p.page_number);
    });
    els.gridContent.appendChild(card);
  });

  // Refresh active state highlight
  updateUI(currentIndex);
}

function buildCadDirectory(query = '') {
  const q = query.trim().toLowerCase();
  els.cadListTitle.textContent = `Archivio CAD (${allDrawings.length})`;
  els.cadListContent.innerHTML = '';

  const filtered = q
    ? allDrawings.filter((d) =>
        `${d.title} ${d.source_file} ${d.section} ${d.page_number}`.toLowerCase().includes(q)
      )
    : allDrawings;

  if (filtered.length === 0) {
    els.cadListContent.innerHTML = '<div class="empty-state">Nessun disegno CAD trovato</div>';
    return;
  }

  filtered.forEach((d, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cad-list-item';

    const left = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'cad-list-title';
    title.textContent = d.title;
    const meta = document.createElement('div');
    meta.className = 'cad-list-meta';
    meta.textContent = `${d.section} · ${d.dpi} DPI · Scala ${d.scale_pct}%`;
    left.append(title, meta);

    const pill = document.createElement('span');
    pill.className = 'cad-list-pill';
    pill.textContent = `p.${pad2(d.page_number)}`;

    btn.append(left, pill);
    btn.addEventListener('click', () => {
      closeSheets();
      cadInspector.open(filtered, idx);
    });
    els.cadListContent.appendChild(btn);
  });
}

function buildGallery() {
  const realModels = PROCEDURAL_MODELS;
  els.galleryCount.textContent = String(realModels.length);

  const cats = ['Modelli 3D', 'Render KeyShot'];
  if (!cats.includes(galleryCategory)) galleryCategory = 'Modelli 3D';

  els.galleryFilters.innerHTML = '';
  cats.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-pill' + (cat === galleryCategory ? ' is-active' : '');
    btn.textContent = cat === 'Modelli 3D' ? `Modelli 3D (${realModels.length})` : `Render KeyShot (${(manifest.renders || []).length})`;
    btn.addEventListener('click', () => {
      galleryCategory = cat;
      els.galleryFilters.querySelectorAll('.filter-pill').forEach((el, i) => {
        el.classList.toggle('is-active', cats[i] === cat);
      });
      renderGalleryGrid();
    });
    els.galleryFilters.appendChild(btn);
  });

  renderGalleryGrid();
}

function renderGalleryGrid() {
  els.galleryGrid.innerHTML = '';
  els.galleryGrid.classList.toggle('gallery-grid--models', galleryCategory === 'Modelli 3D');

  if (galleryCategory === 'Modelli 3D') {
    PROCEDURAL_MODELS.forEach((model, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'gallery-card gallery-card--3d';

      const media = document.createElement('div');
      media.className = 'gallery-card-media gallery-card-media--3d';
      const img = document.createElement('img');
      img.src = `${BASE_URL}previews_3d/${model.id}.webp`;
      img.alt = model.title;
      img.loading = 'eager';
      img.decoding = 'async';
      img.onerror = () => {
        ensureModelPreviews().then(() => {
          const fallback = getModelPreviewUrl(model.id);
          if (fallback) img.src = fallback;
        });
      };
      media.appendChild(img);

      const info = document.createElement('div');
      info.className = 'gallery-card-info';
      const cat = document.createElement('div');
      cat.className = 'gallery-card-cat';
      cat.textContent = shortSectionName(model.category);
      const name = document.createElement('div');
      name.className = 'gallery-card-name';
      name.textContent = model.title;
      const sub = document.createElement('div');
      sub.className = 'gallery-card-sub';
      sub.textContent = model.subtitle || '';
      info.append(cat, name, sub);

      card.append(media, info);
      card.addEventListener('click', () => {
        closeSheets();
        stage3d.open(PROCEDURAL_MODELS, idx);
      });
      els.galleryGrid.appendChild(card);
    });
    return;
  }

  // Secondary reference tab: original KeyShot PSD cutouts opened cleanly in 600% zoom inspector
  const renders = manifest.renders || [];
  renders.forEach((r, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'gallery-card';

    const media = document.createElement('div');
    media.className = 'gallery-card-media';
    const img = document.createElement('img');
    img.src = `${BASE_URL}${r.file}`;
    img.alt = r.label;
    img.loading = 'lazy';
    media.appendChild(img);

    const info = document.createElement('div');
    info.className = 'gallery-card-info';
    const cat = document.createElement('div');
    cat.className = 'gallery-card-cat';
    cat.textContent = shortSectionName(r.category);
    const name = document.createElement('div');
    name.className = 'gallery-card-name';
    name.textContent = r.label;
    info.append(cat, name);

    card.append(media, info);
    card.addEventListener('click', () => {
      closeSheets();
      cadInspector.open(
        renders.map((it) => ({
          title: it.label,
          section: it.category,
          page_number: it.pages?.[0] || '—',
          file: it.file,
          width: it.width || 1400,
          height: it.height || 1400,
          dpi: 300,
          scale_pct: 100,
          isPage: true,
        })),
        idx
      );
    });
    els.galleryGrid.appendChild(card);
  });
}

function openSheet(sheet, trigger) {
  const alreadyOpen = !sheet.hidden;
  closeSheets();
  if (alreadyOpen) return;
  toggleSectionRibbon(false);
  els.sheetBackdrop.hidden = false;
  sheet.hidden = false;
  trigger?.setAttribute('aria-expanded', 'true');
  if (sheet === els.gridDrawer) {
    const active = els.gridContent.querySelector('.is-active');
    active?.scrollIntoView({ block: 'center' });
  }
  if (sheet === els.tocDrawer) {
    const active = els.tocContent.querySelector('.is-active');
    active?.scrollIntoView({ block: 'center' });
  }
}

function closeSheets() {
  els.sheetBackdrop.hidden = true;
  els.tocDrawer.hidden = true;
  els.gridDrawer.hidden = true;
  els.cadListDrawer.hidden = true;
  els.galleryDrawer.hidden = true;
  els.bnavToc.setAttribute('aria-expanded', 'false');
  els.bnavGrid.setAttribute('aria-expanded', 'false');
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function bindEvents() {
  els.btnHome.addEventListener('click', () => {
    closeSheets();
    toggleSectionRibbon(false);
    goToPage(1);
  });

  els.navPrev.addEventListener('click', () => pageFlip?.flipPrev());
  els.dockPrev.addEventListener('click', () => pageFlip?.flipPrev());
  els.navNext.addEventListener('click', () => pageFlip?.flipNext());
  els.dockNext.addEventListener('click', () => pageFlip?.flipNext());
  els.btnFullscreen.addEventListener('click', toggleFullscreen);

  // Mobile: tap anywhere on the current page to advance cleanly to the next page (without breaking swipes)
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartAt = 0;
  let touchMoved = false;
  els.bookFrame.addEventListener(
    'touchstart',
    (e) => {
      if (!isMobile || e.touches.length !== 1) return;
      const t = e.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchStartAt = Date.now();
      touchMoved = false;
    },
    { passive: true }
  );
  els.bookFrame.addEventListener(
    'touchmove',
    (e) => {
      if (!isMobile || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY) > 12) {
        touchMoved = true;
      }
    },
    { passive: true }
  );
  els.bookFrame.addEventListener(
    'touchend',
    () => {
      if (!isMobile || !pageFlip || touchMoved) return;
      const dt = Date.now() - touchStartAt;
      if (dt > 360) return;
      const pageBefore = currentIndex;
      const total = manifest?.page_count || 0;
      if (pageBefore >= total - 1) return;
      // Wait briefly so we never double-flip if StPageFlip already reacted to the same tap
      setTimeout(() => {
        if (currentIndex === pageBefore && pageFlip.getState() === 'read') {
          pageFlip.flipNext();
        }
      }, 65);
    },
    { passive: true }
  );

  // Bottom Navigation Menu
  els.bnavToc.addEventListener('click', () => openSheet(els.tocDrawer, els.bnavToc));
  els.bnavGrid.addEventListener('click', () => openSheet(els.gridDrawer, els.bnavGrid));
  els.bnavSections.addEventListener('click', () => {
    closeSheets();
    toggleSectionRibbon();
  });

  els.bnavCad.addEventListener('click', () => {
    toggleSectionRibbon(false);
    if (activeSpreadDrawings.length > 0) {
      closeSheets();
      cadInspector.open(activeSpreadDrawings, 0);
    } else {
      openSheet(els.cadListDrawer, els.bnavCad);
    }
  });

  els.bnav3d.addEventListener('click', () => {
    toggleSectionRibbon(false);
    if (activeSpreadRenders.length > 0) {
      closeSheets();
      stage3d.open(PROCEDURAL_MODELS, activeSpreadRenders[0].id);
    } else {
      openSheet(els.galleryDrawer, els.bnav3d);
    }
  });

  // Contextual spread pills
  const openCurrentPagesZoom = () => {
    const vis = getVisiblePageIndices(currentIndex);
    const items = vis.map((i) => manifest.pages[i]).filter(Boolean).map((p) => ({
      title: `Pag. ${pad2(p.page_number)} — ${p.label}`,
      section: p.section,
      page_number: p.page_number,
      file: p.image,
      width: manifest.page_size?.width || 1654,
      height: manifest.page_size?.height || 2339,
      dpi: 200,
      scale_pct: 100,
      isPage: true,
    }));
    if (items.length > 0) cadInspector.open(items, 0);
  };
  els.btnZoomPage.addEventListener('click', openCurrentPagesZoom);
  els.btnOpenCad.addEventListener('click', () => {
    if (activeSpreadDrawings.length > 0) cadInspector.open(activeSpreadDrawings, 0);
  });
  els.btnOpen3d.addEventListener('click', () => {
    const firstPage = manifest.pages[currentIndex]?.page_number || 18;
    const m = activeSpreadRenders[0] || getModelForPage(firstPage);
    stage3d.open(PROCEDURAL_MODELS, m.id);
  });

  // Close buttons & backdrop
  els.sheetBackdrop.addEventListener('click', closeSheets);
  document.querySelectorAll('[data-close-sheets]').forEach((btn) => {
    btn.addEventListener('click', closeSheets);
  });

  // Search filters
  els.tocSearch.addEventListener('input', (e) => buildTOC(e.target.value));
  els.cadSearch.addEventListener('input', (e) => buildCadDirectory(e.target.value));

  // Scrub slider with mobile-friendly tooltip
  const updateTooltip = (val) => {
    const p = manifest.pages[val - 1];
    const pct = ((val - 1) / Math.max(1, manifest.page_count - 1)) * 100;
    const clampedPct = Math.max(12, Math.min(88, pct));
    els.tooltip.style.left = `${clampedPct}%`;
    els.tooltip.textContent = p ? `p.${pad2(p.page_number)} · ${p.label}` : `Pag. ${val}`;
  };

  const startScrub = () => els.scrubberWrap.classList.add('is-scrubbing');
  const endScrub = () => els.scrubberWrap.classList.remove('is-scrubbing');

  els.slider.addEventListener('pointerdown', startScrub);
  els.slider.addEventListener('pointerup', endScrub);
  els.slider.addEventListener('pointercancel', endScrub);
  els.slider.addEventListener('touchstart', startScrub, { passive: true });
  els.slider.addEventListener('touchend', endScrub, { passive: true });

  els.slider.addEventListener('input', () => {
    updateTooltip(Number(els.slider.value));
  });
  els.slider.addEventListener('change', () => {
    endScrub();
    goToPage(Number(els.slider.value));
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') {
      if (e.key === 'Escape') closeSheets();
      return;
    }

    if (e.key === 'Escape') {
      if (cadInspector.isOpen()) cadInspector.close();
      else if (stage3d.isOpen()) stage3d.close();
      else if (ribbonOpen) toggleSectionRibbon(false);
      else closeSheets();
      return;
    }

    if (cadInspector.isOpen()) {
      if (e.key === 'ArrowRight') cadInspector.next();
      else if (e.key === 'ArrowLeft') cadInspector.prev();
      else if (e.key.toLowerCase() === 'b') cadInspector.toggleBlueprint();
      else if (e.key === '0') cadInspector.resetView();
      return;
    }

    if (stage3d.isOpen()) {
      if (e.key === 'ArrowRight') stage3d.next();
      else if (e.key === 'ArrowLeft') stage3d.prev();
      return;
    }

    if (e.key === 'ArrowRight') pageFlip?.flipNext();
    else if (e.key === 'ArrowLeft') pageFlip?.flipPrev();
    else if (e.key === 'Home') goToPage(1);
    else if (e.key === 'End') goToPage(manifest.page_count);
    else if (e.key.toLowerCase() === 'f') toggleFullscreen();
    else if (e.key.toLowerCase() === 'z') openCurrentPagesZoom();
  });

  // Responsive rebuild on resize / orientation change
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!manifest) return;
      initFlipbook(currentIndex);
    }, 200);
  });
}

async function boot() {
  try {
    const res = await fetch(`${BASE_URL}catalog_manifest.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    manifest = await res.json();
    renderById = new Map((manifest.renders || []).map((r) => [r.id, r]));

    allDrawings = [];
    manifest.pages.forEach((p) => {
      (p.drawings || []).forEach((d) => {
        allDrawings.push({ ...d, page_number: p.page_number, section: p.section });
      });
    });

    buildSectionRibbonAndTicks();
    buildTOC();
    buildPageGrid();
    buildCadDirectory();
    buildGallery();
    initFlipbook(0);
    bindEvents();

    setTimeout(() => {
      els.loader.classList.add('is-hidden');
    }, 220);
  } catch (err) {
    console.error('Impossibile caricare il catalogo:', err);
    els.loader.querySelector('.loader-text').textContent = 'ERRORE CARICAMENTO MANIFEST';
  }
}

boot();
