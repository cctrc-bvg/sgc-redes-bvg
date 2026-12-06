/**
 * Conteúdo do módulo Ajuda (manual do usuário). Fonte única para:
 * - as páginas /ajuda e /ajuda/[topico] (filtradas pelo perfil de quem lê);
 * - o manual em Markdown (docs/MANUAL_DO_USUARIO.md, gerado por `npm run manual`);
 * - as capturas de tela (`npm run capturas`, que visita `imagens[].captura`).
 *
 * Ao mudar uma tela, atualize o texto aqui e gere de novo as capturas do tópico.
 */
import type { Permissao } from '@/lib/auth/rbac';

export type PerfilCaptura = 'coordenacao' | 'professor' | 'ctp' | 'direcao' | 'cae';

export interface ImagemAjuda {
  /** Arquivo em public/manual/ (servido em /manual/). */
  arquivo: string;
  /** Texto alternativo: o que a imagem mostra (leitores de tela). */
  alt: string;
  legenda: string;
  /** Como gerar a captura com os dados de demonstração. */
  captura: {
    rota: string;
    perfil: PerfilCaptura;
    /** Seletor de um link a clicar depois de abrir a rota (ex.: o primeiro item de uma lista). */
    clicar?: string | string[];
    /** Seletor de um elemento para centralizar na captura. */
    focar?: string;
    /** Captura a página inteira (rolagem). */
    paginaInteira?: boolean;
  };
}

export interface EtapaFluxo {
  rotulo: string;
  /** Quem faz a etapa (perfil ou "Sistema"). */
  ator: string;
  detalhe?: string;
  /** Onde a etapa acontece: a tela (como aparece no menu) e, se houver, o endereço para abrir direto. */
  onde?: { tela: string; rota?: string };
}

export interface FluxoAjuda {
  titulo: string;
  /** Quem executa, em texto livre (ex.: "Coordenação"). */
  quem: string;
  passos: string[];
}

export interface TopicoAjuda {
  id: string;
  titulo: string;
  resumo: string;
  /** Permissão que dá acesso ao tópico; null = todos os usuários. */
  /** Quem vê o tópico: quem tem esta permissão (ou qualquer uma da lista); null = todos. */
  permissao: Permissao | readonly Permissao[] | null;
  /** Endereço da funcionalidade no sistema. */
  rota?: string;
  capacidades: string[];
  /** Fluxo principal, desenhado como fluxograma. */
  diagrama?: { titulo: string; etapas: EtapaFluxo[] };
  fluxos: FluxoAjuda[];
  imagens: ImagemAjuda[];
  duvidas: { pergunta: string; resposta: string }[];
  relacionados: string[];
}


