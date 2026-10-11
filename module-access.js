/* ============================================================
   module-access.js  —  module subscriptions & access (CBE)
   Data: approvedSchools/{schoolId}.modules
     ["finance"] | ["finance","sba"] | ["all"]   (missing = legacy full access)
   NOTE: this is the UI layer. Enforce the same rules in Firestore rules.
   ============================================================ */
(function () {
  'use strict';
  if (window.ModuleAccess) return;

  /* ---- 1. MODULE CATALOG (flip elearning to 'active' when released) ---- */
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
    ['a[href="finance"]', 'finance'],
    ['[data-page="staff"]', 'finance'],
    ['a[href="marksheet"]', 'cbe'],
    ['a[href="sba"]', 'sba'],            // change "sba" if your SBA page has a different link
    ['a[href="analysis"]', 'cbe'],
    ['[data-page="elearning"]', 'elearning'],
    ['[onclick*="sbNav(\'elearning\')"]', 'elearning']
  ];
  const PAGE_MODULE = { staff: 'finance', elearning: 'elearning' };

  const state = { loaded: false, owned: new Set(), raw: {} };
  let pendingPage = null;

  const activeKeys = () => Object.keys(MODULES).filter(k => MODULES[k].status === 'active');

  function resolve(d) {
    const active = activeKeys();
    let m = d && d.modules;
    if (m == null) return new Set(active);                       // legacy schools: full access
    if (typeof m === 'object' && !Array.isArray(m)) m = Object.keys(m).filter(k => m[k]);
    if (!Array.isArray(m)) return new Set();
    if (m.includes('all')) return new Set(active);
    return new Set(m.filter(k => active.includes(k)));
  }
  function can(key) {
    return !!MODULES[key] && MODULES[key].status === 'active' && state.owned.has(key);
  }
  function waLink(keys) {
    const names = keys.map(k => MODULES[k].label).join(', ');
    const school = (state.raw && state.raw.schoolName) || '';
    const msg = `Hello, I'd like to add ${names} to my CBE subscription${school ? ' (' + school + ')' : ''}.`;
    return `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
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
    if (!outer || document.getElementById('pagePlan')) return;
    const pg = document.createElement('div');
    pg.className = 'page-view';
    pg.id = 'pagePlan';
    pg.innerHTML = '<div id="planSummary"></div><div class="ma-grid" id="planCards"></div>' +
      '<div class="panel"><div class="panel-head"><div class="panel-title">✅ Always included</div></div>' +
      '<div class="panel-body" style="font-size:12.5px;color:var(--text2);line-height:1.8">' + CORE.join(' · ') + '</div></div>';
    outer.appendChild(pg);

    const settings = document.querySelector('a.sb-item[href="/settings"]');
    if (settings) {
      const b = document.createElement('button');
      b.className = 'sb-item';
      b.dataset.page = 'plan';
      b.innerHTML = '<span class="sb-item-icon">🧩</span><span class="sb-item-label">My Plan</span>';
      b.addEventListener('click', () => window.sbNav('plan'));
      settings.parentNode.insertBefore(b, settings);
    }
    GATES.forEach(([sel, key]) => document.querySelectorAll(sel).forEach(n => { n.dataset.module = key; }));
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
    d.innerHTML = '<div class="modal" style="max-width:400px"><div class="modal-head"><div class="modal-title" id="maTitle"></div>' +
      '<button class="modal-close" id="maClose">✕</button></div><div class="modal-body"><div class="confirm-icon" id="maIcon"></div>' +
      '<div class="confirm-msg" id="maMsg"></div></div><div class="modal-foot"><button class="btn btn-outline" id="maPlan">View my plan</button>' +
      '<a class="btn btn-primary" id="maWa" target="_blank" rel="noopener" style="text-decoration:none">💬 Upgrade</a></div></div>';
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
    d.querySelector('#maMsg').innerHTML = '<strong>' + m.label + '</strong> — ' + m.desc +
      '<br><br>Add this module to your subscription to unlock it.';
    d.querySelector('#maWa').href = waLink([key]);
    d.classList.add('open');
  }

  /* ---- 7. MY PLAN PAGE RENDER ---- */
  function renderPlan() {
    const box = document.getElementById('planCards');
    if (!box) return;
    const active = activeKeys();
    const missing = active.filter(k => !can(k));
    const exp = state.raw && state.raw.subscriptionExpiry && state.raw.subscriptionExpiry.toDate
      ? state.raw.subscriptionExpiry.toDate().toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }) : null;
    const full = missing.length === 0;
    document.getElementById('planSummary').innerHTML =
      '<div class="panel" style="margin-bottom:16px"><div class="panel-body" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
      '<div><div style="font-family:\'Space Grotesk\',sans-serif;font-size:16px;font-weight:800">' +
      (full ? '🌟 Full System' : state.owned.size + ' of ' + active.length + ' modules active') + '</div>' +
      '<div style="font-size:12px;color:var(--text3);margin-top:2px">' + (exp ? 'Subscription valid until ' + exp : 'Subscription active') + '</div></div>' +
      (full ? '' : '<a class="btn btn-primary" target="_blank" rel="noopener" style="text-decoration:none" href="' + waLink(missing) + '">⬆️ Upgrade to Full System</a>') +
      '</div></div>';
    box.innerHTML = Object.keys(MODULES).map(k => {
      const m = MODULES[k], ok = can(k), soon = m.status === 'soon';
      const chip = soon ? '<span class="sbadge pending">Coming soon</span>'
        : ok ? '<span class="sbadge active">Included</span>' : '<span class="sbadge suspended">Not included</span>';
      const btn = (!ok && !soon) ? '<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" style="text-decoration:none;align-self:flex-start" href="' + waLink([k]) + '">➕ Add to plan</a>' : '';
      return '<div class="ma-card' + (ok ? ' on' : '') + '"><h4><span>' + m.icon + ' ' + m.label + '</span>' + chip + '</h4><p>' + m.desc + '</p>' + btn + '</div>';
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
    if (cur && PAGE_MODULE[cur] && !can(PAGE_MODULE[cur])) window.sbNav('dashboard');   // plan changed while viewing
    if (first && pendingPage) { const p = pendingPage; pendingPage = null; window.sbNav(p); }
  }

  /* ---- 9. INTERCEPT CLICKS ON LOCKED ITEMS ---- */
  document.addEventListener('click', e => {
    const n = e.target.closest && e.target.closest('[data-module]');
    if (!n) return;
    if (!state.loaded) { e.preventDefault(); e.stopImmediatePropagation(); say('Checking your plan…'); return; }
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

  /* ---- 11. PAGE GUARD for finance / marksheet / analysis pages ---- */
  function block(key, adminUrl) {
    const m = MODULES[key] || { label: key, icon: '🔒' };
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0b1120;color:#e5e9f3;display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;padding:20px;text-align:center';
    o.innerHTML = '<div style="max-width:380px"><div style="font-size:44px;margin-bottom:10px">🔒</div>' +
      '<h2 style="font-size:20px;margin-bottom:8px">' + m.label + ' is not in your plan</h2>' +
      '<p style="font-size:13px;color:#9aa6c4;line-height:1.7;margin-bottom:18px">Your school\'s subscription doesn\'t include this module. Upgrade to unlock it.</p>' +
      '<a href="https://wa.me/' + WA + '?text=' + encodeURIComponent("Hello, I'd like to add " + m.label + ' to my CBE subscription.') + '" target="_blank" rel="noopener" style="display:block;padding:11px;background:#16a34a;color:#fff;border-radius:8px;font-weight:700;text-decoration:none;margin-bottom:10px">💬 Upgrade via WhatsApp</a>' +
      '<a href="' + adminUrl + '" style="display:block;padding:11px;border:1.5px solid #232f48;color:#9aa6c4;border-radius:8px;font-weight:600;text-decoration:none">← Back to dashboard</a></div>';
    document.body.appendChild(o);
  }
  function guardPage(key, opts) {
    const adminUrl = (opts && opts.adminUrl) || 'admin';
    const auth = firebase.auth(), db = firebase.firestore();
    auth.onAuthStateChanged(async u => {
      if (!u) return;                                   // the page's own login check handles this
      try {
        const us = await db.collection('users').doc(u.uid).get();
        const sid = (us.exists && us.data().schoolId) || u.uid;
        const s = await db.collection('approvedSchools').doc(sid).get();
        const owned = resolve(s.exists ? s.data() : { modules: [] });
        if (!(MODULES[key] && MODULES[key].status === 'active' && owned.has(key))) block(key, adminUrl);
      } catch (e) {
        console.warn('[ModuleAccess] guard check failed (rules enforce access):', e.message);  // fail-open; Firestore rules are the real lock
      }
    });
  }

  inject();
  window.ModuleAccess = { apply, can, guardPage, MODULES };
})();
