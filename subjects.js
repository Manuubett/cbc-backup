/**
 * CBE Mark Sheet System — Subject Configuration
 * Copyright © 2026 Bett Emanuel — https://bett.website
 * All rights reserved.
 *
 * Centralised subject definitions for ALL CBC grades (1–14).
 * Import once in marksheet.html and analysis.html; both pages
 * call  getSubs(gradeStr)  to get the correct subject array.
 *
 * Subject object shape:
 *   { id, label, icon, gc, sc, parts? }
 *   parts: [{id, label}]  — compound subject with sub-scores
 *
 * Column-class conventions (for table header colouring):
 *   gc  = group colour class (thead row 1, wide span)
 *   sc  = sub-colour class   (thead row 2, narrow span)
 */

// ─────────────────────────────────────────────────────────────
// GRADE 1–3  Lower Primary (activity-based)
// ─────────────────────────────────────────────────────────────
const SUBS_LOWER = [
  { id:'math', label:'Mathematical Activities',  icon:'🔢', gc:'g-math', sc:'s-math' },
  { id:'eng',  label:'English',                  icon:'📖', gc:'g-eng',  sc:'s-eng'  },
  { id:'kis',  label:'Kiswahili',                icon:'🗣️', gc:'g-kis',  sc:'s-kis'  },
  { id:'int',  label:'Integrated Activities',    icon:'🌈', gc:'g-sci',  sc:'s-sci'  },
  { id:'crt',  label:'Creative Activities',      icon:'🎨', gc:'g-arts', sc:'s-arts' },
  { id:'cre',  label:'CRE',                      icon:'✝️', gc:'g-re',   sc:'s-re'   },
];

// ─────────────────────────────────────────────────────────────
// GRADE 4–6  Upper Primary
// ─────────────────────────────────────────────────────────────
const SUBS_UPPER = [
  { id:'math', label:'Mathematics',               icon:'🔢', gc:'g-math', sc:'s-math' },
  { id:'eng',  label:'English',                   icon:'📖', gc:'g-eng',  sc:'s-eng',
    parts:[{ id:'lang', label:'Language' },{ id:'comp', label:'Composition' }] },
  { id:'kis',  label:'Kiswahili',                 icon:'🗣️', gc:'g-kis',  sc:'s-kis',
    parts:[{ id:'lugha', label:'Lugha' },{ id:'insha', label:'Insha' }] },
  { id:'sci',  label:'Science and Technology',    icon:'🔬', gc:'g-sci',  sc:'s-sci'  },
  { id:'re',   label:'CRE',                       icon:'✝️', gc:'g-re',   sc:'s-re'   },
  { id:'soc',  label:'Social Studies',            icon:'🌍', gc:'g-soc',  sc:'s-soc'  },
  { id:'arts', label:'Creative Art and Sport',    icon:'🎨', gc:'g-arts', sc:'s-arts' },
  { id:'agri', label:'Agriculture and Nutrition', icon:'🌱', gc:'g-agri', sc:'s-agri' },
];

// ─────────────────────────────────────────────────────────────
// GRADE 7–9  Junior Secondary
// ─────────────────────────────────────────────────────────────
const SUBS_JUNIOR = [
  { id:'eng',  label:'English',                  icon:'📖', gc:'g-eng',  sc:'s-eng',
    parts:[{ id:'lang', label:'Language' },{ id:'comp', label:'Composition' }] },
  { id:'kis',  label:'Kiswahili / KSL',          icon:'🗣️', gc:'g-kis',  sc:'s-kis',
    parts:[{ id:'lugha', label:'Lugha' },{ id:'insha', label:'Insha' }] },
  { id:'math', label:'Mathematics',              icon:'🔢', gc:'g-math', sc:'s-math' },
  { id:'sci',  label:'Integrated Science',       icon:'🔬', gc:'g-sci',  sc:'s-sci'  },
  { id:'soc',  label:'Social Studies',           icon:'🌍', gc:'g-soc',  sc:'s-soc'  },
  { id:'re',   label:'Religious Ed.',            icon:'✝️', gc:'g-re',   sc:'s-re'   },
  { id:'arts', label:'Creative Arts & Sports',   icon:'🎨', gc:'g-arts', sc:'s-arts' },
  { id:'pret', label:'Pre-Technical',            icon:'🔧', gc:'g-pret', sc:'s-pret' },
  { id:'agri', label:'Agriculture & Nutrition',  icon:'🌱', gc:'g-agri', sc:'s-agri' },
];

