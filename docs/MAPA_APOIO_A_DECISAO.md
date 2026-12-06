# Mapa: apoio à decisão sem trocar de tela

Levantamento de 05/12/2026. Princípio: quem decide numa tela deve ver ali, de forma resumida, o que já existe em outra parte do sistema. Cada item indica o que a tela mostra hoje, o que falta, de onde vêm os dados (quase tudo já calculado) e quem ganha. Prioridade: **A** alta (decisão com prazo ou impacto em terceiros), **B** média, **C** conforto.

## Em andamento

| Tela | Apoio | Situação |
|---|---|---|
| Ausência (Coordenação) | Grade de cada turma do docente, situação das disciplinas (dadas × previstas, atraso, excesso, folga da grade), dias letivos para repor, efeito de dispensar o dia | Implementado nesta branch; falta conferir no navegador |

## Coordenação

| # | Tela de decisão | O que falta mostrar ali | Fonte já existente | Prio |
|---|---|---|---|---|
| 1 | Ausência: escolha do substituto | Carga do candidato no dia (aulas que ele já tem, janelas) e quantas substituições ele fez no semestre, para distribuir o peso | grade, coberturas, `sugerirSubstitutos` | A |
| 2 | Ausência: reposição (prazo de 15 dias letivos) | Datas candidatas com janela livre do docente e da turma; conflito com avaliação/etapa | calendário, grade, `prazoDeReposicao` | A |
| 3 | Ausência: dispensa | Efeito na alimentação já aparece; somar o histórico de dispensas da turma no semestre | coberturas, alertas de alimentação | B |
| 4 | Grade: editar turma | Destacar células sinalizadas e choques ao espiar outra turma (já listado nos pendentes) | conferência de grade | B |
| 5 | Preferência de dias do docente (acatar ou não) | Carga semanal, turmas do docente e quantos já foram acatados por dia da semana | ofertas, grade, disponibilidade | B |
| 6 | Ofertas (distribuir disciplinas) | Carga do docente na grade (aulas por dia, dias no campus) e preferências, não só horas | grade, disponibilidade | A |
| 7 | PPI: decidir solicitação | Resumo do estudante: PPI de outras disciplinas, horas já aprovadas, calendário até o fim da etapa | ppi, calendário | B |
| 8 | PPE: situação e encontros | Frequência dos encontros e prazo do semestre, e a progressão da disciplina de origem | ppe, diários | B |
| 9 | Diário: corrigir ou cobrar lembrete | Ausências e reposições da oferta no semestre (explicam o atraso) | ausências, reposições | A |
| 10 | Calendário: editar dia letivo | Prévia do impacto já existe; somar quais diários passam a ter grade curta | `deficitProjetado`, conferência | A |
| 11 | Processos SEI (mover cartão) | Prazo e vínculo com PPE, PPI ou ausência de origem, com link | processos | C |

## Docência

| # | Tela | O que falta | Fonte | Prio |
|---|---|---|---|---|
| 12 | Responder convite de substituição | Situação da disciplina da turma (se a aula é só ocupação ou vale como crédito no diário dele), outras aulas dele no dia | grade, `creditosDeSubstituicao` | A |
| 13 | Informar a própria ausência | Quantas aulas já perdeu, saldo do diário e prazo de reposição, antes de enviar | diários, reposições | B |
| 14 | Definir PEI ou Dependência | Prazo regimental e carga do estudante | ppe, calendário | C |
| 15 | Preferência de dias | Quantas turmas e aulas por dia ele tem na grade do semestre anterior | grade | C |
| 16 | Meus diários | Dias letivos restantes e folga da grade por disciplina (mesma conta da ausência) | `leituraParaDecisao` | B |

## Direção e CTP

| # | Tela | O que falta | Fonte | Prio |
|---|---|---|---|---|
| 17 | Relatórios | Passar de tabelas para pontos de atenção: turmas com muitas dispensas, diários em atraso, reposições vencidas, com link para a tela de ação | agregações | A |
| 18 | Painel inicial (Direção) | Resumo da semana do curso: ausências abertas, reposições vencendo, diários críticos | painel/agenda | B |

## Assistência Estudantil, CCA e outros setores

