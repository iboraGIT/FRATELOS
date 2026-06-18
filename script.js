/* ============================================================
   DLC SHOWCASE GENERATOR — script.js
   ============================================================ */
'use strict';

// ============================================================
// STATE
// ============================================================
let state = {
  banner: {
    bgType: 'gradient',
    color: '#0d0d1a',
    gradA: '#0d0d1a',
    gradB: '#1a0030',
    imageDataUrl: null,
    height: 260,
  },
  title: {
    text: 'CYBERPUNK 2077',
    subtitle: 'Complete DLC Collection',
    size: 64,
    color: '#FFD700',
    font: "'Rajdhani', sans-serif",
    shadow: true,
    outline: false,
  },
  style: {
    primary: '#FFD700',
    secondary: '#00D4FF',
    posterBg: 'dark',
    bgColorA: '#0a0a0f',
    bgColorB: '#0d0020',
    mode: 'dark',
  },
  dlcs: [],
  nextId: 1,
};

const BG_PRESETS = {
  dark:  ['#08080f','#0d0020'],
  cyber: ['#120020','#001a30'],
  space: ['#080814','#001220'],
};

let sortable = null;

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  loadFromStorage();
  initParticles();
  bindControls();
  initDragDrop();
  renderPoster();
  setupAutoSave();

  // Add 2 demo DLCs if none saved
  if (state.dlcs.length === 0) {
    addDLC({ name: 'Phantom Liberty', price: '29,99 €', size: '23,16 Go', desc: 'Extension majeure avec un nouveau district et une histoire inédite.' });
    addDLC({ name: 'SAMURAI Pack', price: 'Gratuit', size: '92,72 Mo', desc: 'Pack cosmétique inclus avec le Season Pass.' });
    addDLC({ name: 'Trauma Team Pack', price: '9,99 €', size: '1,5 Go', desc: 'Nouvelles tenues et équipements de la Trauma Team.' });
  }
});

// ============================================================
// PARTICLES
// ============================================================
function initParticles() {
  const container = document.getElementById('bgParticles');
  const colors = ['#FFD70040','#00D4FF30','#8B5CF620','#FF2D7820'];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 4 + 1;
    const dur = Math.random() * 20 + 15;
    const delay = Math.random() * 20;
    const left = Math.random() * 100;
    p.style.cssText = `
      width: ${size}px; height: ${size}px;
      left: ${left}%;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      animation-duration: ${dur}s;
      animation-delay: -${delay}s;
    `;
    container.appendChild(p);
  }
}