// ─────────────────────────────────────────────────────────────
// GRADE 10–12  Senior School — Core + Selected Electives
// Based on KICD Senior School Curriculum Designs list
// ─────────────────────────────────────────────────────────────
const SUBS_SENIOR_CORE = [
  // ── COMPULSORY CORE (all students) ──
  { id:'eng',    label:'English',                    icon:'📖', gc:'g-eng',  sc:'s-eng',
    parts:[{ id:'lang', label:'Language' },{ id:'comp', label:'Composition' }] },
  { id:'kis',    label:'Kiswahili / KSL',            icon:'🗣️', gc:'g-kis',  sc:'s-kis',
    parts:[{ id:'lugha', label:'Lugha' },{ id:'insha', label:'Insha' }] },
  { id:'math',   label:'Mathematics',                icon:'🔢', gc:'g-math', sc:'s-math' },
  { id:'pe',     label:'Physical Education',         icon:'🏃', gc:'g-arts', sc:'s-arts' },
  { id:'csl',    label:'Community Service Learning', icon:'🤝', gc:'g-soc',  sc:'s-soc'  },
  // ── HUMANITIES & SOCIAL ──
  { id:'hist',   label:'History & Citizenship',      icon:'🏛️', gc:'g-soc',  sc:'s-soc'  },
  { id:'geo',    label:'Geography',                  icon:'🌍', gc:'g-soc',  sc:'s-soc'  },
  { id:'cre',    label:'CRE',                        icon:'✝️', gc:'g-re',   sc:'s-re'   },
  { id:'ire',    label:'IRE',                        icon:'☪️', gc:'g-re',   sc:'s-re'   },
  { id:'hre',    label:'HRE',                        icon:'🕉️', gc:'g-re',   sc:'s-re'   },
  { id:'biz',    label:'Business Studies',           icon:'💼', gc:'g-soc',  sc:'s-soc'  },
  // ── LANGUAGES ──
  { id:'liteng', label:'Literature in English',      icon:'📚', gc:'g-eng',  sc:'s-eng'  },
  { id:'kip',    label:'Kiswahili Kipevu',           icon:'📜', gc:'g-kis',  sc:'s-kis'  },
  { id:'fasih',  label:'Fasihi ya Kiswahili',        icon:'📜', gc:'g-kis',  sc:'s-kis'  },
  { id:'aeng',   label:'Advanced English',           icon:'📖', gc:'g-eng',  sc:'s-eng'  },
  { id:'arabic', label:'Arabic',                     icon:'🕌', gc:'g-kis',  sc:'s-kis'  },
  { id:'french', label:'French',                     icon:'🇫🇷', gc:'g-eng', sc:'s-eng'  },
  { id:'german', label:'German',                     icon:'🇩🇪', gc:'g-eng', sc:'s-eng'  },
  { id:'mandarin',label:'Chinese (Mandarin)',         icon:'🇨🇳', gc:'g-eng', sc:'s-eng'  },
  { id:'indig',  label:'Indigenous Languages',       icon:'🌿', gc:'g-eng',  sc:'s-eng'  },
  { id:'signl',  label:'Sign Language',              icon:'🤟', gc:'g-eng',  sc:'s-eng'  },
  { id:'ksl',    label:'Kenyan Sign Language',       icon:'🤟', gc:'g-eng',  sc:'s-eng'  },
  // ── SCIENCES ──
  { id:'phy',    label:'Physics',                    icon:'⚛️', gc:'g-sci',  sc:'s-sci'  },
  { id:'chem',   label:'Chemistry',                  icon:'🧪', gc:'g-sci',  sc:'s-sci'  },
  { id:'bio',    label:'Biology',                    icon:'🧬', gc:'g-sci',  sc:'s-sci'  },
  { id:'gsci',   label:'General Science',            icon:'🔬', gc:'g-sci',  sc:'s-sci'  },
  { id:'admath', label:'Advanced Mathematics',       icon:'📐', gc:'g-math', sc:'s-math' },
  // ── CREATIVE & PERFORMING ARTS ──
  { id:'music',  label:'Music and Dance',            icon:'🎵', gc:'g-arts', sc:'s-arts' },
  { id:'theatre',label:'Theatre and Film',           icon:'🎭', gc:'g-arts', sc:'s-arts' },
  { id:'farts',  label:'Fine Arts',                  icon:'🎨', gc:'g-arts', sc:'s-arts' },
  { id:'sport',  label:'Sports and Recreation',      icon:'⚽', gc:'g-arts', sc:'s-arts' },
  { id:'media',  label:'Media Technology',           icon:'📷', gc:'g-pret', sc:'s-pret' },
  // ── TECHNICAL & APPLIED ──
  { id:'aviation',label:'Aviation',                  icon:'✈️', gc:'g-pret', sc:'s-pret' },
  { id:'bldg',   label:'Building & Construction',    icon:'🏗️', gc:'g-pret', sc:'s-pret' },
  { id:'elec',   label:'Electricity',                icon:'⚡', gc:'g-pret', sc:'s-pret' },
  { id:'draw',   label:'Drawing & Design',           icon:'📏', gc:'g-pret', sc:'s-pret' },
  { id:'marine', label:'Marine & Fisheries',         icon:'🐟', gc:'g-agri', sc:'s-agri' },
  { id:'tech',   label:'Technology',                 icon:'💻', gc:'g-pret', sc:'s-pret' },
  { id:'metal',  label:'Metalwork',                  icon:'⚙️', gc:'g-pret', sc:'s-pret' },
  { id:'powmech',label:'Power Mechanics',            icon:'🔩', gc:'g-pret', sc:'s-pret' },
  { id:'agri',   label:'Agriculture',                icon:'🌱', gc:'g-agri', sc:'s-agri' },
  { id:'comp',   label:'Computer Studies',           icon:'🖥️', gc:'g-pret', sc:'s-pret' },
  { id:'home',   label:'Home Science',               icon:'🏠', gc:'g-agri', sc:'s-agri' },
];

