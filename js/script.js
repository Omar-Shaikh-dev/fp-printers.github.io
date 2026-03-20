/**
 * Freedom Printers - Enterprise Corporate Website JS v2.0
 * Premium UI/UX | Robust Interactions | Optimized Performance
 */

class FreedomPrintersApp {
  constructor() {
    this.products = [];
    this.clients = [];
    this._productMap = new Map();
    this.currentCarouselIndex = 0;
    this.totalCarouselCards = 0;
    this.autoRotateInterval = null;
    this.init();
  }

  async init() {
    try {
      await this.loadData();
      this.setupNavigation();
      this.setupScrollAnimations();
      this.setupModals();
      this.setupFAQ();
      this.renderPageContent();

      this.setupWhatsAppGlobal();
    } catch (error) {
      console.error('App init failed:', error);
    }
  }

  // ===== DATA LOADING =====
  async loadData() {
    try {
      const [pRes, cRes] = await Promise.all([
        fetch('data/products.json'),
        fetch('data/clients.json')
      ]);

      if (!pRes.ok || !cRes.ok) throw new Error('Data fetch failed');

      const pData = await pRes.json();
      const cData = await cRes.json();

      this.products = pData.categories || [];
      this.clients = cData.clients || [];
      this._buildProductMap();
    } catch (e) {
      console.warn('Using offline fallback mode');
      this.showFallbackUI();
    }
  }

  _buildProductMap() {
    this._productMap.clear();
    this.products.forEach(cat => {
      (cat.products || []).forEach(p => this._productMap.set(p.id, p));
    });
  }

  showFallbackUI() {
    const carousel = document.getElementById('featured-carousel');
    if (carousel) {
      carousel.innerHTML = `
        <div class="text-center reveal" style="padding:64px; color:var(--text-3);">
          <i class="fas fa-wifi-slash" style="font-size:3rem; margin-bottom:20px; color:var(--brand-coral);"></i>
          <h3>High-End Catalog Unavailable Offline</h3>
          <p>Please run via a local server to view the full enterprise experience.</p>
        </div>`;
    }
  }

  // ===== NAVIGATION =====
  setupNavigation() {
    const nav = document.querySelector('.navbar');
    const menu = document.querySelector('.nav-menu');
    const btn = document.querySelector('.mobile-menu-btn');

    window.addEventListener('scroll', () => {
      nav?.classList.toggle('scrolled', window.scrollY > 50);
    }, { passive: true });

    btn?.addEventListener('click', (e) => {
      e.stopPropagation();
      menu?.classList.toggle('active');
    });

    document.querySelectorAll('.nav-link').forEach(l => {
      l.addEventListener('click', () => menu?.classList.remove('active'));
    });

    document.addEventListener('click', (e) => {
      if (menu?.classList.contains('active') && !menu.contains(e.target) && !btn?.contains(e.target)) {
        menu.classList.remove('active');
      }
    });
  }

  // ===== SCROLL ANIMATIONS =====
  setupScrollAnimations() {
    if (!('IntersectionObserver' in window)) return;

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          
          // Stagger children if it's a grid
          if (entry.target.classList.contains('grid') || entry.target.classList.contains('product-grid')) {
            const children = entry.target.querySelectorAll('.reveal, .product-item, .client-card');
            children.forEach((child, i) => {
              setTimeout(() => child.classList.add('active'), i * 120);
            });
          }
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.reveal, .section-header, .grid, .product-grid, .hero-content > *, .hero-visual').forEach(el => obs.observe(el));
  }

