import { interpolateRgbBasis, color as d3color } from 'd3';

const I = (n, c, o) => Object.assign({ n, c }, o || {});

// Estrutura do fluxograma de indicadores (dimensões > temas > indicadores). `c` é a coluna `c<N>` em dados.v
export const DIMS = [
  { id: 'ame', name: 'Ameaça', word: 'ameaça', dir: 1, temas: [
    { n: 'Escassez hídrica', inds: [
      I('Vazão média de longo termo atual nas ottobacias (Qmlt)', 6),
      I('Alteração na vazão média de longo termo (Qmlt) em 2050 · cenário otimista', 7, { scen: 'o' }),
      I('Alteração na vazão média de longo termo (Qmlt) em 2050 · cenário pessimista', 8, { scen: 'p' }),
    ] }] },
  { id: 'exp', name: 'Exposição', word: 'exposição', dir: 1, temas: [
    { n: 'População exposta', inds: [I('Densidade populacional', 52)] },
    { n: 'Usuários rurais e urbanos expostos', inds: [I('Usuários rurais expostos', 53), I('Usuários urbanos expostos', 54)] },
    { n: 'Presença de comunidades tradicionais e rurais', inds: [
      I('Presença de comunidades tradicionais', 55, { e: 1 }),
      I('Presença de comunidades rurais', 56, { e: 1 }),
    ] }] },
  { id: 'sen', name: 'Sensibilidade', word: 'sensibilidade', dir: 1, v: 1, temas: [
    { n: 'Insegurança do abastecimento humano', inds: [
      I('Ineficiência na distribuição de água pela rede', 9),
      I('Ineficiência na produção de água', 10),
      I('Falta de acessibilidade física e de autonomia no acesso à água', 11, { e: 1 }),
      I('Descontinuidade e irregularidades no acesso à água pela rede', 12, { e: 1 }),
      I('Falta de acesso à água por grupos sociais e territórios', 13, { e: 1 }),
      I('Consumo insuficiente ou excessivo de água', 14),
    ] },
    { n: 'Efeitos sobre a saúde humana', inds: [
      I('Ocorrência de doenças relacionadas ao saneamento ambiental inadequado', 15),
      I('Destinação inadequada de esgotos domésticos', 16, { e: 1 }),
      I('Contaminação microbiológica e por substâncias orgânicas, inorgânicas e agrotóxicos da água de abastecimento', 17, { e: 1 }),
    ] },
    { n: 'Usos pelas atividades produtivas e conflitos pela água', inds: [
      I('Conflitos pelo acesso à água em comunidades rurais', 18, { e: 1 }),
      I('Balanço hídrico para indústria', 19),
      I('Balanço hídrico para agropecuária', 20),
    ] },
    { n: 'Pressão antrópica e qualidade ambiental', inds: [
      I('Áreas com solos susceptíveis à erosão', 21),
      I('Nível de segurança de barragens de rejeitos da mineração', 22, { inv: 1 }),
      I('Áreas degradadas, desmatadas e/ou desertificadas', 23),
      I('Vazão ecológica para usos ecossistêmicos', 24, { inv: 1 }),
    ] }] },
  { id: 'cap', name: 'Capacidade adaptativa', word: 'capacidade adaptativa', dir: -1, v: 1, temas: [
    { n: 'Gestão e planejamento em água', inds: [
      I('Investimento per capita de recursos federais destinados aos recursos hídricos', 25),
      I('Nível de implementação e articulação do plano municipal de saneamento básico', 26),
      I('Nível de atuação em comitês de bacia', 27),
      I('Programa Cisternas: água para consumo', 28),
      I('Implementação estadual dos instrumentos de gestão de recursos hídricos', 29, { e: 1 }),
      I('Existência de fundos ou mecanismos de financiamento estaduais em água e meio ambiente', 30, { e: 1 }),
    ] },
    { n: 'Resiliência hídrica ao estresse hídrico', inds: [
      I('Reservação artificial', 31), I('Potencial de armazenamento subterrâneo', 32), I('Reservação natural', 33),
    ] },
    { n: 'Capacidade de preparação e resposta às crises hídricas', inds: [
      I('Existência de planos estaduais e municipais de contingência', 34, { e: 1 }),
      I('Monitoramento e gestão estadual de eventos críticos', 35, { e: 1 }),
      I('Alternativas ao abastecimento de água', 36),
      I('Resiliência histórica da população e dos sistemas de abastecimento de água por secas e estiagens', 37, { e: 1 }),
    ] },
    { n: 'Gestão e planejamento em mudanças climáticas', inds: [
      I('Investimentos per capita em políticas de adaptação e infraestrutura para proteção ambiental', 38),
      I('Políticas, planos, estratégias e programas estaduais de mudanças climáticas e/ou adaptação', 39, { e: 1 }),
      I('Programas e iniciativas para resiliência e adaptação das cidades', 40),
      I('Fórum, Comitê ou Conselho Estadual de Mudanças Climáticas', 41, { e: 1 }),
      I('Fundos ou mecanismos de financiamento climático estaduais', 42, { e: 1 }),
    ] },
    { n: 'Capacidade socioeconômica e domiciliar', inds: [
      I('Renda familiar per capita não comprometida pela cobrança de abastecimento de água', 43),
      I('Domicílios com renda per capita superior a dois salários mínimos', 44),
      I('Acessibilidade das comunidades a estradas e corpos hídricos', 45),
      I('Armazenamento domiciliar em reservatórios, caixas d’água e/ou cisternas', 46, { e: 1 }),
    ] },
    { n: 'Soluções baseadas na natureza e serviços ecossistêmicos', inds: [
      I('Práticas agrícolas sustentáveis (sistemas produtivos orgânicos e/ou agroflorestais)', 47, { e: 1 }),
      I('Recuperação de cobertura vegetal nativa', 48, { e: 1 }),
    ] },
    { n: 'Educação ambiental', ea: 1, inds: [
      I('Educação Ambiental formal', 49, { e: 1 }),
      I('Existência e tipologia de projetos de educação ambiental vinculados ao serviço municipal de abastecimento de água', 50, { e: 1 }),
      I('Capacitações do governo federal em EA, mudanças climáticas e água', 51, { e: 1 }),
      I('IITEA', null, { e: 1, dev: 1 }),
    ] }] },
];

