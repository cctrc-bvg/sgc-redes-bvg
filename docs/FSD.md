# FSD — Functional Specification Document (Especificação Funcional)
## SGC-Redes — IFCE Campus Boa Viagem

- **Versão:** 0.3 (atualizada em 29/11/2026 com os pedidos de uso: edição da grade, disponibilidade e preferência de dias, ofertas, comunicação e calendário; ver RF01-A a RF01-D e G34 a G42)
- **Unidade:** IFCE — Campus Boa Viagem
- **Curso:** Técnico Integrado ao Ensino Médio em Redes de Computadores (3 turmas)
- **Repositório:** `github.com/cctrc-bvg`

---

## 1. Visão Geral e Objetivos
O **SGC-Redes** atua como um painel operacional complementar aos sistemas institucionais oficiais (Q-Acadêmico/SUAP, SEI e SisAE). Seu objetivo é centralizar fluxos ágeis do dia a dia da Coordenadoria de Curso que hoje dependem de planilhas isoladas, e-mails e mensagens manuais no WhatsApp.

### 1.1 Mapeamento de Atribuições (Regimento — Art. 21 e Art. 22)
| Atribuição Regimental (Art. 22) | Módulo no SGC-Redes | Fase |
| :--- | :--- | :---: |
| I, II, XXIV — Reuniões com DE/DG, avaliação e distribuição de disciplinas | Grade Semestral & Hub Gestão | 1 e 2 |
| III, IX — Estrutura curricular, programas e ementas | Catálogo de Disciplinas | 2 |
| IV, VIII — Orientação discente e mediação de conflitos prof./aluno | Kanban (Ocorrências Sigilosas) | 2 |
| V, XXIII — Aproveitamento de disciplinas e seleção de graduados/transferidos | Kanban de Processos SEI | 2 |
| VI, VII — Cobrança de carga horária e preenchimento de diários | Semáforo de Diários | 2 |
| XIII, XV — Acompanhamento de atividades científicas/culturais e optativas | Módulo PPI (40h) | 2 |
| XIX — Encaminhamento e orientação em estágios | Kanban / PPI Grupo III | 2 |
| X, XI, XVI, XVII, XVIII, XX, XXII — Bibliografia, equipamentos, estoque e labs | Módulo Infraestrutura & DAP | 3 (Futura) |
| XII, XIV, XXI — Projetos de pesquisa, encontros do curso e colação | Calendário & Atas | 3 (Futura) |

---

## 2. Perfis de Acesso (RBAC)

| Perfil | Permissões Principais | Restrições (LGPD / Minimização) |
| :--- | :--- | :--- |
| **`COORDENADOR`** | Acesso total aos módulos das Fases 1 e 2, configurações, logs de auditoria e registros sigilosos. | — |
| **`PROFESSOR`** | Visualiza grade horária, responde convites de substituição, define PPE (`PEI`/`Dependência`), preenche planos de PEI e acompanha seus diários. Informa a **preferência de dias no campus** (`preferencia:informar`) somente quando a Coordenação abre um período para ele (RF01-B). | Não visualiza ocorrências sigilosas nem dados de outros processos administrativos alheios. |
| **`CTP`** | Visualiza módulos de PPE/PEI (Art. 127 ROD), processos no Kanban e relatórios consolidados de ausências. | Sem acesso a anotações privadas marcadas como `sigiloso = true`. |
| **`DIRECAO`** | Visualiza relatórios executivos (faltas, substituições, PPE, PPI) e pautas de gestão. | Sem acesso a anotações privadas sigilosas. |
| **`ASSISTENCIA_ESTUDANTIL`** | Visualiza **exclusivamente** o painel de previsão e alteração de refeições por turma/horário e dá ciência nos alertas. | **Bloqueado** para notas, PPI, PPE, processos SEI e motivos pessoais/médicos. |

**Docência acumulada (decisão de 25/11/2026):** qualquer cargo pode também lecionar (`User.leciona`, "Também leciona" em
Usuários; liga sozinho quando a pessoa recebe disciplina pela planilha de ofertas). As permissões de `PROFESSOR` se
somam às do cargo, e as telas mostram o recorte "meu" (Minha grade, Meus diários, Minhas PPE) à parte, em azul. O
Professor sempre leciona.

---

## 3. Requisitos Funcionais — Fase 1 (Operação, Alimentação e Comunicação)

### RF01 — Gestão da Grade Horária e Janelas Livres
- O sistema gerencia as **3 turmas** do Técnico Integrado em Redes (`REDES-1`, `REDES-2`, `REDES-3`).
- Para cada dia da semana, cada turma possui blocos nos turnos **Manhã** e/ou **Tarde**, alternando entre:
  1. **Somente Manhã**
  2. **Somente Tarde**
  3. **Regime Integral (Manhã + Tarde)**
- Blocos vagos dentro da grade são **Janelas Livres**: calculadas como o bloco vago num turno em que a turma tem aula naquele dia, para viabilizar remanejamentos.
- Professores consultam a grade de todas as turmas e a própria grade individual; somente a Coordenação edita.
- A tela **Grade horária** reúne as ações (disponibilidade dos professores, períodos de preferência, importar planilha, sábados letivos, imprimir e exportar) numa **barra de ações compacta**, no mesmo padrão do Calendário (ícone e texto visíveis, agrupada por finalidade, sem depender de JavaScript). A **Minha grade** do docente mostra a grade em destaque, com ausências, convites, mudanças, a semana e a preferência de dias numa coluna lateral.

