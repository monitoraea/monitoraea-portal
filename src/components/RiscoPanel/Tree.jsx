import { HelpButton } from './Help';
import { f2, f3, pc, NA_COLOR } from './constants';

// marcador "EA −x" nas caixas do caminho da Educação Ambiental
function eaMark(M, n, i) {
  const g = (k) => (i != null ? M.val(k, i) : M.med(k));
  if (n === M.RC) { const v = g(M.EARC); return v == null ? '' : `EA −${f3(v)}`; }
  if (n === M.VUL) {
    const v = i != null ? (Number.isNaN(M.EAVU[i]) ? null : M.EAVU[i]) : M.eaVuMed();
    return v == null ? '' : `EA −${f3(v)}`;
  }
  if (n === M.CAP) { const v = g(M.EASH); return v == null ? '' : `EA ${pc(v)}`; }
  if (n === M.EA_T) { const v = g(M.EASH); return v == null ? '' : `${pc(v)} da CA`; }
  return '';
}

function Bx({ M, n, i, chain, sel, onGo }) {
  const pend = !M.has(n); const v = M.refVal(n, i); const c = pend ? null : M.colorOf(n, v);
  const cur = n === sel; const onp = chain.includes(n) && !cur;
  const mk = eaMark(M, n, i);
  return (
    <button type="button" className={`bx${cur ? ' cur' : ''}${onp ? ' path' : ''}${pend ? ' pend' : ''}${n === M.EA_T ? ' ea' : ''}`}
      disabled={pend} title={n === M.RC ? M.RC.full : n.name} onClick={() => onGo(n)}>
      <span className="t"><span className="nm">{n.name}</span><span className="vl">{pend ? '—' : v == null ? 's/d' : f2(v)}</span></span>
      <span className="br">{c && <i style={{ width: `${Math.max(2, v * 100)}%`, background: c }} />}</span>
      {mk && <span className="eam">{mk}</span>}
      {pend && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5 }}>aguardando dado</span>}
    </button>
  );
}

function Chip({ M, n, i, sel, onGo }) {
  const pend = !M.has(n); const v = pend ? null : M.val(n, i);
  const vv = i != null ? v : (pend ? null : M.med(n)); const c = pend || vv == null ? null : M.colorOf(n, vv);
  return (
    <button type="button" className={`ch${n === sel ? ' cur' : ''}${pend ? ' pend' : ''}${n.scen && !M.active(n) ? ' off' : ''}${n.ea ? ' ea' : ''}${n.e ? ' new' : ''}`}
      disabled={pend} title={n.name + (n.inv ? ' (sentido inverso)' : '')} onClick={() => onGo(n)}>
      <span className="d" style={{ background: c || NA_COLOR }} />
      <span className="x">{n.name}</span>
      <span className="v">{pend ? (n.dev ? 'desenv.' : '—') : vv == null ? 's/d' : f2(vv)}</span>
    </button>
  );
}

function Dot({ M, n, i, onGo }) {
  const pend = !M.has(n); const vv = pend ? null : M.refVal(n, i); const c = pend || vv == null ? NA_COLOR : M.colorOf(n, vv);
  return (
    <button type="button" className={`dt${pend ? ' pend' : ''}`} disabled={pend} style={pend ? undefined : { background: c }}
      title={n.name + (pend ? ' · aguardando dado' : vv == null ? ' · sem dado' : ` · ${f2(vv)} · clique para ver a ficha técnica`)}
      aria-label={n.name} onClick={() => onGo(n)} />
  );
}

