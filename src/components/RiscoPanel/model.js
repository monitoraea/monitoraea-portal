import { bisectLeft, bisectRight, quantileSorted, mean as d3mean } from 'd3';
import { DIMS, RAMP, norm, f2, f3, pc } from './constants';

/*
 * Modelo do RC-Água: monta a árvore (risco > dimensões > temas > indicadores) e calcula, para os
 * 5.570 municípios, os índices de cada nó. É uma função pura de (dados brutos, cenário).
 * Composição provisória: médias simples e pesos iguais; cada nível é normalizado (min-max) entre municípios.
 */
export function buildModel(raw, cen, meta) {
  const N = raw.m.length;
  const MUN = raw.m.map((m) => [m[0], m[1], m[2], norm(m[1])]);
  const byCode = new Map(MUN.map((m, k) => [m[0], k]));

  const nodes = new Map();
  const ALLIND = [];
  const RC = { id: 'rc', name: 'RC-Água', full: 'Risco climático em água', kind: 'rc', bad: true, children: [] };
  const VUL = { id: 'vul', name: 'Vulnerabilidade', kind: 'vul', bad: true, parent: RC, children: [] };
  let EA_T; let CAP; let SEN; let EXP; let AME;

  DIMS.forEach((d) => {
    const dn = { id: d.id, name: d.name, kind: 'dim', dim: d, bad: d.dir > 0, children: [] };
    dn.parent = d.v ? VUL : RC;
    if (d.v) VUL.children.push(dn);
    nodes.set(d.id, dn);
    if (d.id === 'ame') AME = dn;
    if (d.id === 'exp') EXP = dn;
    if (d.id === 'sen') SEN = dn;
    if (d.id === 'cap') CAP = dn;
    d.temas.forEach((t, ti) => {
      const tn = { id: `${d.id}t${ti}`, name: t.n, kind: 'tema', dim: d, bad: d.dir > 0, ea: !!t.ea, parent: dn, children: [] };
      dn.children.push(tn);
      nodes.set(tn.id, tn);
      if (t.ea) EA_T = tn;
      t.inds.forEach((x) => {
        const n = {
          id: x.c == null ? `na${ALLIND.length}` : `c${x.c}`, name: x.n, kind: 'ind', col: x.c, dim: d,
          inv: !!x.inv, e: !!x.e, dev: !!x.dev, scen: x.scen || null, ea: !!t.ea,
          bad: d.dir * (x.inv ? -1 : 1) > 0, parent: tn,
        };
        tn.children.push(n);
        nodes.set(n.id, n);
        ALLIND.push(n);
      });
    });
  });
  RC.children = [AME, EXP, VUL];
  nodes.set('rc', RC);
  nodes.set('vul', VUL);
  const EASH = { id: 'eash', name: 'Parcela da EA na capacidade adaptativa', kind: 'x', bad: false, pct: true };
  const EARC = { id: 'earc', name: 'Redução do RC-Água atribuída à EA', kind: 'x', bad: false, pts: true };
  nodes.set('eash', EASH);
  nodes.set('earc', EARC);

  const active = (c) => !c.scen || c.scen === cen;
  const has = (n) => !!(n && n.arr);

  function normArr(n, arr) {
    let lo = Infinity; let hi = -Infinity;
    for (const x of arr) if (!Number.isNaN(x)) { if (x < lo) lo = x; if (x > hi) hi = x; }
    const rg = hi > lo ? hi - lo : 0;
    n.raw = arr; n.lo = lo; n.rg = rg;
    const out = new Float64Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = Number.isNaN(arr[i]) ? NaN : (rg ? (arr[i] - lo) / rg : 0.5);
    return out;
  }
  const nz = (n, x) => (n.rg ? (x - n.lo) / n.rg : 0.5);

  // indicadores: 0–10000 → 0–1; -1 = sem dado
  ALLIND.forEach((n) => {
    if (n.col == null) { n.arr = null; return; }
    const s = raw.v[`c${n.col}`]; const a = new Float64Array(N); let any = false;
    for (let i = 0; i < N; i++) { a[i] = s[i] < 0 ? NaN : s[i] / 10000; if (s[i] >= 0) any = true; }
    n.arr = any ? a : null;
  });
  const mean = (parts) => {
    const out = new Float64Array(N).fill(NaN); const cnt = new Int16Array(N);
    for (let i = 0; i < N; i++) {
      let s = 0; let k = 0;
      for (const o of parts) { const v = o.a[i]; if (!Number.isNaN(v)) { s += o.inv ? 1 - v : v; k++; } }
      if (k) out[i] = s / k;
      cnt[i] = k;
    }
    return { out, cnt };
  };
  nodes.forEach((n) => {
    if (n.kind !== 'tema') return;
    const p = n.children.filter((c) => c.arr && active(c)).map((c) => ({ a: c.arr, inv: c.inv }));
    const r = p.length ? mean(p) : null;
    n.arr = r ? normArr(n, r.out) : null;
    n.cnt = r ? r.cnt : null;
  });
  [AME, EXP, SEN, CAP].forEach((dn) => {
    const r = mean(dn.children.filter((c) => c.arr).map((c) => ({ a: c.arr })));
    dn.arr = normArr(dn, r.out); dn.cnt = r.cnt;
  });
  const vraw = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const s = SEN.arr[i]; const c = CAP.arr[i];
    vraw[i] = (Number.isNaN(s) || Number.isNaN(c)) ? NaN : (s + 1 - c) / 2;
  }
  VUL.arr = normArr(VUL, vraw);
  const rraw = new Float64Array(N); RC.cnt = new Int8Array(N);
  for (let i = 0; i < N; i++) {
    const comp = [AME.arr[i], EXP.arr[i], VUL.arr[i]].filter((x) => !Number.isNaN(x));
    RC.cnt[i] = comp.length;
    rraw[i] = (Number.isNaN(VUL.arr[i]) || !comp.length) ? NaN : comp.reduce((a, x) => a + x, 0) / comp.length;
  }
  RC.arr = normArr(RC, rraw);

  // recalcula CA, vulnerabilidade e RC (normalizados) com o tema EA = t, mantendo as constantes de normalização
  function simEA(i, t) {
    const e = EA_T.arr[i]; const k = CAP.cnt[i]; const s = SEN.arr[i];
    if (Number.isNaN(e) || !k || Number.isNaN(s)) return null;
    const caRaw = CAP.raw[i] + (t - e) / k; const ca = nz(CAP, caRaw); const vu = nz(VUL, (s + 1 - ca) / 2);
    const comp = [AME.arr[i], EXP.arr[i], vu].filter((x) => !Number.isNaN(x));
    const rc = nz(RC, comp.reduce((a, x) => a + x, 0) / comp.length);
    return { ca, vu, rc, sh: caRaw > 0 ? (t / k) / caRaw : 0 };
  }

  EASH.arr = new Float64Array(N); EARC.arr = new Float64Array(N);
  const EAVU = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const ea = EA_T.arr[i]; const k = CAP.cnt[i]; const cr = CAP.raw[i];
    if (Number.isNaN(ea) || !k || Number.isNaN(cr)) { EASH.arr[i] = NaN; EARC.arr[i] = NaN; EAVU[i] = NaN; continue; }
    EASH.arr[i] = cr > 0 ? (ea / k) / cr : NaN;
    const s0 = simEA(i, 0);
    EAVU[i] = s0 ? s0.vu - VUL.arr[i] : NaN;
    EARC.arr[i] = s0 && !Number.isNaN(RC.arr[i]) ? s0.rc - RC.arr[i] : NaN;
  }

  const sortedCache = new Map();
  function sorted(n) {
    if (sortedCache.has(n.id)) return sortedCache.get(n.id);
    const v = [];
    for (const x of n.arr) if (!Number.isNaN(x)) v.push(x);
    v.sort((a, b) => a - b);
    sortedCache.set(n.id, v);
    return v;
  }
  const val = (n, i) => { if (!has(n) || i == null) return null; const v = n.arr[i]; return Number.isNaN(v) ? null : v; };
  const med = (n) => { const s = sorted(n); return s.length ? quantileSorted(s, 0.5) : null; };
  const span = (n) => { if (n === EASH || n === EARC) { const s = sorted(n); return [s[0], s[s.length - 1]]; } return [0, 1]; };
  const pos = (n, v) => { const [a, b] = span(n); return b > a ? Math.max(0, Math.min(1, (v - a) / (b - a))) : 0.5; };
  const colorOf = (n, v) => { if (!has(n) || v == null) return null; const r = pos(n, v); return RAMP(n.bad ? r : 1 - r); };
  const fmtV = (n, v) => (n.pct ? pc(v) : n.pts ? f3(v) : f2(v));
  const refVal = (n, i) => { if (!has(n)) return null; return i != null ? val(n, i) : med(n); };
  const pctWorse = (n, v) => { const s = sorted(n); return Math.round(bisectLeft(s, v) / s.length * 100); };
  const ufMed = (n, uf) => {
    const a = [];
    for (let j = 0; j < N; j++) if (MUN[j][2] === uf) { const x = n.arr[j]; if (!Number.isNaN(x)) a.push(x); }
    a.sort((x, y) => x - y);
    return a.length ? quantileSorted(a, 0.5) : null;
  };
  const eaVuMed = () => { const a = []; for (const x of EAVU) if (!Number.isNaN(x)) a.push(x); a.sort((x, y) => x - y); return a.length ? quantileSorted(a, 0.5) : null; };
  const trail = (n) => { const a = []; let p = n.parent; while (p) { a.unshift(p); p = p.parent; } return a; };
  const levelOf = (n) => ({ rc: 'Risco', vul: 'Dimensão', dim: n.dim && n.dim.v ? 'Componente' : 'Dimensão', tema: 'Tema', ind: 'Indicador', x: 'Contribuição da EA' }[n.kind] || '');

  function posTxt(n, v) {
    const s = sorted(n); const lt = bisectLeft(s, v); const gt = s.length - bisectRight(s, v);
    if (lt === 0) return 'Está entre os municípios com o menor valor do país.';
    if (gt === 0) return 'Está entre os municípios com o maior valor do país.';
    return `Valor maior que o de ${Math.round(lt / s.length * 100)}% dos municípios com dado.`;
  }
  function situ(n, v) {
    const r = pos(n, v); const t = n.bad ? r : 1 - r;
    return t < 0.2 ? 'situação muito favorável' : t < 0.4 ? 'situação favorável' : t < 0.6 ? 'situação intermediária' : t < 0.8 ? 'situação desfavorável' : 'situação muito desfavorável';
  }
  function meaning(n) {
    if (n === EASH) return 'Parcela da capacidade adaptativa do município que vem do tema Educação ambiental.';
    if (n === EARC) return 'Quanto o RC-Água do município diminui por causa da Educação Ambiental (escala de 0 a 1).';
    if (n.kind === 'rc') return `Quanto maior, maior o risco climático em água. Ameaça ${cen === 'a' ? 'no presente' : `no cenário 2050 ${cen === 'o' ? 'otimista' : 'pessimista'}`}.`;
    if (n.kind === 'vul') return 'Quanto maior, mais vulnerável é o município.';
    if (n.kind === 'ind') return `Quanto maior o valor, ${n.inv ? 'menor' : 'maior'} a ${n.dim.word}.`;
    return `Quanto maior, maior a ${n.dim.word}.`;
  }

  const nbrs = (i) => (raw.nb && raw.nb[i]) || [];
  const manis = (i) => EA_T.children.filter((x) => has(x)).map((x) => ({ n: x.name, v: val(x, i) }));
  function eaFrom(i, vals) {
    const av = vals.filter((v) => v != null);
    if (!av.length) return 0;
    return Math.max(0, nz(EA_T, av.reduce((a, b) => a + b, 0) / av.length));
  }
  function jdat(i) {
    const S0 = simEA(i, 0);
    if (!S0) return null;
    return {
      i, n: MUN[i][1], uf: MUN[i][2], ame: val(AME, i), exp: val(EXP, i), vul: val(VUL, i), rc: val(RC, i),
      ca: val(CAP, i), ea: val(EA_T, i), sh: EASH.arr[i], ca0: S0.ca, v0: S0.vu, rc0: S0.rc, m: manis(i),
    };
  }

  return {
    N, MUN, byCode, nodes, ALLIND, RC, VUL, AME, EXP, SEN, CAP, EA_T, EASH, EARC, EAVU, cen, meta,
    active, has, val, med, sorted, span, pos, colorOf, fmtV, refVal, pctWorse, ufMed, eaVuMed, trail, levelOf,
    posTxt, situ, meaning, nbrs, jdat, simEA, eaFrom, mean: d3mean,
  };
}
