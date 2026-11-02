import { HELP, ORIGEM, f2, f3, lightText } from './constants';

function TBD() { return <span className="tbd">a definir</span>; }

function Row({ k, children }) {
  const empty = children == null || children === '' || children === false;
  return <><dt>{k}</dt><dd>{empty ? <TBD /> : children}</dd></>;
}

function FichaTecnica({ M, n, i }) {
  const m = M.meta.indicadores[`c${n.col}`] || {};
  const s = M.sorted(n); const cov = s.length; const v = i != null ? M.val(n, i) : null; const w = n.dim.word;
  const yn = (x) => (x === 'Sim' ? 'sim' : x === 'Não' ? 'não' : x);
  const leitura = (
    <>
      Valor normalizado de 0 a 1: 0 é o menor valor observado entre os municípios e 1 o maior{m.winsor === 'Sim' || m.boxcox === 'Sim' ? ' (após o tratamento de valores extremos)' : ''}.{' '}
      {n.inv ? <>Neste indicador, valores maiores <b>reduzem</b> a {w} (entra no tema como 1 − valor).</> : <>Valores maiores <b>aumentam</b> a {w}.</>}
      {n.scen ? ` Valor do cenário 2050 ${n.scen === 'o' ? 'otimista' : 'pessimista'}.` : ''}
    </>
  );
  const noMun = i == null ? null : (v == null
    ? `Sem dado para ${M.MUN[i][1]}.`
    : <>Em <b>{M.MUN[i][1]}</b>, o valor é <b>{f2(v)}</b>: {M.posTxt(n, v).replace(/^Valor /, '').replace(/\.$/, '')}.</>);
  const mean = cov ? s.reduce((a, x) => a + x, 0) / cov : null;
  return (
    <details className="meta" open>
      <summary>Ficha técnica do indicador</summary>
      <dl>
        <Row k="Indicador">{n.name}</Row>
        <Row k="Onde fica">{M.trail(n).map((p) => (p === M.RC ? 'RC-Água' : p.name)).join(' › ')}</Row>
        <Row k="Origem">{m.origem ? ORIGEM[m.origem] : (n.e ? 'Indicador emergente MonitoraEA-CIEA' : 'Indicador da base de referência')}</Row>
        <Row k="Descrição">{m.descricao}</Row>
        <Row k="Objetivo">{m.objetivo}</Row>
        <Row k="Por que importa para o risco climático em água">{m.importancia}</Row>
        <Row k="O que o número significa">{m.interpretacao || leitura}</Row>
        {noMun && <Row k="No município">{noMun}</Row>}
        <Row k="Sentido">{n.inv ? `inverso à ${w}` : `mesmo sentido da ${w}`}</Row>
        <Row k="Unidade de origem">{m.unidade}</Row>
        <Row k="Escala original">{m.escala}</Row>
        <Row k="Tipo de dado">{m.categorico == null ? '' : (m.categorico === 'Sim' ? 'categórico' : 'contínuo')}</Row>
        <Row k="Tratamento">{(m.winsor || m.boxcox) ? `winsorização: ${yn(m.winsor || '—')} · Box-Cox: ${yn(m.boxcox || '—')} · normalização min-max` : ''}</Row>
        <Row k="Cobertura">{`${cov.toLocaleString('pt-BR')} de 5.570 municípios com dado (${Math.round(cov / 5570 * 100)}%)`}</Row>
        <Row k="Mediana e média nacionais">{cov ? `${f2(M.med(n))} · ${f2(mean)}` : ''}</Row>
        <Row k="Método de cálculo">{m.calculo}</Row>
        <Row k="Fonte dos dados">{m.fonte}</Row>
        <Row k="Período ou ano de referência">{m.ano}</Row>
        <Row k="Abrangência">{m.abrangencia}</Row>
        <Row k="Atualização">{m.periodicidade}</Row>
        <Row k="Limitações">{m.observacoes}</Row>
        <Row k="Oportunidades de aprimoramento">{m.aprimoramento}</Row>
        {m.alerta && <><dt>Atenção</dt><dd className="hb-warn">{m.alerta}</dd></>}
      </dl>
      <p className="tbd-note">Metadados do <i>Caderno de Indicadores de Riscos Climáticos em Água</i> (INPE/MonitoraEA-CIEA, versão em elaboração). Campos <TBD /> aguardam fichas ainda não publicadas no Caderno.</p>
    </details>
  );
}

function Sobre({ M, n }) {
  const k = n === M.RC ? 'risco' : n === M.VUL ? 'vul' : n.kind === 'dim' ? n.id : n.kind === 'tema' ? 'tema' : null;
  if (!k) return null;
  const t = HELP[k]; let txt = t[1];
  if (n.kind === 'tema') {
    const ks = n.children.filter((c) => M.has(c)).length;
    txt = `Tema da ${n.dim.word} com ${n.children.length} indicador${n.children.length > 1 ? 'es' : ''}${ks < n.children.length ? ` (${n.children.length - ks} em desenvolvimento)` : ''}. ${t[1]}${n.ea ? ' É por este tema que a Educação Ambiental entra na composição do risco.' : ''}`;
  }
  return (
    <details className="meta" key={n.id}>
      <summary>Sobre esta camada</summary>
      {n.kind === 'tema' && M.meta.temas[n.name] && <p>{M.meta.temas[n.name]}</p>}
      <p>{txt}</p>
    </details>
  );
}

