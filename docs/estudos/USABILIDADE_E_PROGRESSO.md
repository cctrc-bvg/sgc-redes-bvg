# Estudo de usabilidade e medição do progresso (29/11/2026)

> Estudo feito sobre o código e a documentação do estado de 29/11/2026 (74 telas, FSD, FLUXOS.md, Ajuda).
> **Não houve teste com usuários nem em celular**: o que está aqui vem da leitura do sistema. Os achados marcados
> "a confirmar" precisam de uma conferência na tela ou de um teste com a Coordenação.
> Ficou de fora do cálculo, por decisão do usuário: integração SUAP/Q-Acadêmico, login Google, Fase 3 do FSD
> (laboratórios, estoque/DAP, atas, eventos), importação dos diários por planilha e envio automático pela Evolution API.

---

## 1. O que já está bom (não mexer)

- Tela inicial por perfil, com "Precisa da sua atenção" primeiro e só quantidades (`src/lib/painel/acoes.ts`).
- Trilha de navegação em 45 das 74 telas; um menu só, com ícone e descrição (`src/lib/navegacao.ts`).
- Formulários que funcionam sem JavaScript; cor nunca é a única pista; mensagens prontas com um clique.
- Ajuda com 14 tópicos, diagramas por responsável e manual gerado.
- Tudo o que o docente faz, a Coordenação também faz (RNF06).

## 2. Achados de usabilidade (ordem de impacto)

| # | Achado | Onde | Impacto | Proposta |
|---|---|---|---|---|
| U1 | **Só a PPI tinha busca.** Usuários, PPE, ofertas, disciplinas e ausências só tinham filtros fixos; não dava para achar um estudante ou docente pelo nome. Só a Auditoria tinha paginação; as demais listas carregavam tudo. | `usuarios`, `ppe`, `ppi`, `ofertas`, `disciplinas`, `ausencias` | Alto | Campo "Buscar" (nome, matrícula, e-mail) e filtros de situação nessas listas, com paginação. |
| U2 | **Não existem telas de carregamento, erro ou "não encontrado"** (`loading.tsx`, `error.tsx`, `not-found.tsx`). Numa VM com banco sob carga, a tela fica parada sem aviso; um erro mostra a página padrão do framework. | `src/app` | Alto | Três arquivos com mensagem em português, botão "Tentar de novo" e link para o Início. |
| U3 | **Não há roteiro de início de ano.** Os cartões "Datas do semestre / Disciplinas sem professor / Turmas sem grade" ajudam, mas a ordem correta (calendário → etapas → turmas → ofertas → grade → comunicação) só está na Ajuda. | tela inicial da Coordenação | Alto (vai ser usado já em dezembro) | "Preparar o ano letivo": lista com estado de cada passo (feito, falta, quanto falta) e link direto. |
| U4 | **Grade e ofertas não podem ser copiadas do ano anterior.** Só o calendário tem "Criar a partir do ano anterior". A distribuição de disciplinas e a grade costumam mudar pouco de um ano para outro. | `ofertas`, `grade` | Alto | "Copiar do ano anterior" para ofertas (troca de ano e de docente editáveis) e para a grade, com prévia. |
| U5 | **Ajuda separada do trabalho.** Só 1 tela leva para a Ajuda; quem trava numa tela precisa sair e procurar o tópico. Termos como *oferta*, *janela livre*, *ocupar o horário*, *etapa*, *PEI × PPE*, *dia emprensado* não têm glossário. | todas as telas | Médio | Botão "Como funciona esta tela" em cada página (leva ao tópico certo) e um glossário na Ajuda. |
| U6 | **Alterações não salvas só avisam no editor do calendário.** Nos demais formulários longos (grade, diário, PEI, comunicação avulsa), sair da página perde o que foi digitado, sem aviso. | formulários | Médio | Aviso ao sair em formulários com mais de um campo preenchido. |
| U7 | **Decisões de ausência sem "desfazer" visível.** A decisão por horário (substituir, adiantar, dispensar) dispara avisos de refeição; corrigir um engano exige refazer a decisão. | `ausencias/[id]` | Médio | Resumo da decisão antes de confirmar e "Desfazer" por alguns minutos (a confirmar como está hoje). |
| U8 | **A Coordenação não tem uma visão da semana.** Ausências, substituições, refeições e diários estão em telas diferentes; a tela inicial dá contagens, não a agenda da semana. | `painel` | Médio | Cartão "Semana": dia a dia, com ausências, trocas, refeições e eventos do calendário. |
| U9 | **Tabelas sem ordenação.** Não dá para ordenar por data, turma ou situação nas listas longas. | listas | Baixo/Médio | Ordenação por coluna (links `?ordem=`), sem JavaScript. |
| U10 | **Celular não foi verificado.** O editor do calendário tem modo de toque; as demais telas (grade, ausências, Minha grade) não foram revisadas em tela pequena. O docente provavelmente usa o celular. | telas do docente | Médio (a confirmar) | Revisar Minha grade, Informar ausência e convites em 360 px; é o que o docente mais usa. |
| U11 | **Calendário:** sem comparação com o ano anterior ("o que mudou") e sem conferência automática contra o calendário oficial. | `calendario` | Baixo | Aviso "N dias letivos a menos que 2026", útil em 2027. |
| U12 | **Senha:** "esqueci a senha" depende da Coordenação (já registrado no backlog, depende de SMTP). | login | Baixo | Manter até haver SMTP institucional. |

