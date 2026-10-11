'use strict';
/**
 * billing.js — module pricing, verified payments and subscription activation.
 *
 * INSTALL (server.js): right after the normalisePhone() function, add
 *
 *   require('./billing').install(app, {
 *     db, admin, daraja, sendTelegram, normalisePhone,
 *     isDuplicateRequest, creditWallet, creditReferralReward,
 *   });
 *
 * Routes registered here run BEFORE the older routes with the same path in
 * server.js, so they replace them. After testing you can delete the old
 * versions of: /api/stk-push, /api/daraja/stk-callback, /api/pay/status/:txRef,
 * /api/manual-payments/submit, /api/manual-payments/approve,
 * /api/schools/approve, /api/referrals/credit.
 *
 * WHAT THIS FIXES
 *  - The server (not the browser) works out the price from plan + modules.
 *  - A payment is only believed after Safaricom confirms it (STK Query), so a
 *    forged callback can't activate anything.
 *  - The server (Admin SDK) writes approvedSchools.modules / subscriptionExpiry.
 *    Browsers no longer can (see the Firestore rules changes).
 *  - New schools: payment is confirmed first, then CLAIMED by the signed-in
 *    admin via POST /api/subscription/claim.
 */

const crypto = require('crypto');

// ── PRICING — keep in sync with renew.html ──────────────────────────────────
const BASE_TOTALS = { monthly: 1399, termly: 3499, annual: 13388 };   // CBE Analytics (base plan)
const MODULE_PRICES = {                                                // per month
  cbe:     { solo: 1399, addon: 1399 },
  finance: { solo: 1000, addon: 500 },    // 1,000 without CBE, 500 with CBE
  sba:     { solo: 1000, addon: 500 },
  // elearning: { solo: ?, addon: ? },    // add when E-Learning is released
};
const PLAN_MONTHS    = { monthly: 1, termly: 3, annual: 12 };
const ACTIVE_MODULES = Object.keys(MODULE_PRICES);

// true  = renewing/upgrading early adds time on top of the current expiry
// false = new expiry is always "today + plan length" (previous behaviour)
const EXTEND_FROM_CURRENT_EXPIRY = true;

const OWNER_UID = process.env.OWNER_UID || 'TX0AUlVnW1cUr2x8Hgw3dYE45Xe2';

/** -> canonical module list, or null if invalid. Missing = base plan (old clients). */
function normaliseModules(input) {
  if (input == null) return ['cbe'];
  if (!Array.isArray(input) || input.length === 0) return null;
  const set = new Set();
  for (const k of input) {
    if (k === 'all') { ACTIVE_MODULES.forEach(m => set.add(m)); continue; }
    if (!MODULE_PRICES[k]) return null;                  // unknown or not-yet-released module
    set.add(k);
  }
  return ACTIVE_MODULES.filter(k => set.has(k));
}
function monthlyPrice(mods) {
  const withCbe = mods.includes('cbe');
  return mods.reduce((s, k) => s + (withCbe ? MODULE_PRICES[k].addon : MODULE_PRICES[k].solo), 0);
}
function computeAmount(plan, mods) {
  return Math.round(monthlyPrice(mods) * BASE_TOTALS[plan] / BASE_TOTALS.monthly);
}