### RF01-A — Edição da grade da turma *(pedidos de 29/11/2026; implementado)*
- **A grade é o elemento central** da tela de edição. Uma coluna lateral guarda, no topo, os **pontos de partida** (distribuir automaticamente, trazer a grade de outro semestre ou ano e, no 2º semestre, copiar as disciplinas anuais do 1º) em caixas compactas, e abaixo a **lista de disciplinas estacionadas**.
- **Arrastar e soltar:** cada disciplina é arrastada até o horário; também dá para mover uma aula entre horários, trocar duas e devolver à lista. A caixa de escolha só aparece nos horários **vagos** (alternativa por teclado e toque); nos preenchidos fica o cartão com o botão ✕ para remover.
- **Carga exata (G36):** cada disciplina precisa ter **exatamente** as aulas semanais da sua carga horária (CH ÷ 20 semanas, ou ÷ 40 se anual). O cartão **sai da lista** ao completar; não se aceita aula a mais; o salvamento é recusado, na tela e no servidor, com a lista do que falta ou sobra.
- **Alerta imediato de choque (G36):** os horários ficam em verde (livre) ou vermelho (✖ com o motivo: professor em outra turma, fora dos dias no campus ou indisponível). O alerta de erro **some** assim que a grade é alterada.
- **Destaques durante a edição:** conflito do professor (vermelho), aula **fora da preferência de dias** do professor (âmbar, só referência), **janelas** entre aulas da turma, **dias sem aula** e dias com **uma aula só**, com contadores.
- **Salvamento automático (rascunho):** a cada alteração, o avanço é guardado como rascunho (pode estar incompleto; não altera a grade oficial), com aviso do horário do último salvamento. Ao reabrir, oferece **retomar** ou **descartar** o rascunho. "Salvar grade" publica e apaga o rascunho.
- **Desfazer e refazer** (Ctrl+Z; Ctrl+Y ou Ctrl+Shift+Z) com até 100 passos, também por botões.
- **Versionamento:** cada "Salvar grade" (salvamento manual) cria uma **versão** (quem, quando, quantas aulas, resumo); dá para consultar e **carregar uma versão no editor**, que só vale depois de salva (e pode ser desfeita).
- **Trazer a grade de outro período:** converte por disciplina e só preenche horários vagos, sem passar da carga nem entrar em horário bloqueado.

### RF01-B — Disponibilidade e preferência de dias do docente *(pedidos de 29/11/2026; implementado)*
- **Dias no campus (G34):** a Coordenação registra, por professor e semestre, em quais dias ele está lotado no campus. Regra geral: **pelo menos 3 dias**, podendo ser os 5 (menos de 3 gera aviso, não trava). Sem registro, não há restrição. A grade só aloca aula nesses dias.
- **Horários indisponíveis:** marcação por dia e bloco (ex.: aulas em outros cursos), com motivo opcional. A grade recusa aulas nesses horários; ao salvar a disponibilidade, o sistema avisa quais aulas já alocadas ficaram fora.
- **Preferência de dias (G35):** o docente indica os dias em que prefere estar no campus **somente quando a Coordenação abre um período** (em geral no fim do semestre, para o seguinte; também em caráter extraordinário, no meio do semestre, para adequação a novos calendários), **para todos ou só para alguns docentes**, com datas de início e fim. É **apenas referência**: não garante a alocação, que é decisão da chefia imediata e da Coordenação. Períodos sobrepostos do mesmo semestre não são permitidos quando um vale para todos.
- **Decisão da Coordenação:** na tela de disponibilidade, a Coordenação vê a preferência de cada professor ao lado dos dias no campus, e **acata** (os dias passam a valer como dias no campus) ou **não acata** (com justificativa opcional). Nova informação do docente com dias diferentes volta a decisão para pendente.
- **Aproveitar semestres anteriores:** trazer a disponibilidade de outro semestre, de um professor (substitui o semestre aberto) ou de todos os que ainda não têm registro.
- A tela de disponibilidade tem **entrada própria no menu Operação** e continua acessível pela Grade horária.

### RF01-C — Distribuição automática da grade *(pedidos de 29/11/2026; implementado)*
- Ponto de partida a ser revisado pela Coordenação; **não salva** sozinha e só ocupa horários vagos.
- Respeita choque com outras turmas, dias no campus, indisponibilidades e no máximo 2 aulas da mesma disciplina por dia.
- **Toda turma tem aula de segunda a sexta (G37):** dia da semana vago é restrito a períodos especiais. A função de custo trata dia sem aula como falha gravíssima.
- **Aproveitamento máximo da turma (G37):** sem janelas desnecessárias entre aulas, sem a turma vir ao campus por **uma aula só**, aulas equilibradas entre os dias, turnos começando no 1º horário e aulas seguidas da mesma disciplina quando caem no mesmo dia. O resultado informa janelas e dias com uma aula só que restarem.

### RF01-D — Distribuição de disciplinas aos docentes (Ofertas) *(pedido de 29/11/2026; implementado)*
- Na distribuição por turma, uma **barra lateral lista os docentes**, que podem ser arrastados até a disciplina (a caixa de escolha continua como alternativa).
- Cada docente mostra a **carga semanal** (aulas por semana, por semestre) já alocada **nesta turma** (somada ao vivo) e **em outras turmas e cursos** (G38), com a relação das disciplinas ao passar o mouse.

### RF02 — Registro de Ausência Docente e Sugestão de Remanejamento
- Ao registrar a ausência de um docente (data, turma e blocos afetados), o sistema busca automaticamente:
  1. Professores da mesma turma com horário livre naquele turno ou com aula no outro turno passível de **adiantamento** para a janela livre/horário vago.
  2. Possibilidade de cobertura sem dispensa da turma.
- O campo `motivoOperacional` deve aceitar apenas descrições operacionais não sensíveis (ex: *"Ausência justificada"*, *"Participação em evento"*), sem expor dados médicos no sistema/WhatsApp.
- **Licença de vários dias:** o registro aceita um período de até 15 dias corridos ("Até"). Cada dia segue a grade vigente e o calendário acadêmico (feriados, sábados letivos), e gera uma ausência por turma, disciplina e dia. *(Implementado em 25/11/2026.)*
- **Comunicação com o docente ausente (decisão de 25/11/2026):**
  - Ao dar ciência da ausência, e de novo ao informar a cobertura, a mensagem da Coordenação ao docente orienta:
    - procurar a **Coordenadoria de Gestão de Pessoas (CGP)** do campus, pelo e-mail `cgp.boaviagem@ifce.edu.br`, informando o motivo;
    - entregar a ela o comprovante, quando houver (ex.: atestado médico).
  - Esse contato e a entrega de documentos acontecem **fora do SGC-Redes**, direto entre o docente e a Gestão de
    Pessoas. O sistema e a Coordenação do curso não recebem nem guardam motivo pessoal ou documento (LGPD).
  - O texto fica em `ORIENTACAO_GESTAO_PESSOAS` (`src/lib/ausencias/mensagens.ts`) e na variável
    `{{gestao de pessoas}}` dos textos-padrão. *(Implementado em 25/11/2026.)*