export const UFN = {
  RO: ['11', 'Rondônia'], AC: ['12', 'Acre'], AM: ['13', 'Amazonas'], RR: ['14', 'Roraima'], PA: ['15', 'Pará'],
  AP: ['16', 'Amapá'], TO: ['17', 'Tocantins'], MA: ['21', 'Maranhão'], PI: ['22', 'Piauí'], CE: ['23', 'Ceará'],
  RN: ['24', 'Rio Grande do Norte'], PB: ['25', 'Paraíba'], PE: ['26', 'Pernambuco'], AL: ['27', 'Alagoas'],
  SE: ['28', 'Sergipe'], BA: ['29', 'Bahia'], MG: ['31', 'Minas Gerais'], ES: ['32', 'Espírito Santo'],
  RJ: ['33', 'Rio de Janeiro'], SP: ['35', 'São Paulo'], PR: ['41', 'Paraná'], SC: ['42', 'Santa Catarina'],
  RS: ['43', 'Rio Grande do Sul'], MS: ['50', 'Mato Grosso do Sul'], MT: ['51', 'Mato Grosso'], GO: ['52', 'Goiás'],
  DF: ['53', 'Distrito Federal'],
};

export const ORIGEM = {
  e: 'Indicador emergente, construído nas oficinas participativas do Projeto MonitoraEA-CIEA',
  ab: 'Plataforma AdaptaBrasil (MCTI)',
  aba: 'Plataforma AdaptaBrasil (MCTI), com adaptações metodológicas',
};

// favorável → desfavorável
export const PAL = ['#00471B', '#3FA45B', '#F2C14E', '#D9531E', '#680000'];
export const RAMP = interpolateRgbBasis(PAL);
export const GRAD = `linear-gradient(90deg,${PAL.join(',')})`;
export const NA_COLOR = '#C9D3DB';

export const f2 = (v) => v.toFixed(2).replace('.', ',');
export const f3 = (v) => v.toFixed(3).replace('.', ',');
export const pc = (v) => (v * 100).toFixed(v < 0.1 ? 1 : 0).replace('.', ',') + '%';
export const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sem storage */ } },
};

export function lightText(hex) {
  const c = d3color(hex);
  if (!c) return false;
  return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255 < 0.55;
}

