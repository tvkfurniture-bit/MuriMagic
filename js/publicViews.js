/**
 * ============================================================================
 * MURI MAGIC — Public Food-Category Storefront, Portal & Auth Views
 * File: frontend/js/publicViews.js
 * Depends on: js/config.js, js/api.js, js/ui.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  const U = App.UI;

  /**
   * Opens the interactive Direct Order & WhatsApp Link Modal for a chosen SKU.
   */
  function openDirectOrderModal(sku, settings) {
    const waNumber = (settings && settings.whatsappNumber) || App.CONFIG.SOCIAL_LINKS.whatsappFallback || '';
    const refParam = new URLSearchParams((window.location.hash.split('?')[1] || '')).get('ref') || '';

    U.openModal('Order ' + sku.name_en, `
      <div class="flex items-center justify-between mb-md" style="background:var(--brand-gold-soft); padding:10px 14px; border-radius:10px;">
        <div>
          <strong style="color:var(--brand-forest);">${U.escapeHtml(sku.name_en)}</strong>
          <div class="bn-text" style="font-size:0.86rem; color:var(--brand-gold);">${U.escapeHtml(sku.name_bn || '')}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-weight:800; color:var(--brand-forest);">${U.formatInr(sku.mrp_inr)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${U.escapeHtml(sku.pack_size_g)}g pack</div>
        </div>
      </div>
      <form id="public-order-form" class="form-grid">
        <div class="form-grid form-grid-2">
          <div class="field">
            <label for="ord-name">Your Name *</label>
            <input id="ord-name" required minlength="2" placeholder="e.g., Ananya Chatterjee" />
          </div>
          <div class="field">
            <label for="ord-phone">WhatsApp / Mobile Number *</label>
            <input id="ord-phone" required minlength="10" maxlength="15" placeholder="10-digit mobile number" />
          </div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="field">
            <label for="ord-qty">Number of Packs *</label>
            <input id="ord-qty" type="number" min="1" max="200" value="4" required />
          </div>
          <div class="field">
            <label for="ord-area">Kolkata Area / Locality *</label>
            <input id="ord-area" required placeholder="e.g., Salt Lake / Ballygunge" />
          </div>
        </div>
        <div class="field">
          <label for="ord-notes">Delivery Note (Optional)</label>
          <input id="ord-notes" placeholder="Preferred delivery time or society gate note" />
        </div>
        <div id="ord-total-box" style="padding:10px 12px; background:var(--brand-forest-soft); border-radius:8px; font-weight:700; color:var(--brand-forest);">
          Order Total (MRP): ${U.formatInr(Number(sku.mrp_inr || 0) * 4)}
        </div>
        <button type="submit" class="btn btn-primary" id="ord-submit-btn">Place Order &amp; Open WhatsApp</button>
      </form>
    `, function () {
      const qtyInput = document.getElementById('ord-qty');
      const totalBox = document.getElementById('ord-total-box');
      qtyInput.oninput = function () {
        const q = Math.max(1, Number(qtyInput.value || 1));
        totalBox.textContent = 'Order Total (MRP): ' + U.formatInr(q * Number(sku.mrp_inr || 0));
      };

      document.getElementById('public-order-form').onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById('ord-submit-btn');
        btn.disabled = true;
        btn.textContent = 'Recording Order...';

        const payload = {
          sku_id: sku.sku_id,
          customer_name: document.getElementById('ord-name').value.trim(),
          customer_phone: document.getElementById('ord-phone').value.trim(),
          qty_packs: Number(qtyInput.value || 1),
          delivery_area: document.getElementById('ord-area').value.trim(),
          notes: document.getElementById('ord-notes').value.trim(),
          channel: 'WHATSAPP',
          ref_code: refParam
        };

        try {
          const res = await App.API.callApi('submitPublicOrderIntent', payload);
          const targetWa = res.whatsappNumber || waNumber;
          const msg = [
            'Namaskar Muri Magic!',
            'Order Ref: ' + res.order.order_id,
            'Flavour: ' + sku.name_en + ' (' + sku.pack_size_g + 'g)',
            'Qty: ' + res.order.qty_packs + ' packs',
            'Total MRP: ₹' + res.order.total_inr,
            'Name: ' + payload.customer_name,
            'Area: ' + payload.delivery_area
          ].join('\n');
          const waHref = U.buildWhatsAppLink(targetWa, msg);

          document.getElementById('modal-body').innerHTML = `
            <div style="text-align:center; padding: 12px 0;">
              <div class="badge badge-success mb-sm">Order Recorded: ${U.escapeHtml(res.order.order_id)}</div>
              <h3>Tap below to confirm on WhatsApp</h3>
              <p class="tagline-italic">No paid WhatsApp bot needed — your order details are pre-filled cleanly.</p>
              <a class="btn btn-primary mt-md" href="${U.escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">Send Order on WhatsApp</a>
            </div>
          `;
          U.toast('Order ' + res.order.order_id + ' logged!', 'info');
        } catch (err) {
          U.toast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Place Order & Open WhatsApp';
        }
      };
    });
  }

  function renderProductCard(sku, settings) {
    const stockBadge = sku.available_packs > 0
      ? `<span class="badge badge-success">${U.escapeHtml(sku.available_packs)} fresh packs ready</span>`
      : `<span class="badge badge-gold">Fresh Batch on Request</span>`;

    const shareMsg = `Try Muri Magic "${sku.name_en}" (${sku.pack_size_g}g @ ₹${sku.mrp_inr}) — Crunch Light, Snack Bright! ${window.location.href.split('#')[0]}#/flavour/${sku.sku_id}`;
    const shareHref = U.buildWhatsAppLink('', shareMsg);

    return `
      <article class="product-card" data-sku="${U.escapeHtml(sku.sku_id)}">
        <div>
          <div class="pouch-stage">
            <span class="weight-badge">${U.escapeHtml(sku.pack_size_g)}g</span>
            <span class="price-badge">${U.formatInr(sku.mrp_inr)}</span>
            ${App.ILLUSTRATIONS.pouchCardSvg(sku.shelf_type)}
          </div>
          <div class="flex items-center justify-between gap-xs mb-sm">
            ${stockBadge}
            <span style="font-size:0.74rem; color:var(--text-muted);">${U.escapeHtml(sku.shelf_life_days)}d Best-Before</span>
          </div>
          <h3 style="margin-bottom:2px;">${U.escapeHtml(sku.name_en)}</h3>
          <div class="bn-text title-gold" style="font-size:0.95rem; margin-bottom:6px;">${U.escapeHtml(sku.name_bn || '')}</div>
          <p style="font-size:0.88rem; color:var(--text-muted); margin-top:0;">${U.escapeHtml(sku.description_en || '')}</p>
        </div>
        <div class="flex flex-wrap gap-xs mt-md">
          <button type="button" class="btn btn-primary btn-sm js-order-sku" data-sku="${U.escapeHtml(sku.sku_id)}" style="flex:1;">Order Pack</button>
          <a class="btn btn-outline btn-sm" href="#/flavour/${U.escapeHtml(sku.sku_id)}">Details</a>
          <a class="btn btn-rose btn-sm" href="${U.escapeHtml(shareHref)}" target="_blank" rel="noopener noreferrer" aria-label="Share ${U.escapeHtml(sku.name_en)} on WhatsApp">Share</a>
        </div>
      </article>
    `;
  }

  function wireCatalogEvents(skus, settings) {
    const map = {};
    (skus || []).forEach(function (s) { map[s.sku_id] = s; });
    document.querySelectorAll('.js-order-sku').forEach(function (btn) {
      btn.onclick = function () {
        const sku = map[btn.getAttribute('data-sku')];
        if (sku) openDirectOrderModal(sku, settings);
      };
    });
  }

  async function renderBackendNoticeBanner() {
    if (!App.CONFIG.isGasConfigured()) {
      return `
        <div class="container mt-md">
          <div class="card-rose-frame flex items-center justify-between flex-wrap gap-md" style="padding:14px 20px;">
            <div>
              <strong style="color:var(--brand-forest);">Backend Connection Needed:</strong>
              <span style="color:var(--text-secondary); font-size:0.9rem;">Connect your deployed Google Apps Script URL to load live flavours, batch verification, and MuriOps ERP.</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-connect-gas">Connect Google Backend</button>
          </div>
        </div>
      `;
    }
    return '';
  }

  async function renderHome(root, appState) {
    root.innerHTML = `<div class="container py-xl">${U.skeletonGrid(3)}</div>`;
    let catalog = null;
    let connectError = '';

    if (App.CONFIG.isGasConfigured()) {
      try {
        catalog = await App.API.callApi('getPublicCatalog', {}, { cacheKey: 'public_catalog' });
      } catch (err) {
        connectError = err.message;
      }
    }

    const activeSkus = (catalog && catalog.activeSkus) || [];
    const settings = (catalog && catalog.settings) || {};
    const reviews = (catalog && catalog.approvedReviews) || [];
    const needsSetup = appState && appState.ping && appState.ping.needsInitialSetup;
    const noticeBanner = await renderBackendNoticeBanner();

    root.innerHTML = `
      ${noticeBanner}
      ${needsSetup ? `
        <div class="container mt-md">
          <div class="card" style="background:var(--brand-gold-soft); border-color:var(--brand-gold);">
            <div class="flex items-center justify-between flex-wrap gap-md">
              <div>
                <strong style="color:var(--brand-forest);">First-Time Setup Ready:</strong>
                <span>Create your Founder Admin account to initialise MuriOps ERP and your 54-SKU sheet.</span>
              </div>
              <a href="#/login?tab=setup" class="btn btn-gold btn-sm">Initialise Founder Account</a>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- HERO SECTION -->
      <section class="hero-section">
        <div class="container hero-grid">
          <div>
            <span class="eyebrow">Kolkata Artisanal Roasted Snacks</span>
            <h1 class="hero-title">MURI MAGIC</h1>
            <div class="hero-subtitle-gold">Hand-Roasted 1 kg Small-Batch Puffed Rice Snacks</div>
            <p class="tagline-italic" style="font-size:1.1rem; margin-bottom:12px;">"Crunch Light, Snack Bright"</p>
            <p class="hero-lead">
              Light, crisp, hygienically sealed in transparent stand-up pouches with bilingual English &amp; Bengali labels.
              Every batch is weighed in grams, cooled for a full 45 minutes before sealing, and batch-coded for freshness.
            </p>
            <div class="flex flex-wrap gap-sm">
              <a href="#/flavours" class="btn btn-primary">Explore Launch Flavours</a>
              <a href="#/kirana-partners" class="btn btn-rose">Kirana Partner (32% Margin)</a>
              <a href="#/about" class="btn btn-outline">Verify Pouch Batch ID</a>
            </div>
            <div class="hero-trust-strip">
              <span class="trust-chip">1 kg Precision Batches</span>
              <span class="trust-chip">45-Min Cooling Gate</span>
              <span class="trust-chip">${U.escapeHtml(settings.fssaiNumber || 'FSSAI Basic Reg')}</span>
              <span class="trust-chip">20g–30g Packs · ₹10–₹25</span>
            </div>
          </div>
          <div>
            ${App.ILLUSTRATIONS.heroShowcase()}
          </div>
        </div>
      </section>

      <!-- LAUNCH FLAVOURS -->
      <section class="container mb-lg">
        <div class="flex items-center justify-between flex-wrap gap-sm mb-md">
          <div>
            <div class="eyebrow">4-SKU Controlled Launch</div>
            <h2>Active Launch Flavours</h2>
            <p class="tagline-italic" style="margin:0;">
              Validated from our ${U.escapeHtml((catalog && catalog.totalModeledSkus) || 54)}-flavour roadmap (${U.escapeHtml((catalog && catalog.pipelineSkuCount) || 50)} recipes in pipeline).
            </p>
          </div>
          <a href="#/flavours" class="btn btn-outline btn-sm">View Full Catalogue</a>
        </div>
        ${connectError ? U.emptyState('Could Not Load Live Catalogue', connectError, '<button type="button" class="btn btn-primary btn-sm" id="retry-cat-btn">Retry</button>') :
          activeSkus.length > 0
            ? `<div class="grid grid-4">${activeSkus.map(function (s) { return renderProductCard(s, settings); }).join('')}</div>`
            : U.emptyState(
                'Connect Backend or Activate Launch SKUs',
                'Once connected to your Google Sheet, your 4 active launch flavours will appear here automatically with live FIFO availability.',
                '<a href="#/login" class="btn btn-primary btn-sm">Sign In / Setup</a>'
              )
        }
      </section>

      <!-- HOW OUR 1 KG KITCHEN WORKS -->
      <section class="container mt-lg mb-lg">
        <div class="card-rose-frame">
          <div class="eyebrow">Hygiene &amp; Freshness Standard</div>
          <h2>How Every Muri Magic Batch Is Made</h2>
          <p class="tagline-italic mb-md">Zero warm-sealing shortcuts. Any pack sealed under 45 minutes cooling is automatically rejected in MuriOps.</p>
          ${App.ILLUSTRATIONS.kitchenWorkflowSvg()}
          <div class="grid grid-3 mt-md">
            <div class="card">
              <h4 class="title-gold">45–60 Day Honest Shelf Life</h4>
              <p style="font-size:0.88rem; color:var(--text-muted); margin:0;">60 days for dry salty flavours, 45 days for jaggery blends, and 25 days for delicate aromas like Gondhoraj Lime.</p>
            </div>
            <div class="card">
              <h4 class="title-gold">Strict First-In, First-Out</h4>
              <p style="font-size:0.88rem; color:var(--text-muted); margin:0;">Older released batches always ship first, and expired stock is automatically quarantined.</p>
            </div>
            <div class="card">
              <h4 class="title-gold">Bilingual Batch Traceability</h4>
              <p style="font-size:0.88rem; color:var(--text-muted); margin:0;">Scan the QR code on any pouch to verify Manufacturing Date, Best-Before Date, and share feedback.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- GENUINE VERIFIED REVIEWS (NEVER FABRICATED) -->
      <section class="container mt-lg mb-lg">
        <div class="flex items-center justify-between flex-wrap gap-sm mb-md">
          <div>
            <div class="eyebrow">Real Customer Feedback</div>
            <h2>Verified Pouch Reviews</h2>
          </div>
          <a href="#/portal" class="btn btn-outline btn-sm">Rate Your Pouch Batch</a>
        </div>
        ${reviews.length > 0
          ? `<div class="grid grid-3">
              ${reviews.slice(0, 6).map(function (r) {
                return `
                  <div class="card">
                    <div class="flex justify-between items-center mb-sm">
                      <strong style="color:var(--brand-forest);">${U.escapeHtml(r.reviewer_name)}</strong>
                      <span class="badge badge-gold">${'★'.repeat(r.rating_1_to_5)} (${r.rating_1_to_5}/5)</span>
                    </div>
                    <p style="font-size:0.9rem; color:var(--text-secondary); margin:0 0 8px;">"${U.escapeHtml(r.comment || 'Crisp and fresh!')}"</p>
                    <div style="font-size:0.76rem; color:var(--text-muted);">
                      ${r.verified_batch ? '<span class="badge badge-success">Verified Batch</span>' : ''} · ${U.formatShortDate(r.date)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
          : `<div class="card" style="border-style:dashed; border-color:var(--border-rose);">
              <p class="tagline-italic" style="margin:0;">
                <strong>Placeholder for Verified Feedback:</strong> We never publish fabricated reviews. Genuine ratings submitted via pouch QR codes appear here once approved by Muri Magic Foods.
              </p>
            </div>`
        }
      </section>

      <!-- FAQS & CONVERSION CTA -->
      <section class="container mt-lg">
        <div class="grid grid-2">
          <div class="card">
            <div class="eyebrow">Frequently Asked Questions</div>
            <h3>Quick Answers</h3>
            <details class="mb-sm" open>
              <summary style="font-weight:700; cursor:pointer; color:var(--brand-forest);">How do I order packs directly?</summary>
              <p style="font-size:0.88rem; color:var(--text-muted);">Click "Order Pack" on any active flavour to generate an instant WhatsApp order message at MRP (₹10–₹25).</p>
            </details>
            <details class="mb-sm">
              <summary style="font-weight:700; cursor:pointer; color:var(--brand-forest);">How does Kirana shop consignment work?</summary>
              <p style="font-size:0.88rem; color:var(--text-muted);">Zero upfront risk. You earn a 32% retailer margin (68% MRP distributor price) and pay weekly only for sold packs.</p>
            </details>
            <details>
              <summary style="font-weight:700; cursor:pointer; color:var(--brand-forest);">Are the pouches labelled in Bengali?</summary>
              <p style="font-size:0.88rem; color:var(--text-muted);">Yes! Every stand-up pouch carries a printed English &amp; Bengali sticker label with Batch No., Mfg Date, and Best-Before Date.</p>
            </details>
          </div>
          <div class="card-rose-frame flex" style="flex-direction:column; justify-content:center;">
            <div class="eyebrow">Stock Muri Magic in Your Shop</div>
            <h3>Kolkata Kirana Partners Wanted</h3>
            <p style="color:var(--text-secondary);">Start with a small weekly test tray. Pay only for what sells, restocked every week by our Kolkata route team.</p>
            <div class="flex flex-wrap gap-sm mt-sm">
              <a href="#/kirana-partners" class="btn btn-primary">Apply as Kirana Partner</a>
              <a href="#/contact" class="btn btn-outline">Contact Us</a>
            </div>
          </div>
        </div>
      </section>
    `;

    const connBtn = document.getElementById('btn-connect-gas');
    if (connBtn) connBtn.onclick = U.openBackendSetupModal;
    const retryBtn = document.getElementById('retry-cat-btn');
    if (retryBtn) retryBtn.onclick = function () { renderHome(root, appState); };
    wireCatalogEvents(activeSkus, settings);
  }

  async function renderFlavours(root) {
    root.innerHTML = `<div class="container py-xl">${U.skeletonGrid(4)}</div>`;
    let catalog = { activeSkus: [], settings: {}, pipelineSkuCount: 50, totalModeledSkus: 54 };
    try {
      if (App.CONFIG.isGasConfigured()) {
        catalog = await App.API.callApi('getPublicCatalog', {}, { cacheKey: 'public_catalog' });
      }
    } catch (err) {
      U.toast(err.message, 'error');
    }

    const skus = catalog.activeSkus || [];
    const settings = catalog.settings || {};

    root.innerHTML = `
      <div class="container py-xl">
        <div class="flex items-center justify-between flex-wrap gap-md mb-lg">
          <div>
            <div class="eyebrow">Small-Batch Kolkata Snacks</div>
            <h1>Launch Flavour Catalogue</h1>
            <p class="tagline-italic" style="margin:0;">Showing ${skus.length} active validation flavours out of ${U.escapeHtml(catalog.totalModeledSkus || 54)} modeled recipes.</p>
          </div>
          <div class="flex flex-wrap gap-xs" id="flavour-filters">
            <button type="button" class="btn btn-primary btn-sm" data-filter="ALL">All</button>
            <button type="button" class="btn btn-outline btn-sm" data-filter="DRY_SALTY">Dry Salty (60d)</button>
            <button type="button" class="btn btn-outline btn-sm" data-filter="JAGGERY">Jaggery (45d)</button>
            <button type="button" class="btn btn-outline btn-sm" data-filter="FRAGILE">Fragile Aroma (25d)</button>
          </div>
        </div>
        <div id="catalogue-grid" class="grid grid-4">
          ${skus.length > 0 ? skus.map(function (s) { return renderProductCard(s, settings); }).join('') : U.emptyState('No Active SKUs Loaded', 'Connect the Google Apps Script backend to load live SKUs.', '')}
        </div>
      </div>
    `;

    wireCatalogEvents(skus, settings);
    document.querySelectorAll('#flavour-filters button').forEach(function (btn) {
      btn.onclick = function () {
        document.querySelectorAll('#flavour-filters button').forEach(function (b) {
          b.className = 'btn btn-outline btn-sm';
        });
        btn.className = 'btn btn-primary btn-sm';
        const f = btn.getAttribute('data-filter');
        const filtered = f === 'ALL' ? skus : skus.filter(function (s) { return s.shelf_type === f; });
        const grid = document.getElementById('catalogue-grid');
        grid.innerHTML = filtered.length > 0
          ? filtered.map(function (s) { return renderProductCard(s, settings); }).join('')
          : U.emptyState('No Flavours in This Category', 'Try selecting "All" to view active launch packs.', '');
        wireCatalogEvents(filtered, settings);
      };
    });
  }

  async function renderFlavourDetail(root, skuId) {
    root.innerHTML = `<div class="container py-xl">${U.skeletonGrid(2)}</div>`;
    let catalog = { activeSkus: [], settings: {}, approvedReviews: [] };
    try {
      catalog = await App.API.callApi('getPublicCatalog', {}, { cacheKey: 'public_catalog' });
    } catch (err) {
      root.innerHTML = `<div class="container py-xl">${U.emptyState('Unable to Load Flavour', err.message, '<a href="#/flavours" class="btn btn-primary btn-sm">Back to Catalogue</a>')}</div>`;
      return;
    }

    const sku = (catalog.activeSkus || []).find(function (s) { return s.sku_id === skuId; });
    if (!sku) {
      root.innerHTML = `<div class="container py-xl">${U.emptyState('Flavour Not Found', 'This flavour may still be in our 54-SKU R&D pipeline.', '<a href="#/flavours" class="btn btn-primary btn-sm">Browse Active Flavours</a>')}</div>`;
      return;
    }

    const skuReviews = (catalog.approvedReviews || []).filter(function (r) { return r.sku_id === sku.sku_id; });
    const shareHref = U.buildWhatsAppLink('', 'Check out Muri Magic ' + sku.name_en + ' (' + sku.pack_size_g + 'g @ ₹' + sku.mrp_inr + ') ' + window.location.href);

    root.innerHTML = `
      <div class="container py-xl">
        <a href="#/flavours" class="btn btn-outline btn-sm mb-md">← Back to Flavours</a>
        <div class="card-rose-frame grid grid-2" style="align-items:center;">
          <div class="pouch-stage" style="min-height:260px; margin:0;">
            <span class="weight-badge">${U.escapeHtml(sku.pack_size_g)}g Pouch</span>
            <span class="price-badge">MRP ${U.formatInr(sku.mrp_inr)}</span>
            ${App.ILLUSTRATIONS.pouchCardSvg(sku.shelf_type)}
          </div>
          <div>
            <div class="eyebrow">${U.escapeHtml(sku.series)} SERIES · ${U.escapeHtml(sku.sku_id)}</div>
            <h1>${U.escapeHtml(sku.name_en)}</h1>
            <div class="bn-text title-gold" style="font-size:1.25rem; margin-bottom:10px;">${U.escapeHtml(sku.name_bn || '')}</div>
            <p style="color:var(--text-secondary);">${U.escapeHtml(sku.description_en || '')}</p>
            <div class="grid grid-2 mt-md mb-md" style="gap:10px;">
              <div class="card" style="padding:12px;">
                <div class="kpi-label">Shelf Life</div>
                <strong style="color:var(--brand-forest);">${U.escapeHtml(sku.shelf_life_days)} Days Best-Before</strong>
              </div>
              <div class="card" style="padding:12px;">
                <div class="kpi-label">Availability</div>
                <strong style="color:var(--brand-forest);">${sku.available_packs > 0 ? U.escapeHtml(sku.available_packs) + ' Packs Ready' : 'Fresh Batch on Request'}</strong>
              </div>
            </div>
            <div class="flex flex-wrap gap-sm">
              <button type="button" class="btn btn-primary" id="detail-order-btn">Order via WhatsApp</button>
              <a class="btn btn-rose" href="${U.escapeHtml(shareHref)}" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
              <a class="btn btn-outline" href="#/portal">Rate This Flavour</a>
            </div>
          </div>
        </div>
        <div class="mt-lg">
          <h3>Customer Feedback for ${U.escapeHtml(sku.name_en)}</h3>
          ${skuReviews.length > 0
            ? `<div class="grid grid-3 mt-sm">${skuReviews.map(function (r) {
                return `<div class="card"><strong>${U.escapeHtml(r.reviewer_name)}</strong> · ${'★'.repeat(r.rating_1_to_5)}<p class="tagline-italic">${U.escapeHtml(r.comment)}</p></div>`;
              }).join('')}</div>`
            : `<div class="card mt-sm"><p class="tagline-italic" style="margin:0;">No verified reviews published for this flavour yet.</p></div>`
          }
        </div>
      </div>
    `;

    document.getElementById('detail-order-btn').onclick = function () {
      openDirectOrderModal(sku, catalog.settings || {});
    };
  }

  function renderKiranaPartners(root) {
    root.innerHTML = `
      <div class="container py-xl">
        <div class="grid grid-2" style="align-items:start;">
          <div>
            <div class="eyebrow">B2B Consignment Partnership</div>
            <h1>Partner With Muri Magic — 32% Retailer Margin</h1>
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
              <div class="field">
                <label for="kp-shop">Shop / Store Name *</label>
                <input id="kp-shop" required placeholder="e.g., Ma Kali Bhandar" />
              </div>
              <div class="field">
                <label for="kp-contact">Owner / Contact Name *</label>
                <input id="kp-contact" required placeholder="e.g., Subrata Dey" />
              </div>
              <div class="form-grid form-grid-2">
                <div class="field">
                  <label for="kp-phone">Mobile / WhatsApp *</label>
                  <input id="kp-phone" required minlength="10" placeholder="10-digit number" />
                </div>
                <div class="field">
                  <label for="kp-area">Kolkata Area / Locality *</label>
                  <input id="kp-area" required placeholder="e.g., Behala / Dum Dum" />
                </div>
              </div>
              <div class="field">
                <label for="kp-notes">Notes (Optional)</label>
                <textarea id="kp-notes" placeholder="Preferred visit day or pack sizes (₹10 / ₹15 / ₹20)"></textarea>
              </div>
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
    root.innerHTML = `
      <div class="container py-xl">
        <div class="grid grid-2" style="align-items:start;">
          <div class="card">
            <div class="eyebrow">About Muri Magic Foods</div>
            <h1>Kolkata Home-Kitchen Craft, Built With ERP Discipline</h1>
            <p style="color:var(--text-secondary);">
              Muri Magic began with a simple idea in Kolkata: everyday puffed rice snacks deserve restaurant-grade hygiene,
              precise flavour consistency, and transparent batch traceability.
            </p>
            <ul style="color:var(--text-secondary); padding-left:20px;">
              <li><strong>1 kg Precision Batches:</strong> Every spice, jaggery, and oil is weighed in grams.</li>
              <li><strong>45-Minute Cooling Standard:</strong> Packs are never sealed warm, preserving crunch naturally.</li>
              <li><strong>FSSAI Basic Registration:</strong> 6-month supplier bill retention &amp; full batch recall traceability.</li>
            </ul>
          </div>
          <div class="card-rose-frame">
            <div class="eyebrow">FSSAI Batch Freshness Verifier</div>
            <h3>Verify Your Pouch Batch Number</h3>
            <p class="tagline-italic" style="font-size:0.88rem;">Enter the Batch ID printed on your Muri Magic sticker label (e.g., MM-01-20260421-01).</p>
            <form id="batch-lookup-form" class="flex gap-sm mt-md">
              <input id="lookup-batch-id" class="field" style="flex:1; min-height:44px; padding:0 12px; border:1px solid #D5D0C5; border-radius:8px;" required placeholder="Enter Batch ID" />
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
          <div class="card" style="background:var(--brand-forest-soft);">
            <div class="flex justify-between items-center mb-sm">
              <strong>${U.escapeHtml(res.name_en)}</strong>
              ${res.is_expired ? '<span class="badge badge-danger">EXPIRED</span>' : U.statusBadge(res.qc_decision)}
            </div>
            <div style="font-size:0.86rem;">
              <div><strong>Batch ID:</strong> ${U.escapeHtml(res.batch_id)}</div>
              <div><strong>Manufactured:</strong> ${U.formatShortDate(res.mfg_date)}</div>
              <div><strong>Best Before:</strong> ${U.formatShortDate(res.best_before_date)}</div>
              <div><strong>Cooling Verified:</strong> ${U.escapeHtml(res.cooling_minutes)} mins</div>
            </div>
          </div>
        `;
      } catch (err) {
        box.innerHTML = `<div class="badge badge-danger">${U.escapeHtml(err.message)}</div>`;
      }
    };
  }

  async function renderPortal(root, queryStr) {
    const params = new URLSearchParams(queryStr || '');
    const qrBatch = (params.get('batch') || params.get('b') || '').toUpperCase();
    const session = App.API.getSession();

    let portalHtml = '';
    if (session && (session.user.role === 'CUSTOMER' || session.user.role === 'ADMIN')) {
      try {
        const data = await App.API.callApi('getCustomerPortalData', {});
        portalHtml = `
          <div class="card mb-lg">
            <div class="flex justify-between items-center flex-wrap gap-sm mb-md">
              <div>
                <div class="eyebrow">Signed In: ${U.escapeHtml(session.user.role)}</div>
                <h2 style="margin:0;">Welcome, ${U.escapeHtml(session.user.name)}</h2>
                ${data.party ? `<div class="tagline-italic">${U.escapeHtml(data.party.name)} · ${U.escapeHtml(data.party.party_type)}</div>` : ''}
              </div>
              ${data.party && data.party.party_type === 'KIRANA' ? `
                <div class="card" style="padding:10px 16px; background:var(--brand-gold-soft);">
                  <div class="kpi-label">Current Credit Balance / Cap</div>
                  <strong class="tabular" style="color:var(--brand-forest);">${U.formatInr(data.party.current_credit_inr)} / ${U.formatInr(data.party.weekly_credit_cap_inr)}</strong>
                </div>
              ` : ''}
            </div>
            <h3>Your Direct Orders (${data.orders.length})</h3>
            ${data.orders.length > 0
              ? `<div class="table-wrap mb-md"><table class="data-table"><thead><tr><th>Order ID</th><th>Date</th><th>Flavour</th><th>Qty</th><th>Total</th><th>Status</th></tr></thead><tbody>
                  ${data.orders.map(function (o) {
                    return `<tr><td>${U.escapeHtml(o.order_id)}</td><td>${U.formatShortDate(o.order_date)}</td><td>${U.escapeHtml(o.sku_id)}</td><td class="tabular">${U.escapeHtml(o.qty_packs)}</td><td class="tabular">${U.formatInr(o.total_inr)}</td><td>${U.statusBadge(o.order_status)}</td></tr>`;
                  }).join('')}
                </tbody></table></div>`
              : '<p class="tagline-italic">No direct orders recorded under your account yet.</p>'
            }
            ${data.consignments.length > 0 ? `
              <h3>Your Kirana Consignment Statements</h3>
              <div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>SKU</th><th>Sold</th><th>Due</th><th>Paid</th><th>Closing Stock</th></tr></thead><tbody>
                ${data.consignments.map(function (c) {
                  return `<tr><td>${U.formatShortDate(c.visit_date)}</td><td>${U.escapeHtml(c.sku_id)}</td><td class="tabular">${U.escapeHtml(c.sold_packs)}</td><td class="tabular">${U.formatInr(c.amount_due_inr)}</td><td class="tabular">${U.formatInr(c.cash_collected_inr)}</td><td class="tabular">${U.escapeHtml(c.closing_stock_packs)}</td></tr>`;
                }).join('')}
              </tbody></table></div>
            ` : ''}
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
            <div class="eyebrow">Pouch QR Validation Feedback</div>
            <h2>Rate Your Muri Magic Pack</h2>
            <p class="tagline-italic">Your honest rating directly contributes 15% + repeat score to our Hero-SKU validation.</p>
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
                  <label for="fb-rating">Rating (1 to 5 Stars) *</label>
                  <select id="fb-rating" required>
                    <option value="5">5 ★ — Loved the crunch!</option>
                    <option value="4">4 ★ — Very good</option>
                    <option value="3">3 ★ — Okay</option>
                    <option value="2">2 ★ — Needs improvement</option>
                    <option value="1">1 ★ — Issue with pack</option>
                  </select>
                </div>
                <div class="field">
                  <label for="fb-repeat">Would you buy again? *</label>
                  <select id="fb-repeat">
                    <option value="true">Yes, definitely</option>
                    <option value="false">Not sure / No</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="fb-name">Your Name</label>
                <input id="fb-name" value="${session ? U.escapeHtml(session.user.name) : ''}" placeholder="Optional" />
              </div>
              <div class="field">
                <label for="fb-comment">Feedback on Crunch, Flavour &amp; Seal</label>
                <textarea id="fb-comment" placeholder="Tell us what you loved or what we can improve..."></textarea>
              </div>
              <button type="submit" class="btn btn-primary" id="fb-submit-btn">Submit Verified Feedback</button>
            </form>
            <div id="fb-result" class="mt-md"></div>
          </div>
          <div class="card">
            <div class="eyebrow">Customer &amp; Shop Portal</div>
            <h3>Track Orders or Consignment Statements</h3>
            <p style="color:var(--text-secondary);">
              ${session ? 'You are signed in as ' + U.escapeHtml(session.user.email) + '.' : 'Sign in or create a free portal account to view your direct order history or Kirana shop weekly balances.'}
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
          box.innerHTML = `
            <div class="card" style="background:var(--brand-forest-soft);">
              <strong>Scanned Batch Verified: ${U.escapeHtml(res.name_en)}</strong>
              <div style="font-size:0.85rem;">Mfg: ${U.formatShortDate(res.mfg_date)} · Best Before: ${U.formatShortDate(res.best_before_date)}</div>
            </div>
          `;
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

  function renderContact(root) {
    root.innerHTML = `
      <div class="container py-xl">
        <div class="card-rose-frame" style="max-width:720px; margin:0 auto;">
          <div class="eyebrow">Contact Muri Magic Foods</div>
          <h1>Get in Touch (Kolkata)</h1>
          <p class="tagline-italic">For direct orders, housing-society group orders, office pantries, or Kirana partnerships.</p>
          <div class="grid grid-2 mt-md">
            <div class="card">
              <h4 class="title-gold">Kitchen &amp; Business</h4>
              <p style="margin:0; font-size:0.9rem;">Muri Magic Foods<br/>Kolkata, West Bengal, India<br/>Sole Proprietorship · FSSAI Basic Reg</p>
            </div>
            <div class="card">
              <h4 class="title-gold">Quick Channels</h4>
              <p style="margin:0; font-size:0.9rem;">Use our <a href="#/kirana-partners">Kirana Partner Form</a> or place a <a href="#/flavours">WhatsApp Direct Order</a> anytime.</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderLegal(root, mode) {
    const isPrivacy = mode === 'privacy';
    root.innerHTML = `
      <div class="container py-xl">
        <div class="card" style="max-width:820px; margin:0 auto;">
          <div class="eyebrow">Legal &amp; Compliance</div>
          <h1>${isPrivacy ? 'Privacy & Cookie Policy' : 'Terms & Conditions'}</h1>
          ${isPrivacy ? `
            <p>Muri Magic Foods collects only the contact details needed to fulfil snack orders, Kirana consignment deliveries, and verified batch feedback.</p>
            <ul>
              <li><strong>Browser Storage:</strong> We use localStorage strictly for your active login token, cached offline field route data, and unsynced offline entries—never for third-party ad tracking.</li>
              <li><strong>Data Isolation:</strong> Customer and Kirana portal accounts can view only their own order and consignment history.</li>
              <li><strong>FSSAI Records:</strong> Supplier purchase records are retained for at least 6 months for food-safety compliance.</li>
            </ul>
          ` : `
            <p>These terms govern purchases and Kirana consignment placements with <strong>Muri Magic Foods</strong> (Kolkata, West Bengal).</p>
            <ul>
              <li><strong>Direct Orders:</strong> B2C orders via WhatsApp, Instagram, Facebook, or Web are billed at printed MRP.</li>
              <li><strong>Kirana Consignment:</strong> Distributor billing is 68% of MRP (32% retailer margin), reconciled weekly on actual sold packs (<code>Sold = Placed − Remaining</code>) with a strict 1-week credit cap.</li>
              <li><strong>Freshness Guarantee:</strong> Always check Best-Before dates (45–60 days standard; 25 days fragile flavours). Do not consume if pouch seal is broken.</li>
            </ul>
          `}
        </div>
      </div>
    `;
  }

  function renderLogin(root, appState, queryStr) {
    const params = new URLSearchParams(queryStr || '');
    const needsSetup = Boolean(appState && appState.ping && appState.ping.needsInitialSetup);
    const initialTab = params.get('tab') === 'setup' && needsSetup
      ? 'setup'
      : (params.get('tab') === 'register' ? 'register' : 'login');

    root.innerHTML = `
      <div class="container py-xl">
        <div class="card-rose-frame" style="max-width:500px; margin:0 auto;">
          <div class="eyebrow">Muri Magic &amp; MuriOps Access</div>
          <div class="flex gap-xs mb-md flex-wrap" id="auth-tabs">
            <button type="button" class="btn btn-sm ${initialTab === 'login' ? 'btn-primary' : 'btn-outline'}" data-tab="login">Sign In</button>
            <button type="button" class="btn btn-sm ${initialTab === 'register' ? 'btn-primary' : 'btn-outline'}" data-tab="register">Customer / Kirana Sign Up</button>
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
          <p class="tagline-italic">Founder Admin, Helper, and Customer/Kirana Portal login.</p>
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
          <h2 class="mb-sm">Create Customer / Kirana Account</h2>
          <form id="reg-form" class="form-grid">
            <div class="field">
              <label for="rg-type">Account Type *</label>
              <select id="rg-type"><option value="B2C">Direct Customer (B2C)</option><option value="KIRANA">Kirana Shop Partner</option></select>
            </div>
            <div class="field"><label for="rg-name">Full Name *</label><input id="rg-name" required /></div>
            <div class="field"><label for="rg-shop">Shop Name (if Kirana)</label><input id="rg-shop" /></div>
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
          <p class="tagline-italic">Creates your MuriOps Spreadsheet, 54-SKU schema, and locks Admin bootstrap.</p>
          <form id="setup-form" class="form-grid">
            <div class="field"><label for="st-name">Founder Name *</label><input id="st-name" required /></div>
            <div class="field"><label for="st-email">Founder Email *</label><input id="st-email" type="email" required /></div>
            <div class="field"><label for="st-pass">Strong Password (min 8 chars) *</label><input id="st-pass" type="password" required minlength="8" /></div>
            <div class="form-grid form-grid-2">
              <div class="field"><label for="st-wa">Business WhatsApp</label><input id="st-wa" placeholder="10-digit mobile" /></div>
              <div class="field"><label for="st-fssai">FSSAI Reg No. (Optional)</label><input id="st-fssai" /></div>
            </div>
            <button type="submit" class="btn btn-gold" id="st-btn">Initialise MuriOps ERP</button>
          </form>
        `;
        document.getElementById('setup-form').onsubmit = async function (e) {
          e.preventDefault();
          const btn = document.getElementById('st-btn');
          btn.disabled = true;
          btn.textContent = 'Initialising Sheets & Triggers...';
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
            U.toast('MuriOps ERP initialised!', 'info');
            window.location.hash = '#/erp/dashboard';
          } catch (err) {
            U.toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Initialise MuriOps ERP';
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