- **Prazo de reposição (ROD, Art. 37, § 2º; implementado em 25/11/2026):** as aulas dispensadas devem ser repostas em até 15 dias letivos ou até o fim da etapa, o que ocorrer primeiro (`prazoDeReposicao`, `src/lib/calendario/regras.ts`). O prazo aparece no detalhe da ausência; a tela inicial da Coordenação avisa as reposições sem data agendada com prazo vencido (urgente) ou a vencer em 5 dias. A data deve ser combinada com pelo menos 75% da turma, com registro assinado (Art. 37, § 3º).
- **RF02-A — Docente informa a própria ausência** *(decisão G15, implementado em 25/11/2026)*:
  - **Docente → Coordenação:** o docente informa a data (ou o período) e as aulas, escolhendo um motivo operacional
    da lista, nunca o motivo pessoal.
  - O registro entra como "Aguardando decisão", marcado como "informada pelo docente", e aparece na tela inicial da
    Coordenação.
  - **Coordenação → docente:** a Coordenação dá ciência e decide a cobertura (RF02). A mensagem ao docente leva a
    orientação da Gestão de Pessoas acima.
  - O docente pode cancelar enquanto a Coordenação não decidir.
  - Telas: Minha grade › "Informar ausência" (`/ausencias/informar`) e "Minhas ausências". A Coordenação vê o selo
    "Informada pelo docente" na lista e no detalhe, e a contagem na tela inicial.
  - Para uma ausência no mesmo dia, a tela pede que o docente também ligue para a Coordenação.

### RF03 — Motor de Impacto Alimentar (Regra Integral)
- Horários oficiais das refeições no campus (fuso `America/Fortaleza` / `UTC-03:00`):
  - **Lanche da Manhã:** `09:30`
  - **Almoço:** `12:00`
  - **Lanche da Tarde:** `15:00`
- **Regra de Elegibilidade (RN01):**
  - `Somente Manhã` $\rightarrow$ prevê **Lanche da Manhã (`09:30`)**.
  - `Somente Tarde` $\rightarrow$ prevê **Lanche da Tarde (`15:00`)**.
  - `Regime Integral (Manhã + Tarde)` $\rightarrow$ prevê **Lanche da Manhã (`09:30`) + Almoço (`12:00`) + Lanche da Tarde (`15:00`)**.
  - *Regra crítica:* Os estudantes **só almoçam no campus** nos dias em que permanecem nos dois turnos (Manhã e Tarde).
- Ao confirmar alteração na presença da turma, o sistema compara o estado **Antes** vs. **Depois** e calcula individualmente para cada refeição afetada se houve `CANCELAR_REFEICAO` ou `ADICIONAR_REFEICAO`.

### RF04 — SLA Flexível de Comunicação à Assistência Estudantil (Meta 24h vs. Imprevistos)
- O prazo ideal para replanejamento alimentar é de **24 horas de antecedência**. Como imprevistos ocorrem a qualquer momento, o sistema calcula a antecedência por refeição afetada sem bloquear o registro:
  - 🟢 **Verde (`>= 24h`):** Fluxo planejado normal.
  - 🟡 **Amarelo (`4h a 23h59`):** *Imprevisto Moderado* — alerta o coordenador para tentar cobertura interna primeiro; se inevitável, envia tag `[IMPREVISTO]` à Assistência Estudantil.
  - 🔴 **Vermelho (`< 4h`):** *Emergência de Última Hora* — instrui priorizar retenção da turma no campus ou, em caso de dispensa inevitável, registrar justificativa e recomendar contato direto imediato.

### RF05 — Hub de Comunicação WhatsApp
- Canais pré-configurados:
  1. `GRUPO_PROFESSORES`: chamados de substituição/adiantamento, lembretes de diários e reuniões.
  2. `GRUPO_GESTAO_DIR_COORD`: outros coordenadores, Direção de Ensino e Direção Geral.
  3. `ASSISTENCIA_ESTUDANTIL`: notificações de alteração alimentar com data/hora e quantitativo.
  4. `CTP`: alinhamentos pedagógicos e PPE.
  5. `LIDERES_TURMA`: repasse rápido de mudança de horário aos estudantes.
- A tela de Comunicação é um **painel** (G39): atalhos com ícone para *Nova mensagem*, *Resumo semanal*, *Histórico de envios*, *Textos-padrão* e *Contatos e e-mails*, com os últimos envios; cadastros de contato ficam em tela própria, com cada setor recolhido.
- Suporte a modo **Semiautomático** (texto gerado com 1 clique para WhatsApp Web + log) e **Automático** (via Webhook/Evolution API em container institucional).

---

## 4. Requisitos Funcionais — Fase 2 (PPE, PPI, Diários e Kanban)

### RF06 — Gestão de PPE (Progressão Parcial de Estudos — ROD Arts. 115–128)
- **Importação/Cadastro Semestral:** Registro dos discentes e componentes pendentes no semestre.
- **Validação Art. 115:** Alerta automático de retenção caso o aluno possua **3 ou mais** componentes reprovados (limite da PPE é de até 2 componentes).
- **Definição pelo Docente (Art. 117 e 118):** Escolha por componente/aluno entre:
  - `PEI` (Plano de Estudo Individual — até 30% da CH da disciplina)
  - `DEPENDENCIA` (100% da CH, presencial ou EaD se previsto no PPC — Art. 120)
