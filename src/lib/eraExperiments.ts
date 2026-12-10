import type { ChemistryEra } from "./chemistryEras";

export type ReactionEffect = "flame" | "heat" | "mix" | "vapor" | "bubbles" | "crystals" | "atoms" | "beam";

export type EraExperimentStep = {
  resourceId: string;
  action: string;
  observation: string;
  hint: string;
};

export type EraExperiment = {
  steps: [EraExperimentStep, EraExperimentStep, EraExperimentStep];
  equation: string;
  classification: string;
  learning: string;
  effect: ReactionEffect;
};

const step = (resourceId: string, action: string, observation: string, hint: string): EraExperimentStep => ({ resourceId, action, observation, hint });
const experiment = (
  steps: [EraExperimentStep, EraExperimentStep, EraExperimentStep],
  equation: string,
  classification: string,
  learning: string,
  effect: ReactionEffect,
): EraExperiment => ({ steps, equation, classification, learning, effect });

export const ERA_EXPERIMENTS: Record<string, EraExperiment> = {
  fogo: experiment([
    step("capim", "Preparar o material inicial", "O capim seco tem muita superfície em contato com o ar e esquenta rapidamente.", "Comece pelo material leve e seco que ajuda a iniciar a chama."),
    step("galho", "Montar a pequena fogueira", "Os galhos formam o combustível principal e deixam espaços para o ar circular.", "Depois do material inicial, prepare o combustível que manterá a chama."),
    step("silex", "Produzir uma faísca", "A faísca fornece calor; combustível e oxigênio completam o triângulo do fogo.", "Por último, forneça a energia de ativação com uma faísca."),
  ], "combustível + O₂ → CO₂ + H₂O + calor e luz", "Transformação química: combustão", "Na combustão, novas substâncias se formam e energia é liberada. O ar precisa chegar ao combustível.", "flame"),
  cobre: experiment([
    step("carvao-cobre", "Preparar o carvão no forno", "O carvão será a fonte de calor e participará da retirada de oxigênio do minério.", "Primeiro prepare o material que fornecerá calor."),
    step("minerio-cobre", "Colocar o minério no cadinho", "O minério contém compostos de cobre, não uma barra de metal puro pronta para uso.", "Agora acrescente a matéria-prima que contém cobre."),
    step("forno-cobre", "Aquecer e observar o metal", "Com calor intenso, o cobre pode ser separado e depois moldado ao resfriar.", "Termine controlando o aquecimento no forno."),
  ], "minério de cobre + carvão + calor → cobre impuro", "Transformação química: redução metalúrgica", "A metalurgia separa o metal de seus compostos. O modelo é simplificado porque minérios têm composições diferentes.", "heat"),
  bronze: experiment([
    step("carvao-bronze", "Acender a fonte de calor", "A temperatura precisa ser alta o bastante para fundir os metais.", "Comece preparando o aquecimento."),
    step("cobre-bronze", "Fundir o cobre", "O cobre passa do estado sólido para o líquido sem deixar de ser cobre.", "Depois do calor, prepare o metal principal da liga."),
    step("estanho", "Misturar o estanho fundido", "Ao resfriar, a mistura forma bronze, geralmente mais duro que o cobre puro.", "Por fim, una o segundo metal à mistura."),
  ], "Cu + Sn → liga metálica de bronze", "Mistura de metais: liga metálica", "Bronze não é um elemento nem uma nova substância molecular: é uma liga, uma mistura de metais.", "mix"),
  ferro: experiment([
    step("carvao-ferro", "Preparar o carvão", "O carvão fornece calor e participa da redução do óxido de ferro.", "Comece pelo combustível e agente redutor."),
    step("hematita", "Adicionar a hematita", "A hematita é rica em óxido de ferro(III), representado por Fe₂O₃.", "Agora acrescente o minério de ferro."),
    step("fole", "Acionar o fole", "O fole aumenta a chegada de ar, intensifica a queima e eleva a temperatura.", "Use o equipamento que aumenta a entrada de ar por último."),
  ], "Fe₂O₃ + 3 C → 2 Fe + 3 CO (esquema simplificado)", "Transformação química: redução do minério", "O processo real ocorre em etapas e pode formar CO e CO₂; aqui vemos apenas um esquema didático.", "heat"),
  destilacao: experiment([
    step("agua-dest", "Colocar a água no recipiente", "A mistura começa no estado líquido.", "Comece pelo líquido que será separado."),
    step("vidro-dest", "Montar o caminho do vapor", "O recipiente e o condensador orientam o vapor até a coleta.", "Antes de aquecer, deixe o aparelho montado."),
    step("calor-dest", "Aquecer e resfriar o vapor", "A água evapora e depois condensa ao perder calor, formando gotas.", "A mudança de estado começa quando você fornece calor."),
  ], "H₂O(l) → H₂O(g) → H₂O(l)", "Transformação física: mudança de estado", "A destilação separa por diferenças de ebulição e condensação; a substância continua sendo água.", "vapor"),
  polvora: experiment([
    step("salitre", "Observar o salitre na simulação", "O salitre histórico contém nitrato e funciona como comburente.", "Comece identificando o material que fornece oxigênio na reação."),
    step("carvao-polvora", "Comparar as partículas de carvão", "O carvão é um material carbonoso; nesta simulação nada será aceso.", "Em seguida, examine o material carbonoso sem produzir chama."),
    step("enxofre", "Registrar a mistura histórica sem ignição", "A reação real é perigosa e rápida; aqui observamos apenas modelos e texturas.", "Complete o registro histórico sem acender a mistura."),
  ], "mistura energética histórica → gases + calor (não reproduzir)", "Demonstração histórica sem ignição", "Comburente não é combustível: ele fornece oxigênio ou aceita elétrons. Esta atividade não ensina uma receita e não deve ser reproduzida.", "mix"),
  alquimia: experiment([
    step("cadinho", "Preparar uma pequena amostra", "O cadinho resiste ao calor e segura a amostra durante o ensaio.", "Comece pelo recipiente que receberá a amostra."),
    step("alambique", "Aquecer e separar no alambique", "Vaporização e condensação ajudam a separar partes da mistura.", "Use o aparelho de separação depois de preparar a amostra."),
    step("registro", "Anotar o procedimento e o resultado", "Sem registros, outra pessoa não consegue repetir e verificar o experimento.", "Termine registrando o que foi feito e observado."),
  ], "amostra → vapor → condensado + resíduo", "Processo físico de purificação", "A herança mais durável da alquimia inclui técnicas, vidrarias e a necessidade de registrar procedimentos.", "vapor"),
  boyle: experiment([
    step("vidraria-boyle", "Preparar um teste para a hipótese", "Um experimento precisa produzir observações que possam confirmar ou contrariar a ideia.", "Comece planejando um teste com as vidrarias."),
    step("balanca-boyle", "Medir e comparar as evidências", "Medidas tornam a comparação menos dependente de opiniões.", "Depois do teste, obtenha uma medida comparável."),
    step("livro-boyle", "Confrontar a conclusão com as evidências", "Uma hipótese pode ser revista quando os resultados não concordam com ela.", "Por fim, relacione o resultado à ideia investigada."),
  ], "hipótese → experimento → evidência → revisão", "Método experimental", "Na ciência, uma afirmação ganha força pelas evidências, não pela autoridade de quem a apresenta.", "bubbles"),
  oxigenio: experiment([
    step("campanula", "Preparar a campânula de vidro", "O recipiente fechado permite observar e recolher gases.", "Comece delimitando o espaço onde o gás será observado."),
    step("ar", "Investigar uma amostra de ar", "O ar é uma mistura; apenas cerca de 21% dele é oxigênio ao nível do mar.", "Depois coloque a mistura gasosa no aparelho."),
    step("lente", "Observar os efeitos do oxigênio", "O gás é invisível, mas seus efeitos na combustão e em medidas experimentais podem ser investigados.", "Termine observando os efeitos, não procurando uma cor no gás."),
  ], "O₂: participa da combustão e da respiração", "Investigação de um gás", "Gases invisíveis podem ser identificados por propriedades e reações. Ar e oxigênio puro não são a mesma coisa.", "bubbles"),
  lavoisier: experiment([
    step("frasco-lav", "Fechar o sistema com os reagentes", "O frasco fechado impede que matéria entre ou escape durante a comparação.", "Comece garantindo que nenhuma matéria será perdida."),
    step("balanca-lav", "Medir antes e depois", "Os dois pratos permanecem equilibrados quando a massa total não muda.", "Depois use o instrumento que compara as massas."),
    step("caderno-lav", "Registrar as duas medidas", "A comparação registrada resume a conservação da massa em sistema fechado.", "Complete anotando os valores antes e depois."),
  ], "massa dos reagentes = massa dos produtos", "Conservação da massa em sistema fechado", "Átomos são rearranjados nas reações. Se gases escapam, o sistema está aberto e a massa medida no recipiente pode diminuir.", "mix"),
  dalton: experiment([
    step("esferas", "Representar átomos com esferas", "Cada esfera representa um átomo; cores e tamanhos distinguem elementos no modelo.", "Comece escolhendo a representação dos átomos."),
    step("massas", "Comparar as massas características", "Elementos diferentes apresentam átomos com massas características no modelo de Dalton.", "Agora relacione as esferas às massas."),
    step("balanca-dalton", "Verificar proporções de combinação", "Proporções fixas nas reações ajudaram Dalton a construir sua explicação.", "Termine relacionando o modelo às proporções medidas."),
  ], "átomos rearranjados → novas substâncias", "Modelo científico: teoria atômica", "Modelos explicam observações, mas não são fotografias. Depois de Dalton, o modelo atômico foi aperfeiçoado.", "atoms"),
  ureia: experiment([
    step("cianato", "Preparar o cianato de amônio", "O reagente NH₄OCN contém os mesmos tipos de átomos encontrados no produto.", "Comece pela substância que será transformada."),
    step("calor-ureia", "Aquecer e promover o rearranjo", "O aquecimento favorece o rearranjo dos átomos em ureia.", "Forneça energia para a transformação."),
    step("cristais", "Observar os cristais após o resfriamento", "A ureia pode cristalizar; os cristais ajudam a reconhecer e separar o produto.", "Por fim, observe o sólido formado depois do resfriamento."),
  ], "NH₄OCN → CO(NH₂)₂", "Transformação química: isomerização", "Reagente e produto têm a mesma fórmula global, mas os átomos estão ligados de maneiras diferentes.", "crystals"),
  periodica: experiment([
    step("massas-periodica", "Comparar as massas atômicas", "A massa foi um dos critérios usados por Mendeleev na organização.", "Comece reunindo um critério quantitativo."),
    step("propriedades", "Agrupar comportamentos semelhantes", "Elementos com propriedades parecidas formam famílias químicas.", "Depois compare como os elementos se comportam."),
    step("cartas", "Organizar as cartas e deixar lacunas", "As lacunas permitiram prever elementos ainda não descobertos, como o gálio.", "Só então monte a tabela e observe os espaços vazios."),
  ], "massa + propriedades → organização periódica", "Construção de um modelo de classificação", "A tabela periódica organiza padrões e permite previsões; não é apenas uma lista de símbolos.", "atoms"),
  eletron: experiment([
    step("tubo", "Preparar o tubo de baixa pressão", "O feixe de elétrons pode atravessar o tubo e produzir um sinal luminoso na tela.", "Comece pelo aparelho onde o feixe será produzido."),
    step("fonte", "Ligar a fonte elétrica", "A diferença de potencial acelera os elétrons no interior do tubo.", "Depois forneça energia ao aparelho."),
    step("iman", "Aproximar o ímã e observar o desvio", "O feixe muda de direção porque partículas carregadas interagem com o campo magnético.", "Por último, teste a ação do campo magnético."),
  ], "feixe de elétrons + campo magnético → desvio", "Evidência experimental de partículas carregadas", "O desvio revelou partículas negativas muito menores que os átomos, depois chamadas elétrons.", "beam"),
  nucleo: experiment([
    step("ouro", "Posicionar a lâmina fina de ouro", "A lâmina muito fina permite que a maioria das partículas alfa a atravesse.", "Comece pelo alvo do experimento."),
    step("alfa", "Dirigir as partículas alfa à lâmina", "As partículas positivas atravessam o material e interagem com cargas elétricas.", "Depois produza o feixe que atravessará o alvo."),
    step("detector", "Registrar as direções no detector", "Poucos desvios grandes indicaram um núcleo pequeno, denso e positivo.", "Termine observando onde as partículas chegam."),
  ], "α + núcleo de Au → espalhamento das partículas α", "Evidência experimental do núcleo atômico", "A maioria atravessou quase sem desviar; poucas voltaram. O contraste revelou muito espaço vazio e um centro concentrado.", "beam"),
};