| # | Tela | O que falta | Fonte | Prio |
|---|---|---|---|---|
| 19 | Alimentação: dar ciência | Motivo da alteração (ausência e docente), horário do SLA e se a turma já foi avisada; histórico de cancelamentos da turma | alertas, ausência | A |
| 20 | CCA: fichas de PPI | Situação da solicitação e pendências antes de emitir em lote | ppi | C |
| 21 | CCA: acompanhar diários | Ausências e reposições da oferta ao lado do atraso | ausências, reposições | B |

## Peças reutilizáveis

Para não repetir código em cada tela, vale extrair:

1. **Quadro de grade compacto** com a turma ou o docente do dia (já existe `QuadroGrade`).
2. **Leitura da disciplina** (`leituraParaDecisao` e `folgaDeTempo`): usada pela ausência, pelos Diários e pela docência (#9, #12, #16).
3. **Cartão resumo do docente**: carga, dias no campus, substituições e ausências do semestre (#1, #5, #6, #12).
4. **Janela recolhível (`<details>`)** como padrão, aberta só no primeiro item, para a tela não crescer.

## Ordem sugerida

1. Concluir a ausência (esta branch), incluindo o cartão do docente para escolher substituto (#1).
2. Convite do docente (#12) e Diários com a mesma leitura (#16, #9).
3. Reposição com datas candidatas (#2) e Ofertas com a carga na grade (#6).
4. Relatórios como pontos de atenção (#17) e Alimentação com contexto (#19).

Observação: este mapa vem da leitura das telas e das permissões em `src/lib/auth/rbac.ts`, sem consulta aos usuários. Vale validar a prioridade com a Coordenação antes de implementar.

## Situação da implementação (05/12/2026)

Implementado na branch `apoio-a-decisao`, conferido por `tsc` e testes unitários, **ainda não conferido no navegador**:

| # | O que foi feito |
|---|---|
| Ausência | Janela com grade e situação das disciplinas do docente, veredicto (atraso, excesso), folga da grade, dias letivos para repor e efeito de dispensar o dia |
| 1 | Tabela "Quem pode ocupar os horários": aulas no dia e substituições no semestre de cada candidato |
| 2 | Datas com bloco livre para a turma e o docente até o prazo, em Reposições e na ausência (pela grade normal) |
| 3 | Dispensas já ocorridas na turma no semestre, na janela da ausência |
| 4 | "Espiar outra turma" aponta choques de professor com a grade em edição; a conferência passa a guardar os horários que aponta e o editor os destaca ("Apontado na conferência") depois de "Conferir todas as turmas" |
| 5 | Carga do professor na grade (aulas por semana, turmas, dias) ao decidir a preferência |
| 6 | Ofertas: aulas por semana e dias com aula de cada professor, por semestre |
| 7, 8, 14 | PPI e PPE (inclui definir modalidade): dias letivos que restam até o fim do período |
| 9 | Diário: ausências da disciplina e reposições pendentes |
| 10 | Prévia do calendário: quantas disciplinas passam a ter (ou deixam de ter) a grade curta |
| 12 | Convite recebido: se a aula conta no diário do docente e quantas aulas ele tem no dia |
| 13 | Informar ausência: situação das disciplinas do docente antes de enviar |
| 15 | Preferência do docente: carga na grade como referência |
| 16, 21 | Diários (docente e CCA): coluna com a folga da grade restante |
| 17 | Relatórios: pontos de atenção com link para a tela de ação |
| 18 | Painel da Direção e da CTP: situação do curso (só números) |
| 19 | Alimentação: origem do aviso, horas até a refeição e avisos recentes da turma (sem identificar o docente, por minimização de dados) |
| 20 | Fichas de PPI: resumo da turma antes de emitir o lote |

**Adiado por decisão do usuário (05/12/2026):** #11 (vínculo do processo SEI com a ausência, o PPE ou o PPI de origem) entra nas fases avançadas, junto com a integração com o SEI. 

**Decisão (06/12/2026):** o usuário aprovou os limites do indicador de prazo para repor (apertado com 15 dias letivos ou menos, ou folga de 2 aulas ou menos). Registrado como G53 no `docs/FSD.md`.