// fluxograma: risco › dimensões › componentes › temas › indicadores
export default function Tree({ M, sel, i, onGo }) {
  const { RC, VUL, AME, EXP, SEN, CAP } = M;
  const chain = [...M.trail(sel), sel];
  const groups = [
    { d: AME, comp: null, temas: AME.children },
    { d: EXP, comp: null, temas: EXP.children },
    { d: VUL, comp: SEN, temas: SEN.children },
    { d: VUL, comp: CAP, temas: CAP.children },
  ];
  const total = groups.reduce((a, g) => a + g.temas.length, 0);
  const vulRows = SEN.children.length + CAP.children.length;
  const tsel = chain.find((n) => n.kind === 'tema');
  const bxProps = { M, i, chain, sel, onGo };
  const wrap = (n) => <span className="bxw"><Bx n={n} {...bxProps} /><HelpButton node={n} /></span>;

  const cells = [];
  let r = 2;
  groups.forEach((gr, gi) => {
    const n = gr.temas.length;
    if (gr.d !== VUL) {
      cells.push(<div key={`d${gi}`} className={`sp${n === 1 ? ' one' : ''}${chain.includes(gr.d) && sel !== gr.d ? ' on' : ''}`} style={{ gridColumn: 2, gridRow: `${r} / span ${n}` }}>{wrap(gr.d)}</div>);
    } else if (gr.comp === SEN) {
      cells.push(<div key="vul" className={`sp${chain.includes(VUL) && sel !== VUL ? ' on' : ''}`} style={{ gridColumn: 2, gridRow: `${r} / span ${vulRows}` }}>{wrap(VUL)}</div>);
    }
    if (gr.comp) {
      cells.push(<div key={`c${gi}`} className={`sp${chain.includes(gr.comp) && sel !== gr.comp ? ' on' : ''}`} style={{ gridColumn: 3, gridRow: `${r} / span ${n}` }}>{wrap(gr.comp)}</div>);
    }
    gr.temas.forEach((t) => {
      const on = chain.includes(t);
      if (t.ea || on) cells.push(<div key={`bg${t.id}`} className={`rowbg${t.ea ? ' ea' : ''}${on && !t.ea ? ' on' : ''}`} style={{ gridRow: r }} />);
      cells.push(<div key={`t${t.id}`} className={`tm${gr.comp ? '' : ' long'}${on ? ' on' : ''}`} style={{ gridColumn: 4, gridRow: r }}>{wrap(t)}</div>);
      if (t === tsel) {
        cells.push(
          <div key={`i${t.id}`} className="inds open" style={{ gridColumn: 5, gridRow: r }}>
            {t.children.map((c) => <span className="chw" key={c.id}><Chip M={M} n={c} i={i} sel={sel} onGo={onGo} /><HelpButton node={c} /></span>)}
          </div>,
        );
      } else {
        cells.push(
          <div key={`i${t.id}`} className="inds" style={{ gridColumn: 5, gridRow: r }}>
            <span className="dots">
              {t.children.map((c) => <Dot key={c.id} M={M} n={c} i={i} onGo={onGo} />)}
              <button type="button" className="more" title={`Abrir os ${t.children.length} indicadores do tema`} onClick={() => onGo(t)}>abrir ▸</button>
            </span>
          </div>,
        );
      }
      r++;
    });
  });

  return (
    <>
      <div className="fluxo">
        <div className="fx">
          <div className="hd">Risco<HelpButton topic="risco" label="o risco" /></div>
          <div className="hd">Dimensões<HelpButton topic="dim" label="as dimensões" /></div>
          <div className="hd">Componentes<HelpButton topic="comp" label="os componentes" /></div>
          <div className="hd">Temas<HelpButton topic="tema" label="os temas" /></div>
          <div className="hd">Indicadores<HelpButton topic="ind" label="os indicadores" /></div>
          <div className={`sp${chain.includes(RC) && chain.length > 1 ? ' on' : ''}`} style={{ gridColumn: 1, gridRow: `2 / span ${total}` }}>{wrap(RC)}</div>
          {cells}
        </div>
      </div>
      <div className="fxkey">
        <span>{i != null ? <>Valores de <b>{M.MUN[i][1]} – {M.MUN[i][2]}</b></> : <>Valores: <b>mediana nacional</b></>}</span>
        <span>situação do município:<span className="grad" style={{ background: 'linear-gradient(90deg,#00471B,#3FA45B,#F2C14E,#D9531E,#680000)' }} />favorável → desfavorável</span>
        <span><span className="k-sw" style={{ border: '2px solid var(--ea)' }} />Educação Ambiental</span>
        <span><span style={{ color: 'var(--ea)' }}>●</span> indicador emergente MonitoraEA-CIEA</span>
        <span><span className="k-sw" style={{ background: 'repeating-linear-gradient(135deg,var(--paper-raised) 0 3px,var(--paper-sunk) 3px 6px)', border: '1px solid var(--line-strong)' }} />aguardando dado</span>
      </div>
    </>
  );
}
