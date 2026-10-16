/* ============================================================
   module-access.js  —  module subscriptions & access (CBE)
   Data: approvedSchools/{schoolId}.modules
     ["cbe"] | ["finance"] | ["finance","sba"] | ["all"]
     missing = LEGACY school -> CBE Analytics ONLY (was: full access)
   NOTE: this is the UI layer. Enforce the same rules in Firestore rules.

   CHANGES (this version):
   1. Legacy schools (no `modules` field) now get ONLY the modules in
      LEGACY_MODULES (CBE). Previously they got everything for free.
   2. Expiry: set REQUIRE_EXPIRY = true once every school has a
      subscriptionExpiry date; a missing date is then treated as expired.
   3. ModuleAccess.resolve / ModuleAccess.debug() exposed for testing.
   ============================================================ */
(function () {
  'use strict';
  if (window.ModuleAccess) return;

  /* ---- 0. CONFIG ---- */
  // What a school with NO `modules` field gets. After you migrate the data
  // (every school has an explicit modules array), change this to [].
  const LEGACY_MODULES = ['cbe'];
  // false = missing subscriptionExpiry means "no expiry" (safe during rollout)
  // true  = missing subscriptionExpiry means expired (use after migration)
  const REQUIRE_EXPIRY = false;

  /* ---- 1. MODULE CATALOG ---- */
  const MODULES = {
    finance:   { label: 'Finance',       icon: '💰', status: 'active', desc: 'Fee collection, expenses, ledger, capitation and finance staff.' },
    sba:       { label: 'SBA',           icon: '📊', status: 'active', desc: 'School-based assessment (SBA) page.' },
    cbe:       { label: 'CBE Analytics', icon: '📈', status: 'active', desc: 'Mark sheets, performance analysis, reports and results SMS to parents.' },
    elearning: { label: 'E-Learning',    icon: '🎓', status: 'soon',   desc: 'Online lessons, assignments and progress tracking.' }
  };
  const CORE = ['Dashboard', 'Teachers', 'Admissions', 'Referrals', 'Settings', 'Announcements'];
  const WA = '254704518130';

  /* ---- 2. WHICH MENU ITEMS BELONG TO WHICH MODULE ---- */
  const GATES = [
    ['a[href="finance"], a[href="/finance"]',       'finance'],
    ['[data-page="staff"]',                         'finance'],
    ['a[href="marksheet"], a[href="/marksheet"]',   'cbe'],
    ['a[href="analysis"],  a[href="/analysis"]',    'cbe'],
    ['a[href="sba"],       a[href="/sba"]',          'sba'],
    ['[data-page="elearning"]',                     'elearning'],
    ['[onclick*="sbNav(\'elearning\')"]',           'elearning']
  ];

  /* Maps page keys (used in sbNav) to modules */
  const PAGE_MODULE = {
    staff:      'finance',
    elearning:  'elearning'
  };

  const state = { loaded: false, owned: new Set(), raw: {} };
  let pendingPage = null;

  const activeKeys = () => Object.keys(MODULES).filter(k => MODULES[k].status === 'active');

  function resolve(d) {
    const active = activeKeys();
    let m = d && d.modules;
    if (m == null) return new Set(LEGACY_MODULES.filter(k => active.includes(k)));   // legacy: CBE only
    if (typeof m === 'object' && !Array.isArray(m)) m = Object.keys(m).filter(k => m[k]);
    if (!Array.isArray(m)) return new Set();
    if (m.includes('all')) return new Set(active);
    return new Set(m.filter(k => active.includes(k)));
  }
  function can(key) {
    return !!MODULES[key] && MODULES[key].status === 'active' && state.owned.has(key);
  }
  function upgradeLink(keys) {
    return '/renew?from=guard&add=' + encodeURIComponent((keys || []).join(','));
  }
  const say = (m, t) => { if (typeof window.toast === 'function') window.toast(m, t || 'info'); };

  /* ---- 3. STYLES ---- */
  const css = document.createElement('style');
  css.textContent = `
    .sb-item.locked,.qa-btn.locked{opacity:.55}
    .locked .sb-badge:not(.ma-tag){display:none!important}
    .ma-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-bottom:16px}
    .ma-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:16px;box-shadow:var(--sh);display:flex;flex-direction:column;gap:8px}
    .ma-card.on{border-color:var(--green)}
    .ma-card h4{font-family:'Space Grotesk',sans-serif;font-size:14px;font-weight:800;display:flex;align-items:center;gap:8px;justify-content:space-between}
    .ma-card p{font-size:12px;color:var(--text2);line-height:1.6;flex:1}
  `;
  document.head.appendChild(css);

  /* ---- 4. INJECT "MY PLAN" PAGE + SIDEBAR ITEM ---- */
  function inject() {
    const outer = document.querySelector('.outer');
    // Only the admin dashboard (which defines sbNav) gets the My Plan page.
    if (!outer || typeof window.sbNav !== 'function' || document.getElementById('pagePlan')) return;
    const pg = document.createElement('div');
    pg.className = 'page-view';
    pg.id = 'pagePlan';
    pg.innerHTML =
      '<div id="planSummary"></div>' +
      '<div class="ma-grid" id="planCards"></div>' +
      '<div class="panel"><div class="panel-head"><div class="panel-title">✅ Always included</div></div>' +
      '<div class="panel-body" style="font-size:12.5px;color:var(--text2);line-height:1.8">' + CORE.join(' · ') + '</div></div>';
    outer.appendChild(pg);

    const settings = document.querySelector('a.sb-item[href="/settings"], a.sb-item[href="settings"]');
    if (settings) {
      const b = document.createElement('button');
      b.className = 'sb-item';
      b.dataset.page = 'plan';
      b.innerHTML = '<span class="sb-item-icon">🧩</span><span class="sb-item-label">My Plan</span>';
      b.addEventListener('click', () => window.sbNav('plan'));
      settings.parentNode.insertBefore(b, settings);
    }

    // Apply data-module attributes to all gated elements
    GATES.forEach(([sel, key]) => {
      try {
        document.querySelectorAll(sel).forEach(n => { n.dataset.module = key; });
      } catch (_) {}
    });
  }

  /* ---- 5. DECORATE MENU (lock icons) ---- */
  function decorate() {
    document.querySelectorAll('[data-module]').forEach(n => {
      const k = n.dataset.module, m = MODULES[k];
      if (!m) return;
      const ok = can(k);
      n.classList.toggle('locked', !ok);
      n.querySelectorAll(':scope > .ma-tag').forEach(x => x.remove());
      if (!ok && n.classList.contains('sb-item')) {
        const t = document.createElement('span');
        t.className = 'sb-badge soon ma-tag';
        t.textContent = m.status === 'soon' ? 'SOON' : '🔒';
        n.appendChild(t);
      }
    });
  }

  /* ---- 6. LOCKED / UPGRADE POPUP ---- */
  function ensureModal() {
    if (document.getElementById('maOverlay')) return;
    const d = document.createElement('div');
    d.className = 'overlay';
    d.id = 'maOverlay';
    d.style.zIndex = '650';
    d.innerHTML =
      '<div class="modal" style="max-width:400px">' +
        '<div class="modal-head">' +
          '<div class="modal-title" id="maTitle"></div>' +
          '<button class="modal-close" id="maClose">✕</button>' +
        '</div>' +
        '<div class="modal-body">' +
          '<div class="confirm-icon" id="maIcon"></div>' +
          '<div class="confirm-msg" id="maMsg"></div>' +
        '</div>' +
        '<div class="modal-foot">' +
          '<button class="btn btn-outline" id="maPlan">View my plan</button>' +
          '<a class="btn btn-primary" id="maWa" style="text-decoration:none">⬆️ Upgrade plan</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target === d) d.classList.remove('open'); });
    d.querySelector('#maClose').onclick = () => d.classList.remove('open');
    d.querySelector('#maPlan').onclick = () => { d.classList.remove('open'); window.sbNav('plan'); };
  }

  function showLocked(key) {
    const m = MODULES[key];
    if (!m) return;
    if (m.status === 'soon' && typeof window.openComingSoon === 'function') {
      window.openComingSoon(m.label, m.icon, 'Coming soon', m.desc);
      return;
    }
    ensureModal();
    const d = document.getElementById('maOverlay');
    d.querySelector('#maTitle').textContent = '🔒 ' + m.label + ' is not in your plan';
    d.querySelector('#maIcon').textContent = m.icon;
    d.querySelector('#maMsg').innerHTML =
      '<strong>' + m.label + '</strong> — ' + m.desc +
      '<br><br>Add this module to your subscription to unlock it.';
    d.querySelector('#maWa').href = upgradeLink([key]);
    d.classList.add('open');
  }

  /* ---- 7. MY PLAN PAGE RENDER ---- */
  function renderPlan() {
    const box = document.getElementById('planCards');
    if (!box) return;
    const active = activeKeys();
    const missing = active.filter(k => !can(k));
    const exp = state.raw && state.raw.subscriptionExpiry && state.raw.subscriptionExpiry.toDate
      ? state.raw.subscriptionExpiry.toDate().toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' })
      : null;
    const full = missing.length === 0;

    document.getElementById('planSummary').innerHTML =
      '<div class="panel" style="margin-bottom:16px">' +
        '<div class="panel-body" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          '<div>' +
            '<div style="font-family:\'Space Grotesk\',sans-serif;font-size:16px;font-weight:800">' +
              (full ? '🌟 Full System' : state.owned.size + ' of ' + active.length + ' modules active') +
            '</div>' +
            '<div style="font-size:12px;color:var(--text3);margin-top:2px">' +
              (exp ? 'Subscription valid until ' + exp : 'Subscription active') +
            '</div>' +
          '</div>' +
          (full ? '' : '<a class="btn btn-primary" style="text-decoration:none" href="' + upgradeLink(missing) + '">⬆️ Upgrade to Full System</a>') +
        '</div>' +
      '</div>';

    box.innerHTML = Object.keys(MODULES).map(k => {
      const m = MODULES[k], ok = can(k), soon = m.status === 'soon';
      const chip = soon
        ? '<span class="sbadge pending">Coming soon</span>'
        : ok
          ? '<span class="sbadge active">Included</span>'
          : '<span class="sbadge suspended">Not included</span>';
      const btn = (!ok && !soon)
        ? '<a class="btn btn-outline btn-sm" style="text-decoration:none;align-self:flex-start" href="' + upgradeLink([k]) + '">➕ Add to plan</a>'
        : '';
      return '<div class="ma-card' + (ok ? ' on' : '') + '">' +
        '<h4><span>' + m.icon + ' ' + m.label + '</span>' + chip + '</h4>' +
        '<p>' + m.desc + '</p>' + btn +
        '</div>';
    }).join('');
  }

  /* ---- 8. APPLY PLAN (called from your approvedSchools listener) ---- */
  function apply(d) {
    state.raw = d || {};
    state.owned = resolve(d);
    const first = !state.loaded;
    state.loaded = true;
    inject();
    decorate();

    const pg = document.getElementById('pagePlan');
    if (pg && pg.classList.contains('active')) renderPlan();

    const cur = (typeof _currentPage !== 'undefined') ? _currentPage : null;
    if (cur && PAGE_MODULE[cur] && !can(PAGE_MODULE[cur])) window.sbNav('dashboard');
    if (first && pendingPage) { const p = pendingPage; pendingPage = null; window.sbNav(p); }
  }

  /* ---- 9. INTERCEPT CLICKS ON LOCKED ITEMS ---- */
  document.addEventListener('click', e => {
    const n = e.target.closest && e.target.closest('[data-module]');
    if (!n) return;
    if (!state.loaded) {
      e.preventDefault();
      e.stopImmediatePropagation();
      say('Checking your plan…');
      return;
    }
    const k = n.dataset.module;
    if (can(k)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    showLocked(k);
  }, true);

  /* ---- 10. WRAP sbNav (page switching) ---- */
  const _nav = window.sbNav;
  if (typeof _nav === 'function') {
    window.sbNav = function (page) {
      const k = PAGE_MODULE[page];
      if (k) {
        if (!state.loaded) { pendingPage = page; return; }
        if (!can(k)) { showLocked(k); return; }
      }
      _nav(page);
      if (page === 'plan') {
        const t = document.getElementById('topbarTitle');
        if (t) t.textContent = 'My Plan';
        renderPlan();
      }
    };
  }

  /* ---- 11. PAGE GUARD — fails CLOSED ----
     check(key) resolves {ok:true} or {ok:false, why}, where why is one of:
     'noauth' | 'norecord' | 'suspended' | 'expired' | 'module' | 'error'. */
  async function check(key) {
    const u = firebase.auth().currentUser;
    if (!u) return { ok: false, why: 'noauth' };
    try {
      const db = firebase.firestore();
      const us = await db.collection('users').doc(u.uid).get();
      const sid = (us.exists && us.data().schoolId) || u.uid;
      const s = await db.collection('approvedSchools').doc(sid).get();
      if (!s.exists)                          return { ok: false, why: 'norecord' };
      const d = s.data();
      if (d.status === 'suspended')           return { ok: false, why: 'suspended' };
      const exp = d.subscriptionExpiry?.toDate?.();
      if (exp ? exp <= new Date() : REQUIRE_EXPIRY)
                                              return { ok: false, why: 'expired' };
      if (!(MODULES[key]?.status === 'active' && resolve(d).has(key)))
                                              return { ok: false, why: 'module' };
      return { ok: true };
    } catch (e) {
      console.warn('[ModuleAccess] check failed:', e.message);
      return { ok: false, why: 'error' };    // can't verify → no access
    }
  }

  /* ---- 12. BLOCK OVERLAY (full-page, fails closed) ---- */
  function block(key, adminUrl, why) {
    const m = MODULES[key] || { label: key };
    const T = {
      module:    [m.label + ' is not in your plan',  'Your school\'s subscription doesn\'t include this module.'],
      expired:   ['Subscription expired',             'Your school\'s subscription has expired. Renew to continue.'],
      suspended: ['Account suspended',                'Your school\'s account is suspended. Please contact the administrator.'],
      norecord:  ['Access not configured',            'Your school\'s access is not set up yet. Please contact the administrator.'],
      error:     ['Could not verify your plan',       'Please check your connection and refresh. If this persists, contact your school admin.']
    }[why] || ['Access blocked', 'Please contact your school admin.'];

    const showUpgrade = why === 'module' || why === 'expired';
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0b1120;color:#e5e9f3;display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;padding:20px;text-align:center';
    o.innerHTML =
      '<div style="max-width:380px">' +
        '<div style="font-size:44px;margin-bottom:10px">🔒</div>' +
        '<h2 style="font-size:20px;margin-bottom:8px">' + T[0] + '</h2>' +
        '<p style="font-size:13px;color:#9aa6c4;line-height:1.7;margin-bottom:18px">' + T[1] + '</p>' +
        (showUpgrade
          ? '<a href="/renew?from=guard&add=' + encodeURIComponent(key) + '" style="display:block;padding:11px;background:#2563eb;color:#fff;border-radius:8px;font-weight:700;text-decoration:none;margin-bottom:10px">⬆️ Upgrade plan</a>'
          : '') +
        '<a href="' + adminUrl + '" style="display:block;padding:11px;border:1.5px solid #232f48;color:#9aa6c4;border-radius:8px;font-weight:600;text-decoration:none">← Back to dashboard</a>' +
      '</div>';
    document.body.appendChild(o);
  }

  /* ---- 13. GUARD PAGE (call at top of any gated page) ---- */
  function guardPage(key, opts) {
    const adminUrl = (opts && opts.adminUrl) || '/admin';
    firebase.auth().onAuthStateChanged(async u => {
      if (!u) return;
      const r = await check(key);
      if (!r.ok) block(key, adminUrl, r.why);
    });
  }

  /* ---- 14. TEST HELPERS ---- */
  function debug() {
    return {
      loaded: state.loaded,
      owned: [...state.owned],
      modulesField: state.raw && state.raw.modules,
      legacyFallback: LEGACY_MODULES,
      requireExpiry: REQUIRE_EXPIRY,
      can: Object.fromEntries(Object.keys(MODULES).map(k => [k, can(k)]))
    };
  }

  inject();
  window.ModuleAccess = { apply, can, check, guardPage, resolve, debug, MODULES };
})();
