/**
 * ============================================================================
 * MURI MAGIC & MuriOps — Application Router, B2C Header/Footer & Cart Sync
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

  function updateCartBadge() {
    const el = document.getElementById('hdr-cart-count');
    if (!el || !App.Cart) return;
    el.textContent = String(App.Cart.getCartCount());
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
        if (res.synced > 0) U.toast('Synced ' + res.synced + ' offline entries!', 'info');
        if (res.failed > 0) U.toast(res.failed + ' entry failed to sync. Check connection.', 'warning');
        updateOfflineBar();
        if (res.synced > 0) handleRoute();
      };
    }
  }

  async function performLogout() {
    try { await App.API.callApi('logout', {}); } catch (e) { /* ignore network fail on logout */ }
    App.API.clearSession();
    U.toast('Signed out safely.', 'info');
    window.location.hash = '#/';
    handleRoute();
  }

  function renderHeader(routePath, session) {
    const header = document.getElementById('app-header');
    if (!header) return;
    const user = session ? session.user : null;
    const isErpUser = user && (user.role === 'ADMIN' || user.role === 'HELPER');
    const cartCount = App.Cart ? App.Cart.getCartCount() : 0;

    // Pure B2C E-Commerce Top Navigation
    const links = [
      { href: '#/', label: 'Home' },
      { href: '#/flavours', label: 'Flavours' },
      { href: '#/about', label: 'Our Story' },
      { href: '#/portal', label: 'Reviews' },
      { href: '#/contact', label: 'Contact' }
    ];

    let authButtons = '';
    let drawerAuthHtml = '';

    if (!user) {
      authButtons = `
        ${!App.CONFIG.isGasConfigured() ? '<button type="button" class="btn btn-gold btn-sm" id="hdr-connect-btn">Setup API</button>' : ''}
        <a href="#/login" class="btn btn-outline btn-sm">Sign In</a>
      `;
      drawerAuthHtml = `
        ${!App.CONFIG.isGasConfigured() ? '<button type="button" class="btn btn-gold btn-sm" id="drawer-connect-btn">Setup API</button>' : ''}
        <a href="#/login" class="btn btn-primary btn-sm" style="justify-content:center;">Sign In / Create Account</a>
      `;
    } else if (isErpUser) {
      authButtons = `
        <a href="#/erp/dashboard" class="btn btn-dark btn-sm">MuriOps</a>
        <button type="button" class="btn btn-outline btn-sm" id="hdr-logout-btn">Logout</button>
      `;
      drawerAuthHtml = `
        <a href="#/erp/dashboard" class="btn btn-dark btn-sm">Open MuriOps ERP</a>
        <button type="button" class="btn btn-outline btn-sm" id="drawer-logout-btn">Logout (${U.escapeHtml(user.name)})</button>
      `;
    } else {
      authButtons = `
        <a href="#/portal" class="btn btn-outline btn-sm">My Orders</a>
        <button type="button" class="btn btn-outline btn-sm" id="hdr-logout-btn">Logout</button>
      `;
      drawerAuthHtml = `
        <a href="#/portal" class="btn btn-primary btn-sm">My Orders</a>
        <button type="button" class="btn btn-outline btn-sm" id="drawer-logout-btn">Logout (${U.escapeHtml(user.name)})</button>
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
          <button type="button" class="cart-trigger-btn" id="hdr-cart-btn" aria-label="Open Snack Bag">
            ${App.ICONS.cart()}
            <span class="cart-count-pill" id="hdr-cart-count">${cartCount}</span>
          </button>
          ${authButtons}
          <button type="button" class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Toggle navigation menu" aria-expanded="false">☰</button>
        </div>
      </div>
      <div id="mobile-drawer" class="mobile-drawer hidden">
        ${links.map(function (l) {
          const act = routePath === l.href.slice(1) ? 'active' : '';
          return `<a class="nav-link ${act}" href="${l.href}">${U.escapeHtml(l.label)}</a>`;
        }).join('')}
        <div class="grid mt-sm" style="gap:8px; padding-top:8px; border-top:1px solid var(--border-light);">
          ${drawerAuthHtml}
        </div>
      </div>
    `;

    const cartBtn = document.getElementById('hdr-cart-btn');
    if (cartBtn && App.Cart) {
      cartBtn.onclick = function () {
        App.Cart.openCartDrawer(appState.ping && appState.ping.settings);
      };
    }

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
    const drawerConnBtn = document.getElementById('drawer-connect-btn');
    if (drawerConnBtn) {
      drawerConnBtn.onclick = function () {
        if (drawer) drawer.classList.add('hidden');
        U.openBackendSetupModal();
      };
    }

    const logoutBtn = document.getElementById('hdr-logout-btn');
    if (logoutBtn) logoutBtn.onclick = performLogout;
    const drawerLogoutBtn = document.getElementById('drawer-logout-btn');
    if (drawerLogoutBtn) {
      drawerLogoutBtn.onclick = function () {
        if (drawer) drawer.classList.add('hidden');
        performLogout();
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
    const waHref = U.buildWhatsAppLink(settings.whatsappNumber || App.CONFIG.SOCIAL_LINKS.whatsappFallback, 'Namaskar Muri Magic! I would like to order snacks.');
    const fssaiLabel = U.formatFssaiLabel(settings.fssaiNumber);

    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="font-display" style="font-size:1.3rem; font-weight:800; color:#FFC700;">MURI MAGIC</div>
            <div class="tagline-italic" style="color:#FFFFFF; margin-bottom:10px;">Crunch Light, Snack Bright</div>
            <p style="font-size:0.86rem; color:#D4D4D8; margin:0 0 8px;">
              Muri Magic Foods · Kolkata, West Bengal, India.<br/>
              Slow-roasted artisanal puffed rice snacks · ${U.escapeHtml(fssaiLabel)}.
            </p>
            <div class="social-row">
              <a class="social-icon-btn" href="${U.escapeHtml(App.CONFIG.SOCIAL_LINKS.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Muri Magic Instagram">
                ${App.ICONS.instagram()}
              </a>
              <a class="social-icon-btn" href="${U.escapeHtml(App.CONFIG.SOCIAL_LINKS.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Muri Magic Facebook">
                ${App.ICONS.facebook()}
              </a>
              <a class="social-icon-btn" href="${U.escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" aria-label="Muri Magic WhatsApp">
                ${App.ICONS.whatsapp()}
              </a>
              <a class="social-icon-btn" href="${U.escapeHtml(App.CONFIG.SOCIAL_LINKS.youtube)}" target="_blank" rel="noopener noreferrer" aria-label="Muri Magic YouTube">
                ${App.ICONS.youtube()}
              </a>
            </div>
          </div>
          <div>
            <h4 style="color:#FFC700;">Shop Snacks</h4>
            <div class="grid" style="gap:6px;">
              <a href="#/flavours">All Flavours</a>
              <a href="#/portal">Customer Reviews</a>
              <a href="#/login">My Orders</a>
            </div>
          </div>
          <div>
            <h4 style="color:#FFC700;">Wholesale &amp; Tools</h4>
            <div class="grid" style="gap:6px;">
              <a href="#/kirana-partners">Kirana Retail Partners</a>
              <a href="#/about">Verify Pouch Batch</a>
              <a href="#/erp/dashboard">Staff Portal</a>
            </div>
          </div>
          <div>
            <h4 style="color:#FFC700;">Legal &amp; Care</h4>
            <div class="grid" style="gap:6px;">
              <a href="#/contact">Contact Us</a>
              <a href="#/privacy">Privacy Policy</a>
              <a href="#/terms">Terms &amp; Conditions</a>
            </div>
          </div>
        </div>
        <div style="border-top:1px solid #27272A; margin-top:26px; padding-top:14px; font-size:0.8rem; color:#A1A1AA; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <span>© ${new Date().getFullYear()} Muri Magic Foods, Kolkata. All rights reserved.</span>
          <span>Made Fresh in Small Batches · ${U.escapeHtml(fssaiLabel)}</span>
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
        U.toast('Please sign in with Founder or Helper credentials to access MuriOps.', 'warning');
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
    if (normPath === '/contact') return App.PublicViews.renderContact(root, appState);
    if (normPath === '/privacy') return App.PublicViews.renderLegal(root, 'privacy');
    if (normPath === '/terms') return App.PublicViews.renderLegal(root, 'terms');
    if (normPath === '/login') return App.PublicViews.renderLogin(root, appState, queryStr);

    return App.PublicViews.renderHome(root, appState);
  }

  async function refreshApp() {
    if (App.CONFIG.isGasConfigured()) {
      try {
        appState.ping = await App.API.callApi('ping', {}, { cacheKey: 'ping' });
      } catch (e) { /* non-fatal */ }
    }
    updateConnectionStatus();
    updateOfflineBar();
    updateCartBadge();
    handleRoute();
  }

  App.refreshApp = refreshApp;
  App.updateOfflineBar = updateOfflineBar;
  App.updateCartBadge = updateCartBadge;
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
    if (e.key === 'Escape') {
      U.closeModal();
      if (App.Cart) App.Cart.closeCartDrawer();
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
    refreshApp();
  });
})(window.MuriApp);