## 3. Novos requisitos propostos

Numeração própria (NR) para não confundir com os RF do FSD. Esforço em dias de desenvolvimento, estimativa grosseira.

| NR | Requisito | Origem | Esforço | Para o 2027.1? |
|---|---|---|---|---|
| NR01 | Busca, filtro e paginação nas listas | U1 | 2 | Sim |
| NR02 | Telas de carregamento, erro e "não encontrado" | U2 | 0,5 | Sim |
| NR03 | Roteiro "Preparar o ano letivo" com estado de cada passo | U3 | 2 | Sim |
| NR04 | Copiar ofertas e grade do ano anterior, com prévia | U4 | 3 | Sim |
| NR05 | Ajuda contextual em cada tela e glossário | U5 | 1,5 | Sim |
| NR06 | Aviso ao sair de formulário não salvo | U6 | 1 | **Feito** (30/11/2026) |
| NR07 | Resumo e "desfazer" nas decisões de ausência | U7 | 1,5 | **Feito** (30/11/2026) |
| NR08 | Cartão "Semana" na tela inicial da Coordenação (ausências, pendências e eventos; refeições e diários ficaram de fora) | U8 | 3 | **Feito** (30/11/2026) |
| NR09 | Ordenação por coluna (Usuários, Turmas, Disciplinas e Ausências feitas; falta Diários e PPE/PPI) | U9 | 1 | Parcial |
| NR10 | Revisão para celular das telas do docente | U10 | 1,5 | Sim |
| NR11 | Comparação do calendário com o ano anterior (total, etapas, sábados e meses; a conferência contra o calendário oficial segue manual) | U11 | 1 | **Feito** (30/11/2026) |
| NR12 | **Teste de usabilidade** com Coordenação, um docente e a Assistência Estudantil, e ajustes | todos | 3 | Sim |
| | **Total** | | **21 dias** | **10,5 dias para o 2027.1** |

Sugestão de ordem: NR02, NR01, NR04, NR03, NR05, NR10 e, antes do congelamento de 04/01, o teste NR12. O restante entra depois do piloto.

## 3A. Plano de execução e andamento (29/11/2026)

Ordem de trabalho: o que reduz risco no 2027.1 primeiro, em entregas pequenas, cada uma com teste e tópico na Ajuda.

| Ordem | NR | Situação |
|---|---|---|
| 1 | NR02 telas de carregamento, erro e "não encontrado" | **Feito** (`loading.tsx`, `error.tsx`, `not-found.tsx` no painel e na raiz) |
| 2 | NR01 busca e páginas | **Feito** em Usuários, PPE (busca + páginas), Disciplinas e Ausências (a PPI já tinha); componentes `BuscaLista` e `Paginacao`, regras em `src/lib/lista.ts` |
| 3 | NR04 copiar ofertas e grade do ano anterior | **Feito** (prévia e cópia em Ofertas) |
| 4 | NR03 roteiro "Preparar o ano letivo" | **Feito** (`/ano-letivo`) |
| 5 | NR05 Ajuda em cada tela e glossário | **Feito** ("Como funciona esta tela" e Glossário no topo de cada tela) |
| 6 | NR10 revisão para celular das telas do docente | **Feito** (30/11/2026: medido em 375 px; o calendário estourava a largura e foi corrigido; `e2e/celular.spec.ts` protege) |
| 7 | NR12 teste de usabilidade com usuários | Depende do usuário |
| 8 | NR06 | **Feito** (`AvisoAoSair` em 16 formulários longos; `e2e/aviso-ao-sair.spec.ts`; não cobre links internos do Next) |
| 9 | NR07, NR08, NR09, NR11 | Depois do piloto |

## 4. Progresso do desenvolvimento

