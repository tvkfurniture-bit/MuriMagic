/**
 * ============================================================================
 * MURI MAGIC ERP (MuriOps) — ERP Shell, Dashboard, Masters, Purchasing & Costing
 * File: frontend/js/erpCoreViews.js
 * Depends on: js/config.js, js/api.js, js/ui.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  const U = App.UI;

  const ERP_NAV = [
    { route: '#/erp/dashboard', label: 'Dashboard', short: 'Home', roles: ['HELPER', 'ADMIN'] },
    { route: '#/erp/production', label: 'Production & QC', short: 'Batch', roles: ['HELPER', 'ADMIN'] },
    { route: '#/erp/sales', label: 'Kirana Route & Sales', short: 'Route', roles: ['HELPER', 'ADMIN'] },
    { route: '#/erp/masters', label: '54-SKU Masters & BOM', short: 'Masters', roles: ['ADMIN'] },
    { route: '#/erp/purchasing', label: 'Purchasing & Bills', short: 'Buy', roles: ['ADMIN'] },
    { route: '#/erp/costing', label: 'Deterministic Costing', short: 'Cost', roles: ['ADMIN'] },
    { route: '#/erp/finance', label: 'Finance & Hero Score', short: 'Finance', roles: ['ADMIN'] },
    { route: '#/erp/settings', label: 'Automation, AI & Logs', short: 'Settings', roles: ['ADMIN'] }
  ];

  function renderErpShell(root, activeRoute, user, innerHtml) {
    const allowedNav = ERP_NAV.filter(function (item) {
      return item.roles.indexOf(user.role) !== -1;
    });

    root.innerHTML = `
      <div class="erp-shell">
        <aside class="erp-sidebar" aria-label="MuriOps ERP Navigation">
          <div style="padding:8px 12px 16px; border-bottom:1px solid rgba(255,255,255,0.14); margin-bottom:8px;">
            <div class="font-display" style="font-size:1.1rem; font-weight:800; color:#FFC700;">MuriOps ERP</div>
            <div style="font-size:0.76rem; color:#E4E4E7;">${U.escapeHtml(user.name)} · ${U.escapeHtml(user.role)}</div>
          </div>
          ${allowedNav.map(function (item) {
            const isAct = activeRoute === item.route;
            return `<a class="erp-nav-item ${isAct ? 'active' : ''}" href="${item.route}">${U.escapeHtml(item.label)}</a>`;
          }).join('')}
          <div style="margin-top:auto; padding-top:16px; border-top:1px solid rgba(255,255,255,0.14);">
            <a class="erp-nav-item" href="#/">Public Storefront ↗</a>
          </div>
        </aside>
        <section class="erp-workspace">
          ${innerHtml}
        </section>
      </div>
    `;

    const mobileBar = document.getElementById('erp-mobile-bar');
    if (mobileBar) {
      mobileBar.classList.remove('hidden');
      const primaryMobileItems = allowedNav.slice(0, 3);
      const isSecondaryRoute = !primaryMobileItems.some(function (it) { return it.route === activeRoute; });

      mobileBar.innerHTML = primaryMobileItems.map(function (item) {
        const isAct = activeRoute === item.route;
        return `<a class="erp-mobile-btn ${isAct ? 'active' : ''}" href="${item.route}"><span>${U.escapeHtml(item.short)}</span></a>`;
      }).join('') + `
        <button type="button" id="erp-mobile-more-btn" class="erp-mobile-btn ${isSecondaryRoute ? 'active' : ''}" style="background:none; border:none; cursor:pointer;">
          <span>Menu</span>
        </button>
      `;

      const moreBtn = document.getElementById('erp-mobile-more-btn');
      if (moreBtn) {
        moreBtn.onclick = function () {
          U.openModal('MuriOps Navigation', `
            <div class="grid" style="gap:8px;">
              ${allowedNav.map(function (item) {
                const isAct = activeRoute === item.route;
                return `<a href="${item.route}" class="btn ${isAct ? 'btn-primary' : 'btn-outline'} js-mobile-nav-link" style="justify-content:flex-start;">${U.escapeHtml(item.label)}</a>`;
              }).join('')}
              <a href="#/" class="btn btn-gold js-mobile-nav-link" style="justify-content:flex-start;">Public Storefront ↗</a>
            </div>
          `, function () {
            document.querySelectorAll('.js-mobile-nav-link').forEach(function (a) {
              a.onclick = function () { U.closeModal(); };
            });
          });
        };
      }
    }
  }

  async function renderDashboard(root, user) {
    renderErpShell(root, '#/erp/dashboard', user, U.skeletonGrid(3));
    let data;
    try {
      data = await App.API.callApi('getErpDashboardBundle', {}, { cacheKey: 'erp_dashboard' });
    } catch (err) {
      renderErpShell(root, '#/erp/dashboard', user, U.emptyState('Dashboard Unavailable', err.message, '<button type="button" class="btn btn-primary btn-sm" id="dash-retry-btn">Retry</button>'));
      const retry = document.getElementById('dash-retry-btn');
      if (retry) retry.onclick = function () { renderDashboard(root, user); };
      return;
    }

    const k = data.kpis || {};
    const fin = data.finance || null;
    const isAdmin = user.role === 'ADMIN';

    const chartItems = (data.activeSkus || []).map(function (s, idx) {
      return {
        label: s.name_en,
        value: s.fresh_packs,
        color: idx % 2 === 0 ? '#111111' : '#D9232E'
      };
    });

    const html = `
      <div class="flex items-center justify-between flex-wrap gap-md mb-lg">
        <div>
          <div class="eyebrow">Kolkata Kitchen &amp; Field Command · ${U.escapeHtml(data.todayDayCode)}</div>
          <h1 style="margin-bottom:2px;">MuriOps Command Dashboard</h1>
          ${data._fromOfflineCache ? `<span class="badge badge-warning">Offline Snapshot (${U.escapeHtml(data._cachedAt)})</span>` : `<span class="tagline-italic">Active Launch SKUs: ${U.escapeHtml(k.activeSkuCount)} / ${U.escapeHtml(k.totalModeledSkus)} modeled</span>`}
        </div>
        <div class="flex flex-wrap gap-xs">
          <a href="#/erp/production" class="btn btn-primary btn-sm">+ New 1 kg Batch</a>
          <a href="#/erp/sales" class="btn btn-gold btn-sm">Kirana Route Mode</a>
          ${isAdmin ? '<a href="#/erp/purchasing" class="btn btn-outline btn-sm">+ Log Purchase Bill</a>' : ''}
        </div>
      </div>

      <div class="grid grid-4 mb-lg">
        <div class="kpi-card">
          <div class="kpi-label">Fresh FIFO Packs Ready</div>
          <div class="kpi-value">${U.escapeHtml(k.totalFreshPacks || 0)}</div>
          <div class="kpi-sub">${U.escapeHtml(k.activeSkuCount || 0)} Active Launch SKUs</div>
        </div>
        <div class="kpi-card ${k.expiringSoonBatches > 0 || k.expiredStockBatches > 0 ? 'danger' : 'gold'}">
          <div class="kpi-label">Expiry Watch (≤7d / Expired)</div>
          <div class="kpi-value">${U.escapeHtml(k.expiringSoonBatches || 0)} / ${U.escapeHtml(k.expiredStockBatches || 0)}</div>
          <div class="kpi-sub">FIFO Priority Check</div>
        </div>
        <div class="kpi-card gold">
          <div class="kpi-label">Today's Kirana Route (${U.escapeHtml(data.todayDayCode)})</div>
          <div class="kpi-value">${U.escapeHtml(k.todaysRouteShops || 0)}</div>
          <div class="kpi-sub">${U.escapeHtml(k.pendingDirectOrders || 0)} Pending Direct Orders</div>
        </div>
        <div class="kpi-card ${k.lowIngredientAlerts > 0 ? 'danger' : 'rose'}">
          <div class="kpi-label">Low Ingredient Alerts</div>
          <div class="kpi-value">${U.escapeHtml(k.lowIngredientAlerts || 0)}</div>
          <div class="kpi-sub">Below Reorder Level</div>
        </div>
      </div>

      ${isAdmin && fin ? `
        <div class="grid grid-4 mb-lg">
          <div class="kpi-card">
            <div class="kpi-label">Month Cash In (${U.escapeHtml(fin.monthKey)})</div>
            <div class="kpi-value">${U.formatInr(fin.monthIncomeInr)}</div>
            <div class="kpi-sub">Kirana + Direct Paid</div>
          </div>
          <div class="kpi-card gold">
            <div class="kpi-label">Month Cash Out</div>
            <div class="kpi-value">${U.formatInr(fin.monthExpensesInr)}</div>
            <div class="kpi-sub">Purchases &amp; Overheads</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Net Cash Profit / 50% Reinvest</div>
            <div class="kpi-value">${U.formatInr(fin.monthNetProfitInr)}</div>
            <div class="kpi-sub">Reinvest Pool: ${U.formatInr(fin.reinvestmentReserveInr)}</div>
          </div>
          <div class="kpi-card rose">
            <div class="kpi-label">Shop Receivables Due</div>
            <div class="kpi-value">${U.formatInr(fin.totalReceivablesInr)}</div>
            <div class="kpi-sub">1-Week Credit Rule</div>
          </div>
        </div>
      ` : ''}

      <div class="grid grid-2">
        <div class="card">
          <h3 class="mb-md">Fresh Packs Available by Active SKU</h3>
          ${U.renderBarChartSvg(chartItems, { suffix: ' pks', ariaLabel: 'Fresh FIFO packs per active SKU' })}
        </div>
        <div class="card">
          <div class="flex justify-between items-center mb-md">
            <h3 style="margin:0;">${isAdmin ? 'Priority Alerts &amp; Notifications' : 'Expiring Batches (FIFO Priority)'}</h3>
            ${isAdmin && (data.notifications || []).length > 0 ? '<button type="button" class="btn btn-outline btn-sm" id="mark-all-read-btn">Mark All Read</button>' : ''}
          </div>
          ${isAdmin && (data.notifications || []).length > 0
            ? `<div class="grid" style="gap:8px;">
                ${data.notifications.slice(0, 6).map(function (n) {
                  return `<div style="padding:10px; border:1px solid var(--border-light); border-radius:8px; background:var(--canvas-bg);">
                    <div class="flex justify-between items-center">${U.statusBadge(n.severity)} <span style="font-size:0.74rem; color:var(--text-muted);">${U.formatShortDate(n.created_at)}</span></div>
                    <strong style="font-size:0.88rem; color:var(--brand-forest);">${U.escapeHtml(n.title)}</strong>
                    <div style="font-size:0.8rem; color:var(--text-secondary);">${U.escapeHtml(n.message)}</div>
                  </div>`;
                }).join('')}
              </div>`
            : ((data.expiringBatches || []).length > 0
                ? `<div class="grid" style="gap:8px;">${data.expiringBatches.map(function (b) {
                    return `<div class="flex justify-between items-center" style="padding:8px; border-bottom:1px solid var(--border-light);">
                      <div><strong>${U.escapeHtml(b.batch_id)}</strong><div style="font-size:0.8rem;">${U.escapeHtml(b.sku_name_en)} (${U.escapeHtml(b.packs_remaining)} pks)</div></div>
                      ${U.statusBadge(b.freshness)}
                    </div>`;
                  }).join('')}</div>`
                : '<p class="tagline-italic">All clear! No unread alerts or imminent expiries.</p>')
          }
        </div>
      </div>
    `;

    renderErpShell(root, '#/erp/dashboard', user, html);

    const markBtn = document.getElementById('mark-all-read-btn');
    if (markBtn) {
      markBtn.onclick = async function () {
        await App.API.callApi('markNotificationRead', { notif_id: 'ALL' });
        U.toast('Notifications cleared.', 'info');
        renderDashboard(root, user);
      };
    }
  }

  async function renderMasters(root, user) {
    if (user.role !== 'ADMIN') {
      renderErpShell(root, '#/erp/masters', user, U.emptyState('Admin Only', 'Master Data edits require Founder ADMIN permission.', ''));
      return;
    }
    renderErpShell(root, '#/erp/masters', user, U.skeletonGrid(3));

    let masters;
    try {
      masters = await App.API.callApi('getAllMastersAdmin', {});
    } catch (err) {
      renderErpShell(root, '#/erp/masters', user, U.emptyState('Error Loading Masters', err.message, ''));
      return;
    }

    let currentTab = 'skus';

    function renderTab() {
      const container = document.getElementById('masters-tab-body');
      if (!container) return;

      if (currentTab === 'skus') {
        const activeCount = masters.skus.filter(function (s) { return s.status === 'ACTIVE_LAUNCH' || s.status === 'HERO'; }).length;
        container.innerHTML = `
          <div class="flex justify-between items-center flex-wrap gap-sm mb-md">
            <div>
              <strong>54-SKU Validation Catalogue</strong>
              <span class="badge badge-success">${activeCount} Active Launch / Hero</span>
              <span class="badge badge-rose">${masters.skus.length - activeCount} Pipeline / Retired</span>
            </div>
            <div class="flex gap-xs flex-wrap">
              <select id="sku-status-filter" style="min-height:36px; padding:0 10px; border-radius:8px; border:1px solid #D4D4D8;">
                <option value="ACTIVE">Active Launch &amp; Hero Only (${activeCount})</option>
                <option value="ALL">All 54 Modeled SKUs (${masters.skus.length})</option>
              </select>
              <button type="button" class="btn btn-primary btn-sm" id="btn-new-sku">+ Add / Edit SKU</button>
            </div>
          </div>
          <div id="sku-table-box"></div>
        `;

        const drawSkuTable = function (mode) {
          const list = mode === 'ALL'
            ? masters.skus
            : masters.skus.filter(function (s) { return s.status === 'ACTIVE_LAUNCH' || s.status === 'HERO'; });
          document.getElementById('sku-table-box').innerHTML = `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>SKU</th><th>Flavour (EN / BN)</th><th>Status</th><th>Pack / MRP</th><th>Dist (68%)</th><th>Media</th><th>Action</th></tr></thead>
              <tbody>
                ${list.map(function (s) {
                  const urls = U.extractImageUrls ? U.extractImageUrls(s) : (s.image_url ? [s.image_url] : []);
                  const mediaPill = urls.length > 0
                    ? `<span class="badge badge-success">${urls.length} Photo${urls.length > 1 ? 's' : ''} ✓</span>`
                    : '<span class="badge badge-warning">No Photo</span>';
                  const videoPill = s.video_url ? '<span class="badge badge-gold">Video ✓</span>' : '';

                  return `<tr>
                    <td><strong>${U.escapeHtml(s.sku_id)}</strong></td>
                    <td><div>${U.escapeHtml(s.name_en)}</div><div class="bn-text" style="font-size:0.8rem; color:var(--brand-red);">${U.escapeHtml(s.name_bn)}</div></td>
                    <td>${U.statusBadge(s.status)}</td>
                    <td class="tabular">${U.escapeHtml(s.pack_size_g)}g · ${U.formatInr(s.mrp_inr)}</td>
                    <td class="tabular">${U.formatInr(s.dist_price_inr)}</td>
                    <td>${mediaPill} ${videoPill}</td>
                    <td><button type="button" class="btn btn-outline btn-sm js-edit-sku" data-id="${U.escapeHtml(s.sku_id)}">Edit</button></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table></div>
          `;
          document.querySelectorAll('.js-edit-sku').forEach(function (b) {
            b.onclick = function () {
              const sku = masters.skus.find(function (x) { return x.sku_id === b.getAttribute('data-id'); });
              openSkuModal(sku);
            };
          });
        };

        drawSkuTable('ACTIVE');
        document.getElementById('sku-status-filter').onchange = function (e) { drawSkuTable(e.target.value); };
        document.getElementById('btn-new-sku').onclick = function () { openSkuModal(null); };
      } else if (currentTab === 'ingredients') {
        container.innerHTML = `
          <div class="flex justify-between items-center mb-md">
            <strong>Raw Materials &amp; Packaging (${masters.ingredients.length})</strong>
            <button type="button" class="btn btn-primary btn-sm" id="btn-new-ing">+ Add Ingredient</button>
          </div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>ID</th><th>Name (EN / BN)</th><th>Category</th><th>Stock</th><th>Reorder</th><th>2-Wk Cap</th><th>Avg Cost</th><th>Verified</th><th>Action</th></tr></thead>
            <tbody>
              ${masters.ingredients.map(function (i) {
                return `<tr>
                  <td><strong>${U.escapeHtml(i.ing_id)}</strong></td>
                  <td><div>${U.escapeHtml(i.name_en)}</div><div class="bn-text" style="font-size:0.78rem;">${U.escapeHtml(i.name_bn)}</div></td>
                  <td>${U.escapeHtml(i.category)}</td>
                  <td class="tabular">${U.escapeHtml(i.current_stock)} ${U.escapeHtml(i.unit)}</td>
                  <td class="tabular">${U.escapeHtml(i.reorder_level)}</td>
                  <td class="tabular">${U.escapeHtml(i.two_week_cap_qty)}</td>
                  <td class="tabular">₹${U.escapeHtml(i.weighted_unit_cost_inr || 0)}/${U.escapeHtml(i.unit)}</td>
                  <td>${U.statusBadge(i.cost_verified ? 'VERIFIED' : 'UNCONFIRMED')}</td>
                  <td><button type="button" class="btn btn-outline btn-sm js-edit-ing" data-id="${U.escapeHtml(i.ing_id)}">Edit</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        `;
        document.getElementById('btn-new-ing').onclick = function () { openIngModal(null); };
        document.querySelectorAll('.js-edit-ing').forEach(function (b) {
          b.onclick = function () {
            openIngModal(masters.ingredients.find(function (x) { return x.ing_id === b.getAttribute('data-id'); }));
          };
        });
      } else if (currentTab === 'recipes') {
        const activeSkus = masters.skus.filter(function (s) { return s.status !== 'RETIRED'; });
        container.innerHTML = `
          <div class="card mb-md">
            <div class="form-grid form-grid-2" style="align-items:end;">
              <div class="field">
                <label for="bom-sku-select">Select SKU for 1 kg Recipe (BOM)</label>
                <select id="bom-sku-select">
                  ${activeSkus.map(function (s) {
                    return `<option value="${U.escapeHtml(s.sku_id)}">${U.escapeHtml(s.sku_id)} — ${U.escapeHtml(s.name_en)} (${U.escapeHtml(s.status)})</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="field">
                <label for="bom-scale-preview">Scale Preview (kg)</label>
                <select id="bom-scale-preview"><option value="1">1 kg (Base)</option><option value="2">2 kg</option><option value="3">3 kg</option></select>
              </div>
            </div>
          </div>
          <div id="bom-editor-area"></div>
        `;

        const renderBomEditor = function () {
          const skuId = document.getElementById('bom-sku-select').value;
          const scale = Number(document.getElementById('bom-scale-preview').value || 1);
          const lines = masters.recipes.filter(function (r) { return r.sku_id === skuId; });
          const rowsHtml = (lines.length > 0 ? lines : [{ ing_id: '', qty_per_1kg: 500, process_stage: 'ROAST', notes: '' }]).map(function (ln, idx) {
            return `
              <div class="form-grid form-grid-3 bom-line-row" style="padding:10px; border:1px solid var(--border-light); border-radius:8px; margin-bottom:8px;">
                <div class="field">
                  <label>Ingredient #${idx + 1}</label>
                  <select class="bom-ing">
                    <option value="">-- Select --</option>
                    ${masters.ingredients.map(function (i) {
                      return `<option value="${U.escapeHtml(i.ing_id)}" ${i.ing_id === ln.ing_id ? 'selected' : ''}>${U.escapeHtml(i.name_en)} (${U.escapeHtml(i.unit)})</option>`;
                    }).join('')}
                  </select>
                </div>
                <div class="field">
                  <label>Qty per 1 kg (Scaled ${scale}kg: <span class="bom-scaled">${Math.round(Number(ln.qty_per_1kg || 0) * scale)}</span>)</label>
                  <input type="number" step="0.1" min="0.1" class="bom-qty" value="${U.escapeHtml(ln.qty_per_1kg || '')}" />
                </div>
                <div class="field">
                  <label>Stage</label>
                  <select class="bom-stage">
                    ${['ROAST', 'COAT', 'PACK'].map(function (st) {
                      return `<option value="${st}" ${ln.process_stage === st ? 'selected' : ''}>${st}</option>`;
                    }).join('')}
                  </select>
                </div>
              </div>
            `;
          }).join('');

          document.getElementById('bom-editor-area').innerHTML = `
            <form id="bom-form">
              <div id="bom-lines-list">${rowsHtml}</div>
              <div class="flex gap-sm flex-wrap mt-md">
                <button type="button" class="btn btn-outline btn-sm" id="add-bom-row">+ Add Ingredient Row</button>
                <button type="submit" class="btn btn-primary btn-sm">Save 1 kg Recipe</button>
              </div>
            </form>
          `;

          document.getElementById('add-bom-row').onclick = function () {
            const listEl = document.getElementById('bom-lines-list');
            const wrapper = document.createElement('div');
            wrapper.className = 'form-grid form-grid-3 bom-line-row';
            wrapper.style = 'padding:10px; border:1px solid var(--border-light); border-radius:8px; margin-bottom:8px;';
            wrapper.innerHTML = `
              <div class="field"><label>Ingredient</label><select class="bom-ing"><option value="">-- Select --</option>${masters.ingredients.map(function (i) { return `<option value="${U.escapeHtml(i.ing_id)}">${U.escapeHtml(i.name_en)} (${U.escapeHtml(i.unit)})</option>`; }).join('')}</select></div>
              <div class="field"><label>Qty per 1 kg</label><input type="number" step="0.1" min="0.1" class="bom-qty" /></div>
              <div class="field"><label>Stage</label><select class="bom-stage"><option value="ROAST">ROAST</option><option value="COAT">COAT</option><option value="PACK">PACK</option></select></div>
            `;
            listEl.appendChild(wrapper);
          };

          document.getElementById('bom-form').onsubmit = async function (e) {
            e.preventDefault();
            const items = [];
            document.querySelectorAll('.bom-line-row').forEach(function (row) {
              const ingId = row.querySelector('.bom-ing').value;
              const qty = Number(row.querySelector('.bom-qty').value);
              const stage = row.querySelector('.bom-stage').value;
              if (ingId && qty > 0) {
                items.push({ ing_id: ingId, qty_per_1kg: qty, process_stage: stage });
              }
            });
            try {
              await App.API.callApi('saveRecipeBom', { sku_id: skuId, items: items });
              U.toast('Saved 1 kg recipe for ' + skuId, 'info');
              renderMasters(root, user);
            } catch (err) {
              U.toast(err.message, 'error');
            }
          };
        };

        renderBomEditor();
        document.getElementById('bom-sku-select').onchange = renderBomEditor;
        document.getElementById('bom-scale-preview').onchange = renderBomEditor;
      } else if (currentTab === 'parties') {
        container.innerHTML = `
          <div class="grid grid-2">
            <div>
              <div class="flex justify-between items-center mb-sm">
                <strong>Kirana Shops &amp; Customers (${masters.parties.length})</strong>
                <button type="button" class="btn btn-primary btn-sm" id="btn-new-party">+ Add Shop / Customer</button>
              </div>
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>Name</th><th>Type</th><th>Route / Day</th><th>Credit / Cap</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  ${masters.parties.map(function (p) {
                    return `<tr>
                      <td><strong>${U.escapeHtml(p.name)}</strong><div style="font-size:0.76rem;">${U.escapeHtml(p.phone)}</div></td>
                      <td>${U.escapeHtml(p.party_type)}</td>
                      <td>${U.escapeHtml(p.area_route)} (${U.escapeHtml(p.visit_day)})</td>
                      <td class="tabular">${U.formatInr(p.current_credit_inr)} / ${U.formatInr(p.weekly_credit_cap_inr)}</td>
                      <td>${U.statusBadge(p.status)}</td>
                      <td><button type="button" class="btn btn-outline btn-sm js-edit-party" data-id="${U.escapeHtml(p.party_id)}">Edit</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table></div>
            </div>
            <div>
              <div class="flex justify-between items-center mb-sm">
                <strong>Ingredient Suppliers (${masters.suppliers.length})</strong>
                <button type="button" class="btn btn-outline btn-sm" id="btn-new-sup">+ Add Supplier</button>
              </div>
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>Name</th><th>Area</th><th>Items</th><th></th></tr></thead>
                <tbody>
                  ${masters.suppliers.map(function (s) {
                    return `<tr>
                      <td><strong>${U.escapeHtml(s.name)}</strong><div style="font-size:0.76rem;">${U.escapeHtml(s.phone)}</div></td>
                      <td>${U.escapeHtml(s.area)}</td>
                      <td>${U.escapeHtml(s.items_supplied)}</td>
                      <td><button type="button" class="btn btn-outline btn-sm js-edit-sup" data-id="${U.escapeHtml(s.supplier_id)}">Edit</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table></div>
            </div>
          </div>
        `;
        document.getElementById('btn-new-party').onclick = function () { openPartyModal(null); };
        document.querySelectorAll('.js-edit-party').forEach(function (b) {
          b.onclick = function () { openPartyModal(masters.parties.find(function (x) { return x.party_id === b.getAttribute('data-id'); })); };
        });
        document.getElementById('btn-new-sup').onclick = function () { openSupplierModal(null); };
        document.querySelectorAll('.js-edit-sup').forEach(function (b) {
          b.onclick = function () { openSupplierModal(masters.suppliers.find(function (x) { return x.supplier_id === b.getAttribute('data-id'); })); };
        });
      }
    }

    function openSkuModal(sku) {
      const s = sku || { sku_id: '', series: 'ORIGINAL', status: 'ACTIVE_LAUNCH', pack_size_g: 25, mrp_inr: 15, shelf_type: 'DRY_SALTY', shelf_life_days: 60, target_margin_pct: 25, simplicity_score: 7, spice_level: 'CRISPY', image_url: '', video_url: '' };
      U.openModal(sku ? 'Edit SKU ' + s.sku_id : 'Add SKU', `
        <form id="sku-modal-form" class="form-grid">
          <div class="form-grid form-grid-3">
            <div class="field"><label>SKU ID *</label><input id="sk-id" value="${U.escapeHtml(s.sku_id)}" ${sku ? 'readonly' : 'required'} placeholder="MM-05" /></div>
            <div class="field"><label>Series</label><select id="sk-series">${['ORIGINAL', 'EXPANSION', 'SIGNATURE'].map(function (v) { return `<option ${s.series === v ? 'selected' : ''}>${v}</option>`; }).join('')}</select></div>
            <div class="field"><label>Status</label><select id="sk-status">${['ACTIVE_LAUNCH', 'HERO', 'PIPELINE', 'RETIRED'].map(function (v) { return `<option ${s.status === v ? 'selected' : ''}>${v}</option>`; }).join('')}</select></div>
          </div>
          <div class="form-grid form-grid-2">
            <div class="field"><label>English Name *</label><input id="sk-en" value="${U.escapeHtml(s.name_en)}" required /></div>
            <div class="field"><label>Bengali Name (বাংলা)</label><input id="sk-bn" class="bn-text" value="${U.escapeHtml(s.name_bn)}" /></div>
          </div>
          <div class="field"><label>Customer-Facing Description</label><input id="sk-desc" value="${U.escapeHtml(s.description_en)}" /></div>
          <div class="form-grid form-grid-3">
            <div class="field"><label>Pack Size (g)</label><select id="sk-pack">${[20, 25, 30, 40, 100].map(function (v) { return `<option value="${v}" ${Number(s.pack_size_g) === v ? 'selected' : ''}>${v}g</option>`; }).join('')}</select></div>
            <div class="field"><label>MRP (₹) *</label><input id="sk-mrp" type="number" step="0.5" value="${U.escapeHtml(s.mrp_inr)}" required /></div>
            <div class="field"><label>Dist Price (68%)</label><input id="sk-dist" readonly value="${U.formatInr(Number(s.mrp_inr || 0) * 0.68)}" /></div>
          </div>
          <div class="form-grid form-grid-4">
            <div class="field"><label>Shelf Type</label><select id="sk-type">${['DRY_SALTY', 'JAGGERY', 'FRAGILE'].map(function (v) { return `<option ${s.shelf_type === v ? 'selected' : ''}>${v}</option>`; }).join('')}</select></div>
            <div class="field"><label>Best-Before (d)</label><input id="sk-days" type="number" value="${U.escapeHtml(s.shelf_life_days)}" /></div>
            <div class="field"><label>Taste Tag</label><select id="sk-spice">${['CRISPY', 'SPICY', 'SWEET', 'TANGY', 'MILD'].map(function (v) { return `<option ${(s.spice_level || 'CRISPY') === v ? 'selected' : ''}>${v}</option>`; }).join('')}</select></div>
            <div class="field"><label>Simplicity (1-10)</label><input id="sk-simp" type="number" min="1" max="10" value="${U.escapeHtml(s.simplicity_score || 7)}" /></div>
          </div>
          <div class="form-grid form-grid-4">
            <div class="field"><label>Pouch ₹/pk</label><input id="sk-pouch" type="number" step="0.01" value="${U.escapeHtml(s.pouch_cost_inr || 0)}" /></div>
            <div class="field"><label>Sticker ₹/pk</label><input id="sk-stick" type="number" step="0.01" value="${U.escapeHtml(s.sticker_cost_inr || 0)}" /></div>
            <div class="field"><label>Labour ₹/kg</label><input id="sk-lab" type="number" step="0.5" value="${U.escapeHtml(s.default_labour_per_kg_inr || 0)}" /></div>
            <div class="field"><label>Utility ₹/kg</label><input id="sk-util" type="number" step="0.5" value="${U.escapeHtml(s.default_utility_per_kg_inr || 0)}" /></div>
          </div>
          <div class="card" style="background:var(--brand-yellow-soft); padding:12px;">
            <strong style="font-size:0.86rem;">Product Photos &amp; Video (Multiple Images Supported)</strong>
            <div class="form-grid form-grid-2 mt-sm">
              <div class="field">
                <label for="sk-photo-file">Upload Pouch Photos (Select 1 or more)</label>
                <input id="sk-photo-file" type="file" multiple accept="image/*" />
                <span class="field-hint">Hold Ctrl / Cmd to select front, back, and texture photos together.</span>
              </div>
              <div class="field">
                <label for="sk-img-url">Image URLs (comma-separated or assets path)</label>
                <textarea id="sk-img-url" rows="2" placeholder="./assets/mm01-front.jpg, ./assets/mm01-back.jpg">${U.escapeHtml(s.image_url || '')}</textarea>
              </div>
            </div>
            <div class="field mt-sm">
              <label for="sk-vid-url">Product Video URL (YouTube Shorts / YouTube / Drive preview / MP4)</label>
              <input id="sk-vid-url" value="${U.escapeHtml(s.video_url || '')}" placeholder="https://youtube.com/shorts/..." />
            </div>
          </div>
          <button type="submit" class="btn btn-primary" id="sk-submit-btn">Save SKU Master</button>
        </form>
      `, function () {
        document.getElementById('sk-mrp').oninput = function (e) {
          document.getElementById('sk-dist').value = U.formatInr(Number(e.target.value || 0) * 0.68);
        };
        document.getElementById('sk-type').onchange = function (e) {
          const def = App.CONFIG.RULES.SHELF_LIFE_DEFAULTS[e.target.value] || 60;
          document.getElementById('sk-days').value = def;
        };
        document.getElementById('sku-modal-form').onsubmit = async function (e) {
          e.preventDefault();
          const saveBtn = document.getElementById('sk-submit-btn');
          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving SKU...';

          try {
            const fileEl = document.getElementById('sk-photo-file');
            const files = (fileEl && fileEl.files) ? Array.from(fileEl.files) : [];
            let currentUrls = document.getElementById('sk-img-url').value
              .split(/[\r\n,]+/)
              .map(function (u) { return u.trim(); })
              .filter(function (u) { return Boolean(u); });

            // Sequentially compress and upload each selected photo
            for (let f = 0; f < files.length; f++) {
              saveBtn.textContent = 'Uploading Photo ' + (f + 1) + ' of ' + files.length + '...';
              const compressed = await App.API.compressBillFile(files[f]);
              if (compressed && compressed.base64) {
                const res = await App.API.callApi('saveSkuMaster', {
                  sku_id: document.getElementById('sk-id').value.trim(),
                  series: document.getElementById('sk-series').value,
                  status: document.getElementById('sk-status').value,
                  name_en: document.getElementById('sk-en').value.trim(),
                  name_bn: document.getElementById('sk-bn').value.trim(),
                  description_en: document.getElementById('sk-desc').value.trim(),
                  pack_size_g: Number(document.getElementById('sk-pack').value),
                  mrp_inr: Number(document.getElementById('sk-mrp').value),
                  shelf_type: document.getElementById('sk-type').value,
                  shelf_life_days: Number(document.getElementById('sk-days').value),
                  spice_level: document.getElementById('sk-spice').value,
                  simplicity_score: Number(document.getElementById('sk-simp').value),
                  pouch_cost_inr: Number(document.getElementById('sk-pouch').value),
                  sticker_cost_inr: Number(document.getElementById('sk-stick').value),
                  default_labour_per_kg_inr: Number(document.getElementById('sk-lab').value),
                  default_utility_per_kg_inr: Number(document.getElementById('sk-util').value),
                  video_url: document.getElementById('sk-vid-url').value.trim(),
                  imageFileBase64: compressed.base64,
                  imageMimeType: compressed.mimeType
                });
                if (res && res.sku && res.sku.image_url) {
                  currentUrls.push(res.sku.image_url);
                }
              }
            }

            saveBtn.textContent = 'Finalizing SKU...';
            await App.API.callApi('saveSkuMaster', {
              sku_id: document.getElementById('sk-id').value.trim(),
              series: document.getElementById('sk-series').value,
              status: document.getElementById('sk-status').value,
              name_en: document.getElementById('sk-en').value.trim(),
              name_bn: document.getElementById('sk-bn').value.trim(),
              description_en: document.getElementById('sk-desc').value.trim(),
              pack_size_g: Number(document.getElementById('sk-pack').value),
              mrp_inr: Number(document.getElementById('sk-mrp').value),
              shelf_type: document.getElementById('sk-type').value,
              shelf_life_days: Number(document.getElementById('sk-days').value),
              spice_level: document.getElementById('sk-spice').value,
              simplicity_score: Number(document.getElementById('sk-simp').value),
              pouch_cost_inr: Number(document.getElementById('sk-pouch').value),
              sticker_cost_inr: Number(document.getElementById('sk-stick').value),
              default_labour_per_kg_inr: Number(document.getElementById('sk-lab').value),
              default_utility_per_kg_inr: Number(document.getElementById('sk-util').value),
              image_url: currentUrls.join(', '),
              video_url: document.getElementById('sk-vid-url').value.trim()
            });

            U.closeModal();
            U.toast('SKU saved with ' + currentUrls.length + ' image(s)!', 'info');
            renderMasters(root, user);
          } catch (err) {
            U.toast(err.message, 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save SKU Master';
          }
        };
      });
    }

    function openIngModal(ing) {
      const i = ing || { ing_id: '', name_en: '', name_bn: '', category: 'SPICE', unit: 'g', reorder_level: 500, two_week_cap_qty: 2000 };
      U.openModal(ing ? 'Edit Ingredient ' + i.ing_id : 'Add Ingredient', `
        <form id="ing-modal-form" class="form-grid">
          <div class="form-grid form-grid-2">
            <div class="field"><label>English Name *</label><input id="in-en" value="${U.escapeHtml(i.name_en)}" required /></div>
            <div class="field"><label>Bengali Name</label><input id="in-bn" class="bn-text" value="${U.escapeHtml(i.name_bn)}" /></div>
          </div>
          <div class="form-grid form-grid-2">
            <div class="field"><label>Category</label><select id="in-cat">${['BASE_MURI', 'SPICE', 'SWEETENER', 'OIL', 'PACKAGING'].map(function (c) { return `<option ${i.category === c ? 'selected' : ''}>${c}</option>`; }).join('')}</select></div>
            <div class="field"><label>Unit</label><select id="in-unit"><option value="g" ${i.unit === 'g' ? 'selected' : ''}>grams (g)</option><option value="pcs" ${i.unit === 'pcs' ? 'selected' : ''}>pieces (pcs)</option></select></div>
          </div>
          <div class="form-grid form-grid-2">
            <div class="field"><label>Reorder Alert Level</label><input id="in-re" type="number" value="${U.escapeHtml(i.reorder_level)}" /></div>
            <div class="field"><label>2-Week Cap (First 3 Months)</label><input id="in-cap" type="number" value="${U.escapeHtml(i.two_week_cap_qty)}" /></div>
          </div>
          <button type="submit" class="btn btn-primary">Save Ingredient</button>
        </form>
      `, function () {
        document.getElementById('ing-modal-form').onsubmit = async function (e) {
          e.preventDefault();
          try {
            await App.API.callApi('saveIngredientMaster', {
              ing_id: i.ing_id,
              name_en: document.getElementById('in-en').value.trim(),
              name_bn: document.getElementById('in-bn').value.trim(),
              category: document.getElementById('in-cat').value,
              unit: document.getElementById('in-unit').value,
              reorder_level: Number(document.getElementById('in-re').value),
              two_week_cap_qty: Number(document.getElementById('in-cap').value)
            });
            U.closeModal();
            U.toast('Ingredient saved!', 'info');
            renderMasters(root, user);
          } catch (err) { U.toast(err.message, 'error'); }
        };
      });
    }

    function openPartyModal(party) {
      const p = party || { party_id: '', party_type: 'KIRANA', name: '', contact_person: '', phone: '', area_route: '', visit_day: 'MON', weekly_credit_cap_inr: 1500, status: 'ACTIVE', gstin: '' };
      U.openModal(party ? 'Edit ' + p.name : 'Add Kirana Shop / Customer', `
        <form id="party-modal-form" class="form-grid">
          <div class="form-grid form-grid-2">
            <div class="field"><label>Channel Type</label><select id="pt-type">${['KIRANA', 'B2C', 'PANTRY', 'CANTEEN', 'SOCIETY', 'LEAD'].map(function (t) { return `<option ${p.party_type === t ? 'selected' : ''}>${t}</option>`; }).join('')}</select></div>
            <div class="field"><label>Status</label><select id="pt-status">${['ACTIVE', 'LEAD', 'ON_HOLD', 'INACTIVE'].map(function (s) { return `<option ${p.status === s ? 'selected' : ''}>${s}</option>`; }).join('')}</select></div>
          </div>
          <div class="form-grid form-grid-2">
            <div class="field"><label>Shop / Customer Name *</label><input id="pt-name" value="${U.escapeHtml(p.name)}" required /></div>
            <div class="field"><label>Contact Person</label><input id="pt-contact" value="${U.escapeHtml(p.contact_person)}" /></div>
          </div>
          <div class="form-grid form-grid-2">
            <div class="field"><label>Phone / WhatsApp *</label><input id="pt-phone" value="${U.escapeHtml(p.phone)}" required /></div>
            <div class="field"><label>Kolkata Route Area</label><input id="pt-area" value="${U.escapeHtml(p.area_route)}" /></div>
          </div>
          <div class="form-grid form-grid-3">
            <div class="field"><label>Weekly Visit Day</label><select id="pt-day">${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(function (d) { return `<option ${p.visit_day === d ? 'selected' : ''}>${d}</option>`; }).join('')}</select></div>
            <div class="field"><label>1-Wk Credit Cap (₹)</label><input id="pt-cap" type="number" value="${U.escapeHtml(p.weekly_credit_cap_inr || 0)}" /></div>
            <div class="field"><label>GSTIN (Optional)</label><input id="pt-gst" value="${U.escapeHtml(p.gstin || '')}" /></div>
          </div>
          <button type="submit" class="btn btn-primary">Save Shop / Customer</button>
        </form>
      `, function () {
        document.getElementById('party-modal-form').onsubmit = async function (e) {
          e.preventDefault();
          try {
            await App.API.callApi('saveCustomerShop', {
              party_id: p.party_id,
              party_type: document.getElementById('pt-type').value,
              status: document.getElementById('pt-status').value,
              name: document.getElementById('pt-name').value.trim(),
              contact_person: document.getElementById('pt-contact').value.trim(),
              phone: document.getElementById('pt-phone').value.trim(),
              area_route: document.getElementById('pt-area').value.trim(),
              visit_day: document.getElementById('pt-day').value,
              weekly_credit_cap_inr: Number(document.getElementById('pt-cap').value || 0),
              gstin: document.getElementById('pt-gst').value.trim()
            });
            U.closeModal();
            U.toast('Saved!', 'info');
            renderMasters(root, user);
          } catch (err) { U.toast(err.message, 'error'); }
        };
      });
    }

    function openSupplierModal(sup) {
      const s = sup || { supplier_id: '', name: '', phone: '', area: '', items_supplied: '', gstin: '' };
      U.openModal(sup ? 'Edit Supplier' : 'Add Supplier', `
        <form id="sup-modal-form" class="form-grid">
          <div class="field"><label>Supplier Name *</label><input id="sp-name" value="${U.escapeHtml(s.name)}" required /></div>
          <div class="form-grid form-grid-2">
            <div class="field"><label>Phone</label><input id="sp-phone" value="${U.escapeHtml(s.phone)}" /></div>
            <div class="field"><label>Market / Area</label><input id="sp-area" value="${U.escapeHtml(s.area)}" /></div>
          </div>
          <div class="field"><label>Items Supplied</label><input id="sp-items" value="${U.escapeHtml(s.items_supplied)}" /></div>
          <div class="field"><label>GSTIN (Optional)</label><input id="sp-gst" value="${U.escapeHtml(s.gstin)}" /></div>
          <button type="submit" class="btn btn-primary">Save Supplier</button>
        </form>
      `, function () {
        document.getElementById('sup-modal-form').onsubmit = async function (e) {
          e.preventDefault();
          try {
            await App.API.callApi('saveSupplier', {
              supplier_id: s.supplier_id,
              name: document.getElementById('sp-name').value.trim(),
              phone: document.getElementById('sp-phone').value.trim(),
              area: document.getElementById('sp-area').value.trim(),
              items_supplied: document.getElementById('sp-items').value.trim(),
              gstin: document.getElementById('sp-gst').value.trim()
            });
            U.closeModal();
            U.toast('Supplier saved!', 'info');
            renderMasters(root, user);
          } catch (err) { U.toast(err.message, 'error'); }
        };
      });
    }

    renderErpShell(root, '#/erp/masters', user, `
      <div class="flex justify-between items-center flex-wrap gap-md mb-md">
        <div>
          <div class="eyebrow">Master Data Control</div>
          <h1>54-SKU Masters, 1 kg Recipes &amp; Shops</h1>
        </div>
        <div class="flex gap-xs flex-wrap" id="masters-tabs">
          <button type="button" class="btn btn-primary btn-sm" data-t="skus">SKUs (54)</button>
          <button type="button" class="btn btn-outline btn-sm" data-t="ingredients">Ingredients</button>
          <button type="button" class="btn btn-outline btn-sm" data-t="recipes">1 kg Recipes (BOM)</button>
          <button type="button" class="btn btn-outline btn-sm" data-t="parties">Shops &amp; Suppliers</button>
        </div>
      </div>
      <div id="masters-tab-body" class="card"></div>
    `);

    renderTab();
    document.querySelectorAll('#masters-tabs button').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('#masters-tabs button').forEach(function (x) { x.className = 'btn btn-outline btn-sm'; });
        b.className = 'btn btn-primary btn-sm';
        currentTab = b.getAttribute('data-t');
        renderTab();
      };
    });
  }

  async function renderPurchasing(root, user) {
    if (user.role !== 'ADMIN') {
      renderErpShell(root, '#/erp/purchasing', user, U.emptyState('Admin Only', 'Purchasing requires Founder ADMIN access.', ''));
      return;
    }
    renderErpShell(root, '#/erp/purchasing', user, U.skeletonGrid(3));

    let bundle;
    try {
      bundle = await App.API.callApi('getPurchasesBundle', {});
    } catch (err) {
      renderErpShell(root, '#/erp/purchasing', user, U.emptyState('Purchasing Load Error', err.message, ''));
      return;
    }

    const html = `
      <div class="flex justify-between items-center flex-wrap gap-md mb-md">
        <div>
          <div class="eyebrow">Inventory &amp; FSSAI 6-Month Bill Archive</div>
          <h1>Purchasing &amp; Raw Material Stock</h1>
          <span class="tagline-italic">
            ${bundle.launchWindow.withinFirstThreeMonths
              ? 'First 3 Months Rule Active (Day ' + bundle.launchWindow.daysSinceLaunch + ' of 90): Raw material stock capped at 2 weeks.'
              : 'Standard inventory monitoring active.'}
          </span>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="export-purchases-csv">Export Bills CSV</button>
      </div>

      ${(bundle.lowStockAlerts.length > 0 || bundle.capExceededAlerts.length > 0) ? `
        <div class="card mb-md" style="background:var(--brand-yellow-soft); border-color:var(--brand-black);">
          ${bundle.lowStockAlerts.length > 0 ? `<div><strong>Reorder Needed:</strong> ${bundle.lowStockAlerts.map(function (i) { return U.escapeHtml(i.name_en) + ' (' + i.current_stock + i.unit + ')'; }).join(', ')}</div>` : ''}
          ${bundle.capExceededAlerts.length > 0 ? `<div><strong>2-Week Cap Exceeded:</strong> ${bundle.capExceededAlerts.map(function (i) { return U.escapeHtml(i.name_en); }).join(', ')}</div>` : ''}
        </div>
      ` : ''}

      <div class="grid grid-2 mb-lg" style="align-items:start;">
        <div class="card-rose-frame">
          <h3>Log New Purchase Bill</h3>
          <form id="purchase-form" class="form-grid mt-sm">
            <div class="form-grid form-grid-2">
              <div class="field"><label>Date *</label><input id="pur-date" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
              <div class="field"><label>Bill / Invoice No. *</label><input id="pur-bill" required placeholder="e.g., INV-204" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div class="field">
                <label>Ingredient / Packaging *</label>
                <select id="pur-ing" required>
                  <option value="">-- Select --</option>
                  ${bundle.ingredients.map(function (i) {
                    return `<option value="${U.escapeHtml(i.ing_id)}">${U.escapeHtml(i.name_en)} (${U.escapeHtml(i.unit)})</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="field">
                <label>Supplier</label>
                <select id="pur-sup">
                  <option value="">-- Optional --</option>
                  ${bundle.suppliers.map(function (s) {
                    return `<option value="${U.escapeHtml(s.supplier_id)}">${U.escapeHtml(s.name)}</option>`;
                  }).join('')}
                </select>
              </div>
            </div>
            <div class="form-grid form-grid-3">
              <div class="field"><label>Qty (g or pcs) *</label><input id="pur-qty" type="number" step="0.1" min="0.1" required /></div>
              <div class="field"><label>Total Bill (₹) *</label><input id="pur-amt" type="number" step="0.01" min="0.1" required /></div>
              <div class="field"><label>GST (₹ Optional)</label><input id="pur-gst" type="number" step="0.01" value="0" /></div>
            </div>
            <div class="field">
              <label for="pur-file">Upload Bill Photo / PDF (Archived 6 Months in Drive)</label>
              <input id="pur-file" type="file" accept="image/*,application/pdf" />
            </div>
            <button type="submit" class="btn btn-primary" id="pur-submit">Save Purchase &amp; Update Unit Cost</button>
          </form>
        </div>

        <div class="card">
          <h3>Live Raw Material &amp; Packaging Stock</h3>
          <div class="table-wrap mt-sm"><table class="data-table">
            <thead><tr><th>Item</th><th>Stock</th><th>Weighted Cost</th><th>Status</th></tr></thead>
            <tbody>
              ${bundle.ingredients.map(function (i) {
                const isLow = Number(i.current_stock || 0) <= Number(i.reorder_level || 0);
                return `<tr>
                  <td><strong>${U.escapeHtml(i.name_en)}</strong></td>
                  <td class="tabular">${U.escapeHtml(i.current_stock)} ${U.escapeHtml(i.unit)}</td>
                  <td class="tabular">₹${U.escapeHtml(i.weighted_unit_cost_inr || 0)}/${U.escapeHtml(i.unit)}</td>
                  <td>${isLow ? '<span class="badge badge-danger">LOW</span>' : U.statusBadge(i.cost_verified ? 'VERIFIED' : 'UNCONFIRMED')}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        </div>
      </div>

      <div class="card">
        <h3>Recent Purchase Bills (Retained 6 Months)</h3>
        <div class="table-wrap mt-sm"><table class="data-table">
          <thead><tr><th>Date</th><th>Bill #</th><th>Item</th><th>Qty</th><th>Total</th><th>Unit Cost</th><th>Retain Until</th><th>Drive Bill</th></tr></thead>
          <tbody>
            ${bundle.purchases.length > 0 ? bundle.purchases.map(function (p) {
              return `<tr>
                <td>${U.formatShortDate(p.date)}</td>
                <td><strong>${U.escapeHtml(p.bill_number)}</strong></td>
                <td>${U.escapeHtml(p.ing_id)}</td>
                <td class="tabular">${U.escapeHtml(p.qty_bought)}</td>
                <td class="tabular">${U.formatInr(p.total_amount_inr)}</td>
                <td class="tabular">₹${U.escapeHtml(p.unit_cost_inr)}</td>
                <td>${U.formatShortDate(p.retain_until_date)}</td>
                <td>${p.drive_url ? `<a href="${U.escapeHtml(p.drive_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View</a>` : U.statusBadge(p.upload_status)}</td>
              </tr>`;
            }).join('') : '<tr><td colspan="8" class="tagline-italic">No purchase bills recorded yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>
    `;

    renderErpShell(root, '#/erp/purchasing', user, html);

    document.getElementById('export-purchases-csv').onclick = function () {
      App.API.exportToExcelCsv('murimagic_purchases.csv', bundle.purchases, [
        { key: 'purchase_id', label: 'Purchase ID' },
        { key: 'date', label: 'Date' },
        { key: 'bill_number', label: 'Bill No' },
        { key: 'ing_id', label: 'Ingredient ID' },
        { key: 'qty_bought', label: 'Qty' },
        { key: 'total_amount_inr', label: 'Total INR' },
        { key: 'unit_cost_inr', label: 'Unit Cost INR' },
        { key: 'retain_until_date', label: 'Retain Until' }
      ]);
    };

    document.getElementById('purchase-form').onsubmit = async function (e) {
      e.preventDefault();
      const btn = document.getElementById('pur-submit');
      btn.disabled = true;
      btn.textContent = 'Archiving & Updating Cost...';
      try {
        const fileEl = document.getElementById('pur-file');
        const compressed = fileEl.files && fileEl.files[0]
          ? await App.API.compressBillFile(fileEl.files[0])
          : { base64: '', mimeType: '' };

        const res = await App.API.callApi('savePurchaseBill', {
          date: document.getElementById('pur-date').value,
          bill_number: document.getElementById('pur-bill').value.trim(),
          ing_id: document.getElementById('pur-ing').value,
          supplier_id: document.getElementById('pur-sup').value,
          qty_bought: Number(document.getElementById('pur-qty').value),
          total_amount_inr: Number(document.getElementById('pur-amt').value),
          gst_amount_inr: Number(document.getElementById('pur-gst').value || 0),
          billFileBase64: compressed.base64,
          billMimeType: compressed.mimeType
        });
        U.toast('Purchase logged! Unit cost updated.' + (res.marginAlertsTriggered > 0 ? ' Margin alert triggered!' : ''), 'info');
        renderPurchasing(root, user);
      } catch (err) {
        U.toast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Save Purchase & Update Unit Cost';
      }
    };
  }

  async function renderCosting(root, user) {
    if (user.role !== 'ADMIN') {
      renderErpShell(root, '#/erp/costing', user, U.emptyState('Admin Only', 'Costing is restricted to Founder ADMIN.', ''));
      return;
    }
    renderErpShell(root, '#/erp/costing', user, U.skeletonGrid(2));

    let report;
    try {
      report = await App.API.callApi('getCostingAuditReport', {});
    } catch (err) {
      renderErpShell(root, '#/erp/costing', user, U.emptyState('Costing Error', err.message, ''));
      return;
    }

    const html = `
      <div class="flex justify-between items-center flex-wrap gap-md mb-md">
        <div>
          <div class="eyebrow">Deterministic True Costing</div>
          <h1>True Cost Per Pack &amp; Margin Audit</h1>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="export-costing-csv">Export Costing CSV</button>
      </div>

      <div class="card mb-md" style="background:var(--brand-yellow-soft); border-color:var(--brand-black);">
        <strong>Cost Verification Rule:</strong> ${U.escapeHtml(report.legacyDiscrepancyNotice)}
      </div>

      <div class="card">
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>SKU</th><th>Pack</th><th>MRP</th><th>Dist (68%)</th><th>Raw/Pk</th><th>Pkg+Lab+Util</th><th>True Cost/Pk</th><th>Dist Margin %</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${report.skuCostings.map(function (c) {
              const overheadPerPack = U.formatInr(c.packaging_per_pack_inr + c.labour_per_pack_inr + c.utility_per_pack_inr);
              return `<tr>
                <td><strong>${U.escapeHtml(c.name_en)}</strong><div style="font-size:0.75rem;">${U.escapeHtml(c.sku_id)}</div></td>
                <td class="tabular">${U.escapeHtml(c.pack_size_g)}g</td>
                <td class="tabular">${U.formatInr(c.mrp_inr)}</td>
                <td class="tabular">${U.formatInr(c.dist_price_inr)}</td>
                <td class="tabular">${U.formatInr(c.raw_per_pack_inr)}</td>
                <td class="tabular">${overheadPerPack}</td>
                <td class="tabular"><strong>${U.formatInr(c.total_cost_per_pack_inr)}</strong></td>
                <td class="tabular">${U.escapeHtml(c.dist_margin_pct)}% ${c.below_target_margin ? '<span class="badge badge-danger">LOW</span>' : ''}</td>
                <td>${U.statusBadge(c.cost_status)}</td>
                <td><button type="button" class="btn btn-outline btn-sm js-cost-detail" data-sku="${U.escapeHtml(c.sku_id)}">Breakdown</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>
      </div>
    `;

    renderErpShell(root, '#/erp/costing', user, html);

    document.getElementById('export-costing-csv').onclick = function () {
      App.API.exportToExcelCsv('murimagic_costing.csv', report.skuCostings, [
        { key: 'sku_id', label: 'SKU' },
        { key: 'name_en', label: 'Flavour' },
        { key: 'mrp_inr', label: 'MRP' },
        { key: 'dist_price_inr', label: 'Dist Price 68%' },
        { key: 'total_cost_per_pack_inr', label: 'True Cost Per Pack' },
        { key: 'dist_margin_pct', label: 'Dist Margin %' },
        { key: 'cost_status', label: 'Verification Status' }
      ]);
    };

    document.querySelectorAll('.js-cost-detail').forEach(function (btn) {
      btn.onclick = function () {
        const c = report.skuCostings.find(function (x) { return x.sku_id === btn.getAttribute('data-sku'); });
        if (!c) return;
        U.openModal('1 kg Cost Breakdown: ' + c.name_en, `
          <div class="mb-sm">${U.statusBadge(c.cost_status)} · Expected yield: <strong>${c.expected_packs_per_kg} packs / kg</strong></div>
          ${c.unverified_items.length > 0 ? `<div class="badge badge-warning mb-md">Unverified items: ${U.escapeHtml(c.unverified_items.join(', '))}</div>` : ''}
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Ingredient</th><th>Qty / 1 kg</th><th>Unit Cost</th><th>Batch Cost</th></tr></thead>
            <tbody>
              ${c.breakdown.map(function (b) {
                return `<tr><td>${U.escapeHtml(b.name_en)}</td><td class="tabular">${b.qty_per_1kg} ${U.escapeHtml(b.unit)}</td><td class="tabular">₹${b.unit_cost_inr}</td><td class="tabular">${U.formatInr(b.cost_per_1kg_inr)}</td></tr>`;
              }).join('')}
            </tbody>
          </table></div>
        `);
      };
    });
  }

  App.ErpCoreViews = {
    renderErpShell: renderErpShell,
    renderDashboard: renderDashboard,
    renderMasters: renderMasters,
    renderPurchasing: renderPurchasing,
    renderCosting: renderCosting
  };
})(window.MuriApp);