// ─────────────────────────────────────────────────────────────
// DEFAULT subject sets per grade band
// Schools that want a custom subset for senior can call
//   setCustomSubs(gradeStr, subIdArray)  before rendering.
// ─────────────────────────────────────────────────────────────

/**
 * Default Senior School subject subset — the 9 most commonly
 * offered subjects. Schools override via setCustomSubs().
 */
const SUBS_SENIOR_DEFAULT = [
  { id:'eng',    label:'English',                    icon:'📖', gc:'g-eng',  sc:'s-eng',
    parts:[{ id:'lang', label:'Language' },{ id:'comp', label:'Composition' }] },
  { id:'kis',    label:'Kiswahili / KSL',            icon:'🗣️', gc:'g-kis',  sc:'s-kis',
    parts:[{ id:'lugha', label:'Lugha' },{ id:'insha', label:'Insha' }] },
  { id:'math',   label:'Mathematics',                icon:'🔢', gc:'g-math', sc:'s-math' },
  { id:'phy',    label:'Physics',                    icon:'⚛️', gc:'g-sci',  sc:'s-sci'  },
  { id:'chem',   label:'Chemistry',                  icon:'🧪', gc:'g-sci',  sc:'s-sci'  },
  { id:'bio',    label:'Biology',                    icon:'🧬', gc:'g-sci',  sc:'s-sci'  },
  { id:'hist',   label:'History & Citizenship',      icon:'🏛️', gc:'g-soc',  sc:'s-soc'  },
  { id:'geo',    label:'Geography',                  icon:'🌍', gc:'g-soc',  sc:'s-soc'  },
  { id:'biz',    label:'Business Studies',           icon:'💼', gc:'g-soc',  sc:'s-soc'  },
];

