/**
 * ============================================================================
 * MURI MAGIC ERP (MuriOps) — Production, Route Sales, Finance & Settings Views
 * File: frontend/js/erpOpsViews.js
 * Depends on: js/config.js, js/api.js, js/ui.js, js/erpCoreViews.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  const U = App.UI;
  let coolingTimerInterval = null;

  function clearCoolingTimer() {
    if (coolingTimerInterval) {
      clearInterval(coolingTimerInterval);
      coolingTimerInterval = null;
    }
  }

  /**
   * PRODUCTION, 45-MIN COOLING GATE, QC, FIFO STOCK & BILINGUAL LABELS
   */
  async function renderProduction(root, user) {
    clearCoolingTimer();
    App.ErpCoreViews.renderErpShell(root, '#/erp/production', user, U.skeletonGrid(3));

    let masters, batchesRes, fifoRes;
    try {
      const results = await Promise.all([
        App.API.callApi('getActiveMasters', {}, { cacheKey: 'active_masters' }),
        App.API.callApi('getProductionBatches', {}, { cacheKey: 'prod_batches' }),
        App.API.callApi('getFifoStock', {}, { cacheKey: 'fifo_stock' })
      ]);
      masters = results[0];
      batchesRes = results[1];
      fifoRes = results[2];
    } catch (err) {
      App.ErpCoreViews.renderErpShell(root, '#/erp/production', user, U.emptyState('Production Unavailable', err.message, ''));
      return;
    }

    const skus = masters.skus || [];
    const batches = batchesRes.batches || [];
    const fifoStock = fifoRes.fifoStock || [];
    const activeHoldBatches = batches.filter(function (b) { return b.qc_decision === 'HOLD'; });
    const ingMap = {};
    (masters.ingredients || []).forEach(function (i) { ingMap[i.ing_id] = i; });

    const html = `
      <div class="flex justify-between items-center flex-wrap gap-md mb-md">
        <div>
          <div class="eyebrow">1 kg Batch Kitchen &amp; FIFO Control</div>
          <h1>Production, 45-Min Cooling &amp; QC</h1>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="export-fifo-csv">Export FIFO Stock CSV</button>
      </div>

      ${activeHoldBatches.length > 0 ? `
        <div class="card mb-lg" style="background:var(--brand-gold-soft); border-color:var(--brand-gold);">
          <h3 style="margin-bottom:8px;">Batches In Cooling / On Hold (${activeHoldBatches.length})</h3>
          <div class="grid grid-2">
            ${activeHoldBatches.map(function (b) {
              const elapsed = b.cooling_start ? Math.max(0, Math.floor((Date.now() - Date.parse(b.cooling_start)) / 60000)) : 0;
              const ready = elapsed >= 45;
              return `
                <div class="card" style="padding:12px;">
                  <div class="flex justify-between items-center">
                    <strong>${U.escapeHtml(b.batch_id)}</strong>
                    <span class="badge ${ready ? 'badge-success' : 'badge-warning'} js-live-cool" data-start="${U.escapeHtml(b.cooling_start)}">
                      ${ready ? 'Ready (' + elapsed + 'm cooled)' : 'Cooling: ' + elapsed + ' / 45m'}
                    </span>
                  </div>
                  <div style="font-size:0.84rem; margin:4px 0;">${U.escapeHtml(b.sku_name_en)} (${b.batch_scale_kg} kg)</div>
                  <button type="button" class="btn btn-primary btn-sm mt-sm js-eval-hold" data-batch="${U.escapeHtml(b.batch_id)}">Complete QC &amp; Release</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="grid grid-2 mb-lg" style="align-items:start;">
        <div class="card-rose-frame">
          <h3>Digital Batch Card</h3>
          <form id="batch-card-form" class="form-grid mt-sm">
            <div class="form-grid form-grid-2">
              <div class="field">
                <label for="bt-sku">Active Flavour *</label>
                <select id="bt-sku" required>
                  <option value="">-- Select Launch SKU --</option>
                  ${skus.map(function (s) {
                    return `<option value="${U.escapeHtml(s.sku_id)}">${U.escapeHtml(s.name_en)} (${s.pack_size_g}g)</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="field">
                <label for="bt-scale">Batch Scale (kg) *</label>
                <select id="bt-scale">
                  <option value="1">1 kg (Standard)</option>
                  <option value="2">2 kg</option>
                  <option value="3">3 kg</option>
                </select>
              </div>
            </div>

            <div id="bt-bom-preview" style="padding:10px; background:var(--canvas-bg); border:1px solid var(--border-light); border-radius:8px; font-size:0.82rem;">
              Select a flavour to preview weighed grams per batch.
            </div>

            <div class="form-grid form-grid-2">
              <div class="field"><label for="bt-date">Mfg Date *</label><input id="bt-date" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
              <div class="field">
                <label for="bt-mode">Workflow Step *</label>
                <select id="bt-mode">
                  <option value="START_COOLING">Start 45-Min Cooling Timer (Save as HOLD)</option>
                  <option value="FULL_QC">Log Completed Cooling &amp; Full QC Now</option>
                </select>
              </div>
            </div>

            <div id="bt-full-qc-fields" class="hidden form-grid">
              <div class="form-grid form-grid-3">
                <div class="field"><label for="bt-cool-mins">Cooling Mins *</label><input id="bt-cool-mins" type="number" min="0" value="45" /></div>
                <div class="field"><label for="bt-yield">Actual Yield (kg)</label><input id="bt-yield" type="number" step="0.01" value="0.98" /></div>
                <div class="field"><label for="bt-packs">Good Packs *</label><input id="bt-packs" type="number" min="0" value="38" /></div>
              </div>
              <div class="form-grid form-grid-3">
                ${['Crunch', 'Taste', 'Colour', 'Seal', 'Weight', 'Label'].map(function (chk) {
                  return `<div class="field"><label>${chk}</label><select class="bt-qc-sel" data-qc="${chk.toLowerCase()}"><option value="PASS">PASS</option><option value="FAIL">FAIL</option></select></div>`;
                }).join('')}
              </div>
              <div class="field">
                <label for="bt-decision">QC Disposition *</label>
                <select id="bt-decision">
                  <option value="RELEASE">RELEASE (Credit FIFO Stock)</option>
                  <option value="HOLD">HOLD</option>
                  <option value="REJECT">REJECT</option>
                </select>
                <span class="field-hint">Rule: Sealing or releasing with &lt; 45 min cooling is auto-REJECTED.</span>
              </div>
            </div>

            <div class="field"><label for="bt-notes">Batch Notes</label><input id="bt-notes" placeholder="Roast notes, moisture observation, etc." /></div>
            <button type="submit" class="btn btn-primary" id="bt-submit-btn">Start Cooling &amp; Generate Batch ID</button>
          </form>
        </div>

        <div class="card">
          <h3>FIFO Finished-Goods Stock (Oldest Expiry First)</h3>
          <div class="table-wrap mt-sm"><table class="data-table">
            <thead><tr><th>Batch ID</th><th>Flavour</th><th>Remaining</th><th>Best Before</th><th>Status</th></tr></thead>
            <tbody>
              ${fifoStock.length > 0 ? fifoStock.map(function (f) {
                return `<tr>
                  <td><strong>${U.escapeHtml(f.batch_id)}</strong></td>
                  <td>${U.escapeHtml(f.sku_name_en)}</td>
                  <td class="tabular"><strong>${U.escapeHtml(f.packs_remaining)}</strong> / ${U.escapeHtml(f.packs_initial)}</td>
                  <td>${U.formatShortDate(f.best_before_date)} (${f.days_to_expiry}d)</td>
                  <td>${U.statusBadge(f.freshness)}</td>
                </tr>`;
              }).join('') : '<tr><td colspan="5" class="tagline-italic">No finished FIFO stock available yet.</td></tr>'}
            </tbody>
          </table></div>
        </div>
      </div>

      <div class="card">
        <h3>Recent Production Batches &amp; Bilingual Sticker Labels</h3>
        <div class="table-wrap mt-sm"><table class="data-table">
          <thead><tr><th>Batch ID</th><th>Flavour</th><th>Scale</th><th>Mfg / Best-Before</th><th>Cool</th><th>Yield / Packs</th><th>QC</th><th>Sticker Label</th></tr></thead>
          <tbody>
            ${batches.length > 0 ? batches.map(function (b) {
              return `<tr>
                <td><strong>${U.escapeHtml(b.batch_id)}</strong></td>
                <td>${U.escapeHtml(b.sku_name_en)}</td>
                <td class="tabular">${b.batch_scale_kg} kg</td>
                <td style="font-size:0.78rem;">${U.formatShortDate(b.mfg_date)} → ${U.formatShortDate(b.best_before_date)}</td>
                <td class="tabular">${U.escapeHtml(b.cooling_minutes)}m</td>
                <td class="tabular">${U.escapeHtml(b.actual_yield_kg)}kg / ${U.escapeHtml(b.packs_produced)} pks</td>
                <td>${U.statusBadge(b.qc_decision)}</td>
                <td>${b.qc_decision === 'RELEASE' ? `<button type="button" class="btn btn-rose btn-sm js-print-label" data-batch="${U.escapeHtml(b.batch_id)}">Print Label</button>` : '—'}</td>
              </tr>`;
            }).join('') : '<tr><td colspan="8" class="tagline-italic">No batches recorded yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>
    `;

    App.ErpCoreViews.renderErpShell(root, '#/erp/production', user, html);

    coolingTimerInterval = setInterval(function () {
      document.querySelectorAll('.js-live-cool').forEach(function (el) {
        const st = el.getAttribute('data-start');
        if (!st) return;
        const mins = Math.max(0, Math.floor((Date.now() - Date.parse(st)) / 60000));
        el.textContent = mins >= 45 ? ('Ready (' + mins + 'm cooled)') : ('Cooling: ' + mins + ' / 45m');
        el.className = 'badge js-live-cool ' + (mins >= 45 ? 'badge-success' : 'badge-warning');
      });
    }, 15000);

    const updateBomPreview = function () {
      const skuId = document.getElementById('bt-sku').value;
      const scale = Number(document.getElementById('bt-scale').value || 1);
      const box = document.getElementById('bt-bom-preview');
      if (!skuId) {
        box.textContent = 'Select a flavour to preview weighed grams per batch.';
        return;
      }
      const lines = (masters.recipes || []).filter(function (r) { return r.sku_id === skuId; });
      if (lines.length === 0) {
        box.innerHTML = '<span class="badge badge-warning">No 1 kg recipe BOM saved for this SKU yet.</span>';
        return;
      }
      box.innerHTML = `<strong>Weigh List (${scale} kg batch):</strong> ` + lines.map(function (l) {
        const ing = ingMap[l.ing_id] || { name_en: l.ing_id, unit: 'g' };
        return U.escapeHtml(ing.name_en) + ': <strong>' + Math.round(Number(l.qty_per_1kg) * scale) + ' ' + U.escapeHtml(ing.unit) + '</strong>';
      }).join(' · ');
    };

    document.getElementById('bt-sku').onchange = updateBomPreview;
    document.getElementById('bt-scale').onchange = updateBomPreview;

    document.getElementById('bt-mode').onchange = function (e) {
      const full = e.target.value === 'FULL_QC';
      document.getElementById('bt-full-qc-fields').classList.toggle('hidden', !full);
      document.getElementById('bt-submit-btn').textContent = full ? 'Save Batch & Run 45m QC Gate' : 'Start Cooling & Generate Batch ID';
    };

    document.getElementById('batch-card-form').onsubmit = async function (e) {
      e.preventDefault();
      const submitBtn = document.getElementById('bt-submit-btn');
      submitBtn.disabled = true;
      const mode = document.getElementById('bt-mode').value;
      const nowIso = new Date().toISOString();
      const payload = {
        sku_id: document.getElementById('bt-sku').value,
        batch_scale_kg: Number(document.getElementById('bt-scale').value),
        mfg_date: document.getElementById('bt-date').value,
        qc_notes: document.getElementById('bt-notes').value.trim(),
        cooling_start: nowIso
      };

      if (mode === 'START_COOLING') {
        payload.qc_decision = 'HOLD';
        payload.cooling_minutes = 0;
      } else {
        const mins = Number(document.getElementById('bt-cool-mins').value || 0);
        payload.cooling_start = new Date(Date.now() - mins * 60000).toISOString();
        payload.cooling_end = nowIso;
        payload.cooling_minutes = mins;
        payload.actual_yield_kg = Number(document.getElementById('bt-yield').value || 0);
        payload.packs_produced = Number(document.getElementById('bt-packs').value || 0);
        payload.qc_decision = document.getElementById('bt-decision').value;
        document.querySelectorAll('.bt-qc-sel').forEach(function (sel) {
          payload['qc_' + sel.getAttribute('data-qc')] = sel.value;
        });
      }

      try {
        const res = await App.API.callApi('saveProductionBatch', payload);
        if (res.autoRejectedWarmSeal) {
          U.toast('AUTO-REJECTED: Cooling < 45 mins! Warm seal prohibited.', 'error');
        } else {
          U.toast('Batch ' + res.batch.batch_id + ' saved (' + res.batch.qc_decision + ')!', 'info');
        }
        renderProduction(root, user);
      } catch (err) {
        U.toast(err.message, 'error');
        submitBtn.disabled = false;
      }
    };

    document.querySelectorAll('.js-eval-hold').forEach(function (btn) {
      btn.onclick = function () {
        const b = batches.find(function (x) { return x.batch_id === btn.getAttribute('data-batch'); });
        if (!b) return;
        const elapsed = b.cooling_start ? Math.max(0, Math.floor((Date.now() - Date.parse(b.cooling_start)) / 60000)) : 0;
        U.openModal('Complete Cooling & QC: ' + b.batch_id, `
          <div class="badge ${elapsed >= 45 ? 'badge-success' : 'badge-danger'} mb-md">Elapsed Cooling Time: ${elapsed} minutes (Min required: 45 min)</div>
          <form id="eval-hold-form" class="form-grid">
            <div class="form-grid form-grid-2">
              <div class="field"><label>Actual Yield (kg)</label><input id="ev-yield" type="number" step="0.01" value="0.98" required /></div>
              <div class="field"><label>Good Packs *</label><input id="ev-packs" type="number" min="1" value="38" required /></div>
            </div>
            <div class="form-grid form-grid-3">
              ${['Crunch', 'Taste', 'Colour', 'Seal', 'Weight', 'Label'].map(function (chk) {
                return `<div class="field"><label>${chk}</label><select class="ev-qc" data-qc="${chk.toLowerCase()}"><option value="PASS">PASS</option><option value="FAIL">FAIL</option></select></div>`;
              }).join('')}
            </div>
            <div class="field">
              <label>Disposition</label>
              <select id="ev-dec"><option value="RELEASE">RELEASE</option><option value="HOLD">KEEP ON HOLD</option><option value="REJECT">REJECT</option></select>
            </div>
            <button type="submit" class="btn btn-primary">Submit QC Decision</button>
          </form>
        `, function () {
          document.getElementById('eval-hold-form').onsubmit = async function (ev) {
            ev.preventDefault();
            const qcPayload = {
              batch_id: b.batch_id,
              cooling_end: new Date().toISOString(),
              actual_yield_kg: Number(document.getElementById('ev-yield').value),
              packs_produced: Number(document.getElementById('ev-packs').value),
              qc_decision: document.getElementById('ev-dec').value
            };
            document.querySelectorAll('.ev-qc').forEach(function (sel) {
              qcPayload['qc_' + sel.getAttribute('data-qc')] = sel.value;
            });
            try {
              const r = await App.API.callApi('updateBatchCoolingOrQc', qcPayload);
              U.closeModal();
              if (r.autoRejectedWarmSeal) U.toast('Auto-Rejected: Warm seal (<45m cooling)!', 'error');
              else U.toast('Batch updated -> ' + r.batch.qc_decision, 'info');
              renderProduction(root, user);
            } catch (err) { U.toast(err.message, 'error'); }
          };
        });
      };
    });

    document.querySelectorAll('.js-print-label').forEach(function (btn) {
      btn.onclick = async function () {
        const b = batches.find(function (x) { return x.batch_id === btn.getAttribute('data-batch'); });
        if (!b) return;
        let settings = {};
        try { settings = (await App.API.callApi('ping', {}, { cacheKey: 'ping' })).settings || {}; } catch (e) {}
        U.openModal('Bilingual Sticker Label: ' + b.batch_id, `
          ${U.buildStickerLabelHtml(b, settings)}
          <div class="flex items-center justify-between gap-sm mt-md">
            <div class="field" style="width:120px;"><label for="lbl-copies">Copies</label><input id="lbl-copies" type="number" min="1" max="12" value="4" /></div>
            <button type="button" class="btn btn-primary" id="do-print-labels">Print / Save PDF</button>
          </div>
        `, function () {
          document.getElementById('do-print-labels').onclick = function () {
            U.printBilingualLabels(b, settings, Number(document.getElementById('lbl-copies').value || 4));
          };
        });
      };
    });

    document.getElementById('export-fifo-csv').onclick = function () {
      App.API.exportToExcelCsv('murimagic_fifo_stock.csv', fifoStock, [
        { key: 'batch_id', label: 'Batch ID' },
        { key: 'sku_name_en', label: 'Flavour' },
        { key: 'packs_remaining', label: 'Packs Remaining' },
        { key: 'mfg_date', label: 'Mfg Date' },
        { key: 'best_before_date', label: 'Best Before' },
        { key: 'freshness', label: 'Freshness' }
      ]);
    };
  }

  /**
   * SALES: WEEKLY KIRANA FIELD ROUTE (OFFLINE QUEUE) + DIRECT ORDERS
   */
  async function renderSales(root, user) {
    clearCoolingTimer();
    App.ErpCoreViews.renderErpShell(root, '#/erp/sales', user, U.skeletonGrid(3));

    let routeBundle, ordersBundle;
    try {
      const res = await Promise.all([
        App.API.callApi('getFieldRouteBundle', {}, { cacheKey: 'field_route' }),
        App.API.callApi('getDirectOrders', {}, { cacheKey: 'direct_orders' })
      ]);
      routeBundle = res[0];
      ordersBundle = res[1];
    } catch (err) {
      App.ErpCoreViews.renderErpShell(root, '#/erp/sales', user, U.emptyState('Sales Load Error', err.message, ''));
      return;
    }

    const shops = routeBundle.shops || [];
    const skus = routeBundle.skus || [];
    const lastStockMap = routeBundle.lastStockMap || {};
    const visits = routeBundle.recentVisits || [];
    const orders = ordersBundle.orders || [];

    function renderShopOptions(selectedId) {
      return '<option value="">-- Select Shop --</option>' + shops.map(function (s) {
        const sel = s.party_id === selectedId ? 'selected' : '';
        return `<option value="${U.escapeHtml(s.party_id)}" ${sel}>${s.is_today_route ? '★ TODAY: ' : ''}${U.escapeHtml(s.name)} — ${U.escapeHtml(s.area_route)} (Due ${U.formatInr(s.current_credit_inr)})</option>`;
      }).join('');
    }

    function renderSkuOptions(selectedId) {
      return '<option value="">-- Select SKU --</option>' + skus.map(function (s) {
        const sel = s.sku_id === selectedId ? 'selected' : '';
        return `<option value="${U.escapeHtml(s.sku_id)}" ${sel}>${U.escapeHtml(s.name_en)} (Dist ${U.formatInr(s.dist_price_inr)} · Avail ${s.available_fifo_packs})</option>`;
      }).join('');
    }

    function renderVisitsRows() {
      return visits.slice(0, 50).map(function (v) {
        return `<tr>
          <td>${U.formatShortDate(v.visit_date)}</td>
          <td>${U.escapeHtml(v.shop_id)}</td>
          <td>${U.escapeHtml(v.sku_id)}</td>
          <td class="tabular">${U.escapeHtml(v.sold_packs)}</td>
          <td class="tabular">${U.formatInr(v.amount_due_inr)}</td>
          <td class="tabular">${U.formatInr(v.cash_collected_inr)}</td>
          <td class="tabular">${U.escapeHtml(v.new_placed_packs)}</td>
          <td>${v.credit_cap_exceeded ? '<span class="badge badge-danger">CAP EXCEEDED</span>' : '<span class="badge badge-success">OK</span>'}</td>
        </tr>`;
      }).join('');
    }

    function renderRouteListRows() {
      return shops.length > 0 ? shops.map(function (s) {
        return `<tr>
          <td><strong>${U.escapeHtml(s.name)}</strong><div style="font-size:0.76rem;">${U.escapeHtml(s.area_route)}</div></td>
          <td>${s.is_today_route ? '<span class="badge badge-success">' + U.escapeHtml(s.visit_day) + ' TODAY</span>' : U.escapeHtml(s.visit_day)}</td>
          <td class="tabular">${U.formatInr(s.current_credit_inr)} / ${U.formatInr(s.weekly_credit_cap_inr)}</td>
        </tr>`;
      }).join('') : '<tr><td colspan="3" class="tagline-italic">Add Kirana shops in Masters first.</td></tr>';
    }

    const html = `
      <div class="flex justify-between items-center flex-wrap gap-md mb-md">
        <div>
          <div class="eyebrow">Field Route (${U.escapeHtml(routeBundle.todayDayCode)}) &amp; Direct Channels</div>
          <h1>Kirana Consignment &amp; Direct Sales</h1>
        </div>
        <div class="flex gap-xs">
          <button type="button" class="btn btn-primary btn-sm" id="tab-route-btn">Weekly Shop Route</button>
          <button type="button" class="btn btn-outline btn-sm" id="tab-orders-btn">Direct Orders (${orders.length})</button>
        </div>
      </div>

      <div id="sales-route-panel">
        <div class="grid grid-2 mb-lg" style="align-items:start;">
          <div class="card-rose-frame">
            <h3>Quick Shop Visit &amp; Consignment Form</h3>
            <p class="tagline-italic" style="font-size:0.84rem;">Works offline on weak connections — entries auto-queue and sync cleanly.</p>
            <form id="visit-form" class="form-grid mt-sm">
              <div class="field">
                <label for="vs-shop">Kirana Shop (Today's Route First) *</label>
                <select id="vs-shop" required>${renderShopOptions('')}</select>
              </div>
              <div class="field">
                <label for="vs-sku">Flavour *</label>
                <select id="vs-sku" required>${renderSkuOptions('')}</select>
              </div>
              <div class="form-grid form-grid-2">
                <div class="field"><label for="vs-open">Opening Placed Packs</label><input id="vs-open" type="number" min="0" value="0" required /></div>
                <div class="field"><label for="vs-rem">Unsold Remaining Packs *</label><input id="vs-rem" type="number" min="0" value="0" required /></div>
              </div>
              <div class="form-grid form-grid-2">
                <div class="field"><label for="vs-cash">Cash Collected (₹) *</label><input id="vs-cash" type="number" step="0.5" min="0" value="0" required /></div>
                <div class="field"><label for="vs-new">New Restock Placed *</label><input id="vs-new" type="number" min="0" value="0" required /></div>
              </div>
              <div id="vs-live-calc" style="padding:10px; background:var(--brand-forest-soft); border-radius:8px; font-size:0.86rem;">
                Sold: 0 packs · Due: ₹0 · Closing: 0 packs
              </div>
              <button type="submit" class="btn btn-primary" id="vs-submit">Save Shop Visit</button>
            </form>
            <div id="vs-receipt-box" class="mt-md"></div>
          </div>

          <div class="card">
            <h3>Weekly Route List (${shops.length} Active Shops)</h3>
            <div class="table-wrap mt-sm"><table class="data-table">
              <thead><tr><th>Shop &amp; Area</th><th>Day</th><th>Due / 1-Wk Cap</th></tr></thead>
              <tbody id="route-shops-tbody">${renderRouteListRows()}</tbody>
            </table></div>
          </div>
        </div>

        <div class="card">
          <h3>Recent Consignment Visits</h3>
          <div class="table-wrap mt-sm"><table class="data-table">
            <thead><tr><th>Date</th><th>Shop</th><th>SKU</th><th>Sold</th><th>Due (68%)</th><th>Cash Collected</th><th>Restock</th><th>Cap Flag</th></tr></thead>
            <tbody id="recent-visits-tbody">${renderVisitsRows()}</tbody>
          </table></div>
        </div>
      </div>

      <div id="sales-orders-panel" class="hidden">
        <div class="card mb-md">
          <h3>Log Direct Order (WhatsApp / Instagram / Facebook / Pantry)</h3>
          <form id="erp-direct-order-form" class="form-grid form-grid-3 mt-sm">
            <div class="field"><label>Channel</label><select id="do-chan"><option>WHATSAPP</option><option>INSTAGRAM</option><option>FACEBOOK</option><option>PANTRY</option><option>CANTEEN</option><option>SOCIETY</option></select></div>
            <div class="field"><label>Customer Name *</label><input id="do-name" required /></div>
            <div class="field"><label>Phone</label><input id="do-phone" /></div>
            <div class="field"><label>Flavour *</label><select id="do-sku" required>${skus.map(function (s) { return `<option value="${U.escapeHtml(s.sku_id)}">${U.escapeHtml(s.name_en)} (₹${s.mrp_inr})</option>`; }).join('')}</select></div>
            <div class="field"><label>Qty Packs *</label><input id="do-qty" type="number" min="1" value="5" required /></div>
            <div class="field"><label>Payment / Status</label><select id="do-pay"><option value="PAID">PAID (Sync Cashbook)</option><option value="PENDING">PENDING</option></select></div>
            <div class="field"><label>Order Status</label><select id="do-stat"><option value="DELIVERED">DELIVERED (Deduct FIFO)</option><option value="PACKED">PACKED (Deduct FIFO)</option><option value="NEW">NEW</option></select></div>
            <div class="field" style="justify-content:end;"><button type="submit" class="btn btn-primary">Save Direct Order</button></div>
          </form>
        </div>

        <div class="card">
          <h3>Direct Orders Ledger</h3>
          <div class="table-wrap mt-sm"><table class="data-table">
            <thead><tr><th>Order ID</th><th>Channel</th><th>Customer</th><th>SKU × Qty</th><th>Total</th><th>Pay</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${orders.map(function (o) {
                return `<tr>
                  <td><strong>${U.escapeHtml(o.order_id)}</strong></td>
                  <td>${U.escapeHtml(o.channel)}</td>
                  <td>${U.escapeHtml(o.customer_name)}</td>
                  <td>${U.escapeHtml(o.sku_name_en)} × ${U.escapeHtml(o.qty_packs)}</td>
                  <td class="tabular">${U.formatInr(o.total_inr)}</td>
                  <td>${U.statusBadge(o.payment_status)}</td>
                  <td>${U.statusBadge(o.order_status)}</td>
                  <td>${o.order_status === 'NEW' ? `<button type="button" class="btn btn-outline btn-sm js-mark-delivered" data-id="${U.escapeHtml(o.order_id)}">Deliver &amp; Paid</button>` : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        </div>
      </div>
    `;

    App.ErpCoreViews.renderErpShell(root, '#/erp/sales', user, html);

    document.getElementById('tab-route-btn').onclick = function () {
      document.getElementById('sales-route-panel').classList.remove('hidden');
      document.getElementById('sales-orders-panel').classList.add('hidden');
      document.getElementById('tab-route-btn').className = 'btn btn-primary btn-sm';
      document.getElementById('tab-orders-btn').className = 'btn btn-outline btn-sm';
    };
    document.getElementById('tab-orders-btn').onclick = function () {
      document.getElementById('sales-route-panel').classList.add('hidden');
      document.getElementById('sales-orders-panel').classList.remove('hidden');
      document.getElementById('tab-route-btn').className = 'btn btn-outline btn-sm';
      document.getElementById('tab-orders-btn').className = 'btn btn-primary btn-sm';
    };

    const recalcVisit = function () {
      const sku = skus.find(function (s) { return s.sku_id === document.getElementById('vs-sku').value; });
      const open = Number(document.getElementById('vs-open').value || 0);
      const rem = Number(document.getElementById('vs-rem').value || 0);
      const restock = Number(document.getElementById('vs-new').value || 0);
      const sold = Math.max(0, open - rem);
      const distPrice = sku ? Number(sku.dist_price_inr || 0) : 0;
      const due = Math.round(sold * distPrice * 100) / 100;
      document.getElementById('vs-live-calc').innerHTML =
        `Sold: <strong>${sold} pks</strong> · 68% Due: <strong>${U.formatInr(due)}</strong> · Closing Stock: <strong>${rem + restock} pks</strong>`;
    };

    const autoFillOpening = function () {
      const shopId = document.getElementById('vs-shop').value;
      const skuId = document.getElementById('vs-sku').value;
      if (shopId && skuId) {
        const last = lastStockMap[shopId + '::' + skuId];
        document.getElementById('vs-open').value = last ? last.closing_stock_packs : 0;
      }
      recalcVisit();
    };

    document.getElementById('vs-shop').onchange = autoFillOpening;
    document.getElementById('vs-sku').onchange = autoFillOpening;
    ['vs-open', 'vs-rem', 'vs-new'].forEach(function (id) {
      document.getElementById(id).oninput = recalcVisit;
    });

    document.getElementById('visit-form').onsubmit = async function (e) {
      e.preventDefault();
      const submitBtn = document.getElementById('vs-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving Visit...';

      const shopId = document.getElementById('vs-shop').value;
      const skuId = document.getElementById('vs-sku').value;
      const shop = shops.find(function (s) { return s.party_id === shopId; });
      const sku = skus.find(function (s) { return s.sku_id === skuId; });
      const payload = {
        shop_id: shopId,
        sku_id: skuId,
        opening_placed_packs: Number(document.getElementById('vs-open').value),
        remaining_packs: Number(document.getElementById('vs-rem').value),
        cash_collected_inr: Number(document.getElementById('vs-cash').value),
        new_placed_packs: Number(document.getElementById('vs-new').value)
      };

      try {
        const res = await App.API.callApi('saveConsignmentVisit', payload, {
          allowOfflineQueue: true,
          queueLabel: 'Shop visit: ' + (shop ? shop.name : payload.shop_id)
        });
        if (res._queuedOffline) {
          U.toast('Offline! Visit queued and will sync when signal returns.', 'warning');
          if (typeof App.updateOfflineBar === 'function') App.updateOfflineBar();
          return;
        }

        const v = res.visit;
        // Update live route state cleanly without losing the WhatsApp receipt
        if (shop) shop.current_credit_inr = res.shopBalanceInr;
        if (sku) sku.available_fifo_packs = Math.max(0, Number(sku.available_fifo_packs || 0) - Number(v.new_placed_packs || 0));
        lastStockMap[shopId + '::' + skuId] = {
          closing_stock_packs: v.closing_stock_packs,
          visit_date: v.visit_date
        };
        visits.unshift(v);

        document.getElementById('vs-shop').innerHTML = renderShopOptions(shopId);
        document.getElementById('vs-sku').innerHTML = renderSkuOptions('');
        document.getElementById('route-shops-tbody').innerHTML = renderRouteListRows();
        document.getElementById('recent-visits-tbody').innerHTML = renderVisitsRows();

        document.getElementById('vs-open').value = 0;
        document.getElementById('vs-rem').value = 0;
        document.getElementById('vs-cash').value = 0;
        document.getElementById('vs-new').value = 0;
        recalcVisit();

        const waText = `Muri Magic Receipt (${v.visit_date})\nShop: ${shop ? shop.name : v.shop_id}\nFlavour: ${sku ? sku.name_en : v.sku_id}\nSold: ${v.sold_packs} | Due: ₹${v.amount_due_inr}\nCash Paid: ₹${v.cash_collected_inr}\nRestocked: ${v.new_placed_packs} | Closing Shelf: ${v.closing_stock_packs}\nBalance Due: ₹${res.shopBalanceInr}`;
        const waUrl = U.buildWhatsAppLink(shop ? shop.phone : '', waText);
        document.getElementById('vs-receipt-box').innerHTML = `
          <div class="card" style="background:var(--brand-forest-soft);">
            <strong>Saved Visit ${U.escapeHtml(v.visit_id)}!</strong>
            <div class="mt-sm"><a class="btn btn-primary btn-sm" href="${U.escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">Send WhatsApp Receipt</a></div>
          </div>
        `;
        U.toast('Shop visit saved!', 'info');
      } catch (err) {
        U.toast(err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Shop Visit';
      }
    };

    document.getElementById('erp-direct-order-form').onsubmit = async function (e) {
      e.preventDefault();
      try {
        await App.API.callApi('saveDirectOrder', {
          channel: document.getElementById('do-chan').value,
          customer_name: document.getElementById('do-name').value.trim(),
          customer_phone: document.getElementById('do-phone').value.trim(),
          sku_id: document.getElementById('do-sku').value,
          qty_packs: Number(document.getElementById('do-qty').value),
          payment_status: document.getElementById('do-pay').value,
          order_status: document.getElementById('do-stat').value
        });
        U.toast('Direct order saved!', 'info');
        renderSales(root, user);
      } catch (err) { U.toast(err.message, 'error'); }
    };

    document.querySelectorAll('.js-mark-delivered').forEach(function (btn) {
      btn.onclick = async function () {
        try {
          await App.API.callApi('saveDirectOrder', {
            order_id: btn.getAttribute('data-id'),
            order_status: 'DELIVERED',
            payment_status: 'PAID'
          });
          U.toast('Order delivered & synced to Cashbook!', 'info');
          renderSales(root, user);
        } catch (err) { U.toast(err.message, 'error'); }
      };
    });
  }

  /**
   * FINANCE, BREAK-EVEN, 50% REINVESTMENT, TRACEABILITY & HERO SCORECARD (ADMIN)
   */
  async function renderFinance(root, user) {
    clearCoolingTimer();
    if (user.role !== 'ADMIN') {
      App.ErpCoreViews.renderErpShell(root, '#/erp/finance', user, U.emptyState('Admin Only', 'Finance & Compliance reports require Founder ADMIN.', ''));
      return;
    }
    App.ErpCoreViews.renderErpShell(root, '#/erp/finance', user, U.skeletonGrid(3));

    let fin, hero;
    try {
      const res = await Promise.all([
        App.API.callApi('getFinanceComplianceBundle', {}),
        App.API.callApi('getHeroValidationReport', {})
      ]);
      fin = res[0];
      hero = res[1];
    } catch (err) {
      App.ErpCoreViews.renderErpShell(root, '#/erp/finance', user, U.emptyState('Finance Load Error', err.message, ''));
      return;
    }

    const sum = fin.summary || {};
    const heroChart = (hero.scorecard || []).map(function (h, i) {
      return { label: h.name_en, value: h.weighted_score, color: i === 0 ? '#133C33' : '#856404' };
    });

    const html = `
      <div class="flex justify-between items-center flex-wrap gap-md mb-md">
        <div>
          <div class="eyebrow">Finance, Compliance &amp; 4→8→12→24 Validation</div>
          <h1>P&amp;L, Break-Even, Traceability &amp; Hero Scorecard</h1>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="export-cashbook-csv">Export Cashbook CSV</button>
      </div>

      <div class="grid grid-4 mb-lg">
        <div class="kpi-card"><div class="kpi-label">Cash In (${U.escapeHtml(fin.monthKey)})</div><div class="kpi-value">${U.formatInr(sum.cashInInr)}</div><div class="kpi-sub">Consignment Billed: ${U.formatInr(sum.monthlyConsignmentBilledInr)}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Cash Out</div><div class="kpi-value">${U.formatInr(sum.cashOutInr)}</div><div class="kpi-sub">Fixed Overheads: ${U.formatInr(sum.fixedOverheadsInr)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Net Profit / 50% Reinvest</div><div class="kpi-value">${U.formatInr(sum.netCashProfitInr)}</div><div class="kpi-sub">50% Stock Pool: ${U.formatInr(sum.reinvestmentReserveInr)}</div></div>
        <div class="kpi-card rose"><div class="kpi-label">Break-Even View</div><div class="kpi-value">${sum.breakEvenPacks !== null ? U.escapeHtml(sum.breakEvenPacks) + ' pks' : 'Pending Bills'}</div><div class="kpi-sub">Avg Margin/Pk: ${U.formatInr(sum.avgContributionPerPackInr)}</div></div>
      </div>

      <div class="grid grid-2 mb-lg" style="align-items:start;">
        <div class="card-rose-frame">
          <h3>Weighted Hero-SKU Validation Scorecard</h3>
          <p class="tagline-italic" style="font-size:0.82rem;">Weights: Sales 30% + Repeat 25% + Profit 20% + Feedback 15% + Simplicity 10%</p>
          ${U.renderBarChartSvg(heroChart, { suffix: ' pts', ariaLabel: 'Hero SKU weighted scores' })}
          <div class="table-wrap mt-md"><table class="data-table">
            <thead><tr><th>SKU</th><th>Sold</th><th>Repeat</th><th>Margin</th><th>Score</th><th>Status</th></tr></thead>
            <tbody>
              ${(hero.scorecard || []).map(function (h) {
                return `<tr>
                  <td><strong>${U.escapeHtml(h.name_en)}</strong></td>
                  <td class="tabular">${h.packs_sold}</td>
                  <td class="tabular">${h.repeat_rate_pct}%</td>
                  <td class="tabular">${h.dist_margin_pct}%</td>
                  <td class="tabular"><strong>${h.weighted_score}</strong></td>
                  <td>${U.statusBadge(h.recommendation)}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        </div>

        <div class="grid">
          <div class="card">
            <h3>FSSAI Complaint &amp; Batch Traceability</h3>
            <form id="trace-form" class="flex gap-sm mt-sm">
              <input id="trace-batch-id" required placeholder="Enter Batch ID (e.g., MM-01-...)" style="flex:1; min-height:44px; padding:0 12px; border:1px solid #D5D0C5; border-radius:8px;" />
              <button type="submit" class="btn btn-primary btn-sm">Trace Batch</button>
            </form>
            <div id="trace-result" class="mt-md"></div>
          </div>

          <div class="card">
            <h3>Log Overhead / Utility / Wage Expense</h3>
            <form id="cashbook-form" class="form-grid form-grid-2 mt-sm">
              <div class="field"><label>Type</label><select id="cb-type"><option value="EXPENSE">EXPENSE</option><option value="INCOME">INCOME</option><option value="REINVESTMENT">REINVESTMENT</option></select></div>
              <div class="field"><label>Category</label><select id="cb-cat"><option>UTILITIES</option><option>LABOUR</option><option>MARKETING</option><option>OTHER</option><option>RAW_MATERIAL</option></select></div>
              <div class="field"><label>Description *</label><input id="cb-desc" required placeholder="e.g., Gas cylinder / Helper wage" /></div>
              <div class="field"><label>Amount (₹) *</label><input id="cb-amt" type="number" step="0.5" min="1" required /></div>
              <button type="submit" class="btn btn-primary btn-sm">Save Cashbook Entry</button>
            </form>
          </div>
        </div>
      </div>

      <div class="card">
        <h3>Shop Receivables &amp; Cashbook Recent Transactions</h3>
        <div class="table-wrap mt-sm"><table class="data-table">
          <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            ${fin.cashbook.slice(0, 30).map(function (t) {
              return `<tr><td>${U.formatShortDate(t.date)}</td><td>${U.statusBadge(t.type)}</td><td>${U.escapeHtml(t.category)}</td><td>${U.escapeHtml(t.description)}</td><td class="tabular"><strong>${U.formatInr(t.amount_inr)}</strong></td></tr>`;
            }).join('')}
          </tbody>
        </table></div>
      </div>
    `;

    App.ErpCoreViews.renderErpShell(root, '#/erp/finance', user, html);

    document.getElementById('export-cashbook-csv').onclick = function () {
      App.API.exportToExcelCsv('murimagic_cashbook.csv', fin.cashbook, [
        { key: 'txn_id', label: 'Txn ID' },
        { key: 'date', label: 'Date' },
        { key: 'type', label: 'Type' },
        { key: 'category', label: 'Category' },
        { key: 'description', label: 'Description' },
        { key: 'amount_inr', label: 'Amount INR' }
      ]);
    };

    document.getElementById('trace-form').onsubmit = async function (e) {
      e.preventDefault();
      const resBox = document.getElementById('trace-result');
      try {
        const tr = await App.API.callApi('getBatchTraceability', { batch_id: document.getElementById('trace-batch-id').value.trim() });
        resBox.innerHTML = `
          <div style="font-size:0.84rem; background:var(--brand-forest-soft); padding:10px; border-radius:8px;">
            <div><strong>Batch:</strong> ${U.escapeHtml(tr.batch.batch_id)} (${U.statusBadge(tr.batch.qc_decision)})</div>
            <div><strong>Cooling:</strong> ${tr.batch.cooling_minutes} mins · <strong>Mfg:</strong> ${U.formatShortDate(tr.batch.mfg_date)}</div>
            <div><strong>Linked Purchase Bills:</strong> ${tr.ingredientPurchases.map(function (p) { return U.escapeHtml(p.bill_number); }).join(', ') || 'None'}</div>
            <div><strong>Shops Delivered:</strong> ${tr.consignmentDeliveries.map(function (d) { return U.escapeHtml(d.shop_name) + ' (' + d.packs_placed + 'pks)'; }).join(', ') || 'None'}</div>
            <div><strong>Direct Customers:</strong> ${tr.directDeliveries.map(function (d) { return U.escapeHtml(d.customer_name) + ' (' + d.qty_packs + 'pks)'; }).join(', ') || 'None'}</div>
          </div>
        `;
      } catch (err) { resBox.innerHTML = `<div class="badge badge-danger">${U.escapeHtml(err.message)}</div>`; }
    };

    document.getElementById('cashbook-form').onsubmit = async function (e) {
      e.preventDefault();
      try {
        await App.API.callApi('saveCashbookEntry', {
          type: document.getElementById('cb-type').value,
          category: document.getElementById('cb-cat').value,
          description: document.getElementById('cb-desc').value.trim(),
          amount_inr: Number(document.getElementById('cb-amt').value)
        });
        U.toast('Cashbook entry saved!', 'info');
        renderFinance(root, user);
      } catch (err) { U.toast(err.message, 'error'); }
    };
  }

  /**
   * AUTOMATION, AI INSIGHTS, HELPER USERS, FEEDBACK MODERATION & SETTINGS (ADMIN)
   */
  async function renderSettings(root, user) {
    clearCoolingTimer();
    if (user.role !== 'ADMIN') {
      App.ErpCoreViews.renderErpShell(root, '#/erp/settings', user, U.emptyState('Admin Only', 'Settings require Founder ADMIN access.', ''));
      return;
    }
    App.ErpCoreViews.renderErpShell(root, '#/erp/settings', user, U.skeletonGrid(3));

    let data, usersRes;
    try {
      const res = await Promise.all([
        App.API.callApi('getSettingsAndLogs', {}),
        App.API.callApi('manageHelperUser', { mode: 'LIST' })
      ]);
      data = res[0];
      usersRes = res[1];
    } catch (err) {
      App.ErpCoreViews.renderErpShell(root, '#/erp/settings', user, U.emptyState('Settings Error', err.message, ''));
      return;
    }

    const s = data.settings || {};
    const html = `
      <div class="flex justify-between items-center flex-wrap gap-md mb-md">
        <div>
          <div class="eyebrow">System Automation, AI &amp; Security</div>
          <h1>Settings, Helpers, AI &amp; Backups</h1>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-manual-backup">Run Drive Backup Now</button>
      </div>

      <div class="grid grid-2 mb-lg" style="align-items:start;">
        <div class="card">
          <h3>Business &amp; Compliance Settings</h3>
          <form id="settings-form" class="form-grid mt-sm">
            <div class="form-grid form-grid-2">
              <div class="field"><label>FSSAI Basic Reg No.</label><input id="st-fssai" value="${U.escapeHtml(s.fssaiNumber || '')}" /></div>
              <div class="field"><label>WhatsApp Business No.</label><input id="st-wa" value="${U.escapeHtml(s.whatsappNumber || '')}" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div class="field"><label>Admin Alert Email</label><input id="st-email" type="email" value="${U.escapeHtml(s.adminEmail || '')}" /></div>
              <div class="field"><label>Target Margin (%)</label><input id="st-margin" type="number" value="${U.escapeHtml(s.targetMarginPct || 25)}" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div class="field"><label>GST Registered?</label><select id="st-gst-on"><option value="false" ${!s.gstEnabled ? 'selected' : ''}>No (Optional until threshold)</option><option value="true" ${s.gstEnabled ? 'selected' : ''}>Yes</option></select></div>
              <div class="field"><label>GSTIN (Optional)</label><input id="st-gstin" value="${U.escapeHtml(s.gstin || '')}" /></div>
            </div>
            <div class="field">
              <label>Google Gemini Free-Tier API Key (${s.geminiConfigured ? 'Configured ✓' : 'Not Set'})</label>
              <input id="st-gemini" type="password" placeholder="Paste new key only to update (stored securely in GAS)" />
            </div>
            <button type="submit" class="btn btn-primary">Save Settings</button>
          </form>
        </div>

        <div class="card-rose-frame">
          <h3>Gemini Free-Tier Operational Assistant</h3>
          <p class="tagline-italic" style="font-size:0.84rem;">Advisory insights from live MuriOps data (gracefully disabled if no key set).</p>
          <div class="flex flex-wrap gap-xs mb-md">
            <button type="button" class="btn btn-primary btn-sm" id="btn-ai-digest">Generate Weekly Insights</button>
            <button type="button" class="btn btn-rose btn-sm" id="btn-ai-label">Suggest Bengali Label Copy</button>
          </div>
          <div id="ai-output-box" class="card" style="background:var(--canvas-bg); min-height:110px; white-space:pre-wrap; font-size:0.88rem;">
            Click a button above to request advisory guidance.
          </div>
        </div>
      </div>

      <div class="grid grid-2 mb-lg">
        <div class="card">
          <h3>Part-Time Helper &amp; User Accounts</h3>
          <form id="helper-form" class="form-grid form-grid-3 mt-sm mb-md">
            <div class="field"><label>Name</label><input id="hlp-name" required /></div>
            <div class="field"><label>Email</label><input id="hlp-email" type="email" required /></div>
            <div class="field"><label>Password (8+)</label><input id="hlp-pass" type="password" minlength="8" required /></div>
            <button type="submit" class="btn btn-outline btn-sm">+ Create Helper</button>
          </form>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Name</th><th>Role</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${(usersRes.users || []).map(function (u) {
                return `<tr><td>${U.escapeHtml(u.name)}<div style="font-size:0.75rem;">${U.escapeHtml(u.email)}</div></td><td>${U.escapeHtml(u.role)}</td><td>${U.statusBadge(u.status)}</td>
                  <td>${u.user_id !== user.userId ? `<button type="button" class="btn btn-outline btn-sm js-toggle-user" data-id="${U.escapeHtml(u.user_id)}">Toggle</button>` : 'You'}</td></tr>`;
              }).join('')}
            </tbody>
          </table></div>
        </div>

        <div class="card">
          <h3>Customer Feedback Moderation</h3>
          <div class="table-wrap mt-sm"><table class="data-table">
            <thead><tr><th>Reviewer</th><th>Rating</th><th>Comment</th><th>Public</th></tr></thead>
            <tbody>
              ${(data.feedbackList || []).slice(0, 15).map(function (f) {
                const pub = f.public_approved === true || String(f.public_approved).toUpperCase() === 'TRUE';
                return `<tr>
                  <td>${U.escapeHtml(f.reviewer_name)}</td>
                  <td>${f.rating_1_to_5}★</td>
                  <td style="font-size:0.8rem;">${U.escapeHtml(f.comment)}</td>
                  <td><button type="button" class="btn btn-sm ${pub ? 'btn-primary' : 'btn-outline'} js-mod-fb" data-id="${U.escapeHtml(f.feedback_id)}" data-pub="${pub ? 'false' : 'true'}">${pub ? 'Approved' : 'Approve'}</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>
        </div>
      </div>

      <div class="card">
        <h3>Scheduled Triggers (${(data.triggers || []).length}) &amp; Recent Audit Trail</h3>
        <div class="flex gap-xs flex-wrap mb-sm">
          ${(data.triggers || []).map(function (t) { return `<span class="badge badge-success">${U.escapeHtml(t.handler)}</span>`; }).join('') || '<span class="badge badge-warning">No triggers installed yet</span>'}
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Summary</th><th>Status</th></tr></thead>
          <tbody>
            ${(data.auditLogs || []).slice(0, 20).map(function (a) {
              return `<tr><td style="font-size:0.76rem;">${U.escapeHtml(a.timestamp)}</td><td>${U.escapeHtml(a.role)}</td><td>${U.escapeHtml(a.action)}</td><td style="font-size:0.8rem;">${U.escapeHtml(a.summary)}</td><td>${U.statusBadge(a.status)}</td></tr>`;
            }).join('')}
          </tbody>
        </table></div>
      </div>
    `;

    App.ErpCoreViews.renderErpShell(root, '#/erp/settings', user, html);

    document.getElementById('btn-manual-backup').onclick = function () {
      U.confirmDialog('Run Spreadsheet Backup', 'Create an immediate snapshot of MuriOps_Master_DB in your Google Drive Weekly_Backups folder?', 'Backup Now', async function () {
        try {
          const r = await App.API.callApi('runManualBackup', {});
          U.toast('Backup saved: ' + r.fileName, 'info');
        } catch (err) { U.toast(err.message, 'error'); }
      });
    };

    document.getElementById('settings-form').onsubmit = async function (e) {
      e.preventDefault();
      try {
        await App.API.callApi('updateBusinessSettings', {
          fssaiNumber: document.getElementById('st-fssai').value.trim(),
          whatsappNumber: document.getElementById('st-wa').value.trim(),
          adminEmail: document.getElementById('st-email').value.trim(),
          targetMarginPct: Number(document.getElementById('st-margin').value),
          gstEnabled: document.getElementById('st-gst-on').value === 'true',
          gstin: document.getElementById('st-gstin').value.trim(),
          geminiApiKey: document.getElementById('st-gemini').value.trim()
        });
        U.toast('Settings updated!', 'info');
        renderSettings(root, user);
      } catch (err) { U.toast(err.message, 'error'); }
    };

    document.getElementById('btn-ai-digest').onclick = async function () {
      const box = document.getElementById('ai-output-box');
      box.textContent = 'Analysing live MuriOps metrics...';
      try {
        const res = await App.API.callApi('generateAiInsight', { mode: 'WEEKLY_DIGEST' });
        box.textContent = res.text;
      } catch (err) { box.textContent = err.message; }
    };

    document.getElementById('btn-ai-label').onclick = function () {
      U.openModal('Suggest Bengali Label Copy', `
        <form id="ai-label-form" class="form-grid">
          <div class="field"><label for="ai-flav">Flavour Name (English) *</label><input id="ai-flav" required placeholder="e.g., Kasundi Mustard Muri" /></div>
          <div class="field"><label for="ai-ings">Key Ingredients (Optional)</label><input id="ai-ings" placeholder="e.g., Roasted muri, Bengal kasundi, black salt" /></div>
          <button type="submit" class="btn btn-primary">Generate Suggestion</button>
        </form>
      `, function () {
        document.getElementById('ai-label-form').onsubmit = async function (ev) {
          ev.preventDefault();
          const flavour = document.getElementById('ai-flav').value.trim();
          const ings = document.getElementById('ai-ings').value.trim();
          U.closeModal();
          const box = document.getElementById('ai-output-box');
          box.textContent = 'Generating Bengali & English copy...';
          try {
            const res = await App.API.callApi('generateAiInsight', { mode: 'LABEL_COPY', flavourName: flavour, ingredientsText: ings });
            box.textContent = res.text;
          } catch (err) { box.textContent = err.message; }
        };
      });
    };

    document.getElementById('helper-form').onsubmit = async function (e) {
      e.preventDefault();
      try {
        await App.API.callApi('manageHelperUser', {
          mode: 'CREATE_HELPER',
          name: document.getElementById('hlp-name').value.trim(),
          email: document.getElementById('hlp-email').value.trim(),
          password: document.getElementById('hlp-pass').value
        });
        U.toast('Helper account created!', 'info');
        renderSettings(root, user);
      } catch (err) { U.toast(err.message, 'error'); }
    };

    document.querySelectorAll('.js-toggle-user').forEach(function (b) {
      b.onclick = async function () {
        await App.API.callApi('manageHelperUser', { mode: 'TOGGLE_STATUS', user_id: b.getAttribute('data-id') });
        renderSettings(root, user);
      };
    });

    document.querySelectorAll('.js-mod-fb').forEach(function (b) {
      b.onclick = async function () {
        await App.API.callApi('moderateFeedback', {
          mode: 'MODERATE',
          feedback_id: b.getAttribute('data-id'),
          public_approved: b.getAttribute('data-pub') === 'true'
        });
        renderSettings(root, user);
      };
    });
  }

  App.ErpOpsViews = {
    renderProduction: renderProduction,
    renderSales: renderSales,
    renderFinance: renderFinance,
    renderSettings: renderSettings
  };
})(window.MuriApp);
