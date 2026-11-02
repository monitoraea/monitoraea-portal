import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { select, zoom as d3zoom, zoomIdentity } from 'd3';
import { Overlay } from './Help';
import { W, H, ufShape } from './geo';
import { RAMP, NA_COLOR, UFN, f2, f3, pc } from './constants';

const Shapes = memo(function Shapes({ shapes, fills, ufPrefix }) {
  return shapes.map((s, k) => (
    <path key={s.code} className={ufPrefix && s.code.slice(0, 2) !== ufPrefix ? 'm out' : 'm'} d={s.d} fill={fills[k]} data-code={s.code} />
  ));
});

function LayerSeg({ M, sel, layer, i, onLayer }) {
  if (sel !== M.EA_T && sel !== M.CAP) return null;
  const fx = (n, f) => { const v = M.val(n, i); return v == null ? '' : f(v); };
  const neg = (v) => `−${f3(Math.abs(v))}`;
  const opts = sel === M.EA_T ? [
    [null, 'Nível de EA', 'Quanto de EA o município tem, de 0 a 1', fx(M.EA_T, f2)],
    [M.EASH, 'Peso na CA', 'Parte da capacidade adaptativa que vem da EA', fx(M.EASH, pc)],
    [M.EARC, 'Efeito no risco', 'Quanto o RC-Água cai por causa da EA', fx(M.EARC, (v) => (v > 0 ? neg(v) : f3(v)))],
  ] : [
    [null, 'Capacidade adaptativa', 'Valor total da CA (0 a 1)', fx(M.CAP, f2)],
    [M.EASH, 'Peso da EA', 'Parte da capacidade adaptativa que vem da EA', fx(M.EASH, pc)],
  ];
  return (
    <>
      <div className="lyq">O que o mapa mostra?</div>
      <div className="lyopts" style={{ gridTemplateColumns: `repeat(${opts.length},minmax(0,1fr))` }} role="radiogroup" aria-label="O que o mapa mostra">
        {opts.map((o) => (
          <button key={o[1]} type="button" role="radio" aria-checked={(layer || null) === o[0]} onClick={() => onLayer(o[0])}>
            <span className="lyt"><span className="lyr" />{o[1]}</span>
            {o[3] && <b className="lyv">{o[3]}</b>}
            <span className="lyd">{o[2]}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Legend({ M, n, i }) {
  const s = M.sorted(n); const v = i != null ? M.val(n, i) : null;
  const stops = Array.from({ length: 11 }, (_, k) => k / 10).map((r) => `${RAMP(n.bad ? r : 1 - r)} ${r * 100}%`).join(',');
  const sp = M.span(n); const q = [0, 0.25, 0.5, 0.75, 1].map((p) => sp[0] + p * (sp[1] - sp[0]));
  const isEA = n === M.EASH || n === M.EARC;
  const lowLab = n.bad ? 'mais favorável' : 'mais desfavorável'; const highLab = n.bad ? 'mais desfavorável' : 'mais favorável';
  return (
    <>
      <div>
        <div className="lg-ends"><span>◂ {isEA ? 'menor contribuição' : lowLab}</span><span>{isEA ? 'maior contribuição' : highLab} ▸</span></div>
        <div className="lg-bar" style={{ background: `linear-gradient(90deg,${stops})` }}>
          {v != null && <span className="lg-mk" style={{ left: `${M.pos(n, v) * 100}%` }} />}
        </div>
        <div className="lg-ticks">{q.map((x, j) => <span key={j} style={{ left: `${j * 25}%` }}>{n.pct ? `${Math.round(x * 100)}%` : M.fmtV(n, x)}</span>)}</div>
      </div>
      <div className="lg-side">
        {v != null && <span><span className="k-sw" style={{ width: 4, background: 'var(--ink)' }} />{M.MUN[i][1]}</span>}
        <span><span className="k-sw" style={{ background: NA_COLOR }} />sem dado</span>
        <span className="mono-label" style={{ fontSize: 9.5 }}>{s.length.toLocaleString('pt-BR')} municípios</span>
      </div>
      <div className="lg-note">A cor acompanha o valor do índice, de 0 a 1. Nas camadas da Educação Ambiental, a régua vai do menor ao maior valor entre os municípios.</div>
    </>
  );
}

function Tip({ M, node, hover }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!ref.current || !hover) return;
    const el = ref.current;
    el.style.left = `${Math.min(hover.x + 14, window.innerWidth - el.offsetWidth - 8)}px`;
    el.style.top = `${hover.y + 14}px`;
  }, [hover]);
  if (!hover) return null;
  const v = M.val(node, hover.i);
  return (
    <Overlay>
      <div className="tip" ref={ref}>
        <b>{M.MUN[hover.i][1]}</b> – {M.MUN[hover.i][2]}<br />
        {v == null ? 'sem dado' : `${M.fmtV(node, v)} · ${node === M.EASH || node === M.EARC ? '' : M.situ(node, v)}`}
      </div>
    </Overlay>
  );
}

export default function MapPanel({ M, geo, sel, layer, i, mun, uf, onLayer, onPick, onUF, zoomReq }) {
  const node = layer || sel;
  const svgRef = useRef(null); const gRef = useRef(null); const zoomRef = useRef(null);
  const [hover, setHover] = useState(null);

  const fills = useMemo(() => {
    if (!M.has(node)) return geo.shapes.map(() => NA_COLOR);
    return geo.shapes.map((s) => { const v = M.val(node, M.byCode.get(s.code)); return v == null ? NA_COLOR : M.colorOf(node, v); });
  }, [M, geo, node]);

  const ufInfo = useMemo(() => (uf ? ufShape(geo, UFN[uf][0]) : null), [geo, uf]);
  const selD = useMemo(() => { const f = mun && geo.featBy.get(mun); return f ? geo.path(f) : undefined; }, [geo, mun]);

  useEffect(() => {
    const svg = select(svgRef.current);
    const z = d3zoom().scaleExtent([1, 60]).translateExtent([[-200, -200], [W + 200, H + 200]])
      .on('zoom', (e) => { select(gRef.current).attr('transform', e.transform); setHover(null); });
    svg.call(z).on('dblclick.zoom', null);
    zoomRef.current = z;
    return () => { svg.on('.zoom', null); };
  }, [geo]);

  const zoomTo = (b, maxK) => {
    const [[x0, y0], [x1, y1]] = b;
    const k = Math.min(maxK || 12, 0.85 / Math.max((x1 - x0) / W, (y1 - y0) / H));
    select(svgRef.current).transition().duration(600)
      .call(zoomRef.current.transform, zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2));
  };
  const lastUF = useRef(null);
  useEffect(() => {
    if (!zoomRef.current) return;
    if (ufInfo) zoomTo(ufInfo.bounds, 20);
    else if (lastUF.current) select(svgRef.current).transition().duration(500).call(zoomRef.current.transform, zoomIdentity);
    lastUF.current = ufInfo;
  }, [ufInfo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!zoomReq || !zoomRef.current) return;
    const f = geo.featBy.get(zoomReq.code);
    if (f) zoomTo(geo.path.bounds(f), 10);
  }, [zoomReq]); // eslint-disable-line react-hooks/exhaustive-deps

  const codeOf = (e) => (e.target.classList && e.target.classList.contains('m') ? e.target.dataset.code : null);
  const title = node === M.RC ? M.RC.full : node.name;
  const crumbs = node === M.EASH || node === M.EARC ? 'Capacidade adaptativa › Educação ambiental' : (M.trail(node).map((p) => p.name).join(' › ') || 'Índice síntese');
  const scale = (k) => select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, k);

  return (
    <div className="panel mappanel">
      <div className="panel-head">
        <div style={{ flex: 1, minWidth: 0 }}><div className="mono-label">{crumbs}</div><h3>{title}</h3></div>
        <div className="layerseg"><LayerSeg M={M} sel={sel} layer={layer} i={i} onLayer={onLayer} /></div>
      </div>
      <div className="maphost">
        <svg ref={svgRef} className="map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mapa dos municípios do Brasil">
          <g ref={gRef}>
            <g
              onMouseMove={(e) => { const c = codeOf(e); const k = c && M.byCode.get(c); setHover(k != null ? { i: k, x: e.clientX, y: e.clientY } : null); }}
              onMouseLeave={() => setHover(null)}
              onClick={(e) => { const c = codeOf(e); if (c) onPick(c, false); }}
            >
              <Shapes shapes={geo.shapes} fills={fills} ufPrefix={ufInfo ? UFN[uf][0] : null} />
            </g>
            <path className="uf" d={geo.ufMesh} />
            <path className="ufhalo" d={ufInfo ? ufInfo.d : undefined} />
            <path className="ufsel" d={ufInfo ? ufInfo.d : undefined} />
            <path className="sel" d={selD} />
            <path className="sel2" d={selD} />
          </g>
        </svg>
        <div className="zoom">
          <button type="button" aria-label="Aproximar" onClick={() => scale(1.6)}><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="2" /></svg></button>
          <button type="button" aria-label="Afastar" onClick={() => scale(1 / 1.6)}><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12" stroke="currentColor" strokeWidth="2" /></svg></button>
          <button type="button" aria-label="Ver o Brasil inteiro" onClick={() => onUF('')}><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button>
        </div>
        {uf && (
          <div className="ufbadge">
            <div><b>{UFN[uf][1]}</b><br /><span>{uf} · {M.MUN.filter((m) => m[2] === uf).length} municípios · limite IBGE</span></div>
            <button type="button" aria-label="Ver o Brasil inteiro" onClick={() => onUF('')}><svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" stroke="currentColor" strokeWidth="2" /></svg></button>
          </div>
        )}
      </div>
      <div className="legend">{M.has(node) && <Legend M={M} n={node} i={i} />}</div>
      <Tip M={M} node={node} hover={hover} />
    </div>
  );
}
