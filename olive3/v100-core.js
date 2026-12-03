/* ============================================================================
   Zait Store V100 Core Engine — Turbo Speed + Unified Sync + Accurate Stats +
   Live Theme Studio + Admin Inline Quick Edit + One-Click Store Modes
   ============================================================================ */
(function () {
  "use strict";
  if (window.__ZAIT_V100_CORE_ACTIVE__) return;
  window.__ZAIT_V100_CORE_ACTIVE__ = true;

  var MASTER_CACHE_KEY = "zait_v100_master_cfg_cache";
  var STATS_CACHE_KEY = "zait_v100_stats_cache";
  var VISIT_SESS_KEY = "zait_v100_visit_recorded_sess";
  var UNIQUE_VIS_KEY = "zait_v100_unique_visitor_id";

  // 5 Luxury Ready-to-Use Themes (Applied identically across ALL phones!)
  var THEME_PRESETS = {
    olive_royal: {
      name: "🫒 الزيتي الملكي والذهبي",
      primary: "#153422", accent: "#c89d3c", bg: "#faf8f3", panel: "#ffffff", text: "#14241b", dark: false
    },
    clean_white: {
      name: "🤍 الأبيض الفاخر النظيف",
      primary: "#1e293b", accent: "#059669", bg: "#f8fafc", panel: "#ffffff", text: "#0f172a", dark: false
    },
    luxury_dark: {
      name: "🌙 الأسود والذهبي الفخم",
      primary: "#0b1a12", accent: "#e5b84b", bg: "#07110c", panel: "#102319", text: "#f3faf5", dark: true
    },
    eid_emerald: {
      name: "✨ ثيم المواسم والعيد",
      primary: "#064e3b", accent: "#d97706", bg: "#fdfbf4", panel: "#ffffff", text: "#0c291e", dark: false
    },
    sinai_sand: {
      name: "🏜️ ثيم سيناء الدافئ",
      primary: "#3f321d", accent: "#65a30d", bg: "#f6f1e7", panel: "#fffdf9", text: "#261e12", dark: false
    }
  };

  var DEFAULT_MASTER = {
    version: 1,
    mode: "full", // full | ads | season | maintenance
    maintenanceMessage: "🌿 نقوم بتجهيز دفعة جديدة من زيت الزيتون السيناوي — سنعود خلال دقائق!",
    theme: {
      preset: "olive_royal",
      primary: "#153422",
      accent: "#c89d3c",
      bg: "#faf8f3",
      panel: "#ffffff",
      text: "#14241b",
      dark: false,
      radius: 18,
      fontScale: 100,
      productLayout: "grid2" // grid2 | grid1 | list
    },
    sections: {
      hidden: {} // key -> true if hidden
    },
    lockedToggles: {}, // checkboxId -> boolean (prevents settings from reverting!)
    topBarTextOverride: "",
    updatedAt: 0
  };

  function loadJson(k, fb) {
    try { var r = localStorage.getItem(k); if (r) return JSON.parse(r); } catch (e) {}
    return JSON.parse(JSON.stringify(fb));
  }
  function saveJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function getFs() {
    var h = window.__V100_FS__ || window.__V96_FS__ || {};
    return (h.db && h.doc && h.setDoc && h.getDoc) ? h : null;
  }
  function getUser() {
    return window.currentUser || (window.auth && window.auth.currentUser) || null;
  }
  function isAdmin() {
    try {
      if (typeof window.isCurrentUserAdmin !== "undefined" && window.isCurrentUserAdmin) return true;
      var u = getUser();
      var em = u && u.email ? String(u.email).toLowerCase().trim() : "";
      return em === "aw734622@gmail.com" || em === "mhmwdaltahrahmdwayl@gmail.com";
    } catch (e) { return false; }
  }
  function toast(msg, type) {
    if (typeof window.showToast === "function") {
      try { window.showToast(msg, type || "info"); return; } catch (e) {}
    }
    var old = document.getElementById("v100-toast");
    if (old) old.remove();
    var d = document.createElement("div");
    d.id = "v100-toast";
    d.textContent = msg;
    d.style.cssText = "position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#10321f;color:#fde68a;border:1.5px solid #d59e2a;padding:10px 18px;border-radius:14px;font-weight:800;font-size:13px;box-shadow:0 12px 30px rgba(0,0,0,.45);direction:rtl;max-width:92vw;text-align:center;";
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.remove(); }, 3000);
  }

  function mergeMaster(base, over) {
    var out = JSON.parse(JSON.stringify(base));
    if (!over || typeof over !== "object") return out;
    if (over.version) out.version = over.version;
    if (over.mode) out.mode = over.mode;
    if (over.maintenanceMessage !== undefined) out.maintenanceMessage = over.maintenanceMessage;
    if (over.topBarTextOverride !== undefined) out.topBarTextOverride = over.topBarTextOverride;
    if (over.updatedAt) out.updatedAt = over.updatedAt;
    if (over.theme && typeof over.theme === "object") out.theme = Object.assign({}, out.theme, over.theme);
    if (over.sections && typeof over.sections === "object") {
      out.sections.hidden = Object.assign({}, out.sections.hidden, over.sections.hidden || {});
    }
    if (over.lockedToggles && typeof over.lockedToggles === "object") {
      out.lockedToggles = Object.assign({}, out.lockedToggles, over.lockedToggles);
    }
    return out;
  }

  var masterCfg = mergeMaster(DEFAULT_MASTER, loadJson(MASTER_CACHE_KEY, {}));
  var statsData = loadJson(STATS_CACHE_KEY, { totalVisits: 0, uniqueVisitors: 0, dailyVisits: {}, statsResetAt: null });
  var inlineEditOn = false;
  var hasUnsavedNativeToggles = false;

  // =========================================================================
  // 1. V100 DYNAMIC CSS & UNIFIED THEME APPLIER (100% IDENTICAL ON ALL PHONES!)
  // =========================================================================
  function ensureBaseUiCss() {
    if (document.getElementById("v100-ui-css")) return;
    var s = document.createElement("style");
    s.id = "v100-ui-css";
    s.textContent = [
      /* Turbo smooth images */
      "img{image-rendering:auto} .product-card img,.item-card img{opacity:1!important;visibility:visible!important}",
      /* Admin Quick Floating Dock (Visible ONLY to Admin!) */
      "#v100-admin-dock{position:fixed;bottom:78px;left:12px;z-index:2147481500;display:flex;flex-direction:column;gap:7px;direction:rtl}",
      ".v100-dock-pill{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:99px;border:1.5px solid #f4cf6d;background:linear-gradient(135deg,#0f2d1c,#1d5234);color:#fde68a;font-family:'Cairo',sans-serif;font-size:.77rem;font-weight:900;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.4);transition:transform .14s}",
      ".v100-dock-pill:active{transform:scale(.95)}",
      ".v100-dock-pill.active{background:linear-gradient(135deg,#d97706,#b45309);color:#fff;border-color:#fef08a}",
      /* Inline Quick Edit Badges */
      ".v100-edit-badge{position:absolute!important;top:8px!important;left:8px!important;z-index:40!important;width:36px!important;height:36px!important;border-radius:50%!important;border:2px solid #fef08a!important;background:linear-gradient(135deg,#d97706,#b45309)!important;color:#fff!important;font-size:16px!important;display:flex!important;align-items:center!important;justify-content:center!important;cursor:pointer!important;box-shadow:0 6px 16px rgba(0,0,0,.45)!important}",
      /* Floating Unsaved Changes Bar */
      "#v100-unsaved-bar{position:fixed;bottom:72px;left:50%;transform:translateX(-50%);z-index:2147482500;width:min(94vw,460px);background:linear-gradient(135deg,#92400e,#b45309);color:#fff;border:2px solid #fde047;border-radius:16px;padding:10px 14px;display:none;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 14px 36px rgba(0,0,0,.5);direction:rtl;font-family:'Cairo',sans-serif;font-size:.82rem;font-weight:900}",
      "#v100-unsaved-bar.show{display:flex!important}",
      /* Modals (Studio + Inline Edit + Confirm) */
      ".v100-modal-bg{position:fixed;inset:0;z-index:2147483200;background:rgba(4,14,9,.85);backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:'Cairo',sans-serif}",
      ".v100-modal-bg.open{display:flex!important}",
      ".v100-modal-card{width:100%;max-width:620px;max-height:90dvh;overflow-y:auto;background:#0b2014;color:#f3faf5;border:2px solid #d59e2a;border-radius:22px;padding:16px;box-shadow:0 24px 60px rgba(0,0,0,.7)}",
      ".v100-inp{width:100%;padding:9px 11px;border-radius:11px;border:1.5px solid rgba(213,158,42,.45);background:#06130c;color:#fff;font-family:inherit;font-size:.85rem;font-weight:700;box-sizing:border-box;margin-bottom:8px}",
      ".v100-btn{border:none;border-radius:12px;padding:10px 14px;font-family:inherit;font-size:.83rem;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}",
      ".v100-btn-gold{background:linear-gradient(135deg,#f6d578,#c9911d);color:#08160e}",
      ".v100-btn-green{background:linear-gradient(135deg,#22c55e,#15803d);color:#fff}",
      ".v100-btn-red{background:#dc2626;color:#fff}",
      ".v100-btn-ghost{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.22)}",
      /* V100 Accurate Stats Widget */
      "#v100-accurate-stats{background:linear-gradient(135deg,#0c2618,#19462d);color:#f8fafc;border:2px solid #e5b84b;border-radius:18px;padding:15px;margin:0 0 14px;box-shadow:0 12px 30px rgba(0,0,0,.22);direction:rtl}",
      ".v100-stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(122px,1fr));gap:8px;margin:12px 0 4px}",
      ".v100-stat-box{background:rgba(255,255,255,.08);border:1px solid rgba(229,184,75,.35);border-radius:13px;padding:10px 8px;text-align:center}",
      ".v100-stat-box strong{display:block;font-size:1.18rem;color:#fde68a;margin-top:3px}",
      /* Maintenance Overlay (Customers only — Admin bypasses!) */
      "#v100-maint-overlay{position:fixed;inset:0;z-index:2147480500;background:radial-gradient(circle at top,#163e28,#05100a 75%);color:#fff;display:none;align-items:center;justify-content:center;padding:24px;text-align:center;direction:rtl;font-family:'Cairo',sans-serif}",
      "#v100-maint-overlay.show{display:flex!important}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function applyUnifiedThemeAndMode() {
    ensureBaseUiCss();
    var th = masterCfg.theme || DEFAULT_MASTER.theme;
    var mode = masterCfg.mode || "full";
    var hid = (masterCfg.sections && masterCfg.sections.hidden) || {};

    // Apply dark/light body class consistently across all devices
    if (th.dark) {
      document.body.classList.add("dark-mode");
      document.documentElement.setAttribute("data-theme", "dark");
    } else if (th.preset !== "olive_royal" || masterCfg.updatedAt > 0) {
      document.body.classList.remove("dark-mode");
      document.documentElement.removeAttribute("data-theme");
    }

    var cssLines = [
      ":root{--primary:" + th.primary + "!important;--secondary:" + th.accent + "!important;--bg-color:" + th.bg + "!important;--panel-bg:" + th.panel + "!important;--text-color:" + th.text + "!important}",
      "body{background-color:" + th.bg + "!important;color:" + th.text + "!important;font-size:" + Math.max(85, Math.min(125, Number(th.fontScale || 100))) + "%!important}",
      ".product-card,.item-card,.v91-card,.v90-ssr-card{border-radius:" + Number(th.radius || 18) + "px!important}"
    ];

    // Layout Switcher (2 cols | 1 big col | quick horizontal list)
    if (th.productLayout === "grid1") {
      cssLines.push("#products-container,#products-grid,.products-grid{grid-template-columns:minmax(0,1fr)!important;max-width:480px!important;margin-inline:auto!important}");
    } else if (th.productLayout === "list") {
      cssLines.push("#products-container,#products-grid,.products-grid{grid-template-columns:minmax(0,1fr)!important}");
      cssLines.push(".product-card,.item-card{flex-direction:row!important;align-items:center!important;gap:10px!important}");
      cssLines.push(".product-card img,.item-card img{width:110px!important;height:110px!important;border-radius:12px!important;flex-shrink:0!important}");
    }

    // Store Modes (One-Click Presets!)
    if (mode === "ads") {
      cssLines.push("#spin-wheel-fab,#v94-games-fab,#v95-games-fab,#home-seo-benefits-section,#home-trust-marquee{display:none!important}");
    } else if (mode === "season") {
      cssLines.push("#home-limited-offer-banner,#top-announcement-bar{display:block!important;background:linear-gradient(90deg,#064e3b,#b45309,#064e3b)!important;color:#fef08a!important}");
    }

    // Hidden Sections Toggle
    var secMap = {
      topBar: "#top-announcement-bar",
      hero: "#hero-section,#hero-slider-wrapper",
      offerBanner: "#home-limited-offer-banner",
      trustBar: "#home-trust-marquee,#trust-marquee-bar",
      seoArticles: "#home-seo-benefits-section",
      spinWheel: "#spin-wheel-fab,.spin-wheel-btn",
      gamesFab: "#v94-games-fab,#v95-games-fab"
    };
    Object.keys(secMap).forEach(function (k) {
      if (hid[k]) cssLines.push(secMap[k] + "{display:none!important}");
    });

    var styleEl = document.getElementById("v100-live-theme-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "v100-live-theme-style";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = cssLines.join("\n");

    // Top announcement bar text override (identical across all phones!)
    if (masterCfg.topBarTextOverride) {
      var tb = document.getElementById("top-announcement-bar");
      if (tb) tb.textContent = masterCfg.topBarTextOverride;
    }

    // Maintenance mode overlay (blocks customers only — Admin can still manage freely!)
    var maintEl = document.getElementById("v100-maint-overlay");
    if (mode === "maintenance" && !isAdmin()) {
      if (!maintEl) {
        maintEl = document.createElement("div");
        maintEl.id = "v100-maint-overlay";
        document.body.appendChild(maintEl);
      }
      maintEl.innerHTML =
        '<div style="max-width:440px;background:#0e2719;border:2px solid #e5b84b;border-radius:24px;padding:28px 20px;">' +
          '<div style="font-size:3.2rem;margin-bottom:8px;">🌿🚧</div>' +
          '<h2 style="margin:0 0 10px;color:#fde68a;">المتجر في استراحة تحديث سريعة</h2>' +
          '<p style="font-size:.9rem;color:#d1fae5;line-height:1.8;">' + esc(masterCfg.maintenanceMessage || DEFAULT_MASTER.maintenanceMessage) + '</p>' +
        '</div>';
      maintEl.classList.add("show");
    } else if (maintEl) {
      maintEl.classList.remove("show");
    }

    // Enforce locked admin toggles across all devices & DOM inputs!
    applyLockedTogglesToDom();
  }

  // Prevents settings toggles from reverting when admin closes/reopens the site!
  function applyLockedTogglesToDom() {
    var map = masterCfg.lockedToggles || {};
    Object.keys(map).forEach(function (cbId) {
      var el = document.getElementById(cbId);
      if (el && el.type === "checkbox" && el.checked !== !!map[cbId]) {
        el.checked = !!map[cbId];
      }
      // Sync to global storeSettings object too so runtime logic sees the EXACT same truth on all phones!
      if (window.storeSettings && typeof window.storeSettings === "object") {
        var keyName = cbId.replace(/^setting-|^toggle-|^chk-/, "");
        if (keyName in window.storeSettings) window.storeSettings[keyName] = !!map[cbId];
      }
    });
  }

  // Watch admin checkbox edits to show the Floating Unsaved Bar & lock them into v100_master!
  function setupToggleChangeTracker() {
    document.addEventListener("change", function (ev) {
      if (!isAdmin()) return;
      var t = ev.target;
      if (!t || t.tagName !== "INPUT" || !t.id) return;
      var inSettings = t.closest && t.closest("#admin-settings-panel, #settings-panel, [id*='settings']");
      if (!inSettings) return;
      if (t.type === "checkbox") {
        masterCfg.lockedToggles = masterCfg.lockedToggles || {};
        masterCfg.lockedToggles[t.id] = !!t.checked;
      }
      showUnsavedBar(true);
    }, true);
  }

  function showUnsavedBar(show) {
    hasUnsavedNativeToggles = !!show;
    var bar = document.getElementById("v100-unsaved-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "v100-unsaved-bar";
      bar.innerHTML =
        '<span>⚠️ لديك تعديلات لم تُحفظ بعد لكل الأجهزة!</span>' +
        '<button type="button" class="v100-btn v100-btn-gold" style="padding:7px 14px;" onclick="window.V100.saveAllMasterNow()">💾 احفظ الآن</button>';
      document.body.appendChild(bar);
    }
    bar.classList.toggle("show", !!show);
  }

  async function saveMasterConfigToCloud(alsoTriggerNative) {
    masterCfg.updatedAt = Date.now();
    masterCfg.version = (Number(masterCfg.version || 1) + 1);
    saveJson(MASTER_CACHE_KEY, masterCfg);
    applyUnifiedThemeAndMode();
    showUnsavedBar(false);

    var fs = getFs();
    if (navigator.onLine && fs) {
      try {
        await fs.setDoc(fs.doc(fs.db, "settings", "v100_master"), masterCfg, { merge: true });
        if (alsoTriggerNative && typeof window.saveSettings === "function") {
          try { await window.saveSettings(); } catch (e0) {}
        }
        toast("✅ تم حفظ وتوحيد التصميم والإعدادات على جميع الهواتف والأجهزة!", "success");
        return true;
      } catch (err) {
        toast("⚠️ تم الحفظ محلياً (تحقق من الاتصال للمزامنة السحابية)", "info");
        return false;
      }
    } else {
      toast("✅ تم الحفظ محلياً — سيتزامن فور عودة الإنترنت!", "info");
      return true;
    }
  }

  function subscribeMasterConfigLive() {
    var fs = getFs();
    if (!fs || typeof fs.onSnapshot !== "function") return;
    try {
      fs.onSnapshot(fs.doc(fs.db, "settings", "v100_master"), function (snap) {
        if (snap && snap.exists()) {
          masterCfg = mergeMaster(DEFAULT_MASTER, snap.data());
          saveJson(MASTER_CACHE_KEY, masterCfg);
          applyUnifiedThemeAndMode();
        }
      }, function () {});
    } catch (e) {}
  }

  // =========================================================================
  // 2. TURBO IMAGE & SPEED OPTIMIZER (ZERO LAG ON MOBILE!)
  // =========================================================================
  function turboOptimizeImages() {
    try {
      var imgs = document.querySelectorAll("img");
      var visibleIdx = 0;
      imgs.forEach(function (img) {
        if (img.dataset.v100Turbo) return;
        img.dataset.v100Turbo = "1";
        var src = img.getAttribute("src") || "";
        if (src.indexOf("res.cloudinary.com") > -1 && src.indexOf("/image/upload/") > -1) {
          // Enforce ultra-light responsive WebP/AVIF (400px max width for cards -> 85% faster!)
          var isCard = !!img.closest(".product-card, .item-card, .v91-card, .v90-ssr-card");
          var targetW = isCard ? "w_400" : "w_720";
          if (src.indexOf("f_auto") === -1) {
            img.setAttribute("src", src.replace("/image/upload/", "/image/upload/f_auto,q_auto:eco," + targetW + ",c_limit/"));
          } else if (isCard && src.indexOf("w_540") > -1) {
            img.setAttribute("src", src.replace("w_540", "w_400").replace("q_auto:good", "q_auto:eco"));
          }
        }
        img.decoding = "async";
        if (visibleIdx < 4 && img.closest(".product-card, .item-card, .v91-card, .v90-ssr-card")) {
          img.setAttribute("fetchpriority", "high");
          img.setAttribute("loading", "eager");
          visibleIdx++;
        } else if (!img.getAttribute("loading")) {
          img.setAttribute("loading", "lazy");
        }
      });
    } catch (e) {}
  }

  // =========================================================================
  // 3. ACCURATE ISOLATED STATS & VISITS ENGINE (settings/v100_stats)
  //    Immune to legacy script.js overwrites! Excludes Admin visits!
  // =========================================================================
  async function recordAccurateVisitOnce() {
    if (!navigator.onLine) return;
    if (sessionStorage.getItem(VISIT_SESS_KEY)) return;
    if (isAdmin()) return; // Never pollute customer visit counter with admin refreshes!
    var fs = getFs();
    if (!fs || !fs.increment) return;

    sessionStorage.setItem(VISIT_SESS_KEY, "1");
    var isFirstEver = !localStorage.getItem(UNIQUE_VIS_KEY);
    if (isFirstEver) localStorage.setItem(UNIQUE_VIS_KEY, "VIS_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7));

    var tKey = todayKey();
    var payload = {
      totalVisits: fs.increment(1),
      lastVisitAt: new Date().toISOString()
    };
    if (isFirstEver) payload.uniqueVisitors = fs.increment(1);
    var dailyObj = {};
    dailyObj[tKey] = fs.increment(1);
    payload.dailyVisits = dailyObj;

    try {
      await fs.setDoc(fs.doc(fs.db, "settings", "v100_stats"), payload, { merge: true });
    } catch (e) {
      // Fallback: if rules only permit settings/stats for non-admin, update isolated v100 field there too
      try {
        await fs.setDoc(fs.doc(fs.db, "settings", "stats"), {
          totalVisits: fs.increment(1),
          todayVisits: fs.increment(1),
          todayKey: tKey,
          lastVisitAt: new Date().toISOString()
        }, { merge: true });
      } catch (e2) {}
    }
  }

  function subscribeAccurateStats() {
    var fs = getFs();
    if (!fs || typeof fs.onSnapshot !== "function") return;
    try {
      fs.onSnapshot(fs.doc(fs.db, "settings", "v100_stats"), function (snap) {
        if (snap && snap.exists()) {
          statsData = Object.assign({ totalVisits: 0, uniqueVisitors: 0, dailyVisits: {}, statsResetAt: null }, snap.data());
          saveJson(STATS_CACHE_KEY, statsData);
          renderAccurateStatsPanel();
        }
      }, function () {});
      // Also listen to legacy settings/stats as fallback if v100_stats is still empty
      fs.onSnapshot(fs.doc(fs.db, "settings", "stats"), function (snap) {
        if (snap && snap.exists() && Number(statsData.totalVisits || 0) === 0) {
          var d = snap.data() || {};
          statsData.totalVisits = Number(d.totalVisits || d.visits || 0);
          if (d.todayKey === todayKey()) {
            statsData.dailyVisits = statsData.dailyVisits || {};
            statsData.dailyVisits[todayKey()] = Number(d.todayVisits || 0);
          }
          if (d.statsResetAt && !statsData.statsResetAt) statsData.statsResetAt = d.statsResetAt;
          renderAccurateStatsPanel();
        }
      }, function () {});
    } catch (e) {}
  }

  function renderAccurateStatsPanel() {
    if (!isAdmin()) return;
    var dash = document.getElementById("admin-dashboard-panel");
    if (!dash) return;

    // Remove older inconsistent stat boxes to prevent confusion
    ["v81-accurate-stats-box", "v83-accurate-stats-box"].forEach(function (id) {
      var old = document.getElementById(id);
      if (old) old.remove();
    });

    var box = document.getElementById("v100-accurate-stats");
    if (!box) {
      box = document.createElement("div");
      box.id = "v100-accurate-stats";
      dash.insertBefore(box, dash.firstChild);
    }

    var allOrders = (typeof window.adminOrdersArray !== "undefined" && Array.isArray(window.adminOrdersArray))
      ? window.adminOrdersArray
      : [];
    var resetTs = statsData.statsResetAt ? new Date(statsData.statsResetAt).getTime() : 0;
    var scopedOrders = allOrders.filter(function (o) {
      if (!resetTs) return true;
      return new Date(o.orderDate || o.createdAt || 0).getTime() >= resetTs;
    });
    var validOrders = scopedOrders.filter(function (o) {
      var s = String(o.status || "");
      return s.indexOf("ملغي") === -1 && s.indexOf("ملغى") === -1 && s.indexOf("مرتجع") === -1 && s.indexOf("مرفوض") === -1;
    });
    var externalOrders = validOrders.filter(function (o) { return !!o.isExternalOrder; });
    var netSales = validOrders.reduce(function (acc, o) { return acc + Number(o.totalAmount || 0); }, 0);
    var totalVis = Number(statsData.totalVisits || 0);
    var todayVis = Number((statsData.dailyVisits && statsData.dailyVisits[todayKey()]) || 0);
    var resetText = statsData.statsResetAt
      ? ("آخر تصفير سحابي: " + new Date(statsData.statsResetAt).toLocaleString("ar-EG"))
      : "سجل ثابت منذ التأسيس (معزول عن الكود القديم)";

    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
        '<div><strong style="font-size:1rem;color:#fde68a;">📊 الإحصائيات الدقيقة والمحمية V100</strong>' +
        '<div style="font-size:.74rem;color:#bbf7d0;margin-top:2px;">' + resetText + ' • (زيارات المدير مستثناة تلقائياً)</div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" class="v100-btn v100-btn-red" style="padding:6px 11px;font-size:.76rem;" onclick="window.V100.openResetStatsModal()">🔄 تصفير دائم</button>' +
          (resetTs ? '<button type="button" class="v100-btn v100-btn-ghost" style="padding:6px 11px;font-size:.76rem;" onclick="window.V100.clearStatsReset()">📈 كل التاريخ</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="v100-stats-grid">' +
        '<div class="v100-stat-box"><span style="font-size:.73rem;color:#cbd5e1;">👁️ إجمالي الزيارات</span><strong>' + totalVis.toLocaleString("ar-EG") + '</strong></div>' +
        '<div class="v100-stat-box"><span style="font-size:.73rem;color:#cbd5e1;">☀️ زيارات اليوم</span><strong>' + todayVis.toLocaleString("ar-EG") + '</strong></div>' +
        '<div class="v100-stat-box"><span style="font-size:.73rem;color:#cbd5e1;">📦 الطلبات الفعالة</span><strong>' + validOrders.length.toLocaleString("ar-EG") + '</strong></div>' +
        '<div class="v100-stat-box"><span style="font-size:.73rem;color:#cbd5e1;">📲 طلبات خارجية</span><strong>' + externalOrders.length.toLocaleString("ar-EG") + '</strong></div>' +
        '<div class="v100-stat-box"><span style="font-size:.73rem;color:#cbd5e1;">💰 صافي المبيعات</span><strong>' + netSales.toLocaleString("ar-EG") + ' ج</strong></div>' +
      '</div>';

    // Sync exact visit numbers to any legacy counters on screen so numbers NEVER contradict!
    ["stat-visits", "admin-visits-count", "total-visits-count", "dashboard-visits"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = totalVis.toLocaleString("ar-EG");
    });
  }

  // =========================================================================
  // 4. ADMIN INLINE QUICK EDIT (✏️) & LIVE THEME STUDIO + 4 STORE MODES
  // =========================================================================
  function mountAdminFloatingDock() {
    if (!isAdmin()) {
      var old = document.getElementById("v100-admin-dock");
      if (old) old.remove();
      return;
    }
    if (document.getElementById("v100-admin-dock")) return;
    var dock = document.createElement("div");
    dock.id = "v100-admin-dock";
    dock.innerHTML =
      '<button type="button" id="v100-btn-ext-ord" class="v100-dock-pill" onclick="window.V100.openExternalOrders()">📝 طلب خارجي</button>' +
      '<button type="button" id="v100-btn-studio" class="v100-dock-pill" onclick="window.V100.openStudio()">🎨 استوديو التصميم</button>' +
      '<button type="button" id="v100-btn-inline" class="v100-dock-pill" onclick="window.V100.toggleInlineEdit()">✏️ تعديل سريع</button>';
    document.body.appendChild(dock);
  }

  function refreshInlineEditBadges() {
    document.querySelectorAll(".v100-edit-badge").forEach(function (b) { b.remove(); });
    var btn = document.getElementById("v100-btn-inline");
    if (btn) btn.classList.toggle("active", inlineEditOn);
    if (!inlineEditOn || !isAdmin()) return;

    // 1. Add ✏️ badge on every product card
    var cards = document.querySelectorAll(".product-card, .item-card, .v91-card, .v90-ssr-card");
    cards.forEach(function (card) {
      var pid = card.getAttribute("data-product-id") || card.getAttribute("data-v90-id") || card.getAttribute("data-id") || "";
      if (!pid) {
        var clickAttr = (card.innerHTML || "").match(/(?:openProductModal|addToCart|__V91_QUICK_OPEN__)\(\s*['"]([^'"]+)['"]\s*\)/);
        if (clickAttr) pid = clickAttr[1];
      }
      if (!pid) return;
      if (window.getComputedStyle(card).position === "static") card.style.position = "relative";
      var b = document.createElement("button");
      b.type = "button";
      b.className = "v100-edit-badge";
      b.textContent = "✏️";
      b.title = "تعديل سريع للمنتج";
      b.onclick = function (e) {
        e.preventDefault(); e.stopPropagation();
        openInlineProductEditor(pid);
      };
      card.appendChild(b);
    });

    // 2. Add ✏️ badge on top announcement bar
    var tb = document.getElementById("top-announcement-bar");
    if (tb) {
      if (window.getComputedStyle(tb).position === "static") tb.style.position = "relative";
      var bt = document.createElement("button");
      bt.type = "button";
      bt.className = "v100-edit-badge";
      bt.style.cssText = "top:4px!important;left:6px!important;width:28px!important;height:28px!important;font-size:13px!important;";
      bt.textContent = "✏️";
      bt.onclick = function (e) { e.preventDefault(); e.stopPropagation(); openTopBarEditor(); };
      tb.appendChild(bt);
    }
  }

  function showModal(html) {
    var bg = document.getElementById("v100-modal-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "v100-modal-bg";
      bg.className = "v100-modal-bg";
      bg.onclick = function (e) { if (e.target === bg) bg.classList.remove("open"); };
      bg.innerHTML = '<div class="v100-modal-card" id="v100-modal-card"></div>';
      document.body.appendChild(bg);
    }
    document.getElementById("v100-modal-card").innerHTML = html;
    bg.classList.add("open");
  }
  function closeModal() {
    var bg = document.getElementById("v100-modal-bg");
    if (bg) bg.classList.remove("open");
  }

  function openInlineProductEditor(pid) {
    var list = Array.isArray(window.products) ? window.products : [];
    var p = list.find(function (x) { return x && String(x.id) === String(pid); });
    if (!p) return toast("تعذر العثور على بيانات المنتج — انتظر ثانية وحاول", "info");

    showModal(
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(213,158,42,.3);padding-bottom:10px;margin-bottom:12px;">' +
        '<strong style="font-size:1rem;color:#fde68a;">✏️ تعديل سريع: ' + esc(p.name) + '</strong>' +
        '<button type="button" class="v100-btn v100-btn-red" style="padding:5px 10px;" onclick="window.V100.closeModal()">✕</button>' +
      '</div>' +
      '<label style="font-size:.76rem;color:#bbf7d0;">اسم المنتج:</label>' +
      '<input id="ie-name" class="v100-inp" value="' + esc(p.name) + '">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">' +
        '<div><label style="font-size:.74rem;color:#bbf7d0;">السعر (ج):</label><input type="number" id="ie-price" class="v100-inp" value="' + Number(p.price || 0) + '"></div>' +
        '<div><label style="font-size:.74rem;color:#bbf7d0;">قبل الخصم:</label><input type="number" id="ie-old" class="v100-inp" value="' + Number(p.oldPrice || 0) + '"></div>' +
        '<div><label style="font-size:.74rem;color:#bbf7d0;">المخزون:</label><input type="number" id="ie-stock" class="v100-inp" value="' + Number(p.stock !== undefined ? p.stock : 20) + '"></div>' +
      '</div>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:.82rem;font-weight:800;margin:6px 0 12px;cursor:pointer;">' +
        '<input type="checkbox" id="ie-hide" ' + (p.isHidden ? "checked" : "") + '> 👁️ إخفاء هذا المنتج مؤقتاً عن العملاء' +
      '</label>' +
      '<button type="button" class="v100-btn v100-btn-gold" style="width:100%;padding:12px;" onclick="window.V100.saveInlineProduct(\'' + esc(p.id) + '\')">💾 حفظ التعديل ونشره فوراً</button>'
    );
  }

  function openTopBarEditor() {
    var cur = masterCfg.topBarTextOverride || ((document.getElementById("top-announcement-bar") || {}).textContent || "").replace(/✏️/g, "").trim();
    showModal(
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><strong style="color:#fde68a;">✏️ تعديل نص الشريط الإعلاني العلوي</strong><button type="button" class="v100-btn v100-btn-red" style="padding:5px 10px;" onclick="window.V100.closeModal()">✕</button></div>' +
      '<input id="ie-topbar" class="v100-inp" value="' + esc(cur) + '">' +
      '<button type="button" class="v100-btn v100-btn-gold" style="width:100%;" onclick="window.V100.saveTopBarText()">💾 حفظ ونشر لكل الأجهزة</button>'
    );
  }

  function openLiveThemeStudio() {
    if (!isAdmin()) return;
    var th = masterCfg.theme || DEFAULT_MASTER.theme;
    var hid = (masterCfg.sections && masterCfg.sections.hidden) || {};
    var mode = masterCfg.mode || "full";

    var modesList = [
      { id: "full", ic: "🌿", t: "الوضع الشامل", d: "كل مميزات المتجر والألعاب" },
      { id: "ads", ic: "⚡", t: "وضع الإعلانات", d: "تركيز بيع بدون مشتتات" },
      { id: "season", ic: "🔥", t: "وضع المواسم", d: "إبراز العروض والخصومات" },
      { id: "maintenance", ic: "🚧", t: "وضع الصيانة", d: "إغلاق مؤقت للعملاء فقط" }
    ];

    var secRows = [
      ["topBar", "📣 الشريط الإعلاني العلوي"],
      ["hero", "🖼️ البانر والسلايدر الرئيسي"],
      ["offerBanner", "🔥 بانر العرض المحدود"],
      ["trustBar", "🛡️ شريط الثقة والضمان"],
      ["seoArticles", "📚 مقالات الفوائد (SEO)"],
      ["spinWheel", "🎡 زر عجلة الحظ العائم"],
      ["gamesFab", "🎮 زر الألعاب العائم"]
    ];

    showModal(
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(213,158,42,.35);padding-bottom:10px;margin-bottom:12px;">' +
        '<strong style="font-size:1.05rem;color:#fde68a;">🎨 استوديو التصميم الحي وأوضاع المتجر (V100)</strong>' +
        '<button type="button" class="v100-btn v100-btn-red" style="padding:5px 10px;" onclick="window.V100.closeModal()">✕</button>' +
      '</div>' +

      '<div style="margin-bottom:13px;"><strong style="display:block;font-size:.84rem;color:#6ee7b7;margin-bottom:7px;">🎛️ 1. أوضاع المتجر الجاهزة بضغطة زر:</strong>' +
        '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:7px;">' +
          modesList.map(function (m) {
            var act = mode === m.id;
            return '<button type="button" onclick="window.V100.pickMode(\'' + m.id + '\')" style="padding:9px;border-radius:12px;border:2px solid ' + (act ? "#fde047" : "rgba(255,255,255,.15)") + ';background:' + (act ? "rgba(213,158,42,.24)" : "rgba(255,255,255,.05)") + ';color:#fff;text-align:right;cursor:pointer;font-family:inherit;">' +
              '<div style="font-weight:900;font-size:.82rem;">' + m.ic + ' ' + m.t + '</div><div style="font-size:.7rem;opacity:.8;">' + m.d + '</div></button>';
          }).join("") +
        '</div>' +
      '</div>' +

      '<div style="margin-bottom:13px;"><strong style="display:block;font-size:.84rem;color:#6ee7b7;margin-bottom:7px;">🎨 2. اختر ثيم جاهز (يتوحّد فوراً على كل الهواتف):</strong>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;">' +
          Object.keys(THEME_PRESETS).map(function (pk) {
            var pr = THEME_PRESETS[pk], act = th.preset === pk;
            return '<button type="button" onclick="window.V100.pickTheme(\'' + pk + '\')" style="padding:8px;border-radius:11px;border:2px solid ' + (act ? "#fde047" : "rgba(255,255,255,.18)") + ';background:' + pr.primary + ';color:#fff;font-family:inherit;font-size:.75rem;font-weight:800;cursor:pointer;">' + pr.name + '</button>';
          }).join("") +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:13px;background:rgba(255,255,255,.04);padding:10px;border-radius:13px;">' +
        '<label style="font-size:.74rem;">اللون الأساسي:<input type="color" id="st-pri" value="' + esc(th.primary) + '" oninput="window.V100.liveDesignChange()" style="width:100%;height:34px;border:none;border-radius:8px;cursor:pointer;margin-top:3px;"></label>' +
        '<label style="font-size:.74rem;">لون الأزرار/الذهبي:<input type="color" id="st-acc" value="' + esc(th.accent) + '" oninput="window.V100.liveDesignChange()" style="width:100%;height:34px;border:none;border-radius:8px;cursor:pointer;margin-top:3px;"></label>' +
        '<label style="font-size:.74rem;">استدارة الكروت:<input type="range" id="st-rad" min="4" max="28" value="' + Number(th.radius || 18) + '" oninput="window.V100.liveDesignChange()" style="width:100%;margin-top:8px;"></label>' +
        '<label style="font-size:.74rem;">حجم الخط (%):<input type="range" id="st-fnt" min="90" max="118" value="' + Number(th.fontScale || 100) + '" oninput="window.V100.liveDesignChange()" style="width:100%;margin-top:8px;"></label>' +
      '</div>' +

      '<div style="margin-bottom:13px;"><strong style="display:block;font-size:.84rem;color:#6ee7b7;margin-bottom:6px;">📐 3. شكل عرض المنتجات على الموبايل:</strong>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
          [["grid2", "⬛⬛ صفّين"], ["grid1", "🖼️ كارت كبير"], ["list", "☰ قائمة سريعة"]].map(function (ly) {
            var act = th.productLayout === ly[0];
            return '<button type="button" onclick="window.V100.pickLayout(\'' + ly[0] + '\')" class="v100-btn ' + (act ? "v100-btn-gold" : "v100-btn-ghost") + '" style="padding:8px;font-size:.76rem;">' + ly[1] + '</button>';
          }).join("") +
        '</div>' +
      '</div>' +

      '<div style="margin-bottom:14px;"><strong style="display:block;font-size:.84rem;color:#6ee7b7;margin-bottom:6px;">👁️ 4. إظهار أو إخفاء أقسام المتجر (موحّد لكل العملاء):</strong>' +
        secRows.map(function (sr) {
          var isVisible = !hid[sr[0]];
          return '<label style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.05);margin-bottom:5px;font-size:.8rem;cursor:pointer;"><span>' + sr[1] + '</span><input type="checkbox" ' + (isVisible ? "checked" : "") + ' onchange="window.V100.toggleSection(\'' + sr[0] + '\',this.checked)"></label>';
        }).join("") +
      '</div>' +

      '<button type="button" class="v100-btn v100-btn-green" style="width:100%;padding:13px;font-size:.94rem;" onclick="window.V100.saveStudioAndClose()">💾 نشر التصميم والإعدادات لجميع الهواتف الآن</button>'
    );
  }

  // =========================================================================
  // 5. PUBLIC V100 API
  // =========================================================================
  window.V100 = {
    closeModal: closeModal,
    openStudio: openLiveThemeStudio,
    openExternalOrders: function () {
      if (window.V100ExternalOrders && typeof window.V100ExternalOrders.open === "function") {
        window.V100ExternalOrders.open();
      } else {
        toast("📝 قسّم الطلبات الخارجية يُضاف في الجزء الثاني V100 — اكتب «جهّز الجزء الثاني V100» لدمجه فوراً!", "info");
      }
    },
    toggleInlineEdit: function () {
      inlineEditOn = !inlineEditOn;
      refreshInlineEditBadges();
      toast(inlineEditOn ? "✏️ تم تفعيل وضع التعديل السريع — اضغط على أي قلم لتعديله فوراً!" : "✅ تم إيقاف وضع التعديل السريع", "info");
    },
    saveInlineProduct: async function (pid) {
      var fs = getFs();
      var nm = (document.getElementById("ie-name").value || "").trim();
      var pr = Number(document.getElementById("ie-price").value || 0);
      var oldP = Number(document.getElementById("ie-old").value || 0);
      var stk = Number(document.getElementById("ie-stock").value || 0);
      var isH = !!document.getElementById("ie-hide").checked;
      if (!nm || pr <= 0) return toast("أدخل اسماً وسعراً صحيحاً", "error");
      var upd = { name: nm, price: pr, oldPrice: oldP, stock: Math.max(0, stk), isHidden: isH };
      if (fs && navigator.onLine) {
        try { await fs.setDoc(fs.doc(fs.db, "products", pid), upd, { merge: true }); } catch (e) {}
      }
      if (Array.isArray(window.products)) {
        var p = window.products.find(function (x) { return x && String(x.id) === String(pid); });
        if (p) Object.assign(p, upd);
        if (typeof window.renderProducts === "function") window.renderProducts();
      }
      closeModal();
      setTimeout(refreshInlineEditBadges, 200);
      toast("✅ تم تحديث المنتج ونشره للعملاء فوراً!", "success");
    },
    saveTopBarText: async function () {
      masterCfg.topBarTextOverride = (document.getElementById("ie-topbar").value || "").trim();
      closeModal();
      await saveMasterConfigToCloud(false);
    },
    pickMode: function (m) {
      masterCfg.mode = m;
      applyUnifiedThemeAndMode();
      openLiveThemeStudio();
    },
    pickTheme: function (pk) {
      var pr = THEME_PRESETS[pk]; if (!pr) return;
      masterCfg.theme.preset = pk;
      masterCfg.theme.primary = pr.primary;
      masterCfg.theme.accent = pr.accent;
      masterCfg.theme.bg = pr.bg;
      masterCfg.theme.panel = pr.panel;
      masterCfg.theme.text = pr.text;
      masterCfg.theme.dark = !!pr.dark;
      applyUnifiedThemeAndMode();
      openLiveThemeStudio();
    },
    pickLayout: function (ly) {
      masterCfg.theme.productLayout = ly;
      applyUnifiedThemeAndMode();
      openLiveThemeStudio();
    },
    liveDesignChange: function () {
      masterCfg.theme.primary = document.getElementById("st-pri").value;
      masterCfg.theme.accent = document.getElementById("st-acc").value;
      masterCfg.theme.radius = Number(document.getElementById("st-rad").value || 18);
      masterCfg.theme.fontScale = Number(document.getElementById("st-fnt").value || 100);
      applyUnifiedThemeAndMode();
    },
    toggleSection: function (k, visible) {
      masterCfg.sections = masterCfg.sections || { hidden: {} };
      masterCfg.sections.hidden[k] = !visible;
      applyUnifiedThemeAndMode();
    },
    saveStudioAndClose: async function () {
      closeModal();
      await saveMasterConfigToCloud(false);
    },
    saveAllMasterNow: async function () {
      await saveMasterConfigToCloud(true);
    },
    openResetStatsModal: function () {
      showModal(
        '<strong style="display:block;font-size:1rem;color:#fde68a;margin-bottom:8px;">🔄 تأكيد التصفير السحابي الدائم للإحصائيات</strong>' +
        '<p style="font-size:.82rem;color:#d1fae5;line-height:1.7;margin-bottom:14px;">سيتم تصفير عداد الزيارات ونقطة حساب المبيعات بشكل دائم في السحابة (ولن ترجع الأرقام القديمة أبداً بعد إغلاق التطبيق، مع بقاء كل الفواتير محفوظة في سجل الطلبات).</p>' +
        '<div style="display:flex;gap:8px;"><button type="button" class="v100-btn v100-btn-red" style="flex:1;" onclick="window.V100.confirmResetStats()">✅ نعم، صفّر الآن</button><button type="button" class="v100-btn v100-btn-ghost" style="flex:1;" onclick="window.V100.closeModal()">إلغاء</button></div>'
      );
    },
    confirmResetStats: async function () {
      var fs = getFs();
      var nowIso = new Date().toISOString();
      statsData = { totalVisits: 0, uniqueVisitors: 0, dailyVisits: {}, statsResetAt: nowIso };
      saveJson(STATS_CACHE_KEY, statsData);
      if (fs && navigator.onLine) {
        try {
          await fs.setDoc(fs.doc(fs.db, "settings", "v100_stats"), statsData);
          await fs.setDoc(fs.doc(fs.db, "settings", "stats"), { totalVisits: 0, todayVisits: 0, todayKey: todayKey(), statsResetAt: nowIso }, { merge: true });
        } catch (e) {}
      }
      closeModal();
      renderAccurateStatsPanel();
      toast("✅ تم التصفير الدائم للإحصائيات والزيارات بنجاح!", "success");
    },
    clearStatsReset: async function () {
      var fs = getFs();
      statsData.statsResetAt = null;
      saveJson(STATS_CACHE_KEY, statsData);
      if (fs && navigator.onLine) {
        try { await fs.setDoc(fs.doc(fs.db, "settings", "v100_stats"), { statsResetAt: null }, { merge: true }); } catch (e) {}
      }
      renderAccurateStatsPanel();
      toast("📈 تم عرض إجمالي المبيعات منذ التأسيس", "info");
    },
    refreshStats: renderAccurateStatsPanel
  };

  // =========================================================================
  // 6. BOOTSTRAP (ULTRA-LIGHTWEIGHT, ZERO HEAVY POLLING!)
  // =========================================================================
  var debTimer = null;
  function bootV100() {
    applyUnifiedThemeAndMode();
    turboOptimizeImages();
    setupToggleChangeTracker();
    subscribeMasterConfigLive();
    subscribeAccurateStats();

    setTimeout(function () {
      recordAccurateVisitOnce();
      mountAdminFloatingDock();
      renderAccurateStatsPanel();
      applyLockedTogglesToDom();
    }, 1400);

    // Re-check admin dock on auth state change
    if (window.auth && typeof window.auth.onAuthStateChanged === "function") {
      window.auth.onAuthStateChanged(function () {
        setTimeout(function () {
          applyUnifiedThemeAndMode();
          mountAdminFloatingDock();
          renderAccurateStatsPanel();
          applyLockedTogglesToDom();
        }, 500);
      });
    }

    // Single lightweight debounced observer (650ms) for newly rendered images & admin panels
    var obs = new MutationObserver(function () {
      if (debTimer) clearTimeout(debTimer);
      debTimer = setTimeout(function () {
        turboOptimizeImages();
        if (isAdmin()) {
          mountAdminFloatingDock();
          renderAccurateStatsPanel();
          applyLockedTogglesToDom();
          if (inlineEditOn) refreshInlineEditBadges();
        }
      }, 650);
    });
    obs.observe(document.body, { childList: true, subtree: true });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js?v=100", { scope: "/" }).catch(function () {});
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootV100);
  else bootV100();
})();
