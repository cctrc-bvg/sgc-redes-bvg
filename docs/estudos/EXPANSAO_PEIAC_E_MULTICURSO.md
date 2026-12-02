# Estudo: expansão para o PEI-AC e para vários cursos integrados

> Elaborado em 30/11/2026. Estudo de planejamento: **nenhuma linha de código foi alterada**. Estimativas de esforço são ordens de grandeza (em dias de trabalho com o ritmo atual do projeto) e devem ser revisadas antes de qualquer compromisso.
> Fonte normativa: **Resolução nº 142 do Consup/IFCE, com anexos** (56 páginas), que regulamenta a identificação, o acompanhamento, o PEI-AC e a avaliação de estudantes com necessidades educacionais específicas (ENEE).

## 0. Resumo e recomendação

1. **"PIAC" foi entendido como PEI-AC** (Plano Educacional Individualizado de Acessibilidade Curricular), o instrumento da Resolução 142. Se o pedido era outro documento, este estudo precisa ser refeito.
2. **O PEI-AC é viável como expansão, mas é outro tipo de dado.** Hoje o sistema quase não guarda dados de estudantes (só nome e matrícula em PPE/PPI) e foi desenhado para minimizá-los. O PEI-AC exige dados **sensíveis de saúde de menores** (LGPD, art. 11 e 14). Isso muda a segurança, o acesso e a decisão sobre o que *não* guardar. É a principal decisão do projeto.
3. **Recomendo entregar o PEI-AC em degraus**, parando no degrau que a Comissão/Diretoria de Ensino aprovar: (N0) referência e prazos, sem dado de estudante; (N1) acompanhamento do processo, sem dado clínico; (N2) documentos do PEI-AC e pareceres; (N3) anexos clínicos e certificação.
4. **A expansão multicurso é uma refatoração estrutural**, não só novas telas: hoje não existe a entidade *Curso* (o curso de Redes é implícito em turmas, disciplinas, textos e seed). O caminho mais seguro é **uma instância por campus com vários cursos**, o que resolve o professor que leciona em mais de um curso sem nenhuma integração externa.
5. **Ordem sugerida:** primeiro criar a entidade *Curso* mantendo um curso só (F0, baixo risco), depois construir o PEI-AC já ciente de curso. Nada disso deve entrar no piloto de 11/01/2027: o congelamento de 04/01 permanece. Alvo realista: **2027.2**.

## 1. Esclarecimentos que precisam de confirmação

| # | Ponto | Por que importa |
|---|---|---|
| E1 | "PIAC" = PEI-AC (Res. 142)? | Define todo o escopo da parte 1. |
| E2 | **A sigla PEI já existe no sistema com outro sentido**: *Plano de Estudo Individual* (ROD, Art. 117, até 30% da CH, ligado à PPE/dependência). O PEI-AC é outra coisa. | Risco de confusão em menus, relatórios e na Ajuda. Proposta: sempre escrever **PEI-AC** e agrupar num menu próprio ("Inclusão"). |
| E3 | O sistema vai **guardar** o conteúdo do PEI-AC ou só **acompanhar** o processo (o documento oficial continua no SEI)? | A resolução manda arquivar no SEI com acesso restrito (Art. 16, 23 §2º, 26). O SEI não tem integração prevista aqui. |
| E4 | O estudante e a família terão acesso? | O Art. 12 proíbe compartilhar as informações com discentes e comunidade externa; o Art. 10 d exige *apresentar* o PEI-AC a eles. São coisas diferentes (apresentar ≠ dar login). |
| E5 | Quem coordena a adoção no IFCE: só este campus ou a Comissão Permanente de Acessibilidade Curricular (Art. 64)? | Os anexos são "modelos" (Art. 67); mudanças vão à Comissão. |

## 2. Expansão 1: suporte ao PEI-AC

### 2.1 O processo, como a resolução o descreve

