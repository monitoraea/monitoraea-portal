import { useState } from 'react';
import axios from 'axios';
import { useQuery } from 'react-query';

import Header from '../../components/Header';

import './style.scss';

const MODALIDADES = [
  {
    tipo: 'palestra', titulo: 'Palestras',
    resumo: 'Espaços de diálogo e compartilhamento de conhecimentos.',
    texto: [
      'As palestras são destinadas a informar, sensibilizar, contextualizar ou estimular a reflexão sobre determinado tema. Com estrutura predominantemente expositiva, inclui momentos de interação, perguntas e debates. São realizadas para diferentes públicos e em diferentes formatos, presenciais ou virtuais.',
    ],
  },
  {
    tipo: 'oficina', titulo: 'Oficinas',
    resumo: 'Aprendizagem prática e construção coletiva.',
    texto: [
      'As oficinas promovem a aprendizagem aplicada e a construção coletiva de conhecimentos, por meio de atividades práticas, estudos de caso, dinâmicas em grupo e utilização de ferramentas metodológicas do Sistema MonitoraEA. A modalidade pode ser realizada no próprio ambiente institucional, em eventos acadêmicos, em fóruns ou em formato virtual.',
    ],
  },
  {
    tipo: 'curso', titulo: 'Cursos',
    resumo: 'Percursos estruturados de aprendizagem.',
    texto: [
      'Os cursos são ações formativas estruturadas voltadas ao desenvolvimento sistemático de conhecimentos e competências. Para isso, contam com uma estrutura pedagógica bem definida, com objetivos de aprendizagem, conteúdos, módulos, carga horária e, quando pertinente, atividades de avaliação e certificação. Os cursos podem ser encomendados por instituições para atenderem a formação de quadros em um determinado tema.',
    ],
  },
  {
    tipo: 'consultoria', titulo: 'Consultoria e mentoria',
    resumo: 'Apoio técnico personalizado.',
    texto: [
      'A consultoria consiste em um serviço técnico especializado para apoiar organizações na compreensão e resolução de demandas específicas de sua atuação. Ao contrário das modalidades anteriores, pressupõe maior personalização e uma atuação continuada com as equipes. Frequentemente envolve a realização de cursos ou oficinas, porém não se esgota na realização desses momentos de formação.',
    ],
  },
];

const TEMAS = [
  'Ciclo das políticas públicas de educação ambiental;',
  'Fundamentos do monitoramento e da avaliação de projetos e políticas públicas de EA;',
  'Programa Nacional de EA (PNEA) e o Programa Nacional de Avaliação e Monitoramento da Educação Ambiental (ProNAMEA);',
  'Construção, adaptação e uso de indicadores;',
  'Uso da Plataforma do Sistema MonitoraEA;',
  'Monitoramento e avaliação de colegiados, como CIEAs, CECSAs e comitês;',
  'Monitoramento de iniciativas governamentais e não governamentais;',
  'Análise de redes e articulação de atores;',
  'Elaboração e acompanhamento de planos de ação;',
  'Sistematização de experiências e comunicação de resultados;',
  'Educação ambiental, gestão territorial e risco climático.',
];

const ICONS = {
  palestra: (
    <svg viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="32" cy="9" r="5" /><circle cx="12" cy="13" r="4" /><circle cx="52" cy="13" r="4" />
      <path d="M21 36v-8a11 11 0 0 1 22 0v8M2 32v-5a8 8 0 0 1 10-7M62 32v-5a8 8 0 0 0-10-7" />
    </svg>
  ),
  oficina: (
    <svg viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="24" r="6" /><circle cx="46" cy="12" r="4" />
      <path d="M24 12v4M24 32v4M12 24h4M32 24h4M15.5 15.5l3 3M29.5 29.5l3 3M15.5 32.5l3-3M29.5 18.5l3-3M46 3v2M46 19v2M37 12h2M53 12h2" />
    </svg>
  ),
  curso: (
    <svg viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 8c-6-4-16-4-24-2v28c8-2 18-2 24 2 6-4 16-4 24-2V6c-8-2-18-2-24 2zM32 8v28M13 14h12M13 21h12M39 14h12M39 21h12" />
    </svg>
  ),
  consultoria: (
    <svg viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 14l10-6 12 2 8 6M62 14l-10-6-12 2-8 6M12 8L2 14l8 10M52 8l10 6-8 10M10 24l12 10c2 2 5 1 6-1M54 24L42 34c-2 2-5 1-6-1M28 33l4 3c2 1 4 0 5-2M22 20l10 8" />
    </svg>
  ),
};

const detalhe = (f, tipo) => (f.detalhes || []).filter((d) => d.tipo === tipo).map((d) => d.texto).join(' · ');
const Arrow = () => <span aria-hidden="true">→</span>;