// ─────────────────────────────────────────────────────────────
// CUSTOM SUBJECT OVERRIDE
// Allows a school to choose which senior subjects appear
// Usage: setCustomSubs('Grade 10', ['eng','kis','math','bio','chem','phy'])
// ─────────────────────────────────────────────────────────────
const _customSubs = {};

window.setCustomSubs = function(gradeStr, idArray) {
  if (!Array.isArray(idArray) || !idArray.length) return;
  const filtered = SUBS_SENIOR_CORE.filter(s => idArray.includes(s.id));
  _customSubs[gradeStr] = filtered;
};

window.clearCustomSubs = function(gradeStr) {
  delete _customSubs[gradeStr];
};

// ─────────────────────────────────────────────────────────────
// SCHOOL-LEVEL SUBJECT PREFERENCES  (Grades 1–9)
// ─────────────────────────────────────────────────────────────
// Two things vary school-to-school below Senior School, and
// neither should require renaming any Firestore field (that
// would orphan already-saved marks):
//
//  1) Religious Education "flavour" — CRE / IRE / HRE.
//     The underlying subject slot keeps its existing id
//     ('cre' in Lower, 're' in Upper/Junior) — we only swap
//     the LABEL and ICON shown in the table header. Scores
//     already saved under cre_score / re_score keep working
//     no matter which flavour the school later switches to.
//
//  2) Computer Studies as a stand-alone subject in Lower /
//     Upper / Junior (off by default — many schools fold this
//     into Pre-Technical / Integrated Activities / Science and
//     Technology instead).
//     This is a genuinely NEW subject, id:'comp' (same id
//     Senior School already uses for Computer Studies). No
//     collision with English's "Composition" part — that one
//     lives under the field eng_comp, not comp_score.
//
// Read from window.schoolSettings (populated by
// loadSchoolBranding() in marksheet.html from the school's
// settings/{schoolId} Firestore doc). Expected fields:
//   religiousEd:            'CRE' | 'IRE' | 'HRE'   (default 'CRE')
//   includeComputerStudies: true | false             (default false)
//   combineLangCompUpper:   true | false             (default false)
//     — see note below.
// ─────────────────────────────────────────────────────────────
const RE_VARIANTS = {
  CRE: { label:'CRE', icon:'✝️' },
  IRE: { label:'IRE', icon:'☪️' },
  HRE: { label:'HRE', icon:'🕉️' },
};

const CS_SUBJECT = { id:'comp', label:'Computer Studies', icon:'🖥️', gc:'g-pret', sc:'s-pret' };

function _applySchoolPrefs(baseArr, gradeNum) {
  const settings = window.schoolSettings || {};
  const reChoice = RE_VARIANTS[settings.religiousEd] ? settings.religiousEd : 'CRE';
  const variant = RE_VARIANTS[reChoice];

  let arr = baseArr.map(s => {
    if (s.id === 'cre' || s.id === 're') {
      return { ...s, label: variant.label, icon: variant.icon };
    }
    return s;
  });

  // 3) Grade 4–6 English / Kiswahili — Composition & Insha toggle.
  //    Some schools DO NOT sit separate Composition / Insha papers
  //    at Upper Primary (Grade 4–6) — only a single combined score
  //    per language. Default (combineLangCompUpper unset/false)
  //    KEEPS the existing split behaviour, so nothing changes for
  //    schools that already rely on it. A school sets
  //    combineLangCompUpper:true to collapse eng/kis into a single
  //    score column for Grades 4–6 only (Grade 7+ is unaffected).
  //    NOTE: switching this flag changes which Firestore fields are
  //    read/written for eng/kis at this grade band (eng_score /
  //    kis_score instead of eng_lang+eng_comp / kis_lugha+kis_insha),
  //    so marks entered under one mode won't automatically appear
  //    under the other — decide per school before entering marks.
  if (gradeNum >= 4 && gradeNum <= 6 && settings.combineLangCompUpper) {
    arr = arr.map(s => {
      if ((s.id === 'eng' || s.id === 'kis') && s.parts) {
        const { parts, ...rest } = s;
        return rest;
      }
      return s;
    });
  }

  if (settings.includeComputerStudies && gradeNum >= 1 && gradeNum <= 9 && !arr.some(s => s.id === 'comp')) {
    arr = [...arr, CS_SUBJECT];
  }

  return arr;
}