function install(app, ctx) {
  const { db, admin, daraja, sendTelegram, normalisePhone, isDuplicateRequest, creditWallet, creditReferralReward } = ctx;
  if (!db) { console.warn('[billing] Firebase not configured — billing routes not installed'); return; }

  const FieldValue = admin.firestore.FieldValue;
  const Timestamp  = admin.firestore.Timestamp;
  const iso = () => new Date().toISOString();
  const tg  = (m) => { try { sendTelegram(m); } catch (_) {} };

  // ── auth helpers ──────────────────────────────────────────────────────────
  const bearer = req => { const m = /^Bearer (.+)$/i.exec(req.headers.authorization || ''); return m ? m[1] : null; };
  async function decodeToken(req) {
    const t = bearer(req);
    if (!t) return null;
    try { return await admin.auth().verifyIdToken(t); } catch (_) { return null; }
  }
  /** signed-in school ADMIN -> schoolId (== their uid), else null */
  async function schoolAdminOf(req) {
    const d = await decodeToken(req);
    if (!d) return null;
    const snap = await db.collection('users').doc(d.uid).get();
    if (!snap.exists) return null;
    const u = snap.data();
    if (u.disabled === true || u.role !== 'admin') return null;
    if ((u.schoolId || d.uid) !== d.uid) return null;
    return d.uid;
  }
  const safeEqual = (a, b) => {
    const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
    return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
  };
  /** platform owner: valid ADMIN_API_KEY in body, or a Firebase token for the owner account */
  async function isOwnerRequest(req) {
    const key = process.env.ADMIN_API_KEY;
    if (key && safeEqual(req.body && req.body.adminKey, key)) return true;
    const d = await decodeToken(req);
    return !!d && d.uid === OWNER_UID;
  }

  // ── activate / extend a school's subscription (Admin SDK write) ───────────
  async function activateSubscription({ schoolId, plan, modules, txRef, mpesaCode }) {
    const ref = db.collection('approvedSchools').doc(schoolId);
    const cur = (await ref.get()).data() || {};
    const curExp = cur.subscriptionExpiry && cur.subscriptionExpiry.toDate ? cur.subscriptionExpiry.toDate() : null;
    const now = new Date();
    let expiry;

    if (cur.renewedByTxRef === txRef && curExp) {
      expiry = curExp;                                   // already applied for this payment — never double-extend
    } else {
      let base = now;
      if (EXTEND_FROM_CURRENT_EXPIRY && curExp && curExp > now) base = curExp;
      expiry = new Date(base);
      expiry.setMonth(expiry.getMonth() + PLAN_MONTHS[plan]);
      await ref.set({
        status:             'approved',
        subscription:       plan,
        subscriptionExpiry: Timestamp.fromDate(expiry),
        modules,
        modulesUpdatedAt:   FieldValue.serverTimestamp(),
        message:            '',
        contact:            null,
        footer:             null,
        renewedAt:          FieldValue.serverTimestamp(),
        renewedByTxRef:     txRef,
        renewedPlan:        plan,
      }, { merge: true });
    }

    await db.collection('users').doc(schoolId).set({
      paid: true, paidAt: iso(), mpesaCode: mpesaCode || null, txRef,
      status: 'active', approved: true, suspended: false,
      subscription: {
        plan, modules, status: 'active',
        paidAt: Timestamp.fromDate(now), expiresAt: Timestamp.fromDate(expiry), lastTxRef: txRef,
      },
    }, { merge: true });

    return { expiry, modules };
  }

  // ── confirm a payment exactly once, then apply it ─────────────────────────
  async function confirmPayment(txRef, { mpesaCode, paidAmount, phone } = {}) {
    const payRef = db.collection('payments').doc(txRef);

    const out = await db.runTransaction(async tx => {
      const s = await tx.get(payRef);
      if (!s.exists) return { skip: 'missing' };
      const d = s.data();
      if (d.status === 'confirmed') return { skip: 'already', d };
      const expected = Number(d.amount) || 0;
      if (paidAmount != null && Number(paidAmount) < expected) {
        tx.set(payRef, { status: 'failed', failReason: 'underpaid', paidAmount: Number(paidAmount),
                         mpesaCode: mpesaCode || null, updatedAt: iso() }, { merge: true });
        return { skip: 'underpaid', d };
      }
      tx.set(payRef, { status: 'confirmed', verified: true, mpesaCode: mpesaCode || null,
                       paidAmount: paidAmount != null ? Number(paidAmount) : expected,
                       confirmedAt: iso(), updatedAt: iso() }, { merge: true });
      return { d };
    });

    if (out.skip === 'already') {
      if (mpesaCode && !out.d.mpesaCode) await payRef.set({ mpesaCode }, { merge: true }).catch(() => {});
      return { applied: false, reason: 'already' };
    }
    if (out.skip === 'underpaid') {
      tg(`⚠️ <b>UNDERPAID STK PAYMENT — NOT ACTIVATED</b>\n\n🆔 txRef: <code>${txRef}</code>\n` +
         `💰 Expected Ksh ${out.d.amount}, received Ksh ${paidAmount}\n🧾 ${mpesaCode || '—'}\n⏰ ${new Date().toLocaleString('en-KE')}`);
      return { applied: false, reason: 'underpaid' };
    }
    if (out.skip) return { applied: false, reason: out.skip };

    const d = out.d;
    const amount = Number(paidAmount != null ? paidAmount : d.amount) || 0;

    if (d.type === 'wallet_topup' && d.schoolId) {
      await creditWallet(d.schoolId, amount, { txRef, mpesaCode: mpesaCode || '', phone: phone || '' });
      tg(`💚 <b>WALLET TOP-UP CONFIRMED</b>\n\n🏫 schoolId: <code>${d.schoolId}</code>\n💰 Ksh ${amount}\n` +
         `🧾 ${mpesaCode || '—'}\n🆔 <code>${txRef}</code>\n⏰ ${new Date().toLocaleString('en-KE')}`);
      return { applied: true, kind: 'wallet' };
    }

    if (d.type === 'subscription') {
      const modules = d.modules || ['cbe'];
      if (!d.userId) {                                   // registration: no account yet — claimed later
        tg(`💚 <b>REGISTRATION PAYMENT CONFIRMED</b> (awaiting account)\n\n📞 <code>${d.phone || '—'}</code>\n` +
           `💰 Ksh ${amount}\n📦 ${d.plan} · ${modules.join(', ')}\n🧾 ${mpesaCode || '—'}\n🆔 <code>${txRef}</code>\n⏰ ${new Date().toLocaleString('en-KE')}`);
        return { applied: true, kind: 'registration' };
      }
      try {
        await activateSubscription({ schoolId: d.userId, plan: d.plan, modules, txRef, mpesaCode });
        try { await creditReferralReward(d.userId, d.plan); } catch (e) { console.error('[Referral] credit failed:', e.message); }
      } catch (e) {
        console.error('[billing] activation failed:', e.message);
        await payRef.set({ activationFailed: true, activationError: e.message }, { merge: true }).catch(() => {});
        tg(`🚨 <b>PAID BUT NOT ACTIVATED</b>\n\n👤 <code>${d.userId}</code>\n🆔 <code>${txRef}</code>\n❗ ${e.message}`);
        return { applied: true, kind: 'renewal', activationFailed: true };
      }
      tg(`💚 <b>PAYMENT CONFIRMED</b>\n\n📞 <code>${d.phone || '—'}</code>\n💰 Ksh ${amount}\n📦 ${d.plan} · ${modules.join(', ')}\n` +
         `🧾 ${mpesaCode || '—'}\n👤 <code>${d.userId}</code>\n🆔 <code>${txRef}</code>\n⏰ ${new Date().toLocaleString('en-KE')}`);
      return { applied: true, kind: 'renewal' };
    }
    return { applied: true, kind: 'other' };
  }

  async function retryActivation(txRef, d) {
    try {
      await activateSubscription({ schoolId: d.userId, plan: d.plan, modules: d.modules || ['cbe'], txRef, mpesaCode: d.mpesaCode });
      await db.collection('payments').doc(txRef).set({ activationFailed: false, activatedAt: iso() }, { merge: true });
    } catch (e) { console.error('[billing] retry activation failed:', e.message); }
  }

  /** flip a payment from 'pending' only — never overwrites a confirmed one */
  async function markIfPending(txRef, patch) {
    const ref = db.collection('payments').doc(txRef);
    await db.runTransaction(async tx => {
      const s = await tx.get(ref);
      if (s.exists && s.data().status === 'pending') tx.set(ref, { ...patch, updatedAt: iso() }, { merge: true });
    });
  }

  /** The body of a callback is NOT trusted — Safaricom is asked directly. */
  async function settleWithSafaricom(txRef, cb) {
    let q;
    try { q = await daraja.stkQuery(txRef); }
    catch (_) { return { state: 'pending' }; }          // still being processed
    const code = (q && q.ResultCode != null) ? String(q.ResultCode) : '';
    if (code === '0') {
      const items = (cb && cb.CallbackMetadata && cb.CallbackMetadata.Item) || [];
      const get = n => { const i = items.find(x => x.Name === n); return i ? i.Value : undefined; };
      await confirmPayment(txRef, {
        mpesaCode:  get('MpesaReceiptNumber') || null,
        paidAmount: get('Amount') != null ? Number(get('Amount')) : null,
        phone:      get('PhoneNumber') != null ? String(get('PhoneNumber')) : null,
      });
      return { state: 'confirmed' };
    }
    if (code) {
      const status = code === '1032' ? 'cancelled' : 'failed';
      await markIfPending(txRef, { status, resultCode: code, resultDesc: (q && q.ResultDesc) || '' });
      return { state: status };
    }
    return { state: 'pending' };
  }

  // ══ POST /api/stk-push — price is decided HERE ════════════════════════════
  app.post('/api/stk-push', async (req, res) => {
    const body = req.body || {};
    const { phone, plan, requestId } = body;
    if (!phone) return res.status(400).json({ success: false, message: 'phone is required' });
    if (!PLAN_MONTHS[plan]) return res.status(400).json({ success: false, message: 'A valid plan is required (monthly, termly or annual)' });
    const mods = normaliseModules(body.modules);
    if (!mods) return res.status(400).json({ success: false, message: 'Invalid modules selected' });

    const purpose = body.type === 'registration' ? 'registration' : 'renewal';
    let schoolId = null;
    if (purpose === 'renewal') {
      schoolId = await schoolAdminOf(req);
      if (!schoolId) return res.status(401).json({ success: false, message: 'Please sign in again as the school admin to renew.' });
    }

    const amount = computeAmount(plan, mods);
    if (body.amount != null && Number(body.amount) !== amount) {
      return res.status(400).json({
        success: false, error: 'PRICE_MISMATCH', expected: amount,
        message: `Prices have changed — please refresh the page and try again (expected Ksh ${amount.toLocaleString('en-US')}).`,
      });
    }

    const dedupeKey = `stk:${requestId || `${schoolId || 'reg'}:${phone}:${amount}`}`;
    if (isDuplicateRequest(dedupeKey)) {
      return res.status(409).json({ success: false, error: 'DUPLICATE_REQUEST',
        message: 'A payment request for this number was just sent — check your phone before retrying.' });
    }

    try {
      const mobile = normalisePhone(phone);
      const result = await daraja.stkPush({
        phone: mobile, amount,
        accountReference: schoolId || 'Registration',
        transactionDesc:  `${plan} plan`,
        callbackPath:     '/api/daraja/stk-callback',
      });
      if (result.ResponseCode !== '0') {
        console.error('[STK Push] Daraja rejected request:', result);
        return res.status(400).json({ success: false, message: 'STK Push failed', error: result });
      }
      const txRef = result.CheckoutRequestID;
      await db.collection('payments').doc(txRef).set({
        type: 'subscription', purpose, userId: schoolId, phone: mobile, amount, plan, modules: mods,
        status: 'pending', txRef, merchantRequestId: result.MerchantRequestID, createdAt: iso(),
      });
      tg(`📱 <b>STK PUSH SENT</b>\n\n📞 <code>${mobile}</code>\n💰 Ksh ${amount}\n📦 ${plan} · ${mods.join(', ')}\n` +
         `🎯 ${purpose}\n🆔 <code>${txRef}</code>\n⏰ ${new Date().toLocaleString('en-KE')}`);
      return res.json({ success: true, message: '✅ STK Push sent! Check your phone.', txRef, amount, data: result });
    } catch (error) {
      console.error('[STK Push] Error:', (error.response && error.response.data) || error.message);
      return res.status(400).json({ success: false, message: 'STK Push failed', error: (error.response && error.response.data) || error.message });
    }
  });

  // ══ POST /api/daraja/stk-callback — verified with Safaricom ═══════════════
  app.post('/api/daraja/stk-callback', async (req, res) => {
    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    try {
      const cb = req.body && req.body.Body && req.body.Body.stkCallback;
      if (!cb || !cb.CheckoutRequestID) return;
      const txRef = cb.CheckoutRequestID;
      const snap = await db.collection('payments').doc(txRef).get();
      if (!snap.exists) { console.warn('[STK Callback] unknown txRef ignored:', txRef); return; }
      if (snap.data().status !== 'pending') return;       // replay / already settled
      const r = await settleWithSafaricom(txRef, cb);
      console.log(`[STK Callback] txRef:${txRef} -> ${r.state}`);
    } catch (e) { console.error('[STK Callback] Error:', e.message); }
  });

  // ══ GET /api/pay/status/:txRef ════════════════════════════════════════════
  app.get('/api/pay/status/:txRef', async (req, res) => {
    try {
      const txRef = req.params.txRef;
      const ref = db.collection('payments').doc(txRef);
      let snap = await ref.get();
      if (!snap.exists) return res.json({ status: 'pending' });
      let d = snap.data();
      if (d.status === 'pending') {
        await settleWithSafaricom(txRef, null);
        snap = await ref.get(); d = snap.data();
      }
      if (d.status === 'confirmed' || d.status === 'completed') {
        if (d.activationFailed && d.userId) await retryActivation(txRef, d);
        return res.json({ status: 'confirmed' });
      }
      return res.json({ status: d.status || 'pending', resultDesc: d.resultDesc || d.failReason || null });
    } catch (e) {
      console.error('[Pay Status] Error:', e.message);
      return res.status(500).json({ error: 'Could not check status' });
    }
  });

  // ══ POST /api/subscription/claim — new schools claim their payment ════════
  // Body: { txRef }  (STK payment)   or   { manualId }  (manual payment verified by you)
  // Header: Authorization: Bearer <Firebase ID token of the NEW school admin>
  app.post('/api/subscription/claim', async (req, res) => {
    const schoolId = await schoolAdminOf(req);
    if (!schoolId) return res.status(401).json({ success: false, message: 'Please sign in to activate your subscription.' });
    const { txRef, manualId } = req.body || {};
    if (!txRef && !manualId) return res.status(400).json({ success: false, message: 'txRef or manualId required' });

    try {
      if (txRef) {
        const payRef = db.collection('payments').doc(String(txRef));
        const out = await db.runTransaction(async tx => {
          const s = await tx.get(payRef);
          if (!s.exists) return { err: [404, 'Payment not found'] };
          const d = s.data();
          if (d.type !== 'subscription' || d.purpose !== 'registration' || d.verified !== true) return { err: [400, 'This payment cannot be used for registration'] };
          if (d.status !== 'confirmed') return { err: [409, 'Payment not confirmed yet — please wait a moment and retry'] };
          if (d.claimedBy && d.claimedBy !== schoolId) return { err: [409, 'This payment has already been used'] };
          if (!d.claimedBy) tx.set(payRef, { claimedBy: schoolId, userId: schoolId, claimedAt: iso() }, { merge: true });
          return { d };
        });
        if (out.err) return res.status(out.err[0]).json({ success: false, message: out.err[1] });
        const d = out.d;
        const modules = d.modules || ['cbe'];
        const r = await activateSubscription({ schoolId, plan: d.plan, modules, txRef: String(txRef), mpesaCode: d.mpesaCode });
        try { await creditReferralReward(schoolId, d.plan); } catch (e) { console.error('[Referral] credit failed:', e.message); }
        tg(`✅ <b>REGISTRATION ACTIVATED</b>\n\n🏫 <code>${schoolId}</code>\n📦 ${d.plan} · ${modules.join(', ')}\n🆔 <code>${txRef}</code>`);
        return res.json({ success: true, modules, expiry: r.expiry.toISOString() });
      }

      // manual payment verified by the owner while the school had no account
      const mRef = db.collection('manualPayments').doc(String(manualId));
      const out = await db.runTransaction(async tx => {
        const s = await tx.get(mRef);
        if (!s.exists) return { err: [404, 'Payment not found'] };
        const d = s.data();
        if (d.claimedBy && d.claimedBy !== schoolId) return { err: [409, 'This payment has already been used'] };
        if (d.status !== 'verified_awaiting_account' && !(d.claimedBy === schoolId)) return { err: [409, 'This payment has not been verified yet'] };
        if (!d.claimedBy) tx.set(mRef, { claimedBy: schoolId, claimedAt: iso() }, { merge: true });
        return { d };
      });
      if (out.err) return res.status(out.err[0]).json({ success: false, message: out.err[1] });
      const d = out.d;
      const modules = d.modules || ['cbe'];
      const r = await activateSubscription({ schoolId, plan: d.plan, modules, txRef: `manual:${manualId}`, mpesaCode: d.mpesaCode });
      await mRef.set({ status: 'confirmed', schoolId, approvedAt: iso(), approvedByTxRef: `manual:${manualId}` }, { merge: true });
      try { await creditReferralReward(schoolId, d.plan); } catch (e) { console.error('[Referral] credit failed:', e.message); }
      tg(`✅ <b>MANUAL REGISTRATION ACTIVATED</b>\n\n🏫 <code>${schoolId}</code>\n📦 ${d.plan} · ${modules.join(', ')}`);
      return res.json({ success: true, modules, expiry: r.expiry.toISOString() });
    } catch (e) {
      console.error('[Claim] Error:', e.message);
      return res.status(500).json({ success: false, message: 'Could not activate subscription. Please retry.' });
    }
  });

  // ══ MANUAL PAYMENTS — now carry modules + expected amount ═════════════════
  app.post('/api/manual-payments/submit', async (req, res) => {
    const { schoolId, schoolName, phone, mpesaCode, amount, plan, type, requestId, rawMessage } = req.body || {};
    if (!phone)     return res.status(400).json({ error: 'phone required' });
    if (!mpesaCode) return res.status(400).json({ error: 'M-Pesa confirmation code required' });
    if (!amount || isNaN(amount)) return res.status(400).json({ error: 'valid amount required' });
    if (!plan || !PLAN_MONTHS[plan]) return res.status(400).json({ error: 'valid plan required (monthly|termly|annual)' });
    const mods = normaliseModules(req.body.modules);
    if (!mods) return res.status(400).json({ error: 'invalid modules' });

    const cleanCode = String(mpesaCode).trim().toUpperCase();
    const dedupeKey = `manual:${requestId || cleanCode}`;
    if (isDuplicateRequest(dedupeKey)) {
      return res.status(409).json({ error: 'DUPLICATE_REQUEST', message: 'This submission was already received moments ago — no need to resend.' });
    }

    try {
      const mobile = normalisePhone(phone);
      const existing = await db.collection('manualPayments')
        .where('mpesaCode', '==', cleanCode).where('status', 'in', ['pending', 'confirmed']).limit(1).get();
      if (!existing.empty) {
        return res.status(409).json({ error: 'CODE_ALREADY_SUBMITTED', message: 'This M-Pesa code has already been submitted and is pending or already approved.' });
      }

      let sid = schoolId || null, verified = false;
      const tokenSchool = await schoolAdminOf(req);
      if (tokenSchool) { sid = tokenSchool; verified = true; }          // trust the token over the body

      const expectedAmount = computeAmount(plan, mods);
      const docRef = await db.collection('manualPayments').add({
        schoolId: sid, schoolIdVerified: verified, schoolName: schoolName || '',
        phone: mobile, mpesaCode: cleanCode, amount: Number(amount), plan, modules: mods, expectedAmount,
        type: type || 'renewal', status: 'pending', submittedAt: iso(), rawMessage: String(rawMessage || '').slice(0, 500),
      });
      tg(`🧾 <b>MANUAL PAYMENT SUBMITTED — NEEDS VERIFICATION</b>\n\n🏫 ${schoolName || sid || 'Unknown'}${verified ? '' : ' (school id NOT verified)'}\n` +
         `📞 <code>${mobile}</code>\n📦 ${plan} · ${mods.join(', ')}\n💰 Paid Ksh ${amount} · expected Ksh ${expectedAmount}\n` +
         `🧾 Code: <b>${cleanCode}</b>\n🆔 <code>${docRef.id}</code>\n⏰ ${new Date().toLocaleString('en-KE')}`);
      return res.json({ success: true, id: docRef.id, message: 'Submitted! We will verify your payment and activate your account shortly.' });
    } catch (err) {
      console.error('[Manual Payment] Submit error:', err.message);
      return res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/manual-payments/approve', async (req, res) => {
    if (!(await isOwnerRequest(req))) return res.status(401).json({ error: 'Unauthorized' });
    const { id, action, note, force } = req.body || {};
    if (!id || !['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'id and action (approve|reject) required' });

    try {
      const ref = db.collection('manualPayments').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Not found' });
      const data = snap.data();
      if (data.status !== 'pending') return res.status(409).json({ error: 'ALREADY_PROCESSED', message: `This request was already ${data.status}.` });

      if (action === 'reject') {
        await ref.set({ status: 'rejected', rejectedAt: iso(), rejectionNote: note || '' }, { merge: true });
        tg(`🚫 <b>MANUAL PAYMENT REJECTED</b>\n\n🏫 ${data.schoolName || data.schoolId || 'Unknown'}\n🧾 ${data.mpesaCode}\n📝 ${note || '—'}\n🆔 <code>${id}</code>`);
        return res.json({ success: true, message: 'Rejected.' });
      }

      const modules = data.modules || ['cbe'];
      const expected = data.expectedAmount != null ? data.expectedAmount : computeAmount(data.plan, modules);
      if (Number(data.amount) < expected && !force) {
        return res.status(409).json({ error: 'UNDERPAID',
          message: `Submitted amount Ksh ${data.amount} is below the plan price Ksh ${expected}. Send force:true to approve anyway.` });
      }

      if (!data.schoolId) {
        await ref.set({ status: 'verified_awaiting_account', verifiedAt: iso() }, { merge: true });
        tg(`✅ <b>MANUAL PAYMENT VERIFIED (no account yet)</b>\n\n📞 ${data.phone}\n🧾 ${data.mpesaCode}\n💰 Ksh ${data.amount}\n` +
           `📦 ${data.plan} · ${modules.join(', ')}\n🆔 <code>${id}</code>\n\nThe school activates itself when it signs in (claim with manualId).`);
        return res.json({ success: true, message: 'Verified — the school can now claim it when its account is created.' });
      }

      const r = await activateSubscription({ schoolId: data.schoolId, plan: data.plan, modules, txRef: `manual:${id}`, mpesaCode: data.mpesaCode });
      try { await creditReferralReward(data.schoolId, data.plan); } catch (e) { console.error('[Manual] referral credit failed:', e.message); }
      await ref.set({ status: 'confirmed', approvedAt: iso(), approvedByTxRef: `manual:${id}` }, { merge: true });
      tg(`✅ <b>MANUAL PAYMENT APPROVED</b>\n\n🏫 ${data.schoolName || data.schoolId}\n📦 ${data.plan} · ${modules.join(', ')}\n` +
         `💰 Ksh ${data.amount}\n📅 Expires ${r.expiry.toLocaleDateString('en-KE')}\n🆔 <code>${id}</code>`);
      return res.json({ success: true, message: 'Approved and activated.' });
    } catch (err) {
      console.error('[Manual Payment] Approve error:', err.message);
      return res.status(500).json({ error: err.message });
    }
  });

  // ══ PROTECTED: these were open to anyone on the internet ═════════════════
  // /api/schools/approve could create an approvedSchools doc with no expiry (= free access forever).
  app.post('/api/schools/approve', async (req, res) => {
    if (!(await isOwnerRequest(req))) return res.status(401).json({ error: 'Unauthorized' });
    const { userId, action, note } = req.body || {};
    if (!userId || !['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'userId and action (approve|reject) required' });
    try {
      const now = iso();
      if (action === 'approve') {
        const s = await db.collection('schools').doc(userId).get();
        await db.collection('schools').doc(userId).set({ status: 'approved', approvedAt: now }, { merge: true });
        await db.collection('approvedSchools').doc(userId).set({ ...(s.data() || {}), status: 'approved', approvedAt: now }, { merge: true });
        await db.collection('users').doc(userId).set({ approved: true, approvedAt: now }, { merge: true });
        tg(`✅ <b>SCHOOL APPROVED</b>\n\n🏫 <b>${(s.data() && s.data().name) || userId}</b>\n🆔 <code>${userId}</code>`);
        return res.json({ success: true, message: 'School approved.' });
      }
      await db.collection('schools').doc(userId).set({ status: 'rejected', rejectedAt: now, rejectionNote: note || '' }, { merge: true });
      await db.collection('users').doc(userId).set({ approved: false, rejected: true, rejectedAt: now, rejectionNote: note || '' }, { merge: true });
      tg(`🚫 <b>SCHOOL REJECTED</b>\n\n🆔 <code>${userId}</code>\n📝 ${note || '—'}`);
      return res.json({ success: true, message: 'School rejected.' });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update school' });
    }
  });

  // /api/referrals/credit paid out wallet money to anyone who called it.
  app.post('/api/referrals/credit', async (req, res) => {
    if (!(await isOwnerRequest(req))) return res.status(401).json({ error: 'Unauthorized' });
    const { schoolId, plan } = req.body || {};
    if (!schoolId || !plan) return res.status(400).json({ error: 'schoolId and plan required' });
    try { await creditReferralReward(schoolId, plan); return res.json({ success: true }); }
    catch (err) { console.error('[Referral] /api/referrals/credit failed:', err.message); return res.status(500).json({ error: err.message }); }
  });

  console.log('✅ billing routes installed (server-side pricing, verified payments, module activation)');
}

module.exports = { install, normaliseModules, computeAmount, monthlyPrice, MODULE_PRICES, BASE_TOTALS, PLAN_MONTHS };