function FormacaoCard({ f }) {
  const formato = detalhe(f, 'formato');
  const carga = detalhe(f, 'carga');
  const publico = detalhe(f, 'publico');
  const prazo = detalhe(f, 'prazo');
  return (
    <article className="formacao-card">
      <span className="badge">Inscrições abertas</span>
      {f.isEAD && <span className="ead">EaD</span>}
      {f.thumb && <img className="thumb" src={f.thumb} alt="" />}
      <div className="body">
        <h3>{f.titulo}</h3>
        {f.intro && <p>{f.intro}</p>}
        <div className="meta">
          {formato && <span><strong>Formato:</strong> {formato}</span>}
          {carga && <span><strong>Carga horária:</strong> {carga}</span>}
          {publico && <span><strong>Público:</strong> {publico}</span>}
          {prazo && <span><strong>Prazo:</strong> {prazo}</span>}
        </div>
        {f.link && <a className="cta" href={f.link} target="_blank" rel="noreferrer">Inscreva-se no curso <Arrow /></a>}
      </div>
    </article>
  );
}

function Formacoes() {
  const [showAll, _showAll] = useState(false);
  const [showTemas, _showTemas] = useState(false);
  const [selected, _selected] = useState(null);

  const { data } = useQuery(['formacoes'], {
    queryFn: async () => (await axios.get(`${import.meta.env.VITE_SERVER}formacoes`)).data,
    staleTime: 3600000,
  });

  const list = data?.list || [];
  const abertas = list.filter((f) => f.aberto_inscricao);
  const destaque = abertas.filter((f) => f.pinned);
  const visiveis = showAll ? abertas : destaque;

  return (
    <>
      <Header />

      <section id="formacoes" className="content-type-news">
        <div className="width-limiter">
          <div className="title-box">
            <div className="left-side">Cursos e formações</div>
            <div className="right-side"></div>
          </div>

          <div className="intro">
            <p>A ANPPEA é responsável por promover iniciativas de formação no âmbito do Sistema MonitoraEA, com o propósito de fortalecer a educação ambiental e ampliar as capacidades de pessoas, instituições e coletivos para desenvolver, implementar e avaliar iniciativas e políticas públicas socioambientais.</p>
            <p>Para isso, a ANPPEA oferece quatro modalidades de atividades formativas: palestras, oficinas, cursos e consultorias, com abordagens e formatos adequados a diferentes públicos, contextos e necessidades.</p>
            <button type="button" className="temas-toggle" aria-expanded={showTemas} onClick={() => _showTemas((v) => !v)}>
              {showTemas ? 'Ocultar temas' : `Ver os ${TEMAS.length} temas abordados por estas modalidades`}
              <span aria-hidden="true">{showTemas ? '−' : '+'}</span>
            </button>
            {showTemas && (
              <ul className="temas">
                {TEMAS.map((t) => <li key={t}>{t.replace(/[;.]$/, '')}</li>)}
              </ul>
            )}
          </div>

          {abertas.length > 0 && (
            <div className="abertas">
              <span className="pill">Inscrições abertas</span>
              <div className="abertas-head">
                <div>
                  <h2>Oportunidades com inscrições abertas</h2>
                  <p>Acesse as oportunidades formativas e participe.</p>
                </div>
                {abertas.length > destaque.length && (
                  <button type="button" className="link-btn" onClick={() => _showAll((v) => !v)}>
                    {showAll ? 'Mostrar menos' : 'Ver todas as oportunidades'} <Arrow />
                  </button>
                )}
              </div>
              <div className="abertas-list">
                {visiveis.map((f) => <FormacaoCard key={f.id} f={f} />)}
              </div>
            </div>
          )}

          <div className={`atuamos ${selected ? 'has-selected' : ''}`}>
            <div className="atuamos-intro">
              <span className="pill">Nossa proposta</span>
              <h2>Como atuamos?</h2>
              <p>O MonitoraEA desenvolve ações formativas em quatro modalidades, para promover uma cultura de aprendizagem e fortalecer a articulação coletiva.</p>
            </div>

            <div className="modalidades">
              {MODALIDADES.filter((m) => !selected || m.tipo === selected.tipo).map((m) => (
                <div className="modalidade" key={m.tipo}>
                  <div className="icon">{ICONS[m.tipo]}</div>
                  <h3>{m.titulo}</h3>
                  <p>{m.resumo}</p>
                  {selected
                    ? <button type="button" className="link-btn" onClick={() => _selected(null)}>← Todas as modalidades</button>
                    : <button type="button" className="link-btn" onClick={() => _selected(m)}>Saiba mais <Arrow /></button>}
                </div>
              ))}
              {selected && (
                <div className="modalidade-texto">
                  <h3>{selected.titulo}</h3>
                  {selected.texto.map((t, i) => <p key={i}>{t}</p>)}
                </div>
              )}
            </div>
          </div>

          <p className="contato">
            Para mais informações ou solicitação de orçamentos, envie um e-mail para <a href="mailto:anppeabrasil@gmail.com">anppeabrasil@gmail.com</a>.
          </p>
        </div>
      </section>
    </>
  );
}

export default Formacoes;