```
Identificação (Art. 5–6)           matrícula (Anexo I, pela CCA) | espontânea (Anexo II) | por terceiros (e-mail/SEI)
   ↓ ofício no SEI
Comunicação (Art. 6–7)             CCA → Direção Geral, Dir. Ensino, Coordenações, NAPNE → CTP, Psicologia, Enfermagem, Serviço Social
   ↓
Termo de Atendimento (Anexo III)   o estudante/responsável pode RECUSAR o acompanhamento (Art. 6 §1º)
   ↓
Comitê CAEE por portaria (Art. 8)  coordenador, saúde, NAPNE, CTP, Serviço Social, docentes do estudante (+ família e convidados)
   ↓
Acolhimento (Art. 9–10)            instrumentais IV (geral), V (Serviço Social), VI (pedagógico); escuta; histórico
   ↓
PEI-AC (Art. 13–15, Anexo VII)     por estudante, componente curricular e período; docente + CAEE; semestral
   ↓ entregue à Coordenação em até 30 dias da identificação (Art. 38)
Acompanhamento (Art. 17–29)        encontros BIMESTRAIS (Art. 28), atendimentos, horário de atendimento no PIT/RIT (Art. 29)
   ↓
Parecer Descritivo (Art. 19–20)    por etapa, por docente (Anexo VIII)
   ↓
Avaliação adaptada (Art. 42–45)    pedidos antecipados (5 dias letivos / 5 dias úteis), +30 min, local separado; não cumprido = revisão de nota
   ↓
Conselho de classe (Art. 45, XII)  relatório; análise se não atingiu os objetivos mínimos
   ↓
Certificação (Art. 48–63)          diferenciada (IX, X) ou terminalidade específica (XI); anuência do estudante/responsável
```

Há **prazos objetivos** que um sistema pode vigiar, o que é o maior ganho prático:

| Prazo | Origem | Quem |
|---|---|---|
| PEI-AC entregue à Coordenação em até **30 dias** da identificação | Art. 38 | Docente |
| Adaptação de material/tradução: **15 dias úteis** de antecedência ao NAPNE | Art. 47 §1º | Docente |
| Acompanhamento em visita técnica/atividade: **20 dias úteis** ao NAPNE | Art. 47 §2º | Docente |
| Apoio de monitor/profissional não usual numa avaliação: **5 dias úteis** à Coordenação | Art. 43 §1º | Docente |
| Apoio ao tempo extra de avaliação: **5 dias letivos** | Art. 43 VII | Docente |
| Encontros do CAEE: **bimestrais** | Art. 28 | Coordenação/NAPNE |
| Parecer descritivo ao fim de **cada etapa** | Art. 19 | Docente |
| Relatório de acompanhamento arquivado **a cada semestre** | Art. 23 §2º | NAPNE/CTP |
| PEI-AC **semestral** | Art. 10 c | Docente + CAEE |

Os **dias letivos e as etapas (N1–N4)** já estão no calendário do sistema. Os prazos em "dias letivos" e "por etapa" saem quase prontos da base atual (a mesma lógica do prazo de reposição).

### 2.2 Quem participa (atores)

| Ator | Papel no processo | Existe hoje? |
|---|---|---|
| Coordenação de curso | Preside a articulação, recebe o PEI-AC, convoca encontros | Sim (`COORDENADOR`) |
| Docentes | Elaboram o PEI-AC por componente, parecer por etapa | Sim (`PROFESSOR`) |
| CTP | Preenche histórico e necessidades, compõe o CAEE | Sim (`CTP`), mas com acesso mínimo |
| Assistência Estudantil / Serviço Social | Anexo V, compõe o CAEE | Parcial (`ASSISTENCIA_ESTUDANTIL`, hoje só refeições) |
| **NAPNE** | Coordena o acompanhamento, apoio cotidiano, certificação | **Não** |
| **Psicologia, Enfermagem** | Compõem o CAEE, instrumentais | **Não** |
| CCA | Dispara a identificação e arquiva a pasta do estudante | Sim (`CCA`), sem acesso a nomes |
| Direção / Dir. de Ensino | Institui o CAEE por portaria | Sim (`DIRECAO`) |
| Estudante/família | Termo de Atendimento, apresentação do plano | Não (sem login; ver E4) |
| Comissão Permanente | Normatiza | Fora do sistema |

### 2.3 O que o sistema já oferece e pode ser reaproveitado

- **Usuários, perfis e permissões** (`rbac.ts`), com a exceção "cargo + docência".
- **Calendário letivo, etapas e dias letivos**: base dos prazos.
- **Ofertas (docente × disciplina × turma)**: dizem quais docentes pertencem ao CAEE de cada estudante (Art. 8) e quem deve elaborar cada PEI-AC.
- **Comunicação**: mensagens prontas com destinatários por setor e registro de envio (útil para os avisos de identificação e de prazo).
- **Kanban de processos (SEI)**: já controla número de processo e etapa; serve de ponte para o SEI sem integrar.
- **Auditoria, exportação/impressão, Ajuda e manual gerados do código.**
- **PPE/PPI**: mesmo desenho de "registro por estudante e componente com status" que o PEI-AC usa.
- **Horário de atendimento** (Art. 29): precisa de um campo na grade/diário do docente.

