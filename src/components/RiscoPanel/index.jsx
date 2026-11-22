import { useMemo, useRef, useState } from 'react';
import { useRiscoData } from './data';
import { buildModel } from './model';
import { buildGeo } from './geo';
import { UFN, norm } from './constants';
import { HelpProvider, ModelContext, RootContext } from './Help';
import Tree from './Tree';
import MapPanel from './MapPanel';
import Ficha from './Ficha';
import Journey from './Journey';
import Method from './Method';
import Onboarding from './Onboarding';

import './styles.scss';

// busca de município por nome ou código IBGE, com lista de sugestões
function MunSearch({ M, uf, onPick }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const [hi, setHi] = useState(0);
  const open = hits.length > 0;

  const onInput = (v) => {
    setQ(v);
    const t = norm(v.trim()); setHi(0);
    if (t.length < 2) { setHits([]); return; }
    const a = []; const b = [];
    M.MUN.forEach((m, k) => { if (m[3].startsWith(t) || m[0].startsWith(t)) a.push(k); else if (m[3].includes(t)) b.push(k); });
    const pri = (k) => (uf && M.MUN[k][2] === uf ? 0 : 1);
    a.sort((x, y) => pri(x) - pri(y)); b.sort((x, y) => pri(x) - pri(y));
    setHits(a.concat(b).slice(0, 10));
  };
  const pick = (j) => { const k = hits[j]; if (k == null) return; setQ(''); setHits([]); onPick(M.MUN[k][0], true); };
  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'ArrowDown') { setHi(Math.min(hits.length - 1, hi + 1)); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setHi(Math.max(0, hi - 1)); e.preventDefault(); }
    else if (e.key === 'Enter') { pick(hi); e.preventDefault(); }
    else if (e.key === 'Escape') setHits([]);
  };
  return (
    <div className="search">
      <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m12 12 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      <label htmlFor="risco-q" hidden>Buscar município</label>
      <input id="risco-q" type="search" autoComplete="off" placeholder="Buscar município pelo nome ou código IBGE" role="combobox"
        aria-expanded={open} aria-controls="risco-sugs" aria-autocomplete="list" aria-activedescendant={open ? `risco-s${hi}` : undefined}
        value={q} onChange={(e) => onInput(e.target.value)} onKeyDown={onKey} onBlur={() => setTimeout(() => setHits([]), 150)} />
      <ul className="sugs" id="risco-sugs" role="listbox" hidden={!open}>
        {hits.map((k, j) => (
          <li key={k} role="option" id={`risco-s${j}`} aria-selected={j === hi} onMouseDown={(e) => { e.preventDefault(); pick(j); }}>
            <span>{M.MUN[k][1]}</span><span className="uf">{M.MUN[k][2]} · {M.MUN[k][0]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Panel({ data }) {
  const [root, setRoot] = useState(null);
  const [cen, setCen] = useState('a');
  const [selId, setSelId] = useState('rc');
  const [layerId, setLayerId] = useState(null);
  const [uf, setUF] = useState('');
  const [mun, setMun] = useState(null);
  const [zoomReq, setZoomReq] = useState(null);
  const fichaRef = useRef(null); const eaRef = useRef(null);

  const M = useMemo(() => buildModel(data.dados, cen, data.meta), [data, cen]);
  const geo = useMemo(() => buildGeo(data.malha), [data.malha]);

  const sel = M.nodes.get(selId) || M.RC;
  const layer = layerId ? M.nodes.get(layerId) : null;
  const mapNode = layer || sel;
  const i = mun != null && M.byCode.has(mun) ? M.byCode.get(mun) : null;

  const onGo = (n, scroll) => {
    setSelId(n.id); setLayerId(null);
    if (scroll && fichaRef.current) fichaRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const selectMun = (code, doZoom) => {
    setMun(code);
    if (code && doZoom) setZoomReq({ code, n: Date.now() });
  };

  return (
    <div className="risco-app" ref={setRoot}>
      <RootContext.Provider value={root}>
        <ModelContext.Provider value={M}>
          <HelpProvider onGo={onGo}>
            <div className="risco-cq">
              <div className="toolbar">
                <MunSearch M={M} uf={uf} onPick={selectMun} />
                <label htmlFor="risco-uf" hidden>Ir para estado</label>
                <select id="risco-uf" value={uf} onChange={(e) => setUF(e.target.value)}>
                  <option value="">Brasil inteiro</option>
                  {Object.keys(UFN).sort((x, y) => UFN[x][1].localeCompare(UFN[y][1], 'pt')).map((u) => <option key={u} value={u}>{UFN[u][1]} ({u})</option>)}
                </select>
                <div className="seg" role="group" aria-label="Cenário de ameaça">
                  <button type="button" aria-pressed={cen === 'a'} onClick={() => setCen('a')}>Presente</button>
                  <button type="button" aria-pressed={cen === 'o'} onClick={() => setCen('o')}>2050 otimista</button>
                  <button type="button" aria-pressed={cen === 'p'} onClick={() => setCen('p')}>2050 pessimista</button>
                </div>
                <div className="selmun">
                  {i == null ? <span className="mono-label">Nenhum município selecionado</span> : (
                    <>
                      <span>Município: <b>{M.MUN[i][1]}</b> – {M.MUN[i][2]}</span>
                      <button type="button" onClick={() => selectMun(null, false)}>limpar</button>
                    </>
                  )}
                </div>
              </div>

              <section className="blk">
                <div className="section-head">
                  <div><div className="eyebrow">Composição do índice</div><h2>Como se forma o risco climático em água</h2></div>
                  <p className="section-note">Clique em qualquer caixa ou indicador do fluxograma: o mapa mostra o resultado na hora, e a ficha explica como o valor se forma.</p>
                </div>
                <div className="work">
                  <div className="wtree">
                    <div className="panel">
                      <p className="fx-hint">Deslize para o lado para ver temas e indicadores ›</p>
                      <Tree M={M} sel={sel} i={i} onGo={onGo} />
                    </div>
                  </div>
                  <div className="wmap">
                    <MapPanel
                      M={M} geo={geo} sel={sel} layer={layer} i={i} mun={mun} uf={uf} zoomReq={zoomReq}
                      onLayer={(n) => setLayerId(n ? n.id : null)} onPick={selectMun} onUF={setUF}
                    />
                  </div>
                  <div className="wficha">
                    <div className="panel" id="ficha" ref={fichaRef}>
                      <Ficha M={M} geo={geo} sel={sel} node={mapNode} i={i} onGo={onGo} onGoEA={() => eaRef.current && eaRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
                    </div>
                  </div>
                </div>
              </section>

              <section className="blk" id="eaband" ref={eaRef}>
                <Journey key={mun || 'none'} M={M} geo={geo} mun={mun} i={i} onPickMun={selectMun} />
              </section>

              <Method />
            </div>
            <Onboarding />
          </HelpProvider>
        </ModelContext.Provider>
      </RootContext.Provider>
    </div>
  );
}

export default function RiscoPanel() {
  const { data, isLoading, error } = useRiscoData();
  if (error) return <div className="risco-app"><div className="status">Não foi possível carregar os dados. Recarregue a página.</div></div>;
  if (isLoading || !data) return <div className="risco-app"><div className="status">Carregando o painel…</div></div>;
  return <Panel data={data} />;
}
