/* ============================================================
   renew-modules.js — module picker + pricing for renew.html
   Load AFTER the main inline script of renew.html.
   Uses the page's globals: PLANS, selectedPlanId, auth, db,
   fromRegister, uidFromUrl, toast, wireManualFallbackLinks.
   ============================================================ */
(function () {
  'use strict';

  /* ---- 1. CATALOG & PRICES ------------------------------------------------
     CBE Analytics = base plan (1,399 at your current prices).
     Finance and SBA cost 1,000/mo each when bought WITHOUT CBE Analytics
     ("solo"), and 500/mo each when bought WITH it ("addon").
     Termly/annual use the same discount ratios as before.
     When E-Learning is released: status:'active' and set its prices.          */
  const MODULES = {
    cbe:       { label: 'CBE Analytics', icon: '📈', status: 'active', solo: 1399, addon: 1399, desc: 'Mark sheets, analysis, reports & results SMS' },
    finance:   { label: 'Finance',       icon: '💰', status: 'active', solo: 1000, addon: 500,  desc: 'Fees, expenses, ledger & finance staff' },
    sba:       { label: 'SBA',           icon: '📊', status: 'active', solo: 1000, addon: 500,  desc: 'School-based assessment (SBA) page' },
    elearning: { label: 'E-Learning',    icon: '🎓', status: 'soon',   solo: 0,    addon: 0,    desc: 'Online lessons & assignments' }
  };
  // Your current CBE Analytics prices — only used to derive the termly/annual factors
  const BASE_TOTALS = { monthly: 1399, termly: 3499, annual: 13388 };

  const active = () => Object.keys(MODULES).filter(k => MODULES[k].status === 'active');
  let sel = new Set(['cbe']);       // default: base plan; user adds modules
  let paid = null;                  // snapshot taken when the STK prompt is sent
  let preloaded = false;

  const isFull = () => active().every(k => sel.has(k));
  const fmt = n => 'Ksh ' + Number(n).toLocaleString('en-US');
  // Price of a set of modules: add-ons are cheaper when CBE Analytics is in the set
  function monthlyFor(keys) {
    const withCbe = keys.includes('cbe');
    return keys.reduce((s, k) => s + ((withCbe ? MODULES[k].addon : MODULES[k].solo) || 0), 0);
  }

  const monthlySum = () => monthlyFor([...sel]);
  function priceFor(period) {
    return Math.round(monthlySum() * BASE_TOTALS[period] / BASE_TOTALS.monthly);
  }
  function resolveMods(d) {
    let m = d && d.modules;
    if (m == null) return ['cbe'];                        // legacy school: renew as the base plan, add modules on top
    if (!Array.isArray(m)) m = Object.keys(m).filter(k => m[k]);
    if (m.includes('all')) return active();
    return m.filter(k => active().includes(k));
  }

  /* ---- 2. STYLES ---- */
  const css = document.createElement('style');
  css.textContent = `
    .mp-section{margin-bottom:20px}
    .mp-card{display:flex;align-items:center;gap:12px;border:1.5px solid var(--border);border-radius:var(--r2);padding:11px 13px;margin-bottom:8px;cursor:pointer;background:var(--surface);transition:all .15s}
    .mp-card:hover:not(.off){border-color:#93c5fd}
    .mp-card.on{border-color:var(--accent);background:var(--accent-light)}
    .mp-card.off{opacity:.55;cursor:not-allowed}
    .mp-full{border-color:#10b981}
    .mp-full.on{border-color:var(--accent)}
    .mp-check{width:20px;height:20px;border-radius:5px;border:2px solid var(--border2);display:grid;place-items:center;font-size:12px;font-weight:800;color:transparent;flex-shrink:0}
    .mp-card.on .mp-check{background:var(--accent);border-color:var(--accent);color:#fff}
    .mp-info{flex:1;min-width:0}
    .mp-name{font-weight:700;font-size:13.5px}
    .mp-desc{font-size:11.5px;color:var(--text3)}
    .mp-price{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:13.5px;text-align:right;white-space:nowrap}
    .mp-price small{display:block;font-size:10.5px;color:var(--text3);font-weight:500}
    .mp-chip{display:inline-block;background:var(--green-bg);color:var(--green-tx);font-size:10px;font-weight:800;padding:1px 8px;border-radius:20px;margin-left:6px}
    .mp-note{font-size:11.5px;color:var(--amber-tx);background:var(--amber-bg);border-radius:var(--r3);padding:7px 10px;margin-top:6px}
  `;
  document.head.appendChild(css);

  /* ---- 3. RENDER PICKER ---- */
  function renderPicker() {
    const box = document.getElementById('mpBox');
    if (!box) return;
    const withCbe = sel.has('cbe');
    let html = '';
    Object.keys(MODULES).forEach(k => {
      const m = MODULES[k];
      if (m.status !== 'active') {
        html += `<div class="mp-card off" data-k="${k}"><div class="mp-check"></div>
          <div class="mp-info"><div class="mp-name">${m.icon} ${m.label}</div><div class="mp-desc">${m.desc}</div></div>
          <div class="mp-price">Coming soon</div></div>`;
        return;
      }
      let price, small;
      if (k === 'cbe') { price = fmt(m.solo); small = 'per month'; }
      else if (withCbe) { price = '+ ' + fmt(m.addon); small = 'per month'; }
      else { price = fmt(m.solo); small = 'or ' + fmt(m.addon) + ' with CBE Analytics'; }
      html += `<div class="mp-card ${sel.has(k) ? 'on' : ''}" data-k="${k}"><div class="mp-check">✓</div>
        <div class="mp-info"><div class="mp-name">${m.icon} ${m.label}${k === 'cbe' ? '<span class="mp-chip">Base plan</span>' : ''}</div><div class="mp-desc">${m.desc}</div></div>
        <div class="mp-price">${price}<small>${small}</small></div></div>`;
    });
    html += `<div class="mp-card mp-full ${isFull() ? 'on' : ''}" data-full="1"><div class="mp-check">✓</div>
      <div class="mp-info"><div class="mp-name">🌟 Select all modules</div><div class="mp-desc">Full system — ${fmt(monthlyFor(active()))} per month</div></div></div>`;
    if (!withCbe && sel.size) {
      const extra = monthlyFor([...sel, 'cbe']) - monthlyFor([...sel]);
      html += `<div class="mp-note">💡 Add CBE Analytics for just + ${fmt(extra)} per month — Finance and SBA then cost ${fmt(MODULES.finance.addon)} each.</div>`;
    }
    box.innerHTML = html;
  }

  /* ---- 4. PRICING → PLAN CARDS ---- */
  function recalc() {
    ['monthly', 'termly', 'annual'].forEach(p => {
      const amt = priceFor(p);
      PLANS[p].amount = amt;
      PLANS[p].display = fmt(amt);
      const card = document.getElementById('plan' + p[0].toUpperCase() + p.slice(1));
      if (!card) return;
      const a = card.querySelector('.plan-amount');
      if (a) a.textContent = fmt(amt);
      const e = card.querySelector('.plan-equiv');
      if (e) e.textContent = '≈ ' + fmt(Math.round(amt / PLANS[p].months)) + '/mo';
    });
    const mo = priceFor('monthly');
    [['termly', 3], ['annual', 12]].forEach(([p, m]) => {
      const b = document.querySelector('.bt-opt[data-plan="' + p + '"] .save-badge');
      if (b && mo > 0) b.textContent = 'Save ' + Math.round((1 - priceFor(p) / (mo * m)) * 100) + '%';
    });
    const s = document.getElementById('summaryAmount');
    if (s) s.textContent = PLANS[selectedPlanId].display;
    renderPicker();
    if (typeof wireManualFallbackLinks === 'function') wireManualFallbackLinks();
  }

  /* ---- 5. INJECT UI ---- */
  function inject() {
    const body = document.querySelector('#screen1 .card-body');
    const toggle = body && body.querySelector('.billing-toggle');
    if (!body || !toggle || document.getElementById('mpBox')) return;

    const sec = document.createElement('div');
    sec.className = 'mp-section';
    sec.innerHTML = '<div class="fs-title">Choose your modules</div><div id="mpBox"></div>' +
      '<div class="hint">Admissions, students, teachers, referrals and settings are always included.</div>';
    body.insertBefore(sec, toggle);

    sec.addEventListener('click', e => {
      const c = e.target.closest('.mp-card');
      if (!c) return;
      if (c.dataset.full) {
        sel = new Set(active());
      } else {
        const k = c.dataset.k;
        if (!MODULES[k] || MODULES[k].status !== 'active') { toast('E-Learning is coming soon', 'err'); return; }
        if (sel.has(k)) {
          if (sel.size === 1) { toast('Select at least one module', 'err'); return; }
          sel.delete(k);
        } else sel.add(k);
      }
      recalc();
    });

    const sub = document.querySelector('#screen1 .card-head-sub');
    if (sub) sub.textContent = 'Pick the modules you need, then a billing period';

    const planRow = document.getElementById('receiptPlan');
    if (planRow && planRow.closest('.rb-row')) {
      planRow.closest('.rb-row').insertAdjacentHTML('afterend',
        '<div class="rb-row"><span class="rb-label">Modules</span><span class="rb-value" id="receiptModules">—</span></div>');
    }
  }

  /* ---- 6. PRELOAD CURRENT MODULES (renewals) + ?add=finance,sba ---- */
  function preload() {
    const add = (new URLSearchParams(location.search).get('add') || '').split(',')
      .filter(k => MODULES[k] && MODULES[k].status === 'active');
    auth.onAuthStateChanged(async u => {
      if (preloaded) return;
      preloaded = true;
      let base = null;
      if (!fromRegister) {
        const uid = uidFromUrl || (u && u.uid);
        if (uid) {
          try {
            const s = await db.collection('approvedSchools').doc(uid).get();
            if (s.exists) base = resolveMods(s.data());
          } catch (e) { console.warn('[renew-modules] could not read current plan:', e.message); }
        }
      }
      if (base && base.length) sel = new Set(base);
      add.forEach(k => sel.add(k));
      if (!sel.size) sel = new Set(active());
      recalc();
    });
  }

  /* ---- 7. HOOKS CALLED FROM renew.html ---- */
  function snapshot() {
    const planId = selectedPlanId;
    const full = isFull();
    return {
      modules: [...sel],
      planId,
      amount: PLANS[planId].amount,
      labels: full ? 'Full System' : [...sel].map(k => MODULES[k].label).join(', ')
    };
  }
  const forPayment = () => { paid = snapshot(); return paid.modules; };      // sent to the backend with the STK push
  const current = () => paid || snapshot();
  const firestoreFields = () => ({
    modules: current().modules,
    modulesUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
  });
  function afterPaid() {
    const c = current();
    try {
      localStorage.setItem('cbe_pay_modules', JSON.stringify(c.modules));    // read by register.html
      localStorage.setItem('cbe_pay_amount', String(c.amount));
    } catch (_) {}
    const r = document.getElementById('receiptModules');
    if (r) r.textContent = c.labels;
  }

  /* manual-pay link carries the module choice */
  const _bm = window.buildManualPayUrl;
  if (typeof _bm === 'function') {
    window.buildManualPayUrl = function () {
      const u = _bm();
      const m = [...sel].join(',');
      return u + (u.indexOf('?') > -1 ? '&' : '?') + 'modules=' + encodeURIComponent(m);
    };
  }

  inject();
  recalc();
  preload();

  window.ModulePlan = { forPayment, firestoreFields, afterPaid, MODULES, priceFor };
})();
