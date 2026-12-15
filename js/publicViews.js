/**
 * ============================================================================
 * MURI MAGIC — Modern Snack E-Commerce Storefront, Cart & Customer Portal
 * File: frontend/js/publicViews.js
 * Depends on: js/config.js, js/api.js, js/ui.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  const U = App.UI;
  const CART_KEY = 'muri_magic_cart_v1';
  let latestCatalogCache = null;
  let heroAutoCycleTimer = null;

  function clearHeroTimer() {
    if (heroAutoCycleTimer) {
      clearInterval(heroAutoCycleTimer);
      heroAutoCycleTimer = null;
    }
  }

  /**
   * Persistent Multi-Item E-Commerce Snack Cart
   */
  function readCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items || []));
    if (typeof App.updateCartBadge === 'function') {
      App.updateCartBadge();
    }
  }

  function getCartCount() {
    return readCart().reduce(function (sum, it) { return sum + Number(it.qty_packs || 0); }, 0);
  }

  function addToCart(sku, qtyToAdd) {
    const qty = Math.max(1, Math.floor(Number(qtyToAdd || 1)));
    const cart = readCart();
    const existing = cart.find(function (c) { return c.sku_id === sku.sku_id; });
    if (existing) {
      existing.qty_packs += qty;
      existing.mrp_inr = Number(sku.mrp_inr || existing.mrp_inr);
      existing.name_en = sku.name_en;
      existing.name_bn = sku.name_bn || '';
      existing.pack_size_g = sku.pack_size_g;
    } else {
      cart.push({
        sku_id: sku.sku_id,
        name_en: sku.name_en,
        name_bn: sku.name_bn || '',
        pack_size_g: Number(sku.pack_size_g || 25),
        mrp_inr: Number(sku.mrp_inr || 0),
        qty_packs: qty
      });
    }
    writeCart(cart);
    U.toast('Added ' + qty + '× ' + sku.name_en + ' to your snack bag!', 'info');
  }

  function addTrialComboToCart(skus) {
    if (!skus || skus.length === 0) {
      U.toast('Connect backend first to load flavours.', 'warning');
      return;
    }
    const comboSample = skus.slice(0, 4);
    comboSample.forEach(function (sku) {
      addToCart(sku, 1);
    });
    openCartDrawer();
  }

  function openCartDrawer(settingsOverride) {
    const root = document.getElementById('cart-root');
    if (!root) return;
    const settings = settingsOverride || (latestCatalogCache && latestCatalogCache.settings) || {};
    const waNumber = settings.whatsappNumber || App.CONFIG.SOCIAL_LINKS.whatsappFallback || '';
    const refParam = new URLSearchParams((window.location.hash.split('?')[1] || '')).get('ref') ||
      localStorage.getItem('muri_ref_attribution') || '';

    function renderDrawer() {
      const cart = readCart();
      const grandTotal = cart.reduce(function (s, it) {
        return s + (Number(it.mrp_inr || 0) * Number(it.qty_packs || 0));
      }, 0);

      root.innerHTML = `
        <div class="cart-drawer" role="document">
          <div class="cart-drawer-header">
            <div>
              <strong class="font-display" style="font-size:1.1rem; color:#FFC700;">Your Snack Bag</strong>
              <div style="font-size:0.78rem; color:#E4E4E7;">${getCartCount()} pack(s) · Fast WhatsApp Checkout</div>
            </div>
            <button type="button" class="btn btn-sm btn-outline" id="cart-close-btn">Close</button>
          </div>
          <div class="cart-drawer-body">
            ${cart.length === 0 ? `
              <div style="text-align:center; padding:40px 12px;">
                <p class="tagline-italic">Your snack bag is empty. Add crispy roasted flavours to build your box!</p>
                <a href="#/flavours" class="btn btn-primary btn-sm" id="cart-browse-btn">Browse Flavours</a>
              </div>
            ` : `
              <div class="grid" style="gap:10px;">
                ${cart.map(function (it) {
                  return `
                    <div class="card" style="padding:12px;">
                      <div class="flex justify-between items-center gap-sm">
                        <div>
                          <strong>${U.escapeHtml(it.name_en)}</strong>
                          <div style="font-size:0.78rem; color:var(--text-muted);">${U.escapeHtml(it.pack_size_g)}g · ${U.formatInr(it.mrp_inr)} / pack</div>
                        </div>
                        <div class="qty-stepper">
                          <button type="button" class="js-cart-dec" data-sku="${U.escapeHtml(it.sku_id)}" aria-label="Decrease quantity">−</button>
                          <span>${U.escapeHtml(it.qty_packs)}</span>
                          <button type="button" class="js-cart-inc" data-sku="${U.escapeHtml(it.sku_id)}" aria-label="Increase quantity">+</button>
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              <form id="cart-checkout-form" class="form-grid mt-lg">
                <h4 style="margin:0;">Delivery Details</h4>
                <div class="field">
                  <label for="chk-name">Your Name *</label>
                  <input id="chk-name" required minlength="2" placeholder="e.g., Ananya Chatterjee" />
                </div>
                <div class="field">
                  <label for="chk-phone">WhatsApp / Mobile *</label>
                  <input id="chk-phone" required minlength="10" placeholder="10-digit number" />
                </div>
                <div class="field">
                  <label for="chk-area">Kolkata Delivery Locality *</label>
                  <input id="chk-area" required placeholder="e.g., Salt Lake / Ballygunge / Behala" />
                </div>
                <div class="field">
                  <label for="chk-notes">Order Note (Optional)</label>
                  <input id="chk-notes" placeholder="Preferred delivery slot or society gate" />
                </div>
                <button type="submit" class="btn btn-primary" id="chk-submit-btn">Confirm &amp; Open WhatsApp (${U.formatInr(grandTotal)})</button>
              </form>
            `}
          </div>
          ${cart.length > 0 ? `
            <div class="cart-drawer-footer flex justify-between items-center">
              <div>
                <div style="font-size:0.78rem; color:var(--text-muted);">Order Total (Incl. all taxes)</div>
                <strong class="tabular" style="font-size:1.25rem; color:var(--brand-black);">${U.formatInr(grandTotal)}</strong>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="cart-clear-btn">Clear Bag</button>
            </div>
          ` : ''}
        </div>
      `;

      document.getElementById('cart-close-btn').onclick = closeCartDrawer;
      const browseBtn = document.getElementById('cart-browse-btn');
      if (browseBtn) browseBtn.onclick = closeCartDrawer;

      const clearBtn = document.getElementById('cart-clear-btn');
      if (clearBtn) {
        clearBtn.onclick = function () {
          writeCart([]);
          renderDrawer();
        };
      }

      root.querySelectorAll('.js-cart-dec').forEach(function (b) {
        b.onclick = function () {
          const skuId = b.getAttribute('data-sku');
          const c = readCart();
          const idx = c.findIndex(function (x) { return x.sku_id === skuId; });
          if (idx !== -1) {
            c[idx].qty_packs -= 1;
            if (c[idx].qty_packs <= 0) c.splice(idx, 1);
            writeCart(c);
            renderDrawer();
          }
        };
      });

      root.querySelectorAll('.js-cart-inc').forEach(function (b) {
        b.onclick = function () {
          const skuId = b.getAttribute('data-sku');
          const c = readCart();
          const item = c.find(function (x) { return x.sku_id === skuId; });
          if (item) {
            item.qty_packs += 1;
            writeCart(c);
            renderDrawer();
          }
        };
      });

      const form = document.getElementById('cart-checkout-form');
      if (form) {
        form.onsubmit = async function (e) {
          e.preventDefault();
          const btn = document.getElementById('chk-submit-btn');
          btn.disabled = true;
          btn.textContent = 'Placing Order...';

          const payload = {
            customer_name: document.getElementById('chk-name').value.trim(),
            customer_phone: document.getElementById('chk-phone').value.trim(),
            delivery_area: document.getElementById('chk-area').value.trim(),
            notes: document.getElementById('chk-notes').value.trim(),
            channel: 'WHATSAPP',
            ref_code: refParam,
            items: cart.map(function (c) { return { sku_id: c.sku_id, qty_packs: c.qty_packs }; })
          };

          try {
            const res = await App.API.callApi('submitPublicOrderIntent', payload);
            const targetWa = res.whatsappNumber || waNumber;
            const msg = [
              'Namaskar Muri Magic!',
              'Order Ref: ' + res.orderRef,
              'Items:\n- ' + (res.lineSummaries || []).join('\n- '),
              'Total MRP: ₹' + res.grandTotalInr,
              'Name: ' + payload.customer_name,
              'Area: ' + payload.delivery_area
            ].join('\n');
            const waHref = U.buildWhatsAppLink(targetWa, msg);

            writeCart([]);
            root.querySelector('.cart-drawer-body').innerHTML = `
              <div style="text-align:center; padding: 24px 8px;">
                <span class="badge badge-success mb-sm">Order Confirmed: ${U.escapeHtml(res.orderRef)}</span>
                <h3>Ready to Send on WhatsApp</h3>
                <p class="tagline-italic">Your multi-pack snack order is saved. Tap below to send your pre-filled WhatsApp confirmation.</p>
                <a class="btn btn-primary mt-md" href="${U.escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">Send Order on WhatsApp</a>
              </div>
            `;
            const ftr = root.querySelector('.cart-drawer-footer');
            if (ftr) ftr.remove();
            U.toast('Order ' + res.orderRef + ' recorded!', 'info');
          } catch (err) {
            U.toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Confirm & Open WhatsApp (' + U.formatInr(grandTotal) + ')';
          }
        };
      }
    }

    root.classList.remove('hidden');
    root.onclick = function (e) {
      if (e.target === root) closeCartDrawer();
    };
    renderDrawer();
  }

  function closeCartDrawer() {
    const root = document.getElementById('cart-root');
    if (root) root.classList.add('hidden');
  }

  function openPartyBulkModal(settings) {
    U.openModal('Book an Office / Society Snack Box', `
      <p class="tagline-italic" style="margin-top:0;">Hosting a society evening, tea break, or celebration in Kolkata? Order 15+ assorted packs cleanly.</p>
      <form id="party-bulk-form" class="form-grid">
        <div class="form-grid form-grid-2">
          <div class="field"><label for="pbk-type">Occasion / Type</label><select id="pbk-type"><option value="SOCIETY">Housing Society Group Order</option><option value="PANTRY">Office Chai-Break Pantry</option></select></div>
          <div class="field"><label for="pbk-qty">Total Packs Needed *</label><input id="pbk-qty" type="number" min="10" value="25" required /></div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="field"><label for="pbk-name">Your Name *</label><input id="pbk-name" required /></div>
          <div class="field"><label for="pbk-phone">WhatsApp Mobile *</label><input id="pbk-phone" required minlength="10" /></div>
        </div>
        <div class="field"><label for="pbk-area">Kolkata Building / Office Address *</label><input id="pbk-area" required /></div>
        <button type="submit" class="btn btn-primary" id="pbk-btn">Send Bulk Request</button>
      </form>
    `, function () {
      document.getElementById('party-bulk-form').onsubmit = async function (e) {
        e.preventDefault();
        const skus = (latestCatalogCache && latestCatalogCache.activeSkus) || [];
        if (skus.length === 0) return U.toast('Catalogue not loaded yet.', 'warning');
        const qty = Math.max(10, Number(document.getElementById('pbk-qty').value || 25));
        const btn = document.getElementById('pbk-btn');
        btn.disabled = true;
        try {
          const res = await App.API.callApi('submitPublicOrderIntent', {
            customer_name: document.getElementById('pbk-name').value.trim(),
            customer_phone: document.getElementById('pbk-phone').value.trim(),
            delivery_area: document.getElementById('pbk-area').value.trim(),
            channel: document.getElementById('pbk-type').value,
            notes: 'Bulk Assorted Party/Pantry Box Request (' + qty + ' packs)',
            items: [{ sku_id: skus[0].sku_id, qty_packs: qty }]
          });
          const waHref = U.buildWhatsAppLink(res.whatsappNumber || (settings && settings.whatsappNumber), 'Bulk Muri Magic Box Ref: ' + res.orderRef + ' (' + qty + ' packs)');
          document.getElementById('modal-body').innerHTML = `
            <div style="text-align:center;">
              <span class="badge badge-success mb-sm">Request Logged: ${U.escapeHtml(res.orderRef)}</span>
              <p>Tap below to chat on WhatsApp and customise your flavour mix.</p>
              <a class="btn btn-primary" href="${U.escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">Confirm Mix on WhatsApp</a>
            </div>
          `;
        } catch (err) {
          U.toast(err.message, 'error');
          btn.disabled = false;
        }
      };
    });
  }

  function buildProductShareRowHtml(sku, shareUrl) {
    const shareText = 'Try Muri Magic ' + sku.name_en + ' (' + sku.pack_size_g + 'g @ ₹' + sku.mrp_inr + ')! ' + shareUrl;
    const waHref = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(shareText);
    const fbHref = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(shareUrl);

    return `
      <div class="product-share-row">
        <span class="product-share-label">Share:</span>
        <div class="product-share-icons">
          <a class="share-icon-pill share-wa" href="${U.escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" aria-label="Share ${U.escapeHtml(sku.name_en)} on WhatsApp" title="Share on WhatsApp">
            ${App.ICONS.whatsapp()}
          </a>
          <a class="share-icon-pill share-fb" href="${U.escapeHtml(fbHref)}" target="_blank" rel="noopener noreferrer" aria-label="Share ${U.escapeHtml(sku.name_en)} on Facebook" title="Share on Facebook">
            ${App.ICONS.facebook()}
          </a>
          <button type="button" class="share-icon-pill share-ig js-share-ig" data-title="${U.escapeHtml(sku.name_en)}" data-text="${U.escapeHtml(shareText)}" data-url="${U.escapeHtml(shareUrl)}" aria-label="Share ${U.escapeHtml(sku.name_en)} on Instagram" title="Share on Instagram">
            ${App.ICONS.instagram()}
          </button>
        </div>
      </div>
    `;
  }

  function wireInstagramShareButtons() {
    document.querySelectorAll('.js-share-ig').forEach(function (btn) {
      btn.onclick = async function () {
        const title = btn.getAttribute('data-title') || 'Muri Magic Snack';
        const text = btn.getAttribute('data-text') || '';
        const url = btn.getAttribute('data-url') || window.location.href;
        if (navigator.share) {
          try {
            await navigator.share({ title: title, text: text, url: url });
            return;
          } catch (e) { /* user cancelled or fallback */ }
        }
        if (navigator.clipboard) {
          try { await navigator.clipboard.writeText(url); } catch (e) {}
        }
        U.toast('Product link copied! Paste in your Instagram Story or Bio.', 'info');
        window.open(App.CONFIG.SOCIAL_LINKS.instagram || 'https://www.instagram.com/', '_blank', 'noopener,noreferrer');
      };
    });
  }

  /**
   * Product Card: 2 Side-by-Side Buttons ("Add to Cart" & "Details") + Vector Social Icons Below
   */
  function renderProductCard(sku) {
    const stockBadge = sku.available_packs > 0
      ? `<span class="badge badge-success">In Stock (${U.escapeHtml(sku.available_packs)} ready)</span>`
      : `<span class="badge badge-gold">Roasted Fresh to Order</span>`;

    const shareUrl = window.location.href.split('#')[0] + '#/flavour/' + encodeURIComponent(sku.sku_id);

    return `
      <article class="product-card" data-sku="${U.escapeHtml(sku.sku_id)}">
        <div>
          <a href="#/flavour/${U.escapeHtml(sku.sku_id)}" style="text-decoration:none;">
            ${U.renderProductMediaHtml(sku)}
          </a>
          <div class="flex items-center justify-between gap-xs mb-sm">
            ${stockBadge}
            <span class="badge badge-rose">${U.escapeHtml(sku.spice_level || 'CRISPY')}</span>
          </div>
          <h3 style="margin-bottom:2px;">
            <a href="#/flavour/${U.escapeHtml(sku.sku_id)}" style="color:var(--brand-black);">${U.escapeHtml(sku.name_en)}</a>
          </h3>
          <div class="bn-text title-gold" style="font-size:0.95rem; margin-bottom:6px;">${U.escapeHtml(sku.name_bn || '')}</div>
          <p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;">${U.escapeHtml(sku.description_en || '')}</p>
        </div>
        <div>
          <div class="product-card-actions">
            <button type="button" class="btn btn-primary btn-sm js-add-cart" data-sku="${U.escapeHtml(sku.sku_id)}">Add to Cart</button>
            <a class="btn btn-outline btn-sm" href="#/flavour/${U.escapeHtml(sku.sku_id)}">Details</a>
          </div>
          ${buildProductShareRowHtml(sku, shareUrl)}
        </div>
      </article>
    `;
  }

  function wireCatalogEvents(skus) {
    const map = {};
    (skus || []).forEach(function (s) { map[s.sku_id] = s; });
    document.querySelectorAll('.js-add-cart').forEach(function (btn) {
      btn.onclick = function () {
        const sku = map[btn.getAttribute('data-sku')];
        if (sku) addToCart(sku, 1);
      };
    });
    wireInstagramShareButtons();
  }

  /**
   * Hero Carousel Controller: Shows only 4–5 curated spotlights with clean ◀ Prev / Next ▶
   * navigation and a total counter — NEVER dumps all 54 buttons into the hero.
   */
  function mountDynamicHeroStage(allActiveSkus) {
    clearHeroTimer();
    const stageEl = document.getElementById('hero-stage-card');
    if (!stageEl) return;

    const list = (allActiveSkus && allActiveSkus.length > 0)
      ? allActiveSkus.slice(0, 5)
      : [
          { sku_id: 'MM-01', name_en: 'Crisp-Bites Classic', name_bn: 'ক্রিস্প-বাইটস ক্লাসিক', pack_size_g: 25, mrp_inr: 10, shelf_type: 'DRY_SALTY', spice_level: 'CRISPY' },
          { sku_id: 'MM-02', name_en: 'Gondhoraj Lime Muri', name_bn: 'গন্ধরাজ লেবু মুড়ি', pack_size_g: 25, mrp_inr: 15, shelf_type: 'FRAGILE', spice_level: 'TANGY' },
          { sku_id: 'MM-03', name_en: 'Nolen Gur Crunch', name_bn: 'নলেন গুড় ক্রাঞ্চ', pack_size_g: 30, mrp_inr: 20, shelf_type: 'JAGGERY', spice_level: 'SWEET' },
          { sku_id: 'MM-04', name_en: 'Jhal Masala Muri', name_bn: 'ঝাল মশলা মুড়ি', pack_size_g: 25, mrp_inr: 15, shelf_type: 'DRY_SALTY', spice_level: 'SPICY' }
        ];

    let activeIdx = 0;
    const totalCount = (allActiveSkus && allActiveSkus.length > 0) ? allActiveSkus.length : list.length;

    function renderStage() {
      const cur = list[activeIdx] || list[0];
      const urls = U.extractImageUrls ? U.extractImageUrls(cur) : (cur.image_url ? [cur.image_url] : []);
      const primaryUrl = urls.length > 0 ? urls[0] : '';
      const mediaVisual = primaryUrl
        ? `<img class="hero-real-photo" src="${U.escapeHtml(primaryUrl)}" alt="${U.escapeHtml(cur.name_en)}" loading="eager" onerror="this.style.display='none'; if(this.nextElementSibling){this.nextElementSibling.style.display='block';}" /><div style="display:none;">${App.ILLUSTRATIONS.studioPouchSvg(cur)}</div>`
        : App.ILLUSTRATIONS.studioPouchSvg(cur);

      stageEl.innerHTML = `
        <div class="hero-stage">
          <div class="hero-stage-top">
            <span class="stage-pill-black">
              <span style="display:inline-block; width:7px; height:7px; background:#FFC700; border-radius:50%;"></span>
              ROASTED LIGHT · ZERO FRY
            </span>
            <span class="stage-pill-red">${U.formatInr(cur.mrp_inr)} · ${U.escapeHtml(cur.pack_size_g)}g</span>
          </div>

          <div class="hero-stage-media">
            ${mediaVisual}
          </div>

          <div class="hero-stage-footer">
            <div>
              <div class="hero-stage-flavour-name">${U.escapeHtml(cur.name_en)}</div>
              <div class="hero-stage-flavour-bn">${U.escapeHtml(cur.name_bn || '')}</div>
            </div>
            <div class="flex items-center gap-xs">
              <button type="button" class="btn btn-primary btn-sm" id="hero-stage-add-btn">Add to Cart</button>
              <a class="btn btn-outline btn-sm" href="#/flavour/${U.escapeHtml(cur.sku_id)}">Details</a>
            </div>
          </div>

          <div class="hero-stage-controls">
            <button type="button" class="hero-ctrl-btn" id="hero-prev-btn" aria-label="Previous flavour">◀</button>
            <div class="hero-dots">
              ${list.map(function (it, idx) {
                const act = idx === activeIdx ? 'active' : '';
                return `<button type="button" class="hero-dot-btn ${act}" data-idx="${idx}" title="${U.escapeHtml(it.name_en)}"></button>`;
              }).join('')}
            </div>
            <button type="button" class="hero-ctrl-btn" id="hero-next-btn" aria-label="Next flavour">▶</button>
            <a href="#/flavours" class="hero-explore-all-link">Browse All ${totalCount} Flavours →</a>
          </div>
        </div>
      `;

      const addBtn = document.getElementById('hero-stage-add-btn');
      if (addBtn) {
        addBtn.onclick = function () {
          addToCart(cur, 1);
        };
      }

      document.getElementById('hero-prev-btn').onclick = function () {
        activeIdx = (activeIdx - 1 + list.length) % list.length;
        renderStage();
      };

      document.getElementById('hero-next-btn').onclick = function () {
        activeIdx = (activeIdx + 1) % list.length;
        renderStage();
      };

      stageEl.querySelectorAll('.hero-dot-btn').forEach(function (btn) {
        btn.onclick = function () {
          activeIdx = Number(btn.getAttribute('data-idx') || 0);
          renderStage();
        };
      });
    }

    renderStage();

    if (list.length > 1) {
      heroAutoCycleTimer = setInterval(function () {
        activeIdx = (activeIdx + 1) % list.length;
        renderStage();
      }, 5500);

      stageEl.onmouseenter = clearHeroTimer;
      stageEl.onmouseleave = function () {
        mountDynamicHeroStage(allActiveSkus);
      };
    }
  }

  async function renderHome(root, appState) {
    clearHeroTimer();
    root.innerHTML = `<div class="container py-xl">${U.skeletonGrid(3)}</div>`;
    let catalog = null;
    let connectError = '';

    const hashQuery = window.location.hash.split('?')[1] || window.location.search.slice(1);
    const refFromUrl = new URLSearchParams(hashQuery).get('ref');
    if (refFromUrl) {
      localStorage.setItem('muri_ref_attribution', refFromUrl.trim());
    }

    if (App.CONFIG.isGasConfigured()) {
      try {
        catalog = await App.API.callApi('getPublicCatalog', {}, { cacheKey: 'public_catalog' });
        latestCatalogCache = catalog;
      } catch (err) {
        connectError = err.message;
      }
    }

    const allActiveSkus = (catalog && catalog.activeSkus) || [];
    const homeGridSkus = allActiveSkus.slice(0, 8);
    const pollFlavours = (catalog && catalog.upcomingPollFlavours) || [];
    const settings = (catalog && catalog.settings) || {};
    const reviews = (catalog && catalog.approvedReviews) || [];
    const needsSetup = appState && appState.ping && appState.ping.needsInitialSetup;
    const fssaiFormatted = U.formatFssaiLabel(settings.fssaiNumber);

    root.innerHTML = `
      ${!App.CONFIG.isGasConfigured() ? `
        <div class="container mt-md">
          <div class="card-rose-frame flex items-center justify-between flex-wrap gap-md" style="padding:14px 20px;">
            <div>
              <strong>Storefront Connection Needed:</strong>
              <span style="color:var(--text-secondary); font-size:0.9rem;">Connect your Google Apps Script URL to load live flavours and orders.</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-connect-gas">Connect Backend</button>
          </div>
        </div>
      ` : ''}

      ${needsSetup ? `
        <div class="container mt-md">
          <div class="card" style="background:var(--brand-yellow-soft); border-color:var(--brand-black);">
            <div class="flex items-center justify-between flex-wrap gap-md">
              <div><strong>First-Time Admin Setup Ready:</strong> Initialise your Muri Magic account.</div>
              <a href="#/login?tab=setup" class="btn btn-gold btn-sm">Initialise Account</a>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- DYNAMIC SNACK HERO (Yellow / Black / Red) -->
      <section class="hero-snack-wrap">
        <div class="container hero-grid">
          <div>
            <span class="eyebrow">Kolkata's Fresh Roasted Crunch</span>
            <h1 class="hero-title">Crunch Light.<br/><span>Snack Bright.</span></h1>
            <div class="hero-subtitle-gold">Crispy, Slow-Roasted Kolkata Muri Flavours — Never Deep-Fried</div>
            <p class="hero-lead">
              Light, bold, and hygienically sealed in air-tight pouches. From tangy Gondhoraj Lime to winter-style Nolen Gur, enjoy authentic Bengal snacking in ₹10–₹25 pocket packs.
            </p>
            <div class="flex flex-wrap gap-sm">
              <a href="#/flavours" class="btn btn-primary">Browse All ${allActiveSkus.length || 54} Flavours</a>
              <button type="button" class="btn btn-gold" id="hero-combo-btn">Build Trial Combo Box</button>
            </div>
            <div class="hero-trust-strip">
              <span class="trust-chip">Slow-Roasted · Zero Deep Frying</span>
              <span class="trust-chip">Air-Tight Freshness Seal</span>
              <span class="trust-chip">${U.escapeHtml(fssaiFormatted)}</span>
              <span class="trust-chip">Fast Kolkata Delivery</span>
            </div>
          </div>
          <!-- Clean Hero Stage (Max 5 Curated Spotlights) -->
          <div id="hero-stage-card"></div>
        </div>
      </section>

      <!-- SIGNATURE FLAVOURS GRID -->
      <section class="container py-xl">
        <div class="flex items-center justify-between flex-wrap gap-sm mb-md">
          <div>
            <div class="eyebrow">Most Loved Snacks</div>
            <h2>Signature Roasted Flavours</h2>
            <p class="tagline-italic" style="margin:0;">Showing top favourites out of our full ${allActiveSkus.length} flavour range.</p>
          </div>
          <a href="#/flavours" class="btn btn-outline btn-sm">View All ${allActiveSkus.length} Flavours &amp; Search →</a>
        </div>
        ${connectError ? U.emptyState('Could Not Load Live Menu', connectError, '<button type="button" class="btn btn-primary btn-sm" id="retry-cat-btn">Retry</button>') :
          homeGridSkus.length > 0
            ? `<div class="grid grid-4">${homeGridSkus.map(renderProductCard).join('')}</div>`
            : U.emptyState('Store Menu Loading', 'Connect your backend to load Muri Magic flavours.', '')
        }
        ${allActiveSkus.length > 8 ? `
          <div class="mt-lg text-center" style="text-align:center;">
            <a href="#/flavours" class="btn btn-primary">Search &amp; Filter All ${allActiveSkus.length} Flavours →</a>
          </div>
        ` : ''}
      </section>

      <!-- CONSUMER FRESHNESS PROMISE -->
      <section class="container mb-lg">
        <div class="card-rose-frame">
          <div class="eyebrow">Why Snackers Switch to Muri Magic</div>
          <h2>Light on Stomach. Big on Crunch.</h2>
          <p class="tagline-italic mb-md">Every pouch is roasted light, sealed cool for lasting crispness, and crafted in Kolkata.</p>
          ${App.ILLUSTRATIONS.freshnessPromiseSvg()}
        </div>
      </section>

      <!-- VIRAL GROWTH: REFERRAL GENERATOR & GROUP ORDERS -->
      <section class="container mt-lg mb-lg">
        <div class="grid grid-2">
          <div class="card" style="background:var(--brand-yellow-soft); border:2px solid var(--brand-black);">
            <div class="eyebrow">Share &amp; Earn Crunch</div>
            <h3>Refer Friends, Get Rewarded</h3>
            <p style="font-size:0.9rem; color:var(--text-secondary);">Create your personal Muri Magic share link and send it on WhatsApp or Instagram. Orders placed via your link are tracked automatically!</p>
            <div class="flex gap-sm flex-wrap mt-sm">
              <input id="ref-code-input" placeholder="Enter your name or mobile (e.g., RIYA25)" style="flex:1; min-height:44px; padding:0 12px; border:1.5px solid #111; border-radius:10px;" />
              <button type="button" class="btn btn-dark btn-sm" id="btn-gen-ref">Create Share Link</button>
            </div>
            <div id="ref-link-output" class="mt-md"></div>
          </div>

          <div class="card" style="background:var(--brand-black); color:#FFFFFF;">
            <span class="eyebrow">Office Chai-Break &amp; Society Parties</span>
            <h3 style="color:#FFC700;">Ordering for a Group or Event?</h3>
            <p style="font-size:0.9rem; color:#E4E4E7;">Get a mixed 25-pack Muri Magic Party Box for your Kolkata office team, college fest, or housing society evening.</p>
            <div class="flex flex-wrap gap-sm mt-md">
              <button type="button" class="btn btn-primary" id="btn-party-box">Book Party / Office Box</button>
            </div>
          </div>
        </div>
      </section>

      ${pollFlavours.length > 0 ? `
        <section class="container mt-lg mb-lg">
          <div class="card">
            <div class="eyebrow">Community Co-Creation</div>
            <h3>Vote for Our Next Launch Flavour</h3>
            <p class="tagline-italic">Tell us which flavour should hit Kolkata shelves next!</p>
            <div class="flex flex-wrap gap-sm mt-sm">
              ${pollFlavours.map(function (pf) {
                return `<button type="button" class="btn btn-outline btn-sm js-poll-vote" data-sku="${U.escapeHtml(pf.sku_id)}" data-name="${U.escapeHtml(pf.name_en)}">Vote: ${U.escapeHtml(pf.name_en)}</button>`;
              }).join('')}
            </div>
          </div>
        </section>
      ` : ''}

      <!-- VERIFIED CUSTOMER REVIEWS -->
      <section class="container mt-lg mb-lg">
        <div class="flex items-center justify-between flex-wrap gap-sm mb-md">
          <div>
            <div class="eyebrow">Real Crunch Lovers</div>
            <h2>Customer Reviews</h2>
          </div>
          <a href="#/portal" class="btn btn-outline btn-sm">Review Your Pack</a>
        </div>
        ${reviews.length > 0
          ? `<div class="grid grid-3">
              ${reviews.slice(0, 6).map(function (r) {
                return `
                  <div class="card">
                    <div class="flex justify-between items-center mb-sm">
                      <strong>${U.escapeHtml(r.reviewer_name)}</strong>
                      <span class="badge badge-gold">${'★'.repeat(r.rating_1_to_5)} (${r.rating_1_to_5}/5)</span>
                    </div>
                    <p style="font-size:0.9rem; color:var(--text-secondary); margin:0 0 8px;">"${U.escapeHtml(r.comment || 'Crisp and delicious!')}"</p>
                    <div style="font-size:0.76rem; color:var(--text-muted);">
                      ${r.verified_batch ? '<span class="badge badge-success">Verified Pack</span> · ' : ''}${U.formatShortDate(r.date)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
          : `<div class="card" style="border-style:dashed;">
              <p class="tagline-italic" style="margin:0;">Be the first to review your pouch! Scan your pack QR code or tap "Review Your Pack" above.</p>
            </div>`
        }
      </section>

      <!-- B2C FAQS -->
      <section class="container mt-lg">
        <div class="card">
          <div class="eyebrow">Frequently Asked Questions</div>
          <h3>Everything About Our Snacks</h3>
          <details class="mb-sm" open>
            <summary style="font-weight:700; cursor:pointer;">Are Muri Magic snacks fried?</summary>
            <p style="font-size:0.88rem; color:var(--text-muted);">No! Our puffed rice is slow-roasted for a light, airy crunch without heavy deep-frying oil.</p>
          </details>
          <details class="mb-sm">
            <summary style="font-weight:700; cursor:pointer;">How do I order multiple flavours together?</summary>
            <p style="font-size:0.88rem; color:var(--text-muted);">Tap "Add to Cart" on any flavour (or "Build Trial Combo Box"), then open your Snack Bag to confirm your order on WhatsApp in one tap.</p>
          </details>
          <details>
            <summary style="font-weight:700; cursor:pointer;">How long do the packs stay fresh?</summary>
            <p style="font-size:0.88rem; color:var(--text-muted);">Every pouch has a printed Best-Before date (25 to 60 days depending on flavour) and stays crisp in its air-tight pouch until opened.</p>
          </details>
        </div>
      </section>
    `;

    mountDynamicHeroStage(allActiveSkus);

    const connBtn = document.getElementById('btn-connect-gas');
    if (connBtn) connBtn.onclick = U.openBackendSetupModal;
    const retryBtn = document.getElementById('retry-cat-btn');
    if (retryBtn) retryBtn.onclick = function () { renderHome(root, appState); };
    const comboBtn = document.getElementById('hero-combo-btn');
    if (comboBtn) comboBtn.onclick = function () { addTrialComboToCart(allActiveSkus); };
    const partyBtn = document.getElementById('btn-party-box');
    if (partyBtn) partyBtn.onclick = function () { openPartyBulkModal(settings); };

    const genRefBtn = document.getElementById('btn-gen-ref');
    if (genRefBtn) {
      genRefBtn.onclick = function () {
        const raw = document.getElementById('ref-code-input').value.trim().replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase();
        if (raw.length < 3) return U.toast('Enter at least 3 letters/numbers for your code.', 'warning');
        const refUrl = window.location.href.split('#')[0] + '#/?ref=' + encodeURIComponent(raw);
        const waShare = U.buildWhatsAppLink('', 'Try Muri Magic crispy Kolkata muri snacks (₹10–₹25)! Order with my link: ' + refUrl);
        document.getElementById('ref-link-output').innerHTML = `
          <div style="font-size:0.82rem; background:#FFFFFF; padding:10px; border-radius:8px; border:1px solid #D4D4D8; word-break:break-all;">
            <strong>Your Link:</strong> ${U.escapeHtml(refUrl)}
          </div>
          <div class="flex gap-xs mt-sm flex-wrap">
            <a class="btn btn-primary btn-sm" href="${U.escapeHtml(waShare)}" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
            <button type="button" class="btn btn-outline btn-sm" id="copy-ref-url-btn">Copy Link</button>
          </div>
        `;
        document.getElementById('copy-ref-url-btn').onclick = function () {
          if (navigator.clipboard) navigator.clipboard.writeText(refUrl);
          U.toast('Referral link copied!', 'info');
        };
      };
    }

    document.querySelectorAll('.js-poll-vote').forEach(function (btn) {
      btn.onclick = async function () {
        btn.disabled = true;
        try {
          await App.API.callApi('submitPublicFeedback', {
            sku_id: btn.getAttribute('data-sku'),
            rating_1_to_5: 5,
            would_repeat: true,
            reviewer_name: 'Flavour Voter',
            comment: '[Next Flavour Vote] ' + btn.getAttribute('data-name')
          });
          U.toast('Vote counted for ' + btn.getAttribute('data-name') + '!', 'info');
        } catch (err) {
          U.toast(err.message, 'error');
          btn.disabled = false;
        }
      };
    });

    wireCatalogEvents(homeGridSkus);
  }

  /**
   * Searchable, Filterable 54-SKU Catalogue Page
   */
  async function renderFlavours(root) {
    clearHeroTimer();
    root.innerHTML = `<div class="container py-xl">${U.skeletonGrid(4)}</div>`;
    let catalog = { activeSkus: [], settings: {} };
    try {
      if (App.CONFIG.isGasConfigured()) {
        catalog = await App.API.callApi('getPublicCatalog', {}, { cacheKey: 'public_catalog' });
        latestCatalogCache = catalog;
      }
    } catch (err) {
      U.toast(err.message, 'error');
    }

    const skus = catalog.activeSkus || [];
    let currentCategory = 'ALL';
    let searchQuery = '';

    function getFilteredSkus() {
      return skus.filter(function (s) {
        const matchesCategory = (currentCategory === 'ALL') || (s.shelf_type === currentCategory);
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch = !q ||
          s.name_en.toLowerCase().indexOf(q) !== -1 ||
          (s.name_bn && s.name_bn.indexOf(q) !== -1) ||
          (s.description_en && s.description_en.toLowerCase().indexOf(q) !== -1);
        return matchesCategory && matchesSearch;
      });
    }

    function renderFilteredGrid() {
      const filtered = getFilteredSkus();
      const grid = document.getElementById('catalogue-grid');
      const countLabel = document.getElementById('cat-results-count');
      if (countLabel) countLabel.textContent = filtered.length + ' of ' + skus.length + ' flavours';

      grid.innerHTML = filtered.length > 0
        ? filtered.map(renderProductCard).join('')
        : U.emptyState('No Flavours Match Your Search', 'Try clearing your search keyword or switching category pills.', '');
      wireCatalogEvents(filtered);
    }

    root.innerHTML = `
      <div class="container py-xl">
        <div class="flex items-center justify-between flex-wrap gap-md mb-md">
          <div>
            <div class="eyebrow">Fresh Roasted Menu</div>
            <h1>All Muri Magic Flavours</h1>
            <p class="tagline-italic" style="margin:0;"><span id="cat-results-count">${skus.length} of ${skus.length} flavours</span> available. Mix and match in your snack bag.</p>
          </div>
          <div style="flex: 1 1 280px; max-width: 380px;">
            <input id="cat-search-input" type="search" placeholder="🔍 Search by flavour, spice, or name..." style="width:100%; min-height:44px; padding:0 14px; border:2px solid #111; border-radius:var(--radius-pill); font-family:var(--font-body); font-size:0.92rem;" />
          </div>
        </div>

        <div class="flex flex-wrap gap-xs mb-lg" id="flavour-filters">
          <button type="button" class="btn btn-primary btn-sm" data-filter="ALL">All (${skus.length})</button>
          <button type="button" class="btn btn-outline btn-sm" data-filter="DRY_SALTY">Spicy &amp; Salty</button>
          <button type="button" class="btn btn-outline btn-sm" data-filter="JAGGERY">Sweet &amp; Gur</button>
          <button type="button" class="btn btn-outline btn-sm" data-filter="FRAGILE">Zesty Lime</button>
        </div>

        <div id="catalogue-grid" class="grid grid-4">
          ${skus.length > 0 ? skus.map(renderProductCard).join('') : U.emptyState('No Flavours Loaded', 'Connect your Google Apps Script backend to load live snacks.', '')}
        </div>
      </div>
    `;

    wireCatalogEvents(skus);

    const searchInput = document.getElementById('cat-search-input');
    if (searchInput) {
      searchInput.oninput = function (e) {
        searchQuery = e.target.value;
        renderFilteredGrid();
      };
    }

    document.querySelectorAll('#flavour-filters button').forEach(function (btn) {
      btn.onclick = function () {
        document.querySelectorAll('#flavour-filters button').forEach(function (b) { b.className = 'btn btn-outline btn-sm'; });
        btn.className = 'btn btn-primary btn-sm';
        currentCategory = btn.getAttribute('data-filter');
        renderFilteredGrid();
      };
    });
  }

  /**
   * Product Detail View with Multi-Image Thumbnail Gallery Support
   */
  async function renderFlavourDetail(root, skuId) {
    clearHeroTimer();
    root.innerHTML = `<div class="container py-xl">${U.skeletonGrid(2)}</div>`;
    let catalog = { activeSkus: [], settings: {}, approvedReviews: [] };
    try {
      catalog = await App.API.callApi('getPublicCatalog', {}, { cacheKey: 'public_catalog' });
      latestCatalogCache = catalog;
    } catch (err) {
      root.innerHTML = `<div class="container py-xl">${U.emptyState('Unable to Load Flavour', err.message, '<a href="#/flavours" class="btn btn-primary btn-sm">Back to Menu</a>')}</div>`;
      return;
    }

    const sku = (catalog.activeSkus || []).find(function (s) { return s.sku_id === skuId; });
    if (!sku) {
      root.innerHTML = `<div class="container py-xl">${U.emptyState('Flavour Not Found', 'This snack flavour is currently unavailable.', '<a href="#/flavours" class="btn btn-primary btn-sm">Browse Flavours</a>')}</div>`;
      return;
    }

    const skuReviews = (catalog.approvedReviews || []).filter(function (r) { return r.sku_id === sku.sku_id; });
    const shareUrl = window.location.href;

    root.innerHTML = `
      <div class="container py-xl">
        <a href="#/flavours" class="btn btn-outline btn-sm mb-md">← Back to Flavours</a>
        <div class="card-rose-frame grid grid-2" style="align-items:center;">
          <div>
            ${U.renderProductGalleryHtml ? U.renderProductGalleryHtml(sku) : U.renderProductMediaHtml(sku)}
            ${sku.video_url ? `<div class="mt-md">${U.renderVideoPlayerHtml(sku.video_url)}</div>` : ''}
          </div>
          <div>
            <div class="flex gap-xs flex-wrap mb-sm">
              <span class="eyebrow" style="margin:0;">${U.escapeHtml(sku.spice_level || 'CRISPY')}</span>
              ${sku.avg_rating ? `<span class="badge badge-gold">★ ${sku.avg_rating} (${sku.review_count})</span>` : ''}
            </div>
            <h1>${U.escapeHtml(sku.name_en)}</h1>
            <div class="bn-text title-gold" style="font-size:1.25rem; margin-bottom:10px;">${U.escapeHtml(sku.name_bn || '')}</div>
            <p style="color:var(--text-secondary);">${U.escapeHtml(sku.description_en || '')}</p>
            <div class="grid grid-2 mt-md mb-md" style="gap:10px;">
              <div class="card" style="padding:12px;">
                <div class="kpi-label">Pack &amp; Price</div>
                <strong>${U.escapeHtml(sku.pack_size_g)}g · ${U.formatInr(sku.mrp_inr)}</strong>
              </div>
              <div class="card" style="padding:12px;">
                <div class="kpi-label">Best Before</div>
                <strong>${U.escapeHtml(sku.shelf_life_days)} Days (Sealed)</strong>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-sm">
              <div class="field" style="width:84px;">
                <input id="detail-qty" type="number" min="1" max="100" value="2" aria-label="Quantity" />
              </div>
              <button type="button" class="btn btn-primary" id="detail-add-cart-btn">Add to Cart</button>
              <button type="button" class="btn btn-gold" id="detail-buy-now-btn">Checkout Now</button>
            </div>
            ${buildProductShareRowHtml(sku, shareUrl)}
          </div>
        </div>
        <div class="mt-lg">
          <h3>Verified Customer Reviews</h3>
          ${skuReviews.length > 0
            ? `<div class="grid grid-3 mt-sm">${skuReviews.map(function (r) {
                return `<div class="card"><strong>${U.escapeHtml(r.reviewer_name)}</strong> · ${'★'.repeat(r.rating_1_to_5)}<p class="tagline-italic">${U.escapeHtml(r.comment)}</p></div>`;
              }).join('')}</div>`
            : `<div class="card mt-sm"><p class="tagline-italic" style="margin:0;">No reviews published for this flavour yet. <a href="#/portal">Be the first to review!</a></p></div>`
          }
        </div>
      </div>
    `;

    // Interactive Thumbnail Swapper
    const mainImg = document.getElementById('gallery-main-img');
    document.querySelectorAll('.js-thumb-btn').forEach(function (btn) {
      btn.onclick = function () {
        if (!mainImg) return;
        const newSrc = btn.getAttribute('data-src');
        mainImg.src = newSrc;
        document.querySelectorAll('.js-thumb-btn').forEach(function (b) {
          b.style.border = '2px solid #D4D4D8';
          b.style.opacity = '0.75';
        });
        btn.style.border = '2px solid var(--brand-red)';
        btn.style.opacity = '1';
      };
    });

    wireInstagramShareButtons();

    document.getElementById('detail-add-cart-btn').onclick = function () {
      addToCart(sku, Number(document.getElementById('detail-qty').value || 1));
    };
    document.getElementById('detail-buy-now-btn').onclick = function () {
      addToCart(sku, Number(document.getElementById('detail-qty').value || 1));
      openCartDrawer(catalog.settings);
    };
  }

  function renderKiranaPartners(root) {
    clearHeroTimer();
    root.innerHTML = `
      <div class="container py-xl">
        <div class="grid grid-2" style="align-items:start;">
          <div>
            <div class="eyebrow">B2B Wholesale &amp; Retail Consignment</div>
            <h1>Stock Muri Magic in Your Shop — 32% Retailer Margin</h1>
            <p class="tagline-italic">Zero upfront inventory risk for Kolkata Kirana stores, tea stalls, and canteens.</p>
            <div class="grid mt-md">
              <div class="card">
                <h4 class="title-gold">68% MRP Distributor Pricing</h4>
                <p style="font-size:0.9rem; margin:0; color:var(--text-secondary);">For a ₹15 pack you pay just ₹10.20, keeping ₹4.80 (32% margin) on every pack sold.</p>
              </div>
              <div class="card">
                <h4 class="title-gold">Weekly Count &amp; Settlement</h4>
                <p style="font-size:0.9rem; margin:0; color:var(--text-secondary);">Our route team visits weekly, counts unsold pouches (<code>Sold = Placed − Remaining</code>), collects cash for sold units only, and restocks fresh batches.</p>
              </div>
              <div class="card">
                <h4 class="title-gold">1-Week Credit Cap Discipline</h4>
                <p style="font-size:0.9rem; margin:0; color:var(--text-secondary);">Keeps shelves rotating fast and guarantees crisp, freshly sealed stock within Best-Before dates.</p>
              </div>
            </div>
          </div>
          <div class="card-rose-frame">
            <h3>Kirana Shop Onboarding Form</h3>
            <p class="tagline-italic" style="font-size:0.88rem;">Submit your shop details and our Kolkata route team will visit with sample pouches.</p>
            <form id="kirana-inquiry-form" class="form-grid mt-md">
              <div class="field"><label for="kp-shop">Shop / Store Name *</label><input id="kp-shop" required placeholder="e.g., Ma Kali Bhandar" /></div>
              <div class="field"><label for="kp-contact">Owner / Contact Name *</label><input id="kp-contact" required placeholder="e.g., Subrata Dey" /></div>
              <div class="form-grid form-grid-2">
                <div class="field"><label for="kp-phone">Mobile / WhatsApp *</label><input id="kp-phone" required minlength="10" placeholder="10-digit number" /></div>
                <div class="field"><label for="kp-area">Kolkata Area / Locality *</label><input id="kp-area" required placeholder="e.g., Behala / Dum Dum" /></div>
              </div>
              <div class="field"><label for="kp-notes">Notes (Optional)</label><textarea id="kp-notes" placeholder="Preferred visit day or pack sizes"></textarea></div>
              <button type="submit" class="btn btn-primary" id="kp-submit">Request Weekly Trial Stock</button>
            </form>
            <div id="kp-result" class="mt-md"></div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('kirana-inquiry-form').onsubmit = async function (e) {
      e.preventDefault();
      const btn = document.getElementById('kp-submit');
      btn.disabled = true;
      btn.textContent = 'Submitting...';
      try {
        const res = await App.API.callApi('submitKiranaInquiry', {
          shopName: document.getElementById('kp-shop').value.trim(),
          contactName: document.getElementById('kp-contact').value.trim(),
          phone: document.getElementById('kp-phone').value.trim(),
          areaRoute: document.getElementById('kp-area').value.trim(),
          notes: document.getElementById('kp-notes').value.trim()
        });
        document.getElementById('kp-result').innerHTML = `<div class="badge badge-success">${U.escapeHtml(res.message)} (Ref: ${U.escapeHtml(res.leadId)})</div>`;
        e.target.reset();
        U.toast('Inquiry submitted!', 'info');
      } catch (err) {
        U.toast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Request Weekly Trial Stock';
      }
    };
  }

  async function renderAbout(root) {
    clearHeroTimer();
    root.innerHTML = `
      <div class="container py-xl">
        <div class="grid grid-2" style="align-items:start;">
          <div class="card">
            <div class="eyebrow">Our Story</div>
            <h1>Kolkata Kitchen Craft, Fresh Every Day</h1>
            <p style="color:var(--text-secondary);">
              Muri Magic Foods brings authentic Bengal puffed-rice snacking into clean, air-tight stand-up pouches—slow-roasted light with natural spices and jaggery, never deep-fried.
            </p>
            <ul style="color:var(--text-secondary); padding-left:20px;">
              <li><strong>Freshness First:</strong> Every pouch is cooled thoroughly before sealing so every bite stays crispy.</li>
              <li><strong>Honest Ingredients:</strong> Real Gondhoraj lime zest, traditional Nolen Gur, and balanced Bengal spices.</li>
              <li><strong>Quality Assured:</strong> Registered under FSSAI Basic Registration in Kolkata.</li>
            </ul>
          </div>
          <div class="card-rose-frame">
            <div class="eyebrow">Freshness Guarantee</div>
            <h3>Verify Your Pouch Batch Number</h3>
            <p class="tagline-italic" style="font-size:0.88rem;">Enter the Batch ID printed on your sticker label to check Manufacturing &amp; Best-Before dates.</p>
            <form id="batch-lookup-form" class="flex gap-sm mt-md">
              <input id="lookup-batch-id" style="flex:1; min-height:44px; padding:0 12px; border:1.5px solid #D4D4D8; border-radius:10px;" required placeholder="Enter Batch ID" />
              <button type="submit" class="btn btn-primary">Verify</button>
            </form>
            <div id="batch-lookup-result" class="mt-md"></div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('batch-lookup-form').onsubmit = async function (e) {
      e.preventDefault();
      const box = document.getElementById('batch-lookup-result');
      const batchId = document.getElementById('lookup-batch-id').value.trim();
      box.innerHTML = '<div class="skeleton-line w-60"></div>';
      try {
        const res = await App.API.callApi('lookupBatchPublic', { batch_id: batchId });
        if (!res.found) {
          box.innerHTML = `<div class="badge badge-warning">Batch "${U.escapeHtml(batchId)}" not found in released records.</div>`;
          return;
        }
        box.innerHTML = `
          <div class="card" style="background:var(--brand-yellow-soft);">
            <div class="flex justify-between items-center mb-sm">
              <strong>${U.escapeHtml(res.name_en)}</strong>
              ${res.is_expired ? '<span class="badge badge-danger">EXPIRED</span>' : U.statusBadge(res.qc_decision)}
            </div>
            <div style="font-size:0.86rem;">
              <div><strong>Batch ID:</strong> ${U.escapeHtml(res.batch_id)}</div>
              <div><strong>Manufactured:</strong> ${U.formatShortDate(res.mfg_date)}</div>
              <div><strong>Best Before:</strong> ${U.formatShortDate(res.best_before_date)}</div>
            </div>
          </div>
        `;
      } catch (err) {
        box.innerHTML = `<div class="badge badge-danger">${U.escapeHtml(err.message)}</div>`;
      }
    };
  }

  async function renderPortal(root, queryStr) {
    clearHeroTimer();
    const params = new URLSearchParams(queryStr || '');
    const qrBatch = (params.get('batch') || params.get('b') || '').toUpperCase();
    const session = App.API.getSession();

    let portalHtml = '';
    if (session && session.user.role === 'CUSTOMER') {
      try {
        const data = await App.API.callApi('getCustomerPortalData', {});
        portalHtml = `
          <div class="card mb-lg">
            <div class="flex justify-between items-center flex-wrap gap-sm mb-md">
              <div>
                <div class="eyebrow">My Account</div>
                <h2 style="margin:0;">Welcome, ${U.escapeHtml(session.user.name)}</h2>
                ${data.party ? `<div class="tagline-italic">${U.escapeHtml(data.party.name)}</div>` : ''}
              </div>
              ${data.party && data.party.party_type === 'KIRANA' ? `
                <div class="card" style="padding:10px 16px; background:var(--brand-yellow-soft);">
                  <div class="kpi-label">Shop Credit Balance / Cap</div>
                  <strong class="tabular">${U.formatInr(data.party.current_credit_inr)} / ${U.formatInr(data.party.weekly_credit_cap_inr)}</strong>
                </div>
              ` : ''}
            </div>
            <h3>Your Orders (${data.orders.length})</h3>
            ${data.orders.length > 0
              ? `<div class="table-wrap mb-md"><table class="data-table"><thead><tr><th>Order ID</th><th>Date</th><th>Flavour</th><th>Qty</th><th>Total</th><th>Status</th></tr></thead><tbody>
                  ${data.orders.map(function (o) {
                    return `<tr><td>${U.escapeHtml(o.order_id)}</td><td>${U.formatShortDate(o.order_date)}</td><td>${U.escapeHtml(o.sku_id)}</td><td class="tabular">${U.escapeHtml(o.qty_packs)}</td><td class="tabular">${U.formatInr(o.total_inr)}</td><td>${U.statusBadge(o.order_status)}</td></tr>`;
                  }).join('')}
                </tbody></table></div>`
              : '<p class="tagline-italic">No orders recorded under your account yet.</p>'
            }
          </div>
        `;
      } catch (err) {
        portalHtml = `<div class="card mb-md">${U.escapeHtml(err.message)}</div>`;
      }
    }

    let activeSkus = [];
    try {
      if (App.CONFIG.isGasConfigured()) {
        const cat = await App.API.callApi('getPublicCatalog', {}, { cacheKey: 'public_catalog' });
        activeSkus = cat.activeSkus || [];
      }
    } catch (e) { /* non-fatal */ }

    root.innerHTML = `
      <div class="container py-xl">
        ${portalHtml}
        <div class="grid grid-2" style="align-items:start;">
          <div class="card-rose-frame">
            <div class="eyebrow">Pouch Feedback</div>
            <h2>Rate Your Muri Magic Pack</h2>
            <p class="tagline-italic">Loved the crunch or want more spice? Tell us below!</p>
            <form id="portal-feedback-form" class="form-grid mt-md">
              <div class="field">
                <label for="fb-batch">Pouch Batch Number (Optional if selecting flavour)</label>
                <input id="fb-batch" value="${U.escapeHtml(qrBatch)}" placeholder="e.g., MM-01-20260421-01" />
              </div>
              <div class="field">
                <label for="fb-sku">Flavour *</label>
                <select id="fb-sku" required>
                  <option value="">-- Select Flavour --</option>
                  ${activeSkus.map(function (s) {
                    return `<option value="${U.escapeHtml(s.sku_id)}">${U.escapeHtml(s.name_en)} (${U.escapeHtml(s.pack_size_g)}g)</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="form-grid form-grid-2">
                <div class="field">
                  <label for="fb-rating">Rating *</label>
                  <select id="fb-rating" required>
                    <option value="5">5 ★ — Loved the crunch!</option>
                    <option value="4">4 ★ — Very good</option>
                    <option value="3">3 ★ — Okay</option>
                    <option value="2">2 ★ — Needs improvement</option>
                    <option value="1">1 ★ — Issue with pack</option>
                  </select>
                </div>
                <div class="field">
                  <label for="fb-repeat">Order again? *</label>
                  <select id="fb-repeat">
                    <option value="true">Yes, definitely</option>
                    <option value="false">Not sure / No</option>
                  </select>
                </div>
              </div>
              <div class="field"><label for="fb-name">Your Name</label><input id="fb-name" value="${session ? U.escapeHtml(session.user.name) : ''}" placeholder="Optional" /></div>
              <div class="field"><label for="fb-comment">Your Review</label><textarea id="fb-comment" placeholder="Tell us what you loved..."></textarea></div>
              <button type="submit" class="btn btn-primary" id="fb-submit-btn">Submit Review</button>
            </form>
            <div id="fb-result" class="mt-md"></div>
          </div>
          <div class="card">
            <div class="eyebrow">Order History</div>
            <h3>Track Your Orders</h3>
            <p style="color:var(--text-secondary);">
              ${session ? 'Signed in as ' + U.escapeHtml(session.user.email) + '.' : 'Sign in or create a free customer account to track your snack orders.'}
            </p>
            ${!session ? '<a href="#/login" class="btn btn-outline">Sign In / Register</a>' : ''}
            ${qrBatch ? `<div id="qr-batch-info" class="mt-md"><div class="skeleton-line w-60"></div></div>` : ''}
          </div>
        </div>
      </div>
    `;

    if (qrBatch && App.CONFIG.isGasConfigured()) {
      App.API.callApi('lookupBatchPublic', { batch_id: qrBatch }).then(function (res) {
        const box = document.getElementById('qr-batch-info');
        if (!box) return;
        if (res.found) {
          const skuSel = document.getElementById('fb-sku');
          if (skuSel) skuSel.value = res.sku_id;
          box.innerHTML = `<div class="card" style="background:var(--brand-yellow-soft);"><strong>Verified Pack: ${U.escapeHtml(res.name_en)}</strong><div>Mfg: ${U.formatShortDate(res.mfg_date)} · Best Before: ${U.formatShortDate(res.best_before_date)}</div></div>`;
        } else {
          box.innerHTML = `<div class="badge badge-warning">Batch ${U.escapeHtml(qrBatch)} not found.</div>`;
        }
      }).catch(function () {});
    }

    document.getElementById('portal-feedback-form').onsubmit = async function (e) {
      e.preventDefault();
      const btn = document.getElementById('fb-submit-btn');
      btn.disabled = true;
      try {
        const res = await App.API.callApi('submitPublicFeedback', {
          batch_id: document.getElementById('fb-batch').value.trim(),
          sku_id: document.getElementById('fb-sku').value,
          rating_1_to_5: Number(document.getElementById('fb-rating').value),
          would_repeat: document.getElementById('fb-repeat').value === 'true',
          reviewer_name: document.getElementById('fb-name').value.trim(),
          comment: document.getElementById('fb-comment').value.trim()
        });
        document.getElementById('fb-result').innerHTML = `<div class="badge badge-success">${U.escapeHtml(res.message)}</div>`;
        e.target.reset();
        U.toast('Feedback submitted!', 'info');
      } catch (err) {
        U.toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    };
  }

  function renderContact(root, appState) {
    clearHeroTimer();
    const settings = (appState && appState.ping && appState.ping.settings) || {};
    const waHref = U.buildWhatsAppLink(settings.whatsappNumber || App.CONFIG.SOCIAL_LINKS.whatsappFallback, 'Namaskar Muri Magic! I have a question about snack orders.');
    root.innerHTML = `
      <div class="container py-xl">
        <div class="card-rose-frame" style="max-width:740px; margin:0 auto;">
          <div class="eyebrow">Contact Muri Magic Foods</div>
          <h1>We'd Love to Hear From You</h1>
          <p class="tagline-italic">Direct snack orders, society party boxes, or store enquiries in Kolkata.</p>
          <div class="grid grid-2 mt-md">
            <div class="card">
              <h4 class="title-gold">Kolkata Kitchen</h4>
              <p style="margin:0; font-size:0.9rem;">Muri Magic Foods<br/>Kolkata, West Bengal, India<br/>${U.escapeHtml(U.formatFssaiLabel(settings.fssaiNumber))}</p>
            </div>
            <div class="card">
              <h4 class="title-gold">Order &amp; Support</h4>
              <p style="margin:0 0 10px; font-size:0.9rem;">Chat directly on WhatsApp or explore flavours online.</p>
              <a class="btn btn-primary btn-sm" href="${U.escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">${App.ICONS.whatsapp()} Message on WhatsApp</a>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderLegal(root, mode) {
    clearHeroTimer();
    const isPrivacy = mode === 'privacy';
    root.innerHTML = `
      <div class="container py-xl">
        <div class="card" style="max-width:820px; margin:0 auto;">
          <div class="eyebrow">Legal &amp; Compliance</div>
          <h1>${isPrivacy ? 'Privacy & Cookie Policy' : 'Terms & Conditions'}</h1>
          ${isPrivacy ? `
            <p>Muri Magic Foods collects only the contact details needed to deliver your snack orders and verify feedback.</p>
            <ul>
              <li><strong>Browser Storage:</strong> Used strictly for your shopping bag, login session, and referral link attribution—never third-party ad tracking.</li>
              <li><strong>Customer Privacy:</strong> Order history in the customer portal is strictly isolated to your account.</li>
            </ul>
          ` : `
            <p>These terms govern orders placed with <strong>Muri Magic Foods</strong> (Kolkata, West Bengal).</p>
            <ul>
              <li><strong>Direct Orders:</strong> Online orders are billed at printed MRP (inclusive of all taxes).</li>
              <li><strong>Freshness Guarantee:</strong> Always check Best-Before dates printed on your pouch and do not consume if the seal is damaged.</li>
            </ul>
          `}
        </div>
      </div>
    `;
  }

  function renderLogin(root, appState, queryStr) {
    clearHeroTimer();
    const params = new URLSearchParams(queryStr || '');
    const needsSetup = Boolean(appState && appState.ping && appState.ping.needsInitialSetup);
    const initialTab = params.get('tab') === 'setup' && needsSetup
      ? 'setup'
      : (params.get('tab') === 'register' ? 'register' : 'login');

    root.innerHTML = `
      <div class="container py-xl">
        <div class="card-rose-frame" style="max-width:500px; margin:0 auto;">
          <div class="eyebrow">Muri Magic Account</div>
          <div class="flex gap-xs mb-md flex-wrap" id="auth-tabs">
            <button type="button" class="btn btn-sm ${initialTab === 'login' ? 'btn-primary' : 'btn-outline'}" data-tab="login">Sign In</button>
            <button type="button" class="btn btn-sm ${initialTab === 'register' ? 'btn-primary' : 'btn-outline'}" data-tab="register">Create Account</button>
            ${needsSetup ? `<button type="button" class="btn btn-sm ${initialTab === 'setup' ? 'btn-gold' : 'btn-outline'}" data-tab="setup">Founder Setup</button>` : ''}
          </div>
          <div id="auth-tab-body"></div>
        </div>
      </div>
    `;

    function mountTab(tab) {
      const body = document.getElementById('auth-tab-body');
      if (tab === 'login') {
        body.innerHTML = `
          <h2 class="mb-sm">Sign In</h2>
          <p class="tagline-italic">Customer order portal and staff login.</p>
          <form id="login-form" class="form-grid">
            <div class="field"><label for="lg-email">Email *</label><input id="lg-email" type="email" required /></div>
            <div class="field"><label for="lg-pass">Password *</label><input id="lg-pass" type="password" required /></div>
            <button type="submit" class="btn btn-primary" id="lg-btn">Sign In</button>
          </form>
        `;
        document.getElementById('login-form').onsubmit = async function (e) {
          e.preventDefault();
          const btn = document.getElementById('lg-btn');
          btn.disabled = true;
          try {
            const res = await App.API.callApi('login', {
              email: document.getElementById('lg-email').value.trim(),
              password: document.getElementById('lg-pass').value
            });
            App.API.saveSession(res);
            U.toast('Welcome back, ' + res.user.name + '!', 'info');
            window.location.hash = (res.user.role === 'ADMIN' || res.user.role === 'HELPER') ? '#/erp/dashboard' : '#/portal';
          } catch (err) {
            U.toast(err.message, 'error');
            btn.disabled = false;
          }
        };
      } else if (tab === 'register') {
        body.innerHTML = `
          <h2 class="mb-sm">Create Customer Account</h2>
          <form id="reg-form" class="form-grid">
            <div class="field">
              <label for="rg-type">Account Type *</label>
              <select id="rg-type"><option value="B2C">Snack Customer</option><option value="KIRANA">Retail Store Partner</option></select>
            </div>
            <div class="field"><label for="rg-name">Full Name *</label><input id="rg-name" required /></div>
            <div class="field"><label for="rg-shop">Shop Name (if Retail Store)</label><input id="rg-shop" /></div>
            <div class="form-grid form-grid-2">
              <div class="field"><label for="rg-phone">Mobile *</label><input id="rg-phone" required minlength="10" /></div>
              <div class="field"><label for="rg-area">Kolkata Area</label><input id="rg-area" /></div>
            </div>
            <div class="field"><label for="rg-email">Email *</label><input id="rg-email" type="email" required /></div>
            <div class="field"><label for="rg-pass">Password (min 8 chars) *</label><input id="rg-pass" type="password" required minlength="8" /></div>
            <button type="submit" class="btn btn-primary" id="rg-btn">Create Account</button>
          </form>
        `;
        document.getElementById('reg-form').onsubmit = async function (e) {
          e.preventDefault();
          const btn = document.getElementById('rg-btn');
          btn.disabled = true;
          try {
            const res = await App.API.callApi('registerCustomer', {
              accountType: document.getElementById('rg-type').value,
              name: document.getElementById('rg-name').value.trim(),
              shopName: document.getElementById('rg-shop').value.trim(),
              phone: document.getElementById('rg-phone').value.trim(),
              areaRoute: document.getElementById('rg-area').value.trim(),
              email: document.getElementById('rg-email').value.trim(),
              password: document.getElementById('rg-pass').value
            });
            App.API.saveSession(res);
            U.toast('Account created!', 'info');
            window.location.hash = '#/portal';
          } catch (err) {
            U.toast(err.message, 'error');
            btn.disabled = false;
          }
        };
      } else if (tab === 'setup' && needsSetup) {
        body.innerHTML = `
          <h2 class="mb-sm">One-Time Founder Admin Setup</h2>
          <p class="tagline-italic">Creates your MuriOps database and locks Admin bootstrap.</p>
          <form id="setup-form" class="form-grid">
            <div class="field"><label for="st-name">Founder Name *</label><input id="st-name" required /></div>
            <div class="field"><label for="st-email">Founder Email *</label><input id="st-email" type="email" required /></div>
            <div class="field"><label for="st-pass">Strong Password (min 8 chars) *</label><input id="st-pass" type="password" required minlength="8" /></div>
            <div class="form-grid form-grid-2">
              <div class="field"><label for="st-wa">Business WhatsApp</label><input id="st-wa" placeholder="10-digit mobile" /></div>
              <div class="field"><label for="st-fssai">FSSAI Reg No. (Optional)</label><input id="st-fssai" /></div>
            </div>
            <button type="submit" class="btn btn-gold" id="st-btn">Initialise Account</button>
          </form>
        `;
        document.getElementById('setup-form').onsubmit = async function (e) {
          e.preventDefault();
          const btn = document.getElementById('st-btn');
          btn.disabled = true;
          btn.textContent = 'Initialising...';
          try {
            const res = await App.API.callApi('setupInitialAdmin', {
              name: document.getElementById('st-name').value.trim(),
              email: document.getElementById('st-email').value.trim(),
              password: document.getElementById('st-pass').value,
              whatsappNumber: document.getElementById('st-wa').value.trim(),
              fssaiNumber: document.getElementById('st-fssai').value.trim()
            });
            App.API.saveSession(res);
            if (appState && appState.ping) appState.ping.needsInitialSetup = false;
            U.toast('MuriOps initialised!', 'info');
            window.location.hash = '#/erp/dashboard';
          } catch (err) {
            U.toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Initialise Account';
          }
        };
      }
    }

    mountTab(initialTab);
    document.querySelectorAll('#auth-tabs button').forEach(function (btn) {
      btn.onclick = function () {
        document.querySelectorAll('#auth-tabs button').forEach(function (b) { b.className = 'btn btn-sm btn-outline'; });
        btn.className = 'btn btn-sm ' + (btn.getAttribute('data-tab') === 'setup' ? 'btn-gold' : 'btn-primary');
        mountTab(btn.getAttribute('data-tab'));
      };
    });
  }

  App.Cart = {
    getCartCount: getCartCount,
    openCartDrawer: openCartDrawer,
    closeCartDrawer: closeCartDrawer
  };

  App.PublicViews = {
    renderHome: renderHome,
    renderFlavours: renderFlavours,
    renderFlavourDetail: renderFlavourDetail,
    renderKiranaPartners: renderKiranaPartners,
    renderAbout: renderAbout,
    renderPortal: renderPortal,
    renderContact: renderContact,
    renderLegal: renderLegal,
    renderLogin: renderLogin
  };
})(window.MuriApp);