/**
 * Lets a school set its Religious Education flavour, whether
 * Computer Studies shows as its own subject in Grades 1–9, and
 * whether Grade 4–6 English/Kiswahili combine Language+Composition
 * and Lugha+Insha into a single score (see _applySchoolPrefs above).
 * Call this once after loading settings (marksheet.html already
 * exposes window.schoolSettings — this is just a convenience
 * setter if you'd rather not touch that object directly).
 */
window.setSchoolSubjectPrefs = function({ religiousEd, includeComputerStudies, combineLangCompUpper } = {}) {
  window.schoolSettings = window.schoolSettings || {};
  if (religiousEd && RE_VARIANTS[religiousEd]) window.schoolSettings.religiousEd = religiousEd;
  if (typeof includeComputerStudies === 'boolean') window.schoolSettings.includeComputerStudies = includeComputerStudies;
  if (typeof combineLangCompUpper === 'boolean') window.schoolSettings.combineLangCompUpper = combineLangCompUpper;
};

// ─────────────────────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────────────────────

/**
 * Returns the subject array for a grade string like "Grade 7".
 * Respects custom overrides set via setCustomSubs(), and — for
 * Grades 1–9 — the school's Religious Ed. flavour / Computer
 * Studies preference / Grade 4–6 Composition-Insha combine
 * preference (see _applySchoolPrefs above).
 */
window.getSubs = function(gradeStr) {
  if (_customSubs[gradeStr]) return _customSubs[gradeStr];
  const n = parseInt((gradeStr || '').replace(/\D/g, ''), 10) || 0;
  if (n >= 1  && n <= 3)  return _applySchoolPrefs(SUBS_LOWER, n);
  if (n >= 4  && n <= 6)  return _applySchoolPrefs(SUBS_UPPER, n);
  if (n >= 7  && n <= 9)  return _applySchoolPrefs(SUBS_JUNIOR, n);
  if (n >= 10 && n <= 12) return SUBS_SENIOR_DEFAULT;
  return _applySchoolPrefs(SUBS_JUNIOR, n); // fallback
};

/**
 * Returns ALL available Senior School subjects (for a subject
 * picker UI that lets the admin choose which ones to show).
 */
window.isSeniorGrade = function(gradeStr) {
  const n = parseInt((gradeStr || '').replace(/\D/g, ''), 10) || 0;
  return n >= 10 && n <= 12;
};

window.getAllSeniorSubs = function() {
  return SUBS_SENIOR_CORE;
};

/**
 * For a SENIOR student — returns only the subjects they take.
 * studentSubIds = array of subject IDs from the student Firestore doc.
 * Falls back to SUBS_SENIOR_DEFAULT if none assigned yet.
 */
window.getStudentSubs = function(studentSubIds) {
  if (!Array.isArray(studentSubIds) || !studentSubIds.length) {
    return SUBS_SENIOR_DEFAULT;
  }
  return SUBS_SENIOR_CORE.filter(s => studentSubIds.includes(s.id));
};

/**
 * Returns the UNION of all subjects taken by any student in the class,
 * in SUBS_SENIOR_CORE order — used to build marksheet column headers.
 * studentsArr = [{id, subjects:[...]}, ...]
 */
window.getSeniorClassSubs = function(studentsArr) {
  const seen = new Set();
  studentsArr.forEach(s => {
    (Array.isArray(s.subjects) ? s.subjects : []).forEach(id => seen.add(id));
  });
  if (!seen.size) return SUBS_SENIOR_DEFAULT;
  return SUBS_SENIOR_CORE.filter(s => seen.has(s.id));
};

/**
 * Returns true if the grade uses Exam 1 / Exam 2 / Exam 3.
 * ALL CBC grades (1–14) sit three exams per term, so this
 * always returns true for any valid grade string.
 */