### 2.4 O que falta

1. **Entidade Estudante.** Hoje só existe `nomeEstudante` + `matricula` solto em `RegistroPPE` e no PPI. O PEI-AC precisa de um cadastro mínimo e estável (e esse mesmo cadastro serve depois a PPE/PPI, diários e alimentação).
2. **Papéis novos**: NAPNE, Psicologia/Enfermagem/Serviço Social (ou um papel único "Equipe multidisciplinar") e a noção de **membro do CAEE de um estudante**.
3. **Acesso por vínculo.** Um docente só pode ver os estudantes das turmas em que leciona; o NAPNE vê todos do campus. Hoje as permissões são **globais por perfil**, sem escopo por estudante.
4. **Dados sensíveis** com camada própria (ver 2.6).
5. **Modelos dos documentos** (PEI-AC, Parecer Descritivo, Relatório do Conselho de Classe e, se aprovado, os demais anexos), com **impressão para assinatura** e/ou anexação ao SEI.
6. **Prazos e alertas** (tabela 2.1) integrados ao painel "Precisa da sua atenção".
7. **Registro do consentimento/recusa** (Anexo III) e dos casos de omissão.

### 2.5 Degraus de entrega

| Degrau | O que entrega | Dado do estudante | Esforço | Risco |
|---|---|---|---|---|
| **N0 Referência** | Tópico na Ajuda com o fluxo e os prazos; **modelos dos anexos** para baixar/imprimir; calendário de prazos gerais; menu "Inclusão" | Nenhum | 3–5 dias | Muito baixo |
| **N1 Acompanhamento** | Lista de ENEE por turma com **só** código interno e etapa do fluxo (identificado → comunicado → termo → CAEE → PEI-AC → pareceres), responsáveis, **número do processo SEI**, prazos e alertas. Sem diagnóstico, sem CID | Mínimo (nome ou iniciais, sem saúde) | 15–20 dias | Médio (nome + condição de ENEE já é dado sensível) |
| **N2 Documentos** | PEI-AC por estudante × componente × período, parecer por etapa, relatório do conselho, encontros bimestrais, horário de atendimento. Texto livre pedagógico, sem laudo | Sensível (necessidades e adaptações) | 25–35 dias | Alto (exige 2.6 completo) |
| **N3 Completo** | Anexos IV a VI (instrumentais de saúde, família, renda), certificação diferenciada e terminalidade específica | Sensível e socioeconômico | 20–30 dias | Muito alto |

**Recomendação:** executar **N0 + N1** primeiro, avaliar com o NAPNE/CTP, e só então decidir N2. O N3 contém renda, moradia, Bolsa Família e BPC (Anexo V): é dado de Serviço Social que, em geral, deve ficar **no SEI com acesso restrito**, não num sistema de gestão de horários.

### 2.6 Segurança e LGPD (o que muda de natureza)

O sistema foi projetado para **minimizar** dados de estudantes (a Assistência Estudantil, por exemplo, só vê refeições). O PEI-AC inverte isso.

- **Base legal e natureza:** dado de saúde é **sensível** (LGPD art. 11) e os titulares são majoritariamente **menores** (art. 14, melhor interesse). Exige RIPD (relatório de impacto) e validação do encarregado de dados, **antes** de qualquer N2.
- **Minimização:** a Resolução dispensa laudo (Art. 11) e o CID aparece só nos anexos. **Não guardar CID nem laudo no sistema**; registrar apenas a *necessidade educacional* em texto ("precisa de material ampliado"), que é o que o docente precisa.
- **Controles técnicos novos:** (a) acesso por vínculo e papel, com **negação por padrão**; (b) **registro de toda leitura** de ficha de estudante na auditoria (hoje a auditoria registra gravações); (c) campos sensíveis **criptografados em repouso** (chave separada do banco); (d) exportações e e-mails **sem diagnóstico**; (e) nunca no WhatsApp; (f) retenção e eliminação definidas (a Res. 142 fala em acesso restrito no SEI, não em prazo); (g) backup com a mesma proteção; (h) **testes automatizados de vazamento** (um docente não vê estudante de turma que não é dele).
- **Sigilo (Art. 12):** só gestão de ensino, NAPNE, CAE, CTP, coordenação e docentes **do estudante**. A CCA, hoje sem acesso a nomes, precisaria de exceção explícita para arquivar a pasta (Art. 16) ou continuar só no SEI.
- **Recusa (Anexo III):** o estudante pode recusar o acompanhamento; o sistema deve respeitar (não gerar PEI-AC nem alertas) e registrar a recusa.