- **Formulário Digital do PEI (Modelo Oficial Campus Boa Viagem):**
  - Campos obrigatórios: Semestre, Estudante, Matrícula, Docente, Componente Curricular, CH do PEI, Horas presenciais, Objetivos de aprendizagem, Conteúdos a recuperar e Cronograma de encontros (`Data`, `Conteúdo`, `Metodologia/Avaliação`).
  - **Trava Art. 117 §1º:** Impede salvar PEI com carga horária superior a **30%** da carga horária total da disciplina.
  - **Trava Art. 121:** Se a disciplina exigir conteúdo prático (`exigePratica = true`), exige preenchimento de carga horária prática $> 0$.
  - Suporte a registro de **Prorrogação** dentro do período vigente (Art. 124), **Conclusão Antecipada** mediante desempenho satisfatório (Art. 123 §único) e marcação de **Lançado no Sistema Acadêmico** (Art. 125).
  - **Acompanhamento do PEI** *(implementado em 25/11/2026)*:
    - O docente marca os encontros realizados.
    - A tela inicial do docente avisa os encontros já passados sem registro e o momento de lançar o resultado (fim
      do cronograma ou do prazo prorrogado).
    - A tela inicial da Coordenação avisa as PPE com resultado à espera do lançamento no acadêmico.
- Visibilidade compartilhada com **CTP** e **Conselho de Classe** (Art. 127).

### RF07 — Calculadora e Auditoria de PPI (40 Horas — Manual 2022)
- **Meta de Integralização:** **40 horas** totais obtidas durante o período de integralização do curso.
- **Motor dos 6 Grupos (32 Categorias):**
  - Grupo I (Ensino - 5 categorias), Grupo II (Pesquisa, Inovação e Extensão - 10), Grupo III (Experiência Profissional e Estágio - 5), Grupo IV (Cursos e Eventos - 5), Grupo V (Cunho Técnico - 6), Grupo VI (Múltiplas Linguagens - 1).
- **Regras de Cálculo e Auditoria:**
  - Aplicação automática do teto por atividade: `min(min(qtdInformada, qtdMaxima) * horasPorUnidade, pontuacaoMaxima)`.
  - **Regra de Certificado Único:** Cada comprovante/certificado recebe um identificador único por solicitação, impedindo sua contagem em duas categorias simultâneas.
  - Indicação obrigatória de servidor orientador (docente ou técnico do IFCE) nas atividades que o manual exigir.
- **Exportação:** Geração da ficha **"SOLICITAÇÃO DE PRÁTICA PROFISSIONAL INTEGRADA (PPI)"** totalizada para assinatura (Aluno, Coordenação e Direção de Ensino).

### RF08 — Semáforo de Diários e Carga Horária (Art. 22, VI e VII)
- Painel por semestre listando ofertas (`Turma × Disciplina × Professor`), comparando aulas previstas vs. ministradas e status do diário, com disparo rápido de lembrete ao docente via WhatsApp.

### RF08-A — Progressão automática dos diários *(requisito de 25/11/2026; diários implementados em 25/11/2026; mensagens periódicas pendentes)*
- **Premissa:** pode haver pouca adesão dos docentes ao sistema. O acompanhamento dos diários não pode depender de cada
  docente lançar aulas: **com o passar dos dias, presume-se que as aulas estão sendo ministradas**, e só as exceções
  (ausências, trocas, dispensas) são registradas.
- **Aulas ministradas presumidas** por oferta: aulas da grade que já ocorreram em dias letivos, desde o início do período
  até hoje (grade × calendário: feriados, suspensões, sábados letivos e avaliações finais ficam de fora), menos as aulas
  perdidas sem cobertura e sem reposição. Substituição e adiantamento contam como aula dada.
- **Valor efetivo** = valor lançado pela Coordenação, se houver (correção ou conferência no sistema acadêmico); senão, o
  presumido. O diário é presumido "em dia"; "atrasado" só quando a Coordenação marca depois de conferir.
- **Semáforo:** com o modo automático, "atenção" passa a significar problema estrutural, por exemplo a grade não
  comporta as aulas previstas até o fim do período; a Coordenação vê isso cedo, sem depender do docente.
- **Comunicação como principal interface com o docente:** em vez de exigir acesso, o sistema prepara mensagens para a
  Coordenação enviar (e-mail ou WhatsApp): resumo da semana, mudanças, prazos do ROD calculados pelo calendário
  (reposição, Art. 37; frequência em 7 dias letivos, Art. 43; entrega da etapa em 5 dias letivos, Art. 171, XIX) e
  lembrete de fechamento do período. O docente só entra no sistema para informar ausência, tratar de atestado
  (com a CGP, fora do sistema) ou responder algo específico.
- **Sistema funciona sem adesão:** tudo que o docente pode fazer no sistema (informar ausência, responder convite,
  definir modalidade e preencher o PEI, marcar encontros) a Coordenação também pode fazer por ele, depois de combinar
  por telefone ou mensagem. Isso já vale hoje; o desenho novo evita criar função que só o docente consiga executar.

### RF09 — Kanban de Processos SEI e Atendimentos
- Fluxo em 4 colunas (`NOVO` $\rightarrow$ `COM_PROFESSOR` $\rightarrow$ `AGUARDANDO_RETORNO` $\rightarrow$ `CONCLUIDO`) com número SEI, prazo e etiquetas (`Aproveitamento de Disciplina`, `Graduado/Transferido`, `Estágio`, `Orientação/Mediação`, `Outro SEI`).
- Itens marcados como `sigiloso = true` são visíveis exclusivamente ao perfil `COORDENADOR`.

---

## 4A. Requisitos Não Funcionais

### RNF01 — Capacidade no pico de fim de semestre
- Atender até **100 docentes** no mesmo período, com picos de 30 acessos no mesmo minuto (por exemplo, logo após um aviso no grupo), sem degradação perceptível: meta de **p95 abaixo de 1 s** por página.
- Dimensionamento e medição em `docs/IMPLANTACAO.md`, seção 1.1: **4 vCPU, 8 GB de RAM e 80 GB em SSD**, com PostgreSQL ajustado. A carga medida fica em cerca de 0,1 núcleo no pior minuto; a folga cobre o build das atualizações e o crescimento.
- Consultas acima de 500 ms ficam registradas no log do banco, para encontrar gargalos.

### RNF02 — Disponibilidade
- Meta de **99,5% no horário letivo**.
- **Mecanismos:**
  - reinício automático dos contêineres;
  - verificação de saúde (`/api/saude`) a cada 30 s;
  - limite de memória do app;
  - HA do Proxmox, se houver armazenamento compartilhado;
  - monitoramento externo pela TI.
- **Atualizações** fora do horário letivo, com aviso prévio. A indisponibilidade em cada troca é de segundos.