// ============================================================
// BIND CONTROLS
// ============================================================
function bindControls() {
  // Banner
  bind('bannerBgType', 'change', v => {
    state.banner.bgType = v;
    document.getElementById('bannerColorWrap').classList.toggle('hidden', v !== 'color');
    document.getElementById('bannerGradWrap').classList.toggle('hidden', v !== 'gradient');
    renderBanner();
  });
  bind('bannerColor', 'input', v => { state.banner.color = v; renderBanner(); });
  bind('gradA', 'input', v => { state.banner.gradA = v; renderBanner(); });
  bind('gradB', 'input', v => { state.banner.gradB = v; renderBanner(); });
  bind('bannerHeight', 'input', v => {
    state.banner.height = parseInt(v);
    document.getElementById('bannerHeightVal').textContent = v + 'px';
    renderBanner();
  });

  // File drops
  setupFileDrop('dropBanner', 'fileBanner', dataUrl => {
    state.banner.imageDataUrl = dataUrl;
    state.banner.bgType = 'image';
    document.getElementById('bannerBgType').value = 'image';
    renderBanner();
  });
  setupFileDrop('dropRef', 'fileRef', dataUrl => {
    const wrap = document.getElementById('refPreview');
    wrap.innerHTML = `<img src="${dataUrl}" alt="Référence" />`;
    wrap.classList.remove('hidden');
    showToast('Image de référence importée');
  });

  // Title
  bind('gameTitle', 'input', v => { state.title.text = v; renderTitle(); });
  bind('gameSubtitle', 'input', v => { state.title.subtitle = v; renderTitle(); });
  bind('titleSize', 'input', v => { state.title.size = parseInt(v); renderTitle(); });
  bind('titleColor', 'input', v => { state.title.color = v; renderTitle(); });
  bind('titleFont', 'change', v => { state.title.font = v; renderTitle(); });
  bindCheck('titleShadow', v => { state.title.shadow = v; renderTitle(); });
  bindCheck('titleOutline', v => { state.title.outline = v; renderTitle(); });

  // Style
  bind('colorPrimary', 'input', v => { state.style.primary = v; applyGlobalStyle(); });
  bind('colorSecondary', 'input', v => { state.style.secondary = v; applyGlobalStyle(); });
  bind('posterBg', 'change', v => {
    state.style.posterBg = v;
    document.getElementById('posterBgColorWrap').classList.toggle('hidden', v !== 'custom');
    renderPosterBg();
  });
  bind('bgColorA', 'input', v => { state.style.bgColorA = v; renderPosterBg(); });
  bind('bgColorB', 'input', v => { state.style.bgColorB = v; renderPosterBg(); });

  // Mode toggles
  document.getElementById('modeDark').addEventListener('click', () => setMode('dark'));
  document.getElementById('modeLight').addEventListener('click', () => setMode('light'));

  // Add DLC
  document.getElementById('btnAddDLC').addEventListener('click', () => addDLC());

  // Render button
  document.getElementById('btnRender').addEventListener('click', renderFinal);

  // Save / Reset
  document.getElementById('btnSave').addEventListener('click', () => { saveToStorage(); showToast('💾 Sauvegarde effectuée'); });
  document.getElementById('btnReset').addEventListener('click', () => {
    if (confirm('Réinitialiser tout le projet ?')) {
      localStorage.removeItem('dlcShowcaseState');
      location.reload();
    }
  });

  // Init BG type UI
  const currentType = state.banner.bgType;
  document.getElementById('bannerColorWrap').classList.toggle('hidden', currentType !== 'color');
  document.getElementById('bannerGradWrap').classList.toggle('hidden', currentType !== 'gradient');
}

function bind(id, evt, cb) {
  const el = document.getElementById(id);
  if (!el) return;
  el.value = getNestedValue(id);
  el.addEventListener(evt, e => cb(e.target.value));
}

function bindCheck(id, cb) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('change', e => cb(e.target.checked));
}

function getNestedValue(id) {
  const map = {
    bannerBgType: state.banner.bgType,
    bannerColor: state.banner.color,
    gradA: state.banner.gradA,
    gradB: state.banner.gradB,
    bannerHeight: state.banner.height,
    gameTitle: state.title.text,
    gameSubtitle: state.title.subtitle,
    titleSize: state.title.size,
    titleColor: state.title.color,
    titleFont: state.title.font,
    colorPrimary: state.style.primary,
    colorSecondary: state.style.secondary,
    posterBg: state.style.posterBg,
    bgColorA: state.style.bgColorA,
    bgColorB: state.style.bgColorB,
  };
  return map[id] !== undefined ? map[id] : '';
}

// ============================================================
// FILE DROP
// ============================================================
function setupFileDrop(dropId, inputId, onLoad) {
  const drop = document.getElementById(dropId);
  const input = document.getElementById(inputId);
  if (!drop || !input) return;

  drop.addEventListener('click', () => input.click());
  input.addEventListener('change', e => {
    if (e.target.files[0]) readFile(e.target.files[0], onLoad);
  });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.style.borderColor = 'var(--cyber-yellow)'; });
  drop.addEventListener('dragleave', () => { drop.style.borderColor = ''; });
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.style.borderColor = '';
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith('image/')) readFile(f, onLoad);
  });
}

function readFile(file, cb) {
  const reader = new FileReader();
  reader.onload = e => cb(e.target.result);
  reader.readAsDataURL(file);
}

