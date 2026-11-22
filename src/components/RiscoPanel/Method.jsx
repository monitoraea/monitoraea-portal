export default function Method() {
  return (
    <details className="method">
      <summary>Nota metodológica</summary>
      <div className="warn"><b>Composição provisória.</b> A base AGUA_total_v8a (aba INDICADORES) traz os 50 indicadores normalizados. Os índices de tema, componente, dimensão e risco, e a contribuição da Educação Ambiental, são calculados aqui com médias simples e pesos iguais até a definição do método oficial.</div>
      <ol>
        <li><b>Indicadores:</b> valores normalizados (0 a 1) da aba <code>INDICADORES</code>. Células marcadas como NA na planilha são tratadas como “sem dado” e não entram nas médias. Indicadores de sentido inverso à dimensão (segurança de barragens de rejeitos e vazão ecológica) entram como 1 − valor no tema. Os demais indicadores em vermelho na planilha (falta de acesso à água por grupos sociais, consumo insuficiente ou excessivo, destinação inadequada de esgotos e acessibilidade a estradas e corpos hídricos) estão sendo usados no sentido em que aparecem, aguardando confirmação.</li>
        <li><b>Tema:</b> média dos indicadores com dado no município, normalizada de 0 a 1 entre os municípios (min-max).</li>
        <li><b>Ameaça:</b> média da vazão média atual (Qmlt) e da alteração da vazão em 2050 no cenário escolhido (otimista ou pessimista). No cenário Presente, só a vazão média atual entra na ameaça.</li>
        <li><b>Exposição, sensibilidade e capacidade adaptativa:</b> média dos temas (já normalizados) com dado, normalizada de 0 a 1.</li>
        <li><b>Vulnerabilidade:</b> <code>(1 + sensibilidade − capacidade adaptativa) ÷ 2</code>, normalizada de 0 a 1.</li>
        <li><b>RC-Água:</b> <code>(ameaça + exposição + vulnerabilidade) ÷ 3</code>, normalizado de 0 a 1. Todos os índices compostos são normalizados em cada nível, antes de entrarem no nível de cima; 0 é o menor valor observado entre os municípios e 1 o maior.</li>
        <li><b>Contribuição da Educação Ambiental:</b> parcela da capacidade adaptativa (antes da normalização) que vem do tema EA, <code>(EA ÷ nº de temas) ÷ CA</code>; as reduções da vulnerabilidade e do RC-Água comparam o valor atual com o recálculo com o tema EA igual a zero, mantendo as mesmas escalas de normalização.</li>
        <li><b>Vizinhos (jornada da EA):</b> todos os municípios que fazem divisa com o município consultado na malha municipal do IBGE, com tolerância de cerca de 200 m para pequenas falhas entre polígonos. Ilhabela usa os municípios do continente mais próximos; Fernando de Noronha não tem vizinhos; os 6 municípios criados após 2010 usam o município de origem e os vizinhos dele.</li>
        <li><b>Caderno de Indicadores:</b> conceitos, fichas e metadados seguem o <i>Caderno de Indicadores de Riscos Climáticos em Água</i> (INPE/MonitoraEA-CIEA, versão em elaboração). O Caderno agrega indicadores e temas pela mediana e calcula o risco como produto de exposição, vulnerabilidade e ameaça, com transformação de Box-Cox; este painel ainda usa médias e a média simples das três dimensões. O alinhamento do cálculo está pendente.</li>
        <li><b>IITEA:</b> no próximo ciclo de desenvolvimento, o sistema incorporará o IITEA, que medirá a robustez do sistema de Educação Ambiental de cada município exclusivamente a partir dos dados cadastrados no MonitoraEA, tornando a avaliação da dimensão da EA mais robusta e completa.</li>
        <li><b>Cores:</b> escala contínua pelo valor do índice, de 0 a 1, com régua em 0 · 0,25 · 0,5 · 0,75 · 1. Verde indica a situação mais favorável e vermelho a mais desfavorável. Nas camadas da Educação Ambiental (parcela na CA e efeito no risco), a régua vai do menor ao maior valor observado.</li>
      </ol>
      <p><b>Malha:</b> municípios do IBGE (2010), simplificada; limites estaduais obtidos pela dissolução dos municípios da mesma malha oficial, com códigos e nomes de UF do IBGE; seis municípios criados depois de 2010 aparecem na busca, mas não no mapa.</p>
      <p>Programa MonitoraEA · LADIS/INPE. Estrutura conforme o fluxograma de indicadores de risco climático em água, com indicadores emergentes do Projeto MonitoraEA-CIEA. Dados: base AGUA_total_v8a, aba INDICADORES (valores normalizados); composição provisória.</p>
    </details>
  );
}