// partes que compõem o valor de um nó no município
function parts(M, n, i) {
  const { AME, EXP, VUL, SEN, CAP, RC } = M;
  if (n.kind === 'rc') {
    const k = RC.cnt[i] || 3;
    return [AME, EXP, VUL].map((c) => { const v = M.val(c, i); return { node: c, p: v != null ? v / k : null, w: `1/${k}`, missing: v == null }; });
  }
  if (n.kind === 'vul') {
    return [
      { node: SEN, p: M.val(SEN, i) != null ? 0.5 * M.val(SEN, i) : null, w: '1/2' },
      { node: CAP, p: M.val(CAP, i) != null ? 0.5 * (1 - M.val(CAP, i)) : null, w: '1/2', label: 'Falta de capacidade adaptativa (1 − CA)' },
    ];
  }
  if (n.kind === 'dim' || n.kind === 'tema') {
    const kk = n.children.filter((c) => M.active(c) && M.val(c, i) != null).length;
    return n.children.map((c) => {
      const v = M.val(c, i);
      if (!M.active(c)) return { node: c, missing: true, label: `${c.name} (outro cenário)` };
      return { node: c, pending: !M.has(c), missing: M.has(c) && v == null, p: v == null ? null : (n.kind === 'tema' && c.inv ? 1 - v : v) / kk, w: `1/${kk}` };
    });
  }
  return null;
}

const onEApath = (M, n) => n === M.RC || n === M.VUL || n === M.CAP || n === M.EA_T || n.parent === M.EA_T || n === M.EASH || n === M.EARC;

export default function Ficha({ M, geo, sel, node: n, i, onGo, onGoEA }) {
  if (i == null) {
    const m = M.med(n);
    return (
      <>
        <div className="mono-label">Município</div>
        <div className="empty">Clique em um município no mapa ou use a busca para ver os valores dele e como se formam.</div>
        {m != null && (
          <>
            <div className="divider" />
            <div className="mono-label">Brasil · {n.name}</div>
            <div className="bignum" style={{ marginTop: 6 }}><span className="num">{M.fmtV(n, m)}</span><span className="cl">mediana nacional</span></div>
            <p className="hint">{M.meaning(n)}</p>
          </>
        )}
        {n.kind === 'ind' ? (M.has(n) ? <FichaTecnica key={n.id} M={M} n={n} i={null} /> : null) : <Sobre M={M} n={n} />}
      </>
    );
  }
  const v = M.val(n, i); const c = M.colorOf(n, v);
  const ps = n.kind === 'x' ? null : parts(M, n, i);
  const tot = ps ? ps.reduce((a, p) => a + (p.p || 0), 0) : 0;
  return (
    <>
      <div className="mhead" style={{ background: c || 'var(--paper-sunk)', color: c && lightText(c) ? '#FFFFFF' : '#14283A' }}>
        <h3 className="nm">{M.MUN[i][1]}</h3>
        <span className="sub">{M.MUN[i][2]} · IBGE {M.MUN[i][0]}{geo.featBy.has(M.MUN[i][0]) ? '' : ' · fora da malha 2010'}</span>
      </div>
      <div className="mono-label">{M.levelOf(n)}</div>
      <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3, margin: '2px 0 6px' }}>{n === M.RC ? M.RC.full : n.name}</div>
      {v == null ? <p className="say">Sem dado para o município.</p> : (
        <>
          <div className="bignum"><span className="num">{M.fmtV(n, v)}</span><span className="cl">{n.kind === 'x' ? '' : M.situ(n, v)}</span></div>
          <p className="say">{M.posTxt(n, v)}</p>
        </>
      )}
      <p className="hint">{M.meaning(n)}</p>
      {n.kind === 'ind' ? (M.has(n) ? <FichaTecnica key={n.id} M={M} n={n} i={i} /> : null) : <Sobre M={M} n={n} />}
      {ps && v != null && (
        <>
          <div className="divider" />
          <div className="mono-label">Como este valor se forma</div>
          <div className="parts">
            {ps.map((p) => {
              const cv = M.val(p.node, i); const cc = M.colorOf(p.node, cv);
              const nm = p.label || p.node.name;
              const inv = (n.kind === 'tema' && p.node.inv) || (p.node === M.CAP && n.kind === 'vul');
              const right = p.pending ? <span className="w">{p.node.dev ? 'em desenv.' : 'aguardando'}</span>
                : p.missing ? <span className="w">sem dado</span>
                  : <span className="v">+{f3(p.p)}<span className="w">{inv ? `(1 − ${f2(cv)})` : f2(cv)} × {p.w}</span></span>;
              return (
                <div key={p.node.id} className={`prt${p.node === M.EA_T || p.node.ea ? ' ea' : ''}`}>
                  {M.has(p.node) ? <button type="button" onClick={() => onGo(p.node)}>{nm}</button> : <span style={{ color: 'var(--ink-soft)' }}>{nm}</span>}
                  <span className="tr">{cc && <i style={{ width: `${Math.max(2, cv * 100)}%`, background: cc }} />}</span>
                  {right}
                </div>
              );
            })}
          </div>
          <p className="hint">
            Soma das parcelas = {f3(tot)}
            {n.rg != null && n.kind !== 'ind' ? ` (antes da normalização). Normalizado entre os municípios: (${f3(tot)} − ${f3(n.lo)}) ÷ ${f3(n.rg)} = ${f2(v)}.` : '.'}
          </p>
        </>
      )}
      {onEApath(M, sel) && <button type="button" className="golink" onClick={onGoEA}>Ver a contribuição da Educação Ambiental ▾</button>}
    </>
  );
}