// textos de ajuda (caixas "?")
export const HELP = {
  risco: ['Risco climático em água (RC-Água)', 'Chance de a mudança do clima causar danos à água e a tudo o que depende dela, diante da escassez hídrica por secas e estiagens. Usamos “água”, e não “recursos hídricos”, para abarcar seus valores intangíveis e a água como bem comum, como definido nas oficinas participativas. Segue o conceito de risco do IPCC (a “flor de risco”): combina ameaça, exposição e vulnerabilidade. No painel, vai de 0 (menor risco observado entre os municípios) a 1 (maior).'],
  dim: ['Dimensões', 'Ameaça: possibilidade de um evento ou tendência climática que cause danos; aqui, a escassez hídrica por secas e estiagens. Exposição: presença de pessoas, meios de vida, ecossistemas e atividades em locais que podem ser afetados. Vulnerabilidade: propensão ou predisposição a ser afetado negativamente, que combina sensibilidade e capacidade adaptativa.'],
  comp: ['Componentes da vulnerabilidade', 'Sensibilidade: grau em que o sistema socioecológico é afetado pela redução da oferta de água; é uma propriedade que existe antes da ameaça. Capacidade adaptativa: habilidade de sistemas, instituições, pessoas e outros organismos de se preparar e se ajustar aos danos, aproveitar oportunidades ou responder às consequências. A vulnerabilidade sobe com a sensibilidade e cai com a capacidade adaptativa. A Educação Ambiental é um dos temas da capacidade adaptativa.'],
  tema: ['Temas', 'Cada tema reúne indicadores sobre um mesmo assunto. Os temas partem do AdaptaBrasil e foram ampliados com as contribuições dos atores da Educação Ambiental nas oficinas do Projeto MonitoraEA-CIEA. No painel, o valor do tema é a média dos seus indicadores com dado no município, normalizada de 0 a 1 entre os municípios.'],
  ind: ['Indicadores', 'A menor unidade do sistema. Há três origens: Plataforma AdaptaBrasil, AdaptaBrasil com adaptações e indicadores emergentes construídos com atores da Educação Ambiental nas oficinas do Projeto MonitoraEA-CIEA (marcados com ●). Os valores vêm normalizados de 0 a 1. Clique em um indicador para ver a ficha técnica.'],
  ame: ['Ameaça', 'Escassez hídrica por secas e estiagens, medida pela variação na disponibilidade de água da bacia: vazão média de longo termo das ottobacias hoje e alteração prevista para 2050, no cenário escolhido (otimista ou pessimista). Os dados vêm do AdaptaBrasil e estimam a oferta hídrica pelo balanço hídrico, a partir de mudanças na precipitação e na evapotranspiração.'],
  exp: ['Exposição', 'Magnitude do contato entre o sistema socioecológico e a escassez hídrica, considerando a distribuição da população: densidade populacional, usuários rurais e urbanos da água e presença de comunidades tradicionais e rurais. Quanto maior, maior a exposição.'],
  vul: ['Vulnerabilidade', 'Propensão ou predisposição a ser afetado negativamente pela escassez hídrica. Combina a sensibilidade com a falta de capacidade adaptativa: (1 + sensibilidade − capacidade adaptativa) ÷ 2. Quanto maior, mais vulnerável é o município.'],
  sen: ['Sensibilidade', 'Grau em que o sistema socioecológico é modificado ou afetado, direta ou indiretamente, pela redução da oferta de água; uma propriedade que já existe antes da ameaça. Reúne insegurança do abastecimento humano, efeitos sobre a saúde, usos produtivos e conflitos pela água, e pressão antrópica e qualidade ambiental. Nas oficinas, os participantes destacaram as desigualdades no acesso à água, o racismo ambiental e as injustiças hídricas. Quanto maior, mais sensível.'],
  cap: ['Capacidade adaptativa', 'Habilidade de se preparar e se ajustar à escassez hídrica, reduzir danos, aproveitar oportunidades e responder às consequências. Reúne capacidades político-institucionais, de governança e financeiras, condições socioeconômicas, soluções baseadas na natureza e Educação Ambiental. Quanto maior, melhor.'],
};

// nomes curtos dos indicadores de EA (jornada)
export const ML = (n) => n
  .replace(/^Educação Ambiental formal$/, 'a EA formal')
  .replace(/^Existência e tipologia de projetos de educação ambiental vinculados ao serviço municipal de abastecimento de água$/, 'os projetos de EA no abastecimento de água')
  .replace(/^Capacitações do governo federal em EA, mudanças climáticas e água$/, 'as capacitações federais em EA');
export const SN = (n) => ({
  'Educação Ambiental formal': 'EA formal',
  'Existência e tipologia de projetos de educação ambiental vinculados ao serviço municipal de abastecimento de água': 'Projetos de EA no abastecimento de água',
  'Capacitações do governo federal em EA, mudanças climáticas e água': 'Capacitações federais em EA',
})[n] || n;