// ============================================================
// RENDER: BANNER
// ============================================================
function renderBanner() {
  const banner = document.getElementById('posterBanner');
  const { bgType, color, gradA, gradB, imageDataUrl, height } = state.banner;

  banner.style.height = height + 'px';

  // Remove existing bg img
  let bgImg = banner.querySelector('img.banner-bg');
  if (bgImg) bgImg.remove();

  if (bgType === 'image' && imageDataUrl) {
    const img = document.createElement('img');
    img.className = 'banner-bg';
    img.src = imageDataUrl;
    banner.insertBefore(img, banner.firstChild);
    banner.style.background = '';
  } else if (bgType === 'color') {
    banner.style.background = color;
  } else {
    banner.style.background = `linear-gradient(135deg, ${gradA} 0%, ${gradB} 100%)`;
  }
}

// ============================================================
// RENDER: TITLE
// ============================================================
function renderTitle() {
  const titleEl = document.getElementById('posterTitle');
  const subEl = document.getElementById('posterSubtitle');
  const { text, subtitle, size, color, font, shadow, outline } = state.title;

  titleEl.textContent = text || 'TITRE DU JEU';
  titleEl.style.fontSize = size + 'px';
  titleEl.style.color = color;
  titleEl.style.fontFamily = font;

  let shadows = [];
  if (shadow) shadows.push(`0 0 40px ${color}80, 0 2px 20px rgba(0,0,0,0.8)`);
  if (outline) shadows.push(`-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000`);
  titleEl.style.textShadow = shadows.join(', ');
  titleEl.style.webkitTextStroke = outline ? `1px rgba(0,0,0,0.6)` : '';

  subEl.textContent = subtitle;
  subEl.style.display = subtitle ? '' : 'none';
}

// ============================================================
// RENDER: POSTER BACKGROUND
// ============================================================
function renderPosterBg() {
  const poster = document.getElementById('poster');
  const { posterBg, bgColorA, bgColorB } = state.style;
  if (posterBg === 'custom') {
    poster.style.background = `linear-gradient(160deg, ${bgColorA} 0%, ${bgColorB} 50%, ${bgColorA} 100%)`;
  } else {
    const [a, b] = BG_PRESETS[posterBg] || BG_PRESETS.dark;
    poster.style.background = `linear-gradient(160deg, ${a} 0%, ${b} 50%, ${a} 100%)`;
  }
}

// ============================================================
// GLOBAL STYLE (CSS vars)
// ============================================================
function applyGlobalStyle() {
  const root = document.querySelector('.poster');
  root.style.setProperty('--primary', state.style.primary);
  root.style.setProperty('--secondary', state.style.secondary);
  // Update stat values colors
  document.querySelectorAll('.stat-val').forEach(el => el.style.color = state.style.primary);
  document.querySelectorAll('.dlc-card-price').forEach(el => {
    el.style.color = state.style.primary;
    el.style.borderColor = state.style.primary + '40';
    el.style.background = state.style.primary + '14';
  });
}

function setMode(mode) {
  state.style.mode = mode;
  const poster = document.getElementById('poster');
  poster.classList.toggle('light-mode', mode === 'light');
  document.getElementById('modeDark').classList.toggle('active', mode === 'dark');
  document.getElementById('modeLight').classList.toggle('active', mode === 'light');
}

// ============================================================
// DLC MANAGEMENT
// ============================================================
function addDLC(data = {}) {
  const id = 'dlc_' + state.nextId++;
  const dlc = {
    id,
    name: data.name || '',
    price: data.price || '',
    size: data.size || '',
    desc: data.desc || '',
    imageDataUrl: data.imageDataUrl || null,
  };
  state.dlcs.push(dlc);
  createDLCForm(dlc);
  createDLCCard(dlc);
  updateStats();
  return dlc;
}

