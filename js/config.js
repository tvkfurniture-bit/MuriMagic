/**
 * ============================================================================
 * MURI MAGIC & MuriOps — Frontend Configuration & Brand SVG Illustrations
 * File: frontend/js/config.js
 * ============================================================================
 */

window.MuriApp = window.MuriApp || {};

(function (App) {
  'use strict';

  /**
   * Paste your deployed Google Apps Script Web App URL below before publishing
   * to GitHub Pages (e.g. 'https://script.google.com/macros/s/AKfycb.../exec').
   * Note: Admins can also temporarily bind/test a URL via the Setup modal.
   */
  const DEFAULT_GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzKoOwXuZc3wqXecmppd5NCEnBg59z5Hl6SJWdopYVCynSdwvQJczrCY0Pnohay9ZCFPw/exec';

  App.CONFIG = {
    BRAND_NAME: 'Muri Magic',
    LEGAL_NAME: 'Muri Magic Foods',
    ERP_NAME: 'MuriOps',
    TAGLINE: 'Crunch Light, Snack Bright',
    LOCATION: 'Kolkata, West Bengal, India',
    CURRENCY_SYMBOL: '₹',

    // Public-safe business rules matching backend Config.gs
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

    // Configurable Social Destinations (update with your live handles)
    SOCIAL_LINKS: {
      instagram: 'https://www.instagram.com/',
      facebook: 'https://www.facebook.com/',
      whatsappFallback: '' // Loaded dynamically from ScriptProperties once connected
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
   * Custom Food-Category & SaaS Vector Illustrations (Zero External Image Dependencies)
   */
  App.ILLUSTRATIONS = {
    heroShowcase: function () {
      return `
        <svg viewBox="0 0 460 360" width="100%" role="img" aria-label="Muri Magic transparent stand-up pouch with bilingual label and 1 kg batch freshness card">
          <defs>
            <linearGradient id="pouchShine" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85"/>
              <stop offset="100%" stop-color="#FEF9E7" stop-opacity="0.55"/>
            </linearGradient>
          </defs>
          <!-- Outer Rose-Pink Brand Card Halo -->
          <rect x="14" y="14" width="432" height="332" rx="22" fill="#FFFFFF" stroke="#F48BA6" stroke-width="3"/>
          <rect x="26" y="26" width="408" height="308" rx="16" fill="#FAF9F7"/>

          <!-- Floating MuriOps Quality Pill -->
          <rect x="44" y="42" width="196" height="34" rx="17" fill="#133C33"/>
          <circle cx="63" cy="59" r="6" fill="#F48BA6"/>
          <text x="77" y="63" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="700" fill="#FFFFFF">45-Min Cooling Verified</text>

          <!-- Stand-Up Transparent Pouch Illustration -->
          <g transform="translate(150, 88)">
            <path d="M22,12 L138,12 L152,216 C152,226 142,232 132,232 L28,232 C18,232 8,226 8,216 Z"
                  fill="url(#pouchShine)" stroke="#133C33" stroke-width="2.5"/>
            <!-- Tear Notch & Zip Seal -->
            <line x1="20" y1="28" x2="140" y2="28" stroke="#F48BA6" stroke-width="2.5" stroke-dasharray="5 3"/>
            <!-- Golden Puffed Rice (Muri) Grains Visible Inside Bottom & Top -->
            <ellipse cx="42" cy="198" rx="11" ry="6" fill="#E6C27A" transform="rotate(-18 42 198)"/>
            <ellipse cx="66" cy="208" rx="12" ry="6.5" fill="#D4A650" transform="rotate(14 66 208)"/>
            <ellipse cx="94" cy="202" rx="11" ry="6" fill="#E6C27A" transform="rotate(-10 94 202)"/>
            <ellipse cx="118" cy="208" rx="11" ry="6" fill="#C9973E" transform="rotate(20 118 208)"/>
            <ellipse cx="52" cy="182" rx="10" ry="5.5" fill="#F0D492" transform="rotate(8 52 182)"/>
            <ellipse cx="106" cy="184" rx="10" ry="5.5" fill="#E6C27A" transform="rotate(-16 106 184)"/>
            <!-- Spice / Lime Flecks -->
            <circle cx="78" cy="194" r="2.6" fill="#133C33"/>
            <circle cx="90" cy="212" r="2.2" fill="#DC2626"/>
            <circle cx="60" cy="216" r="2.2" fill="#15803D"/>

            <!-- Printed Sticker Label (Forest Green + Gold + Rose Accent) -->
            <rect x="20" y="54" width="120" height="114" rx="10" fill="#FFFFFF" stroke="#F48BA6" stroke-width="2"/>
            <rect x="20" y="54" width="120" height="26" rx="8" fill="#133C33"/>
            <text x="80" y="71" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800" fill="#FEF9E7">MURI MAGIC</text>
            <text x="80" y="96" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="10.5" font-weight="700" fill="#856404">Gondhoraj Lime</text>
            <text x="80" y="111" text-anchor="middle" font-family="Noto Sans Bengali, sans-serif" font-size="10" fill="#133C33">গন্ধরাজ লেবু মুড়ি</text>
            <line x1="34" y1="120" x2="126" y2="120" stroke="#E6E3DC" stroke-width="1"/>
            <text x="80" y="135" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="9" font-style="italic" fill="#595959">Crunch Light, Snack Bright</text>
            <rect x="38" y="143" width="84" height="17" rx="8" fill="#FEF9E7" stroke="#856404" stroke-width="1"/>
            <text x="80" y="155" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="700" fill="#133C33">25g · MRP ₹15</text>
          </g>

          <!-- Floating Bottom-Right Batch Traceability Card -->
          <g transform="translate(274, 212)">
            <rect x="0" y="0" width="144" height="96" rx="12" fill="#FFFFFF" stroke="#E6E3DC" stroke-width="1.5"/>
            <text x="12" y="21" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="700" fill="#856404">BATCH TRACEABLE</text>
            <text x="12" y="39" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800" fill="#133C33">1 kg Small Batch</text>
            <rect x="12" y="48" width="120" height="18" rx="6" fill="#DCFCE7"/>
            <text x="72" y="60" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="9.5" font-weight="700" fill="#15803D">QC: RELEASED · FIFO</text>
            <text x="12" y="83" font-family="DM Sans, sans-serif" font-size="9.5" font-style="italic" fill="#595959">FSSAI Basic Reg · Kolkata</text>
          </g>
        </svg>
      `;
    },

    pouchCardSvg: function (shelfType) {
      let accent = '#15803D';
      let grain = '#E6C27A';
      if (shelfType === 'JAGGERY') {
        accent = '#856404';
        grain = '#C68B3C';
      } else if (shelfType === 'FRAGILE') {
        accent = '#0F766E';
        grain = '#E9D28A';
      }
      return `
        <svg viewBox="0 0 130 140" width="112" height="120" aria-hidden="true">
          <path d="M22,8 L108,8 L118,128 C118,134 112,138 104,138 L26,138 C18,138 12,134 12,128 Z"
                fill="#FFFFFF" stroke="#133C33" stroke-width="2"/>
          <line x1="20" y1="20" x2="110" y2="20" stroke="#F48BA6" stroke-width="2" stroke-dasharray="4 3"/>
          <ellipse cx="42" cy="118" rx="9" ry="5" fill="${grain}" transform="rotate(-14 42 118)"/>
          <ellipse cx="66" cy="122" rx="10" ry="5" fill="${grain}" transform="rotate(10 66 122)"/>
          <ellipse cx="89" cy="118" rx="9" ry="5" fill="${grain}" transform="rotate(-18 89 118)"/>
          <rect x="22" y="34" width="86" height="70" rx="8" fill="#FAF9F7" stroke="#F48BA6" stroke-width="1.5"/>
          <rect x="22" y="34" width="86" height="20" rx="6" fill="#133C33"/>
          <text x="65" y="47" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="8.5" font-weight="800" fill="#FEF9E7">MURI MAGIC</text>
          <circle cx="65" cy="70" r="10" fill="${accent}" opacity="0.16"/>
          <circle cx="65" cy="70" r="5" fill="${accent}"/>
          <text x="65" y="94" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="8" font-weight="700" fill="#856404">ROASTED CRISP</text>
        </svg>
      `;
    },

    kitchenWorkflowSvg: function () {
      return `
        <svg viewBox="0 0 880 150" width="100%" role="img" aria-label="1 kg batch production workflow: Weigh, Roast, Coat, 45-min Cool, Seal and Label">
          <rect x="2" y="2" width="876" height="146" rx="16" fill="#FFFFFF" stroke="#F48BA6" stroke-width="2"/>
          ${[
            { x: 24, step: '01', title: '1 kg Gram Weigh', sub: 'Exact BOM recipe' },
            { x: 196, step: '02', title: 'Slow Roast', sub: 'Consistent crunch' },
            { x: 368, step: '03', title: 'Coat / Syrup', sub: 'Spice or Nolen Gur' },
            { x: 540, step: '04', title: '45m Cooling Gate', sub: 'Warm seal rejected' },
            { x: 712, step: '05', title: 'Seal & Bilingual QR', sub: 'FIFO Batch Coded' }
          ].map(function (item, idx) {
            const arrow = idx < 4
              ? `<path d="M${item.x + 152},75 L${item.x + 168},75" stroke="#F48BA6" stroke-width="2.5" stroke-linecap="round"/>`
              : '';
            return `
              <g>
                <rect x="${item.x}" y="22" width="144" height="106" rx="12" fill="#FAF9F7" stroke="#E6E3DC" stroke-width="1.2"/>
                <circle cx="${item.x + 26}" cy="46" r="13" fill="#133C33"/>
                <text x="${item.x + 26}" y="50" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="800" fill="#FEF9E7">${item.step}</text>
                <text x="${item.x + 14}" y="82" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#133C33">${item.title}</text>
                <text x="${item.x + 14}" y="102" font-family="DM Sans, sans-serif" font-size="10.5" font-style="italic" fill="#856404">${item.sub}</text>
              </g>
              ${arrow}
            `;
          }).join('')}
        </svg>
      `;
    }
  };
})(window.MuriApp);
