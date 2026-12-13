/**
 * ============================================================================
 * MURI MAGIC & MuriOps — Frontend Config, Snack Illustrations & Vector Icons
 * File: frontend/js/config.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  /**
   * Paste your deployed Google Apps Script Web App URL below before publishing
   * to GitHub Pages (e.g. 'https://script.google.com/macros/s/AKfycb.../exec').
   */
  const DEFAULT_GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzKoOwXuZc3wqXecmppd5NCEnBg59z5Hl6SJWdopYVCynSdwvQJczrCY0Pnohay9ZCFPw/exec';

  App.CONFIG = {
    BRAND_NAME: 'Muri Magic',
    LEGAL_NAME: 'Muri Magic Foods',
    ERP_NAME: 'MuriOps',
    TAGLINE: 'Crunch Light, Snack Bright',
    LOCATION: 'Kolkata, West Bengal, India',
    CURRENCY_SYMBOL: '₹',

    RULES: {
      DISTRIBUTOR_RATIO: 0.68,
      RETAILER_MARGIN_PCT: 32,
      MIN_COOLING_MINUTES: 45,
      PACK_SIZES_G: [20, 25, 30, 40, 100],
      BATCH_SCALES_KG: [1, 2, 3],
      SHELF_LIFE_DEFAULTS: {
        DRY_SALTY: 60,
        JAGGERY: 45,
        FRAGILE: 25
      }
    },

    // Configurable Social Destinations (replace with your live handles)
    SOCIAL_LINKS: {
      instagram: 'https://www.instagram.com/',
      facebook: 'https://www.facebook.com/',
      youtube: 'https://www.youtube.com/',
      whatsappFallback: ''
    },

    getGasUrl: function () {
      const override = localStorage.getItem('muriops_gas_url_override');
      if (override && override.indexOf('https://script.google.com/') === 0) {
        return override;
      }
      return DEFAULT_GAS_WEBAPP_URL;
    },

    isGasConfigured: function () {
      const url = App.CONFIG.getGasUrl();
      return Boolean(url && url.indexOf('https://script.google.com/') === 0);
    }
  };

  /**
   * Crisp Vector SVG Icons (Replaces plain text IG / FB / WA badges)
   */
  App.ICONS = {
    cart: function () {
      return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`;
    },
    instagram: function () {
      return `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`;
    },
    facebook: function () {
      return `<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>`;
    },
    whatsapp: function () {
      return `<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51h-.57c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;
    },
    youtube: function () {
      return `<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>`;
    }
  };

  /**
   * Snack-Category Vector Visuals (Yellow / Black / Red, zero overlapping elements)
   */
  App.ILLUSTRATIONS = {
    heroShowcase: function () {
      return `
        <svg viewBox="0 0 460 360" width="100%" role="img" aria-label="Muri Magic crispy roasted puffed rice pouch showcase">
          <!-- Outer Yellow & Red Dynamic Backdrop -->
          <rect x="12" y="12" width="436" height="336" rx="26" fill="#FFC700"/>
          <circle cx="365" cy="95" r="82" fill="#D9232E" opacity="0.16"/>
          <circle cx="95" cy="275" r="70" fill="#111111" opacity="0.08"/>

          <!-- Top-Left Unobstructed Crunch Badge -->
          <rect x="28" y="28" width="170" height="32" rx="16" fill="#111111"/>
          <circle cx="46" cy="44" r="5" fill="#FFC700"/>
          <text x="58" y="48" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="800" fill="#FFC700">ROASTED LIGHT · ZERO FRY</text>

          <!-- Top-Right Price Starburst Pill -->
          <rect x="312" y="28" width="120" height="32" rx="16" fill="#D9232E"/>
          <text x="372" y="48" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800" fill="#FFFFFF">PACKS ₹10 – ₹25</text>

          <!-- Central Stand-Up Snack Pouch (Zero Overlapping Elements!) -->
          <g transform="translate(145, 76)">
            <path d="M20,10 L150,10 L166,238 C166,250 156,256 144,256 L26,256 C14,256 4,250 4,238 Z"
                  fill="#FFFFFF" stroke="#111111" stroke-width="3.5"/>
            <line x1="18" y1="28" x2="152" y2="28" stroke="#D9232E" stroke-width="2.5" stroke-dasharray="6 4"/>

            <!-- Golden Puffed Rice Grains Visible in Pouch Window -->
            <ellipse cx="44" cy="218" rx="12" ry="6.5" fill="#F59E0B" transform="rotate(-18 44 218)"/>
            <ellipse cx="72" cy="230" rx="13" ry="7" fill="#D97706" transform="rotate(14 72 230)"/>
            <ellipse cx="102" cy="222" rx="12" ry="6.5" fill="#FBBF24" transform="rotate(-10 102 222)"/>
            <ellipse cx="128" cy="230" rx="12" ry="6.5" fill="#D97706" transform="rotate(20 128 230)"/>
            <ellipse cx="56" cy="202" rx="11" ry="6" fill="#FCD34D" transform="rotate(8 56 202)"/>
            <ellipse cx="114" cy="204" rx="11" ry="6" fill="#F59E0B" transform="rotate(-16 114 204)"/>
            <circle cx="84" cy="212" r="3" fill="#D9232E"/>
            <circle cx="64" cy="236" r="2.5" fill="#15803D"/>

            <!-- Bold Black + Yellow + Red Pouch Label -->
            <rect x="18" y="48" width="134" height="134" rx="12" fill="#111111"/>
            <rect x="18" y="48" width="134" height="32" rx="10" fill="#D9232E"/>
            <text x="85" y="69" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="13.5" font-weight="800" fill="#FFFFFF">MURI MAGIC</text>
            <text x="85" y="102" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800" fill="#FFC700">Signature Crunch</text>
            <text x="85" y="121" text-anchor="middle" font-family="Noto Sans Bengali, sans-serif" font-size="11" fill="#FFFFFF">খাঁটি কলকাতা স্বাদ</text>
            <line x1="34" y1="133" x2="136" y2="133" stroke="#3F3F46" stroke-width="1"/>
            <text x="85" y="149" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="9.5" font-style="italic" fill="#E4E4E7">Crunch Light, Snack Bright</text>
            <rect x="42" y="158" width="86" height="18" rx="9" fill="#FFC700"/>
            <text x="85" y="170.5" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="800" fill="#111111">AIR-TIGHT SEAL</text>
          </g>

          <!-- Clean Side Flavour Pills (No Overlap) -->
          <rect x="24" y="128" width="108" height="28" rx="14" fill="#FFFFFF" stroke="#111111" stroke-width="1.5"/>
          <text x="78" y="146" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="10.5" font-weight="700" fill="#111111">Gondhoraj Lime</text>

          <rect x="24" y="170" width="108" height="28" rx="14" fill="#FFFFFF" stroke="#111111" stroke-width="1.5"/>
          <text x="78" y="188" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="10.5" font-weight="700" fill="#111111">Nolen Gur Bite</text>

          <rect x="328" y="148" width="110" height="28" rx="14" fill="#FFFFFF" stroke="#111111" stroke-width="1.5"/>
          <text x="383" y="166" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="10.5" font-weight="700" fill="#D9232E">Jhal Masala</text>
        </svg>
      `;
    },

    pouchCardSvg: function (shelfType) {
      let badgeFill = '#D9232E';
      let badgeText = 'CRISPY ROAST';
      if (shelfType === 'JAGGERY') {
        badgeFill = '#92400E';
        badgeText = 'NOLEN GUR';
      } else if (shelfType === 'FRAGILE') {
        badgeFill = '#15803D';
        badgeText = 'FRESH ZEST';
      }
      return `
        <svg viewBox="0 0 180 140" width="160" height="126" aria-hidden="true">
          <path d="M36,6 L144,6 L156,128 C156,134 148,138 140,138 L40,138 C32,138 24,134 24,128 Z"
                fill="#FFFFFF" stroke="#111111" stroke-width="2.5"/>
          <line x1="34" y1="18" x2="146" y2="18" stroke="#D9232E" stroke-width="2" stroke-dasharray="4 3"/>
          <ellipse cx="62" cy="120" rx="10" ry="5.5" fill="#F59E0B" transform="rotate(-14 62 120)"/>
          <ellipse cx="90" cy="124" rx="11" ry="5.5" fill="#D97706" transform="rotate(10 90 124)"/>
          <ellipse cx="118" cy="120" rx="10" ry="5.5" fill="#FBBF24" transform="rotate(-18 118 120)"/>
          <rect x="38" y="30" width="104" height="78" rx="8" fill="#111111"/>
          <rect x="38" y="30" width="104" height="22" rx="7" fill="${badgeFill}"/>
          <text x="90" y="45" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="800" fill="#FFFFFF">MURI MAGIC</text>
          <text x="90" y="72" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="9" font-weight="800" fill="#FFC700">${badgeText}</text>
          <text x="90" y="92" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="7.5" font-style="italic" fill="#E4E4E7">Crunch Light, Snack Bright</text>
        </svg>
      `;
    },

    freshnessPromiseSvg: function () {
      return `
        <svg viewBox="0 0 840 132" width="100%" role="img" aria-label="How Muri Magic keeps every pouch crispy and fresh">
          ${[
            { x: 10, step: '01', title: 'Slow-Roasted Light', sub: 'Crispy muri, zero deep-frying', bg: '#111111', fg: '#FFC700' },
            { x: 290, step: '02', title: 'Hygienic Air-Tight Seal', sub: 'Locked cool for lasting crunch', bg: '#D9232E', fg: '#FFFFFF' },
            { x: 570, step: '03', title: 'Fresh Kolkata Delivery', sub: 'Direct doorstep or local stores', bg: '#FFC700', fg: '#111111' }
          ].map(function (item, idx) {
            const arrow = idx < 2
              ? `<path d="M${item.x + 262},66 L${item.x + 282},66" stroke="#111111" stroke-width="3" stroke-linecap="round"/>`
              : '';
            return `
              <g>
                <rect x="${item.x}" y="12" width="256" height="108" rx="16" fill="#FFFFFF" stroke="#111111" stroke-width="2"/>
                <circle cx="${item.x + 34}" cy="44" r="16" fill="${item.bg}"/>
                <text x="${item.x + 34}" y="49" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="800" fill="${item.fg}">${item.step}</text>
                <text x="${item.x + 62}" y="48" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="800" fill="#111111">${item.title}</text>
                <text x="${item.x + 20}" y="88" font-family="DM Sans, sans-serif" font-size="12" fill="#52525B">${item.sub}</text>
              </g>
              ${arrow}
            `;
          }).join('')}
        </svg>
      `;
    }
  };
})(window.MuriApp);
