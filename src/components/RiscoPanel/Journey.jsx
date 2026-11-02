import { useMemo, useState } from 'react';
import { geoMercator, geoPath, interpolateRgbBasis } from 'd3';
import { RAMP, GRAD, f2, f3, pc, norm, ML, SN } from './constants';

const STEPS = ['Início', 'Estimativa', 'Seu risco', 'A EA entra', 'Vizinhos', 'E se?'];
const NB_RAMP = interpolateRgbBasis(['#D3F7EC', '#92EBD0', '#00664E', '#003B2B']);

const fresh = (step) => ({ step, max: step, guess: null, gtxt: '', rev: false, flip: [false, false, false], sel: [], sim: null, q: '' });

function Mun({ children }) { return <span className="jr-mun">{children}</span>; }

function Gauge({ v, ghost, refs }) {
  return (
    <>
      <div className="jr-gauge" style={{ background: GRAD }}>
        {(refs || []).map((r, k) => <span key={k} className={`jr-ref${k % 2 ? ' up' : ''}`} style={{ left: `${r[1] * 100}%` }}>{k % 2 ? '▼ ' : '▲ '}{r[0]}</span>)}
        {ghost != null && <span className="jr-ghost" style={{ left: `${ghost * 100}%` }} />}
        <span className="jr-mk" style={{ left: `${v * 100}%` }} />
      </div>
      <div className="jr-ticks"><span>0</span><span>0,25</span><span>0,5</span><span>0,75</span><span>1</span></div>
    </>
  );
}

// régua da estimativa do usuário × valor real
function Ruler({ g, real, br }) {
  const top = Math.max(40, Math.ceil(Math.max(g || 0, real || 0) / 10) * 10);
  const X = (v) => Math.min(100, Math.max(0, v / top * 100));
  const rev = real != null; const stepT = top > 60 ? 10 : 5;
  const ticks = []; for (let v = 0; v <= top; v += stepT) ticks.push(v);
  return (
    <div className="rl">
      <div className="rl-head"><span>Parcela da capacidade adaptativa que vem da EA</span></div>
      <div className="rl-plot">
        <div className="rl-track">
          {ticks.map((v) => <i key={v} className="rl-grid" style={{ left: `${X(v)}%` }} />)}
          {rev && g != null && g > real && <span className="rl-gap over" style={{ left: `${X(real)}%`, width: `${X(g) - X(real)}%` }} />}
          {rev && <span className="rl-real" style={{ width: `${X(real)}%` }} />}
          {rev && g != null && g < real && <span className="rl-gap under" style={{ left: `${X(g)}%`, width: `${X(real) - X(g)}%` }} />}
        </div>
        {rev && <span className="rl-tag real" style={{ left: `${X(real)}%` }}><b>{real}%</b> valor real</span>}
        <span className={`rl-pin${g == null ? ' empty' : ''}`} style={{ left: `${X(g == null ? 0 : g)}%` }}>
          <span className="lb">{g == null ? 'sua estimativa' : <>sua estimativa <b>{g}%</b></>}</span><i />
        </span>
      </div>
      {rev && br != null && (
        <div className="rl-lane2">
          <span className="rl-l2lab">Para comparar: mediana dos municípios do Brasil · <b>{Math.round(br)}%</b></span>
          <div className="rl-l2track"><span style={{ width: `${X(br)}%` }} /></div>
        </div>
      )}
      <div className="rl-ticks">{ticks.map((v) => <span key={v} className={v % 10 ? 'odd' : undefined} style={{ left: `${X(v)}%` }}>{v}%</span>)}</div>
      {rev && g != null && (
        <p className="rl-note">
          {Math.abs(g - real) < 1 ? 'Sua estimativa coincidiu com o valor real.'
            : `${g > real ? 'A faixa azul-clara mostra quanto sua estimativa passou do valor real: ' : 'A faixa clara mostra quanto o valor real ficou acima da sua estimativa: '}${Math.abs(g - real)} pontos percentuais.`}
        </p>
      )}
    </div>
  );
}

function IITEA() {
  return (
    <aside className="jr-note">
      <span className="ic" aria-hidden="true">i</span>
      <div><b>Próximo ciclo: IITEA</b><p>O sistema vai incorporar o IITEA, índice que medirá a robustez do sistema de Educação Ambiental de cada município do Brasil, exclusivamente a partir dos dados cadastrados no MonitoraEA. Com ele, a avaliação da dimensão da EA ficará mais robusta e completa.</p></div>
    </aside>
  );
}

