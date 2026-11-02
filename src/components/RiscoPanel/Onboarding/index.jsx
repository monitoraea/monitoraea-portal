import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Overlay, RootContext } from '../Help';
import { f2, store } from '../constants';
import Diagram from './Diagram';
import { PIC } from './pics';

const RM = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const K = ({ children }) => <span className="k">{children}</span>;
const Ico = ({ k, cls }) => (
  <span className={`ob-pg ${cls || ''}`}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PIC[k] }} /></span>
);
const Lst = ({ arr, cls }) => (
  <div className="ob-list">
    {arr.map(([k, l, s], j) => (
      <div className="ob-li" key={k} style={{ animationDelay: `${(0.2 + j * 0.13).toFixed(2)}s` }}><Ico k={k} cls={cls} /><span>{l}{s && <small>{s}</small>}</span></div>
    ))}
  </div>
);

const DROP = (
  <svg className="ob-drop" viewBox="0 0 120 150" aria-hidden="true">
    <path d="M60 4c30 36 52 62 52 88a52 52 0 0 1-104 0C8 66 30 40 60 4z" fill="#2F8FE0" />
    <path d="M60 4c30 36 52 62 52 88a52 52 0 0 1-52 52z" fill="#4460D8" opacity=".55" />
  </svg>
);
const ITEMS = [['river', 'Rios', 50, 8], ['spring', 'Nascentes', 80, 18], ['aquifer', 'Aquíferos', 92, 50], ['tree', 'Florestas', 80, 82], ['fish', 'Fauna', 50, 94], ['people', 'Comunidades', 20, 82], ['crop', 'Roças', 8, 50], ['city', 'Cidades', 20, 18]];

const FORCE = {
  s: { si: 1, ci: 0.45, ss: 1.15, cs: 0.75, vs: 1.22, vi: 0.75, flow: 's' },
  c: { si: 0.45, ci: 1, ss: 0.75, cs: 1.15, vs: 0.8, vi: 0.35, flow: 'c' },
};

const N_CARDS = 12;
const CHAPTERS = ['A água', 'O risco', 'Ameaça', 'Exposição', 'Vulnerabilidade', 'Sensibilidade', 'Capacidade adaptativa', 'Educação Ambiental', 'Juntando as peças', 'Experimente', 'A régua', 'No painel'];

/* Cada cartão devolve { c, t, x, layout, dg (props do diagrama ou null), side (nó), last }.
   O pai desenha sempre <div class="ob-<layout>">{diagrama}{lado}</div>: o <svg> do diagrama é o mesmo elemento entre
   cartões consecutivos, então as transições de CSS animam a passagem de um cartão ao outro. */