window.gradeUsesCats = function(gradeStr) {
  const n = parseInt((gradeStr || '').replace(/\D/g, ''), 10) || 0;
  return n >= 1; // every grade has 3 exams per term
};

/**
 * CBC Level lookup — takes a percentage (0-100).
 */
window.getLevel = function(pct) {
  if (pct >= 90) return { l:'EE1', p:8, c:'ee1' };
  if (pct >= 75) return { l:'EE2', p:7, c:'ee2' };
  if (pct >= 58) return { l:'ME1', p:6, c:'me1' };
  if (pct >= 41) return { l:'ME2', p:5, c:'me2' };
  if (pct >= 31) return { l:'AE1', p:4, c:'ae1' };
  if (pct >= 21) return { l:'AE2', p:3, c:'ae2' };
  if (pct >= 11) return { l:'BE1', p:2, c:'be1' };
  return               { l:'BE2', p:1, c:'be2' };
};

/**
 * Helper — get the subject score from a Firestore result record.
 * Returns null if the subject has no data.
 */
window.getSubjectScore = function(rec, sub) {
  if (!rec) return null;
  if (sub.parts) {
    const tot = rec[`${sub.id}_tot`];
    if (tot !== undefined && tot !== null && Number(tot) > 0) return Number(tot);
    const partSum = sub.parts.reduce((a, p) => {
      const v = rec[`${sub.id}_${p.id}`];
      return a + (v !== undefined && v !== null ? Number(v) : 0);
    }, 0);
    return partSum > 0 ? partSum : null;
  }
  const sc = rec[`${sub.id}_score`];
  return (sc !== undefined && sc !== null && Number(sc) > 0) ? Number(sc) : null;
};

/**
 * Helper — get the "out of" denominator from a result record.
 */
window.getSubjectOof = function(rec, sub, DEFAULT_OOF = 100) {
  if (!rec) return DEFAULT_OOF;
  if (sub.parts) {
    return sub.parts.reduce((a, p) => {
      return a + (rec[`oof_${sub.id}_${p.id}`] || DEFAULT_OOF);
    }, 0);
  }
  return rec[`oof_${sub.id}`] || DEFAULT_OOF;
};

// ─────────────────────────────────────────────────────────────
// LOWER/UPPER/JUNIOR PATHWAY INCLINATION PROFILE (Grades 1–9)
// Unlike Senior School's manually-assigned pathway, this is a
// COMPUTED diagnostic: it buckets a student's existing subject
// scores into the 3 CBC pathways and shows % strength in each,
// mirroring the "Pathway Performance Profile" seen on printed
// termly assessment reports. Purely derived — nothing is saved.
// ─────────────────────────────────────────────────────────────
const PATHWAY_SUBJECT_MAP = {
  lower:  { stem:['math','int'],              social:['eng','kis','cre'],      arts:['crt']  }, // Grade 1-3
  upper:  { stem:['math','sci','agri'],       social:['eng','kis','soc','re'], arts:['arts'] }, // Grade 4-6
  junior: { stem:['math','sci','pret','agri','comp'], social:['eng','kis','soc','re'], arts:['arts'] }, // Grade 7-9
};
function _pathwayBandForGrade(n) {
  if (n >= 1 && n <= 3) return 'lower';
  if (n >= 4 && n <= 6) return 'upper';
  if (n >= 7 && n <= 9) return 'junior';
  return null; // Senior School uses manual pathway assignment instead
}
/**
 * Computes a pathway inclination profile for Grades 1–9 from a
 * student's result record. Returns null for Senior School grades
 * (10-12) or grades with no scored subjects yet.
 *
 * rec      = the result record (same shape used by getSubjectScore)
 * gradeStr = e.g. "Grade 4"
 * subsArr  = optional; defaults to getSubs(gradeStr) — pass the
 *            already-resolved SUBS array if you have one, so RE
 *            flavour / Computer Studies prefs are respected.
 */
