# Muri Magic & MuriOps ERP

**Brand:** Muri Magic (*"Crunch Light, Snack Bright"*)  
**Trading Name:** Muri Magic Foods (Kolkata, West Bengal, India)  
**Architecture:** Static HTML5/CSS3/ES6+ PWA (GitHub Pages) + Google Apps Script Web App (`doGet`/`doPost`) + Google Sheets (`MuriOps_Master_DB`) + Google Drive, Gmail, Calendar & optional Gemini Free Tier.  
**Cost to Operate:** ₹0 / month (100% within Google free consumer allowances & GitHub Free).

---

## 1. Repository Structure

```text
├── backend/
│   ├── Config.gs                 # Rules (68% MRP, 45m cooling, 45/60d shelf life), 17-tab schema & RBAC matrix
│   ├── Database.gs               # Spreadsheet bootstrapper, Drive archive folders, LockService, formula sanitizer
│   ├── AuthService.gs            # Salted SHA-256 auth, session tokens, rate limits, Founder setup, customer isolation
│   ├── MasterService.gs          # 54-SKU model (4 launch active), ingredients, 1 kg recipes BOM, suppliers, shops
│   ├── InventoryCostService.gs   # Purchases, 6-mo Drive bill archive, 2-week cap alert, deterministic costing engine
│   ├── ProductionService.gs      # 1–3 kg batch card, 45-min cooling gate, 6-pt QC, FIFO stock, public batch check
│   ├── SalesFinanceService.gs    # Weekly Kirana route (offline idempotent), direct orders, Cashbook P&L, Hero scorecard
│   ├── AutomationAIService.gs    # Daily expiry/stock Gmail digest, Mon Calendar route, Sun Drive backup, Gemini helper
│   └── Code.gs                   # Authoritative Web App router (doGet / doPost) & trigger installer
├── frontend/
│   ├── index.html                # Semantic SPA shell (Plus Jakarta Sans, DM Sans, Noto Sans Bengali)
│   ├── manifest.json             # Android PWA install manifest
│   ├── sw.js                     # Offline shell Service Worker
│   ├── css/styles.css            # Forest Green (#133C33), Gold (#856404), Rose (#F48BA6) design system & print CSS
│   └── js/
│       ├── config.js             # Deployed GAS /exec URL binding, social URLs, inline SVG food illustrations
│       ├── api.js                # CORS-safe text/plain POST client, offline mutation queue, UTF-8 BOM Excel CSV
│       ├── ui.js                 # XSS-safe UI components, SVG charts, offline QR encoder, bilingual sticker labels
│       ├── publicViews.js        # Home, Flavours, Details, Kirana Partners, About/Batch Check, Portal, Login
│       ├── erpCoreViews.js       # ERP Shell, Dashboard, 54-SKU Masters & BOM, Purchasing, Costing Audit
│       ├── erpOpsViews.js        # Batch Card (45m timer + Labels), Field Route, Finance/Traceability/Hero, Settings
│       └── app.js                # Hash router, RBAC view guards, online/offline queue auto-sync
└── tests/
    └── BackendTests.gs           # Deterministic unit & read-only schema test suite