function cardSpec(i, ctx) {
  const { vf, setVf, ca, setCa, rg } = ctx;
  switch (i) {
    case 0: return {
      c: 'A água', t: 'Água para tudo e para todos', layout: 'ring',
      x: <>Aqui, água não é só o que sai da torneira. É chuva, nascente, rio e aquífero, com <K>todas as vidas e relações</K> que dependem dela.</>,
      free: <>{DROP}{ITEMS.map(([k, l, x, y], j) => <span className="ob-it" key={k} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(0.1 + j * 0.08).toFixed(2)}s` }}><Ico k={k} cls="wa" />{l}</span>)}</>,
    };
    case 1: return {
      c: 'O risco', t: 'Risco é onde três coisas se encontram', layout: 'one', dg: { arms: 0 },
      x: <>Há risco quando uma <K>ameaça</K> do clima atinge o que está <K>exposto</K> num lugar <K>vulnerável</K>. Sem uma das três, não há risco.</>,
    };
    case 2: return {
      c: 'Ameaça', t: 'Ameaça: o que pode acontecer com a água', layout: 'split', dg: { arms: 0, hl: 'a' },
      x: 'Mudanças no clima que alteram a água. No painel, ela vem da vazão dos rios hoje e em 2050.',
      side: <Lst cls="am" arr={[['sun', 'Secas mais longas'], ['rain', 'Chuvas irregulares'], ['lowriver', 'Rios e aquíferos com menos água']]} />,
    };
    case 3: return {
      c: 'Exposição', t: 'Exposição: quem e o que está no caminho', layout: 'split', dg: { arms: 0, hl: 'e' },
      x: 'Tudo o que depende da água onde a ameaça chega. Quanto mais vida e atividade, maior a exposição.',
      side: <Lst cls="ex" arr={[['tree', 'Ecossistemas', 'florestas, rios, fauna'], ['people', 'Pessoas e comunidades', 'inclusive povos e comunidades tradicionais'], ['crop', 'Roças e produção', 'usos rurais da água'], ['city', 'Cidades', 'abastecimento urbano']]} />,
    };
    case 4: return {
      c: 'Vulnerabilidade', t: 'Vulnerabilidade: duas forças opostas', layout: 'split', dg: { arms: 1, hl: 'v', noea: 1, ...(vf ? FORCE[vf] : null) },
      x: <>A <K>sensibilidade</K> empurra a vulnerabilidade e o risco para cima. A <K>capacidade adaptativa</K> empurra os dois para baixo.</>,
      side: (
        <div className="ob-chains" role="group" aria-label="Escolha a força">
          <div className="ob-chh"><span /><span>Vulnerabilidade</span><span>Risco</span></div>
          <button type="button" className={`ob-chn up${vf === 's' ? ' on' : ''}`} aria-pressed={vf === 's'} onClick={() => setVf('s', true)}><span className="ob-cf">+ Sensibilidade</span><span className="ob-ef"><b>▲</b>aumenta</span><span className="ob-ef"><b>▲</b>aumenta</span></button>
          <button type="button" className={`ob-chn dn${vf === 'c' ? ' on' : ''}`} aria-pressed={vf === 'c'} onClick={() => setVf('c', true)}><span className="ob-cf">+ Capacidade adaptativa</span><span className="ob-ef"><b>▼</b>diminui</span><span className="ob-ef"><b>▼</b>diminui</span></button>
          <small className="ob-hint">Toque numa linha para ver no diagrama.</small>
        </div>
      ),
    };
    case 5: return {
      c: 'Sensibilidade', t: 'Sensibilidade: a fragilidade que já existe', layout: 'pair',
      x: 'Dois lugares com a mesma ameaça e a mesma exposição. Onde a mata foi derrubada, a rede perde água e a água já está poluída, a sensibilidade é maior. A vulnerabilidade cresce e a área de risco também.',
      free: (
        <>
          <div><h4>Lugar fragilizado</h4><Diagram arms={1} hl="s" noea={1} si={1} ss={1.15} vs={1.22} vi={0.75} />
            <div className="ob-chips"><span className="bad"><i>!</i>mata derrubada</span><span className="bad"><i>!</i>rede que perde água</span><span className="bad"><i>!</i>água poluída</span></div></div>
          <div><h4>Lugar conservado</h4><Diagram arms={1} hl="s" noea={1} si={1} ss={0.62} vs={0.8} vi={0.35} />
            <div className="ob-chips"><span className="ok"><i>✓</i>mata conservada</span><span className="ok"><i>✓</i>rede eficiente</span><span className="ok"><i>✓</i>água limpa</span></div></div>
        </>
      ),
    };
    case 6: return {
      c: 'Capacidade adaptativa', t: 'Capacidade adaptativa: ajustar, adaptar, transformar', layout: 'three',
      x: <>É a capacidade de responder e de se antecipar, das <K>respostas imediatas</K> às <K>mudanças de fundo</K>. Quanto maior, menor a vulnerabilidade.</>,
      free: [['tool', 'Ajustar', 'Reduzir perdas na rede, organizar o uso da água na crise.', 33], ['plan', 'Adaptar', 'Planos de contingência, reservação, cisternas, soluções baseadas na natureza.', 66], ['cycle', 'Transformar', 'Repensar os usos da água e a relação com o rio e o território.', 100]].map(([k, t, s, w], j) => (
        <div key={k} style={{ animationDelay: `${(0.1 + j * 0.15).toFixed(2)}s` }}><Ico k={k} cls="ok" /><b>{t}</b><span>{s}</span><div className="ob-depth" aria-hidden="true"><i style={{ width: `${w}%` }} /></div></div>
      )),
    };
    case 7: return {
      c: 'Educação Ambiental', t: 'A Educação Ambiental dentro da capacidade adaptativa', layout: 'split', dg: { arms: 1, hl: 'ea', ea: 0.6 },
      x: <>A EA é um dos elementos da capacidade adaptativa. Ela forma gente que <K>aprende junto, participa das decisões e pensa criticamente</K>, o que sustenta as outras capacidades.</>,
      side: <Lst cls="ea" arr={[['talk', 'Aprender junto', 'aprendizagem social e diálogo no território'], ['vote', 'Participar das decisões', 'comitês, conselhos, gestão compartilhada da água'], ['think', 'Pensar criticamente', 'questionar práticas e construir alternativas']]} />,
    };
    case 8: return {
      c: 'Juntando as peças', t: 'O diagrama completo', layout: 'one', dg: { arms: 1, ea: 0.55 },
      x: 'É assim que o painel monta o risco, do mesmo jeito que o fluxograma: ameaça, exposição e vulnerabilidade; a sensibilidade aumenta a vulnerabilidade; a capacidade adaptativa, com a EA dentro, reduz.',
    };
    case 9: {
      const c = ca / 100; const vu = (0.9 + 1 - c) / 2; const rk = (0.7 + 0.7 + vu) / 3;
      return {
        c: 'Experimente', t: 'Você não controla a seca. Mas a capacidade adaptativa muda o risco.', layout: 'split',
        dg: { arms: 1, ea: c, cs: 0.72 + c * 0.45, ci: 0.6 + c * 0.4, vs: 1.22 - c * 0.45, vi: 0.7 - c * 0.35, flow: 'c' },
        x: 'Arraste. A EA cresce, a capacidade adaptativa cresce junto, a vulnerabilidade encolhe e a área de risco diminui.',
        side: (
          <div className="ob-ctl">
            <label htmlFor="obca"><span>Capacidade adaptativa, com a EA dentro</span><span className="ob-cav">{f2(c)}</span></label>
            <input id="obca" className="ob-cain" type="range" min="0" max="100" value={ca} onChange={(e) => setCa(+e.target.value)} />
            <div className="ob-meter"><div className="ob-row"><span>Vulnerabilidade</span><b className="ob-vuv" style={{ fontSize: 20 }}>{f2(vu)}</b></div></div>
            <div className="ob-meter"><div className="ob-row"><span>Risco do lugar</span><b className="ob-rkv">{f2(rk)}</b></div><div className="ob-bar"><span className="ob-mk" style={{ left: `${rk * 100}%` }} /></div></div>
          </div>
        ),
      };
    }
    case 10: return {
      c: 'A régua', t: 'No painel, tudo vira um número de 0 a 1', layout: 'rul',
      x: <>Cada município recebe um valor. <K>Verde</K> é mais favorável; <K>vermelho</K>, mais desfavorável.</>,
      free: (
        <div className="ob-rul">
          <div className="ends"><span>◂ mais favorável</span><span>mais desfavorável ▸</span></div>
          <div className="bar">
            <span className="mk" style={{ left: rg ? '18%' : 0 }}><span>um município 0,18</span></span>
            <span className="mk" style={{ left: rg ? '71%' : 0 }}><span>outro 0,71</span></span>
          </div>
          <div className="tk"><span>0</span><span>0,25</span><span>0,5</span><span>0,75</span><span>1</span></div>
        </div>
      ),
    };
    default: return {
      c: 'No painel', t: 'Agora é com você', layout: 'use', last: true,
      x: 'Escolha seu município e siga do risco até os indicadores.',
      free: ['Escolha seu município na busca', 'Clique nas caixas do fluxograma: o mapa responde', 'Faça a jornada da Educação Ambiental'].map((t, j) => (
        <div key={t} style={{ animationDelay: `${(0.1 + j * 0.15).toFixed(2)}s` }}><i>{j + 1}</i>{t}</div>
      )),
    };
  }
}

const TOUR = [
  { el: (r) => r.querySelector('.toolbar'), t: 'Escolha o município', x: 'Busque pelo nome ou código IBGE. Ao lado, troque o cenário de 2050: otimista ou pessimista.' },
  { el: (r) => r.querySelector('.wtree'), t: 'Do risco aos indicadores', x: 'Leia da esquerda para a direita. Clique em qualquer caixa; o “?” explica cada uma.' },
  { el: (r) => r.querySelector('.mappanel'), t: 'O mapa responde', x: 'Mostra a caixa escolhida em todo o Brasil, na régua de 0 a 1.' },
  { el: (r) => r.querySelector('#eaband'), t: 'O papel da Educação Ambiental', x: 'Uma jornada em 6 etapas mostra quanto a EA reduz o risco no seu município.' },
  { el: (r) => r.querySelector('.onb-fab'), t: 'Dúvida? Volte aqui', x: 'Este botão reabre a explicação sobre risco climático quando você quiser.', end: true },
];

// passeio pela tela real: destaca cada região e explica
function Tour({ root, onEnd }) {
  const [i, setI] = useState(0);
  const spot = useRef(null); const card = useRef(null);
  const place = useCallback(() => {
    const s = TOUR[i]; const el = s.el(root); if (!el || !spot.current || !card.current) return;
    const r = el.getBoundingClientRect(); const vh = window.innerHeight; const vw = window.innerWidth; const pad = 8;
    const top = Math.max(8, r.top - pad); const bot = Math.min(vh - 8, r.bottom + pad);
    Object.assign(spot.current.style, { left: `${r.left - pad}px`, top: `${top}px`, width: `${r.width + 2 * pad}px`, height: `${Math.max(0, bot - top)}px` });
    const cw = Math.min(320, vw - 32); const ch = card.current.offsetHeight;
    let cx = Math.min(Math.max(16, r.left), vw - cw - 16); let cy;
    if (bot + 12 + ch < vh - 8) cy = bot + 12; else if (top - 12 - ch > 8) cy = top - 12 - ch;
    else { cy = vh - ch - 16; cx = Math.max(16, Math.min(vw - cw - 16, r.right - cw - 16)); }
    Object.assign(card.current.style, { left: `${cx}px`, top: `${cy}px` });
  }, [i, root]);

  useLayoutEffect(() => {
    const s = TOUR[i]; const el = s.el(root);
    if (el && !s.end) el.scrollIntoView({ behavior: 'smooth', block: el.getBoundingClientRect().height > window.innerHeight * 0.8 ? 'start' : 'center' });
    place();
    const tm = setTimeout(place, 500);
    if (card.current) card.current.querySelector('[data-t="next"]').focus();
    return () => clearTimeout(tm);
  }, [i, root, place]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onEnd(); } };
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true });
    return () => { document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', place); window.removeEventListener('scroll', place); };
  }, [place, onEnd]);

  const s = TOUR[i];
  return (
    <div className="onb-tour">
      <div className="onb-spot" ref={spot} />
      <div className="onb-tcard" ref={card} role="dialog" aria-modal="true" aria-label="Tour pelo painel">
        <small>{i + 1} de {TOUR.length}</small><h3>{s.t}</h3><p>{s.x}</p>
        <div className="row">
          <button type="button" className="onb-btn ghost" onClick={onEnd}>{s.end ? '' : 'Pular'}</button>
          <span style={{ display: 'flex', gap: 6 }}>
            {i > 0 && <button type="button" className="onb-btn sec" aria-label="Anterior" onClick={() => setI(i - 1)}>‹</button>}
            <button type="button" className="onb-btn pri" data-t="next" onClick={() => (s.end ? onEnd() : setI(i + 1))}>{s.end ? 'Concluir' : 'Próximo ›'}</button>
          </span>
        </div>
      </div>
    </div>
  );
}

/*
 * Primeiro contato: explicação em 12 cartões (modal), passeio pela tela e botão flutuante que reabre tudo.
 * O progresso fica em localStorage (rc_onb); na primeira visita a explicação abre sozinha (exceto com #semintro).
 */
export default function Onboarding() {
  const root = useContext(RootContext);
  const [P, setP] = useState(() => {
    let p = { seen: [], last: 0, first: true, toast: false };
    try { const v = JSON.parse(store.get('rc_onb') || 'null'); if (v) p = Object.assign(p, v, { first: false }); } catch (e) { /* ignora */ }
    return p;
  });
  const [mode, setMode] = useState(null); // null | 'cards' | 'tour'
  const [idx, setIdx] = useState(0);
  const [toast, setToast] = useState(false);
  const [vf, setVfState] = useState(null);
  const [ca, setCa] = useState(10);
  const [rg, setRg] = useState(false);
  const lastFocus = useRef(null); const fabRef = useRef(null); const dlgRef = useRef(null); const timers = useRef({});
  const x0 = useRef(null);

  const seenN = new Set(P.seen).size; const part = seenN > 0 && seenN < N_CARDS;
  const fabLabel = part ? `Continuar explicação · ${seenN}/${N_CARDS}` : 'Entenda o risco climático';

  useEffect(() => { store.set('rc_onb', JSON.stringify(P)); }, [P]);

  const stopAnim = () => { clearInterval(timers.current.iv); clearTimeout(timers.current.tm); };
  const go = useCallback((n) => { setIdx((cur) => { const k = Math.max(0, Math.min(N_CARDS - 1, n)); return k === cur ? cur : k; }); }, []);
  const open = (k) => {
    lastFocus.current = document.activeElement; setToast(false);
    setVfState(null); setCa(10); setRg(false); setIdx(Math.max(0, Math.min(N_CARDS - 1, k || 0))); setMode('cards');
  };
  const close = useCallback(() => {
    stopAnim(); setMode(null);
    setP((p) => (p.toast ? p : { ...p, toast: true }));
    if (!P.toast) {
      setToast(true);
      setTimeout(() => { if (fabRef.current && fabRef.current.animate) fabRef.current.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 2 }); }, 0);
    }
    setTimeout(() => { const f = lastFocus.current; if (f && f.focus && document.contains(f)) f.focus(); else if (fabRef.current) fabRef.current.focus(); }, 0);
  }, [P.toast]);

  // marca o cartão como visto
  useEffect(() => {
    if (mode !== 'cards') return;
    setP((p) => (p.seen.includes(idx) && p.last === idx ? p : { ...p, seen: p.seen.includes(idx) ? p.seen : [...p.seen, idx], last: idx }));
  }, [mode, idx]);

  // interações próprias de cada cartão
  const setVf = (f, byUser) => { if (byUser) clearInterval(timers.current.iv); setVfState(f); };
  useEffect(() => {
    if (mode !== 'cards') return undefined;
    stopAnim(); setVfState(null); setRg(false);
    if (idx === 4) {
      let f = 's'; timers.current.tm = setTimeout(() => setVfState(f), 350);
      if (!RM) timers.current.iv = setInterval(() => { f = f === 's' ? 'c' : 's'; setVfState(f); }, 3000);
    } else if (idx === 10) {
      timers.current.tm = setTimeout(() => setRg(true), 250);
    }
    return stopAnim;
  }, [mode, idx]);

  // primeira visita
  useEffect(() => {
    if (!P.first || /semintro/.test(window.location.hash)) return undefined;
    const tm = setTimeout(() => open(0), 700);
    return () => clearTimeout(tm);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // teclado do modal: setas, Esc e foco preso
  useEffect(() => {
    if (mode !== 'cards') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      const tag = (document.activeElement || {}).tagName;
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && tag !== 'INPUT') { e.preventDefault(); go(idx + (e.key === 'ArrowRight' ? 1 : -1)); }
      if (e.key === 'Tab' && dlgRef.current) {
        const f = [...dlgRef.current.querySelectorAll('button,input')].filter((x) => !x.disabled && x.offsetParent);
        if (!f.length) return;
        const a = f[0]; const z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [mode, idx, close, go]);

  useEffect(() => {
    if (mode !== 'cards') return;
    const id = requestAnimationFrame(() => { const b = dlgRef.current && dlgRef.current.querySelector('.onb-next button'); if (b) b.focus(); });
    return () => cancelAnimationFrame(id);
  }, [mode]);

  const endTour = useCallback(() => { setMode(null); setTimeout(() => fabRef.current && fabRef.current.focus(), 0); }, []);

  const spec = mode === 'cards' ? cardSpec(idx, { vf, setVf, ca, setCa, rg }) : null;

  return (
    <Overlay>
      <div className="onb-host">
        <button ref={fabRef} className="onb-fab" type="button" aria-label={fabLabel} hidden={mode === 'cards'}
          onClick={() => { setToast(false); open(seenN >= N_CARDS ? 0 : P.last); }}>
          <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
            <circle className="onb-ringbg" cx="19" cy="19" r="16" fill="none" strokeWidth="3" />
            <circle className="onb-ring" cx="19" cy="19" r="16" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="100.5" strokeDashoffset={(100.5 * (1 - seenN / N_CARDS)).toFixed(1)} transform="rotate(-90 19 19)" />
            <text x="19" y="23.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">?</text>
          </svg>
          <span className="onb-lbl">{fabLabel}</span>
        </button>
        <div className="onb-toast" hidden={!toast}>Você pode rever a explicação aqui, quando quiser.<button type="button" onClick={() => setToast(false)}>Entendi</button></div>
        <div className="onb-layer">
          {spec && (
            <div className="onb-scrim" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
              <div className="onb-dlg" ref={dlgRef} role="dialog" aria-modal="true" aria-label="Como funciona o risco climático">
                <div className="onb-stage"
                  onTouchStart={(e) => { if (e.target.tagName !== 'INPUT' && !e.target.closest('button')) x0.current = e.touches[0].clientX; }}
                  onTouchEnd={(e) => { if (x0.current == null) return; const dx = e.changedTouches[0].clientX - x0.current; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); x0.current = null; }}>
                  <div className={`ob-${spec.layout}`}>
                    {spec.dg ? <Diagram {...spec.dg} /> : null}
                    <Side key={idx}>{spec.side || spec.free}</Side>
                  </div>
                </div>
                <div className="onb-copy" aria-live="polite"><span className="onb-chap">{idx + 1} de {N_CARDS} · {spec.c}</span><h3>{spec.t}</h3><p>{spec.x}</p></div>
                <div className="onb-nav">
                  <button className="onb-btn ghost onb-prev" type="button" disabled={idx === 0} onClick={() => go(idx - 1)}>‹ Voltar</button>
                  <div className="onb-dots">
                    {Array.from({ length: N_CARDS }, (_, k) => (
                      <button key={k} type="button" aria-label={`Cartão ${k + 1}: ${CHAPTERS[k]}`} aria-current={k === idx ? 'step' : undefined}
                        className={`${k === idx ? 'on' : ''}${P.seen.includes(k) ? ' seen' : ''}`} onClick={() => go(k)} />
                    ))}
                  </div>
                  <span className="onb-next">
                    {spec.last ? (
                      <span className="onb-endb">
                        <button className="onb-btn sec" type="button" onClick={() => { stopAnim(); setP((p) => (p.toast ? p : { ...p, toast: true })); setMode('tour'); }}>Mostrar onde fica cada coisa</button>
                        <button className="onb-btn pri" type="button" onClick={close}>Explorar o painel</button>
                      </span>
                    ) : <button className="onb-btn pri" type="button" onClick={() => go(idx + 1)}>Próximo ›</button>}
                  </span>
                </div>
                <button className="onb-x" type="button" aria-label="Fechar" onClick={close}>×</button>
              </div>
            </div>
          )}
          {mode === 'tour' && <Tour root={root} onEnd={endTour} />}
        </div>
      </div>
    </Overlay>
  );
}

// o conteúdo "lateral" é remontado a cada cartão (reinicia as animações de entrada); o diagrama não
function Side({ children }) { return <>{children}</>; }