### 2.7 Modelo de dados proposto (resumo)

| Entidade | Conteúdo | Observação |
|---|---|---|
| `Estudante` | id, nome, matrícula, turma, situação | Reaproveitável por PPE/PPI/diários |
| `AcompanhamentoENEE` | estudante, origem da identificação (a/b/c), etapa do fluxo, datas, número SEI, status do Termo (concordou/recusou/omissão) | N1 |
| `Comite` / `MembroComite` | portaria, vigência, membros por papel; docentes entram pelas ofertas | N1 |
| `PeiAc` | estudante × oferta × período; histórico, necessidades, objetivos, conteúdos, metodologia, avaliação (campos do Anexo VII) | N2 |
| `AcessibilidadeCurricular` | PeiAc, porte (grande/pequeno), elemento (objetivos, temporalidade, conteúdo, metodologia, avaliação…), descrição | N2 |
| `ParecerDescritivo` | PeiAc, etapa, texto, data | N2, vinculado a `EtapaLetiva` |
| `EncontroCAEE` | data, pauta, presentes, encaminhamentos (bimestral) | N1/N2 |
| `PedidoDeApoio` | tipo, antecedência exigida, data da atividade, status (NAPNE) | prazos 15/20/5 dias |
| `ConselhoDeClasse` | período, relatório (Anexo XII) | N2 |
| `Certificacao` | tipo, relatórios IX/X/XI | N3 |

Todas ligadas ao futuro `Curso` (parte 3) para que o NAPNE do campus veja estudantes de vários cursos.

### 2.8 Pontos a decidir com o NAPNE, a CTP e a Direção de Ensino

1. O sistema guarda o conteúdo do PEI-AC ou só o andamento (N1)?
2. Quem cadastra os estudantes ENEE e com base em quê (lista da CCA, Anexo I)?
3. NAPNE, Psicologia, Enfermagem e Serviço Social terão login? Com que visão?
4. O horário de atendimento do Art. 29 será gerenciado aqui (junto à grade) ou no PIT/RIT?
5. O que a CCA pode ver para cumprir o Art. 16?
6. O docente que acumula cargo e docência verá os estudantes só pela docência?
7. Política de retenção dos dados do PEI-AC e de eliminação ao fim do curso.

## 3. Expansão 2: vários cursos integrados

### 3.1 Estado atual (o que prende o sistema a um curso)

| Aspecto | Hoje |
|---|---|
| Curso | **Não existe a entidade.** O curso é implícito: `Turma.anoCurso` (1–3), `Turma.codigo` (`REDES-1…3`), matriz em `Disciplina` |
| Textos | O termo "Redes" aparece em **~120 arquivos**; ~50 ocorrências são fixas ao curso (nomes de turma, mensagens, seed, Ajuda) |
| Unicidade | `Disciplina.codigo` e `Turma.codigo` são únicos **globalmente** |
| Perfis | `Role` fica no `User`, **global**: o Coordenador é coordenador de "tudo" |
| Horário | `BlocoHorario` (turno × ordem) e a grade são únicos; docentes compartilhados entre turmas (bom) |
| Calendário | Etapas e semestres por **ano**, sem curso |
| Regras | CH ÷ 20 (semestral) ou ÷ 40 (anual), três anos, núcleos, semestres 1–6 só nas técnicas, dados fixos de refeição |
| Comunicação | Grupos e setores do campus (CAE, CTP, CCA, Gestão) no seed |
| Testes | A suíte E2E e o `db:demo` assumem um curso |

O lado bom: **o professor já é uma entidade única** (`User`) e a detecção de conflitos de horário já olha todas as turmas. Se os outros cursos entrarem **no mesmo banco**, o conflito de um docente que leciona em dois cursos é detectado de graça.

### 3.2 Três arquiteturas possíveis

| Opção | Descrição | Resolve "professor em vários cursos"? | Custo | Veredito |
|---|---|---|---|---|
| **A. Uma instância por campus, com vários cursos** | Cria `Curso`; turmas, matrizes, ofertas e coordenações passam a ter curso; usuários, blocos e calendário do campus são compartilhados | **Sim, sem integração** (mesmo banco) | Médio-alto, uma vez | **Recomendada** |
| B. Uma instância por curso, sem ligação | Replicar o deploy para cada curso | Não (conflitos entre cursos invisíveis) | Baixo | Só serve se os cursos não compartilham docentes |
| C. Plataforma multi-instituição (vários campi/tenants) | Isolamento por campus, SSO, administração central | Parcial entre campi | Alto | Só com demanda e patrocínio institucional |