export function eraExperiment(era: ChemistryEra | string): EraExperiment {
  const id = typeof era === "string" ? era : era.id;
  const item = ERA_EXPERIMENTS[id];
  if (!item) throw new Error(`Experimento não cadastrado para a era ${id}`);
  return item;
}

export function sequenceMatches(item: EraExperiment, resourceIds: string[]) {
  return item.steps.every((entry, index) => resourceIds[index] === entry.resourceId) && resourceIds.length === item.steps.length;
}

/** Devolve uma pista da primeira etapa fora de ordem, sem revelar toda a sequência. */
export function firstSequenceError(item: EraExperiment, resourceIds: string[]) {
  return item.steps.findIndex((entry, index) => resourceIds[index] !== entry.resourceId);
}

export function consumedResourceId(item: EraExperiment, resourceIds: string[]) {
  const wrongIndex = firstSequenceError(item, resourceIds);
  return wrongIndex < 0 ? null : item.steps[wrongIndex].resourceId;
}

/** Uma pista de preparo por tentativa incorreta; nenhuma antes do primeiro erro. */
export function preparationHints(item: EraExperiment, attempts: SequenceAttempt[]) {
  const errors = attempts.filter((attempt) => !sequenceMatches(item, attempt.resourceIds)).length;
  return item.steps.slice(0, Math.min(errors, item.steps.length)).map((entry) => entry.hint);
}

