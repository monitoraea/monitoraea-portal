import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HELP, ORIGEM } from './constants';

// raiz `.risco-app`: overlays (tooltip, ajuda, onboarding) são renderizados nela, fora do container de layout
export const RootContext = createContext(null);
export const ModelContext = createContext(null);
const HelpContext = createContext(null);

export function Overlay({ children }) {
  const root = useContext(RootContext);
  return root ? createPortal(children, root) : null;
}

function TBD({ children = 'a definir' }) { return <span className="tbd">{children}</span>; }

function listNames(arr) {
  return arr.map((c) => c.name + (c.dev ? ' (em desenvolvimento)' : c.scen ? ` (cenário ${c.scen === 'o' ? 'otimista' : 'pessimista'})` : '')).join('; ');
}

// { title, body } do "?" de um nó da árvore
export function nodeHelp(n, M) {
  if (!n) return null;
  if (n === M.RC) return { title: HELP.risco[0], body: HELP.risco[1] };
  if (n === M.VUL) return { title: HELP.vul[0], body: HELP.vul[1] };
  if (n.kind === 'dim') return { title: HELP[n.id][0], body: HELP[n.id][1] };
  if (n.kind === 'tema') {
    const desc = M.meta.temas[n.name] || '';
    return {
      title: n.name,
      body: (
        <>
          {desc ? `${desc} ` : ''}
          {`Tema da ${n.dim.word} com ${n.children.length} indicador${n.children.length > 1 ? 'es' : ''}: ${listNames(n.children)}. O valor do tema é a média dos indicadores com dado no município, normalizada de 0 a 1.`}
          {n.ea ? ' É por este tema que a Educação Ambiental entra na composição do risco.' : ''}
          {desc ? '' : <> <TBD>descrição detalhada a definir</TBD></>}
        </>
      ),
    };
  }
  if (n.kind === 'ind') {
    if (n.dev) {
      return {
        title: n.name,
        body: n.name === 'IITEA'
          ? 'Índice em desenvolvimento, que entrará no próximo ciclo do sistema. Medirá a robustez do sistema de Educação Ambiental de cada município do Brasil, exclusivamente a partir dos dados cadastrados no MonitoraEA, tornando a avaliação da dimensão da EA mais robusta e completa.'
          : 'Indicador em desenvolvimento, que entrará no próximo ciclo do sistema.',
      };
    }
    const m = M.meta.indicadores[`c${n.col}`] || {};
    const w = n.dim.word;
    const cov = M.sorted(n).length;
    return {
      title: n.name,
      body: (
        <>
          {m.descricao || <TBD>descrição a definir</TBD>}
          {m.importancia && <><br /><br /><b>Por que importa:</b> {m.importancia}</>}
          <br /><br /><b>Como ler:</b> {m.interpretacao || `0 é o menor valor observado entre os municípios e 1 o maior. ${n.inv ? `Valores maiores reduzem a ${w}.` : `Valores maiores aumentam a ${w}.`}`}
          <br /><b>Unidade de origem:</b> {m.unidade || 'a definir'} · <b>Cobertura:</b> {cov.toLocaleString('pt-BR')} municípios
          {m.fonte && <><br /><b>Fonte:</b> {m.fonte}{m.ano ? ` (${m.ano})` : ''}</>}
          {m.origem && <><br /><b>Origem:</b> {ORIGEM[m.origem]}</>}
          {m.alerta && <><br /><span className="hb-warn"><b>Atenção:</b> {m.alerta}</span></>}
        </>
      ),
    };
  }
  return null;
}

export function HelpProvider({ onGo, children }) {
  const M = useContext(ModelContext);
  const root = useContext(RootContext);
  const [pop, setPop] = useState(null); // { k, left, top, w }
  const popRef = useRef(null);

  const close = useCallback(() => setPop(null), []);
  const open = useCallback((k, btn) => {
    if (!root) return;
    setPop((cur) => {
      if (cur && cur.k === k) return null;
      const r = btn.getBoundingClientRect(); const rr = root.getBoundingClientRect();
      const w = Math.min(340, window.innerWidth - 24);
      const left = Math.max(12 - rr.left, Math.min(window.innerWidth - w - 12 - rr.left, r.left - rr.left - 12));
      return { k, w, left, top: r.bottom - rr.top + 8 };
    });
  }, [root]);

  useEffect(() => {
    if (!pop) return undefined;
    const onClick = (e) => { if (!e.target.closest('.helpbox') && !e.target.closest('.hbtn')) close(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onClick, true); document.removeEventListener('keydown', onKey); };
  }, [pop, close]);

  useEffect(() => { if (pop && popRef.current) popRef.current.querySelector('.hb-x').focus(); }, [pop]);

  let box = null;
  if (pop && M) {
    const node = pop.k.startsWith('n:') ? M.nodes.get(pop.k.slice(2)) : null;
    const t = node ? nodeHelp(node, M) : (HELP[pop.k] && { title: HELP[pop.k][0], body: HELP[pop.k][1] });
    if (t) {
      box = (
        <Overlay>
          <div className="helpbox" ref={popRef} role="dialog" aria-label={t.title} style={{ left: pop.left, top: pop.top, width: pop.w }}>
            <div className="hb-h"><b>{t.title}</b><button type="button" className="hb-x" aria-label="Fechar" onClick={close}>×</button></div>
            <p>{t.body}</p>
            {node && (
              <button type="button" className="hb-go" onClick={() => { close(); onGo(node, true); }}>
                {node.kind === 'ind' && M.has(node) ? 'Ver ficha técnica completa ›' : 'Ver no mapa ›'}
              </button>
            )}
          </div>
        </Overlay>
      );
    }
  }
  return <HelpContext.Provider value={open}>{children}{box}</HelpContext.Provider>;
}

// "?" de um nó (key = 'n:<id>') ou de um tópico geral (key = chave de HELP)
export function HelpButton({ node, topic, label, className = '' }) {
  const open = useContext(HelpContext);
  const k = node ? `n:${node.id}` : topic;
  const aria = node ? `Sobre ${node.id === 'rc' ? 'o RC-Água' : node.name}` : `O que é ${label || HELP[topic][0]}?`;
  return (
    <button type="button" className={`hbtn ${node ? 'hbn' : ''} ${className}`} aria-label={aria} aria-haspopup="dialog" onClick={(e) => { e.preventDefault(); e.stopPropagation(); open(k, e.currentTarget); }}>?</button>
  );
}