// recorte do mapa: município, vizinhos e a redução do risco atribuída à EA
function NbMap({ M, geo, L, i, noD, hl, onHl }) {
  const fs = L.map((x) => geo.featBy.get(M.MUN[x.i][0])).concat((noD || []).map((j) => geo.featBy.get(M.MUN[j][0]))).filter(Boolean);
  const proj = useMemo(() => {
    if (!fs.length) return null;
    return geoPath(geoMercator().fitExtent([[10, 10], [350, 290]], { type: 'FeatureCollection', features: fs }));
  }, [fs.map((f) => f.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!proj) return <div className="hint">Sem recorte de mapa para este município.</div>;
  const mx = Math.max(...L.map((x) => x.rc0 - x.rc), 0.001);
  const fm = geo.featBy.get(M.MUN[i][0]);
  return (
    <svg viewBox="0 0 360 300" role="img" aria-label={`Recorte do mapa com ${M.MUN[i][1]} e vizinhos`}>
      {L.map((x) => {
        const f = geo.featBy.get(M.MUN[x.i][0]); if (!f) return null;
        const code = M.MUN[x.i][0];
        return (
          <path key={code} className={`nbp${x.i === i ? ' me' : ''}${hl === code ? ' hl' : ''}`} d={proj(f)} fill={NB_RAMP((x.rc0 - x.rc) / mx)}
            onMouseEnter={() => onHl(code)} onMouseLeave={() => onHl(null)}>
            <title>{x.n} · −{f3(x.rc0 - x.rc)}</title>
          </path>
        );
      })}
      {(noD || []).map((j) => { const f = geo.featBy.get(M.MUN[j][0]); return f ? <path key={j} className="nbp" d={proj(f)} fill="#D1D8DD"><title>{M.MUN[j][1]} · sem dado</title></path> : null; })}
      {fm && <path className="nbsel" d={proj(fm)} />}
      {L.map((x) => {
        const f = geo.featBy.get(M.MUN[x.i][0]); if (!f) return null;
        const me = x.i === i; const c = proj.centroid(f); const ar = proj.area(f);
        if (Number.isNaN(c[0]) || (!me && ar < 1600)) return null;
        return <text key={x.i} x={c[0].toFixed(1)} y={c[1].toFixed(1)} className={`nbt${me ? ' me' : ''}`}>{me || x.n.length <= 16 ? x.n : `${x.n.slice(0, 15)}…`}</text>;
      })}
    </svg>
  );
}

// resultado da simulação (etapa 5)
function SimResult({ M, i, d, J }) {
  const e = M.eaFrom(i, J.sim); const S = M.simEA(i, e);
  const r2 = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
  const dr = r2(S.rc, 3) - r2(d.rc, 3); const dc = r2(S.ca, 2) - r2(d.ca, 2);
  const ch = J.sim.map((v, k) => [v, d.m[k].v, k]).filter((x) => (x[0] ?? 0) !== (x[1] ?? 0));
  const changed = Math.abs(dr) >= 0.0005 || Math.abs(dc) >= 0.005;
  const chip = (x, good, dec) => (Math.abs(x) < (dec === 3 ? 0.0005 : 0.005) ? <em>hoje</em>
    : <em className={good ? 'down' : 'up'}>{x < 0 ? '−' : '+'}{dec === 3 ? f3(Math.abs(x)) : f2(Math.abs(x))}</em>);
  const eaNow = Math.max(0, d.ca - d.ca0); const eaSim = Math.max(0, S.ca - d.ca0);
  const inc = Math.max(0, eaSim - eaNow); const dec = Math.max(0, eaNow - eaSim);
  const msg = !ch.length
    ? <>Hoje, com a Educação Ambiental que <Mun>{d.n}</Mun> já tem, a capacidade adaptativa é <b>{f2(d.ca)}</b> e o risco é <b>{f3(d.rc)}</b>. Sem ela, seriam {f2(d.ca0)} e {f3(d.rc0)}.</>
    : <>Se {ch.map((x, k) => `${k ? ' e ' : ''}${ML(d.m[x[2]].n)} ${x[0] > (x[1] ?? 0) ? 'subisse' : 'caísse'} de ${x[1] == null ? 'zero' : f2(x[1])} para ${f2(x[0])}`).join('')}, a capacidade adaptativa {dc >= 0 ? 'subiria' : 'cairia'} de {f2(d.ca)} para <b>{f2(S.ca)}</b> e o risco {dr < 0 ? 'cairia' : 'subiria'} de {f3(d.rc)} para <b>{f3(S.rc)}</b>.</>;
  return (
    <>
      <div className="jr-res">
        <div className="jr-resn"><span>Capacidade adaptativa</span><b>{f2(S.ca)}</b>{chip(dc, dc >= 0, 2)}</div>
        <div className="jr-stack big">
          <span style={{ width: `${d.ca0 * 100}%`, background: 'var(--mea-blue-200)' }} />
          <span style={{ width: `${Math.min(eaNow, eaSim) * 100}%`, background: 'var(--ea)' }} />
          <span className="inc" style={{ width: `${inc * 100}%` }} />
          <span className="dec" style={{ width: `${dec * 100}%` }} />
        </div>
        <div className="jr-key">
          <span><i style={{ background: 'var(--mea-blue-200)' }} />outros temas</span>
          <span><i style={{ background: 'var(--ea)' }} />EA hoje</span>
          {inc > 0 && <span><i className="inc" />ganho simulado</span>}
          {dec > 0 && <span><i className="dec" />perda simulada</span>}
        </div>
        <div className="jr-sep" />
        <div className="jr-resn"><span>RC-Água</span><b>{f3(S.rc)}</b>{chip(dr, dr <= 0, 3)}</div>
        <Gauge v={S.rc} ghost={d.rc} />
        <p className="jr-msg sm">{msg}</p>
        <div className="jr-mini">
          <div><span>Tema EA</span><b>{f2(e)}</b></div>
          <div><span>Parcela da EA na CA</span><b>{pc(S.sh)}</b></div>
          <div><span>Vulnerabilidade</span><b>{f3(S.vu)}</b></div>
        </div>
      </div>
      <IITEA />
      <div className="jr-story">
        <div>
          <span>A história de <Mun>{d.n}</Mun></span>
          <p>
            Sua estimativa foi {J.guess == null ? '—' : `${J.guess}%`}
            {d.sh <= 0 ? '; hoje a Educação Ambiental ainda não contribui para a capacidade adaptativa do município'
              : `; a Educação Ambiental responde por ${Math.round(d.sh * 100)}% da capacidade adaptativa e deixa o risco ${f3(d.rc0 - d.rc)} menor do que seria sem ela`}
            {changed && dc > 0 ? `. Com os valores que você simulou, a capacidade adaptativa ganharia mais ${f2(dc)} e o risco cairia mais ${f3(-dr)}.` : '.'}
          </p>
        </div>
      </div>
    </>
  );
}

/*
 * Jornada "Educação Ambiental na composição do risco". O pai usa `key={mun}`: trocar de município reinicia a jornada na etapa 1.
 */
export default function Journey({ M, geo, mun, i, onPickMun }) {
  const [J, setJ] = useState(() => fresh(i == null ? 0 : 1));
  const [hl, setHl] = useState(null);
  const upd = (patch) => setJ((j) => ({ ...j, ...patch }));
  const jGo = (s) => setJ((j) => ({ ...j, step: s, max: Math.max(j.max, s) }));
  const jPick = (code) => { if (code === mun) setJ(fresh(1)); else onPickMun(code, true); };
  const change = () => upd({ step: 0, q: '' });

  const d = i != null ? M.jdat(i) : null;
  const head = (right) => <div className="section-head"><div><h2>Educação Ambiental na composição do risco</h2></div>{right}</div>;

  if (i != null && (!d || d.rc == null) && J.step > 0) {
    return (
      <>
        {head()}
        <div className="panel jr">
          <p className="say">Não há dado suficiente de Educação Ambiental ou de risco para {M.MUN[i][1]}. Escolha outro município.</p>
          <button type="button" className="jr-btn sec" onClick={change}>Escolher outro município</button>
        </div>
      </>
    );
  }

  let ready = true; let hint = ''; let nextLab = ''; let body = null;

  if (J.step === 0) {
    const t = norm(J.q.trim()); let L = [];
    if (t.length >= 2) {
      M.MUN.forEach((m, k) => { if (m[3].startsWith(t)) L.push(k); });
      M.MUN.forEach((m, k) => { if (!m[3].startsWith(t) && m[3].includes(t)) L.push(k); });
      L = L.slice(0, 8);
    } else {
      L = i != null ? [i].concat(M.nbrs(i)).slice(0, 4) : ['3550308', '3304557', '2304400', '1302603'].map((c) => M.byCode.get(c)).filter((x) => x != null);
    }
    body = (
      <>
        <div className="jr-k">Comece por onde você vive ou atua</div>
        <h3 className="jr-q">Onde a sua história com a água começa?</h3>
        <label className="jr-search">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#52595E" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" autoComplete="off" placeholder="Digite o nome do seu município" aria-label="Buscar município" value={J.q} onChange={(e) => upd({ q: e.target.value })} />
        </label>
        <div className="hint">{t.length >= 2 ? (L.length ? 'Resultados' : 'Nenhum município encontrado') : 'ou escolha um destes'}</div>
        <div className="jr-cards">
          {L.map((k) => (
            <button key={k} type="button" className="jr-mc" onClick={() => jPick(M.MUN[k][0])}>
              <b>{M.MUN[k][1]}</b><span>{M.MUN[k][2]}</span><em>Começar a jornada ›</em>
            </button>
          ))}
        </div>
      </>
    );
  } else if (J.step === 1) {
    const real = Math.round(d.sh * 100); const pr = M.pctWorse(M.EASH, d.sh); const br = M.med(M.EASH) * 100;
    const Q = (
      <>
        <div className="jr-k">Etapa 1 · Antes de ver os dados, sua estimativa</div>
        <h3 className="jr-q">Quanto da capacidade de <Mun>{d.n}</Mun> enfrentar a crise hídrica você acha que vem da Educação Ambiental?</h3>
      </>
    );
    const reveal = () => { if (J.guess != null) upd({ rev: true }); };
    if (!J.rev) {
      body = (
        <div className="jr-s1n">
          <div className="jr-s1l">
            {Q}
            <p className="jr-lead">A capacidade adaptativa reúne 7 temas, e a Educação Ambiental é um deles. Qual parcela você estima que venha da EA?</p>
            <div className="jr-betrow">
              <div className="jr-bet">
                <label htmlFor="jrg">Sua estimativa</label>
                <div className="jr-betin">
                  <input id="jrg" type="text" inputMode="numeric" maxLength={3} placeholder="–" autoComplete="off" value={J.gtxt} aria-describedby="jrgh"
                    onChange={(e) => { const t = e.target.value.replace(/\D/g, '').slice(0, 3); upd({ gtxt: t, guess: t === '' ? null : Math.min(100, +t) }); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') reveal(); }} />
                  <span>%</span>
                </div>
                <span className="hint" id="jrgh">Digite um valor entre 0 e 100.</span>
              </div>
              <button type="button" className="jr-btn pri lg" disabled={J.guess == null} onClick={reveal}>Revelar o valor real</button>
            </div>
          </div>
          <div className="jr-rlw" aria-hidden="true"><Ruler g={J.guess} /></div>
        </div>
      );
    } else {
      const g = J.guess; const dif = g - real;
      body = (
        <div className="jr-s1n">
          <div className="jr-s1l">
            {Q}
            <p className="jr-msg">
              {d.sh <= 0 ? <>Em <Mun>{d.n}</Mun>, a Educação Ambiental ainda não aparece na capacidade adaptativa: as manifestações de EA do município estão em zero.</>
                : <>{Math.abs(dif) <= 2 ? 'Quase exato! ' : dif > 0 ? 'Menos do que você imaginou. ' : 'Mais do que você imaginou. '}{real}% da capacidade adaptativa de <Mun>{d.n}</Mun> vem da Educação Ambiental{pr > 0 ? ` — mais do que em ${pr}% dos municípios.` : '.'}</>}
            </p>
            <button type="button" className="jr-btn ter" onClick={() => upd({ rev: false, guess: null, gtxt: '' })}>Refazer a estimativa</button>
          </div>
          <div className="jr-rlw" aria-hidden="true"><Ruler g={g} real={real} br={br} /></div>
        </div>
      );
    }
    ready = J.rev; nextLab = 'Ver o meu risco';
  } else if (J.step === 2) {
    const P = [
      ['Ameaça', 'A água vai faltar? Mudança na vazão dos rios até 2050.', d.ame],
      ['Exposição', 'Quem está exposto? Pessoas, usuários e comunidades.', d.exp],
      ['Vulnerabilidade', 'Quão frágil é o município e quanto consegue se adaptar.', d.vul],
    ];
    const all = J.flip.every(Boolean);
    const mu = all ? M.ufMed(M.RC, d.uf) : null; const mb = all ? M.med(M.RC) : null;
    body = (
      <>
        <div className="jr-k">Etapa 2 · O risco de <Mun>{d.n}</Mun></div>
        <h3 className="jr-q">O risco climático em água tem três partes. Toque em cada uma para descobrir.</h3>
        <div className="jr-flip">
          {P.map((p, k) => (
            <button key={p[0]} type="button" className={`jr-card${J.flip[k] ? ' open' : ''}`} onClick={() => upd({ flip: J.flip.map((x, j) => (j === k ? true : x)) })}>
              <b>{p[0]}</b><span>{p[1]}</span>
              {J.flip[k]
                ? <><strong>{p[2] == null ? 'sem dado' : f2(p[2])}</strong><span className="bar"><i style={{ width: `${(p[2] || 0) * 100}%`, background: p[2] == null ? '#D1D8DD' : RAMP(p[2]) }} /></span></>
                : <em>Toque para revelar</em>}
            </button>
          ))}
        </div>
        {all && (
          <div className="jr-rc">
            <div className="jr-row"><span>Juntas, elas formam o RC-Água de <Mun>{d.n}</Mun></span><b>{f3(d.rc)}</b></div>
            <Gauge v={d.rc} refs={[[`mediana ${d.uf} ${f2(mu)}`, mu], [`mediana Brasil ${f2(mb)}`, mb]]} />
            <p className="hint">{d.rc < mb ? 'Risco menor que o da maioria dos municípios do Brasil.' : 'Risco maior que o da maioria dos municípios do Brasil.'}</p>
          </div>
        )}
      </>
    );
    ready = all; hint = 'Revele as três partes'; nextLab = 'Onde a EA entra?';
  } else if (J.step === 3) {
    const vs = d.m.map((x, k) => (J.sel[k] ? x.v : (x.v == null ? null : 0)));
    const e = M.eaFrom(i, vs); const S = M.simEA(i, e);
    const n = J.sel.filter(Boolean).length; const need = d.m.filter((x) => x.v != null).length;
    body = (
      <>
        <div className="jr-k">Etapa 3 · Onde a Educação Ambiental entra</div>
        <h3 className="jr-q">Acrescente a Educação Ambiental que já existe em <Mun>{d.n}</Mun> e veja o risco mudar.</h3>
        <div className="jr-count">
          <span className="pill">{n} de {need} acrescentadas</span>
          {n < need
            ? <span className="tap"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7" /></svg>Toque nas caixas abaixo</span>
            : <span className="tap ok">Pronto! Toda a EA do município foi acrescentada.</span>}
        </div>
        <div className="jr-seeds">
          {d.m.map((x, k) => {
            const on = J.sel[k]; const no = x.v == null;
            return (
              <button key={x.n} type="button" className={`jr-seed${on ? ' on' : no ? '' : ' todo'}`} disabled={no} aria-pressed={!!on}
                onClick={() => upd({ sel: d.m.map((_, j) => (j === k ? !J.sel[j] : !!J.sel[j])) })}>
                <span className="ic">{on ? '✓' : no ? '–' : '+'}</span>
                <span><b>{SN(x.n)}</b><em>{no ? 'sem dado no município' : `nível no município ${f2(x.v)}`}</em><i>{no ? '' : on ? 'acrescentada · toque para retirar' : 'Toque para acrescentar'}</i></span>
              </button>
            );
          })}
          <div className="jr-seed iitea" aria-disabled="true"><span className="ic">◷</span><span><b>IITEA</b><em>em desenvolvimento</em><i>entra no próximo ciclo</i></span></div>
        </div>
        <div className="jr-two">
          <div className="jr-box">
            <div className="jr-row"><span>Capacidade adaptativa</span><b>{f2(S.ca)}</b></div>
            <div className="jr-stack">
              <span style={{ width: `${d.ca0 * 100}%`, background: 'var(--mea-blue-200)' }} />
              <span style={{ width: `${Math.max(0, (S.ca - d.ca0) * 100)}%`, background: 'var(--ea)' }} />
            </div>
            <span className="hint">A faixa verde é a Educação Ambiental somada até agora.</span>
          </div>
          <div className="jr-box">
            <div className="jr-row"><span>RC-Água</span><b>{f3(S.rc)}</b></div>
            <Gauge v={S.rc} ghost={d.rc0} />
            <span className="hint">
              {n === 0 ? `Sem Educação Ambiental, o risco seria ${f3(d.rc0)}.`
                : n >= need ? `Com toda a EA que existe hoje, o risco cai ${f3(d.rc0 - S.rc)}.`
                  : `O risco já caiu ${f3(d.rc0 - S.rc)}. Falta acrescentar ${need - n}.`}
            </span>
          </div>
        </div>
        <IITEA />
        {d.ea <= 0 && <p className="jr-msg sm">Em <Mun>{d.n}</Mun>, as manifestações de EA estão em zero hoje, por isso o risco não muda. Na etapa “E se?” você pode simular o que aconteceria se elas avançassem.</p>}
      </>
    );
    ready = n >= need || d.ea <= 0; hint = 'Acrescente todas as manifestações'; nextLab = 'Comparar com vizinhos';
  } else if (J.step === 4) {
    const NBa = M.nbrs(i);
    const L = [i].concat(NBa).map((k) => M.jdat(k)).filter((x) => x && x.rc != null);
    const noD = NBa.filter((j) => !L.some((x) => x.i === j));
    const lo = Math.min(...L.map((x) => x.rc)); const hi = Math.max(...L.map((x) => x.rc0));
    const pad = (hi - lo) * 0.1 || 0.02; const a = lo - pad; const b = hi + pad; const sc = (x) => (x - a) / (b - a) * 100;
    const so = L.slice().sort((x, y) => (y.rc0 - y.rc) - (x.rc0 - x.rc));
    const ps = so.findIndex((x) => x.i === i) + 1;
    const rows = [L[0]].concat(so.filter((x) => x.i !== i));
    const title = !NBa.length ? <><Mun>{d.n}</Mun> não tem municípios vizinhos: é um território insular.</>
      : L.length < 2 ? <>Os vizinhos de <Mun>{d.n}</Mun> não têm dado suficiente para comparar.</>
        : ps === 1 ? <>Entre os municípios vizinhos, é em <Mun>{d.n}</Mun> que a Educação Ambiental mais reduz o risco.</>
          : <><Mun>{d.n}</Mun> é o {ps}º entre {L.length} municípios no quanto a EA reduz o risco. {so[0].n} lidera.</>;
    body = (
      <>
        <div className="jr-k">Etapa 4 · E nos vizinhos?</div>
        <h3 className="jr-q">{title}</h3>
        <div className="jr-nblg"><span><i className="o" />RC-Água sem EA</span><span><i className="c" />RC-Água com EA</span><span><i className="sg" />redução atribuída à EA</span></div>
        <div className="jr-nbwrap">
          <figure className="jr-nbmap">
            <NbMap M={M} geo={geo} L={L} i={i} noD={noD} hl={hl} onHl={setHl} />
            <figcaption>
              <span>Redução do risco pela EA</span>
              <span className="lg"><i style={{ background: 'linear-gradient(90deg,#D3F7EC,#92EBD0,#00664E,#003B2B)' }} /></span>
              <span className="ends"><span>menor</span><span>maior</span></span>
              <span className="sw"><i /><Mun>{d.n}</Mun></span>
            </figcaption>
          </figure>
          <div className="jr-nb">
            {rows.map((x) => {
              const me = x.i === i; const code = M.MUN[x.i][0];
              return (
                <div key={x.i} className={`jr-nbr${me ? ' me' : ''}${hl === code ? ' hl' : ''}`} onMouseEnter={() => setHl(code)} onMouseLeave={() => setHl(null)}>
                  <span className="nm">{x.n}{me && <> <em>você está aqui</em></>}</span>
                  <span className="db">
                    <i className="ln" />
                    <i className="sg" style={{ left: `${sc(x.rc)}%`, width: `${sc(x.rc0) - sc(x.rc)}%` }} />
                    <i className="o" style={{ left: `${sc(x.rc0)}%` }} />
                    <i className="c" style={{ left: `${sc(x.rc)}%` }} />
                  </span>
                  <span className="dv">−{f3(x.rc0 - x.rc)}</span>
                  {me ? <span /> : <button type="button" className="jr-btn sec sm" onClick={() => jPick(code)}>Consultar</button>}
                </div>
              );
            })}
            {noD.length > 0 && <p className="hint">Sem dado suficiente para a comparação: {noD.map((j) => M.MUN[j][1]).join(', ')}.</p>}
            <div className="jr-nbk"><span /><span className="ax"><span>RC {f2(a)}</span><span>RC {f2(b)}</span></span><span /><span /></div>
          </div>
        </div>
        <p className="hint">
          {!NBa.length ? 'Arquipélago oceânico: não há municípios vizinhos para comparar.'
            : M.MUN[i][0] === '3520400' ? 'Ilhabela é uma ilha: consideramos os municípios do continente a até cerca de 10 km. “Consultar” abre a jornada desse município.'
              : <>Vizinhos são todos os {NBa.length} municípios que fazem divisa com <Mun>{d.n}</Mun> na malha municipal do IBGE{geo.featBy.has(M.MUN[i][0]) ? '' : ' (município criado após 2010: usamos o município de origem e os vizinhos dele)'}. “Consultar” abre a jornada desse município.</>}
        </p>
      </>
    );
    nextLab = 'Simular o avanço da EA';
  } else if (J.step === 5) {
    const sim = J.sim || d.m.map((x) => x.v);
    const Js = { ...J, sim };
    const setSim = (k, v) => upd({ sim: sim.map((x, j) => (j === k ? v : x)) });
    body = (
      <>
        <div className="jr-k">Etapa 5 · E se a Educação Ambiental avançasse?</div>
        <h3 className="jr-q">Mova as manifestações de EA de <Mun>{d.n}</Mun> e veja o que acontece com a capacidade adaptativa e com o risco.</h3>
        <div className="jr-sim">
          <div className="jr-sliders">
            {d.m.map((x, k) => {
              const v = sim[k];
              return (
                <div className="jr-sl" key={x.n}>
                  <div className="jr-slh"><label htmlFor={`jrs${k}`}>{SN(x.n)}</label><b>{v == null ? 'sem dado' : f2(v)}</b></div>
                  <input id={`jrs${k}`} type="range" min="0" max="1" step="0.01" value={v == null ? 0 : v} onChange={(e) => setSim(k, +e.target.value)} />
                  <div className="jr-slf"><span>hoje {x.v == null ? 'sem dado' : f2(x.v)}</span><button type="button" className="jr-lk" onClick={() => setSim(k, 1)}>levar ao máximo</button></div>
                </div>
              );
            })}
            <button type="button" className="jr-btn ter" onClick={() => upd({ sim: null })}>Voltar aos valores de hoje</button>
          </div>
          <div className="jr-simout"><SimResult M={M} i={i} d={d} J={Js} /></div>
        </div>
      </>
    );
    ready = true;
  }

  return (
    <>
      {head(d && J.step > 0 ? (
        <div className="jr-who"><span>Sua jornada em</span><b><Mun>{d.n}</Mun></b><em>{d.uf}</em><button type="button" className="jr-btn sec sm" onClick={change}>Trocar</button></div>
      ) : null)}
      <nav className="jr-rail" aria-label="Etapas da jornada">
        <span className="jr-line" /><span className="jr-line on" style={{ width: `${J.step / 5 * 83.4}%` }} />
        {STEPS.map((t, k) => {
          const cur = k === J.step; const done = k < J.step; const open = k <= J.max && k > 0 && d;
          return (
            <button key={t} type="button" className={`jr-st${cur ? ' cur' : done ? ' done' : ''}`} disabled={!(open && !cur)} onClick={() => jGo(k)}>
              <span className="dot">{done ? '✓' : k + 1}</span><span className="lb">{t}</span>
            </button>
          );
        })}
      </nav>
      <div className="panel jr">
        {body}
        {J.step > 0 && (
          <div className="jr-nav">
            <button type="button" className="jr-btn sec" onClick={() => upd({ step: Math.max(0, J.step - 1) })}>‹ Voltar</button>
            {J.step < 5
              ? (ready ? <button type="button" className="jr-btn pri" onClick={() => jGo(Math.min(5, J.step + 1))}>{nextLab} ›</button> : <span className="hint">{hint}</span>)
              : <button type="button" className="jr-btn pri" onClick={change}>Começar com outro município ›</button>}
          </div>
        )}
      </div>
    </>
  );
}