function removeDLC(id) {
  state.dlcs = state.dlcs.filter(d => d.id !== id);
  document.querySelector(`.dlc-form-item[data-id="${id}"]`)?.remove();
  document.querySelector(`.dlc-card[data-id="${id}"]`)?.remove();
  updateStats();
}

function duplicateDLC(id) {
  const orig = state.dlcs.find(d => d.id === id);
  if (!orig) return;
  addDLC({ ...orig });
}

function updateDLC(id, field, value) {
  const dlc = state.dlcs.find(d => d.id === id);
  if (!dlc) return;
  dlc[field] = value;
  updateDLCCard(id);
  updateStats();
  // Update form header preview
  const form = document.querySelector(`.dlc-form-item[data-id="${id}"]`);
  if (form) {
    form.querySelector('.dlc-form-name-preview').textContent = dlc.name || 'DLC sans titre';
  }
}

// ============================================================
// DLC FORM
// ============================================================
function createDLCForm(dlc) {
  const tpl = document.getElementById('dlcFormTpl');
  const clone = tpl.content.cloneNode(true);
  const item = clone.querySelector('.dlc-form-item');
  item.dataset.id = dlc.id;
  item.querySelector('.dlc-form-name-preview').textContent = dlc.name || 'DLC sans titre';

  const nameInput = item.querySelector('.dlc-name');
  const priceInput = item.querySelector('.dlc-price');
  const sizeInput = item.querySelector('.dlc-size');
  const descInput = item.querySelector('.dlc-desc');

  nameInput.value = dlc.name;
  priceInput.value = dlc.price;
  sizeInput.value = dlc.size;
  descInput.value = dlc.desc;

  nameInput.addEventListener('input', e => updateDLC(dlc.id, 'name', e.target.value));
  priceInput.addEventListener('input', e => updateDLC(dlc.id, 'price', e.target.value));
  sizeInput.addEventListener('input', e => updateDLC(dlc.id, 'size', e.target.value));
  descInput.addEventListener('input', e => updateDLC(dlc.id, 'desc', e.target.value));

  item.querySelector('.dlc-btn-del').addEventListener('click', () => removeDLC(dlc.id));
  item.querySelector('.dlc-btn-dup').addEventListener('click', () => duplicateDLC(dlc.id));

  // Image
  const drop = item.querySelector('.dlc-img-drop');
  const fileInput = item.querySelector('.dlc-file-input');
  const thumb = item.querySelector('.dlc-img-thumb');

  drop.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) {
      readFile(e.target.files[0], url => {
        updateDLC(dlc.id, 'imageDataUrl', url);
        thumb.innerHTML = `<img src="${url}" alt="" />`;
        thumb.classList.remove('hidden');
        drop.classList.add('hidden');
      });
    }
  });
  drop.addEventListener('dragover', e => e.preventDefault());
  drop.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith('image/')) {
      readFile(f, url => {
        updateDLC(dlc.id, 'imageDataUrl', url);
        thumb.innerHTML = `<img src="${url}" alt="" />`;
        thumb.classList.remove('hidden');
        drop.classList.add('hidden');
      });
    }
  });

  if (dlc.imageDataUrl) {
    thumb.innerHTML = `<img src="${dlc.imageDataUrl}" alt="" />`;
    thumb.classList.remove('hidden');
    drop.classList.add('hidden');
  }

  document.getElementById('dlcList').appendChild(clone);
}

// ============================================================
// DLC CARD
// ============================================================
function createDLCCard(dlc) {
  const tpl = document.getElementById('dlcCardTpl');
  const clone = tpl.content.cloneNode(true);
  const card = clone.querySelector('.dlc-card');
  card.dataset.id = dlc.id;

  card.querySelector('.dlc-card-name').textContent = dlc.name || 'DLC sans titre';
  card.querySelector('.dlc-card-price').textContent = dlc.price || '—';
  card.querySelector('.dlc-card-size').textContent = dlc.size || '';
  card.querySelector('.dlc-card-desc').textContent = dlc.desc || '';

  if (dlc.imageDataUrl) {
    const imgWrap = card.querySelector('.dlc-card-img');
    imgWrap.querySelector('.dlc-card-img-placeholder').remove();
    const img = document.createElement('img');
    img.src = dlc.imageDataUrl;
    imgWrap.appendChild(img);
  }

  document.getElementById('posterDLCs').appendChild(clone);
}