### RNF03 — Segurança dos dados e recuperação
- **Backup:** diário do banco (`pg_dump` verificado), com 30 dias de retenção e cópia fora da VM, além do backup da VM (vzdump).
- **No fim de semestre:** backups também ao longo do dia, com **RPO de até 6 h** (perda máxima de dados se a VM se perder).
- **RTO de até 1 h** (tempo para voltar ao ar), com ensaio de restauração a cada semestre.

### RNF04 — Atualização sem perda de dados
- Toda atualização segue `scripts/atualizar.sh`:
  1. backup;
  2. build com o app no ar;
  3. **ensaio das migrações numa cópia do banco**;
  4. troca;
  5. verificação de saúde;
  6. **volta automática** se o app novo não ficar saudável.
- Mudanças de esquema seguem **expandir → migrar dados → contrair**, em versões separadas.
- Migração destrutiva (apagar, renomear, mudar tipo, tornar obrigatória) só com aprovação explícita no arquivo. Um teste no CI barra as demais (`docs/IMPLANTACAO.md`, seção 8).

### RNF05 — Autenticação institucional (estudo)
- Login com a conta Google institucional (OpenID Connect, domínio `ifce.edu.br`), mantendo o perfil e a docência no SGC-Redes e a senha local da Coordenação como contingência.
- Viável, mas depende da TI. Estudo em `docs/estudos/SSO_GOOGLE.md`; decisões G20–G22, adiadas pelo usuário em 25/11/2026.

### RNF06 — Funcionar com pouca adesão dos docentes
- O sistema é operado pela Coordenação; o docente é, antes de tudo, **destinatário de comunicações**. Nenhuma rotina da Coordenação pode depender de o docente abrir o sistema.
- Toda ação do docente tem equivalente na Coordenação, e a comunicação (e-mail institucional ou WhatsApp) cobre o que o docente precisa saber.
- Requisito de projeto para os próximos módulos: ver RF08-A.

---

## 5. Checklist de Fechamento — Sessão `/grill-me` (Decisões Pendentes)

> *Preencher e aprovar antes de iniciar o desenvolvimento das telas de interface:*