**Recomendação:** A, deixando o modelo preparado para C (um `campusId` opcional nas tabelas de topo, ou simplesmente um deploy por campus). Entre campi, o docente que dá aula em outra unidade continua sendo tratado como hoje: **horários indisponíveis** (`IndisponibilidadeDocente`), com um futuro "intercâmbio de disponibilidade" por arquivo ou API só se houver demanda real.

### 3.3 O que muda por área (opção A)

| Área | Mudança | Esforço |
|---|---|---|
| Modelo de dados | `Curso` (nome, duração em anos, regime anual/semestral, eixo, ativo); `Turma.cursoId`, `Disciplina.cursoId` (ou `Matriz`), códigos únicos **por curso**; migração do que existe para o "Curso de Redes" | 5–8 dias |
| Autorização | Perfis **com escopo**: Coordenador *do curso X*, "Coordenador geral/Direção do campus", CTP/AE/CCA/NAPNE com escopo de campus. Todas as consultas filtram pelos cursos do usuário | 8–12 dias (a mais delicada: toca quase toda tela) |
| Calendário | Calendário do campus com **sobreposição opcional por curso** (semestres diferentes, recessos específicos) | 4–6 dias |
| Grade, ofertas, conflitos | Filtrar por curso; **conflito de docente entre cursos** (já funciona) e visão "docente multicurso" (Minha grade com todos os cursos) | 4–6 dias |
| Ausências e substituição | Substituto sugerido pode vir de outro curso; avisos de refeição somam **todas as turmas do campus** | 3–5 dias |
| Alimentação (AE) | Previsão agregada por campus, não por curso | 2–3 dias |
| Regras por curso | CH semanal (÷20/÷40), anos, semestres e núcleos viram **configuração do curso** em vez de constantes | 4–6 dias |
| PPE/PPI/diários | As regras vêm do ROD (institucionais, iguais para todos); falta só o filtro por curso | 3–4 dias |
| Comunicação e modelos | Mensagens e grupos parametrizados (nome do curso, coordenação) | 2–3 dias |
| Relatórios e exportações | Por curso e consolidado | 3–4 dias |
| Seed, demonstração e testes | Segundo curso fictício; roteiros E2E de isolamento entre cursos | 6–9 dias |
| Interface | Seletor de curso (contexto persistente), textos sem "Redes" fixo, Ajuda/manual | 4–6 dias |
| **Onboarding de um curso novo** | Assistente: criar curso → matriz (importar planilha) → turmas → ofertas → coordenador | 5–8 dias |
| **Total estimado** | | **~55–85 dias** |

### 3.4 Fases sugeridas

1. **F0, entidade Curso sem mudar comportamento.** Cria `Curso`, migra os dados existentes para "Redes" e deixa a interface idêntica. Baixo risco; elimina a maior dívida estrutural. (~10–14 dias)
2. **F1, escopo por curso nas permissões.** Coordenador do curso X; consultas filtradas; testes de isolamento. (~10–14 dias)
3. **F2, segundo curso em piloto.** Onboarding, calendário por curso, regras configuráveis; um curso real do campus como teste de generalidade. (~20–30 dias)
4. **F3, visões transversais.** Docente multicurso, conflito entre cursos, Assistência Estudantil agregada, relatórios consolidados. (~10–15 dias)
5. **F4 (opcional), multi-campus.** Só com demanda institucional.

### 3.5 Riscos

- **Regras do curso de Redes espalhadas em constantes** (CH÷20, três anos, semestres 1–6): se não virarem configuração, o segundo curso vai exigir remendos.
- **Privacidade entre coordenações:** definir se o Coordenador do curso A pode ver ausências e carga de um docente no curso B. Sugestão: vê apenas a **disponibilidade** (livre/ocupado) do docente nos outros cursos, não os detalhes.
- **Governança:** quem é a autoridade comum (Direção de Ensino) e quem aprova mudanças que afetam todos os cursos (calendário, blocos de horário).
- **Desempenho e testes:** a suíte E2E já leva ~20 minutos; um segundo curso pede estratégia de dados de teste por curso.
- **Suporte:** vários coordenadores passam a depender da mesma instância; precisa de um responsável técnico e de rotina de atualização.