function updateDLCCard(id) {
  const dlc = state.dlcs.find(d => d.id === id);
  if (!dlc) return;
  const card = document.querySelector(`.dlc-card[data-id="${id}"]`);
  if (!card) return;

  card.querySelector('.dlc-card-name').textContent = dlc.name || 'DLC sans titre';
  card.querySelector('.dlc-card-price').textContent = dlc.price || '—';
  card.querySelector('.dlc-card-size').textContent = dlc.size || '';
  card.querySelector('.dlc-card-desc').textContent = dlc.desc || '';

  const imgWrap = card.querySelector('.dlc-card-img');
  const existing = imgWrap.querySelector('img');
  if (dlc.imageDataUrl) {
    if (existing) {
      existing.src = dlc.imageDataUrl;
    } else {
      imgWrap.querySelector('.dlc-card-img-placeholder')?.remove();
      const img = document.createElement('img');
      img.src = dlc.imageDataUrl;
      imgWrap.appendChild(img);
    }
  }

  // Update price styling
  applyGlobalStyle();
}

// ============================================================
// STATS
// ============================================================
function updateStats() {
  const count = state.dlcs.length;
  let totalSize = 0;
  let totalPrice = 0;

  state.dlcs.forEach(d => {
    // Parse size
    const sizeMatch = d.size.replace(',', '.').match(/([\d.]+)\s*(go|mo|gb|mb)/i);
    if (sizeMatch) {
      const val = parseFloat(sizeMatch[1]);
      const unit = sizeMatch[2].toLowerCase();
      totalSize += (unit === 'mo' || unit === 'mb') ? val / 1024 : val;
    }

    // Parse price
    const priceStr = d.price.replace(',', '.').replace(/[^\d.]/g, '');
    const priceVal = parseFloat(priceStr);
    if (!isNaN(priceVal)) totalPrice += priceVal;
  });

  document.getElementById('statCount').textContent = count;
  document.getElementById('statSize').textContent =
    totalSize > 0 ? (totalSize < 1 ? (totalSize * 1024).toFixed(0) + ' Mo' : totalSize.toFixed(2) + ' Go') : '0 Go';
  document.getElementById('statPrice').textContent =
    totalPrice > 0 ? totalPrice.toFixed(2).replace('.', ',') + ' €' : '0,00 €';
}

// ============================================================
// DRAG & DROP SORT
// ============================================================
function initDragDrop() {
  sortable = new Sortable(document.getElementById('dlcList'), {
    animation: 180,
    handle: '.dlc-drag-handle',
    ghostClass: 'sortable-ghost',
    chosenClass: 'sortable-chosen',
    dragClass: 'sortable-drag',
    onEnd: evt => {
      const fromIdx = evt.oldIndex;
      const toIdx = evt.newIndex;
      const moved = state.dlcs.splice(fromIdx, 1)[0];
      state.dlcs.splice(toIdx, 0, moved);
      rebuildPosterDLCs();
    },
  });
}

function rebuildPosterDLCs() {
  const grid = document.getElementById('posterDLCs');
  grid.innerHTML = '';
  state.dlcs.forEach(dlc => createDLCCard(dlc));
  applyGlobalStyle();
}