export const TOPICOS: readonly TopicoAjuda[] = [
  {
    id: 'primeiros-passos',
    titulo: 'Primeiros passos',
    resumo: 'Acesso, troca de senha, tela inicial, menus e preferências de contato.',
    permissao: null,
    rota: '/painel',
    capacidades: [
      'Entrar com o e-mail institucional e a senha recebida da Coordenação.',
      'Trocar a senha provisória no primeiro acesso (obrigatório).',
      'Na tela inicial, ver primeiro o que precisa da sua atenção agora (do mais urgente ao menos), com um botão para resolver cada item.',
      'Abrir "Todas as funções" com um clique: cada função tem um ícone, o mesmo do menu do cabeçalho. Sem pendências, o menu já vem aberto.',
      'Acompanhar a agenda: o professor vê a própria semana (aulas, feriados, substituições); a Assistência Estudantil, as refeições previstas para hoje e amanhã; os demais perfis, o mês do calendário acadêmico e os próximos eventos (a Coordenação, também as ausências de hoje e o cartão “Semana”, de segunda a sexta, com ausências, quantas estão sem decisão e os eventos do calendário).',
      'Se você tem um cargo (Coordenação, Direção, CTP) e também leciona, ver tudo junto: o que é do cargo em verde e o que é da docência em azul, sempre com o nome "Docência" escrito.',
      'Voltar à tela inicial de qualquer página pelo botão "Início" do cabeçalho.',
      'Informar seu WhatsApp e dizer se aceita recebê-lo pelo sistema (Meu contato).',
      'Sair do sistema em qualquer página (botão Sair). A sessão expira após 8 horas sem uso.',
    ],
    diagrama: {
      titulo: 'Primeiro acesso',
      etapas: [
        { rotulo: 'Cadastro', ator: 'Coordenação', detalhe: 'cria o usuário e entrega a senha provisória em mensagem privada', onde: { tela: 'Cadastros › Usuários', rota: '/usuarios' } },
        { rotulo: 'Login', ator: 'Você', detalhe: 'e-mail institucional + senha provisória', onde: { tela: 'Entrada', rota: '/login' } },
        { rotulo: 'Nova senha', ator: 'Você', detalhe: '10+ caracteres, com letras e números', onde: { tela: 'Alterar senha', rota: '/conta/senha' } },
        { rotulo: 'Tela inicial', ator: 'Sistema', detalhe: 'o que pede atenção, as funções do seu perfil e a agenda', onde: { tela: 'Início', rota: '/painel' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Entrar pela primeira vez',
        quem: 'Todos',
        passos: [
          'Abra o endereço do sistema e informe seu e-mail institucional e a senha provisória.',
          'O sistema pede uma nova senha: use pelo menos 10 caracteres, com letras e números, diferente da provisória.',
          'Pronto: a tela inicial mostra o que precisa da sua atenção, as funções do seu perfil e a sua agenda.',
        ],
      },
      {
        titulo: 'Ajustar preferências de contato',
        quem: 'Todos',
        passos: [
          'No cabeçalho, clique no seu nome e escolha "Meu contato".',
          'Informe o WhatsApp (a máscara preenche o formato) e marque se aceita que o sistema use esse número.',
          'Sem WhatsApp, todas as mensagens continuam disponíveis para envio pelo e-mail institucional.',
        ],
      },
      {
        titulo: 'Tenho um cargo e também dou aula',
        quem: 'Coordenação, Direção, CTP ou AE que lecionam',
        passos: [
          'Peça à Coordenação para marcar "Também leciona" no seu cadastro (em Usuários). Ao receber uma disciplina pela planilha de ofertas, a marca liga sozinha.',
          'Na tela inicial, os cartões trazem o selo do papel: "Docência" (azul) para convites de substituição, PPE e diários seus; o nome do cargo (verde) para o resto.',
          'No cabeçalho, o menu "Docência" reúne Minha grade, Meus diários e Minhas PPE / PEI.',
          'Em PPE e Diários, alterne entre "Todas" (o que o cargo acompanha) e "Minhas" (as suas disciplinas).',
          'Na agenda, "Minha semana" mostra as suas aulas; o calendário do mês fica recolhido logo abaixo.',
        ],
      },
      {
        titulo: 'Esqueci a senha',
        quem: 'Todos',
        passos: [
          'Peça à Coordenação: em Usuários, ela gera uma nova senha provisória para você.',
          'No próximo acesso, o sistema pede a troca da senha.',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'primeiros-passos-login.jpg',
        alt: 'Tela de login com os campos e-mail e senha e o botão Entrar.',
        legenda: 'Tela de entrada: e-mail institucional e senha.',
        captura: { rota: '/login', perfil: 'coordenacao' },
      },
      {
        arquivo: 'primeiros-passos-painel.jpg',
        alt: 'Tela inicial da Coordenação: cartões "Precisa da sua atenção" com quantidade e botão para resolver, o menu "Todas as funções" fechado e, o selo "Docência" em azul nas ações das disciplinas que a coordenadora leciona; ao lado, as ausências de hoje, a semana de aulas dela e o calendário do mês recolhido.',
        legenda: 'Tela inicial da Coordenação que também leciona: o cargo em verde, a docência em azul.',
        captura: { rota: '/painel', perfil: 'coordenacao' },
      },
      {
        arquivo: 'primeiros-passos-painel-professor.jpg',
        alt: 'Tela inicial de um professor, com a agenda "Minha semana": aulas de cada dia, feriados e substituições.',
        legenda: 'O professor vê a própria semana; cada perfil vê só as suas funções.',
        captura: { rota: '/painel', perfil: 'professor' },
      },
    ],
    duvidas: [
      { pergunta: 'Errei a senha várias vezes e fui bloqueado. E agora?', resposta: 'Depois de 5 tentativas erradas, o login daquele e-mail fica bloqueado por 15 minutos. Espere ou peça uma nova senha à Coordenação.' },
      { pergunta: 'Um menu que eu esperava não aparece.', resposta: 'Os menus dependem do perfil (veja "Quem vê o quê" no início da Ajuda). Se precisar de outro acesso, fale com a Coordenação.' },
      { pergunta: 'Por que algumas ações aparecem em azul?', resposta: 'Para quem tem um cargo e também leciona, azul (com o selo "Docência") marca o que é da sua docência; verde, o que é do cargo. Quem tem um papel só não vê essa distinção.' },
      { pergunta: 'Onde ficaram as outras funções na tela inicial?', resposta: 'Em "Todas as funções", logo abaixo das pendências: clique para abrir. Elas também estão nos menus do cabeçalho.' },
      { pergunta: 'Preciso usar meu WhatsApp pessoal?', resposta: 'Não. Todas as comunicações funcionam pelo e-mail institucional; o WhatsApp é opcional.' },
      { pergunta: 'Digitei bastante coisa e fechei a aba sem querer. Perdi tudo?', resposta: 'Nos formulários longos o navegador pergunta antes de fechar ou recarregar a página com algo preenchido e não enviado: escolha "Ficar na página". O aviso não aparece ao clicar em links do próprio sistema; por isso, envie ou termine o formulário antes de navegar. O editor da grade guarda um rascunho sozinho.' },
      { pergunta: 'Como ordeno uma lista por data, nome ou situação?', resposta: 'Em Usuários, Turmas, Disciplinas e Ausências, clique no título da coluna: o primeiro clique ordena do menor para o maior (▲), o segundo inverte (▼) e o terceiro volta à ordem padrão. A busca e a página são mantidas.' },
    ],
    relacionados: ['comunicacao', 'privacidade'],
  },
  {
    id: 'calendario',
    titulo: 'Calendário acadêmico',
    resumo: 'Dias letivos, etapas N1–N4, sábados letivos, feriados, eventos e alterações imprevistas.',
    permissao: 'calendario:ver',
    rota: '/calendario',
    capacidades: [
      'Ver, no calendário de um ano, o cartão “Comparação com o ano anterior”: quantos dias letivos a mais ou a menos, por etapa, sábados letivos e mês (aparece quando os dois anos têm calendário).',
      'Cadastrar as datas das etapas N1 a N4 e dos semestres de cada ano letivo.',
      'Cadastrar eventos: férias docentes, matrícula, encontro pedagógico, acolhida, feriados, pontos facultativos, PITs/RITs, reuniões, avaliações finais e outros.',
      'Registrar suspensões não previstas (falta de energia, de água, de transporte, luto oficial, ponto facultativo municipal…) como dias a repor.',
      'Cadastrar sábados letivos, cada um seguindo a grade de um dia da semana.',
      'Períodos especiais (jogos internos, encontro dos servidores, Universo IFCE, semana do curso ou de outros cursos, encontros de extensão e de pesquisa, eventos externos): criar o período, montar a grade temporária de cada turma, informar quantos estudantes ficam no campus em cada dia e gerar o resumo de refeições para a Assistência Estudantil e a nutricionista. Nos dias do período, a grade especial vale no lugar da normal.',
      'Contar os dias letivos por mês, etapa, semestre e ano, comparando com a meta (50 por etapa, 200 no ano).',
      'Avaliações finais nunca contam como dias letivos (ROD, Art. 32; refeições nesses dias só por acréscimo lançado na Alimentação): ficam fora da contagem e da grade, inclusive aos sábados. Acontecem só no fim do ano, depois da última semana letiva, também para as disciplinas semestrais; o sistema avisa se o período for cadastrado antes disso e, enquanto elas não estiverem cadastradas, sugere começar no dia seguinte ao último dia letivo. Os prazos entre as avaliações são combinados com os docentes.',
      'Ver o ano inteiro ou um mês, exportar/importar em planilha e imprimir/salvar em PDF o ano inteiro ou só um recorte: 1º ou 2º semestre, uma etapa (N1 a N4), um mês ou um intervalo de meses (botão "Imprimir / PDF" da barra de ações).',
      'Ao registrar uma alteração imprevista, abrir as mensagens prontas para avisar docentes, CAE, nutricionista, Gestão, CTP e turmas.',
      'Editor visual: clicar nos dias (Shift+clique para intervalos, Ctrl+clique para dias soltos), escolher a categoria e acompanhar os contadores; cada gravação vira uma revisão que dá para consultar e restaurar.',
      'Etapas automáticas: depois de marcar os dias, "Calcular etapas pelos dias letivos" (painel ao lado) define a N1 do primeiro dia letivo até o 50º, a N2 a partir do dia letivo seguinte, e assim até os 200 dias; os semestres acompanham (N1+N2 e N3+N4). O resultado só vale ao salvar (mesmo sem alterar dias). Em Etapas e semestres, "Calcular pelos dias letivos" preenche o formulário com a mesma sugestão, e a tela mostra os dias letivos de cada período e o resumo por dia da semana; dá para ajustar as datas à mão antes de salvar. Na tela do Calendário, escolha o mês (Jan a Dez) para ver a tabela de datas especiais ao lado do calendário.',
      'Resumo por dia da semana: abaixo do calendário, a tabela "Resumo dos dias letivos" mostra, por semestre e mês, quantas segundas, terças, quartas, quintas e sextas são letivas, e em quais dias da semana cai a grade dos sábados e domingos letivos; o subtotal e o total do semestre acompanham as marcações.',
      'Preparar o ano: em Operação › Preparar o ano, a lista de passos (calendário, etapas, dias letivos, turmas, usuários, ofertas, grade e e-mails dos setores) mostra o que já está pronto, o que falta e leva direto à tela de cada um.',
      'Ver só um mês: no editor, clique duas vezes no nome do mês (ou use "só este mês"); na tela do Calendário, escolha o mês na faixa Jan a Dez ou clique duas vezes no nome dele.',
      'Feriados do campus: no painel ao lado do calendário, "Feriados e pontos facultativos" lista os nacionais, os do Ceará (São José, Data Magna), os de Boa Viagem (Dia do município, Padroeira), o Dia do professor e o Dia do servidor, mais os dias emprensados (ponto facultativo na segunda, se o feriado cai na terça, ou na sexta, se cai na quinta). Marque o que vale no ano e use "Inserir as marcadas"; o Dia do servidor vem desmarcado porque costuma ficar letivo, com o ponto facultativo movido para outro dia.',
      'Ano novo: num ano em branco, o editor oferece "Criar o ano a partir do anterior" (etapas, recessos e encontros nas mesmas semanas, mais os feriados nacionais). Ao gravar mudanças que afetam ausências, períodos especiais ou dias já passados, a tela mostra o impacto e pede confirmação.',
    ],
    diagrama: {
      titulo: 'Montar o calendário do ano',
      etapas: [
        { rotulo: 'Editor visual', ator: 'Coordenação', detalhe: 'marcar feriados, recesso, sábados letivos e mais, direto nos dias, com contadores e histórico', onde: { tela: 'Calendário › Editor visual e histórico', rota: '/calendario/editor' } },
        { rotulo: 'Etapas e semestres', ator: 'Coordenação', detalhe: 'datas de início e fim de N1–N4 e dos dois semestres', onde: { tela: 'Calendário › Etapas', rota: '/calendario/etapas' } },
        { rotulo: 'Eventos', ator: 'Coordenação', detalhe: 'feriados, recesso, reuniões, avaliações', onde: { tela: 'Calendário › Novo evento', rota: '/calendario/eventos/novo' } },
        { rotulo: 'Sábados letivos', ator: 'Coordenação', detalhe: 'data + dia cuja grade vale', onde: { tela: 'Grade › Sábados letivos', rota: '/grade/sabados' } },
        { rotulo: 'Contagem', ator: 'Sistema', detalhe: 'dias letivos por mês, etapa e ano; saldo da meta', onde: { tela: 'Calendário', rota: '/calendario' } },
        { rotulo: 'Consulta e PDF', ator: 'Todos', detalhe: 'visão anual, mensal e impressão', onde: { tela: 'Calendário › Imprimir', rota: '/calendario/imprimir' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Montar um período especial (jogos internos, encontro dos servidores)',
        quem: 'Coordenação',
        passos: [
          'No Calendário, abra "Períodos especiais" e crie o período com nome, tipo e datas (até 15 dias). Nome, tipo e datas podem ser editados depois; os tipos são exemplos e "Outro" serve para o que não couber.',
          'Para cada turma afetada, clique em "Montar a grade especial": copie a grade normal como ponto de partida e reorganize as disciplinas.',
          'Em "Estudantes no campus", informe quantos estudantes de cada turma ficam em cada dia (só a quantidade).',
          'Em "Resumo de refeições", confira as quantidades por dia, copie a mensagem para a Assistência Estudantil e a nutricionista, envie e registre.',
        ],
      },
      {
        titulo: 'Cadastrar as etapas do ano',
        quem: 'Coordenação',
        passos: [
          'Abra Calendário e escolha o ano (setas ← →).',
          'Clique em "Etapas e semestres" e informe início e término de N1 a N4 (e dos dois semestres, usados pelos diários).',
          'Salve. O resumo passa a mostrar os dias letivos de cada etapa e o saldo em relação à meta.',
        ],
      },
      {
        titulo: 'Cadastrar um feriado ou evento',
        quem: 'Coordenação',
        passos: [
          'Clique em "Novo evento" (ou no número do dia, na visão do mês).',
          'Escolha o tipo, as datas (término vazio = um dia) e a descrição.',
          'Marque "Sem aula" se o dia sai da contagem de dias letivos (já vem marcado para feriado, férias etc.).',
          'Salve: o evento aparece colorido no calendário e entra na contagem.',
        ],
      },
      {
        titulo: 'Registrar uma suspensão não prevista (força maior)',
        quem: 'Coordenação',
        passos: [
          'Em "Novo evento", escolha "Suspensão de aulas (força maior)" e o motivo (falta de energia, de água, de transporte, luto…).',
          'Marque "Imprevisto": o dia entra como dia letivo perdido, a repor.',
          'Ao salvar, o sistema abre as mensagens prontas para CAE, nutricionista, todos os docentes, Gestão, CTP e líderes de turma. Envie e registre cada uma.',
          'Cadastre o sábado letivo de reposição em Grade › Sábados letivos.',
        ],
      },
      {
        titulo: 'Copiar o calendário para o ano seguinte',
        quem: 'Coordenação',
        passos: [
          'No calendário do ano atual, clique em "Exportar planilha (.xlsx)".',
          'No Excel ou LibreOffice, troque as datas para o novo ano.',
          'Em "Importar planilha", escolha o novo ano, envie o arquivo, confira a prévia e confirme.',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'calendario-ano.jpg',
        alt: 'Calendário anual com o resumo de dias letivos por etapa e os doze meses coloridos por tipo de evento.',
        legenda: 'Visão anual: resumo da contagem e os 12 meses, com cores por tipo de evento.',
        captura: { rota: '/calendario', perfil: 'coordenacao', paginaInteira: true },
      },
      {
        arquivo: 'calendario-mes.jpg',
        alt: 'Visão de um mês com cada dia marcado como letivo ou sem aula e os eventos escritos no dia.',
        legenda: 'Visão do mês: clique no dia para cadastrar um evento ou no evento para editá-lo.',
        captura: { rota: '/calendario?mes=11', perfil: 'coordenacao', focar: 'table' },
      },
      {
        arquivo: 'calendario-evento.jpg',
        alt: 'Formulário de novo evento com tipo, datas, descrição, motivo e as opções Sem aula e Imprevisto.',
        legenda: 'Cadastro de evento: tipo, datas, "Sem aula" e "Imprevisto".',
        captura: { rota: '/calendario/eventos/novo', perfil: 'coordenacao' },
      },
      {
        arquivo: 'calendario-editor.jpg',
        alt: 'Editor do calendário com os meses do ano, os botões de categoria e os contadores de dias letivos ao lado.',
        legenda: 'Editor visual: clique, Shift+clique e Ctrl+clique nos dias, escolha a categoria e acompanhe os contadores.',
        captura: { rota: '/calendario/editor', perfil: 'coordenacao' },
      },
      {
        arquivo: 'periodos-especiais.jpg',
        alt: 'Lista de períodos especiais com nome, tipo e datas.',
        legenda: 'Períodos especiais (jogos internos, encontro dos servidores): grade especial e refeições.',
        captura: { rota: '/periodos', perfil: 'coordenacao' },
      },
    ],
    duvidas: [
      { pergunta: 'Por que o total do ano não bate com a soma dos meses de julho?', resposta: 'Dias fora das etapas (recesso entre N2 e N3, por exemplo) não contam como letivos, mesmo sendo dias úteis.' },
      { pergunta: 'Um feriado caiu num sábado letivo. O que acontece?', resposta: 'Evento com "Sem aula" vale também para o sábado letivo: o dia sai da contagem.' },
      { pergunta: 'A suspensão afeta outras telas?', resposta: 'Sim. Em dia sem aula pelo calendário, Ausências e Alimentação não mostram aulas nem refeições daquele dia.' },
    ],
    relacionados: ['grade', 'comunicacao', 'planilhas'],
  },
  {
    id: 'grade',
    titulo: 'Grade horária',
    resumo: 'Horários das turmas, grade individual do professor, janelas livres, sábados letivos e importação.',
    permissao: 'grade:ver',
    rota: '/grade',
    capacidades: [
      'Consultar a grade de cada turma por ano e semestre, com disciplina e professor em cada horário.',
      'Ver a sua grade individual (Minha grade) e responder convites de substituição.',
      'Informar a sua ausência à Coordenação (um dia ou um período de até 15 dias) e acompanhar a situação em "Minhas ausências" (docentes).',
      'Identificar janelas livres: horários vagos num turno em que a turma tem aula.',
      'Conferir se as aulas na grade batem com a carga horária da matriz.',
      'Editar a grade arrastando cada disciplina até o horário (ou escolhendo na caixa do horário), com alerta na hora de choque entre turmas, professor fora do campus ou indisponível (Coordenação).',
      'Preferência de dias de alocação: quando a Coordenação abre um período (em geral no fim do semestre; em caráter extraordinário, no meio dele, para todos ou só para alguns), o docente indica os dias em que prefere estar no campus. É só referência: a decisão é da chefia imediata e da Coordenação.',
      'Cadastrar a disponibilidade de cada professor: dias no campus (regra geral: pelo menos 3, podendo ser os 5) e horários indisponíveis por aulas em outros cursos (Grade › Disponibilidade dos professores).',
      'Na disponibilidade, aproveitar os dados de semestres anteriores (de um professor ou de todos os que ainda não têm registro) e ver a preferência informada por cada professor para acatar (os dias passam a valer) ou não acatar, com justificativa.',
      'Durante a edição: salvamento automático do avanço (rascunho, que não altera a grade oficial e pode ser retomado depois), Desfazer e Refazer (Ctrl+Z, Ctrl+Y), destaque de conflito do professor (vermelho), de aula fora da preferência dele (âmbar, só referência) e de janelas entre aulas da turma, e histórico de versões a cada "Salvar grade", com opção de carregar uma versão antiga no editor.',
      'Cada disciplina precisa ficar com exatamente as aulas semanais da sua carga horária: o cartão sai da lista de disciplinas quando completa, não aceita aulas a mais e a grade só salva quando nenhuma disciplina está com aulas a menos ou a mais.',
      'Começar a grade pela "Distribuir automaticamente" (usa as disponibilidades e as aulas em outras turmas e procura o melhor aproveitamento da turma: aulas de segunda a sexta, sem janelas desnecessárias e sem a turma vir ao campus por uma aula só) ou trazendo a grade de outro semestre/ano; nada é salvo até você conferir e clicar em "Salvar grade".',
      'Copiar as disciplinas anuais do 1º para o 2º semestre.',
      'Turmas noturnas: marque "Turma noturna" no cadastro da turma (sem ano do curso). Elas usam só os blocos da noite (A 18:30 a D 22:00) e recebem disciplinas avulsas (cadastradas em Disciplinas com "Disciplina avulsa"), só para lotar docentes. Os dias em que cada docente dá aula à noite são deduzidos da grade dessas turmas: não há campo manual.',
      'Conferir todas as turmas: no editor da grade, o botão varre as grades salvas de todas as turmas do semestre e lista choques de horário, aulas fora da disponibilidade, recomendações de carga não seguidas e a qualidade de cada grade (janelas, dias sem aula, dias de uma aula só), com link para abrir a turma.',
      'Consulta rápida no editor: botão direito (ou o botão ◷) num cartão abre o horário do docente numa caixa flutuante; "Espiar outra turma" mostra a grade salva das demais turmas; o painel completo dos docentes abre e fecha por botão.',
      'Importar e exportar a grade em planilha; imprimir/salvar em PDF a grade de uma turma ou de todas.',
    ],
    diagrama: {
      titulo: 'Montar a grade do semestre',
      etapas: [
        { rotulo: 'Ofertas', ator: 'Coordenação', detalhe: 'professor de cada disciplina na turma', onde: { tela: 'Cadastros › Ofertas', rota: '/ofertas' } },
        { rotulo: 'Grade', ator: 'Coordenação', detalhe: 'pela tela ou por planilha', onde: { tela: 'Operação › Grade', rota: '/grade' } },
        { rotulo: 'Conferência', ator: 'Sistema', detalhe: 'choques de horário e aulas × matriz; a tela inicial avisa turma sem grade', onde: { tela: 'Grade › Turma' } },
        { rotulo: 'Consulta', ator: 'Professores', detalhe: 'grade da turma e Minha grade', onde: { tela: 'Minha grade', rota: '/grade/minha' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Montar a grade pela tela',
        quem: 'Coordenação',
        passos: [
          'Em Grade, escolha ano e semestre e clique em "Ver grade" da turma; depois em "Editar grade".',
          'Em cada horário, escolha a disciplina (aparecem as anuais e as técnicas do semestre).',
          'Salve. Se o professor já tiver aula em outra turma naquele horário, o sistema recusa e marca a célula.',
        ],
      },
      {
        titulo: 'Montar a grade de uma turma noturna',
        quem: 'Coordenação',
        passos: [
          'Em Turmas, cadastre a turma e marque "Turma noturna" (o ano do curso fica em branco).',
          'Em Disciplinas, cadastre cada disciplina marcando "Disciplina avulsa" (carga horária total; Período: 1º ou 2º semestre, ou Anual).',
          'Em Ofertas, abra a turma e escolha o professor de cada disciplina avulsa.',
          'Em Grade, abra a turma e use "Editar grade": aparecem só os blocos da noite (A a D). Salve.',
          'As noites do docente passam a valer nas recomendações das grades diurnas. Use "Conferir todas as turmas" para ver o resultado.',
        ],
      },
      {
        titulo: 'Montar a grade por planilha',
        quem: 'Coordenação',
        passos: [
          'Em Grade, clique em "Importar planilha" e baixe o modelo: ele traz a grade atual ou, para turma sem grade, uma linha por aula semanal prevista de cada disciplina.',
          'Preencha Dia e Início (ou Turno e Bloco A–D) de cada aula.',
          'Escolha o modo: "Completar" muda só as linhas enviadas; "Substituir" deixa as turmas da planilha exatamente como nela.',
          'Envie, confira a prévia (erros por linha) e confirme.',
        ],
      },
      {
        titulo: 'Consultar a minha grade e responder convites',
        quem: 'Professor',
        passos: [
          'Em Grade, clique em "Ver minha grade": aparecem suas aulas em todas as turmas e os sábados letivos.',
          'Se houver convite de substituição, ele aparece no topo: aceite ou recuse.',
        ],
      },
      {
        titulo: 'Informar minha ausência',
        quem: 'Professor',
        passos: [
          'Em Minha grade, clique em "Informar ausência" (ou use o menu).',
          'Escolha a data; para vários dias, preencha também "Até" (até 15 dias). Aparecem as suas aulas pela grade.',
          'Marque as aulas e escolha um motivo operacional da lista. Nunca escreva o motivo pessoal ou médico.',
          'Envie: a Coordenação recebe o aviso na tela inicial, dá ciência e organiza a ocupação dos horários. Se a ausência for hoje, ligue também para a Coordenação.',
          'Acompanhe em "Minhas ausências"; enquanto a Coordenação não decidir, você pode cancelar.',
          'O motivo e o comprovante (ex.: atestado médico) vão direto à Coordenadoria de Gestão de Pessoas (CGP), pelo e-mail cgp.boaviagem@ifce.edu.br, fora do sistema.',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'grade-turma.jpg',
        alt: 'Quadro da grade de uma turma, com dias nas colunas e horários nas linhas, cada célula com disciplina e professor.',
        legenda: 'Grade da turma, com janelas livres destacadas e a conferência com a matriz.',
        captura: { rota: '/grade', perfil: 'coordenacao', clicar: 'a[href^="/grade/turma/"]', paginaInteira: true },
      },
      {
        arquivo: 'grade-minha.jpg',
        alt: 'Grade individual de um professor com as aulas em várias turmas e um convite de substituição.',
        legenda: 'Minha grade (professor): aulas em todas as turmas e convites de substituição.',
        captura: { rota: '/grade/minha', perfil: 'professor' },
      },
      {
        arquivo: 'grade-editor.jpg',
        alt: 'Editor da grade de uma turma, com a lista de disciplinas e cargas à esquerda e o quadro semanal ao centro, com destaques de conflito e janelas.',
        legenda: 'Editor da grade: arraste as disciplinas para os horários; a carga semanal de cada uma é exata.',
        captura: { rota: '/grade', perfil: 'coordenacao', clicar: ['a[href^="/grade/turma/"]', 'a[href*="/editar"]'], paginaInteira: true },
      },
      {
        arquivo: 'grade-disponibilidade.jpg',
        alt: 'Página de disponibilidade dos professores, com dias no campus, horários indisponíveis e a preferência informada por cada docente.',
        legenda: 'Disponibilidade dos professores: dias no campus, indisponibilidades e decisão sobre a preferência.',
        captura: { rota: '/grade/disponibilidade', perfil: 'coordenacao', paginaInteira: true },
      },
      {
        arquivo: 'grade-importar.jpg',
        alt: 'Página de importação da grade com escolha do semestre, modo completar ou substituir e os passos para baixar o modelo e enviar o arquivo.',
        legenda: 'Importação da grade por planilha.',
        captura: { rota: '/grade/importar', perfil: 'coordenacao' },
      },
    ],
    duvidas: [
      { pergunta: 'Uma disciplina não aparece para escolher na grade.', resposta: 'Ela precisa estar distribuída em Ofertas para a turma e o ano, e valer no semestre (técnicas são de um semestre só).' },
      { pergunta: 'Como funciona o sábado letivo na grade?', resposta: 'Cada sábado letivo segue a grade de um dia da semana (ex.: "grade de quarta"), cadastrado em Grade › Sábados letivos.' },
    ],
    relacionados: ['cadastros', 'ausencias', 'calendario', 'planilhas'],
  },
  {
    id: 'ausencias',
    titulo: 'Ausências e substituições',
    resumo: 'Registro de falta docente, decisão de cobertura de cada horário, convites, refeições e mensagens.',
    permissao: 'ausencias:registrar',
    rota: '/ausencias',
    capacidades: [
      'Registrar a ausência de um docente numa data: o sistema mostra as aulas dele pela grade vigente.',
      'Licença de vários dias: informe também "Até" (até 15 dias) e registre todas as aulas do período de uma vez; feriados e sábados letivos já entram na conta.',
      'Acompanhar o prazo de reposição das aulas dispensadas (15 dias letivos ou o fim da etapa, o que vier primeiro, ROD Art. 37): aparece na ausência e, quando está vencido ou perto de vencer sem data agendada, na tela inicial.',
      'Quando outro docente ocupa o horário (substituição), quem faltou ainda precisa repor a aula para completar a carga horária da disciplina; o docente que ocupou o horário conta a aula na disciplina que ministrou (a Coordenação a escolhe ao decidir a substituição). Por isso a ausência coberta por substituição também entra em Reposição de aulas. Adiantamento não: a aula foi dada em outro horário.',
      'Reposição de aulas (menu da tela inicial ou "Reposição de aulas"): o docente informa a data em que repôs, com o formulário em anexo se quiser (PDF, JPG ou PNG, até 5 MB), e a Coordenação dá ciência; a Coordenação também pode registrar direto. O formulário pode ir só pelo e-mail institucional: o anexo no sistema é opcional.',
      'Receber as ausências que os próprios docentes informam (selo "Informada pelo docente" e contagem na tela inicial) e dar ciência a eles.',
      'Para cada horário perdido: substituição por outro docente, adiantamento de uma aula posterior da turma, dispensa da turma ou decidir depois.',
      'Conferir o “Resumo do que será salvo” antes de confirmar a decisão; se errar, “Desfazer decisão” devolve os horários para “sem decisão” e cancela os avisos de refeição ligados a eles.',
      'Sugestões de ocupação do horário priorizando professores da mesma turma e livres no horário.',
      'Antes de decidir, a página da ausência mostra, em janelas recolhíveis, a grade de cada turma do docente e a situação de cada disciplina dele: aulas dadas, esperadas até hoje, em atraso ou adiantada, folga da grade restante, dias letivos que sobram para repor e o que acontece com a carga se o dia for dispensado. O aviso "prazo apertado" vale com até 15 dias letivos ou folga de 2 aulas.',
      'A tabela "Quem pode ocupar os horários" mostra, para cada candidato, as aulas que ele já tem no dia e quantas substituições fez no semestre, para distribuir o peso. Em Reposições (e na ausência), aparecem datas com bloco livre ao mesmo tempo para a turma e para o docente, pela grade normal.',
      'O docente convidado vê, no convite, se a aula conta no diário dele e quantas aulas já tem naquele dia da semana; ao informar a própria ausência, vê a situação das suas disciplinas.',
      'Convidar docentes para substituir; eles aceitam ou recusam em Minha grade.',
      'Calcular o impacto nas refeições da turma (lanches e almoço) e avisar a Assistência Estudantil com a urgência (24h, imprevisto, emergência).',
      'Gerar as mensagens prontas para docentes, CTP, Gestão, CAE, nutricionista e líderes de turma.',
    ],
    diagrama: {
      titulo: 'Da ausência à comunicação',
      etapas: [
        { rotulo: 'Registro', ator: 'Coordenação', detalhe: 'docente, data (ou período de até 15 dias) e aulas afetadas', onde: { tela: 'Ausências › Registrar', rota: '/ausencias/nova' } },
        { rotulo: 'Cobertura', ator: 'Coordenação', detalhe: 'substituir, adiantar, dispensar ou decidir depois', onde: { tela: 'Ausências › detalhe', rota: '/ausencias' } },
        { rotulo: 'Convites', ator: 'Professores', detalhe: 'aceitam ou recusam em Minha grade (ou pela tela inicial)', onde: { tela: 'Minha grade', rota: '/grade/minha' } },
        { rotulo: 'Refeições', ator: 'Sistema', detalhe: 'calcula o impacto e avisa a CAE', onde: { tela: 'Alimentação', rota: '/alimentacao' } },
        { rotulo: 'Mensagens', ator: 'Coordenação', detalhe: 'envia por e-mail ou WhatsApp e registra', onde: { tela: 'Ausências › detalhe › Comunicar' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Registrar uma ausência',
        quem: 'Coordenação',
        passos: [
          'Em Ausências, clique em "Registrar ausência".',
          'Escolha o docente e a data: aparecem as aulas dele naquele dia. Para vários dias, preencha também "Até": as aulas aparecem separadas por dia.',
          'Marque as aulas afetadas e informe um motivo operacional, sem dados pessoais ou médicos (ex.: "Participação em evento").',
          'Em Comunicar, envie ao docente a "Ciência da sua ausência": ela já orienta a procurar a Gestão de Pessoas com o motivo e o comprovante, fora do sistema.',
          'Salve: a página da ausência abre com a situação de cada horário.',
        ],
      },
      {
        titulo: 'Informar que repôs uma aula',
        quem: 'Professor',
        passos: [
          'Na tela inicial, abra "Reposições de aulas para informar" (ou acesse /reposicoes).',
          'Na aula reposta, clique em "Informar que repus" e escolha a data. O formulário em anexo e a observação são opcionais.',
          'Se preferir, envie o formulário pelo seu e-mail institucional para a Coordenação (cctrc.boaviagem@ifce.edu.br): vale do mesmo jeito.',
          'A Coordenação dá ciência; a aula sai da lista de pendências e passa a contar como dada no diário.',
        ],
      },
      {
        titulo: 'Conferir as reposições',
        quem: 'Coordenação',
        passos: [
          'Na tela inicial, abra "Reposições informadas para dar ciência" ou entre em Reposição de aulas.',
          'Confira a data e baixe o formulário, se houver, e clique em "Dar ciência".',
          'Para uma reposição que o docente não informou, use "Registrar reposição"; use "Desfazer registro" se foi por engano.',
        ],
      },
      {
        titulo: 'Decidir a ocupação dos horários',
        quem: 'Coordenação',
        passos: [
          'Em "Decidir a ocupação dos horários", escolha para cada horário: substituto sugerido, adiantamento de aula, dispensa ou decidir depois.',
          'Opcional: em "Convites de substituição", convide um ou mais docentes; quem aceitar primeiro assume o horário.',
          'Confira "Refeições da turma neste dia": dispensas podem cancelar lanche ou almoço, com aviso à CAE.',
          'Em "Mensagens prontas", copie cada texto para o e-mail ou WhatsApp e clique em "Já enviei: registrar".',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'ausencias-lista.jpg',
        alt: 'Lista de ausências com data, turma, disciplina, docente e situação.',
        legenda: 'Lista de ausências e a situação de cada uma.',
        captura: { rota: '/ausencias', perfil: 'coordenacao' },
      },
      {
        arquivo: 'ausencias-detalhe.jpg',
        alt: 'Página de uma ausência com a situação por horário, o formulário de cobertura, convites, refeições e mensagens prontas.',
        legenda: 'Página da ausência: cobertura, convites, refeições e mensagens prontas.',
        captura: { rota: '/ausencias', perfil: 'coordenacao', clicar: 'a[href^="/ausencias/c"]', paginaInteira: true },
      },
      {
        arquivo: 'reposicoes-lista.jpg',
        alt: 'Lista de reposições de aulas com prazo, situação e o formulário opcional.',
        legenda: 'Reposições: o docente informa, a Coordenação dá ciência.',
        captura: { rota: '/reposicoes', perfil: 'coordenacao' },
      },
    ],
    duvidas: [
      { pergunta: 'Posso registrar uma ausência que já aconteceu?', resposta: 'Sim, até 30 dias para trás, e ausências planejadas até um ano à frente.' },
      { pergunta: 'O docente avisou que não vai mais faltar.', resposta: 'Na página da ausência, use "Cancelar registro". Os avisos de refeição são desfeitos e a CAE vê que tudo volta ao normal.' },
      { pergunta: 'Por que não posso escrever o motivo real da falta?', resposta: 'Por privacidade (LGPD): o sistema e as mensagens trazem só um motivo operacional. Atestados e motivos pessoais ficam nos sistemas oficiais.' },
      { pergunta: 'E o atestado ou o motivo da ausência do docente?', resposta: 'O docente trata direto com a Coordenadoria de Gestão de Pessoas (CGP, cgp.boaviagem@ifce.edu.br): informa o motivo e entrega o comprovante (por exemplo, atestado médico). Isso não passa pelo SGC-Redes nem pela Coordenação do curso; a mensagem de ciência da ausência traz essa orientação.' },
      { pergunta: 'O que é o selo "Informada pelo docente"?', resposta: 'O próprio docente informou a ausência em Minha grade. Dê ciência a ele pela mensagem pronta e decida a ocupação dos horários, como num registro feito pela Coordenação.' },
    ],
    relacionados: ['grade', 'alimentacao', 'comunicacao'],
  },
  {
    id: 'alimentacao',
    titulo: 'Alimentação',
    resumo: 'Avisos de refeição por turma (lanches e almoço), urgência, ciência da CAE e comunicação.',
    permissao: 'alimentacao:ver',
    rota: '/alimentacao',
    capacidades: [
      'Ver, por data, os avisos de cancelamento ou acréscimo de lanche da manhã (09:30), almoço (12:00) e lanche da tarde (15:00).',
      'Classificar a urgência pela antecedência: 🟢 24h ou mais, 🟡 imprevisto (4h a 24h), 🔴 emergência (menos de 4h).',
      'Lançar acréscimos (ex.: encontro de PEI no contraturno) e ajustar quantidades (Coordenação).',
      'Dar ciência dos avisos (Assistência Estudantil).',
      'Depois de ciência, ajuste ou acréscimo, abrir as mensagens prontas para CAE, nutricionista, Gestão e líderes de turma.',
      'Respeitar o calendário: em dia sem aula, não há refeições previstas.',
    ],
    diagrama: {
      titulo: 'Aviso de refeição',
      etapas: [
        { rotulo: 'Origem', ator: 'Sistema/Coordenação', detalhe: 'dispensa de turma ou acréscimo manual', onde: { tela: 'Ausências ou Alimentação › Acrescentar', rota: '/alimentacao/adicionar' } },
        { rotulo: 'Urgência', ator: 'Sistema', detalhe: 'verde, amarelo ou vermelho pela antecedência', onde: { tela: 'Alimentação', rota: '/alimentacao' } },
        { rotulo: 'Ciência', ator: 'Assistência Estudantil', detalhe: 'confirma no painel (a tela inicial mostra os pendentes)', onde: { tela: 'Alimentação', rota: '/alimentacao' } },
        { rotulo: 'Comunicar', ator: 'Coordenação', detalhe: 'CAE, nutricionista, Gestão, turmas', onde: { tela: 'Alimentação › Comunicar', rota: '/alimentacao/comunicar' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Acrescentar uma refeição',
        quem: 'Coordenação',
        passos: [
          'Em Alimentação, clique em "Acrescentar refeição".',
          'Escolha turma, data, refeição, quantidade e o motivo (sem dados de estudantes).',
          'Salve: o aviso vai para o painel da Assistência Estudantil e o sistema abre as mensagens prontas.',
        ],
      },
      {
        titulo: 'Dar ciência',
        quem: 'Assistência Estudantil',
        passos: ['Em Alimentação, confira os avisos pendentes do dia.', 'Clique em "Dar ciência" em cada aviso. A Coordenação vê a confirmação.'],
      },
    ],
    imagens: [
      {
        arquivo: 'alimentacao-painel.jpg',
        alt: 'Painel de alimentação com avisos por turma, refeição, quantidade e etiqueta de urgência.',
        legenda: 'Avisos de refeição do dia, com urgência e ciência da CAE.',
        captura: { rota: '/alimentacao', perfil: 'coordenacao', paginaInteira: true },
      },
      {
        arquivo: 'alimentacao-cae.jpg',
        alt: 'Painel visto pela Assistência Estudantil, com os avisos e o botão Dar ciência.',
        legenda: 'Visão da Assistência Estudantil: só refeições, sem dados pessoais.',
        captura: { rota: '/alimentacao', perfil: 'cae' },
      },
    ],
    duvidas: [
      { pergunta: 'A turma foi dispensada depois do almoço já servido.', resposta: 'Refeições cujo horário já passou não geram aviso; só as futuras afetadas.' },
      { pergunta: 'O almoço é sempre previsto?', resposta: 'Não. Os estudantes só almoçam no campus nos dias em que têm aula nos dois turnos (regime integral).' },
    ],
    relacionados: ['ausencias', 'comunicacao', 'calendario'],
  },
  {
    id: 'comunicacao',
    titulo: 'Comunicação',
    resumo: 'Mensagens prontas por e-mail ou WhatsApp, mensagem avulsa, textos-padrão, grupos e histórico.',
    permissao: 'comunicacao:enviar',
    rota: '/comunicacao',
    capacidades: [
      'Modo semiautomático: o sistema escreve a mensagem e você envia pelo e-mail institucional ou pelo WhatsApp, e registra o envio.',
      'Caixa de mensagem com Para, Assunto e Texto editáveis, botões de copiar, abrir no e-mail ou no WhatsApp e campos a preencher.',
      'Mensagem avulsa para vários destinatários: grupos e setores, grupos de docentes (todos, por turma, por ano) e pessoas.',
      'Textos-padrão por tipo de interação, com campos de substituição como {{data}} e {{codigo da turma}} — criar, editar e remover.',
      'Painel da Comunicação com atalhos (nova mensagem, resumo semanal, histórico, textos-padrão, contatos). Cadastro do e-mail e da saudação de cada grupo ou setor (CAE, CTP, Gestão, nutricionista, professores, líderes).',
      'Histórico dos envios registrados, exportável em planilha.',
      'Resumo semanal dos docentes (Mensagens periódicas): aulas da semana seguinte, mudanças e prazos do ROD, uma mensagem por docente e por semana.',
    ],
    diagrama: {
      titulo: 'Envio semiautomático',
      etapas: [
        { rotulo: 'Mensagem pronta', ator: 'Sistema', detalhe: 'texto, assunto e destinatário', onde: { tela: 'Comunicar (em cada módulo)' } },
        { rotulo: 'Revisar', ator: 'Você', detalhe: 'editar, preencher campos, escolher texto-padrão', onde: { tela: 'Comunicação › Textos-padrão', rota: '/comunicacao/modelos' } },
        { rotulo: 'Enviar', ator: 'Você', detalhe: 'e-mail institucional ou WhatsApp', onde: { tela: 'botões Abrir e-mail / WhatsApp' } },
        { rotulo: 'Registrar', ator: 'Você', detalhe: '"Já enviei: registrar" guarda no histórico', onde: { tela: 'Comunicação › Histórico', rota: '/comunicacao/historico' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Enviar o resumo semanal aos docentes',
        quem: 'Coordenação',
        passos: [
          'Na sexta-feira, em Comunicação, abra "Mensagens periódicas".',
          'Confira o texto de cada docente (aulas, mudanças e prazos), copie ou abra no e-mail/WhatsApp e envie.',
          'Clique em "Já enviei: registrar": o docente sai da fila da semana.',
        ],
      },
      {
        titulo: 'Enviar uma mensagem avulsa',
        quem: 'Coordenação',
        passos: [
          'Em Comunicação, clique em "Nova mensagem" e escolha um texto-padrão: os destinatários sugeridos já vêm marcados (você pode mudar).',
          'Marque os destinatários: grupos e setores, grupos de docentes ou pessoas.',
          'Preencha os campos do texto (turma, disciplina, data e hora têm listas e seletores).',
          'Clique em "Gerar mensagens": sai uma caixa por destinatário. Copie ou abra no e-mail/WhatsApp, envie e registre.',
        ],
      },
      {
        titulo: 'Criar ou editar um texto-padrão',
        quem: 'Coordenação',
        passos: [
          'Em Comunicação › Textos-padrão, clique em "Novo texto-padrão" ou edite um existente.',
          'Escolha o tipo de interação, os destinatários sugeridos, o assunto e o texto.',
          'Use os botões de variáveis para inserir campos como {{data}}; a página explica como cada campo é preenchido.',
        ],
      },
      {
        titulo: 'Cadastrar o e-mail de um setor',
        quem: 'Coordenação',
        passos: ['Em Comunicação › Contatos e e-mails, abra o setor e informe o e-mail institucional e a saudação ("prezados(as) colegas da Assistência Estudantil").', 'As próximas mensagens já saem com o destinatário e a saudação.'],
      },
    ],
    imagens: [
      {
        arquivo: 'comunicacao-painel.jpg',
        alt: 'Painel da Comunicação com atalhos para nova mensagem, histórico, contatos, textos-padrão e mensagens periódicas.',
        legenda: 'Painel da Comunicação: atalhos para cada tarefa.',
        captura: { rota: '/comunicacao', perfil: 'coordenacao', paginaInteira: true },
      },
      {
        arquivo: 'comunicacao-avulsa.jpg',
        alt: 'Formulário de mensagem avulsa com texto-padrão, destinatários, campos do texto e o botão Gerar mensagens.',
        legenda: 'Mensagem avulsa: texto-padrão, vários destinatários e campos com listas e datas.',
        captura: { rota: '/comunicacao/nova', perfil: 'coordenacao', paginaInteira: true },
      },
      {
        arquivo: 'comunicacao-modelos.jpg',
        alt: 'Lista de textos-padrão agrupados por tipo de interação, com botões para criar e editar.',
        legenda: 'Textos-padrão editáveis, por tipo de interação.',
        captura: { rota: '/comunicacao/modelos', perfil: 'coordenacao' },
      },
      {
        arquivo: 'comunicacao-periodicas.jpg',
        alt: 'Resumo semanal dos docentes e avisos de fim de etapa e de fechamento do período.',
        legenda: 'Mensagens periódicas: resumo semanal e avisos do período.',
        captura: { rota: '/comunicacao/periodicas', perfil: 'coordenacao', paginaInteira: true },
      },
    ],
    duvidas: [
      { pergunta: 'O sistema envia as mensagens sozinho?', resposta: 'Não, por padrão. Ele prepara e você envia: assim nada sai sem revisão. O envio automático pelo WhatsApp depende de configuração da TI.' },
      { pergunta: 'O que significa um campo entre chaves, como {{nome}}?', resposta: 'É um campo a preencher. Use "Substituir no texto" na caixa da mensagem ou edite à mão antes de enviar.' },
    ],
    relacionados: ['ausencias', 'alimentacao', 'calendario', 'diarios'],
  },
  {
    id: 'ppe',
    titulo: 'PPE / PEI',
    resumo: 'Progressão Parcial de Estudos: registro, modalidade, Plano de Estudo Individual e impressão.',
    permissao: 'ppe:ver',
    rota: '/ppe',
    capacidades: [
      'Registrar, por semestre, os estudantes e os componentes em PPE (Coordenação).',
      'Alertar retenção quando o estudante tem 3 ou mais componentes pendentes (Art. 115).',
      'O docente da disciplina define a modalidade: PEI ou Dependência (Arts. 117–118).',
      'Preencher o PEI no modelo do campus, com trava de 30% da carga horária (Art. 117 §1º) e prática obrigatória quando a disciplina exige (Art. 121).',
      'Cronograma de encontros, com cópia de outro PEI da mesma disciplina (G09).',
      'Marcar os encontros realizados: só dá para marcar o encontro cuja data já chegou (encontro futuro fica bloqueado). A tela inicial do docente lembra os que já passaram e avisa quando é hora de lançar o resultado (fim do cronograma ou do prazo prorrogado). A prorrogação precisa ser depois do último encontro.',
      'A Coordenação vê na tela inicial as PPE com resultado à espera do lançamento no sistema acadêmico (Art. 125) e as que aguardam o docente.',
      'Acompanhar a situação: em andamento, prorrogado, aprovado, reprovado, lançado no acadêmico. Imprimir o PEI.',
      'Visível também à CTP e ao Conselho de Classe (Art. 127).',
      'Mensagens prontas de cada momento (Coordenação): pedir ao docente a definição da modalidade; avisar estudante e CTP da modalidade, do PEI pronto (com o cronograma de encontros), da prorrogação do prazo (Art. 124) e do resultado. Ao prorrogar, a Coordenação vai direto às mensagens.',
    ],
    diagrama: {
      titulo: 'Ciclo da PPE',
      etapas: [
        { rotulo: 'Registro', ator: 'Coordenação', detalhe: 'estudante e componente pendente', onde: { tela: 'PPE / PEI › Registrar', rota: '/ppe/nova' } },
        { rotulo: 'Modalidade', ator: 'Professor', detalhe: 'PEI ou Dependência (aparece na tela inicial do docente)', onde: { tela: 'Minhas PPE / PEI', rota: '/ppe?escopo=minhas' } },
        { rotulo: 'PEI', ator: 'Professor', detalhe: 'objetivos, conteúdos, carga e encontros', onde: { tela: 'PPE › detalhe' } },
        { rotulo: 'Encontros', ator: 'Professor', detalhe: 'marca os realizados; a tela inicial lembra os que já passaram', onde: { tela: 'PPE › Encontros realizados' } },
        { rotulo: 'Resultado', ator: 'Professor', detalhe: 'aprovado ou reprovado ao fim do cronograma (ou prorrogação, Art. 124)', onde: { tela: 'PPE › Situação' } },
        { rotulo: 'Comunicar', ator: 'Coordenação', detalhe: 'estudante e CTP recebem o resultado', onde: { tela: 'PPE › Comunicar' } },
        { rotulo: 'Lançamento', ator: 'Coordenação', detalhe: 'lança no acadêmico e marca aqui (Art. 125)', onde: { tela: 'PPE / PEI', rota: '/ppe' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Registrar uma PPE',
        quem: 'Coordenação',
        passos: ['Em PPE / PEI, clique em "Registrar PPE".', 'Informe semestre, estudante, matrícula e componente.', 'Com 3 ou mais componentes no semestre, o sistema mostra o alerta de retenção.'],
      },
      {
        titulo: 'Definir a modalidade e preencher o PEI',
        quem: 'Professor',
        passos: [
          'Em PPE / PEI aparecem as PPEs das disciplinas que você leciona.',
          'Abra o registro e escolha PEI ou Dependência.',
          'No PEI, preencha carga horária (até 30% da disciplina), horas presenciais e práticas, objetivos, conteúdos, critérios e o cronograma.',
          'Salve e use "Imprimir" para gerar o documento para assinatura.',
        ],
      },
      {
        titulo: 'Acompanhar e encerrar o PEI',
        quem: 'Professor',
        passos: [
          'Depois de cada encontro, abra a PPE e marque-o em "Encontros realizados". A tela inicial lembra os encontros que já passaram sem marca.',
          'Ao fim do cronograma (ou do prazo prorrogado, Art. 124), a tela inicial mostra "PEI prontos para lançar o resultado".',
          'Em "Situação", escolha Aprovado ou Reprovado e informe a nota, se houver.',
          'A Coordenação avisa o estudante e a CTP e, depois de lançar no sistema acadêmico, marca "Lançado no acadêmico" (Art. 125).',
        ],
      },
      {
        titulo: 'Comunicar a PPE',
        quem: 'Coordenação',
        passos: [
          'Abra a PPE e clique em "Ver mensagens prontas": o sistema escolhe o texto do momento (definir modalidade, modalidade definida, PEI pronto ou resultado).',
          'Aguardando o docente: a mensagem vai para quem leciona a disciplina no ano, sem o nome do estudante.',
          'Depois: uma mensagem para o estudante (digite o e-mail dele ou escolha o contato no WhatsApp) e outra para a CTP.',
          'Registre cada envio. Quando a PPE muda de momento, as mensagens mudam e podem ser enviadas de novo.',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'ppe-lista.jpg',
        alt: 'Lista de PPEs do semestre com estudante, componente, modalidade, situação e alerta de retenção.',
        legenda: 'PPEs do semestre e alertas de retenção.',
        captura: { rota: '/ppe', perfil: 'coordenacao' },
      },
      {
        arquivo: 'ppe-pei.jpg',
        alt: 'Formulário do Plano de Estudo Individual com carga horária, objetivos, conteúdos e cronograma de encontros.',
        legenda: 'Plano de Estudo Individual no modelo do campus.',
        captura: { rota: '/ppe', perfil: 'coordenacao', clicar: 'a[href^="/ppe/c"]', paginaInteira: true },
      },
    ],
    duvidas: [
      { pergunta: 'O sistema não deixa salvar o PEI.', resposta: 'Confira a carga horária: o PEI não pode passar de 30% da carga da disciplina, e disciplinas com prática exigem horas práticas.' },
      { pergunta: 'Vários estudantes na mesma disciplina precisam de PEI.', resposta: 'É um PEI por estudante. Preencha o primeiro e copie o cronograma para os demais.' },
    ],
    relacionados: ['alimentacao', 'privacidade'],
  },
  {
    id: 'ppi',
    titulo: 'PPI (40 horas)',
    resumo: 'Lançamento e auditoria das atividades da Prática Profissional Integrada, com os tetos do Manual 2022.',
    permissao: ['ppi:ver', 'ppi:fichas'],
    rota: '/ppi',
    capacidades: [
      'Abrir a solicitação de PPI de um estudante e lançar as atividades com comprovante (só a Coordenação, G11).',
      'Aplicar automaticamente os tetos de quantidade e de horas de cada uma das 32 categorias dos 6 grupos.',
      'Impedir que o mesmo certificado conte duas vezes na solicitação.',
      'Mostrar o progresso até as 40 horas e marcar a solicitação como em análise, deferida ou indeferida.',
      'Gerar a ficha "Solicitação de Prática Profissional Integrada" para assinatura.',
      'Ao deferir ou indeferir, abrir as mensagens prontas para o estudante e a CTP (e-mail ou WhatsApp), com as horas e o motivo.',
      'Enviar à CCA (secretaria escolar) o apanhado geral por turma, só com os totais, em "Resumo para a CCA": a mensagem não leva nomes nem matrículas.',
      'Emitir as fichas de PPI que contabilizam as horas de cada estudante: uma por estudante ou o arquivo com as fichas de toda a turma, em "Fichas por turma". A Coordenação e a CCA podem emitir; cada emissão em lote fica na auditoria.',
      'Declarar uma atividade coletiva da turma (categoria do Manual e horas por estudante) em "Declarações coletivas": o docente cadastra, a Coordenação aprova e a atividade entra na ficha de cada estudante da turma, com a marca "coletiva". É possível excluir estudantes pela matrícula e anular com motivo; tudo fica na auditoria.',
    ],
    diagrama: {
      titulo: 'Auditoria de PPI',
      etapas: [
        { rotulo: 'Solicitação', ator: 'Coordenação', detalhe: 'estudante, matrícula e turma', onde: { tela: 'PPI › Nova', rota: '/ppi/nova' } },
        { rotulo: 'Atividades', ator: 'Coordenação', detalhe: 'categoria, comprovante, quantidade', onde: { tela: 'PPI › detalhe' } },
        { rotulo: 'Tetos', ator: 'Sistema', detalhe: 'horas validadas pelo Manual 2022', onde: { tela: 'PPI › detalhe' } },
        { rotulo: 'Decisão e ficha', ator: 'Coordenação', detalhe: 'deferir, avisar e imprimir', onde: { tela: 'PPI › Comunicar / Ficha' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Auditar uma solicitação',
        quem: 'Coordenação',
        passos: [
          'Em PPI, clique em "Nova solicitação" ou busque o estudante por nome ou matrícula.',
          'Em "Lançar atividade", escolha a categoria, informe o comprovante, o código do certificado, a data e a quantidade.',
          'O sistema calcula as horas validadas respeitando os tetos; acompanhe o total até 40h.',
          'Atualize a situação e gere a ficha para assinatura.',
        ],
      },
      {
        titulo: 'Avisar o estudante e a CTP da decisão',
        quem: 'Coordenação',
        passos: [
          'Ao deferir ou indeferir, o sistema abre "Comunicar a decisão da PPI" (o link também fica no topo da solicitação).',
          'Na caixa do estudante, digite o e-mail dele (estudantes não têm cadastro) ou abra no WhatsApp e escolha o contato.',
          'A mensagem da CTP já vem com o e-mail do grupo cadastrado em Comunicação.',
          'Depois de enviar, clique em "Já enviei: registrar" para guardar no histórico.',
        ],
      },
      {
        titulo: 'Declarar uma atividade coletiva da turma',
        quem: 'Docente ou Coordenação',
        passos: [
          'Em PPI, clique em "Declarações coletivas" e preencha o formulário "Nova declaração".',
          'Escolha a turma, a categoria do Manual, a data, as horas por estudante e o texto da atividade; o responsável é você.',
          'A declaração do docente fica pendente; a da Coordenação já nasce aprovada.',
          'A Coordenação aprova: a atividade entra nas solicitações abertas da turma e as horas são recalculadas respeitando os tetos.',
          'Para tirar alguém, informe a matrícula em "Excluir estudantes"; para desfazer tudo, anule com o motivo (mínimo de 10 caracteres).',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'ppi-solicitacao.jpg',
        alt: 'Solicitação de PPI com o total de horas validadas, a lista de atividades e o formulário de lançamento.',
        legenda: 'Solicitação de PPI: atividades, horas validadas e progresso até 40h.',
        captura: { rota: '/ppi', perfil: 'coordenacao', clicar: 'a[href^="/ppi/c"]', paginaInteira: true },
      },
    ],
    duvidas: [{ pergunta: 'Lancei 10 horas e o sistema validou menos.', resposta: 'Cada categoria tem teto de quantidade e de horas (Manual 2022); o excedente não conta.' }],
    relacionados: ['relatorios'],
  },
  {
    id: 'diarios',
    titulo: 'Diários',
    resumo: 'Aulas dadas presumidas pela grade e pelo calendário, correção das exceções, conferência por amostra e lembrete ao docente.',
    permissao: ['diarios:ver-proprios', 'diarios:acompanhar'],
    rota: '/diarios',
    capacidades: [
      'Ver, por oferta (turma × disciplina × professor), as aulas previstas e ministradas e a situação do diário.',
      'As aulas ministradas são presumidas pela grade nos dias letivos já decorridos (etiqueta "automático"): o docente não precisa lançar nada, e só as exceções são corrigidas.',
      'Corrigir o valor (ele passa a "manual") e voltar ao automático quando a exceção acabar.',
      'Conferir por amostra com o diário do sistema acadêmico, em "Conferir com o sistema acadêmico".',
      'Ordenar do que precisa de atenção ao que está em dia (semáforo); amarelo também quando a grade não comporta as aulas previstas até o fim do período.',
      'A coluna "Folga da grade restante" diz se as aulas que a grade ainda comporta fecham a carga prevista (sobram X ou faltam X). No detalhe do diário, a Coordenação vê as ausências da disciplina e as reposições pendentes, que explicam parte do atraso.',
      'Registrar a situação do diário e enviar lembrete ao docente por e-mail ou WhatsApp (Coordenação).',
      'O professor vê os próprios diários. A CCA (secretaria escolar do curso) acompanha todos os diários, só para consulta.',
      'Mostra quantos dias do semestre já correram, para ter uma ideia de quanto os diários já deveriam ter avançado.',
      'O valor lançado à mão vale como ponto de partida (com a data): dali em diante as aulas seguem a grade. "Voltar ao automático" descarta esse ponto de partida.',
    ],
    diagrama: {
      titulo: 'Acompanhar os diários',
      etapas: [
        { rotulo: 'Datas do semestre', ator: 'Coordenação', detalhe: 'base para as aulas esperadas (a tela inicial avisa se faltar)', onde: { tela: 'Calendário › Etapas', rota: '/calendario/etapas' } },
        { rotulo: 'Aulas presumidas', ator: 'Sistema', detalhe: 'grade × dias letivos até ontem, menos as dispensas sem reposição', onde: { tela: 'Diários', rota: '/diarios' } },
        { rotulo: 'Conferência', ator: 'Coordenação', detalhe: 'por amostra, com o acadêmico; diferença vira valor manual', onde: { tela: 'Diários › Conferência', rota: '/diarios/conferencia' } },
        { rotulo: 'Semáforo', ator: 'Sistema', detalhe: 'em dia, atenção (grade curta) ou atrasado (marcado pela Coordenação)', onde: { tela: 'Diários', rota: '/diarios' } },
        { rotulo: 'Lembrete', ator: 'Coordenação', detalhe: 'mensagem pronta ao docente, registrada', onde: { tela: 'Diários › disciplina' } },
        { rotulo: 'Lançamento', ator: 'Professor', detalhe: 'atualiza o diário no acadêmico; vê os seus em Meus diários', onde: { tela: 'Meus diários', rota: '/diarios?escopo=meus' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Conferir os diários por amostra',
        quem: 'Coordenação',
        passos: [
          'Em Diários, abra "Conferir com o sistema acadêmico".',
          'Compare o presumido com o número do diário no acadêmico e digite o valor de cada disciplina da amostra.',
          'Clique em "Conferir": valor igual mantém o automático; diferente vira manual. Marque "em dia" conforme o acadêmico.',
        ],
      },
      {
        titulo: 'Cobrar um diário atrasado',
        quem: 'Coordenação',
        passos: ['Em Diários, abra a oferta em atenção.', 'Atualize a situação, se for o caso.', 'Em "Lembrete ao docente", copie a mensagem pronta, envie e registre.'],
      },
    ],
    imagens: [
      {
        arquivo: 'diarios-lista.jpg',
        alt: 'Lista de diários com turma, disciplina, professor, aulas previstas e ministradas e a cor do semáforo.',
        legenda: 'Semáforo de diários.',
        captura: { rota: '/diarios', perfil: 'coordenacao' },
      },
      {
        arquivo: 'diarios-conferencia.jpg',
        alt: 'Conferência dos diários com aulas presumidas e ministradas por oferta.',
        legenda: 'Conferência dos diários: o presumido pela grade e o informado pelo docente.',
        captura: { rota: '/diarios/conferencia', perfil: 'coordenacao' },
      },
    ],
    duvidas: [
      { pergunta: 'De onde vêm as aulas previstas?', resposta: 'Da grade e das datas dos semestres cadastradas no calendário.' },
      { pergunta: 'O docente precisa lançar as aulas?', resposta: 'Não. As aulas são presumidas dadas pela grade; só as exceções (ausências, dispensas sem reposição) mudam o valor. A aula de hoje só conta a partir de amanhã.' },
    ],
    relacionados: ['comunicacao', 'calendario'],
  },
  {
    id: 'processos',
    titulo: 'Processos SEI',
    resumo: 'Quadro (kanban) de processos e atendimentos: aproveitamentos, transferências, estágios e mediações.',
    permissao: 'kanban:ver',
    rota: '/processos',
    capacidades: [
      'Acompanhar processos em 4 colunas: Novo, Com professor, Aguardando retorno, Concluído.',
      'Registrar número SEI, prazo, tipo (etiqueta) e descrição.',
      'Filtrar por etiqueta e mover os cartões entre colunas.',
      'Marcar itens sigilosos (orientação e mediação), visíveis só à Coordenação.',
    ],
    diagrama: {
      titulo: 'Colunas do quadro',
      etapas: [
        { rotulo: 'Novo', ator: 'Coordenação', onde: { tela: 'Processos › Novo', rota: '/processos/novo' } },
        { rotulo: 'Com professor', ator: 'Docente', onde: { tela: 'Processos', rota: '/processos' } },
        { rotulo: 'Aguardando retorno', ator: 'Interessado/setor', detalhe: 'a tela inicial avisa prazos em 3 dias e vencidos', onde: { tela: 'Processos', rota: '/processos' } },
        { rotulo: 'Concluído', ator: 'Coordenação', onde: { tela: 'Processos', rota: '/processos' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Cadastrar e acompanhar um processo',
        quem: 'Coordenação',
        passos: ['Em Processos SEI, clique em "Novo item".', 'Informe título, tipo, número SEI, prazo e, se preciso, marque "sigiloso".', 'Mova o cartão de coluna conforme o andamento.'],
      },
    ],
    imagens: [
      {
        arquivo: 'processos-quadro.jpg',
        alt: 'Quadro de processos com quatro colunas e cartões com título, tipo, número SEI e prazo.',
        legenda: 'Quadro de processos SEI.',
        captura: { rota: '/processos', perfil: 'coordenacao', paginaInteira: true },
      },
    ],
    duvidas: [{ pergunta: 'A CTP vê os itens sigilosos?', resposta: 'Não. Itens sigilosos aparecem só para a Coordenação (Art. 22, VIII).' }],
    relacionados: ['privacidade'],
  },
  {
    id: 'inclusao',
    titulo: 'Inclusão: PEI-AC',
    resumo: 'Fluxo, prazos e modelos dos documentos do PEI-AC (Resolução 142) para anexar ao processo no SEI.',
    permissao: 'inclusao:ver',
    rota: '/inclusao',
    capacidades: [
      'Consultar o processo do PEI-AC passo a passo (identificação, termo, comitê, plano, pareceres, conselho de classe e certificação) e quem faz cada etapa.',
      'Ver os prazos da Resolução 142 (30 dias, 5, 15 e 20 dias úteis, por etapa, bimestral e semestral) e o artigo de cada um.',
      'Preencher os modelos dos Anexos II (identificação espontânea), III (termo do NAPNE), VII (PEI-AC), VIII (parecer descritivo) e XII (relatório do conselho de classe) e gerar o PDF para o SEI.',
      'O que você digita nos modelos fica só no seu navegador: não é enviado nem guardado no sistema. Gere o PDF antes de fechar a página.',
      'Não digite diagnóstico, CID, CPF nem endereço: o plano trata da necessidade pedagógica (a Resolução dispensa o laudo, Art. 11).',
    ],
    diagrama: {
      titulo: 'Do modelo ao SEI',
      etapas: [
        { rotulo: 'Escolher o modelo', ator: 'Quem produz o documento', detalhe: 'Anexo II, III, VII, VIII ou XII', onde: { tela: 'Inclusão (PEI-AC)', rota: '/inclusao' } },
        { rotulo: 'Preencher', ator: 'Quem produz o documento', detalhe: 'no navegador; nada é guardado no sistema' },
        { rotulo: 'Gerar o PDF', ator: 'Quem produz o documento', detalhe: 'Imprimir › Salvar como PDF' },
        { rotulo: 'Anexar ao SEI', ator: 'Quem produz o documento', detalhe: 'no processo do estudante, com acesso restrito (Art. 12 e 26)' },
      ],
    },
    fluxos: [
      {
        titulo: 'Produzir um documento para o SEI',
        quem: 'Coordenação, docentes, CTP e Direção',
        passos: ['Em Inclusão (PEI-AC), abra o documento desejado.', 'Preencha os campos; a prévia aparece abaixo.', 'Clique em "Imprimir / salvar em PDF" e escolha "Salvar como PDF".', 'Anexe o PDF ao processo do estudante no SEI, com acesso restrito.'],
      },
    ],
    imagens: [],
    duvidas: [
      { pergunta: 'O sistema guarda o que eu digito nos modelos?', resposta: 'Não. O texto fica só no seu navegador, até você fechar a página. Por isso gere o PDF antes de sair.' },
      { pergunta: 'Por que não há campo de diagnóstico ou CID?', resposta: 'A Resolução 142 não exige laudo (Art. 11) e o dado de saúde de estudante é sigiloso (Art. 12 e LGPD). Descreva a necessidade pedagógica, não a doença.' },
      { pergunta: 'Este "PEI-AC" é o mesmo "PEI" de PPE / PEI?', resposta: 'Não. O PEI da PPE é o Plano de Estudo Individual da progressão parcial (ROD). O PEI-AC é o plano de acessibilidade curricular da Resolução 142.' },
    ],
    relacionados: ['calendario', 'privacidade'],
  },
  {
    id: 'relatorios',
    titulo: 'Relatórios',
    resumo: 'Números consolidados de ausências, cobertura, alimentação, PPE e PPI, em tela, PDF e planilha.',
    permissao: 'relatorios:ver',
    rota: '/relatorios',
    capacidades: [
      'Ausências por mês: aulas perdidas, substituídas, adiantadas, dispensadas, sem decisão e taxa de cobertura.',
      'Avisos de refeição por urgência; PPE por situação e alertas de retenção; PPI por situação e metas atingidas.',
      'Pontos de atenção no alto da página (e na tela inicial da Direção e da CTP): ausências futuras sem decisão, reposições vencidas, diários atrasados, disciplinas com a grade curta e turmas com várias dispensas, com link para a tela onde a Coordenação age.',
      'Só números agregados, sem nomes de estudantes nem motivos (LGPD).',
      'Imprimir/salvar em PDF e exportar em planilha.',
    ],
    diagrama: {
      titulo: 'Gerar um relatório',
      etapas: [
        { rotulo: 'Ano letivo', ator: 'Coordenação/CTP/Direção', detalhe: 'escolhe o ano', onde: { tela: 'Relatórios', rota: '/relatorios' } },
        { rotulo: 'Consolidação', ator: 'Sistema', detalhe: 'faltas, substituições, PPE e PPI, sem dados sensíveis', onde: { tela: 'Relatórios', rota: '/relatorios' } },
        { rotulo: 'Saída', ator: 'Você', detalhe: 'PDF para impressão ou planilha (.xlsx/.csv)', onde: { tela: 'Relatórios › Imprimir', rota: '/relatorios/imprimir' } },
      ],
    },
    fluxos: [{ titulo: 'Gerar o relatório do ano', quem: 'Coordenação, CTP e Direção', passos: ['Em Relatórios, escolha o ano e clique em "Ver".', 'Use "Imprimir / PDF" ou "Exportar planilha".'] }],
    imagens: [
      {
        arquivo: 'relatorios.jpg',
        alt: 'Relatório consolidado com a tabela mensal de ausências e cobertura e os quadros de alimentação, PPE e PPI.',
        legenda: 'Relatório consolidado do ano.',
        captura: { rota: '/relatorios', perfil: 'direcao', paginaInteira: true },
      },
    ],
    duvidas: [],
    relacionados: ['planilhas'],
  },
  {
    id: 'cadastros',
    titulo: 'Cadastros: usuários, turmas, disciplinas e ofertas',
    resumo: 'Base do sistema: pessoas, turmas, matriz curricular e distribuição das disciplinas aos professores.',
    permissao: 'usuarios:gerenciar',
    rota: '/usuarios',
    capacidades: [
      'Buscar nas listas: Usuários, Disciplinas, PPE, Ausências e PPI têm campo de busca (nome, e-mail, matrícula, disciplina; sem diferenciar acento) e, nas listas longas, páginas de 50.',
      'Começar um ano a partir do anterior: em Ofertas, num ano sem nenhuma oferta, "Copiar do ano anterior" leva as disciplinas com o mesmo professor e turma (e, se marcado, a grade de horários). Ficam de fora e são listadas as que têm professor sem acesso ativo, disciplina ou turma desativada.',
      'Usuários: cadastrar um a um (com máscara de telefone) ou em lote por planilha; gerar senha provisória; desativar (encerra as sessões na hora).',
      'Turmas: código, ano do curso, estudantes ativos e médias de refeição.',
      'Disciplinas: matriz curricular com núcleo, ano, semestre, carga horária, exigência de prática e programa; importação por planilha.',
      'Ofertas: distribuir as disciplinas de cada turma aos professores por ano letivo, arrastando o docente da lista lateral (com a carga semanal já alocada) ou por planilha (o modelo já traz a matriz).',
    ],
    diagrama: {
      titulo: 'Ordem dos cadastros no início do ano',
      etapas: [
        { rotulo: 'Usuários', ator: 'Coordenação', detalhe: 'professores, setores e quem também leciona', onde: { tela: 'Cadastros › Usuários', rota: '/usuarios' } },
        { rotulo: 'Turmas', ator: 'Coordenação', detalhe: 'confere estudantes e médias', onde: { tela: 'Cadastros › Turmas', rota: '/turmas' } },
        { rotulo: 'Disciplinas', ator: 'Coordenação', detalhe: 'matriz já vem cadastrada', onde: { tela: 'Cadastros › Disciplinas', rota: '/disciplinas' } },
        { rotulo: 'Ofertas', ator: 'Coordenação', detalhe: 'professor de cada disciplina (a tela inicial conta as que faltam)', onde: { tela: 'Cadastros › Ofertas', rota: '/ofertas' } },
        { rotulo: 'Grade', ator: 'Coordenação', detalhe: 'horários do semestre', onde: { tela: 'Operação › Grade', rota: '/grade' } },
        { rotulo: 'Calendário', ator: 'Coordenação', detalhe: 'etapas, semestres, eventos e sábados', onde: { tela: 'Calendário › Etapas', rota: '/calendario/etapas' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Cadastrar professores em lote',
        quem: 'Coordenação',
        passos: [
          'Em Usuários, clique em "Importar planilha" e baixe o modelo.',
          'Preencha nome, e-mail institucional, perfil, SIAPE e WhatsApp (opcionais). O sistema aceita .xlsx e .csv (separado por ponto e vírgula, vírgula ou tabulação).',
          'Envie, confira a prévia e confirme. As senhas provisórias aparecem uma única vez, com opção de baixar.',
        ],
      },
      {
        titulo: 'Distribuir as disciplinas do ano',
        quem: 'Coordenação',
        passos: [
          'Em Ofertas, escolha o ano e clique em "Distribuir disciplinas" da turma.',
          'Arraste um professor da lista lateral até a disciplina (ou escolha na caixa) e salve. A lista mostra a carga semanal de cada docente: o que já tem em outras turmas e cursos e o que soma nesta turma. Ou use "Importar planilha": o modelo já traz as disciplinas da matriz de cada turma.',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'cadastros-usuarios.jpg',
        alt: 'Lista de usuários com nome, e-mail, perfil, situação e último acesso, e botões para cadastrar, importar e exportar.',
        legenda: 'Usuários do sistema.',
        captura: { rota: '/usuarios', perfil: 'coordenacao' },
      },
      {
        arquivo: 'cadastros-ofertas.jpg',
        alt: 'Distribuição de disciplinas de uma turma com uma lista de professores para cada disciplina.',
        legenda: 'Distribuição das disciplinas aos professores.',
        captura: { rota: '/ofertas', perfil: 'coordenacao', clicar: 'a[href^="/ofertas/c"]', paginaInteira: true },
      },
    ],
    duvidas: [{ pergunta: 'Como desligo o acesso de quem saiu do campus?', resposta: 'Em Usuários, abra a pessoa e desative. O histórico continua, mas o acesso é encerrado na hora.' }],
    relacionados: ['grade', 'planilhas'],
  },
  {
    id: 'planilhas',
    titulo: 'Planilhas, impressão e PDF',
    resumo: 'Importar e exportar dados em planilha e gerar PDF do calendário, das grades e dos relatórios.',
    permissao: null,
    capacidades: [
      'Exportar em .xlsx ou .csv: usuários, turmas, disciplinas, ofertas, grade, calendário, ausências, relatórios e histórico de comunicação (conforme o perfil).',
      'Importar por planilha, sempre com prévia antes de gravar: usuários, disciplinas, ofertas, grade, calendário e sábados letivos.',
      'O formato de exportação é o mesmo da importação: baixe, edite e envie de volta.',
      'Imprimir ou salvar em PDF: calendário do ano, grades (uma turma ou todas), relatórios, PEI e ficha de PPI.',
      'Exportações com dados pessoais ficam registradas na auditoria.',
    ],
    diagrama: {
      titulo: 'Importação com prévia',
      etapas: [
        { rotulo: 'Modelo', ator: 'Você', detalhe: 'baixe o .xlsx ou .csv', onde: { tela: 'Importar planilha (em cada cadastro)' } },
        { rotulo: 'Preencher', ator: 'Você', detalhe: 'Excel ou LibreOffice' },
        { rotulo: 'Prévia', ator: 'Sistema', detalhe: 'criar, alterar, igual ou erro por linha', onde: { tela: 'Importar planilha' } },
        { rotulo: 'Confirmar', ator: 'Você', detalhe: 'grava tudo ou nada', onde: { tela: 'Importar planilha' } },
      ],
    },
    fluxos: [
      {
        titulo: 'Salvar em PDF',
        quem: 'Todos',
        passos: ['Clique em "Imprimir / PDF" na página desejada.', 'No navegador, use Ctrl+P e escolha "Salvar como PDF". A orientação (retrato/paisagem) já vem ajustada.'],
      },
      {
        titulo: 'Preencher a planilha (vale para todos os modelos)',
        quem: 'Coordenação',
        passos: [
          'Sempre parta do modelo baixado na própria tela de importação: ele já traz os títulos certos e, quando possível, os dados atuais.',
          'Não mude, apague nem reordene os títulos da primeira linha. Colunas com título desconhecido são ignoradas e o sistema avisa.',
          'Uma linha por item (uma pessoa, uma disciplina, um sábado…). Apague as linhas de exemplo que não forem reais; nunca deixe título no meio dos dados.',
          'Escreva datas como dd/mm/aaaa, horas só como número (80, não "80h") e use exatamente as opções da aba "Instruções" (Sim/Não, Propedêutica/Diversificada/Técnica, Segunda…Sexta).',
          'Cada modelo tem uma aba "Instruções" com o significado de cada coluna e um exemplo. Leia antes de preencher.',
          'Salve como .xlsx (Excel ou LibreOffice) ou .csv. O arquivo tem até 1 MB e 500 linhas (usuários: até 100 pessoas novas por envio); para mais, envie em partes.',
          'A planilha nunca apaga o que já está cadastrado (só a grade, no modo "Substituir", refaz as turmas presentes no arquivo).',
        ],
      },
      {
        titulo: 'Em que ordem cadastrar um ano por planilha',
        quem: 'Coordenação',
        passos: [
          '1º Usuários (professores e servidores; cada um recebe senha provisória) e Calendário do ano.',
          '2º Disciplinas (a matriz). As turmas são cadastradas na tela de Turmas.',
          '3º Ofertas: quem leciona cada disciplina em cada turma (usa o e-mail do professor).',
          '4º Grade: os horários (usa as ofertas). Por último, os sábados letivos.',
          'Cada passo só aceita o que já foi cadastrado nos anteriores; a prévia mostra o que faltar.',
        ],
      },
      {
        titulo: 'Importar uma planilha',
        quem: 'Coordenação',
        passos: [
          'Abra "Importar planilha" no módulo e baixe o modelo (ele já vem pré-preenchido quando possível).',
          'Preencha e envie o arquivo (até 1 MB e 500 linhas).',
          'Confira a prévia: linhas com erro explicam o que corrigir; nada é gravado enquanto houver erro.',
          'Clique em "Confirmar importação".',
        ],
      },
    ],
    imagens: [
      {
        arquivo: 'planilhas-importacao.jpg',
        alt: 'Página de importação do calendário com os passos: baixar o modelo, enviar a planilha e conferir a prévia.',
        legenda: 'Importação com prévia (exemplo: calendário).',
        captura: { rota: '/calendario/importar', perfil: 'coordenacao' },
      },
      {
        arquivo: 'planilhas-impressao.jpg',
        alt: 'Versão para impressão do calendário acadêmico, com cabeçalho do IFCE e os meses do ano.',
        legenda: 'Versão para impressão/PDF do calendário.',
        captura: { rota: '/calendario/imprimir', perfil: 'coordenacao' },
      },
    ],
    duvidas: [
      { pergunta: 'Meu CSV dá "Faltam colunas obrigatórias".', resposta: 'Use os títulos de coluna do modelo. O sistema aceita CSV separado por ponto e vírgula, vírgula ou tabulação, e arquivos do Excel em português.' },
      { pergunta: 'O que a prévia significa?', resposta: 'Cada linha aparece como Novo (será criada), Alterar, Sem mudança, Ignorado ou Erro. Se houver qualquer erro, nada é gravado: corrija a planilha e envie de novo.' },
      { pergunta: 'Recebi "A planilha não pôde ser aberta com segurança".', resposta: 'O arquivo declara um conteúdo muito maior do que uma planilha comum. Abra-o no Excel ou LibreOffice, salve como novo .xlsx (ou como .csv) e envie de novo.' },
      { pergunta: 'A importação apaga o que não está na planilha?', resposta: 'Não, exceto na grade com o modo "Substituir", que vale só para as turmas presentes na planilha.' },
    ],
    relacionados: ['cadastros', 'calendario', 'grade', 'relatorios'],
  },
  {
    id: 'glossario',
    titulo: 'Glossário: o que significa cada termo',
    resumo: 'Os termos usados no sistema, em linguagem simples.',
    permissao: null,
    capacidades: [
      'Oferta: a disciplina de uma turma num ano letivo com o professor que vai lecioná-la. É o que liga professor, turma, grade e diário.',
      'Grade: os horários de aula de cada turma por dia da semana e bloco (manhã e tarde).',
      'Janela livre: bloco vago entre duas aulas da turma no mesmo dia (inclusive entre a manhã e a tarde); serve para adiantar ou trocar uma aula. Manhã e tarde cheias não têm janela: o almoço não é horário da grade.',
      'Turma noturna e disciplina avulsa: a turma noturna usa só os blocos da noite; a disciplina avulsa fica fora da matriz de Redes e serve para lotar docentes nela. É daí que o sistema sabe em que dias o docente dá aula à noite.',
      'Ocupar o horário: decidir quem fica com a turma quando o professor falta (substituição, adiantamento de outra aula ou dispensa).',
      'Substituição, adiantamento e dispensa: outro professor assume o horário; uma aula posterior vem para o horário vago; ou a turma é liberada.',
      'Dia letivo: dia com aula na grade (segunda a sexta, mais os sábados ou domingos letivos), fora de feriados, recessos e suspensões.',
      'Etapa (N1 a N4): cada uma das quatro partes do ano, com 50 dias letivos; as duas primeiras formam o 1º semestre e as duas últimas, o 2º.',
      'Sábado letivo: sábado com aula, que segue a grade de um dia da semana (por exemplo, a da terça-feira).',
      'Dia emprensado: dia útil entre um feriado e o fim de semana (segunda antes de um feriado de terça, sexta depois de um feriado de quinta), que costuma virar ponto facultativo.',
      'Ponto facultativo: dia em que o serviço é opcional; no calendário, conta como dia sem aula quando assim marcado.',
      'PPE: Progressão Parcial de Estudos, para quem ficou com componentes pendentes. PEI é o Plano de Estudo Individual (até 30% da carga horária); Dependência cumpre 100%.',
      'PPI: Prática Profissional Integrada; o estudante precisa somar 40 horas em atividades das categorias do manual.',
      'Diário: registro das aulas dadas por disciplina. O sistema presume as aulas dadas pela grade e pelo calendário; a Coordenação só corrige o que for diferente.',
      'CAE, CTP, CCA, CGP: Assistência Estudantil, Coordenação Técnico-Pedagógica, Controle Acadêmico e Gestão de Pessoas.',
    ],
    fluxos: [
      {
        titulo: 'Tirar uma dúvida de termo',
        quem: 'Todos os perfis',
        passos: ['Em qualquer tela, use "Glossário" no alto da página (ao lado de "Como funciona esta tela").', 'Procure o termo nesta lista; para ver o passo a passo da tela, abra o tópico dela na Ajuda.'],
      },
    ],
    imagens: [],
    duvidas: [],
    relacionados: ['primeiros-passos'],
  },
  {
    id: 'privacidade',
    titulo: 'Privacidade, segurança e auditoria',
    resumo: 'Como o sistema protege os dados (LGPD) e o que fica registrado na auditoria.',
    permissao: null,
    capacidades: [
      'Cada perfil vê só o necessário (minimização de dados): a Assistência Estudantil, por exemplo, vê apenas refeições.',
      'Mensagens e registros usam motivos operacionais, sem dados médicos ou pessoais.',
      'Senhas guardadas com criptografia forte; sessões expiram após 8 horas sem uso.',
      'Auditoria (Coordenação): quem fez o quê e quando — logins, cadastros, alterações, envios e exportações —, sem guardar nomes ou senhas no registro.',
    ],
    diagrama: {
      titulo: 'Proteção dos dados em cada ação',
      etapas: [
        { rotulo: 'Acesso', ator: 'Sistema', detalhe: 'cada tela e ação confere o perfil (e a docência) da conta' },
        { rotulo: 'Ação', ator: 'Você', detalhe: 'registra, decide ou envia' },
        { rotulo: 'Auditoria', ator: 'Sistema', detalhe: 'guarda quem fez o quê e quando, sem copiar dados pessoais', onde: { tela: 'Cadastros › Auditoria', rota: '/auditoria' } },
        { rotulo: 'Mensagens', ator: 'Sistema', detalhe: 'textos sem nome de estudante quando não precisam dele' },
      ],
    },
    fluxos: [
      {
        titulo: 'Consultar a auditoria',
        quem: 'Coordenação',
        passos: ['Em Cadastros › Auditoria, filtre por ação, usuário e período.', 'Cada linha mostra data, usuário, ação e os campos alterados.'],
      },
    ],
    imagens: [
      {
        arquivo: 'privacidade-auditoria.jpg',
        alt: 'Tela de auditoria com filtros de ação, usuário e período e a lista de registros.',
        legenda: 'Registros de auditoria.',
        captura: { rota: '/auditoria', perfil: 'coordenacao' },
      },
    ],
    duvidas: [{ pergunta: 'Posso compartilhar uma planilha exportada?', resposta: 'Planilhas com dados pessoais devem ficar só com quem precisa delas para o trabalho e ser apagadas quando não forem mais necessárias.' }],
    relacionados: ['primeiros-passos'],
  },
];

export const topicoPorId = (id: string) => TOPICOS.find((t) => t.id === id) ?? null;