## 4. Como as duas expansões se combinam

- O **PEI-AC é por estudante e por curso**; o NAPNE do campus acompanha estudantes de **todos** os cursos. Isso favorece a opção A (campus com vários cursos) e favorece construir a **entidade Estudante e a entidade Curso antes** do PEI-AC, para evitar migração dupla.
- O PEI-AC usa **ofertas e docentes**, que no multicurso passam a ser por curso: o CAEE de um estudante é formado pelos docentes das ofertas **da turma dele**.
- Ambos pedem **papéis com escopo** (NAPNE e Coordenador de curso). Resolver o RBAC com escopo **uma vez** atende às duas frentes.

### Sequência sugerida

| Ordem | Entrega | Quando |
|---|---|---|
| 0 | Concluir o piloto 2027.1 como está (congelamento 04/01, piloto 11/01) | até 02/2027 |
| 1 | Decisões da seção 5 e validação com NAPNE, CTP e Direção de Ensino | 02–03/2027 |
| 2 | **N0 do PEI-AC** (referência, modelos, prazos gerais) | pode entrar cedo, sem risco |
| 3 | **F0 e F1** (Curso e escopo por curso) + entidade Estudante | 03–05/2027 |
| 4 | **N1 do PEI-AC**, já ciente de curso | 05–06/2027 |
| 5 | Decisão sobre N2 após RIPD e parecer do encarregado | 06/2027 |
| 6 | F2 (segundo curso) e F3 | 2027.2 |

## 5. Decisões do usuário (30/11/2026)

| # | Decisão |
|---|---|
| 1 | **Confirmado:** o documento é o **PEI-AC** (Res. 142). |
| 2 | **Aceita a sugestão:** acompanhar o processo primeiro (N0 + N1); o documento oficial segue no SEI. |
| 3 | **Ambição:** ir o mais longe possível, com **prioridade para apoiar a produção dos documentos que serão anexados ao SEI** (PEI-AC, Parecer Descritivo, Relatório do Conselho de Classe, Termo, relatórios de certificação). |
| 4 | **Arquitetura A:** uma instância por campus, com vários cursos. |
| 5 | **Segundo curso (piloto da F2):** curso integrado em **Agropecuária**. |
| 6 | **Parecer do encarregado de dados e RIPD:** o usuário fará **depois**; até lá, nada de dado sensível persistido (ver 5.1). |

### 5.1 Como conciliar as decisões 2, 3 e 6

Produzir os documentos exige que alguém digite o conteúdo (necessidades, adaptações, pareceres). Sem o RIPD, **o servidor não deve guardar esse conteúdo**. Proposta de trabalho: **geração sem guardar** (stateless): o formulário monta o documento no navegador/servidor e entrega **PDF/DOCX para anexar no SEI**, sem gravar o conteúdo no banco. O que o sistema **guarda** é só o andamento (N1: etapa, prazos, número SEI, responsáveis). Quando o RIPD sair, a gravação do conteúdo (N2) vira uma decisão separada, sem retrabalho nos modelos.

### 5.2 Plano de trabalho derivado

1. **N0 + geração de documentos sem guardar:** modelos do Anexo VII (PEI-AC), VIII (Parecer Descritivo), XII (Relatório do Conselho de Classe), III (Termo) e II (identificação espontânea), com cabeçalho do campus e do curso, prontos para PDF/DOCX; Ajuda com o fluxo e os prazos.
2. **F0:** entidade *Curso* (sem mudar o comportamento) e, em seguida, **Estudante**.
3. **N1:** acompanhamento do processo e prazos, já ciente de curso.
4. **F1 e F2:** escopo por curso e **Agropecuária** como segundo curso (atenção: regime e matriz podem diferir, por exemplo ano letivo anual e carga em horas-aula; levantar a matriz antes).
5. N2 (guardar conteúdo) só depois do RIPD.

## 6. Material de apoio

- Resolução 142 (texto extraído em 30/11/2026); anexos I a XII mapeados na seção 2.1 e 2.7.
- Documentos do projeto relacionados: `docs/ARQUITETURA_LGPD.md`, `docs/estudos/REVISAO_SEGURANCA_LGPD.md`, `docs/estudos/INTEGRACAO_SUAP_QACADEMICO.md`, `docs/FSD.md`, `prisma/schema.prisma`, `src/lib/auth/rbac.ts`.
