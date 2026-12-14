/**
 * ============================================================================
 * MURI MAGIC & MuriOps — Reusable UI Components, Media, Charts & QR Labels
 * File: frontend/js/ui.js
 * Depends on: js/config.js, js/api.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInr(val) {
    const num = Number(val || 0);
    if (isNaN(num)) return '₹0';
    return '₹' + num.toLocaleString('en-IN', {
      minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
      maximumFractionDigits: 2
    });
  }

  function formatShortDate(isoStr) {
    if (!isoStr) return '—';
    const d = String(isoStr).slice(0, 10);
    const parts = d.split('-');
    if (parts.length !== 3) return escapeHtml(d);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = Number(parts[1]) - 1;
    return parts[2] + ' ' + (months[mIdx] || parts[1]) + ' ' + parts[0];
  }

  function formatFssaiLabel(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return 'FSSAI Registered Kitchen';
    if (/fssai/i.test(clean)) return clean;
    return 'FSSAI Reg: ' + clean;
  }

  function toast(message, type) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' toast-error' : type === 'warning' ? ' toast-warning' : '');
    el.textContent = String(message || '');
    root.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 4200);
  }

  function openModal(title, bodyHtml, onMount) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="modal-panel" role="document">
        <div class="flex items-center justify-between mb-md" style="border-bottom: 1px solid var(--border-light); padding-bottom: 10px;">
          <h3 id="modal-title" style="margin:0;">${escapeHtml(title)}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="modal-close-btn" aria-label="Close modal">Close</button>
        </div>
        <div id="modal-body">${bodyHtml}</div>
      </div>
    `;
    root.classList.remove('hidden');

    const closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) closeBtn.onclick = closeModal;

    root.onclick = function (e) {
      if (e.target === root) closeModal();
    };
    if (typeof onMount === 'function') {
      onMount(document.getElementById('modal-body'));
    }
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  function confirmDialog(title, message, confirmLabel, onConfirm) {
    openModal(title, `
      <p style="color:var(--text-secondary); margin-top:0;">${escapeHtml(message)}</p>
      <div class="flex gap-sm justify-between mt-lg">
        <button type="button" class="btn btn-outline" id="dlg-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="dlg-confirm">${escapeHtml(confirmLabel || 'Confirm')}</button>
      </div>
    `, function () {
      document.getElementById('dlg-cancel').onclick = closeModal;
      document.getElementById('dlg-confirm').onclick = function () {
        closeModal();
        if (typeof onConfirm === 'function') onConfirm();
      };
    });
  }

  function skeletonGrid(count) {
    const cards = [];
    for (let i = 0; i < (count || 3); i++) {
      cards.push(`
        <div class="skeleton-card" aria-busy="true">
          <div class="skeleton-line w-40"></div>
          <div class="skeleton-line w-80"></div>
          <div class="skeleton-line w-60"></div>
        </div>
      `);
    }
    return `<div class="grid grid-3">${cards.join('')}</div>`;
  }

  function emptyState(title, message, ctaHtml) {
    return `
      <div class="card text-center" style="text-align:center; padding: 36px 20px;">
        <div class="eyebrow">Muri Magic</div>
        <h3>${escapeHtml(title)}</h3>
        <p class="tagline-italic" style="max-width:48ch; margin: 0 auto 18px;">${escapeHtml(message)}</p>
        ${ctaHtml || ''}
      </div>
    `;
  }

  function statusBadge(status) {
    const s = String(status || '').toUpperCase();
    let cls = 'badge-info';
    if (['RELEASE', 'ACTIVE_LAUNCH', 'HERO', 'VERIFIED', 'FRESH', 'PAID', 'DELIVERED', 'ACTIVE', 'ARCHIVED', 'HERO_CANDIDATE', 'PASS'].indexOf(s) !== -1) {
      cls = 'badge-success';
    } else if (['HOLD', 'EXPIRING_SOON', 'PENDING', 'UNCONFIRMED', 'VALIDATING', 'LEAD', 'PACKED', 'NEW', 'WARNING'].indexOf(s) !== -1) {
      cls = 'badge-warning';
    } else if (['REJECT', 'EXPIRED', 'FAIL', 'RECALLED', 'DISABLED', 'CANCELLED', 'NEEDS_REVIEW', 'ALERT'].indexOf(s) !== -1) {
      cls = 'badge-danger';
    } else if (s === 'PIPELINE') {
      cls = 'badge-rose';
    }
    return `<span class="badge ${cls}">${escapeHtml(s.replace(/_/g, ' '))}</span>`;
  }

  /**
   * Parses multiple URLs from image_url (supports comma-separated, newline-separated, or single URL).
   */
  function extractImageUrls(sku) {
    const raw = String((sku && sku.image_url) || '').trim();
    if (!raw) return [];
    return raw.split(/[\r\n,]+/)
      .map(function (u) { return u.trim(); })
      .filter(function (u) { return Boolean(u); });
  }

  /**
   * Renders the primary product card media (uses the first image in list, falls back to SVG).
   */
  function renderProductMediaHtml(sku) {
    const urls = extractImageUrls(sku);
    const primaryUrl = urls.length > 0 ? urls[0] : '';
    const hasVideo = Boolean(sku && sku.video_url);
    const multiBadge = urls.length > 1 ? `<span style="position:absolute; bottom:10px; right:10px; background:rgba(17,17,17,0.82); color:#FFC700; border-radius:var(--radius-pill); padding:2px 8px; font-size:0.72rem; font-weight:700;">+${urls.length - 1} photos</span>` : '';
    const svgFallback = App.ILLUSTRATIONS.pouchCardSvg(sku && sku.shelf_type);

    const visual = primaryUrl
      ? `<img class="product-photo" src="${escapeHtml(primaryUrl)}" alt="${escapeHtml(sku.name_en || 'Muri Magic Snack')}" loading="lazy" onerror="this.style.display='none'; if(this.nextElementSibling){this.nextElementSibling.style.display='block';}" />
         <div style="display:none;">${svgFallback}</div>`
      : svgFallback;

    return `
      <div class="product-media-box">
        <span class="weight-badge">${escapeHtml((sku && sku.pack_size_g) || 25)}g</span>
        <span class="price-badge">${formatInr((sku && sku.mrp_inr) || 0)}</span>
        ${visual}
        ${hasVideo ? '<span class="video-pill-badge">▶ Crunch Video</span>' : ''}
        ${multiBadge}
      </div>
    `;
  }

  /**
   * Renders an interactive multi-image thumbnail gallery for Flavour Detail view.
   */
  function renderProductGalleryHtml(sku) {
    const urls = extractImageUrls(sku);
    const svgFallback = App.ILLUSTRATIONS.pouchCardSvg(sku && sku.shelf_type);
    const primary = urls.length > 0 ? urls[0] : '';

    if (urls.length <= 1) {
      return renderProductMediaHtml(sku);
    }

    return `
      <div class="product-gallery-wrap">
        <div class="product-media-box" style="margin-bottom:10px;">
          <span class="weight-badge">${escapeHtml((sku && sku.pack_size_g) || 25)}g</span>
          <span class="price-badge">${formatInr((sku && sku.mrp_inr) || 0)}</span>
          <img id="gallery-main-img" class="product-photo" src="${escapeHtml(primary)}" alt="${escapeHtml(sku.name_en)}" onerror="this.style.display='none'; if(this.nextElementSibling){this.nextElementSibling.style.display='block';}" />
          <div style="display:none;">${svgFallback}</div>
        </div>
        <div class="flex gap-xs flex-wrap" id="gallery-thumbs" style="justify-content:center;">
          ${urls.map(function (u, idx) {
            const isAct = idx === 0 ? 'border:2px solid var(--brand-red);' : 'border:2px solid #D4D4D8; opacity:0.75;';
            return `
              <button type="button" class="js-thumb-btn" data-src="${escapeHtml(u)}" style="padding:0; width:52px; height:52px; border-radius:8px; overflow:hidden; background:#FFF; cursor:pointer; ${isAct}">
                <img src="${escapeHtml(u)}" style="width:100%; height:100%; object-fit:cover;" alt="Thumbnail ${idx + 1}" />
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  /**
   * Converts YouTube / YouTube Shorts / Google Drive / MP4 URLs into a safe playable media block.
   */
  function renderVideoPlayerHtml(videoUrl) {
    const url = String(videoUrl || '').trim();
    if (!url) return '';

    const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch && ytMatch[1]) {
      return `<iframe class="video-embed-frame" src="https://www.youtube.com/embed/${escapeHtml(ytMatch[1])}" title="Muri Magic Product Video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
    }

    const driveMatch = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return `<iframe class="video-embed-frame" src="https://drive.google.com/file/d/${escapeHtml(driveMatch[1])}/preview" title="Muri Magic Product Video" allow="autoplay" loading="lazy"></iframe>`;
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
      return `<video class="video-embed-frame" controls playsinline preload="metadata"><source src="${escapeHtml(url)}" /></video>`;
    }

    return `<a class="btn btn-outline btn-sm" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">▶ Watch Product Video</a>`;
  }

  function renderBarChartSvg(items, options) {
    const opts = options || {};
    if (!items || items.length === 0) {
      return emptyState('No Chart Data Yet', 'Chart updates automatically once operational records exist.', '');
    }
    const maxVal = Math.max(1, Math.max.apply(null, items.map(function (it) { return Number(it.value || 0); })));
    const rowH = 38;
    const width = 520;
    const height = items.length * rowH + 16;

    const bars = items.map(function (it, idx) {
      const y = 8 + idx * rowH;
      const val = Number(it.value || 0);
      const barW = val > 0 ? Math.max(8, Math.round((val / maxVal) * 260)) : 0;
      const fill = it.color || (idx % 2 === 0 ? '#111111' : '#D9232E');
      return `
        <g>
          <text x="6" y="${y + 20}" font-family="DM Sans, sans-serif" font-size="12" font-weight="600" fill="#111111">${escapeHtml(String(it.label).slice(0, 22))}</text>
          <rect x="175" y="${y + 7}" width="260" height="18" rx="9" fill="#F4F4F5"/>
          ${barW > 0 ? `<rect x="175" y="${y + 7}" width="${barW}" height="18" rx="9" fill="${fill}"/>` : ''}
          <text x="444" y="${y + 20}" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#111111">${escapeHtml(opts.prefix || '')}${escapeHtml(val)}${escapeHtml(opts.suffix || '')}</text>
        </g>
      `;
    }).join('');

    return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escapeHtml(opts.ariaLabel || 'Performance chart')}">${bars}</svg>`;
  }

  function buildWhatsAppLink(phoneNumber, messageText) {
    let digits = String(phoneNumber || '').replace(/[^\d]/g, '');
    if (digits.length === 10) digits = '91' + digits;
    const encoded = encodeURIComponent(String(messageText || ''));
    return digits ? 'https://wa.me/' + digits + '?text=' + encoded : 'https://wa.me/?text=' + encoded;
  }

  const QR_SPEC = {
    1: { size: 21, dataBytes: 19, ecBytes: 7, align: [] },
    2: { size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
    3: { size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
    4: { size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
    5: { size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] }
  };

  const GF_EXP = new Array(512);
  const GF_LOG = new Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecCount) {
    let poly = [1];
    for (let i = 0; i < ecCount; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = data.slice().concat(new Array(ecCount).fill(0));
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  const FORMAT_INFO_L = [
    0x77C4, 0x72F3, 0x7DAA, 0x789D, 0x662F, 0x6318, 0x6C41, 0x6976
  ];

  function encodeUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(String(str || '')));
    }
    const raw = unescape(encodeURIComponent(String(str || '')));
    const out = [];
    for (let i = 0; i < raw.length; i++) out.push(raw.charCodeAt(i));
    return out;
  }

  function renderQrSvg(text, pixelSize) {
    const bytes = encodeUtf8Bytes(text);

    let ver = 1;
    while (ver <= 5 && bytes.length + 2 > QR_SPEC[ver].dataBytes) ver++;
    if (ver > 5) ver = 5;

    const spec = QR_SPEC[ver];
    const maxDataBytes = Math.min(bytes.length, spec.dataBytes - 2);
    const bits = [];
    const pushBits = function (val, len) {
      for (let b = len - 1; b >= 0; b--) bits.push((val >> b) & 1);
    };

    pushBits(0b0100, 4);
    pushBits(maxDataBytes, 8);
    for (let i = 0; i < maxDataBytes; i++) pushBits(bytes[i], 8);
    pushBits(0, Math.min(4, spec.dataBytes * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byteVal = 0;
      for (let b = 0; b < 8; b++) byteVal = (byteVal << 1) | bits[i + b];
      codewords.push(byteVal);
    }
    const padBytes = [0xEC, 0x11];
    let padIdx = 0;
    while (codewords.length < spec.dataBytes) {
      codewords.push(padBytes[padIdx % 2]);
      padIdx++;
    }

    const ec = rsEncode(codewords, spec.ecBytes);
    const allCodewords = codewords.concat(ec);
    const stream = [];
    allCodewords.forEach(function (cw) {
      for (let b = 7; b >= 0; b--) stream.push((cw >> b) & 1);
    });

    const N = spec.size;
    const mod = Array.from({ length: N }, function () { return new Array(N).fill(null); });
    const isFunc = Array.from({ length: N }, function () { return new Array(N).fill(false); });

    const setFunc = function (r, c, val) {
      if (r >= 0 && r < N && c >= 0 && c < N) {
        mod[r][c] = val ? 1 : 0;
        isFunc[r][c] = true;
      }
    };

    const drawFinder = function (r0, c0) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= N || c < 0 || c >= N) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inBox && (onBorder || inCenter));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, N - 7);
    drawFinder(N - 7, 0);

    for (let i = 8; i < N - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    const alignPos = spec.align;
    for (let i = 0; i < alignPos.length; i++) {
      for (let j = 0; j < alignPos.length; j++) {
        const r = alignPos[i];
        const c = alignPos[j];
        if ((r === 6 && c === 6) || (r === 6 && c === N - 7) || (r === N - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) === 2 || (dr === 0 && dc === 0);
            setFunc(r + dr, c + dc, dark);
          }
        }
      }
    }

    setFunc(N - 8, 8, true);
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = true;
        isFunc[i][8] = true;
      }
    }
    for (let i = 0; i < 8; i++) {
      isFunc[8][N - 1 - i] = true;
      if (i < 7) isFunc[N - 1 - i][8] = true;
    }

    const maskId = 0;
    let bitIdx = 0;
    let up = true;
    for (let col = N - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < N; step++) {
        const r = up ? N - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunc[r][c]) {
            const bit = bitIdx < stream.length ? stream[bitIdx] : 0;
            bitIdx++;
            const masked = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
            mod[r][c] = masked;
          }
        }
      }
      up = !up;
    }

    const fmt = FORMAT_INFO_L[maskId];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> i) & 1;

      if (i < 6) mod[8][i] = bit;
      else if (i < 8) mod[8][i + 1] = bit;
      else mod[8][N - 15 + i] = bit;

      if (i < 7) mod[N - 1 - i][8] = bit;
      else if (i === 7) mod[8][8] = bit;
      else if (i === 8) mod[7][8] = bit;
      else mod[14 - i][8] = bit;
    }

    const sz = pixelSize || 92;
    const rects = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mod[r][c] === 1) {
          rects.push(`<rect x="${c + 2}" y="${r + 2}" width="1" height="1"/>`);
        }
      }
    }
    return `<svg viewBox="0 0 ${N + 4} ${N + 4}" width="${sz}" height="${sz}" shape-rendering="crispEdges" role="img" aria-label="Batch Verification QR Code"><rect width="${N + 4}" height="${N + 4}" fill="#FFFFFF"/><g fill="#111111">${rects.join('')}</g></svg>`;
  }

  function buildStickerLabelHtml(batch, settings) {
    const baseUrl = window.location.href.split('#')[0];
    const qrTargetUrl = baseUrl + '#/portal?b=' + encodeURIComponent(batch.batch_id);
    const qrSvg = renderQrSvg(qrTargetUrl, 86);
    const fssai = formatFssaiLabel(settings && settings.fssaiNumber);

    return `
      <div class="sticker-label-card">
        <div class="sticker-header">
          <div>
            <div class="font-display" style="font-size:1.05rem; font-weight:800; color:#111111;">MURI MAGIC</div>
            <div class="tagline-italic" style="font-size:0.7rem;">Crunch Light, Snack Bright</div>
          </div>
          <span class="badge badge-gold">Net Wt: ${escapeHtml(batch.pack_size_g || 25)}g</span>
        </div>
        <div class="flex justify-between items-center gap-sm">
          <div style="flex:1;">
            <div style="font-weight:700; color:#D9232E; font-size:0.98rem;">${escapeHtml(batch.sku_name_en || batch.sku_id)}</div>
            <div class="bn-text" style="font-weight:700; color:#111111; font-size:0.95rem;">${escapeHtml(batch.sku_name_bn || '')}</div>
            <div style="font-size:0.75rem; color:#3F3F46; margin-top:6px;">
              <div><strong>MRP:</strong> ₹${escapeHtml(batch.mrp_inr || 0)} <span style="font-size:0.68rem;">(Incl. all taxes)</span></div>
              <div><strong>Batch:</strong> <span class="tabular">${escapeHtml(batch.batch_id)}</span></div>
              <div><strong>Mfg:</strong> ${escapeHtml(batch.mfg_date)}</div>
              <div><strong>Best Before:</strong> ${escapeHtml(batch.best_before_date)}</div>
            </div>
          </div>
          <div style="text-align:center; flex-shrink:0;">
            ${qrSvg}
            <div style="font-size:0.62rem; color:#52525B;">Scan for Freshness &amp; Feedback</div>
          </div>
        </div>
        <div style="border-top:1px solid #E4E4E7; margin-top:8px; padding-top:5px; font-size:0.68rem; color:#52525B; display:flex; justify-content:space-between; flex-wrap:wrap; gap:4px;">
          <span>Mfd by: Muri Magic Foods, Kolkata</span>
          <span>${escapeHtml(fssai)}</span>
        </div>
      </div>
    `;
  }

  function printBilingualLabels(batch, settings, copies) {
    const count = Math.min(12, Math.max(1, Number(copies || 4)));
    const labelHtml = buildStickerLabelHtml(batch, settings);
    const items = [];
    for (let i = 0; i < count; i++) items.push(labelHtml);
    const printRoot = document.getElementById('print-root');
    if (printRoot) {
      printRoot.innerHTML = `<div class="print-labels-grid">${items.join('')}</div>`;
      window.print();
    }
  }

  function openBackendSetupModal() {
    const currentUrl = App.CONFIG.getGasUrl();
    openModal('Connect Google Apps Script Backend', `
      <p style="font-size:0.9rem; color:var(--text-secondary); margin-top:0;">
        Paste your deployed Google Apps Script Web App <code>/exec</code> URL below to connect this storefront &amp; MuriOps ERP to your live Google Sheet.
      </p>
      <form id="gas-connect-form" class="form-grid">
        <div class="field">
          <label for="gas-url-input">GAS Web App URL (/exec)</label>
          <input id="gas-url-input" type="url" required placeholder="https://script.google.com/macros/s/.../exec"
                 value="${currentUrl.indexOf('https://') === 0 ? escapeHtml(currentUrl) : ''}" />
          <span class="field-hint">Tip: For permanent production visitors, also paste this URL into <code>frontend/js/config.js</code>.</span>
        </div>
        <div class="flex gap-sm justify-between">
          <button type="button" class="btn btn-outline" id="clear-gas-url-btn">Reset</button>
          <button type="submit" class="btn btn-primary">Save &amp; Test Connection</button>
        </div>
      </form>
    `, function () {
      document.getElementById('clear-gas-url-btn').onclick = function () {
        localStorage.removeItem('muriops_gas_url_override');
        closeModal();
        window.location.reload();
      };
      document.getElementById('gas-connect-form').onsubmit = async function (e) {
        e.preventDefault();
        const url = document.getElementById('gas-url-input').value.trim();
        if (url.indexOf('https://script.google.com/') !== 0) {
          toast('URL must start with https://script.google.com/', 'error');
          return;
        }
        localStorage.setItem('muriops_gas_url_override', url);
        try {
          const pingRes = await App.API.callApi('ping', {});
          toast('Connected to ' + (pingRes.app || 'MuriOps') + '!', 'info');
          closeModal();
          if (typeof App.refreshApp === 'function') App.refreshApp();
        } catch (err) {
          toast('Connection failed: ' + err.message, 'error');
        }
      };
    });
  }

  App.UI = {
    escapeHtml: escapeHtml,
    formatInr: formatInr,
    formatShortDate: formatShortDate,
    formatFssaiLabel: formatFssaiLabel,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirmDialog: confirmDialog,
    skeletonGrid: skeletonGrid,
    emptyState: emptyState,
    statusBadge: statusBadge,
    extractImageUrls: extractImageUrls,
    renderProductMediaHtml: renderProductMediaHtml,
    renderProductGalleryHtml: renderProductGalleryHtml,
    renderVideoPlayerHtml: renderVideoPlayerHtml,
    renderBarChartSvg: renderBarChartSvg,
    buildWhatsAppLink: buildWhatsAppLink,
    renderQrSvg: renderQrSvg,
    buildStickerLabelHtml: buildStickerLabelHtml,
    printBilingualLabels: printBilingualLabels,
    openBackendSetupModal: openBackendSetupModal
  };
})(window.MuriApp);
