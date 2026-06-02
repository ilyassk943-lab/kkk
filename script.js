// Dar Tacos & Pizza - Moroccan Premium UI
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const STORAGE_KEY = 'dtp_cart_v1';

  /** ---------------- Theme ---------------- */
  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
  };

  const initThemeToggle = () => {
    const btn = $('#themeToggle');
    if (!btn) return;

    const saved = localStorage.getItem('dtp_theme');
    const systemPrefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    const theme = saved || (systemPrefersLight ? 'light' : 'dark');
    applyTheme(theme);
    btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');

    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem('dtp_theme', next);
      btn.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
    });
  };

  /** ---------------- Animations ---------------- */
  const initScrollAnimations = () => {
    const nodes = $$('[data-animate]');
    if (!nodes.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { root: null, threshold: 0.15 }
    );

    nodes.forEach((n) => io.observe(n));
  };

  /** ---------------- Back to top ---------------- */
  const initBackToTop = () => {
    const el = document.querySelector('.to-top[data-show]') || $('.to-top');
    if (!el) return;
    const btn = el.querySelector('button');
    const toggle = () => {
      el.dataset.show = window.scrollY > 600 ? 'true' : 'false';
    };
    toggle();
    window.addEventListener('scroll', toggle, { passive: true });
    btn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  };

  /** ---------------- Cart ---------------- */
  const moneyMAD = (n) => {
    const num = Number(n) || 0;
    return new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 }).format(num);
  };

  const loadCart = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { items: {} };
    } catch {
      return { items: {} };
    }
  };

  const saveCart = (cart) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  };

  const cart = loadCart();

  const getProductsFromDOM = () => {
    const map = new Map();
    $$('.product[data-id]').forEach((card) => {
      const id = card.getAttribute('data-id');
      const price = Number(card.getAttribute('data-price')) || 0;
      const name = $('.product-title', card)?.textContent?.trim() || id;
      const desc = $('.product-desc', card)?.textContent?.trim() || '';
      map.set(id, { id, price, name, desc });
    });
    return map;
  };

  const products = getProductsFromDOM();

  const drawer = $('#cartDrawer');
  const openCartBtn = $('#cartOpen');
  const closeCartBtn = $('#cartClose');
  const cartItemsEl = $('#cartItems');
  const cartCountEl = $('#cartCount');
  const subtotalEl = $('#cartSubtotal');
  const totalEl = $('#cartTotal');
  const waBtn = $('#whatsappCheckout');

  const computeTotals = () => {
    let subtotal = 0;
    for (const [id, qty] of Object.entries(cart.items)) {
      const p = products.get(id);
      if (!p) continue;
      subtotal += p.price * qty;
    }

    // Delivery is optional placeholder; keep zero to not mislead.
    const delivery = subtotal > 0 ? 0 : 0;
    const total = subtotal + delivery;

    return { subtotal, delivery, total };
  };

  const renderCart = () => {
    const items = cart.items;
    const entries = Object.entries(items).filter(([, qty]) => qty > 0);

    if (!cartItemsEl) return;

    cartItemsEl.innerHTML = '';

    if (!entries.length) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">Votre panier est vide. Ajoutez un plat délicieux ✨</div>
      `;
    } else {
      for (const [id, qty] of entries) {
        const p = products.get(id);
        if (!p) continue;

        const item = document.createElement('div');
        item.className = 'cart-item';
        item.innerHTML = `
          <div>
            <strong>${escapeHtml(p.name)}</strong>
            <span>${moneyMAD(p.price)} × ${qty}</span>
            <div class="qty-row">
              <button class="qty-btn" type="button" data-action="dec" data-id="${escapeHtml(id)}" aria-label="-">−</button>
              <div class="qty" aria-label="Quantity">${qty}</div>
              <button class="qty-btn" type="button" data-action="inc" data-id="${escapeHtml(id)}" aria-label="+">+</button>
              <button class="qty-btn" type="button" data-action="remove" data-id="${escapeHtml(id)}" aria-label="Remove" title="Supprimer">×</button>
            </div>
          </div>
          <div class="line-total">${moneyMAD(p.price * qty)}</div>
        `;
        cartItemsEl.appendChild(item);
      }
    }

    const { subtotal, total } = computeTotals();
    if (subtotalEl) subtotalEl.textContent = moneyMAD(subtotal);
    if (totalEl) totalEl.textContent = moneyMAD(total);

    const count = Object.values(cart.items).reduce((a, b) => a + Number(b || 0), 0);
    if (cartCountEl) cartCountEl.textContent = String(count);

    if (waBtn) {
      const message = buildWhatsAppMessage();
      const url = buildWhatsAppUrl(message);
      waBtn.setAttribute('href', url);
    }
  };

  const buildWhatsAppMessage = () => {
    const entries = Object.entries(cart.items).filter(([, qty]) => qty > 0);
    const lines = [];

    lines.push('Bonjour Dar Tacos & Pizza 👋');
    lines.push('Je souhaite commander :');

    for (const [id, qty] of entries) {
      const p = products.get(id);
      if (!p) continue;
      lines.push(`- ${p.name} (x${qty}) — ${moneyMAD(p.price * qty)}`);
    }

    const { total } = computeTotals();
    lines.push('');
    lines.push(`Total estimé : ${moneyMAD(total)}`);
    lines.push('Adresse/Quartier :');
    lines.push('Nom :');
    lines.push('Téléphone :');

    return lines.join('\n');
  };

  const buildWhatsAppUrl = (message) => {
    const phone = '212600000000'; // placeholder
    const encoded = encodeURIComponent(message);
    return `https://wa.me/${phone}?text=${encoded}`;
  };

  const addToCart = (id) => {
    const qty = cart.items[id] ? Number(cart.items[id]) : 0;
    cart.items[id] = qty + 1;
    saveCart(cart);
    renderCart();
    openDrawer();
  };

  const changeQty = (id, delta) => {
    const current = Number(cart.items[id] || 0);
    const next = current + delta;
    if (next <= 0) delete cart.items[id];
    else cart.items[id] = next;
    saveCart(cart);
    renderCart();
  };

  const removeItem = (id) => {
    delete cart.items[id];
    saveCart(cart);
    renderCart();
  };

  const openDrawer = () => {
    if (!drawer) return;
    drawer.setAttribute('data-open', 'true');
    document.body.style.overflow = 'hidden';
  };

  const closeDrawer = () => {
    if (!drawer) return;
    drawer.setAttribute('data-open', 'false');
    document.body.style.overflow = '';
  };

  const initCart = () => {
    // Bind add buttons
    $$('.add-btn[data-id]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(btn.getAttribute('data-id')));
    });

    // Open/close
    openCartBtn?.addEventListener('click', openDrawer);
    closeCartBtn?.addEventListener('click', closeDrawer);

    // Close when clicking outside the drawer
    document.addEventListener('click', (e) => {
      if (!drawer || drawer.getAttribute('data-open') !== 'true') return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest('#cartDrawer')) return;
      if (target.closest('#cartOpen')) return;
      closeDrawer();
    });

    // Qty controls
    cartItemsEl?.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const btn = t.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      if (!id) return;

      if (action === 'inc') changeQty(id, +1);
      if (action === 'dec') changeQty(id, -1);
      if (action === 'remove') removeItem(id);
    });

    // Escape to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
    });

    renderCart();
  };

  /** ---------------- Helpers ---------------- */
  const escapeHtml = (str) => String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '<')
    .replaceAll('>', '>')
    .replaceAll('"', '"')
    .replaceAll("'", '&#039;');

  /** ---------------- Menu filters ---------------- */
  const initMenuFilters = () => {
    const pills = $$('.pill[data-cat]');
    if (!pills.length) return;

    const setActive = (pill) => {
      pills.forEach((p) => p.setAttribute('data-active', p === pill ? 'true' : 'false'));
    };

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const cat = pill.getAttribute('data-cat');
        setActive(pill);

        $$('.product[data-category]').forEach((card) => {
          const c = card.getAttribute('data-category');
          const show = cat === 'all' || c === cat;
          card.style.display = show ? '' : 'none';
        });
      });
    });
  };

  /** ---------------- Language toggle ---------------- */
  const initLang = () => {
    const btnFR = $('#langFR');
    const btnAR = $('#langAR');
    if (!btnFR || !btnAR) return;

    const apply = (lang) => {
      localStorage.setItem('dtp_lang', lang);
      const rtl = lang === 'ar';
      document.documentElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');

      // Minimal i18n by toggling elements marked with data-i18n
      $$('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        const fr = el.getAttribute('data-fr');
        const ar = el.getAttribute('data-ar');
        if (key) {
          el.textContent = rtl ? ar : fr;
        }
      });

      document.documentElement.lang = rtl ? 'ar' : 'fr';

      // Update active button styling
      btnFR.setAttribute('aria-pressed', lang === 'fr' ? 'true' : 'false');
      btnAR.setAttribute('aria-pressed', lang === 'ar' ? 'true' : 'false');
    };

    const saved = localStorage.getItem('dtp_lang');
    apply(saved || 'fr');

    btnFR.addEventListener('click', () => apply('fr'));
    btnAR.addEventListener('click', () => apply('ar'));
  };

  /** ---------------- SEO (lightweight) ---------------- */
  const initSEO = () => {
    // Ensure title exists and is premium.
    if (document.title === '' || !document.title.includes('Dar Tacos')) {
      document.title = 'Dar Tacos & Pizza — Casablanca | Tacos & Pizza Marocain';
    }

    // Canonical meta
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      canonical.href = location.href.split('#')[0];
      document.head.appendChild(canonical);
    }

    // Description meta
    let desc = document.querySelector('meta[name="description"]');
    if (!desc) {
      desc = document.createElement('meta');
      desc.name = 'description';
      document.head.appendChild(desc);
    }
    desc.content = 'Dar Tacos & Pizza à Casablanca — tacos marocain, pizza, sandwichs, burgers, paninis et desserts. Commandez via WhatsApp.';
  };

  // Boot
  window.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initScrollAnimations();
    initBackToTop();
    initCart();
    initMenuFilters();
    initLang();
    initSEO();
  });
})();

