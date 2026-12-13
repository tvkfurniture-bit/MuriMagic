/**
 * ============================================================================
 * MURI MAGIC & MuriOps — Application Router, Header/Footer & Offline Controller
 * File: frontend/js/app.js
 * Depends on: config.js, api.js, ui.js, publicViews.js, erpCoreViews.js, erpOpsViews.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  const U = App.UI;
  const appState = {
    ping: null
  };

  function updateConnectionStatus() {
    const pill = document.getElementById('connection-pill');
    if (!pill) return;
    if (navigator.onLine) {
      pill.textContent = 'Online';
      pill.className = 'conn-pill conn-online';
    } else {
      pill.textContent = 'Offline Mode';
      pill.className = 'conn-pill conn-offline';
    }
  }

  function updateOfflineBar() {
    const bar = document.getElementById('offline-sync-bar');
    if (!bar) return;
    const queue = App.API.getOfflineQueue();
    if (queue.length === 0) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="container flex items-center justify-between flex-wrap gap-sm">
        <span><strong>${queue.length} offline field entr${queue.length === 1 ? 'y' : 'ies'} pending sync</strong> (${U.escapeHtml(queue[0].summaryLabel)})</span>
        <button type="button" class="btn btn-primary btn-sm" id="btn-sync-offline-now">Sync Now</button>
      </div>
    `;
    const btn = document.getElementById('btn-sync-offline-now');
    if (btn) {
      btn.onclick = async function () {
        btn.disabled = true;
        btn.textContent = 'Syncing...';
        const res = await App.API.syncOfflineQueue();
        if (res.synced > 0) {
          U.toast('Synced ' + res.synced + ' offline entries!', 'info');
        }
        if (res.failed > 0) {
          U.toast(res.failed + ' entry failed to sync. Check connection.', 'warning');
        }
        updateOfflineBar();
        if (res.synced > 0) handleRoute();
      };
    }
  }

  function renderHeader(routePath, session) {
    const header = document.getElementById('app-header');
    if (!header) return;
    const user = session ? session.user : null;
    const isErpUser = user && (user.role === 'ADMIN' || user.role === 'HELPER');

    const links = [
      { href: '#/', label: 'Home' },
      { href: '#/flavours', label: 'Flavours' },
      { href: '#/kirana-partners', label: 'Kirana Partners' },
      { href: '#/about', label: 'Batch Check' },
      { href: '#/portal', label: 'Portal & Feedback' },
      { href: '#/contact', label: 'Contact' }
    ];

    let authButtons = '';
    if (!user) {
      authButtons = `
        ${!App.CONFIG.isGasConfigured() ? '<button type="button" class="btn btn-rose btn-sm" id="hdr-connect-btn">Setup API</button>' : ''}
        <a href="#/login" class="btn btn-outline btn-sm">Sign In</a>
        <a href="#/flavours" class="btn btn-primary btn-sm">Order Snacks</a>
      `;
    } else if (isErpUser) {
      authButtons = `
        <a href="#/erp/dashboard" class="btn btn-primary btn-sm">MuriOps ERP</a>
        <button type="button" class="btn btn-outline btn-sm" id="hdr-logout-btn">Logout</button>
      `;
    } else {
      authButtons = `
        <a href="#/portal" class="btn btn-primary btn-sm">My Portal</a>
        <button type="button" class="btn btn-outline btn-sm" id="hdr-logout-btn">Logout</button>
      `;
    }

    header.innerHTML = `
      <div class="container nav-bar">
        <a href="#/" class="brand-logo" aria-label="Muri Magic Home">
          <span class="brand-mark">MM</span>
          <span class="brand-wordmark">
            <strong>MURI MAGIC</strong>
            <span>Crunch Light, Snack Bright</span>
          </span>
        </a>
        <nav class="nav-links" aria-label="Primary navigation">
          ${links.map(function (l) {
            const act = routePath === l.href.slice(1) ? 'active' : '';
            return `<a class="nav-link ${act}" href="${l.href}">${U.escapeHtml(l.label)}</a>`;
          }).join('')}
        </nav>
        <div class="nav-actions">
          ${authButtons}
          <button type="button" class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Toggle navigation menu" aria-expanded="false">☰</button>
        </div>
      </div>
      <div id="mobile-drawer" class="mobile-drawer hidden">
        ${links.map(function (l) {
          return `<a class="nav-link" href="${l.href}">${U.escapeHtml(l.label)}</a>`;
        }).join('')}
        ${isErpUser ? '<a class="nav-link" href="#/erp/dashboard">MuriOps ERP Dashboard</a>' : ''}
        ${!user ? '<a class="nav-link" href="#/login">Sign In / Founder Setup</a>' : ''}
      </div>
    `;

    const toggle = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (toggle && drawer) {
      toggle.onclick = function () {
        const isHidden = drawer.classList.toggle('hidden');
        toggle.setAttribute('aria-expanded', String(!isHidden));
      };
      drawer.querySelectorAll('a').forEach(function (a) {
        a.onclick = function () { drawer.classList.add('hidden'); };
      });
    }

    const connBtn = document.getElementById('hdr-connect-btn');
    if (connBtn) connBtn.onclick = U.openBackendSetupModal;

    const logoutBtn = document.getElementById('hdr-logout-btn');
    if (logoutBtn) {
      logoutBtn.onclick = async function () {
        try { await App.API.callApi('logout', {}); } catch (e) { /* ignore network fail on logout */ }
        App.API.clearSession();
        U.toast('Signed out safely.', 'info');
        window.location.hash = '#/';
        handleRoute();
      };
    }
  }

  function renderFooter(isErpRoute) {
    const footer = document.getElementById('app-footer');
    if (!footer) return;

    if (isErpRoute) {
      footer.classList.add('hidden');
      return;
    }

    footer.classList.remove('hidden');
    const settings = (appState.ping && appState.ping.settings) || {};
    const waHref = U.buildWhatsAppLink(settings.whatsappNumber || App.CONFIG.SOCIAL_LINKS.whatsappFallback, 'Namaskar Muri Magic! I would like to enquire about snacks.');

    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="font-display" style="font-size:1.25rem; font-weight:800; color:#FEF9E7;">MURI MAGIC</div>
            <div class="tagline-italic" style="color:#F48BA6; margin-bottom:10px;">Crunch Light, Snack Bright</div>
            <p style="font-size:0.86rem; color:#D5E3DF; margin:0 0 8px;">
              Muri Magic Foods · Kolkata, West Bengal, India.<br/>
              Small 1 kg batches · 45-min cooling verified · ${U.escapeHtml(settings.fssaiNumber || 'FSSAI Basic Reg')}.
            </p>
            <div class="social-row">
              <a class="social-icon-btn" href="${U.escapeHtml(App.CONFIG.SOCIAL_LINKS.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">IG</a>
              <a class="social-icon-btn" href="${U.escapeHtml(App.CONFIG.SOCIAL_LINKS.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook">FB</a>
              <a class="social-icon-btn" href="${U.escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">WA</a>
            </div>
          </div>
          <div>
            <h4 style="color:#FEF9E7;">Snacks</h4>
            <div class="grid" style="gap:6px;">
              <a href="#/flavours">Launch Flavours</a>
              <a href="#/about">Verify Batch Freshness</a>
              <a href="#/portal">Rate a Pouch</a>
            </div>
          </div>
          <div>
            <h4 style="color:#FEF9E7;">Partners &amp; ERP</h4>
            <div class="grid" style="gap:6px;">
              <a href="#/kirana-partners">Kirana Consignment (32%)</a>
              <a href="#/login">Customer / Staff Login</a>
              <a href="#/erp/dashboard">MuriOps Command</a>
            </div>
          </div>
          <div>
            <h4 style="color:#FEF9E7;">Legal &amp; Support</h4>
            <div class="grid" style="gap:6px;">
              <a href="#/contact">Contact Us</a>
              <a href="#/privacy">Privacy Policy</a>
              <a href="#/terms">Terms &amp; Conditions</a>
            </div>
          </div>
        </div>
        <div style="border-top:1px solid rgba(255,255,255,0.14); margin-top:26px; padding-top:14px; font-size:0.8rem; color:#B9CEC8; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <span>© ${new Date().getFullYear()} Muri Magic Foods. All rights reserved.</span>
          <span>Powered by MuriOps Lean ERP on Google Workspace Free Stack</span>
        </div>
      </div>
    `;
  }

  async function handleRoute() {
    const rawHash = window.location.hash || '#/';
    const hashNoPrefix = rawHash.slice(1);
    const qIdx = hashNoPrefix.indexOf('?');
    const path = qIdx !== -1 ? hashNoPrefix.slice(0, qIdx) : hashNoPrefix;
    const queryStr = qIdx !== -1 ? hashNoPrefix.slice(qIdx + 1) : '';
    const normPath = path.startsWith('/') ? path : '/' + path;

    const session = App.API.getSession();
    const isErpRoute = normPath.indexOf('/erp/') === 0;
    const mobileBar = document.getElementById('erp-mobile-bar');
    if (mobileBar && !isErpRoute) mobileBar.classList.add('hidden');

    renderHeader(normPath, session);
    renderFooter(isErpRoute);

    const root = document.getElementById('app-main');
    if (!root) return;

    if (isErpRoute) {
      if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'HELPER')) {
        U.toast('Please sign in with Founder or Helper credentials to access MuriOps ERP.', 'warning');
        window.location.hash = '#/login';
        return;
      }
      const user = session.user;
      if (normPath === '/erp/dashboard') return App.ErpCoreViews.renderDashboard(root, user);
      if (normPath === '/erp/masters') return App.ErpCoreViews.renderMasters(root, user);
      if (normPath === '/erp/purchasing') return App.ErpCoreViews.renderPurchasing(root, user);
      if (normPath === '/erp/costing') return App.ErpCoreViews.renderCosting(root, user);
      if (normPath === '/erp/production') return App.ErpOpsViews.renderProduction(root, user);
      if (normPath === '/erp/sales') return App.ErpOpsViews.renderSales(root, user);
      if (normPath === '/erp/finance') return App.ErpOpsViews.renderFinance(root, user);
      if (normPath === '/erp/settings') return App.ErpOpsViews.renderSettings(root, user);
      return App.ErpCoreViews.renderDashboard(root, user);
    }

    if (normPath === '/' || normPath === '') return App.PublicViews.renderHome(root, appState);
    if (normPath === '/flavours') return App.PublicViews.renderFlavours(root);
    if (normPath.indexOf('/flavour/') === 0) {
      const skuId = decodeURIComponent(normPath.slice('/flavour/'.length));
      return App.PublicViews.renderFlavourDetail(root, skuId);
    }
    if (normPath === '/kirana-partners') return App.PublicViews.renderKiranaPartners(root);
    if (normPath === '/about') return App.PublicViews.renderAbout(root);
    if (normPath === '/portal' || normPath === '/p') return App.PublicViews.renderPortal(root, queryStr);
    if (normPath === '/contact') return App.PublicViews.renderContact(root);
    if (normPath === '/privacy') return App.PublicViews.renderLegal(root, 'privacy');
    if (normPath === '/terms') return App.PublicViews.renderLegal(root, 'terms');
    if (normPath === '/login') return App.PublicViews.renderLogin(root, appState, queryStr);

    return App.PublicViews.renderHome(root, appState);
  }

  async function refreshApp() {
    if (App.CONFIG.isGasConfigured()) {
      try {
        appState.ping = await App.API.callApi('ping', {}, { cacheKey: 'ping' });
      } catch (e) {
        // Non-fatal: views handle offline/cached fallback cleanly
      }
    }
    updateConnectionStatus();
    updateOfflineBar();
    handleRoute();
  }

  App.refreshApp = refreshApp;
  App.updateOfflineBar = updateOfflineBar;
  App.onSessionExpired = function () {
    U.toast('Session expired. Please sign in again.', 'warning');
    window.location.hash = '#/login';
  };

  window.addEventListener('hashchange', function () {
    handleRoute();
    window.scrollTo({ top: 0, behavior: 'auto' });
  });

  window.addEventListener('online', async function () {
    updateConnectionStatus();
    const res = await App.API.syncOfflineQueue();
    if (res.synced > 0) {
      U.toast('Back online! Synced ' + res.synced + ' queued entries.', 'info');
      handleRoute();
    }
    updateOfflineBar();
  });

  window.addEventListener('offline', function () {
    updateConnectionStatus();
    updateOfflineBar();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') U.closeModal();
  });

  document.addEventListener('DOMContentLoaded', function () {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
    refreshApp();
  });
})(window.MuriApp);