window.computeLowerPathwayProfile = function(rec, gradeStr, subsArr) {
  const n = parseInt((gradeStr || '').replace(/\D/g, ''), 10) || 0;
  const band = _pathwayBandForGrade(n);
  if (!band) return null;
  const map = PATHWAY_SUBJECT_MAP[band];
  const subs = subsArr || getSubs(gradeStr);
  const subsById = {};
  subs.forEach(s => { subsById[s.id] = s; });
  const defs = [
    { key: 'stem',   label: 'STEM',              icon: '🔬', color: '#1a56db' },
    { key: 'arts',   label: 'Arts & Sports',     icon: '🎨', color: '#c2410c' },
    { key: 'social', label: 'Social Sciences',   icon: '🌍', color: '#166534' },
  ];
  const results = defs.map(p => {
    const ids = map[p.key] || [];
    let score = 0, oof = 0;
    const areas = [];
    ids.forEach(id => {
      const sub = subsById[id];
      if (!sub) return; // e.g. 'comp' not enabled for this school
      const sc = getSubjectScore(rec, sub);
      if (sc === null) return;
      score += sc;
      oof += getSubjectOof(rec, sub);
      areas.push(sub.label);
    });
    const pct = oof > 0 ? (score / oof) * 100 : null;
    return { ...p, score, oof, pct, areas };
  }).filter(r => r.oof > 0); // only pathways with at least one scored subject
  if (!results.length) return null;
  const strongest = results.reduce((best, r) =>
    (r.pct !== null && (!best || r.pct > best.pct)) ? r : best, null);
  return { band, results, strongest };
};
/**
 * One-line narrative, matching the printed report's wording.
 */
window.getPathwayNarrative = function(strongest) {
  if (!strongest) return '';
  return `The learner demonstrates a strong inclination towards the ${strongest.label} pathway based on the assessed learning areas.`;
};