Método: três blocos com pesos definidos por mim (o peso é um julgamento; o que importa é a nota de cada item).
"Desenvolvido" = código pronto, com teste automático e documentado. "Validado" = usado com dados e pessoas reais, o que ainda não aconteceu.

### Bloco A — Funcionalidades do escopo (peso 60%)

| Item | Desenvolvido | Observação |
|---|---|---|
| RF01 Grade e janelas livres | 100% | inclui sábados letivos, importação e impressão |
| RF02 Ausência e remanejamento | 100% | inclui informar a própria ausência, convites, reposição, ocupação por outro docente |
| RF03 Motor de impacto alimentar | 100% | |
| RF04 SLA da Assistência Estudantil | 100% | |
| RF05 Comunicação | 100% | semiautomático (o modo automático ficou para depois) |
| RF06 PPE / PEI | 100% | |
| RF07 PPI | 100% | |
| RF08 Semáforo de diários | 100% | |
| RF08-A Progressão automática dos diários | 90% | falta a conferência do Art. 105 (avaliação final 3 dias letivos após a média parcial) e o prazo da frequência por aula |
| RF09 Kanban SEI | 100% | |
| Acréscimos das sessões (calendário e editor visual, períodos especiais, relatórios, auditoria, Ajuda e manual, docência acumulada, perfil CCA, retenção e LGPD) | 100% | |
| **Média do bloco** | **99%** | usei **97%** por prudência (o PR de hoje no calendário ainda não foi testado por usuários) |

### Bloco B — Requisitos não funcionais e produção técnica (peso 15%)

| Item | Pronto | Observação |
|---|---|---|
| RNF01 Capacidade | 80% | dimensionamento medido com dados sintéticos; falta com dados reais |
| RNF02 Disponibilidade | 60% | `/api/saude` e healthcheck prontos; monitoramento e HA dependem da TI |
| RNF03 Segurança e recuperação | 70% | backup com script; falta o teste de restauração |
| RNF04 Atualização sem perda | 75% | `atualizar.sh` e ensaio de migração prontos, **nunca rodaram de ponta a ponta** |
| RNF06 Pouca adesão dos docentes | 100% | |
| Segurança e LGPD | 90% | revisão feita; falta validar os prazos de retenção com a Direção e agendar o cron |
| **Média do bloco** | **79%** | |

### Bloco C — Prontidão para o uso real (peso 25%)

| Item | Pronto | Observação |
|---|---|---|
| VM, https, proxy, backup externo (TI) | 0% | pedido ainda não feito |
| Teste com usuários reais | 20% | um teste em 25/11 (perfil Coordenação que leciona) |
| Carga dos dados reais de 2027.1 | 0% | calendário, matriz, distribuição, grade |
| Suíte E2E completa | 60% | rodou por partes; falta a rodada completa em banco novo |
| Ensaio com a Coordenação (dezembro) | 0% | |
| Treinamento | 0% | previsto para 04 a 08/01 |
| **Média do bloco** | **13%** | |

### Resultado

| Bloco | Nota | Peso | Contribuição |
|---|---|---|---|
| A. Funcionalidades | 97% | 60% | 58,2 |
| B. Não funcionais | 79% | 15% | 11,9 |
| C. Prontidão | 13% | 25% | 3,3 |
| **Total** | | | **73%** |

- **Código das funcionalidades do escopo atual: cerca de 97% desenvolvido.**
- **Projeto como um todo, até o uso real: cerca de 73%.** O que falta é, em quase tudo, validação, TI e dados, não código.
- **Com os refinamentos de usabilidade (seção 3) como um quarto bloco**, sem nada feito (0%), e pesos reequilibrados
  (A 55%, B 15%, C 20%, D 10%): 0,55 × 97 + 0,15 × 79 + 0,20 × 13 + 0,10 × 0 = **cerca de 68%**. Contar os 12 NR como
  itens do bloco A distorceria a conta, porque são ajustes pequenos perto dos módulos já prontos.
- Não há medida do esforço já gasto; por isso a medição é por itens e por entrega, não por horas.
- Os pesos são julgamento meu. Mudar o peso da prontidão (bloco C) é o que mais altera o total.

## 5. O que fazer agora (sugestão)

1. Hoje: commitar o PR do calendário (layout, feriados, etapas automáticas, duplo clique) e testar com a Coordenação.
2. Até 04/12: pedir à Direção os dados de 2027.1 e à TI a VM (bloco C, o mais baixo e o que mais pesa).
3. 07 a 18/12: NR02, NR01, NR04, NR03, NR05 e NR10 (10,5 dias).
4. Ensaio com a Coordenação em banco separado (NR12), correções e congelamento em 04/01.
