/* ============================================================================
   Zait Store V100 — External Orders Manager + Strict One-Time Map Link +
   Public Order Number Tracker (Zero Impact on Store Load Speed!)
   ============================================================================ */
(function () {
  "use strict";
  if (window.__ZAIT_V100_EXT_ORDERS__) return;
  window.__ZAIT_V100_EXT_ORDERS__ = true;

  var CLOUD_NAME = "jj2qrpnb";
  var CLOUD_PRESET = "bfu87mf0";
  var LOCAL_EXT_KEY = "zait_v100_ext_orders_cache";
  var USED_TOKENS_LOCAL_KEY = "zait_v100_used_loc_tokens";

  var EGYPT_GOVS = [
    ["القاهرة", 55], ["الجيزة", 55], ["الإسكندرية", 65], ["الشرقية", 60],
    ["الدقهلية", 65], ["القليوبية", 60], ["الغربية", 65], ["المنوفية", 65],
    ["البحيرة", 65], ["كفر الشيخ", 65], ["دمياط", 65], ["بورسعيد", 70],
    ["الإسماعيلية", 70], ["السويس", 70], ["شمال سيناء", 75], ["جنوب سيناء", 80],
    ["الفيوم", 75], ["بني سويف", 75], ["المنيا", 80], ["أسيوط", 85],
    ["سوهاج", 85], ["قنا", 85], ["الأقصر", 90], ["أسوان", 95],
    ["البحر الأحمر", 95], ["الوادي الجديد", 95], ["مطروح", 85]
  ];

  var ORDER_STATUSES = [
    "قيد المراجعة",
    "جاري التجهيز",
    "جاهز للمندوب",
    "تم الشحن",
    "تم التوصيل ✅",
    "مرتجع",
    "ملغى"
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function egp(n) { return Number(n || 0).toLocaleString("ar-EG") + " ج"; }
  function getFs() {
    var h = window.__V100_FS__ || window.__V96_FS__ || {};
    return (h.db && h.doc && h.setDoc && h.getDoc) ? h : null;
  }
  function getUser() { return window.currentUser || (window.auth && window.auth.currentUser) || null; }
  function isAdmin() {
    try {
      if (typeof window.isCurrentUserAdmin !== "undefined" && window.isCurrentUserAdmin) return true;
      var u = getUser();
      var em = u && u.email ? String(u.email).toLowerCase().trim() : "";
      return em === "aw734622@gmail.com" || em === "mhmwdaltahrahmdwayl@gmail.com";
    } catch (e) { return false; }
  }
  function getStoreWa() {
    var s = window.storeSettings || {};
    return String(s.whatsappNumber || "201018631768").replace(/\D/g, "");
  }
  function toast(msg, type) {
    if (typeof window.showToast === "function") {
      try { window.showToast(msg, type || "info"); return; } catch (e) {}
    }
    var old = document.getElementById("v100-ext-toast");
    if (old) old.remove();
    var d = document.createElement("div");
    d.id = "v100-ext-toast";
    d.textContent = msg;
    d.style.cssText = "position:fixed;bottom:86px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#10321f;color:#fde68a;border:1.5px solid #d59e2a;padding:10px 18px;border-radius:14px;font-weight:800;font-size:13px;box-shadow:0 12px 30px rgba(0,0,0,.48);direction:rtl;max-width:92vw;text-align:center;";
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.remove(); }, 3200);
  }
  function copySafe(text, msg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0;top:-999px;";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast(msg || "📋 تم النسخ بنجاح!", "success"); } catch (e) { toast("حدد النص وانسخه يدوياً", "info"); }
    ta.remove();
  }
  function genToken(prefix) {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var s = "";
    for (var i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return (prefix || "LOC") + "-" + s;
  }
  function genOrderNumber() {
    var d = new Date();
    var dayPart = String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    var rnd = Math.floor(1000 + Math.random() * 9000);
    return "EXT-" + dayPart + "-" + rnd;
  }

  // =========================================================================
  // 1. SHARED CSS FOR EXTERNAL ORDERS, ONE-TIME MAP PAGE & PUBLIC TRACKER
  // =========================================================================
  function ensureExtCss() {
    if (document.getElementById("v100-ext-css")) return;
    var s = document.createElement("style");
    s.id = "v100-ext-css";
    s.textContent = [
      ".ext-ov{position:fixed;inset:0;z-index:2147483400;background:rgba(4,14,9,.9);backdrop-filter:blur(10px);display:none;align-items:center;justify-content:center;padding:0;direction:rtl;font-family:'Cairo',system-ui,sans-serif}",
      ".ext-ov.open{display:flex!important}",
      ".ext-shell{width:100%;max-width:860px;height:100dvh;max-height:100dvh;background:#0a1d13;color:#f3faf5;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 28px 70px rgba(0,0,0,.7)}",
      "@media(min-width:700px){.ext-ov{padding:14px}.ext-shell{height:min(93dvh,880px);border-radius:24px;border:2px solid #d59e2a}}",
      ".ext-head{background:linear-gradient(135deg,#0d2a1b,#19492f);padding:12px 15px;border-bottom:2px solid #d59e2a;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0}",
      ".ext-tabs{display:flex;gap:6px;padding:10px 14px 0;background:#08170f;border-bottom:1px solid rgba(213,158,42,.25);flex-shrink:0}",
      ".ext-tab{padding:9px 14px;border-radius:12px 12px 0 0;border:1.5px solid transparent;border-bottom:none;background:transparent;color:#9ec0ac;font-family:inherit;font-size:.82rem;font-weight:900;cursor:pointer}",
      ".ext-tab.active{background:#0f2b1c;color:#fde68a;border-color:rgba(213,158,42,.55)}",
      ".ext-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 15px 28px}",
      ".ext-card{background:#10291b;border:1.5px solid rgba(213,158,42,.35);border-radius:16px;padding:13px;margin-bottom:12px}",
      ".ext-card h4{margin:0 0 9px;color:#fde68a;font-size:.9rem;font-weight:900;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}",
      ".ext-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",
      "@media(max-width:520px){.ext-grid2{grid-template-columns:1fr}}",
      ".ext-inp,.ext-sel,.ext-txt{width:100%;padding:9px 11px;border-radius:11px;border:1.5px solid rgba(213,158,42,.38);background:#07150d;color:#fff;font-family:inherit;font-size:.84rem;font-weight:700;box-sizing:border-box;margin-bottom:8px;outline:none}",
      ".ext-inp:focus,.ext-sel:focus,.ext-txt:focus{border-color:#fde047}",
      ".ext-btn{border:none;border-radius:11px;padding:9px 13px;font-family:inherit;font-size:.81rem;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:transform .12s;text-decoration:none}",
      ".ext-btn:active{transform:scale(.96)}",
      ".ext-btn-gold{background:linear-gradient(135deg,#f6d578,#c9911d);color:#08160e}",
      ".ext-btn-green{background:linear-gradient(135deg,#22c55e,#15803d);color:#fff}",
      ".ext-btn-cyan{background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#fff}",
      ".ext-btn-red{background:#dc2626;color:#fff}",
      ".ext-btn-ghost{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.22)}",
      ".ext-item-row{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:12px;background:#07160e;border:1px solid rgba(213,158,42,.25);margin-bottom:7px}",
      ".ext-item-row img{width:44px;height:44px;border-radius:9px;object-fit:cover;border:1px solid #d59e2a;flex-shrink:0}",
      ".ext-badge{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:99px;font-size:.72rem;font-weight:900}",
      ".ext-badge-ok{background:rgba(22,163,74,.22);color:#86efac;border:1px solid #4ade80}",
      ".ext-badge-wait{background:rgba(245,158,11,.2);color:#fde68a;border:1px solid #f59e0b}",
      ".ext-badge-lock{background:rgba(220,38,38,.22);color:#fca5a5;border:1px solid #ef4444}",
      /* Customer One-Time Map Page & Public Order Tracker Overlay */
      "#v100-public-overlay{position:fixed;inset:0;z-index:2147483550;background:radial-gradient(circle at top,#143a25,#05100a 72%);color:#f3faf5;overflow-y:auto;padding:16px;direction:rtl;font-family:'Cairo',system-ui,sans-serif;display:flex;align-items:flex-start;justify-content:center}",
      ".pub-card{width:100%;max-width:560px;background:#0b2014;border:2px solid #e5b84b;border-radius:24px;padding:20px 16px;box-shadow:0 26px 65px rgba(0,0,0,.72);margin:10px auto}",
      "#v100-cust-map{width:100%;height:300px;border-radius:16px;border:2px solid #d59e2a;margin:10px 0;background:#07150d;z-index:1}",
      ".trk-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:14px 0}",
      ".trk-step{text-align:center;padding:8px 4px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);font-size:.7rem;font-weight:800;opacity:.45}",
      ".trk-step.done{background:rgba(22,163,74,.24);border-color:#4ade80;color:#bbf7d0;opacity:1}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // Lazy load Leaflet ONLY when the customer actually opens the one-time map link!
  function loadLeafletLazy() {
    if (window.L) return Promise.resolve(window.L);
    return new Promise(function (resolve) {
      if (!document.getElementById("v100-leaflet-css")) {
        var lnk = document.createElement("link");
        lnk.id = "v100-leaflet-css";
        lnk.rel = "stylesheet";
        lnk.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(lnk);
      }
      var sc = document.createElement("script");
      sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      sc.onload = function () { resolve(window.L || null); };
      sc.onerror = function () { resolve(null); };
      document.head.appendChild(sc);
    });
  }

  async function uploadToCloudinary(file) {
    var s = window.storeSettings || {};
    var cn = (s.cloudinaryCloudName || CLOUD_NAME).trim();
    var pr = (s.cloudinaryUploadPreset || CLOUD_PRESET).trim();
    var fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", pr);
    var res = await fetch("https://api.cloudinary.com/v1_1/" + encodeURIComponent(cn) + "/image/upload", { method: "POST", body: fd });
    var j = await res.json();
    if (!res.ok || !j.secure_url) throw new Error((j.error && j.error.message) || "فشل رفع الصورة");
    return j.secure_url;
  }

  // =========================================================================
  // 2. FIRESTORE HELPERS FOR ONE-TIME MAP TOKENS & PUBLIC ORDER TRACKER
  //    Uses `chats/appeal_loc_{TOKEN}` so guests can read/submit 100% cleanly
  //    with existing Firestore rules (ZERO permission errors!), AND
  //    `settings/v100_track_{ORDER_NUM}` for instant guest order tracking!
  // =========================================================================
  function tokenDocRef(fs, token) {
    return fs.doc(fs.db, "chats", "appeal_loc_" + String(token).trim());
  }
  function trackDocRef(fs, orderNum) {
    return fs.doc(fs.db, "settings", "v100_track_" + String(orderNum).trim().toUpperCase().replace(/[^A-Z0-9-]/g, ""));
  }

  function isTokenLocallyUsed(token) {
    try {
      var m = JSON.parse(localStorage.getItem(USED_TOKENS_LOCAL_KEY) || "{}");
      return !!m[token];
    } catch (e) { return false; }
  }
  function markTokenLocallyUsed(token) {
    try {
      var m = JSON.parse(localStorage.getItem(USED_TOKENS_LOCAL_KEY) || "{}");
      m[token] = Date.now();
      localStorage.setItem(USED_TOKENS_LOCAL_KEY, JSON.stringify(m));
    } catch (e) {}
  }

  function waitForFs(maxMs) {
    return new Promise(function (resolve) {
      var fs0 = getFs();
      if (fs0) return resolve(fs0);
      var elapsed = 0;
      var iv = setInterval(function () {
        elapsed += 120;
        var fs = getFs();
        if (fs || elapsed >= (maxMs || 6500)) {
          clearInterval(iv);
          resolve(fs || null);
        }
      }, 120);
    });
  }

  // =========================================================================
  // 3. CUSTOMER ONE-TIME LOCATION CAPTURE PAGE (?ext_loc=TOKEN)
  //    STRICT SINGLE-USE: Once submitted or revoked, map NEVER shows again!
  // =========================================================================
  async function launchCustomerOneTimeMapPage(token) {
    ensureExtCss();
    var ov = document.getElementById("v100-public-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "v100-public-overlay";
      document.body.appendChild(ov);
    }

    function showExpiredScreen(title, msg) {
      var wa = getStoreWa();
      var waTxt = "أهلاً متجر زيت الشجرة المباركة 🌿، رابط تحديد الموقع (" + token + ") انتهى وأرغب في رابط جديد لتعديل موقعي.";
      ov.innerHTML =
        '<div class="pub-card" style="text-align:center;">' +
          '<div style="font-size:3.4rem;margin-bottom:8px;">🔒</div>' +
          '<h2 style="margin:0 0 8px;color:#fca5a5;font-size:1.25rem;font-weight:900;">' + esc(title) + '</h2>' +
          '<p style="font-size:.86rem;color:#d1fae5;line-height:1.85;margin:0 0 18px;">' + esc(msg) + '</p>' +
          '<a href="https://wa.me/' + wa + '?text=' + encodeURIComponent(waTxt) + '" target="_blank" rel="noopener" class="ext-btn ext-btn-green" style="width:100%;padding:13px;font-size:.9rem;margin-bottom:9px;">💬 تواصل مع الإدارة لطلب رابط جديد</a>' +
          '<a href="/" class="ext-btn ext-btn-ghost" style="width:100%;padding:11px;">🏠 العودة إلى متجر زيت الشجرة المباركة</a>' +
        '</div>';
    }

    // Immediate local lock check before anything else!
    if (isTokenLocallyUsed(token)) {
      return showExpiredScreen(
        "انتهت صلاحية رابط الخريطة (استخدام مرة واحدة)",
        "تم استخدام هذا الرابط وتسجيل موقعك بنجاح بالفعل، ولحماية طلبك من أي تلاعب تم إغلاق الرابط نهائياً. إذا أردت تعديل العنوان، تواصل مع الإدارة لإرسال رابط جديد."
      );
    }

    ov.innerHTML = '<div class="pub-card" style="text-align:center;padding:32px;"><div style="font-size:2.4rem;">📍</div><h3 style="color:#fde68a;">جاري التحقق من صلاحية الرابط الآمن...</h3></div>';

    var fs = await waitForFs(7000);
    if (!fs) {
      return showExpiredScreen("تعذر الاتصال بالخادم", "يرجى التأكد من اتصالك بالإنترنت والمحاولة مجدداً.");
    }

    var docData = null;
    try {
      var snap = await fs.getDoc(tokenDocRef(fs, token));
      if (!snap || !snap.exists()) {
        return showExpiredScreen("الرابط غير صالح أو غير موجود", "تأكد من الرابط المرسل إليك أو اطلب رابطاً جديداً من الإدارة.");
      }
      docData = snap.data() || {};
    } catch (e) {
      return showExpiredScreen("تعذر فتح الرابط", "تحقق من اتصال الإنترنت ثم أعد المحاولة.");
    }

    // STRICT ONE-TIME SECURITY CHECKS!
    var now = Date.now();
    if (docData.used === true || docData.status === "used" || docData.status === "revoked") {
      markTokenLocallyUsed(token);
      return showExpiredScreen(
        "🔒 هذا الرابط منتهي الصلاحية (تم استخدامه مسبقاً)",
        "هذا الرابط مخصص للاستخدام مرة واحدة فقط وقد انتهى بالفعل ولا يمكن عرض الخريطة مرة أخرى. إذا رغبت في تعديل موقعك أو عنوانك، تواصل مع الإدارة لإرسال رابط جديد لك."
      );
    }
    if (docData.expiresAt && now > Number(docData.expiresAt)) {
      return showExpiredScreen(
        "⌛ انتهت مهلة صلاحية هذا الرابط",
        "مرّ وقت طويل على إنشاء هذا الرابط. يرجى التواصل مع الإدارة لإرسال رابط جديد لتحديد موقعك."
      );
    }

    // Valid unused token! Render clean single-use map picker!
    var custTitle = docData.customerName ? ("أهلاً أ/ " + docData.customerName) : "أهلاً بك في متجر زيت الشجرة المباركة 🌿";
    ov.innerHTML =
      '<div class="pub-card">' +
        '<div style="text-align:center;margin-bottom:10px;">' +
          '<span class="ext-badge ext-badge-wait" style="margin-bottom:6px;">🔒 رابط آمن للاستخدام مرة واحدة فقط</span>' +
          '<h2 style="margin:4px 0;color:#fde68a;font-size:1.18rem;font-weight:900;">📍 تحديد موقع التوصيل لطلبك</h2>' +
          '<p style="font-size:.8rem;color:#bbf7d0;margin:0;">' + esc(custTitle) + ' — اضغط زر تحديد موقعي تلقائياً أو حرّك الدبوس على منزلك ثم اضغط تأكيد:</p>' +
        '</div>' +

        '<button type="button" id="pub-gps-btn" class="ext-btn ext-btn-cyan" style="width:100%;padding:12px;font-size:.9rem;margin-bottom:8px;">📡 حدد موقعي الحالي تلقائياً (GPS)</button>' +
        '<div id="v100-cust-map"></div>' +
        '<div id="pub-coords-lbl" style="font-size:.76rem;color:#fde68a;font-weight:800;text-align:center;margin-bottom:10px;">انقر على الخريطة أو اسحب الدبوس لتحديد موقعك بدقة</div>' +

        '<div class="ext-grid2">' +
          '<div><label style="font-size:.74rem;color:#bbf7d0;">المحافظة:</label><select id="pub-gov" class="ext-sel">' +
            EGYPT_GOVS.map(function (g) { return '<option value="' + g[0] + '">' + g[0] + '</option>'; }).join("") +
          '</select></div>' +
          '<div><label style="font-size:.74rem;color:#bbf7d0;">المدينة / المركز:</label><input id="pub-city" class="ext-inp" placeholder="مثال: مدينة نصر / فاقوس..."></div>' +
        '</div>' +
        '<label style="font-size:.74rem;color:#bbf7d0;">تفاصيل العنوان (الشارع / العمارة / الدور / علامة مميزة):</label>' +
        '<textarea id="pub-details" class="ext-txt" rows="2" placeholder="مثال: شارع 9 بجوار صيدلية ... الدور الثالث"></textarea>' +

        '<div style="background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);border-radius:12px;padding:9px 11px;font-size:.75rem;color:#fde68a;margin-bottom:12px;line-height:1.6;">' +
          '⚠️ <b>تنبيه أمان:</b> بمجرد الضغط على «تأكيد وإرسال موقعي» سيُحفظ الموقع في طلبك <b>وينتهي هذا الرابط فوراً للأبد</b> لمنع أي تعديل غير مصرح به.' +
        '</div>' +

        '<button type="button" id="pub-confirm-btn" class="ext-btn ext-btn-gold" style="width:100%;padding:14px;font-size:.96rem;">✅ تأكيد وإرسال موقعي (إنهاء الرابط)</button>' +
      '</div>';

    var pickedLat = 30.0444, pickedLng = 31.2357, hasPicked = false;
    var mapObj = null, markerObj = null;

    function updateCoordsUI(lat, lng, autoGeocode) {
      pickedLat = Number(lat); pickedLng = Number(lng); hasPicked = true;
      var lbl = document.getElementById("pub-coords-lbl");
      if (lbl) lbl.textContent = "✅ تم التقاط الإحداثيات: " + pickedLat.toFixed(5) + " , " + pickedLng.toFixed(5);
      if (autoGeocode) {
        fetch("https://nominatim.openstreetmap.org/reverse?format=json&accept-language=ar&lat=" + pickedLat + "&lon=" + pickedLng)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (!d || !d.address) return;
            var a = d.address;
            var city = a.city || a.town || a.village || a.suburb || a.county || "";
            var road = [a.road, a.neighbourhood, a.suburb].filter(Boolean).join(" - ");
            var cityInp = document.getElementById("pub-city");
            var detInp = document.getElementById("pub-details");
            if (cityInp && !cityInp.value && city) cityInp.value = city;
            if (detInp && !detInp.value && (road || d.display_name)) detInp.value = road || d.display_name.split(",").slice(0, 3).join(" - ");
            // Match Egyptian governorate automatically
            var fullStr = String(d.display_name || "") + " " + String(a.state || "");
            var govSel = document.getElementById("pub-gov");
            if (govSel) {
              for (var i = 0; i < EGYPT_GOVS.length; i++) {
                if (fullStr.indexOf(EGYPT_GOVS[i][0]) > -1) { govSel.value = EGYPT_GOVS[i][0]; break; }
              }
            }
          }).catch(function () {});
      }
    }

    // Boot interactive Leaflet Map
    loadLeafletLazy().then(function (L) {
      var mapDiv = document.getElementById("v100-cust-map");
      if (!L || !mapDiv) return;
      mapObj = L.map(mapDiv).setView([pickedLat, pickedLng], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(mapObj);
      markerObj = L.marker([pickedLat, pickedLng], { draggable: true }).addTo(mapObj);
      markerObj.on("dragend", function () {
        var pos = markerObj.getLatLng();
        updateCoordsUI(pos.lat, pos.lng, true);
      });
      mapObj.on("click", function (ev) {
        markerObj.setLatLng(ev.latlng);
        updateCoordsUI(ev.latlng.lat, ev.latlng.lng, true);
      });
    });

    // GPS Auto-Locate button
    document.getElementById("pub-gps-btn").onclick = function () {
      var btn = this;
      if (!navigator.geolocation) return toast("متصفحك لا يدعم GPS — حدد موقعك على الخريطة يدوياً", "error");
      btn.disabled = true; btn.textContent = "⏳ جاري تحديد موقعك بدقة...";
      navigator.geolocation.getCurrentPosition(function (pos) {
        btn.disabled = false; btn.textContent = "✅ تم تحديد موقعك على الخريطة!";
        var la = pos.coords.latitude, ln = pos.coords.longitude;
        if (mapObj && markerObj) { mapObj.setView([la, ln], 16); markerObj.setLatLng([la, ln]); }
        updateCoordsUI(la, ln, true);
      }, function () {
        btn.disabled = false; btn.textContent = "📡 حدد موقعي الحالي تلقائياً (GPS)";
        toast("يرجى السماح بصلاحية الموقع أو النقر مباشرة على مكانك بالخريطة", "error");
      }, { enableHighAccuracy: true, timeout: 10000 });
    };

    // Confirm & Permanently Burn the Single-Use Token!
    document.getElementById("pub-confirm-btn").onclick = async function () {
      var btn = this;
      var gov = (document.getElementById("pub-gov").value || "").trim();
      var city = (document.getElementById("pub-city").value || "").trim();
      var details = (document.getElementById("pub-details").value || "").trim();
      if (!hasPicked && !details) {
        return toast("يرجى تحديد موقعك على الخريطة أو كتابة تفاصيل العنوان أولاً", "error");
      }
      btn.disabled = true; btn.textContent = "⏳ جاري حفظ موقعك وإغلاق الرابط...";

      try {
        // Double-check token wasn't used or revoked right before writing!
        var freshSnap = await fs.getDoc(tokenDocRef(fs, token));
        var fresh = freshSnap && freshSnap.exists() ? freshSnap.data() : null;
        if (!fresh || fresh.used === true || fresh.status === "used" || fresh.status === "revoked") {
          markTokenLocallyUsed(token);
          return showExpiredScreen("🔒 الرابط انتهى بالفعل", "هذا الرابط تم استخدامه أو إلغاؤه مسبقاً.");
        }

        var mapLink = hasPicked ? ("https://www.google.com/maps?q=" + pickedLat.toFixed(6) + "," + pickedLng.toFixed(6)) : "";
        await fs.setDoc(tokenDocRef(fs, token), {
          status: "used",
          used: true,
          usedAt: new Date().toISOString(),
          location: {
            lat: hasPicked ? pickedLat : null,
            lng: hasPicked ? pickedLng : null,
            mapLink: mapLink,
            governorate: gov,
            city: city,
            details: details
          }
        }, { merge: true });

        // Immediately lock locally & clean URL so refreshing NEVER shows the map again!
        markTokenLocallyUsed(token);
        try { history.replaceState({}, "", location.pathname); } catch (e) {}

        // Show clean permanent success + locked screen
        ov.innerHTML =
          '<div class="pub-card" style="text-align:center;">' +
            '<div style="font-size:3.5rem;margin-bottom:8px;">✅📍</div>' +
            '<h2 style="margin:0 0 8px;color:#86efac;font-size:1.3rem;font-weight:900;">تم استلام موقعك وتسجيله في طلبك بنجاح!</h2>' +
            '<p style="font-size:.85rem;color:#d1fae5;line-height:1.8;margin:0 0 14px;">تم إرسال إحداثيات موقعك وتفاصيل العنوان مباشرة إلى إدارة <b>متجر زيت الشجرة المباركة</b>، وتم <b>إغلاق هذا الرابط نهائياً 🔒</b> لحماية بياناتك.</p>' +
            '<div class="ext-card" style="text-align:right;font-size:.8rem;">' +
              '<div>📍 <b>المحافظة:</b> ' + esc(gov) + (city ? (" — " + esc(city)) : "") + '</div>' +
              (details ? '<div style="margin-top:4px;">🏠 <b>التفاصيل:</b> ' + esc(details) + '</div>' : '') +
            '</div>' +
            '<p style="font-size:.76rem;color:#fde68a;margin-bottom:14px;">لو احتجت تعدّل أي بيانات لاحقاً، تواصل معنا على واتساب وسنرسل لك رابطاً جديداً.</p>' +
            '<a href="/" class="ext-btn ext-btn-gold" style="width:100%;padding:13px;">🌿 تصفح متجر زيت الشجرة المباركة</a>' +
          '</div>';
      } catch (err) {
        btn.disabled = false; btn.textContent = "✅ تأكيد وإرسال موقعي (إنهاء الرابط)";
        toast("❌ تعذر الإرسال، تحقق من اتصال الإنترنت وحاول مرة أخرى", "error");
      }
    };
  }

  // =========================================================================
  // 4. CUSTOMER PUBLIC ORDER TRACKER BY ORDER NUMBER (?track_order=EXT-XXXX)
  // =========================================================================
  function openPublicOrderTracker(initialOrderNum) {
    ensureExtCss();
    var ov = document.getElementById("v100-public-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "v100-public-overlay";
      document.body.appendChild(ov);
    }

    ov.innerHTML =
      '<div class="pub-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(213,158,42,.35);padding-bottom:10px;margin-bottom:12px;">' +
          '<strong style="font-size:1.05rem;color:#fde68a;">🔍 تتبع طلبك برقم الطلب</strong>' +
          '<button type="button" id="trk-close-btn" class="ext-btn ext-btn-red" style="padding:5px 10px;">✕</button>' +
        '</div>' +
        '<p style="font-size:.8rem;color:#bbf7d0;margin:0 0 10px;">اكتب رقم الطلب الذي وصلك من متجر زيت الشجرة المباركة (مثال: <code>EXT-1203-4821</code>) لمعرفة حالته وتفاصيله فوراً:</p>' +
        '<div style="display:flex;gap:7px;margin-bottom:12px;">' +
          '<input id="trk-code-inp" class="ext-inp" style="margin:0;flex:1;direction:ltr;text-align:center;font-weight:900;text-transform:uppercase;" value="' + esc(initialOrderNum || "") + '" placeholder="EXT-XXXX-XXXX">' +
          '<button type="button" id="trk-go-btn" class="ext-btn ext-btn-gold" style="padding:0 18px;">بحث 🔍</button>' +
        '</div>' +
        '<div id="trk-result-box"></div>' +
      '</div>';

    document.getElementById("trk-close-btn").onclick = function () {
      ov.remove();
      if (location.search.indexOf("track_order=") > -1) {
        try { history.replaceState({}, "", location.pathname); } catch (e) {}
      }
    };

    async function doSearch() {
      var code = (document.getElementById("trk-code-inp").value || "").trim().toUpperCase().replace(/^#/, "");
      var resBox = document.getElementById("trk-result-box");
      if (!code) return toast("أدخل رقم الطلب أولاً", "error");
      resBox.innerHTML = '<div style="text-align:center;padding:18px;color:#fde68a;font-weight:800;">⏳ جاري البحث عن الطلب #' + esc(code) + '...</div>';

      var fs = await waitForFs(6000);
      var data = null;
      if (fs && navigator.onLine) {
        try {
          var snap = await fs.getDoc(trackDocRef(fs, code));
          if (snap && snap.exists()) data = snap.data();
        } catch (e) {}
      }
      if (!data) {
        // Fallback check local cache if same device
        try {
          var cached = JSON.parse(localStorage.getItem(LOCAL_EXT_KEY) || "[]");
          data = cached.find(function (x) { return String(x.orderNumber || "").toUpperCase() === code; }) || null;
        } catch (e) {}
      }

      if (!data) {
        resBox.innerHTML =
          '<div class="ext-card" style="text-align:center;border-color:#ef4444;">' +
            '<div style="font-size:2rem;margin-bottom:4px;">🔎</div>' +
            '<strong style="color:#fca5a5;">لم يتم العثور على طلب بهذا الرقم (' + esc(code) + ')</strong>' +
            '<p style="font-size:.78rem;color:#cbd5e1;margin:6px 0 0;">تأكد من كتابة الرقم بشكل صحيح كما أرسلناه لك على واتساب.</p>' +
          '</div>';
        return;
      }

      var stStr = String(data.status || "قيد المراجعة");
      var canceled = stStr.indexOf("ملغ") > -1 || stStr.indexOf("مرتجع") > -1;
      var stepIdx = stStr.indexOf("توصيل") > -1 ? 3 : (stStr.indexOf("شحن") > -1 ? 2 : (stStr.indexOf("تجهيز") > -1 || stStr.indexOf("جاهز") > -1 ? 1 : 0));

      var itemsHtml = (data.items || []).map(function (it) {
        return '<div class="ext-item-row">' +
          (it.imageUrl ? '<img src="' + esc(it.imageUrl) + '" onerror="this.src=\'1000392409.jpeg\'">' : '') +
          '<div style="flex:1;min-width:0;"><strong style="font-size:.82rem;display:block;">' + esc(it.name) + '</strong><small style="color:#9ec0ac;">الكمية: ' + Number(it.quantity || 1) + ' × ' + egp(it.price) + '</small></div>' +
          '<strong style="color:#fde68a;font-size:.85rem;">' + egp(Number(it.price || 0) * Number(it.quantity || 1)) + '</strong>' +
        '</div>';
      }).join("");

      resBox.innerHTML =
        '<div class="ext-card" style="border-color:#4ade80;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
            '<strong style="color:#fde68a;font-size:1rem;">📦 طلب #' + esc(data.orderNumber) + '</strong>' +
            '<span class="ext-badge ' + (canceled ? "ext-badge-lock" : "ext-badge-ok") + '">' + esc(stStr) + '</span>' +
          '</div>' +
          '<div style="font-size:.78rem;color:#d1fae5;line-height:1.8;margin-bottom:8px;">' +
            '👤 <b>العميل:</b> ' + esc(data.customerName || "-") + '<br>' +
            '📍 <b>الوجهة:</b> ' + esc(data.governorate || "-") + (data.city ? (" — " + esc(data.city)) : "") + '<br>' +
            '📅 <b>التاريخ:</b> ' + new Date(data.orderDate || Date.now()).toLocaleString("ar-EG") + '<br>' +
            '💳 <b>طريقة الدفع:</b> ' + esc(data.paymentMethod || "كاش عند الاستلام") +
          '</div>' +
          (!canceled ? (
            '<div class="trk-steps">' +
              '<div class="trk-step ' + (stepIdx >= 0 ? "done" : "") + '">🕒<br>مراجعة</div>' +
              '<div class="trk-step ' + (stepIdx >= 1 ? "done" : "") + '">⚙️<br>تجهيز</div>' +
              '<div class="trk-step ' + (stepIdx >= 2 ? "done" : "") + '">🛵<br>تم الشحن</div>' +
              '<div class="trk-step ' + (stepIdx >= 3 ? "done" : "") + '">✅<br>تم التوصيل</div>' +
            '</div>'
          ) : '') +
          '<div style="margin-top:8px;">' + itemsHtml + '</div>' +
          '<div style="border-top:1px dashed rgba(213,158,42,.35);padding-top:9px;margin-top:8px;font-size:.84rem;">' +
            (Number(data.discount || 0) > 0 ? '<div style="display:flex;justify-content:space-between;color:#86efac;"><span>الخصم:</span><strong>-' + egp(data.discount) + '</strong></div>' : '') +
            '<div style="display:flex;justify-content:space-between;"><span>الشحن:</span><strong>' + (Number(data.shippingCost || 0) === 0 ? "مجاني 🎉" : egp(data.shippingCost)) + '</strong></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:1rem;color:#fde68a;margin-top:4px;"><strong>الإجمالي:</strong><strong>' + egp(data.totalAmount) + '</strong></div>' +
          '</div>' +
          '<a href="https://wa.me/' + getStoreWa() + '?text=' + encodeURIComponent("استفسار عن الطلب رقم #" + data.orderNumber) + '" target="_blank" rel="noopener" class="ext-btn ext-btn-green" style="width:100%;margin-top:10px;padding:11px;">💬 تواصل معنا عبر واتساب بخصوص هذا الطلب</a>' +
        '</div>';
    }

    document.getElementById("trk-go-btn").onclick = doSearch;
    document.getElementById("trk-code-inp").onkeydown = function (e) { if (e.key === "Enter") doSearch(); };
    if (initialOrderNum) doSearch();
  }

  // =========================================================================
  // 5. ADMIN EXTERNAL ORDERS STUDIO (NEW ORDER + ONE-TIME MAP + ORDERS LOG)
  // =========================================================================
  var extState = {
    tab: "new", // new | list
    items: [],
    activeToken: "",
    tokenUnsub: null,
    locData: null, // { lat, lng, mapLink, governorate, city, details }
    savedOrders: [],
    lastCreatedOrder: null
  };

  function stopTokenListener() {
    if (typeof extState.tokenUnsub === "function") {
      try { extState.tokenUnsub(); } catch (e) {}
      extState.tokenUnsub = null;
    }
  }

  function ensureAdminOverlay() {
    ensureExtCss();
    var ov = document.getElementById("v100-ext-admin-ov");
    if (ov) return ov;
    ov = document.createElement("div");
    ov.id = "v100-ext-admin-ov";
    ov.className = "ext-ov";
    ov.innerHTML =
      '<div class="ext-shell" role="dialog" aria-modal="true">' +
        '<div class="ext-head">' +
          '<div><strong style="font-size:1.02rem;color:#fde68a;">📝 تسجيل وإدارة الطلبات الخارجية</strong><div style="font-size:.72rem;color:#bbf7d0;">طلبات واتساب / فيسبوك / تليفون — محفوظة بقاعدة الطلبات + تتبع بالرقم + خريطة استخدام واحد 🔒</div></div>' +
          '<button type="button" class="ext-btn ext-btn-red" style="padding:6px 12px;" onclick="window.V100ExternalOrders.close()">✕</button>' +
        '</div>' +
        '<div class="ext-tabs">' +
          '<button type="button" id="ext-tab-new" class="ext-tab active" onclick="window.V100ExternalOrders.setTab(\'new\')">➕ تسجيل طلب خارجي جديد</button>' +
          '<button type="button" id="ext-tab-list" class="ext-tab" onclick="window.V100ExternalOrders.setTab(\'list\')">📋 سجل الطلبات الخارجية</button>' +
          '<button type="button" class="ext-tab" onclick="window.V100ExternalOrders.openTracker()">🔍 معاينة شاشة تتبع العميل</button>' +
        '</div>' +
        '<div class="ext-body" id="v100-ext-body"></div>' +
      '</div>';
    ov.addEventListener("click", function (e) { if (e.target === ov) window.V100ExternalOrders.close(); });
    document.body.appendChild(ov);
    return ov;
  }

  function renderNewOrderForm() {
    var body = document.getElementById("v100-ext-body");
    if (!body) return;
    var storeProds = Array.isArray(window.products) ? window.products.filter(function (p) { return p && !p.isDeleted; }) : [];
    var prodOpts = '<option value="">-- اختر منتجاً من المتجر لإضافته --</option>' +
      storeProds.map(function (p) {
        return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' — ' + egp(p.price) + (p.stock !== undefined ? (' (مخزون: ' + p.stock + ')') : '') + '</option>';
      }).join("");

    var loc = extState.locData || {};
    var locShareUrl = extState.activeToken ? (location.origin + "/?ext_loc=" + encodeURIComponent(extState.activeToken)) : "";

    body.innerHTML =
      // 1. Customer & Source Details
      '<div class="ext-card">' +
        '<h4><span>👤 1. بيانات العميل ومصدر الطلب</span><span class="ext-badge ext-badge-ok">يتسجل تلقائياً في قاعدة الطلبات</span></h4>' +
        '<div class="ext-grid2">' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">مصدر الطلب:</label><select id="eo-source" class="ext-sel">' +
            '<option value="واتساب 💬">💬 طلب عبر واتساب</option>' +
            '<option value="فيسبوك 📘">📘 طلب عبر فيسبوك</option>' +
            '<option value="إنستجرام 📸">📸 طلب عبر إنستجرام</option>' +
            '<option value="تيك توك 🎵">🎵 طلب عبر تيك توك</option>' +
            '<option value="اتصال هاتفي 📞">📞 اتصال هاتفي</option>' +
            '<option value="بيع مباشر 🏪">🏪 بيع مباشر</option>' +
          '</select></div>' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">اسم العميل *:</label><input id="eo-name" class="ext-inp" placeholder="الاسم بالكامل..."></div>' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">رقم الهاتف الأساسي (واتساب) *:</label><input id="eo-phone1" type="tel" class="ext-inp" placeholder="010..."></div>' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">رقم هاتف بديل (اختياري):</label><input id="eo-phone2" type="tel" class="ext-inp" placeholder="011..."></div>' +
        '</div>' +
      '</div>' +

      // 2. STRICT ONE-TIME MAP LINK SECTION
      '<div class="ext-card" style="border-color:#38bdf8;">' +
        '<h4><span>📍 2. رابط مشاركة الخريطة للعميل (استخدام مرة واحدة فقط 🔒)</span>' +
          '<span id="eo-loc-status" class="ext-badge ' + (extState.locData ? "ext-badge-ok" : (extState.activeToken ? "ext-badge-wait" : "ext-badge-lock")) + '">' +
            (extState.locData ? "✅ وصل الموقع والرابط أُغلق 🔒" : (extState.activeToken ? "⏳ بانتظار إدخال العميل للموقع..." : "لم يُنشأ رابط بعد")) +
          '</span>' +
        '</h4>' +
        '<p style="font-size:.76rem;color:#cbd5e1;margin:0 0 9px;line-height:1.6;">أنشئ رابط خريطة آمن وأرسله للعميل؛ أول ما يحدد موقعه <b>ينزل العنوان والخريطة هنا تلقائياً فوراً</b>، وينتهي الرابط للأبد حتى لا يتلاعب العميل بالموقع بعد الطلب!</p>' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:9px;">' +
          '<button type="button" class="ext-btn ext-btn-cyan" onclick="window.V100ExternalOrders.createOneTimeMapLink()">📍 ' + (extState.activeToken ? "🔄 إلغاء القديم وإنشاء رابط جديد" : "إنشاء رابط خريطة (استخدام مرة واحدة)") + '</button>' +
          (locShareUrl ? '<button type="button" class="ext-btn ext-btn-gold" onclick="window.V100ExternalOrders.copyMapLink()">📋 نسخ رابط الخريطة</button>' : '') +
          (locShareUrl ? '<button type="button" class="ext-btn ext-btn-green" onclick="window.V100ExternalOrders.sendMapLinkWa()">💬 إرسال للعميل واتساب</button>' : '') +
        '</div>' +
        (locShareUrl ? '<input readonly class="ext-inp" dir="ltr" style="font-family:monospace;font-size:.74rem;color:#7dd3fc;margin-bottom:9px;" value="' + esc(locShareUrl) + '">' : '') +
        '<div class="ext-grid2">' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">المحافظة *:</label><select id="eo-gov" class="ext-sel" onchange="window.V100ExternalOrders.onGovChange()">' +
            EGYPT_GOVS.map(function (g) { return '<option value="' + g[0] + '" ' + (loc.governorate === g[0] ? "selected" : "") + '>' + g[0] + ' (' + g[1] + ' ج شحن)</option>'; }).join("") +
          '</select></div>' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">المدينة / المركز:</label><input id="eo-city" class="ext-inp" value="' + esc(loc.city || "") + '" placeholder="المدينة أو المركز..."></div>' +
        '</div>' +
        '<label style="font-size:.73rem;color:#bbf7d0;">العنوان التفصيلي *:</label>' +
        '<input id="eo-addr" class="ext-inp" value="' + esc(loc.details || "") + '" placeholder="الشارع / العمارة / علامة مميزة (يتعبّأ تلقائياً عند إرسال العميل للخريطة)">' +
        '<div style="display:flex;gap:7px;align-items:center;">' +
          '<input id="eo-maplink" class="ext-inp" dir="ltr" style="margin:0;flex:1;font-size:.76rem;" value="' + esc(loc.mapLink || "") + '" placeholder="رابط موقع جوجل ماب (يتسجّل تلقائياً فور تحديد العميل)">' +
          (loc.mapLink ? '<a href="' + esc(loc.mapLink) + '" target="_blank" rel="noopener" class="ext-btn ext-btn-cyan" style="padding:9px 11px;">🗺️ فتح</a>' : '') +
        '</div>' +
      '</div>' +

      // 3. Products (Existing Store Products OR Custom Unlisted Product w/ Price & Photo!)
      '<div class="ext-card">' +
        '<h4><span>🛍️ 3. منتجات الطلب (من المتجر أو منتج خارجي مخصص)</span></h4>' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px;">' +
          '<select id="eo-store-prod" class="ext-sel" style="margin:0;flex:1;min-width:200px;">' + prodOpts + '</select>' +
          '<input id="eo-store-qty" type="number" min="1" value="1" class="ext-inp" style="margin:0;width:72px;text-align:center;" title="الكمية">' +
          '<button type="button" class="ext-btn ext-btn-gold" onclick="window.V100ExternalOrders.addStoreProduct()">➕ إضافة</button>' +
        '</div>' +

        '<details style="background:#07150d;border:1px dashed rgba(213,158,42,.45);border-radius:13px;padding:10px;margin-bottom:10px;">' +
          '<summary style="cursor:pointer;font-size:.82rem;font-weight:900;color:#86efac;">✨ إضافة منتج غير موجود بالموقع (اكتب اسمه وسعره وارفع صورته)</summary>' +
          '<div class="ext-grid2" style="margin-top:10px;">' +
            '<input id="eo-cust-name" class="ext-inp" placeholder="اسم المنتج الجديد...">' +
            '<div style="display:flex;gap:6px;">' +
              '<input id="eo-cust-price" type="number" min="1" class="ext-inp" placeholder="السعر (ج)" style="flex:1;">' +
              '<input id="eo-cust-qty" type="number" min="1" value="1" class="ext-inp" placeholder="الكمية" style="width:74px;">' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:7px;align-items:center;margin-bottom:8px;">' +
            '<input id="eo-cust-img" class="ext-inp" style="margin:0;flex:1;" placeholder="رابط صورة المنتج (اختياري) أو ارفع من جهازك ⬅️">' +
            '<label class="ext-btn ext-btn-cyan" style="cursor:pointer;">📸 رفع صورة<input type="file" accept="image/*" style="display:none" onchange="window.V100ExternalOrders.uploadCustomImg(this)"></label>' +
          '</div>' +
          '<button type="button" class="ext-btn ext-btn-green" style="width:100%;" onclick="window.V100ExternalOrders.addCustomProduct()">✅ إضافة هذا المنتج المخصص للطلب</button>' +
        '</details>' +

        '<div id="eo-items-list"></div>' +
        '<label style="display:flex;align-items:center;gap:7px;font-size:.78rem;font-weight:800;color:#bbf7d0;margin-top:6px;cursor:pointer;">' +
          '<input type="checkbox" id="eo-deduct-stock" checked> 📉 خصم الكمية تلقائياً من مخزون منتجات المتجر عند الحفظ' +
        '</label>' +
      '</div>' +

      // 4. Financial Summary & Save
      '<div class="ext-card">' +
        '<h4><span>💰 4. الحساب والدفع والحفظ الرسمي</span></h4>' +
        '<div class="ext-grid2">' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">مصاريف الشحن (ج):</label><input id="eo-ship" type="number" min="0" value="55" class="ext-inp" oninput="window.V100ExternalOrders.recalcTotals()"></div>' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">خصم إضافي (ج):</label><input id="eo-disc" type="number" min="0" value="0" class="ext-inp" oninput="window.V100ExternalOrders.recalcTotals()"></div>' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">طريقة الدفع:</label><select id="eo-pay" class="ext-sel"><option>كاش عند الاستلام</option><option>فودافون كاش</option><option>إنستاباي</option><option>مدفوع مسبقاً ✅</option></select></div>' +
          '<div><label style="font-size:.73rem;color:#bbf7d0;">ملاحظات للمندوب / الإدارة:</label><input id="eo-notes" class="ext-inp" placeholder="مثال: توصيل بعد الساعة 5 مساءً..."></div>' +
        '</div>' +
        '<div id="eo-totals-box" style="background:#07150d;border:1px solid rgba(213,158,42,.35);border-radius:13px;padding:11px;margin:8px 0 12px;font-size:.86rem;"></div>' +
        '<button type="button" id="eo-save-btn" class="ext-btn ext-btn-gold" style="width:100%;padding:14px;font-size:.98rem;" onclick="window.V100ExternalOrders.saveExternalOrder()">💾 حفظ الطلب وإصدار رقم التتبع الرسمي</button>' +
      '</div>';

    renderOrderItemsList();
    recalcTotals();
  }

  function renderOrderItemsList() {
    var box = document.getElementById("eo-items-list");
    if (!box) return;
    if (!extState.items.length) {
      box.innerHTML = '<div style="text-align:center;padding:12px;font-size:.78rem;color:#9ec0ac;background:#07150d;border-radius:11px;">لم تُضف منتجات للطلب بعد — اختر منتجاً من المتجر أو أضف منتجاً مخصصاً بالأعلى.</div>';
      return;
    }
    box.innerHTML = extState.items.map(function (it, idx) {
      return '<div class="ext-item-row">' +
        '<img src="' + esc(it.imageUrl || "1000392409.jpeg") + '" onerror="this.src=\'1000392409.jpeg\'">' +
        '<div style="flex:1;min-width:0;">' +
          '<strong style="font-size:.83rem;display:block;">' + esc(it.name) + (it.isCustom ? ' <span style="color:#7dd3fc;font-size:.7rem;">(مخصص)</span>' : '') + '</strong>' +
          '<small style="color:#bbf7d0;">' + egp(it.price) + ' × ' + it.quantity + ' = <b style="color:#fde68a;">' + egp(it.price * it.quantity) + '</b></small>' +
        '</div>' +
        '<div style="display:flex;gap:4px;">' +
          '<button type="button" class="ext-btn ext-btn-ghost" style="padding:5px 9px;" onclick="window.V100ExternalOrders.adjItem(' + idx + ',1)">+</button>' +
          '<button type="button" class="ext-btn ext-btn-ghost" style="padding:5px 9px;" onclick="window.V100ExternalOrders.adjItem(' + idx + ',-1)">-</button>' +
          '<button type="button" class="ext-btn ext-btn-red" style="padding:5px 9px;" onclick="window.V100ExternalOrders.delItem(' + idx + ')">🗑️</button>' +
        '</div>' +
      '</div>';
    }).join("");
  }

  function recalcTotals() {
    var sub = extState.items.reduce(function (s, i) { return s + Number(i.price || 0) * Number(i.quantity || 1); }, 0);
    var ship = Math.max(0, Number((document.getElementById("eo-ship") || {}).value || 0));
    var disc = Math.max(0, Number((document.getElementById("eo-disc") || {}).value || 0));
    var tot = Math.max(1, sub - disc + ship);
    var box = document.getElementById("eo-totals-box");
    if (box) {
      box.innerHTML =
        '<div style="display:flex;justify-content:space-between;"><span>المجموع الفرعي (' + extState.items.length + ' صنف):</span><strong>' + egp(sub) + '</strong></div>' +
        (disc > 0 ? '<div style="display:flex;justify-content:space-between;color:#86efac;"><span>الخصم:</span><strong>-' + egp(disc) + '</strong></div>' : '') +
        '<div style="display:flex;justify-content:space-between;"><span>الشحن:</span><strong>' + (ship === 0 ? "مجاني 🎉" : egp(ship)) + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:1.05rem;color:#fde68a;border-top:1px dashed rgba(213,158,42,.35);margin-top:6px;padding-top:6px;"><strong>الإجمالي النهائي المطلوب:</strong><strong>' + egp(tot) + '</strong></div>';
    }
    return { subtotal: sub, shipping: ship, discount: disc, total: tot };
  }

  function renderOrderSavedSuccess(ord) {
    var body = document.getElementById("v100-ext-body");
    if (!body) return;
    var trackUrl = location.origin + "/?track_order=" + encodeURIComponent(ord.orderNumber);
    var phClean = String((ord.phones && ord.phones.primary) || "").replace(/\D/g, "").replace(/^0/, "20");
    var waMsg =
      "🌿 *تأكيد طلبك من متجر زيت الشجرة المباركة*\n" +
      "🔢 رقم الطلب: *" + ord.orderNumber + "*\n" +
      "👤 الاسم: " + ord.customerName + "\n" +
      "🛍️ المنتجات:\n" + ord.items.map(function (i) { return "• " + i.name + " ×" + i.quantity + " = " + egp(i.price * i.quantity); }).join("\n") + "\n" +
      "💰 الإجمالي شامل الشحن: *" + egp(ord.totalAmount) + "*\n\n" +
      "🔍 يمكنك متابعة حالة طلبك في أي وقت من الرابط التالي:\n" + trackUrl;

    body.innerHTML =
      '<div class="ext-card" style="text-align:center;border-color:#4ade80;padding:22px 15px;">' +
        '<div style="font-size:3.2rem;margin-bottom:6px;">🎉✅</div>' +
        '<h3 style="margin:0 0 6px;color:#86efac;font-size:1.2rem;font-weight:900;">تم تسجيل الطلب الخارجي بنجاح!</h3>' +
        '<div style="display:inline-block;background:#07150d;border:2px dashed #fde047;border-radius:14px;padding:10px 22px;font-family:monospace;font-size:1.3rem;font-weight:900;color:#fde68a;margin:8px 0;">' + esc(ord.orderNumber) + '</div>' +
        '<p style="font-size:.8rem;color:#d1fae5;margin:6px 0 14px;">تم حفظ الطلب في قاعدة الطلبات الرسمية (<code>orders</code>) وتفعيل التتبع الفوري للعميل بهذا الرقم!</p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:10px;">' +
          '<a href="https://wa.me/' + phClean + '?text=' + encodeURIComponent(waMsg) + '" target="_blank" rel="noopener" class="ext-btn ext-btn-green" style="padding:12px;">💬 إرسال الفاتورة ورابط التتبع واتساب</a>' +
          '<button type="button" class="ext-btn ext-btn-cyan" style="padding:12px;" onclick="window.V100ExternalOrders.copyText(\'' + esc(trackUrl) + '\')">📋 نسخ رابط تتبع العميل</button>' +
          '<button type="button" class="ext-btn ext-btn-gold" style="padding:12px;" onclick="window.V100ExternalOrders.print80(\'' + esc(ord.orderNumber) + '\')">🖨️ طباعة بوليصة 80mm</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px;">' +
          '<button type="button" class="ext-btn ext-btn-ghost" onclick="window.V100ExternalOrders.startFreshForm()">➕ تسجيل طلب خارجي آخر</button>' +
          '<button type="button" class="ext-btn ext-btn-ghost" onclick="window.V100ExternalOrders.setTab(\'list\')">📋 عرض سجل الطلبات الخارجية</button>' +
        '</div>' +
      '</div>';
  }

  async function renderExternalOrdersList() {
    var body = document.getElementById("v100-ext-body");
    if (!body) return;
    body.innerHTML = '<div style="text-align:center;padding:24px;color:#fde68a;font-weight:800;">⏳ جاري تحميل سجل الطلبات الخارجية...</div>';

    var list = [];
    var fs = getFs();
    if (fs && navigator.onLine && typeof fs.getDocs === "function" && typeof fs.collection === "function") {
      try {
        var snap = await fs.getDocs(fs.collection(fs.db, "orders"));
        snap.forEach(function (d) {
          var x = Object.assign({ id: d.id }, d.data());
          if (x.isExternalOrder || String(x.orderNumber || "").indexOf("EXT-") === 0) list.push(x);
        });
      } catch (e) {}
    }
    if (!list.length) {
      try { list = JSON.parse(localStorage.getItem(LOCAL_EXT_KEY) || "[]"); } catch (e) {}
    }
    list.sort(function (a, b) { return new Date(b.orderDate || 0) - new Date(a.orderDate || 0); });
    extState.savedOrders = list;

    function paintList(q) {
      var term = (q || "").trim().toLowerCase();
      var filt = list.filter(function (o) {
        if (!term) return true;
        return ((o.orderNumber || "") + " " + (o.customerName || "") + " " + ((o.phones && o.phones.primary) || "") + " " + (o.source || "")).toLowerCase().indexOf(term) > -1;
      });

      var wrap = document.getElementById("eo-log-cards");
      if (!wrap) return;
      if (!filt.length) {
        wrap.innerHTML = '<div class="ext-card" style="text-align:center;color:#9ec0ac;padding:26px;">لا توجد طلبات خارجية مسجلة مطابقة للبحث.</div>';
        return;
      }

      wrap.innerHTML = filt.map(function (o) {
        var num = o.orderNumber || o.id.slice(0, 7).toUpperCase();
        var ph = (o.phones && o.phones.primary) || "";
        var mapUrl = (o.location && o.location.mapLink) || "";
        var trkUrl = location.origin + "/?track_order=" + encodeURIComponent(num);
        return (
          '<div class="ext-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:7px;">' +
              '<div><strong style="color:#fde68a;font-size:.96rem;">#' + esc(num) + '</strong> <span class="ext-badge ext-badge-wait">' + esc(o.source || "طلب خارجي") + '</span></div>' +
              '<select class="ext-sel" style="margin:0;width:auto;padding:5px 9px;font-size:.76rem;" onchange="window.V100ExternalOrders.updateStatus(\'' + esc(o.id) + '\',\'' + esc(num) + '\',this.value)">' +
                ORDER_STATUSES.map(function (s) { return '<option value="' + s + '" ' + (String(o.status || "") === s ? "selected" : "") + '>' + s + '</option>'; }).join("") +
              '</select>' +
            '</div>' +
            '<div style="font-size:.8rem;color:#d1fae5;line-height:1.75;margin-bottom:7px;">' +
              '👤 <b>' + esc(o.customerName) + '</b> • <a href="tel:' + esc(ph) + '" style="color:#7dd3fc;text-decoration:none;">' + esc(ph) + '</a><br>' +
              '📍 ' + esc((o.location && o.location.governorate) || "") + ' — ' + esc((o.location && o.location.details) || "") + '<br>' +
              '🛍️ ' + (o.items || []).map(function (i) { return esc(i.name) + ' ×' + i.quantity; }).join(" + ") + '<br>' +
              '💰 <b style="color:#fde68a;">' + egp(o.totalAmount) + '</b> • 💳 ' + esc(o.paymentMethod || "كاش") +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (mapUrl ? '<a href="' + esc(mapUrl) + '" target="_blank" rel="noopener" class="ext-btn ext-btn-cyan" style="padding:6px 10px;font-size:.75rem;">🗺️ موقع العميل</a>' : '') +
              '<button type="button" class="ext-btn ext-btn-gold" style="padding:6px 10px;font-size:.75rem;" onclick="window.V100ExternalOrders.sendNewMapLinkForExisting(\'' + esc(o.id) + '\',\'' + esc(num) + '\',\'' + esc(o.customerName) + '\',\'' + esc(ph) + '\')">📍 رابط خريطة جديد (مرة واحدة)</button>' +
              '<button type="button" class="ext-btn ext-btn-ghost" style="padding:6px 10px;font-size:.75rem;" onclick="window.V100ExternalOrders.copyText(\'' + esc(trkUrl) + '\')">🔗 رابط التتبع</button>' +
              '<button type="button" class="ext-btn ext-btn-ghost" style="padding:6px 10px;font-size:.75rem;" onclick="window.V100ExternalOrders.print80(\'' + esc(num) + '\')">🖨️ 80mm</button>' +
            '</div>' +
          '</div>'
        );
      }).join("");
    }

    body.innerHTML =
      '<div style="display:flex;gap:8px;margin-bottom:12px;">' +
        '<input id="eo-search" class="ext-inp" style="margin:0;flex:1;" placeholder="🔍 ابحث برقم الطلب (EXT-...) أو اسم العميل أو الهاتف...">' +
        '<button type="button" class="ext-btn ext-btn-gold" onclick="window.V100ExternalOrders.setTab(\'new\')">➕ طلب جديد</button>' +
      '</div>' +
      '<div id="eo-log-cards"></div>';
    document.getElementById("eo-search").oninput = function () { paintList(this.value); };
    paintList("");
  }

  // =========================================================================
  // 6. PUBLIC API FOR EXTERNAL ORDERS & ONE-TIME MAP LINKS
  // =========================================================================
  window.V100ExternalOrders = {
    open: function () {
      if (!isAdmin()) return toast("هذا القسم خاص بإدارة المتجر فقط", "error");
      ensureAdminOverlay().classList.add("open");
      window.V100ExternalOrders.setTab(extState.tab || "new");
    },
    close: function () {
      var ov = document.getElementById("v100-ext-admin-ov");
      if (ov) ov.classList.remove("open");
    },
    setTab: function (t) {
      extState.tab = t;
      var tNew = document.getElementById("ext-tab-new"), tList = document.getElementById("ext-tab-list");
      if (tNew) tNew.classList.toggle("active", t === "new");
      if (tList) tList.classList.toggle("active", t === "list");
      if (t === "new") renderNewOrderForm();
      else renderExternalOrdersList();
    },
    openTracker: function (code) { openPublicOrderTracker(code || ""); },
    copyText: function (txt) { copySafe(txt, "📋 تم نسخ الرابط بنجاح!"); },
    startFreshForm: function () {
      stopTokenListener();
      extState.items = []; extState.activeToken = ""; extState.locData = null;
      window.V100ExternalOrders.setTab("new");
    },
    onGovChange: function () {
      var sel = document.getElementById("eo-gov");
      var shipInp = document.getElementById("eo-ship");
      if (!sel || !shipInp) return;
      var hit = EGYPT_GOVS.find(function (g) { return g[0] === sel.value; });
      if (hit) shipInp.value = String(hit[1]);
      recalcTotals();
    },
    recalcTotals: recalcTotals,

    // Create a STRICT SINGLE-USE Map Token & Listen Live for Customer Submission!
    createOneTimeMapLink: async function () {
      var fs = getFs();
      if (!fs || !navigator.onLine) return toast("يلزم اتصال بالإنترنت لإنشاء رابط خريطة حي للعميل", "error");
      var custName = ((document.getElementById("eo-name") || {}).value || "").trim();

      // Revoke any previous token for this draft immediately!
      if (extState.activeToken) {
        try { await fs.setDoc(tokenDocRef(fs, extState.activeToken), { status: "revoked", used: true }, { merge: true }); } catch (e) {}
      }
      stopTokenListener();

      var token = genToken("LOC");
      extState.activeToken = token;
      extState.locData = null;

      try {
        await fs.setDoc(tokenDocRef(fs, token), {
          token: token,
          type: "v100_one_time_location",
          customerName: custName,
          status: "pending",
          used: false,
          createdAt: new Date().toISOString(),
          expiresAt: Date.now() + 24 * 3600 * 1000 // 24h auto-expire if never opened
        });

        // Subscribe live so the moment customer submits location, it auto-fills here!
        if (typeof fs.onSnapshot === "function") {
          extState.tokenUnsub = fs.onSnapshot(tokenDocRef(fs, token), function (snap) {
            if (!snap || !snap.exists()) return;
            var d = snap.data() || {};
            if (d.used === true && d.status === "used" && d.location) {
              extState.locData = d.location;
              var gSel = document.getElementById("eo-gov");
              var cInp = document.getElementById("eo-city");
              var aInp = document.getElementById("eo-addr");
              var mInp = document.getElementById("eo-maplink");
              var badge = document.getElementById("eo-loc-status");
              if (gSel && d.location.governorate) { gSel.value = d.location.governorate; window.V100ExternalOrders.onGovChange(); }
              if (cInp && d.location.city) cInp.value = d.location.city;
              if (aInp && d.location.details) aInp.value = d.location.details;
              if (mInp && d.location.mapLink) mInp.value = d.location.mapLink;
              if (badge) { badge.className = "ext-badge ext-badge-ok"; badge.textContent = "✅ وصل الموقع تلقائياً وأُغلق الرابط 🔒"; }
              toast("📍 وصل موقع العميل تلقائياً وتم إغلاق رابط الخريطة للأبد 🔒!", "success");
              stopTokenListener();
            }
          }, function () {});
        }

        // Preserve typed customer name/phones before re-rendering card
        var savedNm = (document.getElementById("eo-name") || {}).value || "";
        var savedP1 = (document.getElementById("eo-phone1") || {}).value || "";
        var savedP2 = (document.getElementById("eo-phone2") || {}).value || "";
        var savedSrc = (document.getElementById("eo-source") || {}).value || "واتساب 💬";
        renderNewOrderForm();
        if (document.getElementById("eo-name")) document.getElementById("eo-name").value = savedNm;
        if (document.getElementById("eo-phone1")) document.getElementById("eo-phone1").value = savedP1;
        if (document.getElementById("eo-phone2")) document.getElementById("eo-phone2").value = savedP2;
        if (document.getElementById("eo-source")) document.getElementById("eo-source").value = savedSrc;

        copySafe(location.origin + "/?ext_loc=" + encodeURIComponent(token), "📍 تم إنشاء ونسخ رابط الخريطة (استخدام مرة واحدة فقط 🔒)!");
      } catch (e) {
        toast("❌ تعذر إنشاء رابط الخريطة: " + e.message, "error");
      }
    },

    copyMapLink: function () {
      if (!extState.activeToken) return;
      copySafe(location.origin + "/?ext_loc=" + encodeURIComponent(extState.activeToken), "📋 تم نسخ رابط الخريطة (استخدام مرة واحدة)!");
    },

    sendMapLinkWa: function () {
      if (!extState.activeToken) return;
      var ph = String((document.getElementById("eo-phone1") || {}).value || "").replace(/\D/g, "").replace(/^0/, "20");
      var url = location.origin + "/?ext_loc=" + encodeURIComponent(extState.activeToken);
      var msg = "أهلاً بك في متجر *زيت الشجرة المباركة* 🌿\nمن فضلك اضغط على الرابط التالي لتحديد موقع التوصيل بدقة على الخريطة (رابط آمن للاستخدام مرة واحدة فقط 🔒):\n" + url;
      window.open("https://wa.me/" + ph + "?text=" + encodeURIComponent(msg), "_blank");
    },

    // Issue a brand-new One-Time Map Link for an ALREADY-SAVED order (when customer asks to edit location!)
    sendNewMapLinkForExisting: async function (orderDocId, orderNum, custName, phone) {
      var fs = getFs();
      if (!fs || !navigator.onLine) return toast("يلزم اتصال بالإنترنت", "error");
      var token = genToken("LOC");
      try {
        await fs.setDoc(tokenDocRef(fs, token), {
          token: token,
          orderId: orderDocId,
          orderNumber: orderNum,
          customerName: custName || "",
          status: "pending",
          used: false,
          createdAt: new Date().toISOString(),
          expiresAt: Date.now() + 24 * 3600 * 1000
        });
        // Auto-update the saved order in Firestore the moment customer submits the new pin!
        if (typeof fs.onSnapshot === "function") {
          var unsub = fs.onSnapshot(tokenDocRef(fs, token), async function (snap) {
            if (!snap || !snap.exists()) return;
            var d = snap.data() || {};
            if (d.used === true && d.status === "used" && d.location) {
              try {
                await fs.setDoc(fs.doc(fs.db, "orders", orderDocId), { location: d.location, locationUpdatedAt: new Date().toISOString() }, { merge: true });
                await fs.setDoc(trackDocRef(fs, orderNum), { governorate: d.location.governorate || "", city: d.location.city || "" }, { merge: true });
                toast("✅ تم تحديث موقع الطلب #" + orderNum + " تلقائياً وأُغلق الرابط 🔒!", "success");
              } catch (e) {}
              try { unsub(); } catch (e2) {}
            }
          }, function () {});
        }
        var url = location.origin + "/?ext_loc=" + encodeURIComponent(token);
        copySafe(url, "📍 تم إنشاء ونسخ رابط خريطة جديد (استخدام مرة واحدة) للطلب #" + orderNum);
        var phClean = String(phone || "").replace(/\D/g, "").replace(/^0/, "20");
        var msg = "أهلاً أ/ " + (custName || "") + " 🌿\nبناءً على طلبك لتعديل موقع الطلب #" + orderNum + "، إليك رابط خريطة جديد (للاستخدام مرة واحدة فقط 🔒):\n" + url;
        window.open("https://wa.me/" + phClean + "?text=" + encodeURIComponent(msg), "_blank");
      } catch (e) {
        toast("❌ تعذر إنشاء الرابط الجديد", "error");
      }
    },

    addStoreProduct: function () {
      var sel = document.getElementById("eo-store-prod");
      var qty = Math.max(1, Number((document.getElementById("eo-store-qty") || {}).value || 1));
      if (!sel || !sel.value) return toast("اختر منتجاً من القائمة أولاً", "error");
      var list = Array.isArray(window.products) ? window.products : [];
      var p = list.find(function (x) { return x && String(x.id) === String(sel.value); });
      if (!p) return;
      var ex = extState.items.find(function (i) { return !i.isCustom && String(i.id) === String(p.id); });
      if (ex) ex.quantity += qty;
      else extState.items.push({
        id: p.id, name: p.name, price: Number(p.price || 0), quantity: qty,
        imageUrl: (Array.isArray(p.images) && p.images[0]) || p.imageUrl || "1000392409.jpeg",
        isCustom: false
      });
      sel.value = "";
      renderOrderItemsList(); recalcTotals();
    },

    uploadCustomImg: async function (inp) {
      if (!inp.files || !inp.files[0]) return;
      toast("⏳ جاري رفع صورة المنتج عبر Cloudinary...", "info");
      try {
        var url = await uploadToCloudinary(inp.files[0]);
        var imgInp = document.getElementById("eo-cust-img");
        if (imgInp) imgInp.value = url;
        toast("✅ تم رفع الصورة بنجاح!", "success");
      } catch (e) { toast("❌ " + e.message, "error"); }
      inp.value = "";
    },

    addCustomProduct: function () {
      var nm = (document.getElementById("eo-cust-name").value || "").trim();
      var pr = Number(document.getElementById("eo-cust-price").value || 0);
      var q = Math.max(1, Number(document.getElementById("eo-cust-qty").value || 1));
      var img = (document.getElementById("eo-cust-img").value || "").trim() || "1000392409.jpeg";
      if (!nm || pr <= 0) return toast("اكتب اسم المنتج المخصص وسعره", "error");
      extState.items.push({ id: "CUST_" + Date.now(), name: nm, price: pr, quantity: q, imageUrl: img, isCustom: true });
      document.getElementById("eo-cust-name").value = "";
      document.getElementById("eo-cust-price").value = "";
      document.getElementById("eo-cust-qty").value = "1";
      document.getElementById("eo-cust-img").value = "";
      renderOrderItemsList(); recalcTotals();
      toast("✅ تمت إضافة المنتج المخصص للطلب!", "success");
    },

    adjItem: function (idx, delta) {
      if (!extState.items[idx]) return;
      extState.items[idx].quantity += delta;
      if (extState.items[idx].quantity <= 0) extState.items.splice(idx, 1);
      renderOrderItemsList(); recalcTotals();
    },
    delItem: function (idx) {
      extState.items.splice(idx, 1);
      renderOrderItemsList(); recalcTotals();
    },

    saveExternalOrder: async function () {
      var name = (document.getElementById("eo-name").value || "").trim();
      var ph1 = (document.getElementById("eo-phone1").value || "").trim();
      var ph2 = (document.getElementById("eo-phone2").value || "").trim();
      var gov = (document.getElementById("eo-gov").value || "").trim();
      var city = (document.getElementById("eo-city").value || "").trim();
      var addr = (document.getElementById("eo-addr").value || "").trim();
      var mapLink = (document.getElementById("eo-maplink").value || "").trim();
      var src = (document.getElementById("eo-source").value || "واتساب 💬");
      var pay = (document.getElementById("eo-pay").value || "كاش عند الاستلام");
      var notes = (document.getElementById("eo-notes").value || "").trim();
      var deduct = !!(document.getElementById("eo-deduct-stock") || {}).checked;

      if (!name || ph1.replace(/\D/g, "").length < 8) return toast("يرجى إدخال اسم العميل ورقم هاتف صحيح", "error");
      if (!addr && !mapLink) return toast("أدخل العنوان أو شارك رابط الخريطة للعميل أولاً", "error");
      if (!extState.items.length) return toast("أضف منتجاً واحداً على الأقل للطلب", "error");

      var t = recalcTotals();
      var orderNumber = genOrderNumber();
      var nowIso = new Date().toISOString();
      var orderDoc = {
        orderNumber: orderNumber,
        isExternalOrder: true,
        source: src,
        orderMethod: "طلب خارجي (" + src + ")",
        customerName: name,
        customerEmail: ph1,
        phones: { primary: ph1, secondary: ph2 },
        location: {
          governorate: gov,
          city: city,
          details: addr || "محدد على الخريطة",
          mapLink: mapLink,
          lat: extState.locData ? extState.locData.lat : null,
          lng: extState.locData ? extState.locData.lng : null
        },
        items: extState.items.slice(),
        subtotal: t.subtotal,
        discount: t.discount,
        shippingCost: t.shipping,
        totalAmount: t.total,
        paymentMethod: pay,
        notes: notes,
        status: "قيد المراجعة",
        orderDate: nowIso,
        createdAt: nowIso
      };

      var btn = document.getElementById("eo-save-btn");
      if (btn) { btn.disabled = true; btn.textContent = "⏳ جاري حفظ الطلب وتفعيل التتبع..."; }

      var fs = getFs();
      var docId = orderNumber;
      if (fs && navigator.onLine) {
        try {
          if (typeof fs.addDoc === "function" && typeof fs.collection === "function") {
            var ref = await fs.addDoc(fs.collection(fs.db, "orders"), orderDoc);
            docId = ref.id;
          } else {
            await fs.setDoc(fs.doc(fs.db, "orders", orderNumber), orderDoc);
          }

          // Save public tracking summary so customer can search by orderNumber at ANY time without login!
          await fs.setDoc(trackDocRef(fs, orderNumber), {
            orderNumber: orderNumber,
            orderId: docId,
            customerName: name,
            governorate: gov,
            city: city,
            items: extState.items.map(function (i) { return { name: i.name, price: i.price, quantity: i.quantity, imageUrl: i.imageUrl || "" }; }),
            subtotal: t.subtotal,
            discount: t.discount,
            shippingCost: t.shipping,
            totalAmount: t.total,
            paymentMethod: pay,
            status: "قيد المراجعة",
            orderDate: nowIso
          });

          // Deduct stock for native store products if checked
          if (deduct && typeof fs.setDoc === "function") {
            var prods = Array.isArray(window.products) ? window.products : [];
            for (var i = 0; i < extState.items.length; i++) {
              var it = extState.items[i];
              if (it.isCustom) continue;
              var pr = prods.find(function (x) { return x && String(x.id) === String(it.id); });
              if (pr && pr.stock !== undefined) {
                var newStk = Math.max(0, Number(pr.stock) - Number(it.quantity || 1));
                pr.stock = newStk;
                fs.setDoc(fs.doc(fs.db, "products", pr.id), { stock: newStk }, { merge: true }).catch(function () {});
              }
            }
          }
        } catch (err) {
          if (btn) { btn.disabled = false; btn.textContent = "💾 حفظ الطلب وإصدار رقم التتبع الرسمي"; }
          return toast("❌ تعذر حفظ الطلب في السحابة: " + err.message, "error");
        }
      }

      orderDoc.id = docId;
      extState.lastCreatedOrder = orderDoc;
      extState.savedOrders.unshift(orderDoc);
      try { localStorage.setItem(LOCAL_EXT_KEY, JSON.stringify(extState.savedOrders.slice(0, 80))); } catch (e) {}

      // Push into live adminOrdersArray so V100 Stats & native Orders update immediately!
      if (Array.isArray(window.adminOrdersArray)) window.adminOrdersArray.unshift(orderDoc);
      if (window.V100 && typeof window.V100.refreshStats === "function") window.V100.refreshStats();

      stopTokenListener();
      extState.activeToken = ""; extState.locData = null;
      toast("🎉 تم تسجيل الطلب #" + orderNumber + " بنجاح!", "success");
      renderOrderSavedSuccess(orderDoc);
    },

    updateStatus: async function (docId, orderNum, newStatus) {
      var fs = getFs();
      if (fs && navigator.onLine) {
        try {
          await fs.setDoc(fs.doc(fs.db, "orders", docId), { status: newStatus }, { merge: true });
          await fs.setDoc(trackDocRef(fs, orderNum), { status: newStatus }, { merge: true });
          toast("✅ تم تحديث حالة الطلب #" + orderNum + " إلى: " + newStatus, "success");
        } catch (e) { toast("❌ تعذر تحديث الحالة", "error"); }
      }
      var hit = extState.savedOrders.find(function (x) { return x.id === docId || x.orderNumber === orderNum; });
      if (hit) hit.status = newStatus;
      try { localStorage.setItem(LOCAL_EXT_KEY, JSON.stringify(extState.savedOrders.slice(0, 80))); } catch (e) {}
    },

    print80: function (orderNum) {
      var ord = (extState.lastCreatedOrder && extState.lastCreatedOrder.orderNumber === orderNum)
        ? extState.lastCreatedOrder
        : extState.savedOrders.find(function (x) { return x.orderNumber === orderNum; });
      if (!ord) return toast("لم يتم العثور على بيانات الفاتورة", "error");
      var w = window.open("", "_blank", "width=340,height=580");
      if (!w) return toast("اسمح بالنوافذ المنبثقة للطباعة", "error");
      w.document.write(
        '<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>#' + esc(ord.orderNumber) + '</title></head>' +
        '<body style="font-family:Tahoma,sans-serif;width:76mm;margin:0 auto;padding:8px;font-size:12px;" onload="window.print()">' +
          '<div style="text-align:center;border-bottom:2px dashed #000;padding-bottom:6px;margin-bottom:6px;"><strong>🌿 زيت الشجرة المباركة</strong><br>بوليصة طلب #' + esc(ord.orderNumber) + '<br><small>' + esc(ord.source || "") + '</small></div>' +
          '<div><b>العميل:</b> ' + esc(ord.customerName) + '<br><b>هاتف:</b> ' + esc((ord.phones && ord.phones.primary) || "") + '<br><b>العنوان:</b> ' + esc((ord.location && ord.location.governorate) || "") + ' - ' + esc((ord.location && ord.location.details) || "") + '</div><hr>' +
          (ord.items || []).map(function (i) { return '<div style="display:flex;justify-content:space-between;"><span>' + esc(i.name) + ' ×' + i.quantity + '</span><span>' + (i.price * i.quantity) + 'ج</span></div>'; }).join("") +
          '<hr><div>الشحن: ' + Number(ord.shippingCost || 0) + ' ج' + (Number(ord.discount || 0) > 0 ? (' | خصم: -' + ord.discount + ' ج') : '') + '</div>' +
          '<strong style="font-size:15px;">المطلوب: ' + Number(ord.totalAmount || 0) + ' جنيه</strong>' +
          (ord.notes ? '<div style="margin-top:6px;font-size:11px;">ملاحظة: ' + esc(ord.notes) + '</div>' : '') +
        '</body></html>'
      );
      w.document.close();
    }
  };

  // =========================================================================
  // 7. INJECT PUBLIC "تتبع طلبك برقم الطلب" BUTTON + URL ROUTER ON BOOT
  // =========================================================================
  function injectCustomerTrackButton() {
    var ordersPanel = document.getElementById("customer-orders-panel") || document.getElementById("orders-panel");
    if (ordersPanel && !document.getElementById("v100-public-track-btn")) {
      var wrap = document.createElement("div");
      wrap.id = "v100-public-track-btn";
      wrap.style.cssText = "margin:10px 0;text-align:center;";
      wrap.innerHTML = '<button type="button" onclick="window.V100ExternalOrders.openTracker()" style="width:100%;max-width:420px;padding:11px 16px;border-radius:14px;border:1.5px solid #d59e2a;background:linear-gradient(135deg,#0f2e1d,#1e5235);color:#fde68a;font-family:Cairo,sans-serif;font-weight:900;font-size:.86rem;cursor:pointer;">🔍 تتبع طلب خارجي أو شحنة برقم الطلب (EXT-...)</button>';
      ordersPanel.insertBefore(wrap, ordersPanel.firstChild);
    }
  }

  function bootExternalOrdersModule() {
    var params = new URLSearchParams(location.search);
    var extLocToken = params.get("ext_loc");
    var trackOrderCode = params.get("track_order");

    if (extLocToken) {
      launchCustomerOneTimeMapPage(extLocToken.trim());
      return;
    }
    if (trackOrderCode) {
      openPublicOrderTracker(trackOrderCode.trim());
    }

    setTimeout(injectCustomerTrackButton, 1500);
    setTimeout(injectCustomerTrackButton, 4000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootExternalOrdersModule);
  else bootExternalOrdersModule();
})();