// ─────────────────────────────────────────────────────────────
// SCHOOL SUBJECT-PREFERENCES PICKER (Grades 1–9)
// Small settings widget an admin page can render — lets the
// school pick CRE / IRE / HRE, toggle Computer Studies, and
// toggle the Grade 4–6 Composition/Insha combine setting.
// Call renderSubjectPrefsPicker(containerId, currentSettings, onSave)
// onSave(prefs) receives
//   { religiousEd, includeComputerStudies, combineLangCompUpper }
// so the caller can persist it to settings/{schoolId} in Firestore.
// ─────────────────────────────────────────────────────────────
window.renderSubjectPrefsPicker = function(containerId, currentSettings, onSave) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const cur = currentSettings || window.schoolSettings || {};
  const reChoice = RE_VARIANTS[cur.religiousEd] ? cur.religiousEd : 'CRE';
  const csOn = !!cur.includeComputerStudies;
  const combineOn = !!cur.combineLangCompUpper;

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:14px">
      <div>
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);margin-bottom:6px">
          Religious Education (Grades 1–9)
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${Object.entries(RE_VARIANTS).map(([key, v]) => `
            <label style="display:flex;align-items:center;gap:6px;padding:6px 12px;border:1.5px solid var(--border);
                          border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:600">
              <input type="radio" name="_reChoice" value="${key}" ${reChoice===key?'checked':''}
                     style="accent-color:var(--accent)">
              <span>${v.icon} ${v.label}</span>
            </label>`).join('')}
        </div>
      </div>
      <div>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;font-weight:600">
          <input type="checkbox" id="_csToggle" ${csOn?'checked':''} style="width:14px;height:14px;accent-color:var(--accent)">
          <span>🖥️ Show Computer Studies as its own subject (Grades 1–9)</span>
        </label>
      </div>
      <div>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;font-weight:600">
          <input type="checkbox" id="_combineToggle" ${combineOn?'checked':''} style="width:14px;height:14px;accent-color:var(--accent)">
          <span>📖 Grade 4–6: combine Language + Composition and Lugha + Insha into a single English/Kiswahili score</span>
        </label>
        <div style="font-size:10.5px;color:var(--text3);margin-top:4px;margin-left:22px">
          Turn this ON if your Grade 4–6 classes do not sit separate Composition / Insha papers.
          Off by default (keeps the existing split columns). Switching this after marks have
          already been entered for a term won't move existing scores between the two formats.
        </div>
      </div>
      <div>
        <button id="_prefsSaveBtn" style="padding:6px 18px;background:var(--accent);color:#fff;border:none;
                border-radius:6px;font-weight:700;cursor:pointer;font-size:13px">
          ✅ Save Preferences
        </button>
      </div>
    </div>`;

  container.querySelector('#_prefsSaveBtn').addEventListener('click', () => {
    const religiousEd = container.querySelector('input[name="_reChoice"]:checked')?.value || 'CRE';
    const includeComputerStudies = container.querySelector('#_csToggle')?.checked || false;
    const combineLangCompUpper = container.querySelector('#_combineToggle')?.checked || false;
    window.setSchoolSubjectPrefs({ religiousEd, includeComputerStudies, combineLangCompUpper });
    if (typeof onSave === 'function') onSave({ religiousEd, includeComputerStudies, combineLangCompUpper });
  });
};

// ─────────────────────────────────────────────────────────────
// SUBJECT PICKER MODAL HELPER (Senior School only, Grade 10+)
// Call renderSubjectPicker(containerId, gradeStr, onSave)
// to render a checkbox grid of all senior subjects so the admin
// can pick which ones appear in the mark sheet.
// ─────────────────────────────────────────────────────────────
window.renderSubjectPicker = function(containerId, gradeStr, onSave) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const n = parseInt((gradeStr || '').replace(/\D/g, ''), 10) || 0;
  if (n < 10) {
    container.innerHTML = '<p style="color:var(--text3);font-size:12px">Subject picker only available for Senior School (Grade 10+). For Grades 1–9, use renderSubjectPrefsPicker() to set Religious Education flavour and Computer Studies.</p>';
    return;
  }

  const current = _customSubs[gradeStr]?.map(s => s.id) || SUBS_SENIOR_DEFAULT.map(s => s.id);
  const all = SUBS_SENIOR_CORE;

  // Group by gc for visual separation
  const groups = {};
  all.forEach(s => {
    const g = s.gc || 'other';
    if (!groups[g]) groups[g] = [];
    groups[g].push(s);
  });

  const groupLabels = {
    'g-eng':'Languages', 'g-kis':'Kiswahili', 'g-math':'Mathematics',
    'g-sci':'Sciences', 'g-soc':'Humanities & Social', 'g-re':'Religious Education',
    'g-arts':'Creative & Performing Arts', 'g-pret':'Technical & Applied',
    'g-agri':'Agriculture & Home Science'
  };

  let html = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px">`;
  Object.entries(groups).forEach(([gc, subs]) => {
    html += `<div>
      <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;
                  color:var(--text3);margin-bottom:6px">${groupLabels[gc] || gc}</div>`;
    subs.forEach(s => {
      const checked = current.includes(s.id) ? 'checked' : '';
      html += `<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;
                             cursor:pointer;padding:3px 0;color:var(--text)">
        <input type="checkbox" value="${s.id}" ${checked}
               style="width:14px;height:14px;accent-color:var(--accent)">
        <span>${s.icon} ${s.label}</span>
      </label>`;
    });
    html += `</div>`;
  });
  html += `</div>
  <div style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end">
    <button onclick="window._subPickerSave('${gradeStr}')"
            style="padding:6px 18px;background:var(--accent);color:#fff;border:none;
                   border-radius:6px;font-weight:700;cursor:pointer;font-size:13px">
      ✅ Apply Subjects
    </button>
    <button onclick="window.clearCustomSubs('${gradeStr}');if(typeof onSave==='function')onSave()"
            style="padding:6px 14px;background:none;border:1.5px solid var(--border);
                   border-radius:6px;font-weight:600;cursor:pointer;font-size:12px;color:var(--text2)">
      Reset to Default
    </button>
  </div>`;

  container.innerHTML = html;

  window._subPickerSave = function(gradeStr) {
    const ids = [...container.querySelectorAll('input[type=checkbox]:checked')].map(cb => cb.value);
    if (!ids.length) { alert('Select at least one subject.'); return; }
    window.setCustomSubs(gradeStr, ids);
    if (typeof onSave === 'function') onSave(ids);
  };
};