export type SequenceClues = {
  exact: number;
  misplaced: number;
};

export type SequenceAttempt = SequenceClues & {
  resourceIds: string[];
};

/** Pistas no estilo Senha: conta acertos de posição sem apontar quais pinos estão certos. */
export function sequenceClues(item: EraExperiment, resourceIds: string[]): SequenceClues {
  const unmatchedTargets: string[] = [];
  let exact = 0;
  item.steps.forEach((entry, index) => {
    if (resourceIds[index] === entry.resourceId) exact += 1;
    else unmatchedTargets.push(entry.resourceId);
  });

  let misplaced = 0;
  resourceIds.forEach((resourceId, index) => {
    if (resourceId === item.steps[index]?.resourceId) return;
    const targetIndex = unmatchedTargets.indexOf(resourceId);
    if (targetIndex < 0) return;
    misplaced += 1;
    unmatchedTargets.splice(targetIndex, 1);
  });
  return { exact, misplaced };
}

export function sequenceFeedback(item: EraExperiment, resourceIds: string[]) {
  if (sequenceMatches(item, resourceIds)) return "Sequência correta. Agora observe cada etapa.";
  const { exact, misplaced } = sequenceClues(item, resourceIds);
  const exactText = exact === 1 ? "1 recurso no lugar certo" : `${exact} recursos no lugar certo`;
  const misplacedText = misplaced === 1 ? "1 recurso certo em outra posição" : `${misplaced} recursos certos em outra posição`;
  return `Pistas: ${exactText} e ${misplacedText}.`;
}
