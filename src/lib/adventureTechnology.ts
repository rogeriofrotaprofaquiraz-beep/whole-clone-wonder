export type TechnologyMaterial = { name: string; amount: number };

export type AdventureTechnology = {
  id: string;
  name: string;
  period: string;
  icon: string;
  materials: TechnologyMaterial[];
  available?: string[];
  production?: string;
  unlocks: string[];
  elementSymbols?: string[];
};

const material = (name: string, amount = 1): TechnologyMaterial => ({ name, amount });
const technology = (
  id: string,
  name: string,
  period: string,
  icon: string,
  materials: TechnologyMaterial[],
  unlocks: string[],
  extra: Pick<AdventureTechnology, "available" | "production" | "elementSymbols"> = {},
): AdventureTechnology => ({ id, name, period, icon, materials, unlocks, ...extra });

/** Progressão única: cada tecnologia depende de todas as anteriores. */
export const TECHNOLOGY_TREE: AdventureTechnology[] = [
  technology("coleta-manual", "Coleta manual", "Era 0 · Sobrevivência", "🧺", [], ["Coletar", "Explorar", "Abrigar-se"], {
    available: ["Galhos", "Pedras", "Frutas", "Água", "Folhas", "Fibras vegetais"],
  }),
  technology("pedra-lascada", "Pedra lascada", "Era 0 · Sobrevivência", "🪨", [material("Pedras", 2)], ["Cortar fibras", "Cortar carne", "Produzir ferramentas básicas"], { production: "Pedra + pedra = pedra lascada" }),
  technology("corda-vegetal", "Corda vegetal", "Era 0 · Sobrevivência", "🪢", [material("Fibras vegetais", 10)], ["Lanças", "Arcos", "Armadilhas", "Construções primitivas"], { production: "Fibras = corda" }),
  technology("lanca-primitiva", "Lança primitiva", "Era 0 · Sobrevivência", "🔱", [material("Galho longo"), material("Pedra lascada"), material("Cordas", 2)], ["Caçar pequenos animais", "Defesa"]),
  technology("ponta-flecha-pedra", "Ponta de flecha de pedra", "Era 0 · Sobrevivência", "🏹", [material("Pedra lascada"), material("Sílex")], ["Flechas", "Armas de longo alcance"], { production: "Lascar pedra = ponta de flecha" }),
  technology("arco-primitivo", "Arco primitivo", "Era 0 · Sobrevivência", "🎯", [material("Galho flexível"), material("Cordas", 3), material("Ponta de flecha"), material("Galho pequeno"), material("Pena")], ["Caça média", "Defesa distante"], { production: "Madeira + corda = arco; ponta + galho + pena = munição" }),
  technology("fogueira-tecnologia", "Fogueira", "Era 0 · Sobrevivência", "🔥", [material("Madeira"), material("Sílex"), material("Galhos finos")], ["Luz", "Calor", "Cozimento"], { elementSymbols: ["C"] }),
  technology("carne-assada", "Carne assada", "Era 0 · Sobrevivência", "🍖", [material("Fogueira"), material("Carne crua")], ["Menor risco de doença", "Mais energia"]),
  technology("espeto-assar", "Espeto de assar", "Era 0 · Sobrevivência", "🍢", [material("Galho"), material("Pedra lascada")], ["Assar peixes", "Assar carnes"]),
  technology("panela-barro", "Panela de barro", "Era 0 · Sobrevivência", "🏺", [material("Argila"), material("Água"), material("Fogo")], ["Sopas", "Caldos", "Conservação"], { production: "Argila + forno rudimentar = panela", elementSymbols: ["O", "Si", "Al"] }),
  technology("abrigo-galhos", "Abrigo de galhos", "Era 0 · Sobrevivência", "⛺", [material("Galhos", 20), material("Folhas", 10), material("Cordas", 5)], ["Proteção contra chuva", "Proteção contra vento"]),
  technology("cabana-madeira", "Cabana de madeira", "Era 0 · Sobrevivência", "🛖", [material("Machado de pedra"), material("Troncos", 50), material("Cordas", 25)], ["Moradia protegida"]),
  technology("escudo-madeira", "Escudo de madeira", "Era 0 · Sobrevivência", "🛡️", [material("Madeira"), material("Couro"), material("Cordas")], ["Proteção contra animais", "Proteção contra flechas"]),
  technology("muralha-madeira", "Muralha de madeira", "Era 0 · Sobrevivência", "🪵", [material("Troncos", 100), material("Cordas", 50)], ["Aldeia protegida"]),
  technology("enxada-pedra", "Enxada de pedra", "Era 0 · Sobrevivência", "⛏️", [material("Pedra"), material("Madeira"), material("Corda")], ["Plantio"]),
  technology("irrigacao", "Sistema de irrigação", "Era 0 · Sobrevivência", "💧", [material("Argila"), material("Pedra"), material("Madeira")], ["Fazendas maiores"]),
  technology("forno-primario", "Forno primário", "Era 0 · Sobrevivência", "🧱", [material("Pedras", 50), material("Argilas", 20), material("Carvões", 10)], ["Tijolos", "Cerâmica", "Metalurgia"]),
  technology("picareta-cobre", "Picareta de cobre", "Metalurgia do cobre", "⛏️", [material("Barras de cobre", 4), material("Cabos de madeira", 2)], ["Mineração avançada"], { elementSymbols: ["Cu"] }),
  technology("ponta-flecha-cobre", "Ponta de flecha de cobre", "Metalurgia do cobre", "🏹", [material("Barra de cobre"), material("Madeira")], ["Dano 50% maior que o da ponta de pedra"], { elementSymbols: ["Cu"] }),
  technology("espada-bronze", "Espada de bronze", "Idade do Bronze", "🗡️", [material("Barras de bronze", 5), material("Couro")], ["Guerra organizada"], { elementSymbols: ["Cu", "Sn"] }),
  technology("armadura-bronze", "Armadura de bronze", "Idade do Bronze", "🛡️", [material("Barras de bronze", 30), material("Couros", 10)], ["Proteção de guerreiros"], { elementSymbols: ["Cu", "Sn"] }),
  technology("espada-ferro", "Espada de ferro", "Idade do Ferro", "⚔️", [material("Barras de ferro", 6), material("Couro")], ["Armas mais resistentes"], { elementSymbols: ["Fe"] }),
  technology("ponta-flecha-ferro", "Ponta de flecha de ferro", "Idade do Ferro", "🏹", [material("Barra de ferro")], ["Flechas mais resistentes"], { elementSymbols: ["Fe"] }),
  technology("armadura-ferro", "Armadura de ferro", "Idade do Ferro", "🛡️", [material("Barras de ferro", 40), material("Couros", 15)], ["Proteção reforçada"], { elementSymbols: ["Fe"] }),
  technology("espada-aco", "Espada de aço", "Aço", "⚔️", [material("Barras de aço", 4), material("Couros", 2)], ["Armas de maior dureza"], { elementSymbols: ["Fe", "C"] }),
  technology("armadura-aco", "Armadura de aço", "Aço", "🛡️", [material("Barras de aço", 50)], ["Proteção de alta resistência"], { elementSymbols: ["Fe", "C"] }),
  technology("roda", "Roda", "Mecânica", "🛞", [material("Madeira"), material("Bronze")], ["Carroças", "Moinhos"]),
  technology("catapulta", "Catapulta", "Mecânica", "🪨", [material("Madeira"), material("Cordas"), material("Bronze")], ["Cerco militar"]),
  technology("pilha-galvanica", "Pilha galvânica", "Era elétrica", "🔋", [material("Cobre"), material("Zinco"), material("Ácido")], ["Eletricidade"], { elementSymbols: ["Cu", "Zn"] }),
  technology("motor-eletrico", "Motor elétrico", "Era elétrica", "⚙️", [material("Cobre"), material("Ferro"), material("Ímãs")], ["Máquinas"], { elementSymbols: ["Cu", "Fe"] }),
  technology("maquina-vapor", "Máquina a vapor", "Era industrial", "🚂", [material("Ferro"), material("Carvão"), material("Água")], ["Fábricas", "Trens"], { elementSymbols: ["Fe", "C", "H", "O"] }),
  technology("quimica", "Química", "Era da química", "⚗️", [material("Experimentos"), material("Medidas"), material("Registros")], ["Purificação", "Síntese", "Novos materiais"]),
  technology("aluminio", "Alumínio", "Era do alumínio", "🔩", [material("Minério de alumínio"), material("Energia")], ["Materiais leves", "Equipamentos elétricos"], { elementSymbols: ["Al"] }),
  technology("silicio", "Silício purificado", "Era digital", "💎", [material("Areia rica em sílica"), material("Purificação")], ["Componentes eletrônicos"], { elementSymbols: ["Si"] }),
  technology("transistor", "Transistor", "Era digital", "🔌", [material("Silício purificado"), material("Alumínio"), material("Cobre")], ["Computadores"], { elementSymbols: ["Si", "Al", "Cu"] }),
  technology("computador", "Computador", "Era digital", "💻", [material("Silício"), material("Cobre"), material("Ouro"), material("Plástico"), material("Alumínio")], ["Automação", "Pesquisa"], { elementSymbols: ["Si", "Cu", "Au", "Al"] }),
  technology("reator-nuclear", "Reator nuclear", "Era nuclear", "☢️", [material("Urânio"), material("Zircônio"), material("Boro"), material("Aço especial"), material("Concreto"), material("Cabos")], ["Energia massiva"], { elementSymbols: ["U", "Zr", "B"] }),
  technology("acelerador-particulas", "Acelerador de partículas", "Era dos elementos superpesados", "⚛️", [material("Titânio"), material("Cobre"), material("Ouro"), material("Prata"), material("Supercondutores"), material("Computadores")], ["Tecnécio", "Netúnio", "Plutônio", "Amerício", "Rutherfórdio", "Dúbnio", "Seabórgio", "Bóhrio", "Hássio", "Meitnério", "Darmstádtio", "Roentgênio", "Copernício", "Nihônio", "Fleróvio", "Moscóvio", "Livermório", "Tenessino", "Oganessônio"], { elementSymbols: ["Ti", "Cu", "Au", "Ag", "Tc", "Np", "Pu", "Am", "Rf", "Db", "Sg", "Bh", "Hs", "Mt", "Ds", "Rg", "Cn", "Nh", "Fl", "Mc", "Lv", "Ts", "Og"] }),
];

export const TECHNOLOGY_PERIODS = [...new Set(TECHNOLOGY_TREE.map((item) => item.period))];
export const technologyCode = (index: number) => String(index + 1).padStart(4, "0");
export const technologyIndex = (id: string) => TECHNOLOGY_TREE.findIndex((item) => item.id === id);
export const nextTechnology = (completedIds: string[]) => TECHNOLOGY_TREE.find((item) => !completedIds.includes(item.id)) ?? null;
export const civilizationComplete = (completedIds: string[]) => TECHNOLOGY_TREE.every((item) => completedIds.includes(item.id));
export const canDevelopTechnology = (completedIds: string[], id: string) => nextTechnology(completedIds)?.id === id;