| ID | Questão de Borda / Regra Operacional | Opção Padrão Sugerida | Decisão Final |
| :-: | :--- | :--- | :--- |
| **G01** | Horários exatos dos blocos de aula (Manhã/Tarde) e existência de sábados letivos | 5 blocos Manhã + 5 blocos Tarde (50 min) | **Parcial:** 4 blocos de 60 min por turno (A–D), seg–sex, conforme grade 2026 (aSc). Manhã 07:30–11:45, intervalo 09:30–09:45; tarde 13:00–17:20, intervalo 15:00–15:20. **Há sábados letivos**, definidos pelo calendário acadêmico conforme o calendário civil (não são fixos): o sistema deve cadastrá-los por data, e cada um segue a grade de um dia da semana (G14). |
| **G02** | Falta apenas na última aula antes do intervalo/saída: mantém lanche das 09:30 / 15:00? | Sim, se houver aula no turno antes do lanche | **Aceito o padrão (24/11/2026):** mantém o lanche se houver aula no turno antes do horário do lanche. |
| **G03** | Substituição: apenas professores da mesma turma ou qualquer docente de Redes disponível? | Priorizar mesma turma; listar demais como opção | **Aceito o padrão (24/11/2026):** prioriza professores da mesma turma; os demais docentes aparecem como opção. |
| **G04** | Queda do turno da tarde e transporte escolar: cancelamento total do almoço (12:00) ou permite ajuste parcial de alunos que ficam esperando ônibus? | Cancelamento total por padrão, com campo editável de quantidade | **Aceito o padrão (24/11/2026):** cancelamento total do almoço, com quantidade editável. |
| **G05** | Encontros de contraturno (PEI/Lab) para grupos pequenos devem gerar alerta de adição de refeição? | Sim, opcional via checkbox ao agendar encontro | **Aceito o padrão (24/11/2026):** opcional, por caixa de marcação ao agendar o encontro. |
| **G06** | Emergência (< 4h): envia alerta vermelho no painel da Assistência ou exige apenas ligação? | Envia alerta vermelho no painel + instrução de ligação | **Aceito o padrão (24/11/2026):** alerta vermelho no painel da AE + instrução de ligação. |
| **G07** | WhatsApp no Dia 1: Semiautomático (WhatsApp Web) ou Automático (Evolution API)? | Semiautomático no Dia 1; Webhook pronto para API | **Aceito o padrão (24/11/2026):** semiautomático (WhatsApp Web + registro); webhook preparado para a API. |
| **G08** | Grupo Gestão (DE/DG): notificar toda falta ou apenas dispensas de turma/impacto alimentar? | Apenas dispensas, impacto alimentar ou faltas sem cobertura | **Aceito o padrão (24/11/2026):** só dispensas, impacto alimentar ou faltas sem cobertura. |
| **G09** | PPE com vários alunos na mesma disciplina: 1 PEI coletivo ou 1 PEI por aluno? | PEI individual por aluno (com função de "clonar cronograma") | **Aceito o padrão (24/11/2026):** PEI individual por estudante, com "clonar cronograma". |
| **G10** | Base da CH de 30% do PEI: hora-aula (50 min) ou hora-relógio (60 min)? | Conforme cadastro da matriz no PPC | **Aceito o padrão (24/11/2026):** conforme a carga horária cadastrada na matriz do PPC. |
| **G11** | PPI (40h): apenas Coordenação lança certificados ou haverá upload pelo aluno? | Apenas Coordenação lança/audita nas Fases 1 e 2 (menor risco LGPD) | **Aceito o padrão (24/11/2026):** só a Coordenação lança e audita. |
| **G12** | Acesso de estudantes nas Fases 1 e 2: apenas servidores (alunos via Líderes) ou login discente? | Apenas servidores nas Fases 1 e 2 | **Aceito o padrão (24/11/2026):** apenas servidores. |
| **G13** | Cancelar refeição cujo horário **já passou** (ex.: queda da tarde registrada às 13h, depois do almoço das 12h): avisar a AE? | Não gerar aviso para refeição já servida; mostrar só as refeições futuras afetadas | **Aceito o padrão (24/11/2026).** |
| **G14** | Sábados letivos seguem a grade de qual dia? | Indicado no calendário acadêmico | **Decidido:** cada sábado letivo segue a grade de um dia da semana, cadastrado por data. |
| **G15** | O docente pode informar a própria ausência no sistema (RF02-A)? | Sim: o registro entra como "Aguardando decisão", com motivo operacional da lista; a Coordenação dá ciência e decide a cobertura | **Aceito (25/11/2026)** e implementado. |
| **G16** | Nome e contato da Gestão de Pessoas na orientação ao docente ausente | Nome oficial e e-mail do setor na mensagem | **Decidido (25/11/2026):** Coordenadoria de Gestão de Pessoas (CGP), `cgp.boaviagem@ifce.edu.br` (`GESTAO_PESSOAS` em `src/lib/ausencias/mensagens.ts`). |
| **G17** | Recursos da VM de produção | 4 vCPU, 8 GB de RAM (balão mínimo de 4 GB), 80 GB em SSD; PostgreSQL ajustado no `.env` | **Aceito (25/11/2026):** o que for solicitado será concedido. |
| **G18** | Janela de atualização | Fora do horário letivo (depois das 22h ou em sábado sem aula), com aviso no grupo de professores um dia antes; sem atualização na última semana do semestre, salvo correção urgente | **Aceito (25/11/2026).** |
| **G19** | Backups no fim de semestre e destino da cópia fora da VM | Três backups por dia (02:30, 12:30 e 18:30) o ano todo; cópia diária para um storage da TI com acesso restrito | **Aceito (25/11/2026):** o caminho do storage será informado pela TI na implantação. |
| **G20** | Adotar o login Google institucional (SSO)? | Sim, quando a TI entregar o projeto e as credenciais OAuth e o domínio público (`docs/estudos/SSO_GOOGLE.md`) | *Pendente* |
| **G21** | Senha local depois do SSO | Só para a Coordenação, como contingência | *Pendente* |
| **G22** | Cadastro automático de quem entra pelo Google | Não: só quem a Coordenação cadastrou | *Pendente* |
| **G23** | Avaliações finais contam como dias letivos? Quando acontecem? | Não contam (ROD, Art. 32: "excetuando-se o período destinado aos exames finais"); sem aula regular pela grade | **Decidido (25/11/2026):** não contam como letivos; só no fim do ano, depois da última semana letiva, inclusive para as disciplinas semestrais; podem cair em sábado. Sempre "sem aula" no calendário (`SEMPRE_NAO_LETIVO`), com aviso se cadastradas antes do último dia letivo. A AF é aplicada no mínimo 3 dias letivos após o registro da média parcial (Art. 105, § 1º). |
| **G24** | Refeições nos dias de avaliação final | Sem previsão pela grade; a Coordenação lança acréscimos por dia quando houver estudantes no campus para as avaliações (Alimentação › Acrescentar refeição) | **Aceito (25/11/2026).** Já funciona com o acréscimo existente, em qualquer data; a agenda da AE na tela inicial mostra os acréscimos mesmo em dia sem aula. |
| **G25** | Adotar a progressão automática dos diários (RF08-A) como padrão? | Sim: aulas presumidas pela grade e pelo calendário; a Coordenação só corrige exceções | **Aceito (25/11/2026).** Implementado: aulas presumidas pela grade e pelo calendário (`src/lib/diarios/automatico.ts`); a Coordenação corrige (vira manual) ou volta ao automático. |
| **G26** | Como tratar o "diário em dia" sem o docente lançar? | Presumido em dia; "atrasado" só quando a Coordenação conferir no acadêmico e marcar (conferência por amostra no fim de cada etapa) | **Aceito (25/11/2026).** Implementado: o diário é presumido em dia; "atrasado" só por marcação manual. Tela de conferência por amostra em `/diarios/conferencia`. |
| **G27** | Quais mensagens periódicas o sistema prepara aos docentes? | Resumo semanal (aulas, mudanças, prazos) na sexta-feira; aviso de fim de etapa com o prazo de entrega (5 dias letivos); aviso de fechamento do período. A Coordenação revisa e envia | **Aceito (25/11/2026).** Implementado: resumo semanal na sexta; aviso de fim de etapa (de 7 dias antes até a entrega) e aviso de fechamento do semestre (14 dias antes); a Coordenação revisa e envia. |
| **G28** | Qual grade vale para contar as aulas já dadas? | A grade vigente do semestre aplicada desde o início do período; a Coordenação corrige o valor se a grade mudou no meio. Alternativa: guardar uma cópia da grade a cada mudança (mais exata, mais trabalho) | **Aceito (25/11/2026).** Implementado: grade vigente do semestre desde o início do período (anuais: a grade de cada semestre); a Coordenação corrige se a grade mudou no meio. |
| **G29** | Como confirmar a reposição de aulas (ROD, Art. 37)? | O docente informa a data e, se quiser, anexa o formulário (PDF, JPG ou PNG, até 5 MB, guardado no banco); a Coordenação dá ciência. A Coordenação também pode registrar direto. O anexo não é obrigatório: o formulário também pode ir pelo e-mail institucional (cctrc.boaviagem@ifce.edu.br) | **Decidido (25/11/2026), implementado:** `/reposicoes`; reposição informada deixa de ser pendência e conta como aula dada no diário. |
| **G30** | Como tratar semanas de jogos internos, encontro dos servidores, Universo IFCE, semana do curso e de outros cursos, encontros de extensão e de pesquisa e eventos externos (grade temporária e alimentação)? | **Período especial** com datas (até 15 dias), **grade especial por turma** (copiada da normal e editada) que vale no lugar da normal nos dias do período, **estudantes presentes por turma e dia** (só a quantidade) e **resumo de refeições** (regra do campus × presentes) para a AE e a nutricionista | **Decidido (25/11/2026), implementado antes do congelamento de 04/01/2027:** `/periodos`. A grade especial vale em ausências e refeições (`aplicarGradeEspecial`) e no resumo semanal; Minha grade, a agenda da tela inicial e as aulas presumidas dos diários também seguem a grade especial nos dias do período. |
| **G31** | Como a CCA (Coordenação de Controle Acadêmico, a secretaria escolar do curso) participa? | Perfil **CCA**: acompanha todos os diários, só em leitura (sem corrigir, conferir nem enviar lembretes), e consulta calendário e catálogo. Das PPI recebe só o **apanhado geral por turma** (deferidas, indeferidas, em análise), por mensagem pronta da Coordenação, sem nomes nem matrículas | **Aceito (26/11/2026), a partir do teste de 25/11.** Novo perfil `CCA`, canal `CCA` em Comunicação e página "Resumo para a CCA" na PPI. Ela não vê PPE, processos nem ausências. **Atualização de 30/11/2026 (pedido do usuário):** a CCA e a Coordenação passam a **emitir as fichas de PPI** (uma por estudante ou o arquivo da turma, em `/ppi/fichas`); para isso a CCA vê nome, matrícula e horas validadas de cada estudante, só nas fichas (permissão `ppi:fichas`); cada emissão em lote vai para a auditoria. O resumo por turma continua sem nomes. |
| **G32** | Quando outro docente ocupa o horário de quem faltou, a aula conta para quem? | A aula **não** conta na disciplina de quem faltou: ele ainda deve repô-la para completar a carga horária. O docente que ocupou o horário **pode** contá-lo na disciplina dele | **Aceito (26/11/2026), a partir do teste de 25/11.** A ausência coberta por substituição entra em Reposição de aulas (mesmo prazo do Art. 37) e sai do presumido do faltante. Ao decidir a substituição, a Coordenação escolhe a **disciplina que o substituto ministra no horário** e a aula conta no diário dela (sozinha, se ele só tem uma na turma). Prazo de reposição: o mesmo do Art. 37. Adiantamento continua contando como aula dada. |
| **G33** | Como montar e ajustar o calendário acadêmico ao longo do ano, com histórico? | **Editor visual**: o ano em meses; clique, Shift+clique (intervalo) e Ctrl+clique (dias soltos) selecionam; a categoria (dia letivo, feriado, ponto facultativo, recesso, encontro pedagógico, avaliações finais, suspensão) vale para a seleção. Sábados e domingos vêm sem aula; podem virar **sábado ou domingo letivo** (com o dia cuja grade vale). **Contadores** ao vivo (letivos por etapa e semestre, feriados, pontos facultativos, sábados e domingos letivos). Cada gravação cria uma **revisão** (quem, quando, motivo opcional, resumo em dias): dá para ver revisões antigas em leitura e restaurar uma (vira revisão nova; nada se apaga). Também inserir os feriados nacionais do ano. Num ano em branco, **criar a partir do anterior** (etapas, semestres, recessos, encontros e avaliações nas mesmas semanas + feriados nacionais). Ao gravar, **prévia de impacto** (ausências, períodos especiais, dias passados) com confirmação | **Aceito (26/11/2026).** `/calendario/editor`. As alterações por formulário, importação e sábados letivos também geram revisões. Domingo letivo é situação extraordinária (contagem, grade e agenda semanal do docente). |
| **G34** | Como garantir que um professor só receba aulas nos dias em que está no campus e fora dos horários em que dá aula em outros cursos? | **Dias no campus** (3 a 5; menos de 3 só avisa) e **horários indisponíveis** por professor e semestre, cadastrados pela Coordenação; a grade recusa aula fora deles. Sem registro, sem restrição | **Decidido (29/11/2026), implementado.** `/grade/disponibilidade`, com entrada própria no menu Operação. Pode-se aproveitar semestres anteriores (um professor ou todos os sem registro). |
| **G35** | O professor pode indicar os dias que prefere? | Sim, como **referência** e só em **períodos abertos pela Coordenação** (fim do semestre, ou extraordinário no meio), **para todos ou para alguns**. Não garante a alocação (decisão da chefia imediata e da Coordenação). A Coordenação **acata** (vira dias no campus) ou **não acata**, com justificativa | **Decidido (29/11/2026), implementado.** `/grade/preferencias` (docente) e `/grade/preferencias/periodos` (Coordenação). Permissão `preferencia:informar`. |
| **G36** | Como o editor da grade evita erros e perda de trabalho? | Arrastar e soltar com alerta imediato de choque; **carga exata** por disciplina (nem mais, nem menos), com o cartão saindo da lista ao completar; destaques de conflito, preferência e janelas; **rascunho automático**, **desfazer/refazer** (Ctrl+Z/Y) e **versões** a cada salvamento manual | **Decidido (29/11/2026), implementado.** Ver RF01-A. O servidor reconfere choque e carga ao salvar. |
| **G37** | O que a distribuição automática prioriza? | Toda turma com aula **de segunda a sexta** (dia vago só em período especial) e o **máximo aproveitamento da turma**: sem janelas desnecessárias e sem a turma vir por uma aula só | **Decidido (29/11/2026), implementado.** Ver RF01-C; custo e testes em `src/lib/grade/distribuicao.ts`. |
| **G38** | Como a Coordenação vê a carga do docente ao distribuir disciplinas? | Lista lateral de docentes, arrastável até a disciplina, com a **carga semanal** (aulas por semana) já alocada na turma e em outras turmas e cursos | **Decidido (29/11/2026), implementado.** Ver RF01-D. Referência: CH ÷ 20 (técnica) ou ÷ 40 (anual). |
| **G39** | Como tornar a Comunicação menos carregada? | **Painel** com atalhos e ícones (nova mensagem, resumo semanal, histórico, textos-padrão, contatos) e cadastros em telas separadas, setores recolhidos | **Decidido (29/11/2026), implementado.** `/comunicacao` e subtelas. |
| **G40** | Dá para imprimir só parte do calendário? | Sim: **um mês, um intervalo de meses, um semestre ou uma etapa**, além do ano inteiro; o recorte mostra só os meses, etapas, eventos e sábados do período | **Decidido (29/11/2026), implementado.** Menu "Imprimir / PDF" do Calendário; `/calendario/imprimir?de=&ate=&etapa=&sem=`. |
| **G41** | Como organizar as ações das telas com muitos botões? | **Barra de ações compacta** (ícone e texto visíveis, agrupada por finalidade), padrão no Calendário e na Grade horária; **Minha grade** com a grade em destaque e coluna lateral | **Decidido (29/11/2026), implementado.** Componente `src/components/barra-de-acoes.tsx`. |
| **G42** | O Dia do professor entra como ponto facultativo em que data? | A data **nacional (15/10)**; a Coordenação ajusta à mão no calendário se o campus adotar outra | **Decidido (29/11/2026).** `feriadosLocais` em `src/lib/calendario/editor.ts`. |
| **G43** | A edição da grade conta janelas entre manhã e tarde? | Sim: vago entre a última aula da manhã e a primeira da tarde (ou no meio da tarde) é **janela**; manhã e tarde cheias não geram janela (o almoço não é horário da grade) | **Decidido (30/11/2026), implementado.** `chavesDeJanela` em `src/lib/grade/distribuicao.ts`. |
| **G44** | Como consultar o horário de um docente sem rolar a página? | **Botão direito** (ou o botão ◷) no cartão da disciplina abre o horário do docente numa **caixa flutuante** que se fecha; **"Espiar outra turma"** mostra a grade salva das outras turmas. O painel completo dos docentes começa recolhido | **Decidido (30/11/2026), implementado.** `caixas-flutuantes.tsx`. |
| **G45** | "Preparar o ano" é um assistente? | Sim: 1º escolher o ano (o corrente em destaque, com o progresso e a situação da grade do **1º e do 2º semestre**); 2º ver os passos, com o próximo em destaque | **Decidido (30/11/2026), implementado.** `/ano-letivo`; passos `grade-1` e `grade-2` em `roteiro.ts`. |
| **G46** | Como é a tela da Inclusão (PEI-AC)? | Painel com abas (Início, Processo, Documentos, Prazos), **fluxograma navegável** e editor por seções com **prévia ao lado**; o rascunho fica **só no navegador** (localStorage, 7 dias, com "Apagar rascunho"); nada vai ao servidor | **Decidido (30/11/2026), implementado.** Continua sem guardar conteúdo no sistema até o RIPD. |
| **G47** | O sistema tem os horários da noite? | Sim: blocos **A 18:30–19:19, B 19:20–20:10, C 20:20–21:09, D 21:10–22:00**. Só **turmas noturnas** (campo no cadastro da turma, sem ano do curso) os usam; as demais turmas continuam com manhã e tarde | **Decidido (01/12/2026), implementado.** `Turno.NOITE`, `Turma.noturna`; `blocosDaTurma` em `src/lib/grade/consultas.ts`. |
| **G48** | Como o sistema sabe que o docente dá aula à noite? | **Deduz da grade das turmas noturnas** em que o docente está lotado (disciplinas avulsas). O campo manual "Aulas à noite" da Disponibilidade foi removido (tabela `NoiteDocente` descartada) | **Decidido (01/12/2026), implementado.** Disciplina avulsa = sem ano do curso e sem núcleo. |
| **G49** | Existe conferência geral das grades? | Sim: botão **"Conferir todas as turmas"** no editor varre as grades **salvas** de todas as turmas do semestre: choques, aulas fora da disponibilidade, recomendações de carga e qualidade da grade (janelas, dias sem aula, dias de uma aula só) | **Decidido (01/12/2026), implementado.** `src/lib/grade/conferencia.ts`. |
| **G50** | O encontro do PEI pode ser marcado como realizado antes da data? | **Não.** Só o encontro cuja data já chegou; desmarcar é sempre permitido. A prorrogação (Art. 124) deve ser depois do último encontro; o período de preferência de dias não pode terminar antes de hoje | **Decidido (01/12/2026), implementado.** |
| **G51** | Como imprimir os documentos do PEI-AC em lote? | Tela "Imprimir vários documentos": botão **Imprimir** ao lado de cada documento (um arquivo cada) e **Imprimir selecionados em um arquivo** (ordem do processo, cada documento numa página). O rascunho fica só no navegador | **Decidido (01/12/2026), implementado.** |
| **G52** | Como lançar uma atividade de PPI feita por toda a turma? | **Declaração coletiva** (PPI › Declarações coletivas): o docente ou a Coordenação cadastra (turma, categoria do Manual, data, horas por estudante, texto e responsável, sem anexo); a Coordenação aprova (a da Coordenação já nasce aprovada). Ao aprovar, a atividade entra, com a marca "coletiva", nas solicitações abertas da turma (exceto matrículas excluídas) e as horas são recalculadas com os tetos. Solicitações já deferidas não mudam; quem abrir solicitação depois recebe as declarações aprovadas. Anular exige motivo e remove a atividade de todos. Auditoria registra só ids, turma e contagens | **Decidido (01/12/2026), implementado.** |
| **G53** | Como as telas de decisão ajudam a decidir sem trocar de tela? | As telas de decisão mostram o contexto que já existe no sistema (mapa em `docs/MAPA_APOIO_A_DECISAO.md`). Na ausência da Coordenação: grade e situação das disciplinas do docente (dadas × previstas, atraso, excesso, folga da grade), dias letivos para repor e o efeito de dispensar o dia. O prazo para repor é **apertado** com **15 dias letivos ou menos** (ROD, Art. 37, § 2º) ou folga de **2 aulas ou menos**, e **sem margem** quando a grade restante não fecha a carga. O vínculo do processo SEI com a ausência, o PPE ou o PPI de origem fica para as fases com integração ao SEI | **Decidido (05 e 06/12/2026), implementado (PR #16).** Limites aprovados pelo usuário em 06/12/2026. |
| **G54** | Quantos usuários uma planilha pode cadastrar por envio? | **Até 100 pessoas novas** (as demais planilhas seguem com 500 linhas). Cada senha provisória é guardada com bcrypt de custo 12 (ARQUITETURA_LGPD.md), de propósito lento: o teste de carga (`scripts/carga-importacao.ts`) mediu 0,8 a 1,1 s por senha, e 500 usuários levariam de 7 a 9 minutos. A prévia informa quanto a gravação leva; para mais de 100, enviar em partes. O custo do hash não foi reduzido | **Decidido (06/12/2026), implementado.** Leitura da planilha (500 linhas: 18 ms em .csv, 540 ms em .xlsx), validação (74 ms) e gravação de 500 usuários (3,8 s) são rápidas. |
