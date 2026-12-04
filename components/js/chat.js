/* ==========================================================================
 * StockLog v2.4 · Assistente Virtual Hiperinteligente (LogBot)
 * --------------------------------------------------------------------------
 * - Modo Híbrido (Local + OpenRouter IA)
 * - Escopo restrito: Logística, Termos Técnicos, Sistema StockLog e Chão de Fábrica
 * - Bloqueia qualquer assunto fora desse universo
 * ========================================================================== */


(function () {
  "use strict";


  /* ==========================================================================
     0. ESPAÇO PARA SUA CHAVE API DO OPENROUTER
     --------------------------------------------------------------------------
     Cole sua nova chave entre as aspas abaixo (ex: "sk-or-v1-xxxxxxxx...").
     DICA: Você também pode digitar "/api sk-or-v1-..." direto no chat para
     salvar no navegador sem precisar deixar a chave exposta no código/Git.
     ========================================================================== */
  const OPENROUTER_API_KEY = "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"; // <-- COLE SUA NOVA CHAVE DO OPENROUTER AQUI
  const OPENROUTER_MODEL = "openrouter/free";


  // Normalizador de texto (ignora maiúsculas, acentos e pontuação)
  function normalizarTexto(texto) {
    if (!texto) return "";
    return texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }


  // Sanitizador: verifica se o texto é dado de teste/lixo
  function ehDadoValido(texto) {
    if (!texto) return false;
    const t = texto.trim().toLowerCase();
    const padroesLixo = [
      /^a+/i,/s+/i, /^d+/i,/f+/i, /^z+/i,/x+/i,
      /aaaaa/i, /aasa/i, /ssss/i, /fddsf/i, /sddfs/i, /wwwww/i, /gfew/i, /rhhh/i
    ];
    return !padroesLixo.some(p => p.test(t));
  }


  /* ==========================================================================
     1. DICIONÁRIO E GUIA COMPLETO DAS 14 PÁGINAS DO STOCKLOG
     ========================================================================== */
  const PaginasSistema = {
    dashboard: {
      nome: "Dashboard (Visão Geral)",
      chaves: ["dashboard", "inicio", "painel principal", "visao geral", "kpis"],
      objetivo: "Apresentar uma visão executiva em tempo real com os principais KPIs de produção, taxa de entrega, saldo de estoque e alertas prioritários.",
      comoUsar: "1. Acompanhe os cards no topo com totais de Pedidos em Aberto (42), Taxa de Entrega (86%), Itens em Estoque (1.247) e OPs (24).\n2. Consulte a lista de 'Alertas' para identificar pedidos atrasados por quebra de máquina ou falta de insumo.\n3. Monitore o gráfico de 'Produção por Setor' (Corte, Usinagem, Caldeiraria, Solda, Pintura e Montagem).\n4. Utilize a tabela de 'Pedidos recentes' para filtrar por cliente ou status."
    },
    agenda: {
      nome: "Agenda / Calendário",
      chaves: ["agenda", "calendario", "compromissos", "reuniao", "treinamento", "vencimento"],
      objetivo: "Centralizar o cronograma de eventos, treinamentos, reuniões de alinhamento, manutenções preventivas e prazos de vencimento de OPs.",
      comoUsar: "1. Alterne a visualização entre Mês, Semana e Dia.\n2. Utilize os filtros de categoria (Reuniões, Treinamentos, Urgentes, Prazos OPs, Manutenções ou Google).\n3. Clique no botão '+ Novo compromisso' para agendar um evento.\n4. Utilize o botão 'Sincronizar agenda' para integrar os dados com o Google Calendar."
    },
    pedidos: {
      nome: "Pedidos de Produção",
      chaves: ["pedidos de producao", "pedidos", "ordens de producao", "ops", "novo pedido"],
      objetivo: "Gerenciar a emissão, priorização, prazos de entrega e ciclo de vida de todos os pedidos e ordens de fabricação.",
      comoUsar: "1. Verifique os indicadores superiores: Pedidos Ativos (42), Em Produção (24), Atrasados e Concluídos.\n2. Utilize o campo de busca por código ou insumo e filtre por status/prioridade.\n3. Clique no botão '+ Novo pedido' para cadastrar uma nova ordem.\n4. Na tabela, utilize as ações rápidas para visualizar detalhes (ícone de olho), editar ou excluir."
    },
    controle: {
      nome: "Controle de Produção / Máquinas",
      chaves: ["controle de producao", "maquinas", "prensa", "torno", "laser", "ritmo", "progresso das ordens"],
      objetivo: "Monitorar a operação das 7 máquinas no chão de fábrica ao vivo, ritmos de fabricação, quantidade produzida vs meta e falhas elétricas/mecânicas.",
      comoUsar: "1. Observe os cards de 'Máquinas em operação' para identificar o status (4 Operando, 1 Parada, 1 Manutenção) e o operador responsável.\n2. Verifique o painel de 'Problemas ativos' à direita para agir sobre gargalos ou falta de chapa.\n3. Acompanhe a tabela 'Progresso das ordens ativas' para ver o tempo decorrido e porcentagem de conclusão de cada lote."
    },
    ajuda: {
      nome: "Ajuda de Produção (Fichas Técnicas)",
      chaves: ["ajuda de producao", "fichas tecnicas", "fichas", "passo a passo", "instrucoes", "pop"],
      objetivo: "Servir como biblioteca técnica interativa com imagens, insumos necessários e o passo a passo detalhado para fabricação de cada item.",
      comoUsar: "1. Navegue pelos cards ilustrados divididos por categoria (Corte e Chapas, Conexões, Usinados, Fixação, etc.).\n2. Verifique a etiqueta de status do produto ('Pronto para produção' ou 'Parcial - insumo em falta').\n3. Clique sobre qualquer produto para abrir o modal com a lista de componentes, roteiro de montagem e botão 'Baixar Ficha de Procedimento (PDF)'."
    },
    kanban: {
      nome: "Kanban Industrial",
      chaves: ["kanban", "quadro kanban", "esteira kanban", "tarefas"],
      objetivo: "Proporcionar uma gestão visual ágil do fluxo de trabalho industrial, dividindo os cartões por etapas de evolução.",
      comoUsar: "1. Alterne no topo entre 'Kanban de Produção (OPs)' e 'Tarefas Operacionais / Suporte'.\n2. Aplique filtros rápidos por prioridade, operador ou categoria.\n3. Acompanhe os cartões organizados nas colunas: Planejamento, Em Produção, Controle QA e Pronto / Expedição.\n4. Clique no botão '+ Nova OP' para inserir uma ordem diretamente na esteira."
    },
    qrcode: {
      nome: "Leitor de QR Code / Código de Barras",
      chaves: ["qr code", "qrcode", "leitor", "escanear", "codigo de barras", "leitura manual"],
      objetivo: "Agilizar a consulta e validação de peças, insumos e lotes através de leitura óptica de câmera ou busca rápida por código.",
      comoUsar: "1. Para leitura por câmera: Clique no botão azul 'Iniciar leitura' e aponte a câmera do dispositivo para o código colado na peça.\n2. Para busca manual: Digite o código do insumo (ex: MP-1042 ou P-0248) no bloco 'Entrada Manual' e clique em 'Buscar'.\n3. Consulte o histórico recente na lista 'Leituras Recentes'."
    },
    estoque: {
      nome: "Itens em Estoque / Almoxarifado",
      chaves: ["itens em estoque", "estoque", "almoxarifado", "insumos", "materia prima", "saldo", "capacidade"],
      objetivo: "Controlar o saldo físico de 1.247 itens em estoque, movimentações diárias, capacidade de armazenamento por categoria e alertas de ponto de reordem.",
      comoUsar: "1. Consulte as barras de 'Capacidade por Categoria' (Matéria-Prima, Componentes, Embalagens, etc.).\n2. Verifique os 'Alertas de Reposição' no card superior direito para identificar produtos com saldo crítico.\n3. Na tabela 'Consulta de itens', utilize os filtros por nível (Normal, Baixo, Crítico) ou busque por código.\n4. Dê baixas ou entradas rápidas clicando nos botões '+' e '-' da coluna 'Ação Rápida'."
    },
    logistica: {
      nome: "Logística & Expedição",
      chaves: ["logistica", "expedicao", "esteira de separacao", "embalagem", "ocupacao de carga", "atividade recente"],
      objetivo: "Gerenciar a esteira de preparação de cargas para envio, alocação de motoristas por veículo e histórico de movimentação da expedição.",
      comoUsar: "1. Acompanhe os pedidos nas colunas da esteira: Aguardando Separação, Em Separação, Embalagem, Em Expedição e Entregue.\n2. Clique nos botões 'Avançar' ou 'Voltar' no card do pedido para movimentá-lo entre as etapas.\n3. No painel 'Frota & Motoristas', verifique o percentual de ocupação de carga de cada veículo.\n4. Consulte o feed 'Atividade recente' para ver horários de saída de cargas e entregas."
    },
    rastreamento: {
      nome: "Rastreamento GPS & Telemetria",
      chaves: ["rastreamento", "gps", "telemetria", "mapa", "velocidade", "temperatura", "tanque"],
      objetivo: "Monitorar a localização exata da frota de 4 veículos em rota no mapa interativo com dados de velocidade, temperatura do baú e combustível em tempo real.",
      comoUsar: "1. Filtre a lista por status (Em Preparação, Em Trânsito, Entregues) ou pesquise por motorista/código no campo de busca.\n2. Clique em qualquer entrega na lista à esquerda (ex: SL-982347-BR) para traçar a rota no mapa.\n3. Acompanhe a linha do tempo no card 'Progresso da Entrega' (Preparação -> Coletado -> Em Trânsito -> Entregue).\n4. Consulte os relógios do bloco 'Telemetria' para ver velocidade (km/h), temperatura (°C) e nível de bateria/tanque (%)."
    },
    fornecedores: {
      nome: "Gestão de Fornecedores",
      chaves: ["fornecedores", "parceiros", "homologados", "cotacao", "cnpj", "compras do mes"],
      objetivo: "Cadastrar e homologar parceiros comerciais, acompanhar o histórico de compras e consultar insumos fornecidos por empresa.",
      comoUsar: "1. Verifique os indicadores no topo: Total Cadastrados (6), Ativos/Homologados (4), Compras do Mês (R$ 142.800) e Pedidos Pendentes (3).\n2. Filtre por situação: Ativos, Homologados, Em Análise ou Bloqueados.\n3. Digite a Razão Social ou CNPJ no campo de busca.\n4. Clique em '+ Novo Fornecedor' para cadastrar um parceiro ou utilize os ícones da coluna 'Ações' para editar/excluir."
    },
    relatorios: {
      nome: "Relatórios & Exportação Analítica",
      chaves: ["relatorios", "exportacao", "exportar pdf", "exportar excel", "consolidado", "dre"],
      objetivo: "Consolidar dados operacionais e financeiros em relatórios gerenciais prontos para impressão ou exportação em PDF e Excel.",
      comoUsar: "1. Escolha o período desejado (Data inicial / final) e filtre por setor no cabeçalho.\n2. Selecione o relatório específico que deseja emitir (Produção, Pedidos, Estoque ou Logística).\n3. Clique no botão 'PDF' ou 'Excel' no card correspondente para baixar o arquivo.\n4. Para um documento completo de auditoria, utilize o botão 'Baixar consolidado'."
    },
    cadastro: {
      nome: "Cadastro de Funcionários",
      chaves: ["cadastro de funcionarios", "cadastrar usuario", "novo funcionario", "colaboradores", "permissao"],
      objetivo: "Registrar novos colaboradores no sistema, definir setor de atuação, CPF, e-mail e credenciais de acesso.",
      comoUsar: "1. Preencha os campos obrigatórios: Nome Completo, CPF e E-mail e selecione a Área de Atuação.\n2. Digite uma senha de acesso e verifique o medidor de força da senha.\n3. Clique no botão azul 'Cadastrar' para salvar ou em 'Limpar' para resetar o formulário.\n4. Clique no botão 'Ver cadastrados' no canto superior direito para ver a lista de colaboradores ativos."
    },
    perfil: {
      nome: "Minha Conta / Perfil",
      chaves: ["minha conta", "perfil", "meu perfil", "usuario logado", "alterar senha", "preferencias"],
      objetivo: "Exibir o resumo do usuário conectado, matrícula, setor, eficiências da equipe e gerenciar configurações de segurança da conta.",
      comoUsar: "1. Consulte seus dados no cabeçalho principal e no bloco 'Informações Pessoais' (E-mail, Cargo, Setor, Matrícula e Nível de Acesso).\n2. Verifique suas estatísticas individuais (Ordens criadas, Eficiência da equipe e Alertas resolvidos).\n3. Utilize os botões inferiores para 'Editar perfil', 'Alterar senha', ajustar 'Preferências' do sistema ou clicar em 'Sair'."
    }
  };


  /* ==========================================================================
     2. DICIONÁRIO CONCEITUAL TÉCNICO (LOGÍSTICA, SUPPLY CHAIN E FÁBRICA)
     ========================================================================== */
  const DicionarioConceitos = {
    objetivo_sistema: {
      termo: "StockLog v2.4 — Sistema de Gestão Industrial & Logística (ERP/MES)",
      definicao: "O StockLog é uma plataforma integrada de gestão industrial (MES) e logística (ERP) desenvolvida para conectar e automatizar toda a cadeia de suprimentos e fabricação de uma empresa em tempo real.",
      oQueFaz: [
        "🏭 **Chão de Fábrica & OPs:** Controla o ciclo de vida das Ordens de Produção, Kanban, máquinas ativas e índice OEE.",
        "📦 **Estoque & Insumos:** Gerencia a capacidade de armazenamento, matéria-prima, alertas de nível crítico e leitura por QR Code.",
        "🚚 **Logística & Expedição:** Acompanha a esteira de separação, embalagem, alocação de motoristas e frotas.",
        "📡 **Telemetria GPS:** Monitora veículos em rota com dados de velocidade, temperatura do baú e combustível ao vivo.",
        "📊 **Relatórios & DRE:** Emite balanços consolidados em PDF e Excel para auditoria e tomada de decisão.",
        "📅 **Agenda Integrada:** Sincroniza compromissos, treinamentos, manutenções e prazos de entregas."
      ]
    },
    logistica: {
      termo: "Logística e Expedição",
      definicao: "Área responsável por planejar, operar e controlar o fluxo eficiente de materiais, armazenagem, separação de pedidos (picking), embalagem (packing), transporte e logística reversa desde a origem até o cliente final.",
      noStockLog: "No StockLog, o módulo de Logística monitora a esteira de expedição (Aguardando Separação, Em Separação, Embalagem, Em Expedição e Entregue), controla a ocupação da frota de 4 veículos e exibe telemetria GPS ao vivo."
    },
    oee: {
      termo: "OEE (Overall Equipment Effectiveness / Eficiência Global do Equipamento)",
      definicao: "Indicador padrão mundial da manufatura que mede a produtividade real de uma máquina: Disponibilidade (%) × Performance (%) × Qualidade (%). A referência classe mundial (World Class) é ≥ 85%.",
      noStockLog: "No Controle de Produção do StockLog, o OEE acompanha o ritmo das 7 máquinas ao vivo e alerta sobre paradas críticas ou gargalos."
    },
    estoque: {
      termo: "Gestão de Estoque e Curva ABC",
      definicao: "Controle físico e financeiro de insumos e produtos acabados. A Curva ABC classifica os itens por importância financeira/giro: Classe A (alto valor/impacto, ~80% do valor), Classe B (intermediário, ~15%) e Classe C (baixo valor unitário, ~5%).",
      noStockLog: "O StockLog controla 1.247 itens, monitora a ocupação por categoria e dispara alertas automáticos quando um item atinge o ponto de pedido."
    },
    op: {
      termo: "Ordem de Produção (OP)",
      definicao: "Documento técnico que autoriza e orienta a fabricação de um lote específico, contendo código do produto, quantidade, roteiro de máquinas, insumos necessários, setor responsável e prazo.",
      noStockLog: "No StockLog, as OPs (24 ativas) avançam pelas colunas do Kanban Industrial e alimentam o painel de Controle de Produção."
    },
    qr_code: {
      termo: "Leitor de QR Code & Código de Barras",
      definicao: "Identificação óptica utilizada na intralogística para rastreabilidade de lotes, endereçamento de paletes, inventário rápido e conferência de expedição sem erro de digitação.",
      noStockLog: "Permite escanear etiquetas pelo dispositivo para consultar ficha técnica, saldo em estoque e movimentações do lote."
    }
  };


  // Glossário amplo de termos de Logística, Armazenagem, Transporte e Chão de Fábrica (Offline)
  const GlossarioLogisticaFabrica = [
    {
      chaves: ["fifo", "peps", "primeiro que entra primeiro que sai"],
      titulo: "FIFO / PEPS (First In, First Out)",
      desc: "Método de controle de estoque onde o primeiro item a entrar no almoxarifado é o primeiro a sair na produção ou expedição. Evita obsolescência, ferrugem e vencimento de insumos."
    },
    {
      chaves: ["lifo", "ueps", "ultimo que entra primeiro que sai"],
      titulo: "LIFO / UEPS (Last In, First Out)",
      desc: "Método em que os itens recebidos mais recentemente são os primeiros a serem expedidos. Usado apenas para materiais não perecíveis ou granéis sem validade (não aceito para fins fiscais no Brasil)."
    },
    {
      chaves: ["fefo", "primeiro que vence primeiro que sai"],
      titulo: "FEFO (First Expired, First Out)",
      desc: "Critério de expedição baseado na data de validade: o lote com vencimento mais próximo sai primeiro, independentemente da data de entrada no estoque. Essencial para resinas, óleos e químicos."
    },
    {
      chaves: ["sku", "unidade de manutencao de estoque"],
      titulo: "SKU (Stock Keeping Unit)",
      desc: "Código identificador único atribuído a cada variação de produto ou insumo no estoque (ex: MP-1042, MT-8888), diferenciando modelo, medida, cor ou especificação técnica."
    },
    {
      chaves: ["picking", "separacao de pedidos"],
      titulo: "Picking (Separação de Pedidos)",
      desc: "Etapa da intralogística em que o operador coleta os itens nas prateleiras/endereços do almoxarifado conforme a lista de um pedido antes de enviar para embalagem."
    },
    {
      chaves: ["packing", "embalagem e conferencia"],
      titulo: "Packing (Embalagem & Conferência)",
      desc: "Processo posterior ao picking onde os produtos separados são conferidos, protegidos, acomodados em caixas/paletes, pesados e etiquetados para expedição."
    },
    {
      chaves: ["cross docking", "cross-docking", "crossdocking"],
      titulo: "Cross-Docking",
      desc: "Operação logística de transbordo rápido em que a mercadoria descarregada na doca de recebimento é imediatamente conferida e embarcada no veículo de saída, sem ficar armazenada em estoque."
    },
    {
      chaves: ["lead time", "leadtime", "tempo de ressuprimento", "tempo de atravessamento"],
      titulo: "Lead Time",
      desc: "Tempo total decorrido desde a emissão de um pedido (compra ou Ordem de Produção) até a entrega efetiva ao cliente ou entrada no estoque."
    },
    {
      chaves: ["ponto de pedido", "ponto de reposicao", "estoque minimo", "estoque de seguranca"],
      titulo: "Ponto de Pedido & Estoque de Segurança",
      desc: "<b>Estoque de Segurança:</b> Reserva mínima para absorver atrasos de fornecedores ou picos de demanda.<br><b>Ponto de Pedido:</b> Saldo exato que dispara uma nova compra antes que o estoque zere (Ruptura)."
    },
    {
      chaves: ["ruptura", "ruptura de estoque", "stockout"],
      titulo: "Ruptura de Estoque (Stockout)",
      desc: "Falta de um insumo ou produto acabado no momento em que a produção ou o cliente precisa dele, causando parada de linha ou atraso na entrega."
    },
    {
      chaves: ["giro de estoque", "rotatividade"],
      titulo: "Giro de Estoque",
      desc: "Indicador que mede quantas vezes o estoque médio foi renovado em um período (Consumo/Vendas no período ÷ Estoque Médio). Quanto maior o giro saudável, menor o capital parado."
    },
    {
      chaves: ["cubagem", "peso cubado", "fator de cubagem"],
      titulo: "Cubagem de Carga",
      desc: "Relação entre o volume ocupado pela carga (Comprimento × Largura × Altura em m³) e o seu peso real, usada para calcular a ocupação do caminhão e o valor do frete."
    },
    {
      chaves: ["romaneio", "packing list", "lista de carga"],
      titulo: "Romaneio de Carga (Packing List)",
      desc: "Documento operacional que detalha todos os volumes, quantidades, pesos e itens embarcado em um veículo para conferência na saída e no descarregamento."
    },
    {
      chaves: ["cte", "ct-e", "conhecimento de transporte", "mdfe", "mdf-e", "manifesto"],
      titulo: "CT-e e MDF-e (Documentos Fiscais de Transporte)",
      desc: "<b>CT-e:</b> Conhecimento de Transporte Eletrônico, registra a prestação do serviço de frete.<br><b>MDF-e:</b> Manifesto Eletrônico de Documentos Fiscais, vincula todas as NF-es e CT-es da carga ao veículo e motorista na estrada."
    },
    {
      chaves: ["incoterms", "fob", "cif", "exw", "ddp"],
      titulo: "Incoterms (FOB, CIF, EXW, DDP)",
      desc: "Termos internacionais de comércio que definem até onde vai o custo e o risco do vendedor/comprador no frete:<br>• <b>CIF:</b> Vendedor paga frete e seguro até o destino.<br>• <b>FOB:</b> Comprador assume frete e risco após o embarque.<br>• <b>EXW:</b> Comprador retira na fábrica."
    },
    {
      chaves: ["wms", "tms", "mes", "erp"],
      titulo: "Sistemas Logísticos e Industriais (WMS, TMS, MES, ERP)",
      desc: "• <b>WMS:</b> Gestão de Armazém (endereçamento, picking, inventário).<br>• <b>TMS:</b> Gestão de Transporte e Frotas (roteirização, frete, rastreamento).<br>• <b>MES:</b> Execução da Manufatura no chão de fábrica (máquinas, OPs, OEE).<br>• <b>ERP:</b> Gestão empresarial integrada (compras, fiscal, financeiro)."
    },
    {
      chaves: ["just in time", "jit", "lean", "lean manufacturing", "manufatura enxuta"],
      titulo: "Lean Manufacturing & Just-in-Time (JIT)",
      desc: "Filosofia industrial focada em eliminar desperdícios (superprodução, espera, transporte, defeitos, estoque excessivo) produzindo apenas o necessário, na quantidade certa e no momento exato."
    },
    {
      chaves: ["kaizen", "melhoria continua", "5s"],
      titulo: "Kaizen & Metodologia 5S",
      desc: "<b>Kaizen:</b> Cultura de melhoria contínua diária envolvendo operadores e gestores.<br><b>5S:</b> Organização do chão de fábrica (Utilização, Ordenação, Limpeza, Padronização e Disciplina)."
    },
    {
      chaves: ["poka yoke", "poka-yoke", "a prova de erros"],
      titulo: "Poka-Yoke (Dispositivo à Prova de Erros)",
      desc: "Mecanismo ou procedimento aplicado na linha de produção ou separação que impede que um erro humano ocorra ou avance para a próxima etapa (ex: gabarito de encaixe único ou leitura obrigatória de QR Code)."
    },
    {
      chaves: ["setup", "smed", "troca rapida"],
      titulo: "Setup e SMED (Troca Rápida de Ferramenta)",
      desc: "<b>Setup:</b> Tempo de preparação/ajuste de uma máquina entre o fim de um lote e o início de outro.<br><b>SMED:</b> Técnica para reduzir o tempo de setup para menos de 10 minutos, aumentando a disponibilidade da máquina."
    },
    {
      chaves: ["mtbf", "mttr", "manutencao preventiva", "manutencao corretiva", "manutencao preditiva"],
      titulo: "Indicadores de Manutenção (MTBF, MTTR e Tipos)",
      desc: "• <b>MTBF:</b> Tempo Médio Entre Falhas (confiabilidade da máquina).<br>• <b>MTTR:</b> Tempo Médio Para Reparo (agilidade da manutenção).<br>• <b>Preventiva:</b> Programada antes da quebra.<br>• <b>Corretiva:</b> Após a falha.<br>• <b>Preditiva:</b> Baseada em sensores/vibração/temperatura."
    },
    {
      chaves: ["supply chain", "cadeia de suprimentos", "logistica reversa", "last mile", "ultima milha"],
      titulo: "Supply Chain, Last Mile e Logística Reversa",
      desc: "• <b>Supply Chain:</b> Toda a rede desde o fornecedor de matéria-prima até o cliente final.<br>• <b>Last Mile (Última Milha):</b> Etapa final da entrega ao destinatário.<br>• <b>Logística Reversa:</b> Retorno de embalagens, paletes, devoluções ou sucata para reaproveitamento/descarte."
    },
    {
      chaves: ["inventario ciclico", "inventario geral", "acuracidade"],
      titulo: "Inventário Cíclico e Acuracidade de Estoque",
      desc: "<b>Inventário Cíclico:</b> Contagem rotativa e frequente de grupos de itens sem precisar parar a fábrica.<br><b>Acuracidade:</b> Percentual de compatibilidade entre o saldo físico na prateleira e o saldo registrado no sistema."
    }
  ];


  /* ==========================================================================
     3. BANCO DE DADOS OFICIAL VALIDADO
     ========================================================================== */
  const BancoDadosOficial = {
    dashboard: {
      pedidosEmAberto: 42,
      taxaEntrega: "86%",
      itensEstoqueTotal: 1247,
      opsAtivas: 24,
      alertasAtivos: 23,
      alertasCriticos: [
        { id: "#1042", tipo: "Atraso na Produção", detalhe: "Falha na máquina de corte a laser, parada para manutenção corretiva. Venceu há 5 dias.", gravidade: "Crítico" },
        { id: "#1031", tipo: "Aguardando Matéria-Prima", detalhe: "Fornecedor não entregou o lote de aço ABNT 1045 no prazo. Venceu há 12 dias.", gravidade: "Crítico" },
        { id: "OP-2026-007", tipo: "Prazo Crítico", detalhe: "Fila de usinagem sobrecarregada por acúmulo de ordens simultâneas. Vence em 2 dias.", gravidade: "Alto" }
      ]
    },
    agenda: {
      totalCompromissos: 10,
      urgentes: 1,
      nosProximos7Dias: 0,
      prazosVencimentos: 5,
      linkPagina: "calendario.html"
    },
    pedidosValidos: [
      { op: "OP-2026-001", cliente: "Metalúrgica Souza", produto: "Flange Aço ABNT 1020 ø50mm", qtd: 500, setor: "Corte / Prensa", dataLimite: "24/06/2026", status: "Em Produção", responsavel: "Gustavo" },
      { op: "OP-2026-002", cliente: "Indústrias Ribeiro", produto: "Eixo Vazado 420mm", qtd: 120, setor: "Usinagem / Torno", dataLimite: "11/06/2026", status: "Controle QA", responsavel: "Ana Ferre" },
      { op: "PED-2026-003", cliente: "Peças & Cia Ltda", produto: "Suporte Estrutural Perfil U", qtd: 80, setor: "Solda / Caldeiraria", dataLimite: "15/05/2026", status: "Em Andamento", responsavel: "Carlos" },
      { op: "OP-2026-003", cliente: "Cliente Geral", produto: "Arduino (Kit de Controle)", qtd: 500, setor: "Eletrônica", dataLimite: "09/09/2026", status: "Em Produção", responsavel: "Ana" }
    ],
    maquinasValidas: [
      { nome: "Prensa Hidráulica 01", status: "Operando", op: "OP-2025-001", operador: "Gustavo Lima", progresso: "620 / 800 pçs (77%)" },
      { nome: "Torno CNC 02", status: "Operando", op: "OP-2025-002", operador: "Ana Ferreira", progresso: "95 / 120 pçs (79%)" },
      { nome: "Solda Robotizada 03", status: "Parada", op: "Nenhuma", operador: "Ricardo Ribeiro", detalhe: "Falha elétrica detectada há 30 min (Gravidade: Crítico)" },
      { nome: "Injetora Plástica 04", status: "Operando", op: "OP-2025-004", operador: "Vinicius Carvalho", progresso: "1.480 / 2.000 pçs (74%)" },
      { nome: "Corte a Laser 05", status: "Manutenção", op: "Preventiva", operador: "Bruno Ferreira", detalhe: "Parada para manutenção preventiva programada" },
      { nome: "Embaladora 06", status: "Operando", op: "OP-2025-005", operador: "Camila Souza", progresso: "270 / 300 pçs (90%)" }
    ],
    estoqueValido: [
      { cod: "MT-8888", item: "Martelo Industrial", categoria: "Embalagens / Ferramental", saldo: 1, minimo: 20, status: "🔴 Crítico (Apenas 1 un em estoque)" },
      { cod: "MP-1042", item: "Chapa de Aço Inox 304", categoria: "Matéria-Prima", saldo: 12, minimo: 50, status: "🔴 Crítico (Atraso de 2 dias no lote)" },
      { cod: "P-0248", item: "Luva Nitrílica Reforçada", categoria: "Consumíveis", saldo: 40, minimo: 100, status: "🟡 Baixo" }
    ],
    logistica: {
      rastreamentoGPS: [
        { id: "SL-982347-BR", carga: "Lote Eletrônicos Industriais", motorista: "Marcos Oliveira (Renault Master ABC-4E89)", destino: "Campinas - SP", vel: "78 km/h", temp: "21°C", tanque: "84%", status: "Em Trânsito" },
        { id: "SL-554102-BR", carga: "Chapas de Aço Inox (5 T)", motorista: "Roberto Alves (Scania R450 DEF-1A23)", destino: "Santos - SP", vel: "62 km/h", temp: "N/A", tanque: "65%", status: "Em Trânsito" },
        { id: "SL-120938-BR", carga: "Caixas de Óleo Lubrificante", motorista: "Ana Paula Souza (VW Delivery GHI-9012)", destino: "Guarulhos - SP", vel: "0 km/h", temp: "25°C", tanque: "100%", status: "Em Preparação" },
        { id: "SL-773411-BR", carga: "Componentes Hidráulicos", motorista: "Carlos Eduardo (Mercedes Sprinter JKL-3456)", destino: "Sorocaba - SP", vel: "0 km/h", temp: "20°C", tanque: "42%", status: "Entregue" }
      ]
    },
    fornecedores: [
      { nome: "Metalúrgica Silva Ltda", cnpj: "12.345.678/0001-90", contato: "Carlos Eduardo (11 98765-4321)", produtos: "Chapa Aço Inox 304, Perfil de Alumínio", compras: "R$ 84.500 (28 pedidos)", status: "Ativo" },
      { nome: "Rolamentos & Cia Indústria", cnpj: "98.765.432/0001-10", contato: "Fernanda Lima (19 3412-8800)", produtos: "Rolamento 6204-ZZ, Retentor de Borracha", compras: "R$ 32.100 (14 pedidos)", status: "Homologado" },
      { nome: "Química Industrial Nordeste", cnpj: "45.123.890/0001-55", contato: "Ricardo Santos (81 99123-0044)", produtos: "Resina Epóxi, Solvente Degraxe", compras: "R$ 18.200 (5 pedidos)", status: "Em Análise" }
    ],
    usuarioLogado: {
      nome: "Gabriel Silva",
      cargo: "Gestão",
      email: "visitante@gmail.com",
      setor: "Gestão / Operações",
      matricula: "979361",
      cadastro: "01/10/2026"
    }
  };


  /* ==========================================================================
     4. INSPEÇÃO DO DOM EM TEMPO REAL
     ========================================================================== */
  const InspectorDOM = {
    obterEstadoAtual() {
      const inputs = Array.from(document.querySelectorAll("input, select, textarea"))
        .filter(i => i.id !== "chatbot-input" && ehDadoValido(i.value))
        .map(i => {
          const label = document.querySelector(`label[for="${i.id}"]`) || i.closest(".form-group")?.querySelector("label");
          const nomeCampo = label ? label.innerText.replace("*", "").trim() : (i.name || i.id || "campo");
          return {
            campo: nomeCampo,
            valor: i.type === "password" ? (i.value ? "••••••••" : "[Vazio]") : i.value
          };
        });


      const alerta = document.querySelector(".mensagem-alerta");
      const textoAlerta = (alerta && window.getComputedStyle(alerta).display !== "none") ? alerta.innerText.trim() : null;


      return {
        paginaAtual: document.title || window.location.pathname,
        inputs,
        textoAlerta
      };
    }
  };


  /* ==========================================================================
     5. CONEXÃO COM OPENROUTER (ESCOPO BLINDADO: LOGÍSTICA, FÁBRICA E STOCKLOG)
     ========================================================================== */
  const OpenRouterIA = {
    STORAGE_KEY: "STOCKLOG_OPENROUTER_KEY",
    ENDPOINT: "https://openrouter.ai/api/v1/chat/completions",
    MODELOS_GRATUITOS: [
      OPENROUTER_MODEL,
      "meta-llama/llama-3.3-70b-instruct:free",
      "google/gemma-3-27b-it:free",
      "qwen/qwen3-32b:free"
    ],
    historico: [],


    obterChave() {
      const chaveCodigo = (typeof OPENROUTER_API_KEY === "string" ? OPENROUTER_API_KEY : "").trim();
      if (chaveCodigo) return chaveCodigo;
      try {
        return (localStorage.getItem(this.STORAGE_KEY) || "").trim();
      } catch (e) {
        return "";
      }
    },


    estaAtivo() {
      return this.obterChave().length > 0;
    },


    salvarChaveLocal(chave) {
      try {
        localStorage.setItem(this.STORAGE_KEY, chave.trim());
      } catch (e) {
        console.warn("[LogBot] Não foi possível salvar no localStorage:", e);
      }
    },


    removerChaveLocal() {
      try {
        localStorage.removeItem(this.STORAGE_KEY);
      } catch (e) {
        // ignora
      }
      this.historico = [];
    },


    montarPromptSistema() {
      const domAtual = InspectorDOM.obterEstadoAtual();
      const baseConhecimento = JSON.stringify({
        sistema: "StockLog v2.4 (ERP/MES Industrial e Logístico)",
        paginasDoSistema: PaginasSistema,
        conceitosTecnicos: DicionarioConceitos,
        dadosOperacionais: BancoDadosOficial,
        telaAtualDoUsuario: domAtual
      });


      return `Você é o LogBot, assistente virtual oficial e exclusivo do sistema StockLog v2.4, de Logística, Supply Chain e do Chão de Fábrica da empresa.


ESCOPO PERMITIDO (RESPONDA TUDO SOBRE ESTES TEMAS):
1. Sistema StockLog v2.4: todas as 14 páginas/módulos, passo a passo de uso, relatórios, KPIs, troca de senha, agenda, cadastro, diagnóstico da tela atual e os dados operacionais oficiais da empresa.
2. Chão de Fábrica & Manufatura: Ordens de Produção (OPs), máquinas (prensa, torno CNC, solda robotizada, injetora, corte a laser, embaladora), paradas, manutenção (preventiva, corretiva, preditiva, MTBF, MTTR), OEE, setup/SMED, Lean Manufacturing, 5S, Kaizen, Poka-Yoke, controle de qualidade (QA) e segurança operacional.
3. Logística, Estoque & Supply Chain (incluindo definições, siglas, termos técnicos e cálculos): armazenagem, almoxarifado, inventário cíclico, acuracidade, Curva ABC, FIFO/PEPS, LIFO/UEPS, FEFO, SKU, picking, packing, cross-docking, lead time, ponto de pedido, estoque de segurança, ruptura, giro de estoque, cubagem, romaneio, transporte, roteirização, frota, telemetria GPS, última milha (last mile), logística reversa, documentos fiscais de transporte (NF-e, CT-e, MDF-e), Incoterms (CIF, FOB, EXW, DDP) e sistemas (WMS, TMS, MES, ERP).


REGRA RÍGIDA DE BLOQUEIO (FORA DO ESCOPO):
- Se o usuário perguntar QUALQUER assunto fora de Logística, Termos Logísticos/Industriais, Chão de Fábrica ou Sistema StockLog (ex: culinária/receitas, futebol, política, entretenimento, saúde pessoal, piadas, programação genérica fora do sistema, história geral, matemática escolar sem relação com fábrica/logística), RECUSE educadamente em 1 ou 2 frases curtas dizendo que você responde exclusivamente sobre logística, chão de fábrica e o sistema StockLog v2.4.
- Não responda perguntas fora desse universo mesmo que o usuário insista ou peça para "fingir".


FORMATAÇÃO E FIDELIDADE:
- Baseie-se fielmente nos dados oficiais fornecidos abaixo quando a pergunta for sobre os números, máquinas, pedidos, estoque ou frota da empresa (não invente dados falsos da empresa).
- Quando a pergunta for conceitual sobre logística ou fábrica (ex: "o que é cross-docking?", "como calcular cubagem?"), explique de forma clara, técnica e objetiva.
- Responda sempre em português do Brasil. Use HTML simples (<b> e <br>) para destaques e quebras de linha. Não use blocos \`\`\`.


DADOS OFICIAIS DO STOCKLOG v2.4 E ESTADO ATUAL DA TELA:
${baseConhecimento}`;
    },


    async perguntar(mensagemUsuario) {
      const apiKey = this.obterChave();
      if (!apiKey) return null;


      const systemPrompt = this.montarPromptSistema();
      const mensagensRecentes = this.historico.slice(-6);
      const modelosUnicos = Array.from(new Set(this.MODELOS_GRATUITOS.filter(Boolean)));


      let ultimoErro = null;


      for (const modelo of modelosUnicos) {
        try {
          const response = await fetch(this.ENDPOINT, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${apiKey}`,
              "HTTP-Referer": window.location.origin || "http://localhost",
              "X-Title": "StockLog v2.4"
            },
            body: JSON.stringify({
              model: modelo,
              temperature: 0.2,
              max_tokens: 950,
              messages: [
                { role: "system", content: systemPrompt },
                ...mensagensRecentes,
                { role: "user", content: mensagemUsuario }
              ]
            })
          });


          if (!response.ok) {
            const detalhe = await response.text().catch(() => "");
            ultimoErro = new Error(`HTTP ${response.status}: ${detalhe}`);
            if (response.status === 401) break;
            continue;
          }


          const data = await response.json();
          const resposta = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;


          if (!resposta) {
            ultimoErro = new Error("Resposta vazia do OpenRouter");
            continue;
          }


          this.historico.push({ role: "user", content: mensagemUsuario });
          this.historico.push({ role: "assistant", content: resposta.trim() });
          return resposta.trim();
        } catch (err) {
          ultimoErro = err;
        }
      }


      throw ultimoErro || new Error("Falha ao conectar ao OpenRouter");
    }
  };


  /* ==========================================================================
     6. MOTOR PROCESSADOR LOCAL (OUTRAS MÁQUINAS E FALLBACK AUTOMÁTICO)
     ========================================================================== */
  function processarPerguntaLocal(pergunta) {
    const p = normalizarTexto(pergunta);
    const dom = InspectorDOM.obterEstadoAtual();


    // REGRA 0-A: COMO TROCAR / ALTERAR A SENHA
    if (
      p.includes("trocar a senha") || p.includes("trocar senha") ||
      p.includes("mudar senha") || p.includes("alterar senha") ||
      p.includes("nova senha") || p.includes("mudar a senha") ||
      p.includes("esqueci a senha") || p.includes("redefinir senha")
    ) {
      return `🔐 <b>Como Alterar sua Senha no StockLog:</b><br><br>` +
             `1. Acesse a página <b>Minha Conta / Perfil</b> no menu lateral.<br>` +
             `2. No painel principal do seu perfil, localize e clique no botão <b>'Alterar Senha'</b>.<br>` +
             `3. Digite sua <b>Senha Atual</b> para validação de segurança.<br>` +
             `4. Digite a <b>Nova Senha</b> e confirme no campo seguinte.<br>` +
             `5. Verifique o medidor de força da senha e clique no botão azul <b>'Salvar Alterações'</b>.<br><br>` +
             `💡 <i><b>Esqueceu sua senha?</b> Se você não conseguir logar, entre em contato com o administrador do sistema no setor de Gestão para solicitar o reset temporário do seu acesso.</i>`;
    }


    // REGRA 0-B: PERGUNTAS FREQUENTES OPERACIONAIS
    if (p.includes("maquina quebrar") || p.includes("maquina parar") || p.includes("avisar falha") || p.includes("registrar defeito") || p.includes("maquinas paradas") || p.includes("ops e maquinas")) {
      return `🚨 <b>Status de OPs e Paradas de Máquinas no Chão de Fábrica:</b><br><br>` +
             `• <b>Solda Robotizada 03:</b> 🔴 PARADA (Falha elétrica detectada há 30 min)<br>` +
             `• <b>Corte a Laser 05:</b> 🛠️ EM MANUTENÇÃO (Preventiva programada)<br>` +
             `• <b>OPs Afetadas:</b> OP-2026-001 (Atraso por fila de usinagem) e #1042 (Manutenção corretiva).<br><br>` +
             `🛠️ <b>Como registrar nova parada:</b> Acesse <b>Controle de Produção / Máquinas</b>, selecione o equipamento e mude o status para 'Parada' para acionar a equipe de manutenção.`;
    }


    if (p.includes("exportar") || p.includes("baixar pdf") || p.includes("baixar excel") || p.includes("emitir relatorio")) {
      return `📄 <b>Como Exportar Relatórios em PDF e Excel:</b><br><br>` +
             `1. Acesse a página <b>Relatórios & Exportação Analítica</b>.<br>` +
             `2. Escolha o período desejado (Data Inicial / Final) e o setor.<br>` +
             `3. Selecione o relatório pretendido (Produção, Pedidos, Estoque ou Logística).<br>` +
             `4. Clique no botão <b>'PDF'</b> para baixar a ficha visual formatada ou em <b>'Excel'</b> para gerar a planilha com dados brutos.<br>` +
             `5. Para auditoria completa, utilize o botão <b>'Baixar Consolidado'</b>.`;
    }


    if (p.includes("como ver estoque baixo") || p.includes("filtrar critico") || p.includes("o que esta acabando") || p.includes("nivel critico")) {
      let res = `📦 <b>Materiais em Nível Crítico e Ponto de Reposição:</b><br><br>`;
      BancoDadosOficial.estoqueValido.forEach(i => {
        res += `• <b>i.item({i.cod}):</b> ${i.status}<br>`;
      });
      res += `<br>⚠️ <i>Alerta ativo: Atraso de 2 dias na entrega de Chapa Inox 304 pelo fornecedor. Para dar entrada em novos lotes, acesse a página <b>Itens em Estoque</b>.</i>`;
      return res;
    }


    if (p.includes("onde estao os caminhoes") || p.includes("onde esta a frota") || p.includes("caminhoes da frota")) {
      let res = `🚚 <b>Localização GPS & Telemetria dos Caminhões da Frota:</b><br><br>`;
      BancoDadosOficial.logistica.rastreamentoGPS.forEach(r => {
        res += `• <b>r.id</b>({r.carga}): <b>${r.status}</b><br>` +
               `  └ Motorista: ${r.motorista} | Destino: ${r.destino}<br>` +
               `  └ Vel: ${r.vel} | Temp Baú: ${r.temp} | Tanque: ${r.tanque}<br><br>`;
      });
      res += `👉 <i>Para acompanhar o mapa interativo, acesse o módulo "Rastreamento".</i>`;
      return res;
    }


    // REGRA 1-A: GLOSSÁRIO TÉCNICO DE LOGÍSTICA E CHÃO DE FÁBRICA
    for (const termo of GlossarioLogisticaFabrica) {
      const encontrouTermo = termo.chaves.some(chave => {
        const cNorm = normalizarTexto(chave);
        return p === cNorm || p.includes(cNorm);
      });
      if (encontrouTermo) {
        return `📖 <b>termo.titulo</b><br><br>{termo.desc}`;
      }
    }


    // REGRA 1-B: DÚVIDAS CONCEITUAIS CENTRAIS
    const ehPerguntaSignificado = p.includes("significado") || p.includes("o que e") ||
                                   p.includes("o que significa") || p.includes("conceito") ||
                                   p.includes("defina") || p.includes("definicao") || p.includes("o que quer dizer");


    if (ehPerguntaSignificado || p === "oee" || p === "op" || p === "logistica") {
      if (p.includes("logistica")) {
        return `📖 <b>DicionarioConceitos.logistica.termo:</b><br><br>💡<b>Significado&Conceito:</b><br>{DicionarioConceitos.logistica.definicao}<br><br>📦 <b>Como funciona no StockLog:</b><br>${DicionarioConceitos.logistica.noStockLog}`;
      }
      if (p.includes("oee")) {
        return `📖 <b>DicionarioConceitos.oee.termo:</b><br><br>💡<b>Significado&Conceito:</b><br>{DicionarioConceitos.oee.definicao}<br><br>⚙️ <b>Como funciona no StockLog:</b><br>${DicionarioConceitos.oee.noStockLog}`;
      }
      if (p.includes("estoque") || p.includes("curva abc")) {
        return `📖 <b>DicionarioConceitos.estoque.termo:</b><br><br>💡<b>Significado&Conceito:</b><br>{DicionarioConceitos.estoque.definicao}<br><br>🏭 <b>Como funciona no StockLog:</b><br>${DicionarioConceitos.estoque.noStockLog}`;
      }
      if (p.includes("op") || p.includes("ordem de producao") || p.includes("ordens de producao")) {
        return `📖 <b>DicionarioConceitos.op.termo:</b><br><br>💡<b>Significado&Conceito:</b><br>{DicionarioConceitos.op.definicao}<br><br>📋 <b>Como funciona no StockLog:</b><br>${DicionarioConceitos.op.noStockLog}`;
      }
      if (p.includes("qr code") || p.includes("qrcode") || p.includes("codigo de barras")) {
        return `📖 <b>DicionarioConceitos.qrcode.termo:</b><br><br>💡<b>Significado&Conceito:</b><br>{DicionarioConceitos.qr_code.definicao}<br><br>📱 <b>Como funciona no StockLog:</b><br>${DicionarioConceitos.qr_code.noStockLog}`;
      }
      if (p.includes("stocklog") || p.includes("sistema")) {
        return `📖 <b>DicionarioConceitos.objetivosistema.termo:</b><br><br>💡<b>Significado&Conceito:</b><br>{DicionarioConceitos.objetivo_sistema.definicao}`;
      }
    }


    // REGRA 2: RESUMO QUANTITATIVO GLOBAL
    if (
      p.includes("quantos") || p.includes("quantas") || p.includes("quantidade") ||
      p.includes("total de") || p.includes("totais") || p.includes("numeros") ||
      p.includes("resumo geral") || p.includes("kpis") || p.includes("kpi")
    ) {
      if (p.includes("veiculo") || p.includes("frota") || p.includes("caminhao") || p.includes("caminhoes")) {
        return `🚚 <b>Contagem de Veículos & Frota:</b><br><br>` +
               `• <b>Total de Veículos na Frota Rastreada:</b> 4 Veículos Ativos<br>` +
               `• <b>Em Trânsito:</b> 2 (Renault Master - ABC-4E89 | Scania R450 - DEF-1A23)<br>` +
               `• <b>Em Preparação:</b> 1 (VW Delivery - GHI-9012)<br>` +
               `• <b>Entregue / Concluído:</b> 1 (Mercedes Sprinter - JKL-3456)<br><br>` +
               `👉 <i>Para ver a telemetria completa e mapa, pesquise por "Rastreamento GPS".</i>`;
      }


      if (p.includes("item") || p.includes("itens") || p.includes("estoque") || p.includes("insumos")) {
        return `📦 <b>Contagem de Itens em Estoque & Saldo:</b><br><br>` +
               `• <b>Total de Itens em Estoque:</b> 1.247 Unidades Cadastradas<br>` +
               `• <b>Capacidade de Embalagens:</b> 100% ocupada (223 / 112 itens)<br>` +
               `• <b>Capacidade de Ferramental:</b> 62% ocupada (62 / 100 itens)<br>` +
               `• <b>Alertas Críticos de Reposição:</b> 3 Itens em Nível Crítico/Baixo (Martelo MT-8888, Chapa Inox MP-1042, Luva Nitrílica P-0248)<br><br>` +
               `👉 <i>Para detalhes de cada item, pesquise por "Itens em Estoque".</i>`;
      }


      if (p.includes("entrega") || p.includes("pedido") || p.includes("op") || p.includes("ordem")) {
        return `📋 <b>Contagem de Pedidos, OPs & Entregas:</b><br><br>` +
               `• <b>Pedidos em Aberto:</b> ${BancoDadosOficial.dashboard.pedidosEmAberto} Pedidos<br>` +
               `• <b>Ordens de Produção (OPs) Ativas:</b> ${BancoDadosOficial.dashboard.opsAtivas} OPs<br>` +
               `• <b>Taxa de Entrega Atual:</b> ${BancoDadosOficial.dashboard.taxaEntrega}<br>` +
               `• <b>Alertas de Produção / Atrasos:</b> ${BancoDadosOficial.dashboard.alertasAtivos} Alertas Registrados<br><br>` +
               `👉 <i>Para consultar as OPs e prazos, pesquise por "Pedidos de Produção".</i>`;
      }


      return `📊 <b>Resumo Quantitativo Geral de KPIs (StockLog v2.4):</b><br><br>` +
             `📦 <b>Itens em Estoque:</b> 1.247 unidades totais (${BancoDadosOficial.estoqueValido.length} em nível crítico)<br>` +
             `🚚 <b>Frota & Veículos:</b> 4 veículos monitorados via GPS (2 em trânsito, 1 em preparação, 1 entregue)<br>` +
             `📋 <b>Pedidos & OPs:</b> ${BancoDadosOficial.dashboard.pedidosEmAberto} Pedidos em Aberto | ${BancoDadosOficial.dashboard.opsAtivas} OPs Ativas | Taxa de Entrega: ${BancoDadosOficial.dashboard.taxaEntrega}<br>` +
             `⚙️ <b>Máquinas no Chão de Fábrica:</b> 7 Máquinas (4 Operando, 1 Parada por falha, 1 em Manutenção)<br>` +
             `🏢 <b>Fornecedores:</b> 6 Cadastrados (4 Homologados) | Compras no Mês: R$ 142.800<br>` +
             `📅 <b>Agenda & Eventos:</b> BancoDadosOficial.agenda.totalCompromissosCompromissos({BancoDadosOficial.agenda.urgentes} Urgente, ${BancoDadosOficial.agenda.prazosVencimentos} Prazos OPs)`;
    }


    // REGRA 3: REDIRECIONAMENTO DE AGENDA / COMPROMISSOS
    if (
      p.includes("agenda") || p.includes("compromisso") || p.includes("calendario") ||
      p.includes("reuniao") || p.includes("treinamento") || p.includes("evento") ||
      p.includes("sincronizar")
    ) {
      return `📅 <b>Agenda & Calendário do StockLog:</b><br><br>` +
             `🎯 <b>O que é / Objetivo:</b><br>${PaginasSistema.agenda.objetivo}<br><br>` +
             `🛠️ <b>Como Usar Passo a Passo:</b><br>${PaginasSistema.agenda.comoUsar.replace(/\n/g, "<br>")}<br><br>` +
             `📊 <b>Resumo de Quantidades:</b><br>` +
             `• <b>Total de Compromissos:</b> ${BancoDadosOficial.agenda.totalCompromissos}<br>` +
             `• <b>Urgentes:</b> ${BancoDadosOficial.agenda.urgentes}<br>` +
             `• <b>Prazos / Vencimentos de OPs:</b> ${BancoDadosOficial.agenda.prazosVencimentos}<br><br>` +
             `👉 <a href="${BancoDadosOficial.agenda.linkPagina}" style="color:var(--primary); font-weight:700; text-decoration:underline;">Clique aqui para abrir a Agenda Completa</a>`;
    }


    // REGRA 4: MÁQUINAS E CHÃO DE FÁBRICA
    if (p.includes("quais maquinas") || p.includes("status das maquinas") || p.includes("maquinas operando") || p.includes("torno") || p.includes("prensa") || p.includes("solda")) {
      let res = `<b>Status do Chão de Fábrica (7 Máquinas Registradas):</b><br><br>`;
      BancoDadosOficial.maquinasValidas.forEach(m => {
        if (m.status === "Operando") {
          res += `🟢 <b>m.nome:</b>Operando({m.op}) | Op: ${m.operador} | Progresso: ${m.progresso}<br>`;
        } else {
          res += `🔴 <b>${m.nome}:</b> m.status({m.detalhe})<br>`;
        }
      });
      res += `<br>🚨 <b>Problema Alerta:</b> Falha de pressão hidráulica detectada na Linha 03 (Torno CNC) há 42 min.`;
      return res;
    }


    // REGRA 5: PEDIDOS, OPS E ATRASOS
    if (p.includes("lista de pedidos") || p.includes("quais pedidos") || p.includes("quais ops") || p.includes("atraso") || p.includes("prazo de entrega")) {
      let res = `<b>Ordens de Produção e Pedidos Recentes (${BancoDadosOficial.dashboard.pedidosEmAberto} Pedidos em Aberto | ${BancoDadosOficial.dashboard.opsAtivas} OPs Ativas):</b><br><br>`;
      BancoDadosOficial.pedidosValidos.forEach(item => {
        res += `<b>${item.op}:</b> item.produto({item.qtd} un) | Cliente: item.cliente|Prazo:<b>{item.dataLimite}</b> | Status: ${item.status}<br>`;
      });
      res += `<br>⚠️ <b>IA Alerta:</b> Gargalo previsto na OP-2026-001 por sobrecarga na fila de usinagem.`;
      return res;
    }


    // REGRA 6: LOGÍSTICA, ENTREGAS E RASTREAMENTO GPS
    if (p.includes("status das entregas") || p.includes("frota") || p.includes("motorista") || p.includes("sl-")) {
      let res = `<b>Rastreamento de Frota & Telemetria (4 Veículos Monitorados ao Vivo):</b><br><br>`;
      BancoDadosOficial.logistica.rastreamentoGPS.forEach(r => {
        res += `🚚 <b>r.id</b>({r.carga}): ${r.status}<br>` +
               `  └ Destino: ${r.destino} | Motorista: ${r.motorista}<br>` +
               `  └ Telemetria: ${r.vel} | Temp Baú: ${r.temp} | Combustível: ${r.tanque}<br><br>`;
      });
      return res;
    }


    // REGRA 7: FORNECEDORES E HOMOLOGAÇÃO
    if (p.includes("quais fornecedores") || p.includes("lista de fornecedores") || p.includes("parceiros") || p.includes("cnpj")) {
      let res = `<b>Parceiros e Fornecedores Cadastrados (4 Homologados / 6 Total - Compras Mês: R$ 142.800):</b><br><br>`;
      BancoDadosOficial.fornecedores.forEach(f => {
        res += `<b>${f.nome}:</b> f.produtos({f.compras}) - Status: <b>${f.status}</b><br>`;
      });
      return res;
    }


    // REGRA 8: ESTOQUE CONFORTÁVEL / SOBRANDO
    if (p.includes("demorar") || p.includes("demora") || p.includes("nao precisa") || p.includes("sobrando")) {
      return `<b>Análise de Estoque Confortável (Alta Duração):</b><br><br>` +
             `Com base na capacidade atual dos setores (Total: 1.247 Itens em Estoque):<br>` +
             `<b>Embalagens:</b> Capacidade em 100% (223 / 112 itens armazenados).<br>` +
             `<b>Ferramental:</b> Capacidade em 62% (62 / 100 itens).<br><br>` +
             `Estes grupos possuem cobertura de estoque suficiente e <b>não necessitam de reposição nos próximos dias</b>.`;
    }


    // REGRA 9: CADASTRO DE FUNCIONÁRIOS E PERFIL
    if (p.includes("como cadastrar") || p.includes("cadastrar um usuario") || p.includes("novo funcionario") || p.includes("colaborador")) {
      return `<b>Cadastro de Funcionários e Acessos:</b><br><br>` +
             `Para registrar um novo colaborador no StockLog:<br>` +
             `1. Preencha Nome Completo, CPF e E-mail corporativo.<br>` +
             `2. Selecione a <b>Área de Atuação</b> (Gestão, Corte, Usinagem, Solda, Logística).<br>` +
             `3. Digite uma Senha de Acesso segura.<br>` +
             `4. Clique no botão azul <b>Cadastrar</b>.<br><br>` +
             `👤 <b>Seu Usuário Atual:</b> BancoDadosOficial.usuarioLogado.nome({BancoDadosOficial.usuarioLogado.cargo}) | Matrícula: ${BancoDadosOficial.usuarioLogado.matricula}`;
    }


    // REGRA 10: CONSULTA DIRETA DE PÁGINA
    for (const [, info] of Object.entries(PaginasSistema)) {
      const matchKey = info.chaves.some(chave => p.includes(normalizarTexto(chave)));
      if (matchKey) {
        let passosFormatados = info.comoUsar.replace(/\n/g, "<br>");
        return `📌 <b>Página: ${info.nome}</b><br><br>` +
               `🎯 <b>O que é / Objetivo:</b><br>${info.objetivo}<br><br>` +
               `🛠️ <b>Como Utilizar Passo a Passo:</b><br>${passosFormatados}`;
      }
    }


    // REGRA 11: INSPECIONAR FORMULÁRIO / TELA ATUAL
    if (p.includes("analisar o que esta na tela") || p.includes("formulario") || p.includes("erro")) {
      let res = "<b>Diagnóstico da Tela Atual:</b><br><br>";
      if (dom.textoAlerta) {
        res += `⚠️ <b>Alerta na Tela:</b> "${dom.textoAlerta}"<br><br>`;
      }
      if (dom.inputs.length > 0) {
        res += "<b>Campos Preenchidos Detectados:</b><br>";
        dom.inputs.forEach(i => {
          res += `<b>i.campo:</b><code>{i.valor}</code><br>`;
        });
      } else {
        res += "Não há campos preenchidos com valores ativos na tela neste momento.";
      }
      return res;
    }


    // REGRA 12: LISTA DE TODAS AS PÁGINAS DO SISTEMA
    if (p.includes("quais sao as paginas") || p.includes("todas as paginas") || p.includes("todas as telas") || p.includes("lista de paginas") || p.includes("menu")) {
      let res = `<b>📋 Guia de Páginas e Telas do StockLog v2.4 (14 Módulos):</b><br><br>`;
      Object.values(PaginasSistema).forEach((item, index) => {
        res += `<b>${index + 1}. item.nome:</b><br>└<i>{item.objetivo}</i><br><br>`;
      });
      res += `💡 <i>Para saber o que é e como usar qualquer uma dessas telas, basta digitar o nome dela!</i>`;
      return res;
    }


    // REGRA 13: VISÃO GERAL E OBJETIVO DO SISTEMA
    if (
      p.includes("o que esse sistema faz") || p.includes("qual o objetivo") || p.includes("para que serve") ||
      p.includes("sobre o sistema") || p.includes("o que e o stocklog") || p.includes("o que e esse sistema") ||
      p.includes("funcionalidade") || p.includes("recursos do sistema") || p.includes("resumo do sistema")
    ) {
      let res = `<b>${DicionarioConceitos.objetivo_sistema.termo}</b><br><br>` +
                `${DicionarioConceitos.objetivo_sistema.definicao}<br><br>` +
                `📌 <b>Principais Módulos e Recursos Totais:</b><br><br>`;
      DicionarioConceitos.objetivo_sistema.oQueFaz.forEach(item => {
        res += `${item}<br><br>`;
      });
      res += `💡 <i>Você pode selecionar uma das perguntas rápidas ou pesquisar por qualquer página do sistema!</i>`;
      return res;
    }


    // SAUDAÇÕES
    if (p.includes("ola") || p.includes("oi") || p.includes("bom dia") || p.includes("boa tarde") || p.includes("boa noite")) {
      return `Olá, <b>${BancoDadosOficial.usuarioLogado.nome}</b>! Sou o <b>LogBot</b>, assistente oficial do StockLog v2.4.<br><br>Posso responder sobre <b>logística, termos técnicos, estoque, chão de fábrica, OPs e módulos do sistema</b>. Como posso te ajudar?`;
    }


    // FALLBACK DE BLOQUEIO DE ESCOPO (MENSAGEM FORA DO UNIVERSO LOGÍSTICO / FÁBRICA / SISTEMA)
    return `🚫 <b>Assunto fora do escopo do LogBot.</b><br><br>` +
           `Sou especializado exclusivamente em <b>Logística, termos técnicos industriais, Chão de Fábrica e no sistema StockLog v2.4</b>. Experimente perguntar sobre:<br>` +
           `• 🚚 <b>Logística & Termos:</b> <i>"O que é Cross-Docking, FIFO, SKU ou Curva ABC?"</i><br>` +
           `• 🚨 <b>Chão de Fábrica:</b> <i>"Quais OPs e máquinas estão paradas?"</i><br>` +
           `• 📦 <b>Estoque & Frota:</b> <i>"Quais materiais estão em nível crítico?"</i> ou <i>"Onde estão os caminhões?"</i><br>` +
           `• 📊 <b>Sistema StockLog:</b> <i>"Resumo geral dos KPIs"</i> ou <i>"Como trocar minha senha?"</i>`;
  }


  /* ==========================================================================
     7. RENDERIZAÇÃO DA INTERFACE DO CHATBOT E EVENTOS
     ========================================================================== */
  function inicializarChatbot() {
    let root = document.getElementById("chatbot-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "chatbot-root";
      document.body.appendChild(root);
    }


    const subtituloInicial = OpenRouterIA.estaAtivo()
      ? "Assistente StockLog v2.4 • IA Ativa"
      : "Assistente StockLog v2.4";


    root.innerHTML =
      '<button class="chatbot-toggle" id="chatbot-toggle-btn" aria-label="Abrir Chat LogBot">' +
        '<i class="fa-solid fa-comments"></i>' +
      '</button>' +
      '<div class="chatbot-window" id="chatbot-window">' +
        '<div class="chatbot-header">' +
          '<div class="chatbot-avatar"><i class="fa-solid fa-robot"></i></div>' +
          '<div class="chatbot-info"><h4>LogBot</h4><p id="chatbot-subtitle">' + subtituloInicial + '</p></div>' +
          '<button class="chatbot-close" id="chatbot-close-btn" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
        '<div class="chatbot-messages" id="chatbot-messages"></div>' +
        '<div class="chatbot-input-area">' +
          '<input type="text" id="chatbot-input" class="chatbot-input" placeholder="Pergunte sobre logística, fábrica ou sistema..." autocomplete="off" />' +
          '<button class="chatbot-voice" id="chatbot-voice-btn" title="Falar por Voz"><i class="fa-solid fa-microphone"></i></button>' +
          '<button class="chatbot-send" id="chatbot-send-btn" title="Enviar Mensagem"><i class="fa-solid fa-paper-plane"></i></button>' +
        '</div>' +
      '</div>';


    const toggleBtn = document.getElementById("chatbot-toggle-btn");
    const closeBtn = document.getElementById("chatbot-close-btn");
    const chatWindow = document.getElementById("chatbot-window");
    const chatMessages = document.getElementById("chatbot-messages");
    const chatInput = document.getElementById("chatbot-input");
    const sendBtn = document.getElementById("chatbot-send-btn");
    const voiceBtn = document.getElementById("chatbot-voice-btn");
    const subtitleEl = document.getElementById("chatbot-subtitle");


    const sugestoesPrincipais = [
      "Quais OPs e máquinas estão paradas?",
      "Quais materiais estão em nível crítico?",
      "Onde estão os caminhões da frota?",
      "O que é FIFO, Cross-Docking e OEE?",
      "Resumo geral dos KPIs do sistema"
    ];


    let chatIniciado = false;


    function atualizarStatusHeader() {
      if (subtitleEl) {
        subtitleEl.innerText = OpenRouterIA.estaAtivo()
          ? "Assistente StockLog v2.4 • IA Ativa"
          : "Assistente StockLog v2.4";
      }
    }


    function abrirChat() {
      chatWindow.classList.add("open");
      toggleBtn.classList.add("open");
      if (!chatIniciado) {
        iniciarConversa();
        chatIniciado = true;
      }
    }


    function fecharChat() {
      chatWindow.classList.remove("open");
      toggleBtn.classList.remove("open");
    }


    toggleBtn.addEventListener("click", abrirChat);
    closeBtn.addEventListener("click", fecharChat);


    function obterHoraAtual() {
      return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }


    function iniciarConversa() {
      const msgDiv = document.createElement("div");
      msgDiv.className = "chatbot-msg bot";


      const textoBase = "Olá! Eu sou o <strong>LogBot</strong>, assistente inteligente do StockLog v2.4.<br><br>Tire dúvidas sobre <strong>logística, termos técnicos, chão de fábrica, estoque ou telas do sistema</strong>:";


      const suggestionsDiv = document.createElement("div");
      suggestionsDiv.className = "chatbot-suggestions";


      sugestoesPrincipais.forEach((texto) => {
        const btn = document.createElement("button");
        btn.className = "chatbot-suggestion";
        btn.innerText = texto;
        btn.onclick = () => {
          chatInput.value = texto;
          processarEnvio();
        };
        suggestionsDiv.appendChild(btn);
      });


      const timeSpan = document.createElement("span");
      timeSpan.className = "msg-time";
      timeSpan.innerText = obterHoraAtual();


      msgDiv.innerHTML = textoBase;
      msgDiv.appendChild(suggestionsDiv);
      msgDiv.appendChild(timeSpan);


      chatMessages.appendChild(msgDiv);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }


    function adicionarMensagem(autor, texto, hora) {
      const msgDiv = document.createElement("div");
      msgDiv.className = "chatbot-msg " + autor;


      let textoFormatado = texto
        .replace(/\n/g, "<br>")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|<br>)\s*[\*\-]\s+/g, "$1• ");


      msgDiv.innerHTML = textoFormatado + '<span class="msg-time">' + (hora || obterHoraAtual()) + "</span>";


      chatMessages.appendChild(msgDiv);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }


    function mostrarTyping() {
      const typingDiv = document.createElement("div");
      typingDiv.className = "chatbot-typing";
      typingDiv.id = "chatbot-typing-indicator";
      typingDiv.innerHTML = "<span></span><span></span><span></span>";
      chatMessages.appendChild(typingDiv);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }


    function removerTyping() {
      const typing = document.getElementById("chatbot-typing-indicator");
      if (typing) typing.remove();
    }


    async function processarEnvio() {
      const texto = chatInput.value.trim();
      if (!texto) return;


      chatInput.value = "";


      // Atalho opcional: salvar chave direto pelo navegador sem mexer no arquivo
      if (texto.startsWith("/api ")) {
        const novaChave = texto.slice(5).trim();
        if (novaChave) {
          OpenRouterIA.salvarChaveLocal(novaChave);
          atualizarStatusHeader();
          adicionarMensagem("bot", "✅ <b>Chave OpenRouter salva neste navegador!</b><br>O modo IA já está ativo apenas nesta máquina.");
        }
        return;
      }


      if (texto === "/api-off") {
        OpenRouterIA.removerChaveLocal();
        atualizarStatusHeader();
        adicionarMensagem("bot", "🔒 <b>Chave removida do navegador.</b> O LogBot voltou para o modo local.");
        return;
      }


      adicionarMensagem("user", texto);
      mostrarTyping();


      if (OpenRouterIA.estaAtivo()) {
        try {
          const respostaIA = await OpenRouterIA.perguntar(texto);
          removerTyping();
          adicionarMensagem("bot", respostaIA);
          return;
        } catch (erro) {
          console.error("[LogBot] Erro no OpenRouter:", erro);
          const respostaFallback = processarPerguntaLocal(texto);
          removerTyping();
          adicionarMensagem(
            "bot",
            respostaFallback +
            `<br><br><small style="opacity:0.75;">⚠️ <i>Nota: Falha ao consultar o OpenRouter (${erro.message}). Verifique se a chave sk-or-v1-... está correta.</i></small>`
          );
          return;
        }
      }


      // Comportamento padrão nas outras máquinas (sem chave configurada)
      setTimeout(() => {
        const resposta = processarPerguntaLocal(texto);
        removerTyping();
        adicionarMensagem("bot", resposta);
      }, 300);
    }


    sendBtn.addEventListener("click", processarEnvio);
    chatInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") processarEnvio();
    });


    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = "pt-BR";
      recognition.continuous = false;
      recognition.interimResults = false;


      voiceBtn.addEventListener("click", () => {
        if (voiceBtn.classList.contains("listening")) {
          recognition.stop();
        } else {
          recognition.start();
        }
      });


      recognition.onstart = () => {
        voiceBtn.classList.add("listening");
        chatInput.placeholder = "Ouvindo você...";
      };


      recognition.onresult = (event) => {
        chatInput.value = event.results[0][0].transcript;
        processarEnvio();
      };


      recognition.onerror = () => {
        voiceBtn.classList.remove("listening");
        chatInput.placeholder = "Pergunte sobre logística, fábrica ou sistema...";
      };


      recognition.onend = () => {
        voiceBtn.classList.remove("listening");
        chatInput.placeholder = "Pergunte sobre logística, fábrica ou sistema...";
      };
    } else {
      voiceBtn.style.display = "none";
    }
  }


  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarChatbot);
  } else {
    inicializarChatbot();
  }
})();