  // ===== RENDERERS =====
  renderPageContent() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    if (page === 'index.html' || page === '') {
      this.renderHeroCarousel();
      this.renderClientsShowcase();
    } else if (page === 'client.html') {
      this.renderFullClients();
    }
  }

  renderHeroCarousel() {
    const container = document.getElementById('featured-carousel');
    if (!container) return;

    const featured = [];
    this.products.forEach(c => c.products.forEach(p => p.featured && featured.push(p)));
    const items = featured.slice(0, 5);
    
    if (items.length === 0) return;

    this.totalCarouselCards = items.length;
    container.innerHTML = items.map((p, i) => `
      <div class="carousel-card ${this._getCarouselClass(i)}" data-index="${i}">
        <div class="carousel-card-image">
          <img src="images/products/${this._esc(p.image)}" alt="${this._esc(p.name)}" onerror="this.src='images/general/placeholder-product.jpg'">
        </div>
        <div class="carousel-card-content">
          <div class="carousel-card-badge">HOT DEAL</div>
          <div class="carousel-card-category">${this._esc(p.category || 'Premium')}</div>
          <h3 class="carousel-card-title">${this._esc(p.name)}</h3>
          <div class="carousel-card-rating">
            <div class="carousel-card-stars">${this._stars(p.rating || 5)}</div>
            <span>(5.0)</span>
          </div>
          <div class="carousel-card-price">
            <span class="carousel-card-current-price">AED ${this._esc(String(p.price || 99))}</span>
          </div>
          <div class="carousel-card-actions">
            <button class="carousel-card-btn carousel-card-btn-primary" onclick="app.openProductModal('${this._esc(p.id)}')">Quick View</button>
            <button class="carousel-card-btn carousel-card-btn-icon" onclick="app.openProductModal('${this._esc(p.id)}')"><i class="fas fa-eye"></i></button>
          </div>
        </div>
      </div>
    `).join('');

    this.setupCarouselControls();
    this.setupScrollAnimations();
  }

  _getCarouselClass(i) {
    const classes = ['active', 'next', 'far-next', 'far-prev', 'prev'];
    return classes[i] || 'hidden';
  }

  setupCarouselControls() {
    const prev = document.getElementById('carousel-prev');
    const next = document.getElementById('carousel-next');
    const dots = document.getElementById('carousel-dots');

    prev?.addEventListener('click', () => this.rotateCarousel(-1));
    next?.addEventListener('click', () => this.rotateCarousel(1));

    if (dots) {
      dots.innerHTML = Array.from({length: this.totalCarouselCards}, (_, i) => 
        `<div class="carousel-dot ${i === 0 ? 'active' : ''}" onclick="app.jumpToCarousel(${i})"></div>`
      ).join('');
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') this.rotateCarousel(-1);
      if (e.key === 'ArrowRight') this.rotateCarousel(1);
    });

    this.startAutoRotate();
  }

  rotateCarousel(dir) {
    if (this.totalCarouselCards === 0) return;
    this.currentCarouselIndex = (this.currentCarouselIndex + dir + this.totalCarouselCards) % this.totalCarouselCards;
    this._updateCarouselUI();
    this._resetTimer();
  }

  jumpToCarousel(idx) {
    this.currentCarouselIndex = idx;
    this._updateCarouselUI();
    this._resetTimer();
  }

  _updateCarouselUI() {
    const cards = document.querySelectorAll('.carousel-card');
    cards.forEach((c, i) => {
      const relIdx = (i - this.currentCarouselIndex + this.totalCarouselCards) % this.totalCarouselCards;
      c.className = `carousel-card ${this._getCarouselClass(relIdx)}`;
    });
    document.querySelectorAll('.carousel-dot').forEach((d, i) => {
      d.classList.toggle('active', i === this.currentCarouselIndex);
    });
  }

  startAutoRotate() {
    if (this.autoRotateInterval) return;
    this.autoRotateInterval = setInterval(() => this.rotateCarousel(1), 5000);
  }

  _resetTimer() {
    clearInterval(this.autoRotateInterval);
    this.autoRotateInterval = null;
    this.startAutoRotate();
  }

  // ===== MODAL SYSTEM =====
  setupModals() {
    const closeBtns = document.querySelectorAll('.modal-close');
    closeBtns.forEach(btn => {
      btn.addEventListener('click', () => this.closeAllModals());
    });

    document.querySelectorAll('.modal').forEach(m => {
      m.addEventListener('click', (e) => {
        if (e.target === m) this.closeAllModals();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAllModals();
    });
  }

  openProductModal(id) {
    const p = this._productMap.get(id);
    if (!p) return;

    const modal = document.getElementById('product-modal');
    const body = modal?.querySelector('.modal-body');
    if (!body) return;

    const specs = p.specifications || {};
    const specsHTML = Object.entries(specs).map(([k, v]) => `
      <li><strong>${this._esc(k)}</strong> <span>${this._esc(String(v))}</span></li>
    `).join('');

    body.innerHTML = `
      <div class="product-modal-content">
        <div class="product-modal-image">
          <img src="images/products/${this._esc(p.image)}" alt="${this._esc(p.name)}" onerror="this.src='images/general/placeholder-product.jpg'">
        </div>
        <div class="product-modal-info">
          <div class="product-sku">${this._esc(p.sku || 'SKU: FP-' + p.id)}</div>
          <h2>${this._esc(p.name)}</h2>
          <p class="product-description">${this._esc(p.description || '')}</p>
          
          <ul class="specifications-list">
            ${specsHTML}
          </ul>

          <div class="mb-2">
            <h4>Available Branding</h4>
            <div class="hero-tags" style="margin-top:10px;">
              ${(p.printing_options || ['Laser Engraving', 'Screen Print']).map(o => `<span class="option-tag">${this._esc(o)}</span>`).join('')}
            </div>
          </div>

          <div class="modal-actions">
            <button class="btn btn-primary" onclick="app.whatsappInquiry('${this._esc(p.name)}')">
              <i class="fab fa-whatsapp"></i> Order Inquiry
            </button>
            <button class="btn btn-outline" onclick="app.closeAllModals()">Close</button>
          </div>
        </div>
      </div>
    `;

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  closeAllModals() {
    document.querySelectorAll('.modal').forEach(m => m.classList.remove('show'));
    document.body.style.overflow = '';
  }

  // ===== CLIENTS =====
  renderClientsShowcase() {
    const container = document.getElementById('clients-showcase');
    if (!container) return;
    const items = this.clients.slice(0, 12);
    container.innerHTML = items.map(c => `
      <div class="client-card reveal">
        <img src="images/clients/${this._esc(c.logo)}" alt="${this._esc(c.name)}" class="client-logo" onerror="this.src='images/general/placeholder-logo.png'">
        <div class="client-name">${this._esc(c.name)}</div>
        <div class="client-industry">${this._esc(c.industry)}</div>
      </div>
    `).join('');
    this.setupScrollAnimations();
  }

  renderFullClients() {
    const container = document.getElementById('clients-grid');
    if (!container) return;
    container.innerHTML = this.clients.map(c => `
      <div class="client-card reveal" data-industry="${this._esc(c.industry.toLowerCase())}">
        <img src="images/clients/${this._esc(c.logo)}" alt="${this._esc(c.name)}" class="client-logo" onerror="this.src='images/general/placeholder-logo.png'">
        <div class="client-name">${this._esc(c.name)}</div>
        <div class="client-industry">${this._esc(c.industry)}</div>
      </div>
    `).join('');
    this.setupScrollAnimations();
  }

  setupFAQ() {
    document.addEventListener('click', (e) => {
      const q = e.target.closest('.faq-question');
      if (!q) return;
      const item = q.parentElement;
      const isActive = item.classList.contains('active');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
      if (!isActive) item.classList.add('active');
    });
  }

  // ===== WHATSAPP =====

  whatsappInquiry(product) {
    const msg = encodeURIComponent(`Hi Freedom Printers, I am interested in the ${product}. Please share pricing.`);
    window.open(`https://wa.me/971501234567?text=${msg}`, '_blank');
  }

  setupWhatsAppGlobal() {
    // Global WhatsApp float is already set in HTML
  }

  // ===== HELPERS =====
  _esc(s) {
    if (!s) return '';
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  _stars(r) {
    let s = '';
    for(let i=0; i<Math.floor(r); i++) s += '<i class="fas fa-star"></i>';
    if(r % 1 !== 0) s += '<i class="fas fa-star-half-alt"></i>';
    return s;
  }
}

// Global handle functions for HTML events
function handleContactForm(e) {
  e.preventDefault();
  const d = new FormData(e.target);
  const msg = `Quote Request:\nName: ${d.get('name')}\nEmail: ${d.get('email')}\nMessage: ${d.get('message')}`;
  window.open(`https://wa.me/971501234567?text=${encodeURIComponent(msg)}`, '_blank');
}

let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new FreedomPrintersApp();
  window.app = app; // Expose globally for HTML onclick
});