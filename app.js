/* ============================================================================
   MedStock Manager — Application Logic & Client-Side State
   Healthcare & Wellness · PS019: Resource Management
   Clean Vanilla JS with localStorage persistence
   ============================================================================ */

(() => {
  "use strict";

  const STORAGE_KEYS = {
    INVENTORY: "medstock_inventory_v1",
    LOGS: "medstock_logs_v1",
    PREFS: "medstock_prefs_v1",
  };

  const CATEGORIES = [
    "PPE",
    "Wound Care",
    "IV & Fluids",
    "Injections & Syringes",
    "Disinfectants",
    "Diagnostic Supplies",
  ];

  const UNITS = ["Boxes", "Packs", "Bottles", "Units"];

  const VIEW_META = {
    catalog: {
      title: "Inventory Catalog",
      subtitle: "Real-time consumable stock levels, reorder thresholds & FEFO expiry tracking",
    },
    entry: {
      title: "Add / Update Stock Entry",
      subtitle: "Validated entry form with duplicate batch code protection & live status preview",
    },
    alerts: {
      title: "Low-Stock & Expiry Alerts",
      subtitle: "Prioritized restock queue and 30-day FEFO expiry watchlist",
    },
    log: {
      title: "Transaction Log",
      subtitle: "Audit trail of every stock addition, adjustment, update, restock & expired removal",
    },
  };

  function addDaysISO(offsetDays) {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addHoursAgoISO(hoursAgo) {
    return new Date(Date.now() - hoursAgo * 3600000).toISOString();
  }

  /* --------------------------------------------------------------------------
     Seed Data: 15 Fictional Hospital Consumables (dates generated relative to today)
     - 3 Expired (< 0 days)
     - 4 Expiring Soon (0 to 30 days)
     - 8 Safe (> 30 days, including 2 in 31–90 days)
     - 2 Out of Stock (qty = 0)
     - 4 Low Stock (0 < qty <= threshold)
     - 9 Healthy Qty (qty > threshold)
     -------------------------------------------------------------------------- */
  function createSeedInventory() {
    return [
      {
        id: "seed-01",
        name: "Nitrile Examination Gloves (M)",
        category: "PPE",
        batchCode: "GLV-2026-A104",
        quantity: 6,
        unit: "Boxes",
        reorderThreshold: 15,
        expiryDate: addDaysISO(232),
      },
      {
        id: "seed-02",
        name: "N95 Particulate Respirator Masks",
        category: "PPE",
        batchCode: "MSK-2026-N952",
        quantity: 0,
        unit: "Boxes",
        reorderThreshold: 10,
        expiryDate: addDaysISO(181),
      },
      {
        id: "seed-03",
        name: "Sterile Surgical Gowns (L)",
        category: "PPE",
        batchCode: "GWN-2026-S310",
        quantity: 28,
        unit: "Packs",
        reorderThreshold: 12,
        expiryDate: addDaysISO(414),
      },
      {
        id: "seed-04",
        name: "Sterile Cotton Bandages (10cm)",
        category: "Wound Care",
        batchCode: "BND-2026-W208",
        quantity: 42,
        unit: "Packs",
        reorderThreshold: 15,
        expiryDate: addDaysISO(16),
      },
      {
        id: "seed-05",
        name: "Adhesive Hydrocolloid Dressings",
        category: "Wound Care",
        batchCode: "DRS-2026-H419",
        quantity: 5,
        unit: "Boxes",
        reorderThreshold: 12,
        expiryDate: addDaysISO(-9),
      },
      {
        id: "seed-06",
        name: "Non-Woven Sterile Gauze Pads",
        category: "Wound Care",
        batchCode: "GZE-2026-C501",
        quantity: 65,
        unit: "Packs",
        reorderThreshold: 20,
        expiryDate: addDaysISO(334),
      },
      {
        id: "seed-07",
        name: "Normal Saline 0.9% (500ml)",
        category: "IV & Fluids",
        batchCode: "SAL-2026-IV88",
        quantity: 14,
        unit: "Bottles",
        reorderThreshold: 25,
        expiryDate: addDaysISO(8),
      },
      {
        id: "seed-08",
        name: "IV Cannula 20G Safety Winged",
        category: "IV & Fluids",
        batchCode: "CNL-2026-V204",
        quantity: 36,
        unit: "Units",
        reorderThreshold: 15,
        expiryDate: addDaysISO(78),
      },
      {
        id: "seed-09",
        name: "Ringer's Lactate Solution (1000ml)",
        category: "IV & Fluids",
        batchCode: "RLT-2026-IV31",
        quantity: 0,
        unit: "Bottles",
        reorderThreshold: 18,
        expiryDate: addDaysISO(105),
      },
      {
        id: "seed-10",
        name: "Disposable Syringes 5ml w/ Needle",
        category: "Injections & Syringes",
        batchCode: "SYR-2026-5M17",
        quantity: 85,
        unit: "Boxes",
        reorderThreshold: 25,
        expiryDate: addDaysISO(496),
      },
      {
        id: "seed-11",
        name: "Insulin Syringes 1ml U-100",
        category: "Injections & Syringes",
        batchCode: "INS-2026-1M09",
        quantity: 18,
        unit: "Boxes",
        reorderThreshold: 10,
        expiryDate: addDaysISO(-21),
      },
      {
        id: "seed-12",
        name: "Alcohol Prep Swabs (70% IPA)",
        category: "Disinfectants",
        batchCode: "ALC-2026-D702",
        quantity: 22,
        unit: "Boxes",
        reorderThreshold: 20,
        expiryDate: addDaysISO(24),
      },
      {
        id: "seed-13",
        name: "Antiseptic Hand Sanitizer (500ml)",
        category: "Disinfectants",
        batchCode: "SAN-2026-D415",
        quantity: 7,
        unit: "Bottles",
        reorderThreshold: 15,
        expiryDate: addDaysISO(55),
      },
      {
        id: "seed-14",
        name: "Blood Glucose Test Strips (50ct)",
        category: "Diagnostic Supplies",
        batchCode: "GLU-2026-T063",
        quantity: 16,
        unit: "Boxes",
        reorderThreshold: 10,
        expiryDate: addDaysISO(-3),
      },
      {
        id: "seed-15",
        name: "Rapid Antigen Swab Test Kits",
        category: "Diagnostic Supplies",
        batchCode: "RAT-2026-K892",
        quantity: 30,
        unit: "Packs",
        reorderThreshold: 12,
        expiryDate: addDaysISO(29),
      },
    ];
  }

  function createSeedLogs() {
    return [
      {
        id: "log-seed-6",
        timestamp: addHoursAgoISO(2),
        action: "USED",
        itemName: "N95 Particulate Respirator Masks",
        batchCode: "MSK-2026-N952",
        qtyChange: "-4",
        note: "Ward B morning dispatch (stock depleted)",
      },
      {
        id: "log-seed-5",
        timestamp: addHoursAgoISO(18),
        action: "USED",
        itemName: "Normal Saline 0.9% (500ml)",
        batchCode: "SAL-2026-IV88",
        qtyChange: "-6",
        note: "ER infusion cart replenishment",
      },
      {
        id: "log-seed-4",
        timestamp: addHoursAgoISO(46),
        action: "RESTOCKED",
        itemName: "Disposable Syringes 5ml w/ Needle",
        batchCode: "SYR-2026-5M17",
        qtyChange: "+30",
        note: "Routine weekly supplier delivery",
      },
      {
        id: "log-seed-3",
        timestamp: addHoursAgoISO(68),
        action: "UPDATED",
        itemName: "Antiseptic Hand Sanitizer (500ml)",
        batchCode: "SAN-2026-D415",
        qtyChange: "0",
        note: "Reorder threshold set to 15 Bottles",
      },
      {
        id: "log-seed-2",
        timestamp: addHoursAgoISO(96),
        action: "ADDED",
        itemName: "Rapid Antigen Swab Test Kits",
        batchCode: "RAT-2026-K892",
        qtyChange: "+30",
        note: "Initial batch received into central stores",
      },
      {
        id: "log-seed-1",
        timestamp: addHoursAgoISO(168),
        action: "REMOVED_EXPIRED",
        itemName: "Sterile Povidone-Iodine Swabs",
        batchCode: "PVI-2025-Q112",
        qtyChange: "-8",
        note: "Archived expired batch from surgical store",
      },
    ];
  }

  /* --------------------------------------------------------------------------
     Application State
     -------------------------------------------------------------------------- */
  const state = {
    inventory: [],
    logs: [],
    activeView: "catalog",
    editingId: null,
    filters: {
      search: "",
      category: "ALL",
      stock: "ALL",
      expiry: "ALL",
      sort: "FEFO",
    },
    logFilter: {
      search: "",
      action: "ALL",
    },
    restockTargetId: null,
    drawerItemId: null,
    density: "comfortable",
    cmdSelectedIdx: 0,
    cmdActions: [],
    confirmCallback: null,
  };

  /* --------------------------------------------------------------------------
     DOM References
     -------------------------------------------------------------------------- */
  const el = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    menuToggleBtn: document.getElementById("menuToggleBtn"),
    sidebarCloseBtn: document.getElementById("sidebarCloseBtn"),
    navItems: document.querySelectorAll(".nav-item[data-view]"),
    navCountCatalog: document.getElementById("navCountCatalog"),
    navCountAlerts: document.getElementById("navCountAlerts"),
    navCountLog: document.getElementById("navCountLog"),

    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    todayDateLabel: document.getElementById("todayDateLabel"),
    headerAddBtn: document.getElementById("headerAddBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    resetDemoBtn: document.getElementById("resetDemoBtn"),
    cmdPaletteTrigger: document.getElementById("cmdPaletteTrigger"),
    printReportBtn: document.getElementById("printReportBtn"),

    // Analytics
    categoryChartList: document.getElementById("categoryChartList"),
    expiryChartList: document.getElementById("expiryChartList"),
    analyticsCatMeta: document.getElementById("analyticsCatMeta"),

    // Table ergonomics
    inventoryTable: document.getElementById("inventoryTable"),
    activeFilterPills: document.getElementById("activeFilterPills"),
    densityComfortBtn: document.getElementById("densityComfortBtn"),
    densityCompactBtn: document.getElementById("densityCompactBtn"),
    sortIndNAME: document.getElementById("sortIndNAME"),
    sortIndQTY: document.getElementById("sortIndQTY"),
    sortIndFEFO: document.getElementById("sortIndFEFO"),

    // Bulk & audit export
    clearAllExpiredBtn: document.getElementById("clearAllExpiredBtn"),
    exportLogCsvBtn: document.getElementById("exportLogCsvBtn"),

    // Slide-over drawer
    drawerBackdrop: document.getElementById("drawerBackdrop"),
    itemDrawer: document.getElementById("itemDrawer"),
    drawerItemName: document.getElementById("drawerItemName"),
    drawerCloseBtn: document.getElementById("drawerCloseBtn"),
    drawerBody: document.getElementById("drawerBody"),
    drawerFooter: document.getElementById("drawerFooter"),

    // Command palette
    cmdModal: document.getElementById("cmdModal"),
    cmdSearchInput: document.getElementById("cmdSearchInput"),
    cmdResultsList: document.getElementById("cmdResultsList"),

    views: {
      catalog: document.getElementById("view-catalog"),
      entry: document.getElementById("view-entry"),
      alerts: document.getElementById("view-alerts"),
      log: document.getElementById("view-log"),
    },

    // Hero overview
    heroHeadline: document.getElementById("heroHeadline"),
    heroDesc: document.getElementById("heroDesc"),
    heroAlertsBtn: document.getElementById("heroAlertsBtn"),
    heroAlertsLabel: document.getElementById("heroAlertsLabel"),
    heroAddBtn: document.getElementById("heroAddBtn"),
    heroHealthPct: document.getElementById("heroHealthPct"),
    healthSegHealthy: document.getElementById("healthSegHealthy"),
    healthSegExpiring: document.getElementById("healthSegExpiring"),
    healthSegLow: document.getElementById("healthSegLow"),
    healthSegExpired: document.getElementById("healthSegExpired"),
    heroCntHealthy: document.getElementById("heroCntHealthy"),
    heroCntExpiring: document.getElementById("heroCntExpiring"),
    heroCntLow: document.getElementById("heroCntLow"),
    heroCntExpired: document.getElementById("heroCntExpired"),

    // Quick filter chips
    quickChips: document.querySelectorAll(".quick-chip[data-quick-filter]"),
    qcAll: document.getElementById("qcAll"),
    qcLow: document.getElementById("qcLow"),
    qcExpiring: document.getElementById("qcExpiring"),
    qcExpired: document.getElementById("qcExpired"),
    qcHealthy: document.getElementById("qcHealthy"),

    // KPIs
    kpiTotal: document.getElementById("kpiTotal"),
    kpiTotalSub: document.getElementById("kpiTotalSub"),
    kpiLow: document.getElementById("kpiLow"),
    kpiLowSub: document.getElementById("kpiLowSub"),
    kpiExpiring: document.getElementById("kpiExpiring"),
    kpiExpired: document.getElementById("kpiExpired"),
    kpiCards: document.querySelectorAll("button.kpi-card[data-kpi]"),

    // Catalog filters & table
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    filterCategory: document.getElementById("filterCategory"),
    filterStock: document.getElementById("filterStock"),
    filterExpiry: document.getElementById("filterExpiry"),
    sortSelect: document.getElementById("sortSelect"),
    clearFiltersBtn: document.getElementById("clearFiltersBtn"),
    emptyResetFiltersBtn: document.getElementById("emptyResetFiltersBtn"),
    resultsCount: document.getElementById("resultsCount"),
    inventoryTableBody: document.getElementById("inventoryTableBody"),
    inventoryMobileCards: document.getElementById("inventoryMobileCards"),
    catalogEmptyState: document.getElementById("catalogEmptyState"),

    // Form
    editingBanner: document.getElementById("editingBanner"),
    editingItemLabel: document.getElementById("editingItemLabel"),
    cancelEditBtn: document.getElementById("cancelEditBtn"),
    formHeading: document.getElementById("formHeading"),
    stockForm: document.getElementById("stockForm"),
    formSummaryError: document.getElementById("formSummaryError"),
    formSummaryErrorText: document.getElementById("formSummaryErrorText"),
    itemName: document.getElementById("itemName"),
    itemCategory: document.getElementById("itemCategory"),
    batchCode: document.getElementById("batchCode"),
    itemQty: document.getElementById("itemQty"),
    itemUnit: document.getElementById("itemUnit"),
    itemThreshold: document.getElementById("itemThreshold"),
    itemExpiry: document.getElementById("itemExpiry"),
    resetFormBtn: document.getElementById("resetFormBtn"),
    saveEntryLabel: document.getElementById("saveEntryLabel"),

    // Preview
    previewName: document.getElementById("previewName"),
    previewBadges: document.getElementById("previewBadges"),
    previewCategory: document.getElementById("previewCategory"),
    previewBatch: document.getElementById("previewBatch"),
    previewQty: document.getElementById("previewQty"),
    previewThreshold: document.getElementById("previewThreshold"),
    previewExpiry: document.getElementById("previewExpiry"),

    // Alerts
    alertSummaryTotal: document.getElementById("alertSummaryTotal"),
    alertSummaryRestock: document.getElementById("alertSummaryRestock"),
    alertSummaryRestockSub: document.getElementById("alertSummaryRestockSub"),
    alertSummaryExpiry: document.getElementById("alertSummaryExpiry"),
    alertSummaryExpirySub: document.getElementById("alertSummaryExpirySub"),
    restockBadgeCount: document.getElementById("restockBadgeCount"),
    expiryBadgeCount: document.getElementById("expiryBadgeCount"),
    restockList: document.getElementById("restockList"),
    expiryList: document.getElementById("expiryList"),

    // Log
    logSearchInput: document.getElementById("logSearchInput"),
    logFilterChips: document.querySelectorAll("#logFilterChips .chip-btn"),
    logResultsCount: document.getElementById("logResultsCount"),
    logTableBody: document.getElementById("logTableBody"),
    logMobileCards: document.getElementById("logMobileCards"),
    logEmptyState: document.getElementById("logEmptyState"),

    // Restock Modal
    restockModal: document.getElementById("restockModal"),
    restockForm: document.getElementById("restockForm"),
    restockItemName: document.getElementById("restockItemName"),
    restockItemMeta: document.getElementById("restockItemMeta"),
    restockAmount: document.getElementById("restockAmount"),
    restockAmountErr: document.getElementById("err-restockAmount"),
    restockSuggestBtn: document.getElementById("restockSuggestBtn"),
    restockResultPreview: document.getElementById("restockResultPreview"),

    // Confirm Modal
    confirmModal: document.getElementById("confirmModal"),
    confirmModalTitle: document.getElementById("confirmModalTitle"),
    confirmModalMessage: document.getElementById("confirmModalMessage"),
    confirmModalActionBtn: document.getElementById("confirmModalActionBtn"),

    // Toast
    toastContainer: document.getElementById("toastContainer"),
  };

  /* --------------------------------------------------------------------------
     Utility Helpers
     -------------------------------------------------------------------------- */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function generateId(prefix = "item") {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `${prefix}-${window.crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function getTodayMidnight() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function parseISODate(dateStr) {
    if (typeof dateStr !== "string") return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  function getDaysUntilExpiry(dateStr) {
    const exp = parseISODate(dateStr);
    if (!exp) return null;
    const today = getTodayMidnight();
    const diffMs = exp.getTime() - today.getTime();
    return Math.round(diffMs / 86400000);
  }

  function formatDisplayDate(dateStr) {
    const date = parseISODate(dateStr);
    if (!date) return dateStr || "—";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  }

  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString || "—";
    return date.toLocaleString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatRelativeExpiry(days) {
    if (days === null) return { text: "Invalid date", cls: "expired" };
    if (days < 0) {
      const abs = Math.abs(days);
      return { text: `${abs}d overdue`, cls: "expired" };
    }
    if (days === 0) return { text: "Expires today", cls: "expiring" };
    if (days <= 30) return { text: `${days}d remaining`, cls: "expiring" };
    if (days < 365) return { text: `In ${days}d`, cls: "safe" };
    const yrs = (days / 365).toFixed(1).replace(/\.0$/, "");
    return { text: `In ${yrs}y`, cls: "safe" };
  }

  function isExpiredBatch(item) {
    const days = getDaysUntilExpiry(item.expiryDate);
    return days === null || days < 0;
  }

  function getItemStatus(item) {
    const days = getDaysUntilExpiry(item.expiryDate);
    const expiryStatus =
      days === null
        ? "EXPIRED"
        : days < 0
        ? "EXPIRED"
        : days <= 30
        ? "EXPIRING_30"
        : "SAFE";

    const stockStatus =
      item.quantity === 0
        ? "OUT_OF_STOCK"
        : item.quantity <= item.reorderThreshold
        ? "LOW_STOCK"
        : "IN_STOCK";

    return { days, expiryStatus, stockStatus };
  }

  function renderStatusBadges(item) {
    const { expiryStatus, stockStatus } = getItemStatus(item);
    const badges = [];

    if (expiryStatus === "EXPIRED") {
      badges.push(`<span class="badge badge-expired"><span class="badge-dot"></span>Expired</span>`);
    } else if (expiryStatus === "EXPIRING_30") {
      badges.push(`<span class="badge badge-expiring"><span class="badge-dot"></span>Expiring Soon</span>`);
    }

    if (stockStatus === "OUT_OF_STOCK") {
      badges.push(`<span class="badge badge-oos"><span class="badge-dot"></span>Out of Stock</span>`);
    } else if (stockStatus === "LOW_STOCK") {
      badges.push(`<span class="badge badge-low"><span class="badge-dot"></span>Low Stock</span>`);
    }

    if (badges.length === 0) {
      badges.push(`<span class="badge badge-healthy"><span class="badge-dot"></span>Healthy</span>`);
    }

    return `<div class="badges-wrap">${badges.join("")}</div>`;
  }

  /* --------------------------------------------------------------------------
     localStorage Persistence
     -------------------------------------------------------------------------- */
  function loadState() {
    let loadedInv = null;
    let loadedLogs = null;

    try {
      const rawInv = localStorage.getItem(STORAGE_KEYS.INVENTORY);
      if (rawInv !== null) {
        const parsed = JSON.parse(rawInv);
        if (Array.isArray(parsed)) loadedInv = parsed;
      }
    } catch {
      loadedInv = null;
    }

    try {
      const rawLogs = localStorage.getItem(STORAGE_KEYS.LOGS);
      if (rawLogs !== null) {
        const parsed = JSON.parse(rawLogs);
        if (Array.isArray(parsed)) loadedLogs = parsed;
      }
    } catch {
      loadedLogs = null;
    }

    if (loadedInv === null) {
      state.inventory = createSeedInventory();
      state.logs = loadedLogs !== null ? loadedLogs : createSeedLogs();
      saveAll();
    } else {
      state.inventory = loadedInv;
      state.logs = loadedLogs !== null ? loadedLogs : [];
    }

    try {
      const prefs = JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFS) || "{}");
      if (prefs.density === "compact" || prefs.density === "comfortable") {
        state.density = prefs.density;
      }
    } catch {
      state.density = "comfortable";
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify({ density: state.density }));
    } catch {
      // Ignore non-critical pref storage errors
    }
  }

  function saveInventory() {
    try {
      localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(state.inventory));
    } catch {
      showToast("Unable to save inventory: browser storage may be full.", "error");
    }
  }

  function saveLogs() {
    try {
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(state.logs));
    } catch {
      // Ignore quota issue for logs silently after inventory notice
    }
  }

  function saveAll() {
    saveInventory();
    saveLogs();
  }

  function addLogEntry({ action, itemName, batchCode, qtyChange, note = "" }) {
    const entry = {
      id: generateId("log"),
      timestamp: new Date().toISOString(),
      action,
      itemName,
      batchCode,
      qtyChange: String(qtyChange),
      note,
    };
    state.logs.unshift(entry);
    // Keep reasonable cap while preserving thorough history
    if (state.logs.length > 500) {
      state.logs = state.logs.slice(0, 500);
    }
    saveLogs();
  }

  /* --------------------------------------------------------------------------
     Navigation & Mobile Drawer (Hash-based for browser Back/Forward on file://)
     -------------------------------------------------------------------------- */
  function getViewFromHash() {
    const raw = (window.location.hash || "").replace(/^#/, "").trim();
    return VIEW_META[raw] ? raw : "catalog";
  }

  function setActiveView(viewName, options = {}) {
    if (!VIEW_META[viewName]) return;
    state.activeView = viewName;

    if (!options.fromHash) {
      const targetHash = `#${viewName}`;
      if (window.location.hash !== targetHash) {
        if (options.replaceHistory) {
          try {
            window.history.replaceState(null, "", targetHash);
          } catch {
            // Ignore replaceState restrictions on strict file:// origins
          }
        } else {
          window.location.hash = viewName;
        }
      }
    }

    el.navItems.forEach((btn) => {
      const isCurrent = btn.dataset.view === viewName;
      btn.classList.toggle("active", isCurrent);
      btn.setAttribute("aria-current", isCurrent ? "page" : "false");
    });

    Object.entries(el.views).forEach(([key, section]) => {
      section.classList.toggle("active", key === viewName);
    });

    el.pageTitle.textContent = VIEW_META[viewName].title;
    el.pageSubtitle.textContent = VIEW_META[viewName].subtitle;

    // Show "Add Stock Entry" button on other views, hide on entry view to reduce redundancy
    el.headerAddBtn.style.display = viewName === "entry" ? "none" : "inline-flex";

    closeMobileDrawer();

    if (viewName === "entry" && !options.preserveForm) {
      if (!state.editingId) {
        updateLivePreview();
      }
    } else if (viewName === "catalog") {
      renderCatalog();
    } else if (viewName === "alerts") {
      renderAlerts();
    } else if (viewName === "log") {
      renderLogs();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openMobileDrawer() {
    el.sidebar.classList.add("open");
    el.sidebarBackdrop.classList.add("open");
    el.menuToggleBtn.setAttribute("aria-expanded", "true");
  }

  function closeMobileDrawer() {
    el.sidebar.classList.remove("open");
    el.sidebarBackdrop.classList.remove("open");
    el.menuToggleBtn.setAttribute("aria-expanded", "false");
  }

  /* --------------------------------------------------------------------------
     KPIs & Sidebar Badges
     -------------------------------------------------------------------------- */
  function computeStats() {
    let lowOrOos = 0;
    let outOfStock = 0;
    let expiringSoon = 0;
    let expired = 0;
    let alertUnion = 0;
    let healthyOnly = 0;
    let totalUnits = 0;

    for (const item of state.inventory) {
      const { expiryStatus, stockStatus } = getItemStatus(item);
      totalUnits += item.quantity;
      const isStockAlert = stockStatus === "LOW_STOCK" || stockStatus === "OUT_OF_STOCK";
      const isExpiryAlert = expiryStatus === "EXPIRED" || expiryStatus === "EXPIRING_30";

      if (stockStatus === "OUT_OF_STOCK") outOfStock += 1;
      if (isStockAlert) lowOrOos += 1;
      if (expiryStatus === "EXPIRING_30") expiringSoon += 1;
      if (expiryStatus === "EXPIRED") expired += 1;
      if (isStockAlert || isExpiryAlert) alertUnion += 1;
      else healthyOnly += 1;
    }

    return {
      totalItems: state.inventory.length,
      totalUnits,
      lowOrOos,
      outOfStock,
      expiringSoon,
      expired,
      healthyOnly,
      expiryTotal: expiringSoon + expired,
      alertUnion,
    };
  }

  function renderKPIsAndNavBadges() {
    const s = computeStats();

    // Update Hero Overview & Segmented Health Bar
    const safePct = s.totalItems > 0 ? Math.round(((s.totalItems - s.expired) / s.totalItems) * 100) : 100;
    el.heroHealthPct.textContent = `${safePct}%`;
    el.heroCntHealthy.textContent = s.healthyOnly;
    el.heroCntExpiring.textContent = s.expiringSoon;
    el.heroCntLow.textContent = s.lowOrOos;
    el.heroCntExpired.textContent = s.expired;

    // Exclusive segment breakdown for clean proportional bar
    let segHealthy = 0;
    let segExpiring = 0;
    let segLow = 0;
    let segExpired = 0;
    for (const item of state.inventory) {
      const { expiryStatus, stockStatus } = getItemStatus(item);
      if (expiryStatus === "EXPIRED") segExpired += 1;
      else if (stockStatus === "OUT_OF_STOCK" || stockStatus === "LOW_STOCK") segLow += 1;
      else if (expiryStatus === "EXPIRING_30") segExpiring += 1;
      else segHealthy += 1;
    }
    const denom = Math.max(1, s.totalItems);
    el.healthSegHealthy.style.width = `${(segHealthy / denom) * 100}%`;
    el.healthSegExpiring.style.width = `${(segExpiring / denom) * 100}%`;
    el.healthSegLow.style.width = `${(segLow / denom) * 100}%`;
    el.healthSegExpired.style.width = `${(segExpired / denom) * 100}%`;

    if (s.totalItems === 0) {
      el.heroHeadline.textContent = "Your inventory catalog is empty";
      el.heroDesc.textContent = "Add your first medical consumable to start tracking stock levels and expiry dates.";
      el.heroAlertsLabel.textContent = "No Active Alerts";
    } else if (s.expired > 0 || s.outOfStock > 0) {
      const parts = [];
      if (s.expired > 0) parts.push(`${s.expired} expired batch${s.expired === 1 ? "" : "es"}`);
      if (s.outOfStock > 0) parts.push(`${s.outOfStock} out-of-stock item${s.outOfStock === 1 ? "" : "s"}`);
      el.heroHeadline.textContent = `${parts.join(" & ")} need attention`;
      el.heroDesc.textContent = `Out of ${s.totalItems} active SKUs (${s.totalUnits.toLocaleString()} units), ${s.alertUnion} item${s.alertUnion === 1 ? "" : "s"} have restock or expiry alerts.`;
      el.heroAlertsLabel.textContent = `Review Alerts (${s.alertUnion})`;
    } else if (s.lowOrOos > 0 || s.expiringSoon > 0) {
      el.heroHeadline.textContent = `${s.alertUnion} item${s.alertUnion === 1 ? "" : "s"} flagged for follow-up`;
      el.heroDesc.textContent = "No expired or depleted stock right now — plan restocks and use soon-to-expire batches first.";
      el.heroAlertsLabel.textContent = `Review Alerts (${s.alertUnion})`;
    } else {
      el.heroHeadline.textContent = "All consumables are healthy & stocked";
      el.heroDesc.textContent = `Every batch across ${s.totalItems} SKUs (${s.totalUnits.toLocaleString()} units) is above minimum level with over 30 days of shelf life.`;
      el.heroAlertsLabel.textContent = "View Alerts (0)";
    }

    // Update Quick Filter Chip counts & active states
    el.qcAll.textContent = s.totalItems;
    el.qcLow.textContent = s.lowOrOos;
    el.qcExpiring.textContent = s.expiringSoon;
    el.qcExpired.textContent = s.expired;
    el.qcHealthy.textContent = s.healthyOnly;

    el.quickChips.forEach((chip) => {
      const f = chip.dataset.quickFilter;
      let isActive = false;
      if (f === "ALL") {
        isActive = state.filters.stock === "ALL" && state.filters.expiry === "ALL";
      } else if (f === "LOW_OR_OOS") {
        isActive = state.filters.stock === "LOW_OR_OOS" && state.filters.expiry === "ALL";
      } else if (f === "EXPIRING_30") {
        isActive = state.filters.expiry === "EXPIRING_30" && state.filters.stock === "ALL";
      } else if (f === "EXPIRED") {
        isActive = state.filters.expiry === "EXPIRED" && state.filters.stock === "ALL";
      } else if (f === "HEALTHY") {
        isActive = state.filters.stock === "IN_STOCK" && state.filters.expiry === "SAFE";
      }
      chip.classList.toggle("active", isActive);
    });

    el.kpiTotal.textContent = s.totalItems;
    el.kpiTotalSub.textContent = `${s.totalUnits.toLocaleString()} total units across 6 categories`;
    el.kpiLow.textContent = s.lowOrOos;
    el.kpiLowSub.textContent =
      s.outOfStock > 0
        ? `Includes ${s.outOfStock} out-of-stock item${s.outOfStock === 1 ? "" : "s"}`
        : "At or below reorder threshold";
    el.kpiExpiring.textContent = s.expiringSoon;
    el.kpiExpired.textContent = s.expired;

    el.navCountCatalog.textContent = s.totalItems;
    el.navCountLog.textContent = state.logs.length;
    el.navCountAlerts.textContent = s.alertUnion;
    el.navCountAlerts.classList.toggle("alert", s.alertUnion > 0);
    el.navCountAlerts.classList.toggle("empty", s.alertUnion === 0);

    // Highlight active KPI shortcut
    el.kpiCards.forEach((card) => {
      const kpi = card.dataset.kpi;
      let active = false;
      if (kpi === "all") {
        active =
          state.filters.stock === "ALL" &&
          state.filters.expiry === "ALL" &&
          state.filters.category === "ALL" &&
          state.filters.search === "";
      } else if (kpi === "low") {
        active = state.filters.stock === "LOW_OR_OOS";
      } else if (kpi === "expiring") {
        active = state.filters.expiry === "EXPIRING_30";
      } else if (kpi === "expired") {
        active = state.filters.expiry === "EXPIRED";
      }
      card.classList.toggle("active-filter", active);
    });
  }

  /* --------------------------------------------------------------------------
     View 1: Inventory Catalog Rendering
     -------------------------------------------------------------------------- */
  function getFilteredAndSortedInventory() {
    const q = state.filters.search.trim().toLowerCase();

    const filtered = state.inventory.filter((item) => {
      if (q) {
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesBatch = item.batchCode.toLowerCase().includes(q);
        if (!matchesName && !matchesBatch) return false;
      }

      if (state.filters.category !== "ALL" && item.category !== state.filters.category) {
        return false;
      }

      const { expiryStatus, stockStatus } = getItemStatus(item);

      if (state.filters.stock === "LOW_OR_OOS") {
        if (stockStatus !== "LOW_STOCK" && stockStatus !== "OUT_OF_STOCK") return false;
      } else if (state.filters.stock !== "ALL" && stockStatus !== state.filters.stock) {
        return false;
      }

      if (state.filters.expiry === "EXPIRING_90") {
        const days = getDaysUntilExpiry(item.expiryDate);
        if (days === null || days <= 30 || days > 90) return false;
      } else if (state.filters.expiry === "SAFE_90") {
        const days = getDaysUntilExpiry(item.expiryDate);
        if (days === null || days <= 90) return false;
      } else if (state.filters.expiry !== "ALL" && expiryStatus !== state.filters.expiry) {
        return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      switch (state.filters.sort) {
        case "FEFO": {
          const da = parseISODate(a.expiryDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
          const db = parseISODate(b.expiryDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
          if (da !== db) return da - db;
          return a.name.localeCompare(b.name);
        }
        case "QTY_ASC":
          return a.quantity - b.quantity || a.name.localeCompare(b.name);
        case "QTY_DESC":
          return b.quantity - a.quantity || a.name.localeCompare(b.name);
        case "NAME_DESC":
          return b.name.localeCompare(a.name);
        case "NAME_ASC":
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return filtered;
  }

  function renderAnalytics() {
    // 1. Category Stock Distribution
    const catStats = CATEGORIES.map((cat) => {
      const items = state.inventory.filter((i) => i.category === cat);
      const units = items.reduce((sum, i) => sum + i.quantity, 0);
      return { cat, count: items.length, units };
    });
    const maxUnits = Math.max(1, ...catStats.map((c) => c.units));
    const activeCats = catStats.filter((c) => c.count > 0).length;
    el.analyticsCatMeta.textContent = `${activeCats} department${activeCats === 1 ? "" : "s"}`;

    el.categoryChartList.innerHTML = catStats
      .map((c) => {
        const pct = c.units > 0 ? Math.max(6, Math.round((c.units / maxUnits) * 100)) : 0;
        const isActive = state.filters.category === c.cat;
        return `
          <button class="bar-chart-row ${isActive ? "active" : ""}" type="button" data-chart-category="${escapeHtml(c.cat)}" title="Filter by ${escapeHtml(c.cat)}">
            <span class="bar-cat-label">${escapeHtml(c.cat)}</span>
            <span class="bar-track"><span class="bar-fill" data-category="${escapeHtml(c.cat)}" style="width:${pct}%;"></span></span>
            <span class="bar-val">${c.units} <span>(${c.count})</span></span>
          </button>
        `;
      })
      .join("");

    // 2. Expiry Horizon Forecast (4 clear buckets)
    const buckets = [
      { key: "EXPIRED", label: "Expired", cls: "expired", count: 0 },
      { key: "EXPIRING_30", label: "0–30 Days", cls: "d30", count: 0 },
      { key: "EXPIRING_90", label: "31–90 Days", cls: "d90", count: 0 },
      { key: "SAFE_90", label: "> 90 Days", cls: "safe", count: 0 },
    ];

    for (const item of state.inventory) {
      const days = getDaysUntilExpiry(item.expiryDate);
      if (days === null || days < 0) buckets[0].count += 1;
      else if (days <= 30) buckets[1].count += 1;
      else if (days <= 90) buckets[2].count += 1;
      else buckets[3].count += 1;
    }

    const maxBucket = Math.max(1, ...buckets.map((b) => b.count));
    el.expiryChartList.innerHTML = buckets
      .map((b) => {
        const hPct = b.count > 0 ? Math.max(10, Math.round((b.count / maxBucket) * 100)) : 4;
        const isActive = state.filters.expiry === b.key;
        return `
          <button class="horizon-col ${isActive ? "active" : ""}" type="button" data-chart-expiry="${b.key}" title="Filter ${b.label}">
            <span class="horizon-count">${b.count}</span>
            <span class="horizon-bar-wrap">
              <span class="horizon-bar ${b.cls}" style="height:${hPct}%;"></span>
            </span>
            <span class="horizon-label">${b.label}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderActiveFilterPills() {
    const pills = [];
    if (state.filters.search.trim()) {
      pills.push({ key: "search", label: `Search: "${state.filters.search.trim()}"` });
    }
    if (state.filters.category !== "ALL") {
      pills.push({ key: "category", label: state.filters.category });
    }
    if (state.filters.stock !== "ALL") {
      const map = {
        IN_STOCK: "Stock: Healthy",
        LOW_OR_OOS: "Stock: Low / Out",
        LOW_STOCK: "Stock: Low Only",
        OUT_OF_STOCK: "Stock: Out Only",
      };
      pills.push({ key: "stock", label: map[state.filters.stock] || state.filters.stock });
    }
    if (state.filters.expiry !== "ALL") {
      const map = {
        EXPIRED: "Expiry: Expired",
        EXPIRING_30: "Expiry: 0–30 Days",
        EXPIRING_90: "Expiry: 31–90 Days",
        SAFE_90: "Expiry: > 90 Days",
        SAFE: "Expiry: Safe (> 30d)",
      };
      pills.push({ key: "expiry", label: map[state.filters.expiry] || state.filters.expiry });
    }

    el.activeFilterPills.innerHTML = pills
      .map(
        (p) =>
          `<span class="filter-pill-tag">${escapeHtml(p.label)} <button type="button" data-clear-pill="${p.key}" aria-label="Remove ${escapeHtml(p.label)} filter">&times;</button></span>`
      )
      .join("");
  }

  function renderSortIndicators() {
    const sort = state.filters.sort;
    const btns = document.querySelectorAll(".th-sort-btn[data-sort-col]");
    btns.forEach((btn) => btn.classList.remove("active"));
    el.sortIndNAME.textContent = "↕";
    el.sortIndQTY.textContent = "↕";
    el.sortIndFEFO.textContent = "↕";

    if (sort === "FEFO") {
      el.sortIndFEFO.textContent = "↑";
      el.sortIndFEFO.closest(".th-sort-btn").classList.add("active");
    } else if (sort === "QTY_ASC") {
      el.sortIndQTY.textContent = "↑";
      el.sortIndQTY.closest(".th-sort-btn").classList.add("active");
    } else if (sort === "QTY_DESC") {
      el.sortIndQTY.textContent = "↓";
      el.sortIndQTY.closest(".th-sort-btn").classList.add("active");
    } else if (sort === "NAME_ASC") {
      el.sortIndNAME.textContent = "↑";
      el.sortIndNAME.closest(".th-sort-btn").classList.add("active");
    } else if (sort === "NAME_DESC") {
      el.sortIndNAME.textContent = "↓";
      el.sortIndNAME.closest(".th-sort-btn").classList.add("active");
    }
  }

  function applyDensity() {
    const isCompact = state.density === "compact";
    el.inventoryTable.classList.toggle("compact", isCompact);
    el.densityComfortBtn.classList.toggle("active", !isCompact);
    el.densityCompactBtn.classList.toggle("active", isCompact);
  }

  function renderCatalog() {
    renderKPIsAndNavBadges();
    renderAnalytics();
    renderActiveFilterPills();
    renderSortIndicators();
    applyDensity();
    const items = getFilteredAndSortedInventory();
    const total = state.inventory.length;

    el.resultsCount.textContent =
      items.length === total
        ? `Showing all ${total} inventory item${total === 1 ? "" : "s"}`
        : `Showing ${items.length} of ${total} inventory item${total === 1 ? "" : "s"}`;

    el.searchClearBtn.classList.toggle("visible", state.filters.search.length > 0);

    if (items.length === 0) {
      el.inventoryTableBody.innerHTML = "";
      el.inventoryMobileCards.innerHTML = "";
      el.catalogEmptyState.style.display = "flex";
      return;
    }

    el.catalogEmptyState.style.display = "none";

    // Desktop Table Rows
    el.inventoryTableBody.innerHTML = items
      .map((item) => {
        const { days, expiryStatus, stockStatus } = getItemStatus(item);
        const rel = formatRelativeExpiry(days);
        const rowClass =
          expiryStatus === "EXPIRED"
            ? "row-expired"
            : stockStatus === "OUT_OF_STOCK"
            ? "row-oos"
            : "";
        const qtyClass =
          stockStatus === "OUT_OF_STOCK"
            ? "is-oos"
            : stockStatus === "LOW_STOCK"
            ? "is-low"
            : "";

        return `
          <tr class="${rowClass}">
            <td>
              <div class="item-cell">
                <button class="item-name-btn" type="button" data-action="inspect" data-id="${escapeHtml(item.id)}" title="Open batch details &amp; history">${escapeHtml(item.name)}</button>
                <span class="item-unit">Unit: ${escapeHtml(item.unit)}</span>
              </div>
            </td>
            <td><span class="category-chip" data-category="${escapeHtml(item.category)}">${escapeHtml(item.category)}</span></td>
            <td>
              <button class="batch-copy-btn" type="button" data-action="copy-batch" data-batch="${escapeHtml(item.batchCode)}" title="Click to copy batch code">
                <span>${escapeHtml(item.batchCode)}</span>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
              </button>
            </td>
            <td>
              <div class="qty-stack">
                <div class="qty-stepper" aria-label="Adjust quantity for ${escapeHtml(item.name)}">
                  <button class="qty-btn" type="button" data-action="dec" data-id="${escapeHtml(item.id)}" ${item.quantity <= 0 || expiryStatus === "EXPIRED" ? "disabled" : ""} title="${expiryStatus === "EXPIRED" ? "Cannot issue expired batch" : "Decrease quantity by 1"}" aria-label="${expiryStatus === "EXPIRED" ? "Cannot issue expired batch" : "Decrease quantity by 1"}">&minus;</button>
                  <span class="qty-val ${qtyClass}">${item.quantity}</span>
                  <button class="qty-btn" type="button" data-action="inc" data-id="${escapeHtml(item.id)}" aria-label="Increase quantity by 1">+</button>
                </div>
                <div class="mini-meter" title="${item.quantity} / ${item.reorderThreshold} min threshold" aria-hidden="true">
                  <div class="mini-meter-fill ${stockStatus === "OUT_OF_STOCK" ? "oos" : stockStatus === "LOW_STOCK" ? "low" : "healthy"}" style="width:${Math.min(100, Math.round((item.quantity / Math.max(1, item.reorderThreshold * 1.5)) * 100))}%;"></div>
                </div>
              </div>
            </td>
            <td class="threshold-cell">${item.reorderThreshold} ${escapeHtml(item.unit)}</td>
            <td>
              <div class="expiry-cell">
                <span class="expiry-date">${escapeHtml(formatDisplayDate(item.expiryDate))}</span>
                <span class="expiry-rel ${rel.cls}">${escapeHtml(rel.text)}</span>
              </div>
            </td>
            <td>${renderStatusBadges(item)}</td>
            <td>
              <div class="row-actions">
                <button class="action-edit-pill" type="button" data-action="edit" data-id="${escapeHtml(item.id)}" aria-label="Edit ${escapeHtml(item.name)}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>
                  </svg>
                  Edit
                </button>
                <button class="icon-btn danger" type="button" data-action="delete" data-id="${escapeHtml(item.id)}" title="Delete item" aria-label="Delete ${escapeHtml(item.name)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    // Mobile Card Stack
    el.inventoryMobileCards.innerHTML = items
      .map((item) => {
        const { days, expiryStatus, stockStatus } = getItemStatus(item);
        const rel = formatRelativeExpiry(days);
        const cardClass = expiryStatus === "EXPIRED" ? "card-expired" : "";
        const qtyClass =
          stockStatus === "OUT_OF_STOCK"
            ? "is-oos"
            : stockStatus === "LOW_STOCK"
            ? "is-low"
            : "";

        return `
          <article class="item-card ${cardClass}">
            <div class="item-card-top">
              <div>
                <button class="item-name-btn" type="button" data-action="inspect" data-id="${escapeHtml(item.id)}">${escapeHtml(item.name)}</button>
                <div style="margin-top:5px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="category-chip" data-category="${escapeHtml(item.category)}">${escapeHtml(item.category)}</span>
                  <button class="batch-copy-btn" type="button" data-action="copy-batch" data-batch="${escapeHtml(item.batchCode)}">${escapeHtml(item.batchCode)}</button>
                </div>
              </div>
            </div>
            ${renderStatusBadges(item)}
            <div class="item-card-grid">
              <div>
                <div class="card-meta-label">Reorder Threshold</div>
                <div class="tabular" style="font-weight:600;">${item.reorderThreshold} ${escapeHtml(item.unit)}</div>
              </div>
              <div>
                <div class="card-meta-label">Expiry Date</div>
                <div class="tabular" style="font-weight:600;">${escapeHtml(formatDisplayDate(item.expiryDate))}</div>
                <div class="expiry-rel ${rel.cls}">${escapeHtml(rel.text)}</div>
              </div>
            </div>
            <div class="item-card-bottom">
              <div class="qty-stepper">
                <button class="qty-btn" type="button" data-action="dec" data-id="${escapeHtml(item.id)}" ${item.quantity <= 0 || expiryStatus === "EXPIRED" ? "disabled" : ""} title="${expiryStatus === "EXPIRED" ? "Cannot issue expired batch" : "Decrease quantity"}" aria-label="${expiryStatus === "EXPIRED" ? "Cannot issue expired batch" : "Decrease quantity"}">&minus;</button>
                <span class="qty-val ${qtyClass}">${item.quantity}</span>
                <button class="qty-btn" type="button" data-action="inc" data-id="${escapeHtml(item.id)}" aria-label="Increase quantity">+</button>
              </div>
              <div class="row-actions">
                <button class="btn btn-secondary btn-xs" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">Edit</button>
                <button class="btn btn-danger-outline btn-xs" type="button" data-action="delete" data-id="${escapeHtml(item.id)}">Delete</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function adjustStockInline(id, delta) {
    const item = state.inventory.find((entry) => entry.id === id);
    if (!item) return;

    // Enforce expired-batch issuing block in logic, not just UI
    if (delta < 0 && isExpiredBatch(item)) {
      showToast(
        `Blocked: cannot issue expired batch ${item.batchCode} (${item.name}, exp ${formatDisplayDate(item.expiryDate)}).`,
        "error"
      );
      return;
    }

    const nextQty = item.quantity + delta;
    if (nextQty < 0) return;

    item.quantity = nextQty;
    saveInventory();

    addLogEntry({
      action: delta > 0 ? "RESTOCKED" : "USED",
      itemName: item.name,
      batchCode: item.batchCode,
      qtyChange: delta > 0 ? `+${delta}` : `${delta}`,
      note:
        nextQty === 0
          ? "Inline adjustment (item is now out of stock)"
          : `Inline adjustment (new balance: ${nextQty} ${item.unit})`,
    });

    renderAll();
    if (state.drawerItemId === id) renderDrawer(id);

    // Undo reverses ONLY this delta (never restores an old total or erases later changes)
    let undone = false;
    const undoFn = () => {
      if (undone) return;
      const target = state.inventory.find((e) => e.id === id);
      if (!target) {
        showToast(`Cannot undo: "${item.name}" is no longer in inventory.`, "warning");
        return;
      }

      const reverseDelta = -delta;
      const revertedQty = target.quantity + reverseDelta;
      if (revertedQty < 0) {
        showToast(
          `Cannot undo: reversing ${delta > 0 ? "+" + delta : delta} on ${target.batchCode} would drop stock below 0.`,
          "warning"
        );
        return;
      }

      undone = true;
      target.quantity = revertedQty;
      saveInventory();

      addLogEntry({
        action: reverseDelta > 0 ? "RESTOCKED" : "USED",
        itemName: target.name,
        batchCode: target.batchCode,
        qtyChange: reverseDelta > 0 ? `+${reverseDelta}` : `${reverseDelta}`,
        note: `Undo of prior ${delta > 0 ? "+" + delta : delta} adjustment (new balance: ${revertedQty} ${target.unit})`,
      });

      renderAll();
      if (state.drawerItemId === id) renderDrawer(id);
      showToast(
        `Reversed ${delta > 0 ? "+" + delta : delta} on ${target.name} (${revertedQty} ${target.unit}).`,
        "info"
      );
    };

    if (delta > 0) {
      showToast(`Added +${delta} to ${item.name} (${nextQty} ${item.unit})`, "success", { undo: undoFn });
    } else if (nextQty === 0) {
      showToast(`${item.name} is now Out of Stock.`, "warning", { undo: undoFn });
    } else {
      showToast(`Used ${Math.abs(delta)} of ${item.name} (${nextQty} ${item.unit} left)`, "info", { undo: undoFn });
    }
  }

  function clearCatalogFilters() {
    state.filters = {
      search: "",
      category: "ALL",
      stock: "ALL",
      expiry: "ALL",
      sort: "FEFO",
    };
    el.searchInput.value = "";
    el.filterCategory.value = "ALL";
    el.filterStock.value = "ALL";
    el.filterExpiry.value = "ALL";
    el.sortSelect.value = "FEFO";
    renderCatalog();
  }

  /* --------------------------------------------------------------------------
     View 2: Add / Update Stock Entry (Validated Form)
     -------------------------------------------------------------------------- */
  function setFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const errEl = document.getElementById(`err-${fieldId}`);
    if (!input || !errEl) return;
    if (message) {
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
      errEl.textContent = message;
      errEl.classList.add("visible");
    } else {
      input.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
      errEl.textContent = "";
      errEl.classList.remove("visible");
    }
  }

  function clearAllFormErrors() {
    ["itemName", "itemCategory", "batchCode", "itemQty", "itemUnit", "itemThreshold", "itemExpiry"].forEach(
      (id) => setFieldError(id, "")
    );
    el.formSummaryError.classList.remove("visible");
  }

  function validateFormData() {
    const errors = {};
    const name = el.itemName.value.trim();
    const category = el.itemCategory.value.trim();
    const batchCode = el.batchCode.value.trim().toUpperCase();
    const qtyRaw = el.itemQty.value.trim();
    const unit = el.itemUnit.value.trim();
    const thresholdRaw = el.itemThreshold.value.trim();
    const expiryDate = el.itemExpiry.value.trim();

    if (!name) {
      errors.itemName = "Item Name is required.";
    } else if (name.length < 2) {
      errors.itemName = "Item Name must be at least 2 characters.";
    }

    if (!category || !CATEGORIES.includes(category)) {
      errors.itemCategory = "Please select a valid category.";
    }

    if (!batchCode) {
      errors.batchCode = "Batch Code is required.";
    } else if (!/^[A-Z0-9][A-Z0-9\-_/]{2,31}$/.test(batchCode)) {
      errors.batchCode = "Use 3–32 characters: letters, numbers, hyphens, underscores, or /.";
    } else {
      const duplicate = state.inventory.find(
        (item) =>
          item.batchCode.trim().toUpperCase() === batchCode &&
          item.id !== state.editingId
      );
      if (duplicate) {
        errors.batchCode = `Duplicate Batch Code — "${batchCode}" is already assigned to "${duplicate.name}".`;
      }
    }

    let quantity = NaN;
    if (qtyRaw === "") {
      errors.itemQty = "Quantity is required.";
    } else if (!/^-?\d+$/.test(qtyRaw)) {
      errors.itemQty = "Quantity must be a whole number.";
    } else {
      quantity = Number(qtyRaw);
      if (!Number.isSafeInteger(quantity) || quantity < 0) {
        errors.itemQty = "Quantity must be 0 or greater.";
      }
    }

    if (!unit || !UNITS.includes(unit)) {
      errors.itemUnit = "Please select a unit.";
    }

    let reorderThreshold = NaN;
    if (thresholdRaw === "") {
      errors.itemThreshold = "Reorder Threshold is required.";
    } else if (!/^-?\d+$/.test(thresholdRaw)) {
      errors.itemThreshold = "Reorder Threshold must be a whole number.";
    } else {
      reorderThreshold = Number(thresholdRaw);
      if (!Number.isSafeInteger(reorderThreshold) || reorderThreshold < 1) {
        errors.itemThreshold = "Reorder Threshold must be at least 1.";
      }
    }

    if (!expiryDate) {
      errors.itemExpiry = el.itemExpiry.validity?.badInput
        ? "Please enter a valid calendar date (YYYY-MM-DD)."
        : "Expiry Date is required.";
    } else if (!parseISODate(expiryDate)) {
      errors.itemExpiry = "Please enter a valid calendar date (YYYY-MM-DD).";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      values: {
        name,
        category,
        batchCode,
        quantity,
        unit,
        reorderThreshold,
        expiryDate,
      },
    };
  }

  function updateLivePreview() {
    const name = el.itemName.value.trim();
    const category = el.itemCategory.value.trim();
    const batch = el.batchCode.value.trim().toUpperCase();
    const qtyRaw = el.itemQty.value.trim();
    const unit = el.itemUnit.value.trim();
    const thresholdRaw = el.itemThreshold.value.trim();
    const expiry = el.itemExpiry.value.trim();

    el.previewName.textContent = name || "New Consumable Item";
    el.previewCategory.textContent = category || "—";
    el.previewBatch.textContent = batch || "—";
    el.previewQty.textContent = qtyRaw !== "" ? `${qtyRaw}${unit ? " " + unit : ""}` : "—";
    el.previewThreshold.textContent =
      thresholdRaw !== "" ? `${thresholdRaw}${unit ? " " + unit : ""}` : "—";
    el.previewExpiry.textContent = parseISODate(expiry) ? formatDisplayDate(expiry) : "—";

    const hasQty = qtyRaw !== "" && /^-?\d+$/.test(qtyRaw) && Number(qtyRaw) >= 0;
    const hasThresh =
      thresholdRaw !== "" && /^-?\d+$/.test(thresholdRaw) && Number(thresholdRaw) >= 1;
    const hasDate = Boolean(parseISODate(expiry));

    if (!hasQty || !hasThresh || !hasDate) {
      el.previewBadges.innerHTML = `<span class="badge badge-healthy" style="background:var(--bg-hover); color:var(--text-muted); border-color:var(--border-color);">Complete qty, threshold &amp; date to preview status</span>`;
      return;
    }

    el.previewBadges.innerHTML = renderStatusBadges({
      quantity: Number(qtyRaw),
      reorderThreshold: Number(thresholdRaw),
      expiryDate: expiry,
    });
  }

  function resetEntryForm(exitEditMode = true) {
    el.stockForm.reset();
    clearAllFormErrors();

    if (exitEditMode) {
      state.editingId = null;
      el.editingBanner.classList.remove("visible");
      el.formHeading.textContent = "Add New Stock Entry";
      el.saveEntryLabel.textContent = "Save Stock Entry";
    }
    updateLivePreview();
  }

  function startEditItem(id) {
    const item = state.inventory.find((entry) => entry.id === id);
    if (!item) return;

    state.editingId = item.id;
    clearAllFormErrors();

    el.itemName.value = item.name;
    el.itemCategory.value = item.category;
    el.batchCode.value = item.batchCode;
    el.itemQty.value = String(item.quantity);
    el.itemUnit.value = item.unit;
    el.itemThreshold.value = String(item.reorderThreshold);
    el.itemExpiry.value = item.expiryDate;

    el.editingItemLabel.textContent = `${item.name} (${item.batchCode})`;
    el.editingBanner.classList.add("visible");
    el.formHeading.textContent = "Update Stock Entry";
    el.saveEntryLabel.textContent = "Update Stock Entry";

    updateLivePreview();
    setActiveView("entry", { preserveForm: true });
    el.itemName.focus();
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    clearAllFormErrors();

    const { isValid, errors, values } = validateFormData();

    if (!isValid) {
      Object.entries(errors).forEach(([field, msg]) => setFieldError(field, msg));
      const count = Object.keys(errors).length;
      el.formSummaryErrorText.textContent =
        count === 1
          ? "Please fix the highlighted validation error before saving."
          : `Please fix the ${count} highlighted validation errors before saving.`;
      el.formSummaryError.classList.add("visible");

      const firstErrorField = Object.keys(errors)[0];
      const target = document.getElementById(firstErrorField);
      if (target) target.focus();
      return;
    }

    // Auto-normalize batch code in input
    el.batchCode.value = values.batchCode;

    if (state.editingId) {
      const idx = state.inventory.findIndex((item) => item.id === state.editingId);
      if (idx === -1) {
        resetEntryForm(true);
        showToast("Item no longer exists. Switched to new entry mode.", "warning");
        return;
      }

      const prev = state.inventory[idx];
      const qtyDiff = values.quantity - prev.quantity;
      const changes = [];
      if (prev.name !== values.name) changes.push("name");
      if (prev.category !== values.category) changes.push("category");
      if (prev.batchCode !== values.batchCode) changes.push(`batch ${prev.batchCode}→${values.batchCode}`);
      if (prev.unit !== values.unit) changes.push(`unit ${prev.unit}→${values.unit}`);
      if (prev.reorderThreshold !== values.reorderThreshold) {
        changes.push(`threshold ${prev.reorderThreshold}→${values.reorderThreshold}`);
      }
      if (prev.expiryDate !== values.expiryDate) {
        changes.push(`expiry ${prev.expiryDate}→${values.expiryDate}`);
      }

      state.inventory[idx] = {
        ...prev,
        ...values,
      };
      saveInventory();

      addLogEntry({
        action: "UPDATED",
        itemName: values.name,
        batchCode: values.batchCode,
        qtyChange: qtyDiff > 0 ? `+${qtyDiff}` : `${qtyDiff}`,
        note:
          changes.length > 0
            ? `Updated: ${changes.join(", ")}`
            : qtyDiff !== 0
            ? `Stock changed from ${prev.quantity} to ${values.quantity} ${values.unit}`
            : "Record reviewed and saved",
      });

      resetEntryForm(true);
      renderAll();
      showToast(`Updated "${values.name}" (${values.batchCode}) successfully.`, "success");
      setActiveView("catalog");
    } else {
      const newItem = {
        id: generateId("item"),
        ...values,
      };
      state.inventory.push(newItem);
      saveInventory();

      addLogEntry({
        action: "ADDED",
        itemName: newItem.name,
        batchCode: newItem.batchCode,
        qtyChange: `+${newItem.quantity}`,
        note: `New ${newItem.category} entry (${newItem.unit}, exp ${formatDisplayDate(newItem.expiryDate)})`,
      });

      resetEntryForm(true);
      renderAll();
      showToast(`Added "${newItem.name}" (${newItem.batchCode}) to inventory.`, "success");
      setActiveView("catalog");
    }
  }

  /* --------------------------------------------------------------------------
     View 3: Low-Stock & Expiry Alerts Rendering
     -------------------------------------------------------------------------- */
  function renderAlerts() {
    renderKPIsAndNavBadges();
    const s = computeStats();

    el.alertSummaryTotal.textContent = s.alertUnion;
    el.alertSummaryRestock.textContent = s.lowOrOos;
    el.alertSummaryRestockSub.textContent =
      s.outOfStock > 0
        ? `${s.outOfStock} out of stock · ${s.lowOrOos - s.outOfStock} low stock`
        : "All low-stock items still have reserve units";
    el.alertSummaryExpiry.textContent = s.expiryTotal;
    el.alertSummaryExpirySub.textContent = `${s.expired} expired · ${s.expiringSoon} expiring within 30 days`;

    // Panel A: Restock Priority List
    const restockItems = state.inventory
      .filter((item) => item.quantity <= item.reorderThreshold)
      .sort((a, b) => {
        if (a.quantity === 0 && b.quantity !== 0) return -1;
        if (b.quantity === 0 && a.quantity !== 0) return 1;
        const ratioA = a.quantity / Math.max(1, a.reorderThreshold);
        const ratioB = b.quantity / Math.max(1, b.reorderThreshold);
        if (ratioA !== ratioB) return ratioA - ratioB;
        return a.name.localeCompare(b.name);
      });

    el.restockBadgeCount.textContent = restockItems.length;

    if (restockItems.length === 0) {
      el.restockList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon" style="background:var(--healthy-bg); color:var(--healthy-text);">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h3>All stock levels healthy</h3>
          <p>No inventory items are currently at or below their reorder threshold.</p>
        </div>
      `;
    } else {
      el.restockList.innerHTML = restockItems
        .map((item) => {
          const isOos = item.quantity === 0;
          const pct = Math.min(100, Math.round((item.quantity / Math.max(1, item.reorderThreshold)) * 100));
          const shortfall = Math.max(0, item.reorderThreshold - item.quantity);

          return `
            <div class="alert-row ${isOos ? "oos" : "low"}">
              <div class="alert-info">
                <div class="alert-title-line">
                  <span class="alert-item-name">${escapeHtml(item.name)}</span>
                  <span class="badge ${isOos ? "badge-oos" : "badge-low"}">
                    <span class="badge-dot"></span>${isOos ? "Out of Stock" : "Low Stock"}
                  </span>
                </div>
                <div class="alert-meta">
                  <span class="batch-code" style="font-size:11px; padding:2px 6px;">${escapeHtml(item.batchCode)}</span>
                  <span class="tabular"><strong>${item.quantity}</strong> / ${item.reorderThreshold} ${escapeHtml(item.unit)}</span>
                  <span>${shortfall > 0 ? `Need +${shortfall} to meet threshold` : "At threshold"}</span>
                </div>
                <div class="stock-meter" aria-hidden="true">
                  <div class="stock-meter-fill ${isOos ? "oos" : "low"}" style="width: ${pct}%;"></div>
                </div>
              </div>
              <div class="alert-actions">
                <button class="btn ${isOos ? "btn-primary" : "btn-amber-soft"} btn-sm" type="button" data-action="restock" data-id="${escapeHtml(item.id)}">
                  + Restock
                </button>
              </div>
            </div>
          `;
        })
        .join("");
    }

    // Panel B: Expiry Watchlist (FEFO)
    const expiryItems = state.inventory
      .filter((item) => {
        const days = getDaysUntilExpiry(item.expiryDate);
        return days === null || days <= 30;
      })
      .sort((a, b) => {
        const da = getDaysUntilExpiry(a.expiryDate) ?? -99999;
        const db = getDaysUntilExpiry(b.expiryDate) ?? -99999;
        return da - db;
      });

    el.expiryBadgeCount.textContent = expiryItems.length;
    const expiredOnlyCount = expiryItems.filter((i) => {
      const d = getDaysUntilExpiry(i.expiryDate);
      return d === null || d < 0;
    }).length;
    el.clearAllExpiredBtn.style.display = expiredOnlyCount > 1 ? "inline-flex" : "none";
    el.clearAllExpiredBtn.textContent = `Remove All Expired (${expiredOnlyCount})`;

    if (expiryItems.length === 0) {
      el.expiryList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon" style="background:var(--healthy-bg); color:var(--healthy-text);">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h3>No urgent expiry alerts</h3>
          <p>Every active batch has more than 30 days of remaining shelf life.</p>
        </div>
      `;
    } else {
      el.expiryList.innerHTML = expiryItems
        .map((item) => {
          const days = getDaysUntilExpiry(item.expiryDate);
          const isExpired = days === null || days < 0;
          const rel = formatRelativeExpiry(days);

          return `
            <div class="alert-row ${isExpired ? "critical" : "warning"}">
              <div class="alert-info">
                <div class="alert-title-line">
                  <span class="alert-item-name">${escapeHtml(item.name)}</span>
                  <span class="badge ${isExpired ? "badge-expired" : "badge-expiring"}">
                    <span class="badge-dot"></span>${isExpired ? "Expired" : "Expiring Soon"}
                  </span>
                </div>
                <div class="alert-meta">
                  <span class="batch-code" style="font-size:11px; padding:2px 6px;">${escapeHtml(item.batchCode)}</span>
                  <span class="tabular">Qty: <strong>${item.quantity} ${escapeHtml(item.unit)}</strong></span>
                  <span class="tabular">Exp: <strong>${escapeHtml(formatDisplayDate(item.expiryDate))}</strong></span>
                  <span class="expiry-rel ${rel.cls}">${escapeHtml(rel.text)}</span>
                </div>
              </div>
              <div class="alert-actions">
                ${
                  isExpired
                    ? `<button class="btn btn-danger-outline btn-sm" type="button" data-action="remove-expired" data-id="${escapeHtml(item.id)}">Remove Expired Batch</button>`
                    : `<button class="btn btn-secondary btn-sm" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">Inspect</button>`
                }
              </div>
            </div>
          `;
        })
        .join("");
    }
  }

  /* --------------------------------------------------------------------------
     View 4: Transaction Log Rendering
     -------------------------------------------------------------------------- */
  function actionBadgeClass(action) {
    switch (action) {
      case "ADDED":
        return "badge-action-added";
      case "RESTOCKED":
        return "badge-action-restocked";
      case "USED":
        return "badge-action-used";
      case "UPDATED":
        return "badge-action-updated";
      case "DELETED":
        return "badge-action-deleted";
      case "REMOVED_EXPIRED":
        return "badge-action-removed";
      default:
        return "";
    }
  }

  function deltaClass(qtyChange) {
    const str = String(qtyChange ?? "").trim();
    if (str.startsWith("+") && str !== "+0") return "pos";
    if (str.startsWith("-") && str !== "-0") return "neg";
    return "neutral";
  }

  function renderLogs() {
    renderKPIsAndNavBadges();
    const q = state.logFilter.search.trim().toLowerCase();
    const actionFilter = state.logFilter.action;

    const filtered = state.logs.filter((entry) => {
      if (actionFilter !== "ALL" && entry.action !== actionFilter) return false;
      if (q) {
        const matchName = entry.itemName.toLowerCase().includes(q);
        const matchBatch = entry.batchCode.toLowerCase().includes(q);
        const matchNote = (entry.note || "").toLowerCase().includes(q);
        if (!matchName && !matchBatch && !matchNote) return false;
      }
      return true;
    });

    el.logResultsCount.textContent =
      filtered.length === state.logs.length
        ? `Showing ${filtered.length} transaction${filtered.length === 1 ? "" : "s"}`
        : `Showing ${filtered.length} of ${state.logs.length} transactions`;

    if (filtered.length === 0) {
      el.logTableBody.innerHTML = "";
      el.logMobileCards.innerHTML = "";
      el.logEmptyState.style.display = "flex";
      return;
    }

    el.logEmptyState.style.display = "none";

    el.logTableBody.innerHTML = filtered
      .map(
        (entry) => `
          <tr>
            <td class="log-time">${escapeHtml(formatTimestamp(entry.timestamp))}</td>
            <td><span class="badge ${actionBadgeClass(entry.action)}">${escapeHtml(entry.action)}</span></td>
            <td><span class="item-name">${escapeHtml(entry.itemName)}</span></td>
            <td><span class="batch-code">${escapeHtml(entry.batchCode)}</span></td>
            <td><span class="log-delta ${deltaClass(entry.qtyChange)}">${escapeHtml(entry.qtyChange)}</span></td>
            <td><span class="log-note">${escapeHtml(entry.note || "—")}</span></td>
          </tr>
        `
      )
      .join("");

    el.logMobileCards.innerHTML = filtered
      .map(
        (entry) => `
          <article class="item-card">
            <div class="item-card-top">
              <div>
                <div class="item-name">${escapeHtml(entry.itemName)}</div>
                <div class="log-time" style="margin-top:2px;">${escapeHtml(formatTimestamp(entry.timestamp))}</div>
              </div>
              <span class="log-delta ${deltaClass(entry.qtyChange)}" style="font-size:14px;">${escapeHtml(entry.qtyChange)}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="badge ${actionBadgeClass(entry.action)}">${escapeHtml(entry.action)}</span>
              <span class="batch-code">${escapeHtml(entry.batchCode)}</span>
            </div>
            ${entry.note ? `<div class="log-note">${escapeHtml(entry.note)}</div>` : ""}
          </article>
        `
      )
      .join("");
  }

  /* --------------------------------------------------------------------------
     Modals: Restock & Confirmation
     -------------------------------------------------------------------------- */
  function openModal(modalEl) {
    modalEl.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalEl) {
    modalEl.classList.remove("open");
    if (!el.itemDrawer.classList.contains("open")) {
      document.body.style.overflow = "";
    }
    if (modalEl === el.restockModal) state.restockTargetId = null;
    if (modalEl === el.confirmModal) state.confirmCallback = null;
  }

  function openRestockModal(id) {
    const item = state.inventory.find((entry) => entry.id === id);
    if (!item) return;

    state.restockTargetId = id;
    const suggested = Math.max(10, item.reorderThreshold * 2 - item.quantity);

    el.restockItemName.textContent = item.name;
    el.restockItemMeta.textContent = `Batch ${item.batchCode} · Current: ${item.quantity} ${item.unit} · Threshold: ${item.reorderThreshold} ${item.unit}`;
    el.restockAmount.value = String(suggested);
    el.restockAmount.classList.remove("is-invalid");
    el.restockAmountErr.classList.remove("visible");
    el.restockAmountErr.textContent = "";
    updateRestockPreview();

    openModal(el.restockModal);
    setTimeout(() => el.restockAmount.focus(), 60);
  }

  function updateRestockPreview() {
    const item = state.inventory.find((entry) => entry.id === state.restockTargetId);
    if (!item) return;
    const amt = Number(el.restockAmount.value);
    if (!Number.isInteger(amt) || amt <= 0) {
      el.restockResultPreview.textContent = "";
      return;
    }
    const newQty = item.quantity + amt;
    el.restockResultPreview.textContent = `New stock level: ${newQty} ${item.unit}${newQty > item.reorderThreshold ? " (Healthy)" : " (Still below threshold)"}`;
  }

  function handleRestockSubmit(event) {
    event.preventDefault();
    const item = state.inventory.find((entry) => entry.id === state.restockTargetId);
    if (!item) return;

    const raw = el.restockAmount.value.trim();
    const amt = Number(raw);
    if (!raw || !/^\d+$/.test(raw) || amt < 1) {
      el.restockAmount.classList.add("is-invalid");
      el.restockAmountErr.textContent = "Enter a whole number of 1 or more.";
      el.restockAmountErr.classList.add("visible");
      el.restockAmount.focus();
      return;
    }

    item.quantity += amt;
    saveInventory();

    addLogEntry({
      action: "RESTOCKED",
      itemName: item.name,
      batchCode: item.batchCode,
      qtyChange: `+${amt}`,
      note: `Quick restock from Alerts (new balance: ${item.quantity} ${item.unit})`,
    });

    closeModal(el.restockModal);
    renderAll();
    if (state.drawerItemId === item.id) renderDrawer(item.id);
    showToast(`Restocked +${amt} ${item.unit} of ${item.name}.`, "success");
  }

  function openConfirmModal({ title, message, confirmLabel = "Confirm", buttonClass = "btn-danger", onConfirm }) {
    el.confirmModalTitle.textContent = title;
    el.confirmModalMessage.textContent = message;
    el.confirmModalActionBtn.textContent = confirmLabel;
    el.confirmModalActionBtn.className = `btn ${buttonClass}`;
    state.confirmCallback = onConfirm;
    openModal(el.confirmModal);
    setTimeout(() => el.confirmModalActionBtn.focus(), 60);
  }

  function confirmDeleteItem(id, forceExpired = false) {
    const item = state.inventory.find((entry) => entry.id === id);
    if (!item) return;

    const { expiryStatus } = getItemStatus(item);
    const isExpired = forceExpired || expiryStatus === "EXPIRED";

    openConfirmModal({
      title: isExpired ? "Remove Expired Batch" : "Delete Inventory Entry",
      message: isExpired
        ? `Remove expired batch "${item.batchCode}" of ${item.name} (${item.quantity} ${item.unit})? This will be permanently logged as REMOVED_EXPIRED.`
        : `Delete "${item.name}" (batch ${item.batchCode}, ${item.quantity} ${item.unit}) from the inventory catalog?`,
      confirmLabel: isExpired ? "Remove Expired Batch" : "Delete Entry",
      buttonClass: "btn-danger",
      onConfirm: () => {
        const snapshot = { ...item };
        const snapshotIdx = state.inventory.findIndex((entry) => entry.id === id);
        state.inventory = state.inventory.filter((entry) => entry.id !== id);
        if (state.editingId === id) {
          resetEntryForm(true);
        }
        if (state.drawerItemId === id) {
          closeItemDrawer();
        }
        saveInventory();

        addLogEntry({
          action: isExpired ? "REMOVED_EXPIRED" : "DELETED",
          itemName: item.name,
          batchCode: item.batchCode,
          qtyChange: item.quantity > 0 ? `-${item.quantity}` : "0",
          note: isExpired
            ? `Expired batch removed (exp ${formatDisplayDate(item.expiryDate)})`
            : "Entry deleted from inventory catalog",
        });

        renderAll();
        let undone = false;
        showToast(
          isExpired
            ? `Removed expired batch ${item.batchCode} (${item.name}).`
            : `Deleted "${item.name}" from inventory.`,
          "warning",
          {
            undo: () => {
              if (undone) return;
              const conflict = state.inventory.find(
                (e) =>
                  e.id === snapshot.id ||
                  e.batchCode.trim().toUpperCase() === snapshot.batchCode.trim().toUpperCase()
              );
              if (conflict) {
                showToast(
                  `Cannot undo delete: batch code "${snapshot.batchCode}" is now in use.`,
                  "warning"
                );
                return;
              }
              undone = true;
              state.inventory.splice(Math.min(Math.max(0, snapshotIdx), state.inventory.length), 0, snapshot);
              saveInventory();
              addLogEntry({
                action: "ADDED",
                itemName: snapshot.name,
                batchCode: snapshot.batchCode,
                qtyChange: `+${snapshot.quantity}`,
                note: "Restored deleted entry via Undo",
              });
              renderAll();
              showToast(`Restored "${snapshot.name}" (${snapshot.batchCode}).`, "success");
            },
          }
        );
      },
    });
  }

  function confirmResetDemo() {
    openConfirmModal({
      title: "Reset Demo Dataset",
      message:
        "Restore the initial 15 fictional hospital consumable items and sample transaction history? Any custom changes saved in localStorage will be replaced.",
      confirmLabel: "Reset Demo Data",
      buttonClass: "btn-primary",
      onConfirm: () => {
        state.inventory = createSeedInventory();
        state.logs = createSeedLogs();
        resetEntryForm(true);
        clearCatalogFilters();
        saveAll();
        renderAll();
        showToast("Demo dataset restored (15 items seeded).", "info");
      },
    });
  }

  /* --------------------------------------------------------------------------
     CSV Export
     -------------------------------------------------------------------------- */
  function exportInventoryCsv() {
    const headers = [
      "Item Name",
      "Category",
      "Batch Code",
      "Quantity",
      "Unit",
      "Reorder Threshold",
      "Expiry Date",
      "Stock Status",
      "Expiry Status",
    ];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = state.inventory.map((item) => {
      const { stockStatus, expiryStatus } = getItemStatus(item);
      return [
        item.name,
        item.category,
        item.batchCode,
        item.quantity,
        item.unit,
        item.reorderThreshold,
        item.expiryDate,
        stockStatus,
        expiryStatus,
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csv = "\uFEFF" + [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `medstock-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast(`Exported ${state.inventory.length} inventory records to CSV.`, "success");
  }

  function exportLogsCsv() {
    const headers = ["Timestamp", "Action", "Item Name", "Batch Code", "Quantity Change", "Details"];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = state.logs.map((entry) =>
      [
        formatTimestamp(entry.timestamp),
        entry.action,
        entry.itemName,
        entry.batchCode,
        entry.qtyChange,
        entry.note || "",
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `medstock-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${state.logs.length} audit log records to CSV.`, "success");
  }

  function copyBatchCode(batchCode) {
    const done = () => showToast(`Copied batch code "${batchCode}"`, "info");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(batchCode).then(done).catch(() => {
        fallbackCopy(batchCode);
        done();
      });
    } else {
      fallbackCopy(batchCode);
      done();
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch { /* ignore */ }
    ta.remove();
  }

  function confirmClearAllExpired() {
    const expiredItems = state.inventory.filter((item) => {
      const d = getDaysUntilExpiry(item.expiryDate);
      return d === null || d < 0;
    });
    if (expiredItems.length === 0) return;

    openConfirmModal({
      title: `Remove All ${expiredItems.length} Expired Batches`,
      message: `This will permanently quarantine and remove all ${expiredItems.length} expired batches from active stock and log each one as REMOVED_EXPIRED in the audit trail.`,
      confirmLabel: `Remove ${expiredItems.length} Batches`,
      buttonClass: "btn-danger",
      onConfirm: () => {
        const expiredIds = new Set(expiredItems.map((i) => i.id));
        state.inventory = state.inventory.filter((i) => !expiredIds.has(i.id));
        if (state.drawerItemId && expiredIds.has(state.drawerItemId)) {
          closeItemDrawer();
        }
        saveInventory();
        expiredItems.forEach((item) => {
          addLogEntry({
            action: "REMOVED_EXPIRED",
            itemName: item.name,
            batchCode: item.batchCode,
            qtyChange: item.quantity > 0 ? `-${item.quantity}` : "0",
            note: `Bulk expired quarantine (exp ${formatDisplayDate(item.expiryDate)})`,
          });
        });
        renderAll();
        showToast(`Cleared ${expiredItems.length} expired batches and updated audit log.`, "warning");
      },
    });
  }

  /* --------------------------------------------------------------------------
     Item 360° Slide-Over Inspector Drawer
     -------------------------------------------------------------------------- */
  function openItemDrawer(id) {
    const item = state.inventory.find((entry) => entry.id === id);
    if (!item) return;
    state.drawerItemId = id;
    renderDrawer(id);
    el.drawerBackdrop.classList.add("open");
    el.itemDrawer.classList.add("open");
    el.itemDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => el.drawerCloseBtn.focus(), 60);
  }

  function closeItemDrawer() {
    state.drawerItemId = null;
    el.drawerBackdrop.classList.remove("open");
    el.itemDrawer.classList.remove("open");
    el.itemDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function renderDrawer(id) {
    const item = state.inventory.find((entry) => entry.id === id);
    if (!item) {
      closeItemDrawer();
      return;
    }

    const { days, expiryStatus, stockStatus } = getItemStatus(item);
    const rel = formatRelativeExpiry(days);
    const parLevel = item.reorderThreshold * 2;
    const pct = Math.min(100, Math.round((item.quantity / Math.max(1, parLevel)) * 100));
    const gaugeColor =
      stockStatus === "OUT_OF_STOCK"
        ? "#7f1d1d"
        : stockStatus === "LOW_STOCK"
        ? "#d97706"
        : "#0f766e";

    el.drawerItemName.textContent = item.name;

    const batchLogs = state.logs.filter(
      (l) => l.batchCode.trim().toUpperCase() === item.batchCode.trim().toUpperCase()
    );

    el.drawerBody.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="category-chip" data-category="${escapeHtml(item.category)}">${escapeHtml(item.category)}</span>
        <button class="batch-copy-btn" type="button" data-action="copy-batch" data-batch="${escapeHtml(item.batchCode)}">
          <span>${escapeHtml(item.batchCode)}</span>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
      </div>

      ${renderStatusBadges(item)}

      <div class="drawer-gauge-card">
        <div class="drawer-gauge-top">
          <div>
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-muted); letter-spacing:0.05em;">On Hand</div>
            <div class="drawer-gauge-qty">${item.quantity} <span style="font-size:14px; font-weight:600; color:var(--text-muted);">${escapeHtml(item.unit)}</span></div>
          </div>
          <div style="text-align:right; font-size:12px; color:var(--text-secondary);">
            <div>Min: <strong>${item.reorderThreshold}</strong></div>
            <div>Target Par: <strong>${parLevel}</strong></div>
          </div>
        </div>
        <div class="drawer-gauge-track">
          <div class="drawer-gauge-fill" style="width:${pct}%; background:${gaugeColor};"></div>
        </div>
        <div style="display:flex; gap:8px; margin-top:4px;">
          <button class="btn btn-secondary btn-sm" style="flex:1;" type="button" data-action="dec" data-id="${escapeHtml(item.id)}" ${item.quantity <= 0 || expiryStatus === "EXPIRED" ? "disabled" : ""} title="${expiryStatus === "EXPIRED" ? "Cannot issue expired batch" : "Use 1 unit"}">&minus; Use 1</button>
          <button class="btn btn-teal-soft btn-sm" style="flex:1;" type="button" data-action="inc" data-id="${escapeHtml(item.id)}">+ Add 1</button>
          <button class="btn btn-primary btn-sm" style="flex:1;" type="button" data-action="restock" data-id="${escapeHtml(item.id)}">Restock</button>
        </div>
      </div>

      <div class="drawer-meta-grid">
        <div class="drawer-meta-box">
          <div class="drawer-meta-label">Expiry Date</div>
          <div class="drawer-meta-value tabular">${escapeHtml(formatDisplayDate(item.expiryDate))}</div>
          <div class="expiry-rel ${rel.cls}" style="margin-top:2px;">${escapeHtml(rel.text)}</div>
        </div>
        <div class="drawer-meta-box">
          <div class="drawer-meta-label">Unit Type</div>
          <div class="drawer-meta-value">${escapeHtml(item.unit)}</div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">Standard clinical pack</div>
        </div>
      </div>

      <div>
        <div class="drawer-section-title">Batch Audit Timeline (${batchLogs.length})</div>
        ${
          batchLogs.length === 0
            ? `<div style="font-size:12.5px; color:var(--text-muted); padding:12px; border:1px dashed var(--border-strong); border-radius:8px; text-align:center;">No transactions logged yet for batch ${escapeHtml(item.batchCode)}.</div>`
            : `<div class="drawer-timeline">
                ${batchLogs
                  .slice(0, 8)
                  .map(
                    (l) => `
                  <div class="timeline-item">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                      <span class="badge ${actionBadgeClass(l.action)}" style="font-size:10.5px; padding:2px 7px;">${escapeHtml(l.action)}</span>
                      <span class="log-delta ${deltaClass(l.qtyChange)}" style="font-size:12px;">${escapeHtml(l.qtyChange)}</span>
                    </div>
                    <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px;">${escapeHtml(formatTimestamp(l.timestamp))}</div>
                    ${l.note ? `<div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">${escapeHtml(l.note)}</div>` : ""}
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </div>
    `;

    el.drawerFooter.innerHTML = `
      <button class="btn btn-secondary" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">Edit Entry</button>
      <button class="btn ${expiryStatus === "EXPIRED" ? "btn-danger" : "btn-danger-outline"}" type="button" data-action="${expiryStatus === "EXPIRED" ? "remove-expired" : "delete"}" data-id="${escapeHtml(item.id)}">
        ${expiryStatus === "EXPIRED" ? "Remove Expired Batch" : "Delete"}
      </button>
    `;
  }

  /* --------------------------------------------------------------------------
     Global Command Palette (Ctrl+K / Cmd+K)
     -------------------------------------------------------------------------- */
  function openCommandPalette() {
    el.cmdSearchInput.value = "";
    state.cmdSelectedIdx = 0;
    renderCommandResults("");
    openModal(el.cmdModal);
    setTimeout(() => el.cmdSearchInput.focus(), 40);
  }

  function renderCommandResults(query) {
    const q = query.trim().toLowerCase();
    const actions = [];

    const navCommands = [
      { group: "Navigate", title: "Inventory Catalog", meta: "Main Dashboard", run: () => setActiveView("catalog") },
      { group: "Navigate", title: "Add / Update Stock Entry", meta: "New Item Form", run: () => { resetEntryForm(true); setActiveView("entry"); } },
      { group: "Navigate", title: "Low-Stock & Expiry Alerts", meta: "Restock & Watchlist", run: () => setActiveView("alerts") },
      { group: "Navigate", title: "Transaction Log", meta: "Audit History", run: () => setActiveView("log") },
      { group: "Actions", title: "Filter Expired Batches", meta: "Quick Filter", run: () => { state.filters.expiry = "EXPIRED"; el.filterExpiry.value = "EXPIRED"; setActiveView("catalog"); } },
      { group: "Actions", title: "Filter Low & Out of Stock", meta: "Quick Filter", run: () => { state.filters.stock = "LOW_OR_OOS"; el.filterStock.value = "LOW_OR_OOS"; setActiveView("catalog"); } },
      { group: "Actions", title: "Export Inventory CSV", meta: "Download", run: () => exportInventoryCsv() },
      { group: "Actions", title: "Export Audit Log CSV", meta: "Download", run: () => exportLogsCsv() },
      { group: "Actions", title: "Print Inventory Report", meta: "Print Sheet", run: () => window.print() },
    ];

    navCommands.forEach((cmd) => {
      if (!q || cmd.title.toLowerCase().includes(q) || cmd.meta.toLowerCase().includes(q)) {
        actions.push(cmd);
      }
    });

    const itemMatches = state.inventory
      .filter((i) => !q || i.name.toLowerCase().includes(q) || i.batchCode.toLowerCase().includes(q) || i.category.toLowerCase().includes(q))
      .slice(0, 6)
      .map((item) => ({
        group: "Inventory Items",
        title: item.name,
        meta: `${item.batchCode} · ${item.quantity} ${item.unit}`,
        run: () => openItemDrawer(item.id),
      }));

    const combined = [...actions, ...itemMatches];
    state.cmdActions = combined;
    if (state.cmdSelectedIdx >= combined.length) state.cmdSelectedIdx = 0;

    if (combined.length === 0) {
      el.cmdResultsList.innerHTML = `<div style="padding:28px 16px; text-align:center; color:var(--text-muted); font-size:13px;">No matching commands or inventory items for "${escapeHtml(query)}".</div>`;
      return;
    }

    let lastGroup = "";
    el.cmdResultsList.innerHTML = combined
      .map((entry, idx) => {
        const groupHeader =
          entry.group !== lastGroup
            ? `<div class="cmd-group-label">${escapeHtml(entry.group)}</div>`
            : "";
        lastGroup = entry.group;
        return `
          ${groupHeader}
          <button class="cmd-option ${idx === state.cmdSelectedIdx ? "selected" : ""}" type="button" data-cmd-idx="${idx}" role="option" aria-selected="${idx === state.cmdSelectedIdx}">
            <span class="cmd-opt-left">
              <span class="cmd-opt-title">${escapeHtml(entry.title)}</span>
            </span>
            <span class="cmd-opt-meta">${escapeHtml(entry.meta)}</span>
          </button>
        `;
      })
      .join("");
  }

  function runCommandIndex(idx) {
    const cmd = state.cmdActions[idx];
    if (!cmd) return;
    closeModal(el.cmdModal);
    cmd.run();
  }

  /* --------------------------------------------------------------------------
     Toast Notifications
     -------------------------------------------------------------------------- */
  function showToast(message, type = "success", options = {}) {
    const iconSvg =
      type === "success"
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
        : type === "warning"
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`
        : type === "error"
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.setAttribute("role", "status");
    toast.innerHTML = `${iconSvg}<span class="toast-msg">${escapeHtml(message)}</span>`;

    if (typeof options.undo === "function") {
      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "toast-undo-btn";
      undoBtn.textContent = "Undo";
      undoBtn.addEventListener("click", () => {
        options.undo();
        toast.remove();
      });
      toast.appendChild(undoBtn);
    }

    el.toastContainer.appendChild(toast);

    const duration = typeof options.undo === "function" ? 5000 : 3200;
    setTimeout(() => {
      if (!toast.isConnected) return;
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  /* --------------------------------------------------------------------------
     Master Render
     -------------------------------------------------------------------------- */
  function renderAll() {
    renderKPIsAndNavBadges();
    renderCatalog();
    renderAlerts();
    renderLogs();
  }

  /* --------------------------------------------------------------------------
     Event Binding
     -------------------------------------------------------------------------- */
  function bindEvents() {
    // Sidebar nav
    el.navItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetView = btn.dataset.view;
        setActiveView(targetView);
      });
    });

    // Mobile drawer
    el.menuToggleBtn.addEventListener("click", openMobileDrawer);
    el.sidebarCloseBtn.addEventListener("click", closeMobileDrawer);
    el.sidebarBackdrop.addEventListener("click", closeMobileDrawer);

    // Header & Hero actions
    el.headerAddBtn.addEventListener("click", () => {
      resetEntryForm(true);
      setActiveView("entry");
      setTimeout(() => el.itemName.focus(), 60);
    });
    el.heroAlertsBtn.addEventListener("click", () => {
      setActiveView("alerts");
    });
    el.heroAddBtn.addEventListener("click", () => {
      resetEntryForm(true);
      setActiveView("entry");
      setTimeout(() => el.itemName.focus(), 60);
    });
    el.exportCsvBtn.addEventListener("click", exportInventoryCsv);
    el.exportLogCsvBtn.addEventListener("click", exportLogsCsv);
    el.clearAllExpiredBtn.addEventListener("click", confirmClearAllExpired);
    el.printReportBtn.addEventListener("click", () => window.print());
    el.cmdPaletteTrigger.addEventListener("click", openCommandPalette);
    el.resetDemoBtn.addEventListener("click", confirmResetDemo);

    // Interactive Analytics Bars
    el.categoryChartList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chart-category]");
      if (!btn) return;
      const cat = btn.dataset.chartCategory;
      state.filters.category = state.filters.category === cat ? "ALL" : cat;
      el.filterCategory.value = state.filters.category;
      renderCatalog();
    });

    el.expiryChartList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chart-expiry]");
      if (!btn) return;
      const key = btn.dataset.chartExpiry;
      state.filters.expiry = state.filters.expiry === key ? "ALL" : key;
      el.filterExpiry.value = ["EXPIRED", "EXPIRING_30", "SAFE"].includes(state.filters.expiry)
        ? state.filters.expiry
        : "ALL";
      renderCatalog();
    });

    // Active Filter Pill removal
    el.activeFilterPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-clear-pill]");
      if (!btn) return;
      const key = btn.dataset.clearPill;
      if (key === "search") {
        state.filters.search = "";
        el.searchInput.value = "";
      } else if (key === "category") {
        state.filters.category = "ALL";
        el.filterCategory.value = "ALL";
      } else if (key === "stock") {
        state.filters.stock = "ALL";
        el.filterStock.value = "ALL";
      } else if (key === "expiry") {
        state.filters.expiry = "ALL";
        el.filterExpiry.value = "ALL";
      }
      renderCatalog();
    });

    // Table density toggle
    el.densityComfortBtn.addEventListener("click", () => {
      state.density = "comfortable";
      savePrefs();
      applyDensity();
    });
    el.densityCompactBtn.addEventListener("click", () => {
      state.density = "compact";
      savePrefs();
      applyDensity();
    });

    // Sortable table column headers
    document.querySelectorAll(".th-sort-btn[data-sort-col]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = btn.dataset.sortCol;
        if (col === "FEFO") {
          state.filters.sort = "FEFO";
        } else if (col === "QTY") {
          state.filters.sort = state.filters.sort === "QTY_ASC" ? "QTY_DESC" : "QTY_ASC";
        } else if (col === "NAME") {
          state.filters.sort = state.filters.sort === "NAME_ASC" ? "NAME_DESC" : "NAME_ASC";
        }
        el.sortSelect.value = state.filters.sort;
        renderCatalog();
      });
    });

    // Drawer events
    el.drawerCloseBtn.addEventListener("click", closeItemDrawer);
    el.drawerBackdrop.addEventListener("click", closeItemDrawer);

    // Command palette events
    el.cmdSearchInput.addEventListener("input", (e) => {
      state.cmdSelectedIdx = 0;
      renderCommandResults(e.target.value);
    });
    el.cmdResultsList.addEventListener("click", (e) => {
      const opt = e.target.closest("[data-cmd-idx]");
      if (!opt) return;
      runCommandIndex(Number(opt.dataset.cmdIdx));
    });
    el.cmdModal.addEventListener("click", (e) => {
      if (e.target === el.cmdModal) closeModal(el.cmdModal);
    });

    // One-tap Quick Filter Chips
    el.quickChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const f = chip.dataset.quickFilter;
        state.filters.stock = "ALL";
        state.filters.expiry = "ALL";
        el.filterStock.value = "ALL";
        el.filterExpiry.value = "ALL";

        if (f === "LOW_OR_OOS") {
          state.filters.stock = "LOW_OR_OOS";
          el.filterStock.value = "LOW_OR_OOS";
        } else if (f === "EXPIRING_30") {
          state.filters.expiry = "EXPIRING_30";
          el.filterExpiry.value = "EXPIRING_30";
        } else if (f === "EXPIRED") {
          state.filters.expiry = "EXPIRED";
          el.filterExpiry.value = "EXPIRED";
        } else if (f === "HEALTHY") {
          state.filters.stock = "IN_STOCK";
          state.filters.expiry = "SAFE";
          el.filterStock.value = "IN_STOCK";
          el.filterExpiry.value = "SAFE";
        }
        renderCatalog();
      });
    });

    // KPI quick filter cards
    el.kpiCards.forEach((card) => {
      card.addEventListener("click", () => {
        const kpi = card.dataset.kpi;
        state.filters.search = "";
        el.searchInput.value = "";
        state.filters.category = "ALL";
        el.filterCategory.value = "ALL";

        if (kpi === "all") {
          state.filters.stock = "ALL";
          state.filters.expiry = "ALL";
          el.filterStock.value = "ALL";
          el.filterExpiry.value = "ALL";
        } else if (kpi === "low") {
          state.filters.stock = "LOW_OR_OOS";
          state.filters.expiry = "ALL";
          el.filterStock.value = "LOW_OR_OOS";
          el.filterExpiry.value = "ALL";
        } else if (kpi === "expiring") {
          state.filters.stock = "ALL";
          state.filters.expiry = "EXPIRING_30";
          el.filterStock.value = "ALL";
          el.filterExpiry.value = "EXPIRING_30";
        } else if (kpi === "expired") {
          state.filters.stock = "ALL";
          state.filters.expiry = "EXPIRED";
          el.filterStock.value = "ALL";
          el.filterExpiry.value = "EXPIRED";
        }
        renderCatalog();
      });
    });

    // Catalog Search & Filters
    el.searchInput.addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      renderCatalog();
    });
    el.searchClearBtn.addEventListener("click", () => {
      state.filters.search = "";
      el.searchInput.value = "";
      renderCatalog();
      el.searchInput.focus();
    });
    el.filterCategory.addEventListener("change", (e) => {
      state.filters.category = e.target.value;
      renderCatalog();
    });
    el.filterStock.addEventListener("change", (e) => {
      state.filters.stock = e.target.value;
      renderCatalog();
    });
    el.filterExpiry.addEventListener("change", (e) => {
      state.filters.expiry = e.target.value;
      renderCatalog();
    });
    el.sortSelect.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      renderCatalog();
    });
    el.clearFiltersBtn.addEventListener("click", clearCatalogFilters);
    el.emptyResetFiltersBtn.addEventListener("click", clearCatalogFilters);

    // Delegated actions on Catalog & Alerts
    const handleDelegatedAction = (event) => {
      const btn = event.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === "inc") adjustStockInline(id, 1);
      else if (action === "dec") adjustStockInline(id, -1);
      else if (action === "edit") { closeItemDrawer(); startEditItem(id); }
      else if (action === "delete") confirmDeleteItem(id, false);
      else if (action === "remove-expired") confirmDeleteItem(id, true);
      else if (action === "restock") openRestockModal(id);
      else if (action === "inspect") openItemDrawer(id);
      else if (action === "copy-batch") copyBatchCode(btn.dataset.batch);
    };

    el.inventoryTableBody.addEventListener("click", handleDelegatedAction);
    el.inventoryMobileCards.addEventListener("click", handleDelegatedAction);
    el.restockList.addEventListener("click", handleDelegatedAction);
    el.expiryList.addEventListener("click", handleDelegatedAction);
    el.itemDrawer.addEventListener("click", handleDelegatedAction);

    // Stock Entry Form
    el.stockForm.addEventListener("submit", handleFormSubmit);
    el.resetFormBtn.addEventListener("click", () => {
      resetEntryForm(true);
      showToast("Form cleared.", "info");
    });
    el.cancelEditBtn.addEventListener("click", () => {
      resetEntryForm(true);
      setActiveView("catalog");
    });

    [
      el.itemName,
      el.itemCategory,
      el.batchCode,
      el.itemQty,
      el.itemUnit,
      el.itemThreshold,
      el.itemExpiry,
    ].forEach((input) => {
      const evt = input.tagName === "SELECT" ? "change" : "input";
      input.addEventListener(evt, () => {
        if (input === el.batchCode) {
          // Clear error smoothly while typing
        }
        if (input.classList.contains("is-invalid")) {
          const { errors } = validateFormData();
          setFieldError(input.id, errors[input.id] || "");
        }
        updateLivePreview();
      });
    });

    el.batchCode.addEventListener("blur", () => {
      el.batchCode.value = el.batchCode.value.trim().toUpperCase();
      updateLivePreview();
    });

    // Transaction Log filters
    el.logSearchInput.addEventListener("input", (e) => {
      state.logFilter.search = e.target.value;
      renderLogs();
    });

    el.logFilterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        el.logFilterChips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.logFilter.action = chip.dataset.actionFilter;
        renderLogs();
      });
    });

    // Restock modal
    el.restockForm.addEventListener("submit", handleRestockSubmit);
    el.restockAmount.addEventListener("input", () => {
      el.restockAmount.classList.remove("is-invalid");
      el.restockAmountErr.classList.remove("visible");
      updateRestockPreview();
    });
    el.restockModal.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        el.restockAmount.value = btn.dataset.quickAdd;
        updateRestockPreview();
      });
    });
    el.restockSuggestBtn.addEventListener("click", () => {
      const item = state.inventory.find((i) => i.id === state.restockTargetId);
      if (!item) return;
      const target = Math.max(1, item.reorderThreshold * 2 - item.quantity);
      el.restockAmount.value = String(target);
      updateRestockPreview();
    });

    // Confirm modal action
    el.confirmModalActionBtn.addEventListener("click", () => {
      const cb = state.confirmCallback;
      closeModal(el.confirmModal);
      if (typeof cb === "function") cb();
    });

    // Modal close triggers
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    [el.restockModal, el.confirmModal].forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal(overlay);
      });
    });

    // Global keyboard shortcuts (Ctrl+K / Cmd+K, Arrow nav, Escape)
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (el.cmdModal.classList.contains("open")) closeModal(el.cmdModal);
        else openCommandPalette();
        return;
      }

      if (el.cmdModal.classList.contains("open")) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          state.cmdSelectedIdx = (state.cmdSelectedIdx + 1) % Math.max(1, state.cmdActions.length);
          renderCommandResults(el.cmdSearchInput.value);
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          state.cmdSelectedIdx =
            (state.cmdSelectedIdx - 1 + Math.max(1, state.cmdActions.length)) %
            Math.max(1, state.cmdActions.length);
          renderCommandResults(el.cmdSearchInput.value);
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          runCommandIndex(state.cmdSelectedIdx);
          return;
        }
        if (e.key === "Escape") {
          closeModal(el.cmdModal);
          return;
        }
      }

      if (e.key === "Escape") {
        if (el.restockModal.classList.contains("open")) closeModal(el.restockModal);
        else if (el.confirmModal.classList.contains("open")) closeModal(el.confirmModal);
        else if (el.itemDrawer.classList.contains("open")) closeItemDrawer();
        else if (el.sidebar.classList.contains("open")) closeMobileDrawer();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Initialization
     -------------------------------------------------------------------------- */
  function init() {
    el.todayDateLabel.textContent = getTodayMidnight().toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });

    loadState();
    bindEvents();

    // Sync browser Back / Forward buttons with in-app views
    window.addEventListener("hashchange", () => {
      const view = getViewFromHash();
      if (view !== state.activeView) {
        setActiveView(view, { fromHash: true });
      }
    });

    updateLivePreview();
    renderAll();

    const initialView = getViewFromHash();
    setActiveView(initialView, { fromHash: Boolean(window.location.hash), replaceHistory: !window.location.hash });
  }

  init();
})();