// ============================================================
// FULL RENDER
// ============================================================
function renderPoster() {
  renderBanner();
  renderTitle();
  renderPosterBg();
  applyGlobalStyle();
  setMode(state.style.mode);
  // Restore form controls
  document.getElementById('bannerBgType').value = state.banner.bgType;
  document.getElementById('bannerHeight').value = state.banner.height;
  document.getElementById('bannerHeightVal').textContent = state.banner.height + 'px';
  document.getElementById('bannerColorWrap').classList.toggle('hidden', state.banner.bgType !== 'color');
  document.getElementById('bannerGradWrap').classList.toggle('hidden', state.banner.bgType !== 'gradient');
  document.getElementById('posterBgColorWrap').classList.toggle('hidden', state.style.posterBg !== 'custom');
  document.getElementById('posterBg').value = state.style.posterBg;
  document.getElementById('titleShadow').checked = state.title.shadow;
  document.getElementById('titleOutline').checked = state.title.outline;
  document.getElementById('titleFont').value = state.title.font;
  // Rebuild DLC cards from state
  document.getElementById('posterDLCs').innerHTML = '';
  document.getElementById('dlcList').innerHTML = '';
  state.dlcs.forEach(dlc => { createDLCForm(dlc); createDLCCard(dlc); });
  updateStats();
  applyGlobalStyle();
}

// ============================================================
// RENDER FINAL (PNG)
// ============================================================
async function renderFinal() {
  const btn = document.getElementById('btnRender');
  btn.classList.add('loading');
  btn.textContent = '⏳ Génération...';

  // Show overlay
  const overlay = document.createElement('div');
  overlay.className = 'render-overlay';
  overlay.innerHTML = `
    <div class="render-spinner"></div>
    <div class="render-text">GÉNÉRATION EN COURS…</div>
  `;
  document.body.appendChild(overlay);

  // Small delay for UI update
  await new Promise(r => setTimeout(r, 100));

  try {
    const poster = document.getElementById('poster');
    const scale = 2; // 2x for HD

    const canvas = await html2canvas(poster, {
      scale: scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: null,
      logging: false,
      imageTimeout: 15000,
      width: poster.scrollWidth,
      height: poster.scrollHeight,
    });

    const link = document.createElement('a');
    const gameName = (state.title.text || 'jeu')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    link.download = `${gameName}-dlc-showcase.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();

    showToast('✅ Image téléchargée avec succès !');
  } catch (err) {
    console.error('Render error:', err);
    showToast('❌ Erreur lors du rendu. Réessayez.');
  } finally {
    overlay.remove();
    btn.classList.remove('loading');
    btn.textContent = '🎨 RENDU FINAL';
  }
}

// ============================================================
// TOAST
// ============================================================
function showToast(msg, duration = 3000) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), duration);
}

// ============================================================
// PERSISTENCE
// ============================================================
function saveToStorage() {
  try {
    // Don't save full image data URLs as they can be huge — save only metadata
    const saveable = {
      ...state,
      // Keep image data for banner and DLCs (they're user choices)
    };
    localStorage.setItem('dlcShowcaseState', JSON.stringify(saveable));
  } catch (e) {
    console.warn('Save failed (quota?)', e);
    // Try without images
    try {
      const stripped = {
        ...state,
        banner: { ...state.banner, imageDataUrl: null },
        dlcs: state.dlcs.map(d => ({ ...d, imageDataUrl: null })),
      };
      localStorage.setItem('dlcShowcaseState', JSON.stringify(stripped));
      showToast('⚠️ Sauvegardé sans images (quota dépassé)');
    } catch (e2) {
      showToast('❌ Impossible de sauvegarder');
    }
  }
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem('dlcShowcaseState');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.banner) state.banner = { ...state.banner, ...saved.banner };
    if (saved.title) state.title = { ...state.title, ...saved.title };
    if (saved.style) state.style = { ...state.style, ...saved.style };
    if (saved.dlcs && Array.isArray(saved.dlcs)) state.dlcs = saved.dlcs;
    if (saved.nextId) state.nextId = saved.nextId;
  } catch (e) {
    console.warn('Load failed', e);
  }
}

function setupAutoSave() {
  // Auto-save every 30s
  setInterval(() => saveToStorage(), 30000);
  // Save on unload
  window.addEventListener('beforeunload', () => saveToStorage());
}
