/**
 * ============================================================================
 * MURI MAGIC & MuriOps — GAS API Client, Offline Queue & Excel CSV Exporter
 * File: frontend/js/api.js
 * Depends on: js/config.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  const SESSION_KEY = 'muriops_session_v1';
  const QUEUE_KEY = 'muriops_offline_queue_v1';
  const CACHE_PREFIX = 'muriops_cache_v1_';

  function generateUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'req-' + Date.now() + '-' + Math.random().toString(16).slice(2, 10);
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.token) return null;
      if (parsed.expiresAt && Date.parse(parsed.expiresAt) <= Date.now()) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function saveSession(sessionData) {
    if (!sessionData || !sessionData.token) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function getOfflineQueue() {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveOfflineQueue(arr) {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(arr || []));
  }

  function queueOfflineMutation(action, payload, summaryLabel) {
    const queue = getOfflineQueue();
    const clientRequestId = (payload && payload.clientRequestId) || generateUuid();
    const entry = {
      id: clientRequestId,
      action: action,
      payload: Object.assign({}, payload, { clientRequestId: clientRequestId }),
      summaryLabel: summaryLabel || action,
      queuedAt: new Date().toISOString(),
      lastError: null
    };
    queue.push(entry);
    saveOfflineQueue(queue);
    return entry;
  }

  function writeCache(cacheKey, data) {
    if (!cacheKey) return;
    try {
      localStorage.setItem(CACHE_PREFIX + cacheKey, JSON.stringify({
        cachedAt: new Date().toISOString(),
        data: data
      }));
    } catch (e) {
      // Ignore quota exceeded on cache
    }
  }

  function readCache(cacheKey) {
    if (!cacheKey) return null;
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + cacheKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Calls the authoritative Google Apps Script backend via CORS-safe text/plain POST.
   * Falls back to cached read snapshot if offline and `options.cacheKey` is supplied.
   * Optionally queues mutation if `options.allowOfflineQueue` is true and network fails.
   * @param {string} action
   * @param {Object=} payload
   * @param {{ cacheKey?: string, allowOfflineQueue?: boolean, queueLabel?: string }=} options
   * @return {Promise<*>}
   */
  async function callApi(action, payload, options) {
    const opts = options || {};
    const gasUrl = App.CONFIG.getGasUrl();

    if (!App.CONFIG.isGasConfigured()) {
      const err = new Error('Backend URL is not configured yet. Connect your Google Apps Script /exec URL in Setup.');
      err.code = 'NOT_CONFIGURED';
      throw err;
    }

    const session = getSession();
    const reqPayload = payload ? Object.assign({}, payload) : {};
    const clientRequestId = reqPayload.clientRequestId || generateUuid();

    const bodyObj = {
      action: action,
      token: session ? session.token : '',
      clientRequestId: clientRequestId,
      payload: reqPayload
    };

    try {
      const response = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(bodyObj)
      });

      if (!response.ok) {
        throw new Error('Server HTTP ' + response.status);
      }

      const json = await response.json();
      if (!json || json.ok !== true) {
        const apiErr = new Error((json && json.error) || 'Request failed');
        apiErr.code = (json && json.code) || 'API_ERROR';
        if (apiErr.code === 'UNAUTHORIZED' && session) {
          clearSession();
          if (typeof App.onSessionExpired === 'function') {
            App.onSessionExpired();
          }
        }
        throw apiErr;
      }

      if (opts.cacheKey) {
        writeCache(opts.cacheKey, json.data);
      }

      return json.data;
    } catch (err) {
      const isNetworkFailure = !navigator.onLine ||
        err.name === 'TypeError' ||
        (err.message && err.message.indexOf('Failed to fetch') !== -1);

      if (isNetworkFailure && opts.cacheKey) {
        const cached = readCache(opts.cacheKey);
        if (cached && cached.data) {
          const clone = Object.assign({}, cached.data, {
            _fromOfflineCache: true,
            _cachedAt: cached.cachedAt
          });
          return clone;
        }
      }

      if (isNetworkFailure && opts.allowOfflineQueue) {
        const queued = queueOfflineMutation(action, Object.assign({}, reqPayload, { clientRequestId: clientRequestId }), opts.queueLabel);
        return {
          _queuedOffline: true,
          queuedItem: queued
        };
      }

      throw err;
    }
  }

  /**
   * Replays queued offline mutations sequentially with idempotency keys.
   * @return {Promise<{ synced: number, failed: number, remaining: number }>}
   */
  async function syncOfflineQueue() {
    const queue = getOfflineQueue();
    if (queue.length === 0) return { synced: 0, failed: 0, remaining: 0 };
    if (!navigator.onLine || !App.CONFIG.isGasConfigured()) {
      return { synced: 0, failed: 0, remaining: queue.length };
    }

    let synced = 0;
    let failed = 0;
    const remaining = [];

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        await callApi(item.action, item.payload, { allowOfflineQueue: false });
        synced++;
      } catch (err) {
        failed++;
        item.lastError = err.message || 'Sync error';
        remaining.push(item);
      }
    }

    saveOfflineQueue(remaining);
    return { synced: synced, failed: failed, remaining: remaining.length };
  }

  /**
   * Exports rows to an Excel-friendly CSV file with UTF-8 BOM (preserves Bengali & ₹).
   * Sanitises leading formula symbols to avoid Excel formula injection.
   * @param {string} filename
   * @param {Array<Object>} rows
   * @param {Array<{ key: string, label: string }>} columns
   */
  function exportToExcelCsv(filename, rows, columns) {
    const escapeCell = function (val) {
      let s = val === null || val === undefined ? '' : String(val);
      if (/^[=+\-@]/.test(s)) {
        s = "'" + s;
      }
      if (/[",\n\r]/.test(s)) {
        s = '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };

    const headerLine = columns.map(function (c) { return escapeCell(c.label); }).join(',');
    const bodyLines = (rows || []).map(function (row) {
      return columns.map(function (c) { return escapeCell(row[c.key]); }).join(',');
    });

    const csvContent = '\uFEFF' + [headerLine].concat(bodyLines).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.csv') ? filename : filename + '.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /**
   * Compresses uploaded bill photos on client canvas (<= 1280px, JPEG 0.72) or reads small PDFs.
   * @param {File} file
   * @return {Promise<{ base64: string, mimeType: string, sizeBytes: number }>}
   */
  function compressBillFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return resolve({ base64: '', mimeType: '', sizeBytes: 0 });

      if (file.type === 'application/pdf') {
        if (file.size > 450 * 1024) {
          return reject(new Error('PDF bill must be under 450 KB. Please upload a photo or compressed PDF.'));
        }
        const reader = new FileReader();
        reader.onload = function () {
          resolve({
            base64: String(reader.result || ''),
            mimeType: 'application/pdf',
            sizeBytes: file.size
          });
        };
        reader.onerror = function () { reject(new Error('Failed to read PDF file.')); };
        reader.readAsDataURL(file);
        return;
      }

      if (file.type.indexOf('image/') !== 0) {
        return reject(new Error('Unsupported file type. Upload JPG, PNG, WebP, or PDF.'));
      }

      const reader = new FileReader();
      reader.onload = function (ev) {
        const img = new Image();
        img.onload = function () {
          const maxDim = 1200;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          resolve({
            base64: dataUrl,
            mimeType: 'image/jpeg',
            sizeBytes: Math.round((dataUrl.length * 3) / 4)
          });
        };
        img.onerror = function () { reject(new Error('Invalid image file.')); };
        img.src = String(ev.target.result || '');
      };
      reader.onerror = function () { reject(new Error('Could not read image file.')); };
      reader.readAsDataURL(file);
    });
  }

  App.API = {
    generateUuid: generateUuid,
    getSession: getSession,
    saveSession: saveSession,
    clearSession: clearSession,
    getOfflineQueue: getOfflineQueue,
    syncOfflineQueue: syncOfflineQueue,
    callApi: callApi,
    exportToExcelCsv: exportToExcelCsv,
    compressBillFile: compressBillFile
  };
})(window.MuriApp);
