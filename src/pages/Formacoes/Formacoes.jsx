import { useState } from 'react';
import axios from 'axios';
import { useQuery } from 'react-query';

import Header from '../../components/Header';

import './style.scss';

const MODALIDADES = [
  {
    tipo: 'palestra', titulo: 'Palestras', plural: 'Palestras',
    resumo: 'Espaços de diálogo e compartilhamento de conhecimentos.',
    texto: [
      'As palestras são destinadas a informar, sensibilizar, contextualizar ou estimular a reflexão sobre determinado tema. Com estrutura predominantemente expositiva, inclui momentos de interação, perguntas e debates.',
      'São realizadas para diferentes públicos e em diferentes formatos, presenciais ou virtuais, constituindo também importante instrumento de divulgação, posicionamento institucional e disseminação do conhecimento produzido pela ANPPEA.',
    ],
  },
  {
    tipo: 'oficina', titulo: 'Oficinas',
    resumo: 'Aprendizagem prática e construção coletiva.',
    texto: [
      'As oficinas promovem a aprendizagem aplicada e a construção coletiva de conhecimentos, por meio de atividades práticas, estudos de caso, dinâmicas em grupo e utilização de ferramentas metodológicas. São espaços de experimentação nos quais os participantes aplicam conhecimentos, analisam situações e desenvolvem propostas ou produtos relacionados ao monitoramento e à avaliação de políticas públicas de educação ambiental.',
      'Ao longo de nossa trajetória, ofertamos diversas oficinas junto a equipes gestoras de políticas públicas, equipes gestoras de iniciativas de educação ambiental e colegiados de políticas públicas de educação ambiental com vistas à autoavaliação e autoformação à luz dos indicadores de monitoramento e avaliação do Sistema MonitoraEA. Essa modalidade formativa pode acontecer no próprio ambiente institucional ou do colegiado, mas também podem se dar em eventos acadêmicos, fóruns ou acontecer no formato virtual.',
    ],
  },
  {
    tipo: 'curso', titulo: 'Cursos',
    resumo: 'Percursos estruturados de aprendizagem.',
    texto: [
      'Os cursos constituem uma atividade estruturada de formação, voltada ao desenvolvimento sistemático de conhecimentos e competências. Por isso contam com uma estrutura pedagógica organizada, com objetivos de aprendizagem, conteúdos, módulos, carga horária e, quando pertinente, atividades de avaliação e certificação. Nossos cursos são ofertados de maneira aberta ou direcionados a públicos específicos.',
      'Essa estruturação dos conteúdos e metodologias permite à ANPPEA consolidar conhecimentos institucionais em produtos de formação replicáveis, que podem ser ofertados de forma recorrente e adaptados, quando necessário, às características dos diferentes públicos e projetos.',
    ],
  },
  {
    tipo: 'consultoria', titulo: 'Consultorias',
    resumo: 'Apoio técnico personalizado.',
    texto: [
      'A consultoria é um serviço técnico especializado destinado a apoiar organizações na compreensão e resolução de uma demanda ou problema específico. Diferentemente das modalidades anteriores, a consultoria pressupõe maior grau de customização e uma relação continuada com as equipes.',
    ],
  },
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
const Arrow = ({ down }) => <span aria-hidden="true">{down ? '↓' : '→'}</span>;

function FormacaoCard({ f }) {
  const carga = detalhe(f, 'carga');
  const publico = detalhe(f, 'publico');
  return (
    <article className="formacao-card">
      <span className="badge">Inscrições abertas</span>
      {f.isEAD && <span className="ead">EaD</span>}
      {f.thumb && <img className="thumb" src={f.thumb} alt="" />}
      <div className="body">
        <h3>{f.titulo}</h3>
        {f.intro && <p>{f.intro}</p>}
        <div className="meta">
          {carga && <span>{carga}</span>}
          {publico && <span>Público: {publico}</span>}
        </div>
        {f.link && <a className="cta" href={f.link} target="_blank" rel="noreferrer">Inscreva-se no curso <Arrow /></a>}
      </div>
    </article>
  );
}

function Formacoes() {
  const [showAll, _showAll] = useState(false);
  const [selected, _selected] = useState(null);

  const { data } = useQuery(['formacoes'], {
    queryFn: async () => (await axios.get(`${import.meta.env.VITE_SERVER}formacoes`)).data,
    staleTime: 3600000,
  });

  const list = data?.list || [];
  const abertas = list.filter((f) => f.aberto_inscricao);
  const destaque = abertas.filter((f) => f.pinned);
  const visiveis = showAll ? abertas : destaque;
  const encerradas = list.filter((f) => !f.aberto_inscricao);

  const grupos = MODALIDADES.filter((m) => !selected || m.tipo === selected.tipo)
    .map((m) => ({ ...m, items: encerradas.filter((f) => f.tipo === m.tipo) }))
    .filter((g) => g.items.length);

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
            <p>O monitoramento e a avaliação da educação ambiental pela ANPPEA partiram da necessidade de demonstrar resultados e, ao longo dos anos, consolidaram-se como práticas participativas, formativas e reflexivas.</p>
            <p>O Sistema MonitoraEA, como um de seus instrumentos, fortalece uma cultura de aprendizagem e articulação coletiva na formulação, implementação, monitoramento, avaliação e revisão de políticas públicas socioambientais. Para isso, se desdobra em quatro modalidades formativas: <strong>palestras</strong>, <strong>oficinas</strong>, <strong>cursos</strong> e <strong>consultoria</strong>.</p>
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
              <a className="outline-btn" href="#historico">Conheça as modalidades <Arrow down /></a>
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

          <div id="historico" className="historico">
            <h2>Histórico de iniciativas{selected ? `: ${selected.titulo}` : ''}</h2>
            {grupos.length === 0 && data && <p>Nenhuma iniciativa encerrada nesta modalidade.</p>}
            {grupos.map((g) => (
              <div className="grupo" key={g.tipo}>
                <h3>{g.titulo}</h3>
                <ul>
                  {g.items.map((f) => (
                    <li key={f.id}>
                      {f.link ? <a href={f.link} target="_blank" rel="noreferrer">{f.titulo}</a> : f.titulo}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default Formacoes;
