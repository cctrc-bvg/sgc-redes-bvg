# Próximos Passos — Retomada do Desenvolvimento

> Atualizado em **29/11/2026** (a **seção 0** traz o estado e os próximos passos mais recentes; as seções 1 a 8 refletem o estado de 27/11, com os PR #1 a #12 mesclados). **Todo o backlog de código está feito; o que resta depende do usuário ou da TI (seção 3).** Leia este arquivo inteiro antes de continuar: estado do projeto, o que depende do usuário, o backlog, as decisões e as armadilhas já encontradas.
> **Roadmap até o semestre 2027.1 (início em 11/01/2027): [ROADMAP_2027_1.md](ROADMAP_2027_1.md).**
> Teste manual em Docker local, com roteiro: [TESTE_MANUAL.md](TESTE_MANUAL.md).

---

## 0-A. ESTADO NO FIM DA SESSÃO DE 30/11/2026 (tarde) — LER PRIMEIRO

**Branch `usabilidade-nr06-nr09` (PR #15 aberto, enviado até `5029514`).** Já no PR #15: NR06, NR07, NR08, NR09 (Usuários, Turmas, Disciplinas, Ausências), NR11 e o estudo de expansão. A E2E completa (73 roteiros) passou em banco novo `sgc_e2e_b` **antes** do trabalho abaixo.

**SEM COMMIT (árvore suja; parte já em `git add`, parte não). Tudo com tsc limpo e 611 testes unitários passando; falta E2E:**
1. **Barra de ações nas telas de cadastro** (Usuários, Turmas, Disciplinas, Ofertas): `BarraDeAcoes` (já existia, usada por Grade e Calendário) ganhou o parâmetro `ajuda` com "Como funciona esta tela" e "Glossário" em destaque e `print:hidden`; o link solto do layout some nessas telas (`src/lib/telas-com-barra.ts`). Pedido do usuário: vale para **todas as telas de cadastro**; falta aplicar às demais (ex.: calendário/etapas, PPE, PPI, Processos, Comunicação) se o usuário quiser.
2. **Fichas de PPI** (pedido do usuário): permissão nova `ppi:fichas` (Coordenação e **CCA**; `docs/FSD.md` G31 atualizado); `/ppi/fichas` (por turma), `/ppi/fichas/lote?turma=` (um arquivo com todas as fichas, uma por página; grava auditoria `EMITIU_FICHAS_PPI_TURMA`), `/ppi/[id]/ficha` agora aceita `ppi:fichas`; componente `src/components/ficha-ppi.tsx`; função "Fichas de PPI" no menu da CCA (`ocultarCom: 'ppi:ver'`); tópico `ppi` da Ajuda visível à CCA. Testes: `auth.test.ts`, `topicos.test.ts`, `e2e/inclusao-fichas.spec.ts`.
3. **PEI-AC, nível N0** (decisão do usuário: gerar os documentos para o SEI **sem guardar conteúdo** até o RIPD): permissão `inclusao:ver` (Coordenação, Professor/docência, CTP, Direção; **não** AE nem CCA, para decidir no N1), menu "Inclusão (PEI-AC)", `/inclusao` (fluxo, prazos da Res. 142, lista de modelos) e `/inclusao/documentos/[slug]` (editor só no navegador, prévia para imprimir em PDF, nada vai ao servidor); modelos dos Anexos II, III, VII, VIII e XII em `src/lib/inclusao/`; módulo `inclusao` em `MODULOS`; tópico da Ajuda. Testes: `src/lib/inclusao/inclusao.test.ts`, `e2e/inclusao-fichas.spec.ts`.
4. **Alinhamento dos campos** (pedido do usuário, print do PEI): `Campo` e `Selecao` (`src/components/campo.tsx`) viraram coluna flex com a caixa de entrada alinhada pela base numa linha de grid (`mt-auto`). Limite: com mensagem de erro em um só campo da linha, o alinhamento se perde. **Conferir no navegador** as telas com `Campo` em grid (PPE/PEI, cadastros).
5. **Grade (pedido do usuário):** (a) **alertas embaixo da grade**: `div.sticky.bottom-3` depois da tabela, com a mensagem do servidor, `aviso` e `info`; (b) **visão consolidada dos docentes** (`painel-docentes.tsx` + `src/lib/grade/recomendacoes.ts`): semana de cada docente em todas as turmas, atualizada ao vivo com a grade ainda não salva (E esta turma, O outra, × indisponível/fora do campus, N noite), filtros "Desta turma/Todos/Com recomendações" e busca; (c) **recomendações de carga** (não travam): não encadear manhã+tarde+noite no mesmo dia e não pegar a 1ª aula da manhã depois de aula à noite; aparecem no painel, no resumo do topo e na célula; (d) **novo modelo `NoiteDocente`** + migração `20261130100000_noite_docente` (aditiva) e campo "Aulas à noite" em `/grade/disponibilidade` (salvar e copiar semestre). Testes: `recomendacoes.test.ts` (8) e `e2e/grade-docentes.spec.ts` (**ainda não executado**). Como a grade não tem turno da noite, o sistema só sabe das noites que a Coordenação marca.

**ATUALIZAÇÃO (30/11, noite): E2E dessa leva rodada em banco novo na imagem Docker reconstruída: grade-docentes, inclusao-fichas, acessibilidade (6), cca, ppi-ppe, grade-editor e menus, todos verdes (22). Commitado em dois; push ainda pendente de confirmação. Falta só a conferência visual no navegador (item 5).**

**ATUALIZAÇÃO 4 (01/12/2026) — declarações coletivas da PPI (implementadas, E2E ainda não rodada):** decisões do usuário: docente ou Coordenação cadastra e a Coordenação aprova (a da Coordenação já nasce aprovada); categoria do Manual + quantidade por estudante (tetos aplicados a cada um); recebem os estudantes da turma com solicitação em aberto, inclusive os que pedirem depois, com exclusão por matrícula; sem anexo (só texto, data, responsável e referência); editar/anular recalcula todos e vai para a auditoria (só ids e contagens); visível na ficha com a marca "coletiva". Tela `/ppi/declaracoes` (permissão nova `ppi:declarar`, docência + Coordenação), modelo `PpiDeclaracaoColetiva`, migração `20261201120000_ppi_declaracao_coletiva`, sincronização em `src/lib/ppi/declaracoes.ts`. Solicitações já deferidas não mudam. E2E feita (`e2e/ppi-declaracoes.spec.ts`; achou e corrigiu o uso do código da turma). Também em 01/12: revisão dos uploads (assinatura do .xlsx, defesa contra zip bomb, limites no navegador, reposição atômica; `e2e/uploads.spec.ts`) e o `docs/GUIA_DE_PLANILHAS.md`. Suíte completa: 93 verdes numa imagem nova. PENDENTE: Ajuda/FSD/manual das declarações coletivas.

**ATUALIZAÇÃO 3 (01/12/2026, madrugada) — LER PRIMEIRO:** commits locais NÃO enviados (pedir antes do push; PR #15 está em `ee8e0c1`). Entregue desde a atualização 2: **turno da noite** (blocos A 18:30–19:19, B 19:20–20:10, C 20:20–21:09, D 21:10–22:00; `Turno.NOITE`; migração `20261201090000_turno_noite_turma_noturna`, que também **descarta a tabela `NoiteDocente`**), **turma noturna** (`Turma.noturna`, sem ano do curso, só blocos da noite), **disciplinas avulsas** (sem núcleo e sem ano do curso, para lotar docentes), **noites do docente deduzidas da grade das turmas noturnas** (campo manual removido da Disponibilidade), botão **"Conferir todas as turmas"** no editor (`src/lib/grade/conferencia.ts`, caixa flutuante, link para a turma), **datas** (encontro do PEI só marcado quando a data chegou; prorrogação depois do último encontro; período de preferência não termina antes de hoje), **PEI-AC** (próximo documento do processo, impressão em lote com botão por documento e "Imprimir selecionados em um arquivo", calculadora de data-limite, cópia do rascunho em arquivo, rascunho gravado também ao sair da página), **Preparar o ano** (anos em sequência; "Acrescentar ano" na barra), **barra padrão** (Como funciona esta tela + Glossário) em Calendário, Grade, Preparar o ano, Inclusão, PPI, PPE, Processos, Ausências, Comunicação e Diários, e a varredura geral de 71 telas (desktop e celular: sem rolagem horizontal, 1 título, ajuda 1x; corrigidos controles pequenos, id repetido e os links .csv de Turmas e Usuários, que estavam com `&` no lugar de `?`). E2E completa: 80 verdes na imagem anterior; o que falhou foi corrigido e revalidado (inclusão), e os links .csv foram corrigidos (exportação ainda a revalidar após o próximo build).

**Perguntas abertas ao usuário (declarações coletivas na PPI)** — a ideia faz sentido (uma atividade que a turma toda fez, cadastrada uma vez, entra no cômputo das 40 h de todos), mas preciso destas definições antes de mexer no cálculo:
1. **Quem cadastra e quem aprova?** Coordenação do curso e docentes cadastram; a aprovação é só da Coordenação?
2. **Categoria e horas:** a declaração usa uma categoria do Manual (com limite por categoria) e quantas horas vale por estudante?
3. **Quem recebe:** todos os estudantes com solicitação de PPI na turma na data? E quem entra depois? Precisa poder **excluir estudantes** que não participaram?
4. **Comprovação:** basta a declaração (texto, data, responsável) ou deve anexar documento? (LGPD: eu evitaria guardar arquivo com dados de estudantes.)
5. **Edição e remoção:** uma declaração alterada ou removida recalcula todos? Fica na auditoria?
6. **Visibilidade:** o estudante/CCA vê a atividade coletiva nas fichas de PPI (sugestão: sim, com a marca "coletiva")?

**ATUALIZAÇÃO 2 (30/11, noite) — pedidos do usuário atendidos, commitados localmente e NÃO enviados (pedir antes do push):** (a) painel dos docentes recolhido por padrão; (b) botão direito no cartão abre o horário do docente numa caixa flutuante (portal no `<body>`, arrastável, Esc fecha) e "Espiar outra turma"; (c) janelas agora atravessam manhã→tarde (G43); (d) linhas alternadas na grade; (e) "Preparar o ano" virou assistente, com grade do 1º e do 2º semestre separadas (G45); (f) PEI-AC: abas, fluxograma navegável, editor por seções com prévia ao lado e rascunho no navegador (G46); (g) "Minha grade" imprime em PDF (`/grade/minha/imprimir`); (h) Calendário, Grade, Preparar o ano e Inclusão com "Como funciona esta tela" e "Glossário" na barra. Validação: tsc, 613 testes e E2E (grade-docentes, inclusao-fichas com 6, grade-editor, menus, cca, ppi-ppe e acessibilidade) verdes na imagem reconstruída. Armadilhas: o `build.sh` falha se o Docker Hub não responder (repetir); `position: fixed` dentro de ancestral com `transform` vira relativo (use portal); em E2E, esperar `networkidle` antes de desmarcar checkbox em form com `defaultChecked` (hidratação). Falta olhar no navegador real: janelas com dados reais, caixa flutuante em tela pequena, impressão em PDF da "Minha grade" e do documento do PEI-AC.

**Fazer ao retomar (nesta ordem; itens 1 a 4 já cumpridos):**
1. `git status`; ver se há E2E em andamento (`pgrep -f "playwright test"`) e se a porta 3123 está livre (`ss -ltnp | grep 3123`; encerrar só o PID do `node server.js` que **você** subiu). O servidor de teste da rodada de fichas pode ter ficado de pé.
2. Reconstruir a imagem de teste (`SGC_TAG=e2e docker compose build app`, ~10 min), `docker cp` para `.next/standalone`, trocar `node_modules/.prisma/client` pelo do host (`npx prisma generate` já foi rodado), **aplicar a nova migração** no banco de teste (`npx prisma migrate deploy` com `DATABASE_URL` do `sgc_e2e_b`) e subir `node server.js` na 3123 (ver "Armadilhas").
3. Rodar `e2e/grade-docentes.spec.ts`, `e2e/inclusao-fichas.spec.ts`, `e2e/cca.spec.ts`, `e2e/ppi-ppe.spec.ts`, `e2e/grade-editor.spec.ts`, `e2e/acessibilidade.spec.ts` (8 min), `e2e/menus.spec.ts`. **Resultado lido depois (imagem com tudo, exceto a grade): 15 de 18 verdes** (fichas de PPI, barra de ações, CCA, PPE/PPI e menus passaram). Falhas: (a) `inclusao-fichas` PEI-AC: erro do teste (a página 404 diz "Não encontramos…"); **já corrigido** no spec, falta rodar; (b) `acessibilidade` login e coordenação: `net::ERR_ABORTED` e login que voltou para `/login`, com cara de sobrecarga da máquina (Playwright + build Docker + vitest ao mesmo tempo); **repetir sozinho**, e só investigar o axe se falhar de novo. Nenhuma violação de acessibilidade foi reportada nas páginas novas (`/inclusao`, `/ppi/fichas`) porque a coordenação não chegou a rodá-las.
4. Se passar: **commit** em dois (sugestão: "Fichas de PPI, barra de ações nos cadastros, PEI-AC N0 e alinhamento dos campos" e "Grade: alertas fixos embaixo, visão dos docentes, recomendações e aulas à noite"), em `usabilidade-nr06-nr09`; **pedir antes do push** (vai ao PR #15). Regenerar o manual (`npm run manual`) antes de commitar.
5. Conferir no navegador (o usuário reclamou de layout duas vezes): barra de ações nos 4 cadastros, painel de docentes com 18 docentes, faixa de alertas no editor com a grade alta.

**Decisões e pedidos do usuário nesta sessão (todos registrados acima ou no estudo):** PEI-AC (Res. 142) confirmado, sem guardar conteúdo até o RIPD (o usuário fará depois); arquitetura multicurso A; 2º curso = Agropecuária; carga 1 h semanal = 20 h de CH; o levantamento de preço/comercialização foi **só interno: não registrar em repositório nem PR**.

**Pendências com push:** nenhuma (tudo até `5029514` está no PR #15). O PR #14 contém `calendario-feriados-etapas` até `5fbcacb`.

---

## 0. Retomada da sessão de 29/11/2026 (grade, disponibilidade, comunicação e calendário) — LER ANTES DO RESTO

**Onde parou.** Branch `calendario-feriados-etapas`, tudo commitado e enviado. **PR #14 aberto em 30/11/2026** (https://github.com/cctrc-bvg/sgc-redes-bvg/pull/14; inclui o commit do #13). Durante a revisão, só commits novos (sem reescrever histórico) e pedir confirmação antes de cada push. **GitHub Actions sem cota até 02/12/2026:** nada do que foi enviado passou por CI; a validação foi local (tsc, 590 testes, build do Docker, conferência com Playwright no Docker de teste).

**Entregue nesta sessão** (detalhes em `docs/FSD.md` v0.3: RF01-A a RF01-D e G34 a G42; fluxo em `docs/FLUXOS.md` seção 3):
- **Grade — editor** (`/grade/turma/[id]/editar`): arrastar e soltar; carga exata por disciplina (nem mais, nem menos; cartão sai da lista ao completar); rascunho automático (`RascunhoGrade`); versões a cada "Salvar grade" (`VersaoGrade`); desfazer/refazer (Ctrl+Z/Y global); destaques de conflito, fora da preferência, janelas, dias sem aula e dias de uma aula só; grade central com coluna lateral; combobox só nos horários vagos.
- **Distribuição automática** (`src/lib/grade/distribuicao.ts`, `custoDaGrade`): aulas de segunda a sexta, sem janelas, sem dia de uma aula só; trazer grade de outro período.
- **Disponibilidade** (`/grade/disponibilidade`, entrada própria no menu Operação): dias no campus (3 a 5), indisponibilidades, cópia de semestres anteriores, **acatar ou não acatar a preferência** do docente.
- **Preferência de dias**: docente informa em `/grade/preferencias` só com período aberto pela Coordenação (`/grade/preferencias/periodos`; todos ou alguns; ordinário ou extraordinário). É só referência.
- **Ofertas**: lista lateral de docentes arrastáveis com a carga semanal (`src/lib/ofertas/carga.ts`).
- **Comunicação** virou painel (`/comunicacao`, `/nova`, `/historico`, `/contatos`); **Calendário**: barra de ações compacta e **impressão por recorte** (mês, intervalo, semestre, etapa); **Grade horária** com a mesma barra (`src/components/barra-de-acoes.tsx`); **Minha grade** com grade em destaque e menu de ações abaixo de Minha semana.
- Dia do professor em 15/10 (data nacional). Estudo de usabilidade e progresso: `docs/estudos/USABILIDADE_E_PROGRESSO.md` (NR01–NR12; NR02–NR05 e NR10 feitos).
- Migrações novas: `20261129190000_disponibilidade_docente`, `20261129200000_preferencia_alocacao`, `20261129210000_rascunho_e_versao_da_grade`, `20261129220000_decisao_da_preferencia` (todas aditivas; o Docker de teste já as aplica no `migrate deploy`).

**Feito depois (sessão de 29/11 a 30/11):** E2E locais `.handoff/e2e/e2e_ausencias.py` e `e2e_calendario.py` atualizados para `/comunicacao/nova`, `/historico` e `/contatos` (não executados: pedem o servidor da 3123); capturas do manual refeitas e novas (`grade-editor`, `grade-disponibilidade`, `comunicacao-painel`); manual regenerado; impressão do calendário por recorte sem quebra de página forçada (março: 3 para 2 páginas); busca, "Preparar o ano", prévia de cópia das ofertas e impressão conferidos no navegador.
**E2E completa (Playwright, 63 roteiros, banco novo no Docker de teste): tudo verde** depois de corrigir: (1) acessibilidade real: `resumo-dias-letivos.tsx` com região rolável sem teclado (agora `tabIndex=0`, `role="region"`); (2) bug real: `cancelarAusenciaInformada` não revalidava `/grade/minha` (segunda exclusão seguida mostrava lista velha); (3) roteiros desatualizados (Comunicação em `/comunicacao/nova` e `/historico`, rótulos de exportação "Planilha .xlsx"/".csv", contadores do editor, uma ausência informada por aula). tsc e 590 testes passam.

**Estado das branches (30/11/2026, noite):** `calendario-feriados-etapas` = PR #14 (enviado até `1caec11`); no local, mais 3 commits **sem push** (`a2f59df` docs, `81fdfad` roteiros do editor da grade e da preferência, `5fbcacb` calendário no celular/NR10). `usabilidade-nr06-nr09` (criada a partir dela) tem ainda `bd4a794` (NR06 aviso ao sair + cancelar ausência em sequência). Nada disso foi enviado: pedir antes de cada push; sugestão: enviar os 3 primeiros ao PR #14 e abrir PR novo para NR06. Validação: tsc, 590 testes e Playwright completo **69 verdes em banco novo** (`sgc_e2e`).

**Armadilhas novas desta máquina:**
- Para uma E2E limpa sem `migrate reset` (a trava do Prisma exige consentimento explícito do usuário): `docker exec sgc_redes_db psql -U $POSTGRES_USER -d postgres -c 'CREATE DATABASE sgc_e2e'`, depois `migrate deploy`, `db seed` e `db:demo -- --confirmo` com `DATABASE_URL` apontando para 127.0.0.1:5433/sgc_e2e; `docker cp sgc_redes_app:/app .next/standalone`, trocar `node_modules/.prisma/client` pelo do host (a imagem é Alpine/musl), subir `node server.js` na 3123 com `APP_URL=http://127.0.0.1:3123` e rodar `BASE_URL=http://127.0.0.1:3123 npx playwright test`.
- Reiniciar o Docker reexecuta o seed (serviço `migrate`) e troca a saudação da CAE da demonstração pela do seed: o roteiro `alimentacao` falha em banco reaproveitado. Vários roteiros também gastam dados (aulas livres, edições do calendário): banco novo a cada rodada completa.
- `npm run build` local falhou sem alcançar o Google Fonts; o build do Docker funcionou.
- Com `loading.tsx` o conteúdo vem em streaming: 404 e redirecionamentos chegam como status 200 (`meta refresh`/página "não encontrada"), sem vazar dados. Roteiros sem JavaScript devem aceitar isso.

**Próximos passos (em ordem):**
1. **Code review** (`/code-review high`) do PR #14: fica para depois, a pedido do usuário. Depois de 02/12, conferir o CI do PR.
2. Os `.py` de `.handoff/e2e/` passam (ausências 126 OK, calendário 65 OK). Para rodá-los sem `npm run build` local (falha sem rede para o Google Fonts): `docker cp sgc_redes_app:/app .next/standalone`, trocar `node_modules/.prisma/client` pelo do host (a imagem é Alpine/musl) e usar `e2e_ambiente.sh`. O `prisma migrate reset` exige consentimento explícito (trava do Prisma); banco do Docker de teste: credenciais no `.env`, porta 5433.
3. Feito em 30/11: `e2e/grade-editor.spec.ts` (carga exata, desfazer, rascunho, sem versão repetida) e `e2e/preferencia-dias.spec.ts` (abrir período, informar, acatar; usa 2027.1, então rode em banco novo). Falta cobrir o arrastar com mouse (primeira soltura simulada falha) e a distribuição automática pela tela.
4. Feito em 30/11 (branch `usabilidade-nr06-nr09`, PR #15): NR06, NR07, NR08, NR09 (Usuários, Turmas, Disciplinas, Ausências), NR11. Restam: NR09 em Diários e PPE/PPI, NR12 (teste de uso com Coordenação, um docente e a AE, depende do usuário).

**EXPANSÃO (30/11/2026): ler `docs/estudos/EXPANSAO_PEIAC_E_MULTICURSO.md` (seção 5).** PEI-AC (Res. 142): acompanhar o processo e gerar os documentos para o SEI **sem guardar o conteúdo** até o RIPD (o usuário fará depois); multicurso: arquitetura A (campus com vários cursos), 2º curso = Agropecuária. Nada disso entra antes do piloto de 11/01/2027 (alvo 2027.2; o N0 pode vir antes).

**Decisões CONFIRMADAS pelo usuário em 30/11/2026** (carga: 1 h semanal = 20 h de CH, já implementado): só a Coordenação edita a disponibilidade (docente edita apenas a preferência); um "motivo" único por professor vale para todos os horários indisponíveis marcados; carga semanal = CH ÷ 20 (técnica) ou ÷ 40 (anual); salvar a grade exige a carga exata (grades antigas ou importadas que não batem só salvam depois de ajustadas; a cópia das anuais e a importação por planilha não conferem a carga).

**Limitações conhecidas:** arrastar com mouse só em computador (no toque vale a caixa de escolha dos horários vagos); sem teste automatizado de tela do arrastar (só a lógica unitária e a conferência com Playwright, em que a 1ª soltura simulada falha); `npm run lint` não roda (migração do ESLint pendente, estava assim antes).

**Armadilhas desta máquina:** build do Docker de teste (~10 min, CPU baixa prioridade): use `~/.cache/sgc-tmp/build.sh` (reconstrói e espera `/api/saude`); **nunca use `pkill -f` com texto que apareça no próprio comando** (matou o comando 3 vezes); `tsc` não pega erro de "use server" (constante exportada de arquivo de ação): só o `next build` pega; um processo pesado por vez.

**Regra de trabalho do usuário:** ao passar de metade da janela de contexto, preparar a sessão para `/clear` (atualizar esta seção e a memória de retomada, listar o que está sem commit e o próximo passo) e avisar o usuário.

---

## 1. Retomada rápida (5 minutos)

```bash
cd ~/projetos/sgc-redes-bvg
git fetch upstream && git status && git log --oneline -6   # trabalhar sempre em branch nova a partir de upstream/main
gh pr list -R cctrc-bvg/sgc-redes-bvg       # PRs abertos no original
./scripts/dev.sh testar                     # esperado: typecheck ok + 515 testes passando
```

Para ver o sistema com dados: `./scripts/dev.sh dev` num banco de desenvolvimento com
`npm run db:demo -- --confirmo` (usuários `@exemplo.edu.br`, senha `Demonstracao2026`; a `coordenacao@` também leciona).
Regras e arquitetura: [CONTRIBUTING.md](../CONTRIBUTING.md) e [Guia do contribuidor](desenvolvimento/GUIA_DO_CONTRIBUIDOR.md).
Fluxos de uso, com diagramas: [FLUXOS.md](FLUXOS.md). Requisitos e decisões: [FSD.md](FSD.md).

**Armadilhas desta máquina (4 GB, Pentium N3700):**
- Um processo pesado por vez: build (cerca de 1 a 3 min), E2E completo (15 a 20 min) e testes unitários não rodam juntos.
- Prefixe com `nice -n 15 ionice -c 2 -n 7`; Vitest com `--maxWorkers 1`.
- E2E: banco novo a cada rodada (`npx prisma dev stop/rm/-n sgc-teste -d`, depois `migrate deploy`, `db seed` e
  `db:demo -- --confirmo`), com `DATABASE_URL=...&connection_limit=1&pgbouncer=true`,
  `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64` e `TMPDIR=~/.cache/sgc-tmp`.
- A página de acessibilidade da Coordenação leva cerca de 2,5 min; logo após subir o servidor, o login pode demorar:
  repita só aquela suíte antes de concluir que há erro.
- Os scripts de produção (`scripts/atualizar.sh`, `scripts/ensaiar-migracao.sh`) ainda não foram usados de ponta a ponta
  (esta máquina tem Docker, usado só com `docker-compose.teste.yml`). O primeiro uso na VM deve ser acompanhado.
- Não passe o Prettier em arquivos antigos: ele reformata o arquivo inteiro e polui o diff.
- `.handoff/planilhas-exemplo/` tem nomes reais: nunca commitar nem copiar para testes.

---

## 2. Estado atual

**Repositórios:**
- `origin` = fork `isaacmiranda/sgc-redes-bvg` (público, admin). `upstream` = `cctrc-bvg/sgc-redes-bvg` (original, só leitura).
- **PR #1** (versão inicial) e **PR #2** (E2E, mensagens de PPI/PPE, guia de implantação e backup) foram **mesclados em
  24 e 25/11/2026**.
- **PR #3** (25/11/2026): tela inicial nova, docência acumulada ao cargo, ausência informada pelo docente, avaliações finais, produção segura.
- **PR #4 a #12** (25 a 27/11/2026), todos mesclados: prazos do ROD e progressão automática dos diários (RF08-A);
  reposição de aulas (G29); período especial com grade especial por turma (G30); mensagens periódicas e avisos de
  fim de etapa/fechamento; estudo da integração SUAP/Q-Acadêmico (só estudo); **editor visual do calendário** com
  histórico de revisões, domingo letivo, criar o ano a partir do anterior e prévia de impacto (G33); correção do IP
  de origem e **revisão de segurança/LGPD**; **retenção de dados**; capturas do manual; logo SVG e e-mails dos setores.
- **Peça confirmação antes de cada push** (commits novos num branch com PR aberto entram no PR).

**Pronto (Fases 1 e 2 do FSD + extras):**
- Base: login/sessões, RBAC (5 perfis + docência acumulada), auditoria, tela inicial com prioridades, Meu contato.
- Cadastros: usuários (com "Também leciona"), turmas, disciplinas (matriz do PPC), ofertas.
- Operação: calendário acadêmico (avaliações finais fora dos dias letivos), grade e sábados letivos, ausências (período
  de até 15 dias; o docente também informa a própria), convites, alimentação, comunicação semiautomática por e-mail ou
  WhatsApp.
- Gestão: PPE/PEI (com encontros realizados e avisos de prazo), PPI, diários, processos SEI, relatórios.
- Planilhas e PDF: importação com prévia, exportação .xlsx/.csv, PDF do calendário, das grades, dos relatórios, do PEI
  (modelo do campus, logo oficial) e da ficha de PPI.
- Produção: `/api/saude`, healthcheck, limites, PostgreSQL ajustado, `atualizar.sh` com ensaio das migrações e volta
  automática, política de migrações testada no CI, backups ao longo do dia no fim do semestre.
- Documentação: Ajuda no sistema (14 tópicos, diagramas coloridos por responsável, com "Onde:"), manual gerado,
  `FLUXOS.md`, `IMPLANTACAO.md` (dimensionamento medido), FSD com RNF01–RNF05 e decisões G15–G24.

**Verificado em 27/11/2026:** 515 testes unitários e typecheck; E2E por partes (editor do calendário, acessibilidade, páginas, calendário, importação) verdes. **A suíte E2E completa não foi rerodada depois dos PRs #7 a #12:** rode antes do congelamento (15 a 20 min, banco novo).

**Ambiente Docker de teste:** recriado em 27/11/2026 (`docker compose -f docker-compose.yml -f docker-compose.teste.yml up --build -d`, depois `db:demo` na porta 5433). Foi construído antes do seed dos e-mails dos setores; recrie para pegar. Pode ser apagado e refeito.

---

## 2A. Retorno do teste de 25/11/2026 (perfil Coordenação que leciona)

Tratado em 26/11/2026 (branch `ajustes-teste-25-11`):

| Ponto do teste | O que mudou |
|---|---|
| "pPE" com p minúsculo na tela inicial | Siglas mantêm a caixa; o título do card ficou "Diários com carga projetada abaixo da prevista" |
| Diários: dias já corridos no semestre | A seção do calendário mostra "Já correram X de Y dias (Z%)" |
| Etiqueta "automático" pequena | Selo verde com ícone, mais visível |
| Valor manual "excluído" ao voltar ao automático | O lançamento manual agora é **ponto de partida**: guarda valor e data, e o automático segue a partir dela (G26/G28). "Voltar ao automático" descarta o ponto de partida |
| Conferência: filtro por turma | Filtro "Turma" na conferência |
| Comunicações: "cobrir" → "ocupar" | Mensagens, convites e telas de ausência falam em "ocupar o horário" / "ocupação dos horários" (o relatório mantém "taxa de cobertura") |
| Mensagem gerada continua na tela / segunda não é gerada | A caixa de mensagem recomeça quando o texto vindo do servidor muda (todas as telas de comunicação) |
| Convite de reunião em data passada | Recusado na mensagem avulsa e no registro de envio do evento de reunião |
| CCA recebe PPI e acompanha diários | Novo perfil **CCA** (leitura dos diários) e canal CCA; "Resumo para a CCA" na PPI com o apanhado por turma, sem nomes (G31) |
| Períodos especiais: copiar a grade normal não preenchia os campos | Os campos recomeçam com o que está gravado; o texto do resumo de refeições também atualiza |
| Sábado letivo aceitava qualquer dia | Aviso na hora e botão bloqueado quando a data não é sábado (o servidor já recusava) |
| Acréscimo de refeição que a turma já tem | Recusado quando a grade já prevê a refeição naquele dia |
| Importar distribuição com a planilha exportada | O título "E-mail do professor" vence o apelido "Professor"; o nome completo também é aceito (sem homônimos); colunas só de consulta não geram aviso |
| Minha grade: aceite de ocupar horário | "Minha semana" com setas para outras semanas, mostrando substituições e aulas adiantadas; as mudanças dos 14 dias levam à semana |
| Falta ocupada por outro docente (G32) | A aula sai do presumido de quem faltou (que ainda repõe, em Reposição de aulas); ao decidir a substituição, a Coordenação escolhe a disciplina que o substituto ministra, e a aula conta no diário dela |

Pedido final do teste ("expandir a busca"): varridos os formulários que guardam valor digitado depois de uma ação do
servidor (diário, grade especial, presentes) e as telas de mensagem; datas passadas em convites; coerência entre
alimentação e grade. Segue como ideia: avisar quando um período especial passa de 15 dias.

---

## 3. Pendências que dependem do usuário

**Para fazer (nesta ordem sugerida):**
- [ ] **Testar o estado atual** (o usuário vai testar em 27/11/2026 ou depois): Docker de teste ou `./scripts/dev.sh dev`
      com `db:demo`. Anotar o retorno e passar para a próxima sessão. Roteiro: `docs/TESTE_MANUAL.md`.
- [ ] **Agendar a retenção de dados na produção** (prazos **aceitos em 27/11/2026 e validados pelo usuário em 30/11/2026**, ver
      `docs/estudos/REVISAO_SEGURANCA_LGPD.md`): cron mensal de `scripts/aplicar-retencao.sh --confirmo` (linha pronta em
      `docs/IMPLANTACAO.md`; teste antes sem `--confirmo`). Prazos validados; falta só agendar o cron na VM de produção.
- [x] **E-mails da nutricionista e dos líderes de turma:** só serão cadastrados na produção (decisão de 30/11/2026); a demonstração usa e-mails de exemplo (`nutricao@` e `lideres.redes@`, em `prisma/demo.ts`). Pessoais: ficam fora do
      código. Já cadastrados pelo seed: CAE, CTP, CCA e Gestão (DE + Gabinete); a CGP já está no texto das mensagens.
- [x] **Calendário 2027 montado no editor (30/11/2026, pelo usuário).** Antes: montar o calendário 2027 no editor (`/calendario/editor?ano=2027`, "Criar 2027 a partir de 2026") e conferir
      etapas, semestres e recessos com o calendário oficial do campus.
- [ ] **Testar o anexo da reposição** com um PDF, um JPG e um PNG de verdade (`/reposicoes`).
- [ ] **Marcar "Também leciona"** em Usuários para quem acumula cargo e docência (Direção, CTP, AE), se houver.
- [ ] **Rodar a suíte E2E completa** num banco novo antes do congelamento (04/01/2027).

**Com a TI (o pedido será feito depois pelo usuário; G17–G19 aceitos: "o que for solicitado será concedido"):**
- VM (4 vCPU, 8 GB, 80 GB SSD), endereço https (`APP_URL`) e certificado;
- proxy (Caddy ou Nginx) **sobrescrevendo** `X-Forwarded-For`, com `client_max_body_size 7m`;
- destino do backup fora da VM e teste de restauração; monitoramento de `/api/saude`; HA do Proxmox, se houver;
- as 7 perguntas de integração do estudo do SUAP (`docs/estudos/INTEGRACAO_SUAP_QACADEMICO.md`, seção 9).

**Adiado pelo usuário (não fazer agora):**
- Dados reais para medir desempenho e testar `situacoesAutomaticas` com volume; planilhas de exemplo com dados reais
  (`.handoff/planilhas-exemplo/`, fora do git).
- Integração com o SUAP/Q-Acadêmico (só o estudo foi feito; prioridade "Aulas dadas"; sem dados individuais de estudantes).
- Login Google (G20–G22). Fase 3 do FSD congelada.
- Arquivo de exemplo do sistema acadêmico, para importar diários por planilha (perdeu prioridade).

**Resolvido:** G25–G28 (25/11); prazos de retenção (27/11); logo SVG oficial (27/11); e-mails de CAE, CTP, CCA e Gestão (27/11).

---

## 4. Backlog priorizado

### P1 — próximos passos (em ordem)

1. **Nada de código pendente.** O backlog desta lista foi entregue nos PR #4 a #12 (ver seção 2). Se o teste do usuário
   trouxer ajustes, eles viram o novo item 1. Lembrete: branch nova a partir de `upstream/main`, pedir confirmação antes
   de cada push e de abrir PR.
1B. **Revisão de segurança e LGPD (27/11/2026):** feita em `docs/estudos/REVISAO_SEGURANCA_LGPD.md` (corrigido o IP de origem falsificável; `PROXY_SALTOS`). **Retenção (prazos aceitos em 27/11/2026) implementada:** `scripts/aplicar-retencao.sh` (simula; `--confirmo` aplica). Falta agendar no cron da VM de produção e validar os prazos com a Direção.
2. **Implantação em produção** (depende da TI e do endereço): seguir `docs/IMPLANTACAO.md`.
   - Fazer o **primeiro uso acompanhado** de `./scripts/atualizar.sh` e `./scripts/ensaiar-migracao.sh`, que nunca
     rodaram com Docker.
   - Fazer o **teste de restauração** do backup e agendar o cron com 3 backups por dia.
3. **Oportunidades do ROD** (feitas no PR #4, exceto a conferência do Art. 105):
   - ~~prazo de reposição de aulas (Art. 37, § 2º)~~ — **feito**: prazo no detalhe da ausência e aviso na tela inicial;
   - ~~lembrete da frequência em 7 dias letivos (Art. 43)~~ — **feito** na mensagem ao substituto; falta um prazo por
     aula no diário (o diário aqui é por disciplina, não por aula);
   - avaliação final no mínimo 3 dias letivos após o registro da média parcial (Art. 105, § 1º): **não implementada**.
     O sistema não registra a data da média parcial, e os dias de avaliação final não são letivos (G23); fica como
     orientação na mensagem aos docentes. Reavaliar se o registro das médias entrar no sistema.
4. **Diários por planilha:** importar a exportação do sistema acadêmico, em vez de digitar as aulas ministradas.
   Perde prioridade com a progressão automática (item 2): serviria só para conferir o presumido.
   Precisa de um arquivo de exemplo, com dados fictícios ou anonimizados.
5. **Login Google (SSO)**, quando o usuário decidir G20–G22 e a TI entregar as credenciais OAuth e o domínio: cerca de
   2 dias de desenvolvimento (`docs/estudos/SSO_GOOGLE.md`).
6. **Redefinição de senha por e-mail:** só com SMTP institucional; até lá, a Coordenação gera nova senha provisória.
7. **Desempenho, se o log de consultas lentas apontar:** agrupar ou guardar em cache por 1 minuto as cerca de 25
   contagens da tela inicial da Coordenação. Se o pico crescer, duas réplicas do app atrás do Caddy.
8. **Prisma 7/8** (o `latest` do npm era o 8.0.0-rc em 24/11): esperar o 8 estável; o `prisma.config.ts` já existe.
8A. ~~**Editor visual do calendário acadêmico, com histórico (pedido de 26/11/2026):**~~ **Feito em 26/11/2026** (`/calendario/editor`, G33). Também feito (27/11/2026): **criar o ano a partir do anterior** (`modeloDoAno`, botão num ano em branco) e **prévia de impacto** antes de gravar (ausências, períodos especiais e dias passados; só pede confirmação quando há o que conferir). Não há prévia por diário individual (o recálculo é automático). Pedido original: hoje o calendário se monta por
   formulários e importação. Objetivo: montar e ajustar o ano marcando os dias direto no calendário, e poder voltar no
   tempo. Requisitos do usuário:
   - **Seleção como em passagem aérea:** clicar no 1º dia; **Shift+clique** marca o intervalo; **Ctrl+clique** alterna
     (marca/desmarca) dias soltos. Vale para um mês, meses seguidos ou o ano inteiro na mesma tela.
   - **Categorias** aplicadas à seleção: dia letivo, ponto facultativo, feriado, recesso/férias, avaliações finais,
     suspensão etc. (as de `TipoEventoCalendario`). **Sábados e domingos já vêm como não letivos**, mas podem virar
     **sábado letivo** e, em caso extraordinário, **domingo letivo** (hoje só existe sábado letivo, com o dia de grade
     de referência; domingo exige generalizar `SabadoLetivo`).
   - **Contadores ao lado, atualizados a cada ação:** dias letivos (total e por etapa/semestre), pontos facultativos,
     feriados, sábados letivos, domingos letivos e as metas (ex.: 50 por etapa, G23).
   - **Histórico versionado:** cada gravação gera uma revisão (quem, quando, motivo opcional, resumo do que mudou);
     poder **avançar e voltar** entre revisões só para visualizar (somente leitura, com o contador daquela época) e
     **restaurar** uma revisão antiga (cria uma nova revisão, nunca apaga). Calendário vigente continua sendo o das
     tabelas atuais; a revisão é um instantâneo (eventos, etapas, semestres, sábados letivos).
   - **Criar um novo calendário deve ser fácil:** partir do ano anterior ou de um modelo (fins de semana não letivos,
     feriados nacionais do ano, etapas em branco) e ajustar no editor.
   - **Cuidados:** mostrar o impacto antes de gravar (diários, prazos de reposição e etapas afetados; grade de
     sábado/domingo); permissão só da Coordenação; trilha em `AuditLog`; acessível por teclado (setas movem o foco,
     Espaço marca, Shift+setas estende, botões "marcar/desmarcar" como alternativa ao Ctrl) e usável no celular
     (toque longo ou modo "marcar vários"); compatível com a importação atual.
   - **Dependências:** rever `contarDiasLetivos`/`carregarAno` (domingo letivo), a regra G23 (avaliações finais) e o
     modelo de dados das revisões (migração aditiva). Estimativa inicial: 5 a 8 dias de desenvolvimento.
9. **Ampliar o E2E aos poucos:** levar ao Playwright só o que depende do navegador; os roteiros Python de
   `.handoff/e2e/` (sem JS, fora do git) cobrem mais regras.

### P2 — depois

- Integração com o SUAP (decidido: depois). Estudo de viabilidade, segurança e fluxo sem retrabalho: `docs/estudos/INTEGRACAO_SUAP_QACADEMICO.md` (26/11/2026; aguarda decisões da seção 10).
- Envio automático pela Evolution API: o código existe, desligado (decidido: semiautomático). O convite individual
  seria o primeiro candidato.
- **Fase 3 (FSD) — congelada (decisão de 25/11/2026):** laboratórios, estoque/DAP, atas e eventos ficam para
  implementação posterior; não iniciar sem nova decisão.

### Concluídos em 25/11/2026 (branch `e2e-ampliado`)

- **Tela inicial nova** (pedido do usuário): "Precisa da sua atenção" primeiro (ações por perfil, de urgente a
  acompanhar, só com quantidades — `src/lib/painel/acoes.ts`), "Todas as funções" num `<details>` de um clique (aberto
  quando não há pendências), agenda ao lado (semana do docente; refeições de hoje e amanhã para a AE; mês + próximos 30 dias para os demais, com as ausências de hoje para a Coordenação), ícones Lucide
  por função (`src/lib/navegacao.ts`, fonte única com o cabeçalho) e botão **Início** no cabeçalho.
- Aviso de prazo prorrogado da PPE; PEI impresso no modelo do campus; textos de PPI/PPE validados.

### Decisões de 25/11/2026 (sugestões aceitas pelo usuário)

- **Agenda da Coordenação:** mês + bloco **Hoje** com as ausências do dia (pendentes primeiro) — feito.
- **Agenda da Assistência Estudantil:** refeições previstas para hoje e amanhã, já com os avisos, mais os próximos
  eventos — feito (`src/lib/alimentacao/servidor.ts`, `totaisDoDia`).
- **"Minha grade" para a Coordenação:** mantida (coordenador também leciona).
- **Logo oficial:** `public/marca/ifce-vertical.png` substituído pela assinatura enviada pelo usuário (PNG; trocar por
  SVG se a Comunicação do IFCE fornecer).
- **PR #3** (`e2e-ampliado`): aberto e **mesclado** em 25/11/2026.
- **Infraestrutura e comunicação (pedido do usuário, 25/11/2026):**
  - Dimensionamento medido para o pico de fim de semestre: 4 vCPU, 8 GB, 80 GB SSD (`docs/IMPLANTACAO.md`, 1.1).
  - Atualização segura com `scripts/atualizar.sh` (backup, ensaio das migrações numa cópia, volta automática) e
    política de migrações testada no CI (seção 8).
  - Healthcheck em `/api/saude`.
  - Orientação da Gestão de Pessoas nas mensagens ao docente ausente.
  - Estudo do login Google em `docs/estudos/SSO_GOOGLE.md`.
  - Decisões G15–G22 no FSD.
- **Decisões de 25/11/2026:** G15 aceito e implementado (o docente informa a própria ausência); G16 com o contato da
  CGP (`cgp.boaviagem@ifce.edu.br`) nas mensagens; G17–G19 aceitos (recursos da VM, janela de atualização, backups).
- **Calendário (25/11/2026, G23):** avaliações finais sempre fora dos dias letivos e da grade, só no fim do ano
  (ROD, Art. 32), com aviso se cadastradas antes do último dia letivo. ROD guardado em `docs/referencias/rod-ifce.pdf`.
- **G24 aceito (25/11/2026):** refeições nos dias de avaliação final por acréscimo lançado pela Coordenação; a agenda
  da AE mostra os acréscimos mesmo em dia sem aula.
- **Oportunidades do ROD:** viraram itens do backlog (seção 4, P1, item 3).
- **Análise dos fluxos** (pedido do usuário): `docs/FLUXOS.md` com diagramas por fluxo (responsável, tela e código)
  e a análise de gargalos. Feito: encontros do PEI, avisos de resultado e de lançamento da PPE, ausência por período (até
  15 dias), preparação do ano na tela inicial, processos a vencer e semana compacta. Pendentes (sugestões na seção 14 de
  FLUXOS.md): importação das aulas ministradas (backlog 4) e redefinição de senha por e-mail (backlog 6).
- **Cargo + docência** (pedido do usuário): quem tem cargo e leciona vê tudo junto, cargo em verde e docência em azul
  com rótulo; marca "Também leciona" no cadastro, ligada também ao receber disciplina pela planilha; só quem acumula vê
  as cores; agenda com Hoje + Minha semana e o mês recolhido. Feito — `User.leciona`, `acumulaDocencia` em
  `src/lib/auth/rbac.ts`, grupo "Docência" em `src/lib/navegacao.ts`.

### Concluídos em 24/11/2026

Calendário acadêmico e importação por planilha; grade por planilha; relatórios em PDF e planilha; exportação de todas
as listagens (.xlsx e .csv, com botões); textos-padrão editáveis; mensagem avulsa com vários destinatários e grupos de
docentes; nutricionista; comunicar alterações da alimentação e do calendário; Ajuda, manual e guia do contribuidor;
dados de demonstração; impressão do PEI; convites de substituição; CI. Depois do PR #1: E2E com Playwright no CI,
`prisma.config.ts`, mensagens prontas de PPI/PPE, guia de implantação e script de backup.

### Decisões de 24/11/2026 (sugestões aceitas pelo usuário)

- **Publicação:** testar no navegador, depois issue + PR do fork para o `cctrc-bvg` (com confirmação antes).
- **Escolhas da madrugada** (seção 5, "Implementação da Fase 1 e 2"): aceitas; levar à Coordenação para validar.
- **WhatsApp:** semiautomático; o sistema funciona **inteiro sem integração**. Toda comunicação também por **e-mail institucional**.
- **G05 no PEI:** continua manual (`/alimentacao/adicionar`) para não guardar a turma do estudante com PEI.
- **Playwright:** poucos roteiros de fumaça com JS, rodando no CI do GitHub (não na máquina de 4 GB).
- **`prisma.config.ts` / Prisma 7:** junto com o teste do Docker, sem pressa.
- **Aviso ao convidado:** já sai na caixa de mensagens da ausência (e-mail ou WhatsApp, com link de "Minha grade").
- **Login pelo SUAP:** segunda fase, depois do sistema em uso (pedir cadastro do app à TI).

### Feito (referência)

Catálogo + matriz, consulta ao catálogo, ofertas, grade (RF01) com sábados letivos, importação em lote (disciplinas,
usuários, ofertas, sábados), turmas, ausências (RF02), alimentação (RF03/RF04), comunicação (RF05), PPE/PEI (RF06),
PPI (RF07), diários (RF08), Kanban SEI (RF09), relatórios, auditoria, limpeza de sessões. Detalhes nos commits da seção 2
e nas decisões da seção 5.

**Documentação (24/11/2026):** módulo **Ajuda** no sistema (`/ajuda`, tópicos por perfil com capacidades, fluxograma,
passo a passo, capturas e dúvidas; manual para PDF em `/ajuda/manual`), fonte única em `src/lib/ajuda/topicos.ts`,
`docs/MANUAL_DO_USUARIO.md` gerado por `npm run manual`, capturas por `npm run capturas` (Playwright) sobre dados
fictícios de `npm run db:demo -- --confirmo`. Para contribuidores: `CONTRIBUTING.md`,
`docs/desenvolvimento/GUIA_DO_CONTRIBUIDOR.md` e modelos de issue/PR em `.github/`. O teste da Ajuda falha se um módulo
do painel ficar sem tópico, se faltar imagem ou se o manual estiver desatualizado.

---

## 5. Decisões já tomadas (não rediscutir sem motivo novo)

**Curso e calendário (confirmadas pela Coordenação):**
- **Disciplinas técnicas são semestrais** (CH da coluna "Semestre" do PPC) e têm **metade da carga prática**
  (`exigePratica` = sim); **propedêuticas e diversificadas são anuais**. Validado em `DisciplinaSchema`.
- **Matriz:** códigos repetidos entre anos recebem sufixo do ano (BIO.1, BIO.2…); técnicas do 3º ano: SEGR, EB, PRD, RSF;
  o total de 960h do 3º ano impresso no PPC tem erro de soma (correto: 1.080h). Dados em `src/lib/disciplinas/matriz-curricular.ts`.
- **G01:** 4 blocos de 60 min por turno — manhã 07:30–11:45 (intervalo 09:30–09:45), tarde 13:00–17:20 (intervalo
  15:00–15:20). Coincidem com os horários de refeição do motor (09:30, 12:00, 15:00).
- **G14:** há **sábados letivos**, variáveis com o calendário civil; cada um segue a grade de um dia da semana
  (`SabadoLetivo`). Use `diaDaGradeNaData()` para saber qual grade vale numa data.
- **Ofertas:** uma por ano letivo × turma × disciplina; anual → `semestreLetivo` null; técnica de semestre ímpar do curso
  → .1, par → .2; `aulasPrevistas` = CH. Ofertar disciplina de outro ano **não é necessário** (Artes no 3º ano foi caso único).
- **Grade:** por ano + semestre letivo; anuais nos dois semestres, técnicas só no seu. Janelas livres são **calculadas**
  (vago em turno com aula), não gravadas. Choque de professor entre turmas é recusado no servidor.
- **Acesso:** professores veem a grade de todas as turmas e a própria grade; Professor, CTP e Direção consultam o
  catálogo; só a Coordenação edita catálogo, ofertas, grade e sábados. Qualquer cargo pode também lecionar (`User.leciona`); só quem leciona recebe ofertas.
- **Turmas** valem para todos os anos letivos (as disciplinas de cada ano ficam nas ofertas). `Turma.anoLetivo` é legado:
  recebe o ano da criação e não aparece na tela. Médias de refeição ≤ estudantes ativos (≤ 80). Com ofertas lançadas, o
  ano do curso fica travado; turma usada (ofertas, grade, ausências, avisos) só é desativada, nunca excluída.
- **Importação em lote** por .xlsx ou .csv com modelo pré-preenchido para baixar, editar e enviar; prévia antes de gravar.
  Ofertas: chave ano + turma + disciplina, só cria ou troca professor (nunca remove). Sábados: dia da grade por extenso
  (números recusados: "2" seria 2ª-feira ou terça?).

**Implementação da Fase 1 e 2 (madrugada de 24/11/2026; revisar com a Coordenação se algo não bater com a prática):**
- **Ausência:** uma por oferta e dia (`@@unique([dataAula, ofertaId])`); decisão **por horário** em `CoberturaBloco`
  (substituição, adiantamento ou dispensa). Professor com aulas em 2 turmas no dia gera 2 registros.
- **Adiantamento:** traz uma aula **posterior** da mesma turma, no mesmo dia (inclusive do outro turno), de professor livre
  no horário vago; a origem fica vaga. Sugestões e validação consideram as coberturas das outras ausências do dia.
- **Motivo operacional** só de lista fechada (`MOTIVOS_OPERACIONAIS`); nada de texto livre (LGPD).
- **Refeições:** presença por turno = há pelo menos uma aula no turno (RN01; isso já atende G02). Avisos são
  recalculados por turma e dia a cada decisão (`recalcularAlertasDaTurma`): cria os que faltam, cancela (`canceladoEm`)
  os que deixaram de valer; refeição já servida não gera aviso (G13). Quantidade = média da turma; editável (G04), e
  mudar a quantidade pede nova ciência da AE. Acréscimos manuais (`manual = true`, G05) ficam fora do recálculo.
- **Emergência (< 4h):** exige justificativa na decisão e mostra "ligue para a AE" (G06).
- **Comunicação semiautomática por e-mail ou WhatsApp:** o sistema funciona sem integração com o WhatsApp. Cada mensagem
  (`MensagemPronta`, `src/lib/comunicacao/mensagem.ts`) tem Para (e-mail institucional do usuário ou do grupo/setor),
  assunto, texto editável e campos `{{...}}` para destinatários sem cadastro; a caixa (`src/components/caixa-mensagem.tsx`)
  copia texto/assunto, cola, substitui campos e abre no e-mail (`mailto:` sem a formatação `*negrito*`) ou no WhatsApp.
  O registro do envio pede o meio (E-mail, WhatsApp, Outro) e guarda o **texto gerado** (edições na caixa não vão ao banco).
  Mensagens individuais: convidado, substituto, docente da aula adiantada e docente ausente; CTP recebe aviso de dispensa.
  Canal **inativo** não gera mensagem. `User.usaWhatsapp = false` (em "Meu contato"): ninguém recebe link para o número
  da pessoa, e ela própria não vê botões nem a opção WhatsApp.
- **Mensagem avulsa:** vários destinatários (grupos/setores, grupos de docentes `docentes:todos|turma:X|ano:N` montados pelas
  ofertas do ano, pessoas); uma caixa por destinatário. Escolher um texto-padrão marca os destinatários sugeridos dele
  (`ModeloMensagem.destinos`). Campos `{{...}}` viram controles: turma e disciplina com lista dos cadastrados (`datalist`),
  `{{data...}}` com seletor de data (sai dd/mm/aaaa e preenche `{{dia}}`), `{{horário...}}` com seletor de hora,
  `{{horarios}}` com os blocos cadastrados. `{{nome}}`/`{{destinatarios}}` são preenchidos por destinatário.
- **Alimentação → comunicar:** dar ciência, ajustar quantidade ou acrescentar refeição leva quem tem `comunicacao:enviar`
  a `/alimentacao/comunicar?data=…&motivo=…`, com mensagens do dia para CAE, nutricionista, Gestão e turmas (turmas sem
  quantidade nem urgência). Registrar o envio à CAE marca os avisos do dia como enviados.
- **Calendário acadêmico** (`/calendario`, `src/lib/calendario/`): eventos (`EventoCalendario`, tipos fixos: férias docentes,
  matrícula, encontro pedagógico, avaliações finais/entrega de diários, feriado, ponto facultativo, acolhida, PITs/RITs,
  reunião, suspensão por força maior com motivo de lista fechada, outro), etapas `EtapaLetiva` N1–N4 e semestres
  (`PeriodoLetivo`, o mesmo dos diários). Sábados letivos continuam em `SabadoLetivo` (com o dia da grade). Dia letivo =
  seg–sex ou sábado letivo, dentro das etapas (ou semestres), fora de evento com `suspendeAulas`. Meta 200/ano, 50/etapa.
  `imprevisto` marca dias "a repor". Evento que suspende aulas zera a grade do dia em `carregarDia` (ausências e refeições).
  Professor, CTP, Direção e AE veem; só a Coordenação edita.
- **Impressão/PDF:** páginas `/calendario/imprimir` e `/grade/imprimir` (todas as turmas ou `?turma=`), PDF pelo "Salvar
  como PDF" do navegador (sem biblioteca); o cabeçalho do sistema some na impressão (`print:hidden`).
- **Exportação:** `/exportar/<listagem>?formato=xlsx|csv` (usuários, turmas, disciplinas, ofertas, grade, calendário,
  ausências), com a permissão de cada listagem; as que têm dados pessoais registram `EXPORTOU_LISTAGEM` na auditoria.
- **Nutricionista:** canal `NUTRICIONISTA`, recebe as mesmas alterações de refeição que a CAE (ausência e Alimentação).
- **Textos-padrão** (conjunto inicial em `src/lib/comunicacao/modelos.ts`): modelos por tipo de interação (convite, substituição,
  adiantamento, turma, CAE, CTP, Gestão, docente ausente, diário, reunião, comunicado, PPI, PPE, processo SEI), com variáveis
  `{{turma}}`, `{{data}}`, `{{horarios}}`, `{{nome}}` etc. Cada mensagem gerada traz `tipo` e `variaveis`; o select
  "Texto-padrão" da caixa troca assunto e texto, e o que o sistema não sabe vira campo a preencher. Na mensagem avulsa
  o select lista todos os modelos (sem JS, o servidor aplica o modelo quando o texto vem vazio). Editar modelos pela
  tela ficou para depois (backlog).
- **Mensagens:** sempre regeneradas no servidor; Gestão só recebe dispensa, impacto alimentar ou aula sem cobertura (G08);
  líderes de turma sem nome de docente; AE sem docente nem disciplina.
- **Diários:** espelho do sistema acadêmico (a Coordenação atualiza); amarelo quando ministradas < esperadas − 10%
  (mín. 2), com esperadas proporcionais ao tempo decorrido do semestre (`PeriodoLetivo`; anuais usam os dois semestres).
- **PPI:** tetos de quantidade e de horas **acumulados por categoria** (as atividades mais antigas consomem primeiro);
  deferir exige 40h; indeferir exige motivo; deferida trava lançamentos.
- **PPE:** o docente que define é quem tem oferta da disciplina no ano do semestre; CTP só lê; lançamento no sistema
  acadêmico (Art. 125) só pela Coordenação; prorrogação só para PEI preenchido.
- **Kanban:** item sigiloso não existe para quem não tem `kanban:ver-sigiloso` (404, nem aparece no payload).

**Técnicas:**
- **Prisma 6.x**, não 7 (schema usa `url = env(...)`).
- **Sessões próprias no banco**, não NextAuth. `APP_URL` no lugar de `NEXTAUTH_URL`. Futuro: SSO SUAP via OIDC.
- **Senha provisória** gerada pelo sistema, exibida uma vez, troca obrigatória no 1º acesso.
- **Cookie de sessão** sem `Expires`; 8h de inatividade no banco.
- **Verde oficial `#2f9e41` não é usado em texto** (3,45:1). Ações/links: `if-verde-700`. Status sempre com ícone + texto.
- **Formulários funcionam sem JavaScript** (Server Actions + `useActionState`) — requisito de acessibilidade.
- **ExcelJS** (não o pacote `xlsx` do npm, abandonado e vulnerável) para planilhas; fora do bundle (`serverExternalPackages`).
- **Dados pessoais fora do repositório:** a grade de exemplo (PDF aSc 2026) tem nomes de professores — não versionar;
  cadastrar pela tela ou por importação.
- Interface, mensagens, commits e documentação **em português**.

---

## 6. Convenções do código

Movidas para o **[Guia do contribuidor](desenvolvimento/GUIA_DO_CONTRIBUIDOR.md)** (seções 4 a 10): acesso e auditoria,
campos ocultos em vez de `acao.bind`, formulários, lote/importação, migrações, testes e a receita de módulo novo. Regras
de contribuição em [CONTRIBUTING.md](../CONTRIBUTING.md). Funcionalidade nova exige tópico na Ajuda
(`src/lib/ajuda/topicos.ts` + `npm run manual`).

---

## 7. Ambiente local e armadilhas conhecidas

- Máquina com **4 GB de RAM e HDD**: tudo com `nice -n 15 ionice -c 2 -n 7`, um processo pesado por vez. O build leva
  ~1–2 min; a bateria completa de E2E (14 roteiros, cada um com banco recriado) leva ~40 min — rode em segundo plano.
- **npm 9.2 do Ubuntu** falha com `reading 'edgesOut'`: use `npx -y npm@10 install` (o `dev.sh` faz isso).
- **Postgres de teste sem Docker:** `npx prisma dev -n sgc-teste -d`. Exige `&connection_limit=1&pgbouncer=true` na
  `DATABASE_URL`, senão `42P05 prepared statement already exists`.
- **`prisma migrate reset` é bloqueado** para assistentes de IA: recrie a instância (`npx prisma dev stop|rm sgc-teste`).
- **Servidor standalone de teste:** copie `.next/static` para `.next/standalone/.next/static`; localize o processo pela
  porta (`ss -ltnp | grep :3123`). Evite `pkill -f <texto>` (pode matar o próprio shell).
- **Processo a 100% de CPU:** `kill -USR1 <pid>` e `node .handoff/e2e/inspecionar-cpu.mjs` mostram a pilha.
- **Roteiros E2E (Python, sem JS):** `e2e_alimentacao.py`, `e2e_processos.py`, `e2e_diarios.py`, `e2e_ppi.py` e `e2e_ppe.py`
  reaproveitam os utilitários de `e2e_ausencias.py` (cortado em `# --- Data alvo`); `e2e_importacao2.py` reaproveita
  `e2e_importacao.py`. O parser de formulários **ignora `<select>`** e só envia campos ocultos: passe selects e
  checkboxes em `valores` (ou `enviar_multi` para campos repetidos). Dados de teste entram por SQL (`sql()`).
  - o 1º formulário com Server Action em toda página logada é o **"Sair"** do cabeçalho — escolha o formulário pelo
    campo (`form_com(pag, "campo")`); na grade do 2º semestre há dois formulários com os mesmos campos ocultos;
  - o React separa textos adjacentes com `<!-- -->` (troque por "" antes de comparar) e o `<strong>` vira espaço;
  - para **contar** ocorrências, remova os blocos `<script>…</script>` (o payload RSC repete os textos);
  - consultas ao banco no roteiro: arquivo `.ts` temporário **dentro do projeto** + `npx tsx` (para achar `@prisma/client`).
- **Auditoria de dependências:** alertas altos vêm do Prisma (`effect`/`deepmerge-ts`, pré-existentes); o `uuid`
  moderado vem do ExcelJS e não se aplica (só v3/v5/v6 com buffer).

---

## 8. Verificação antes de cada commit

```bash
./scripts/dev.sh testar                                         # typecheck + testes unitários
NEXT_TELEMETRY_DISABLED=1 nice -n 15 ionice -c 2 -n 7 npx next build
# Se mexeu em telas/ações: E2E sem JavaScript, CADA roteiro num banco recriado (eles alteram senhas e dados)
for s in e2e_login e2e_usuarios e2e_disciplinas e2e_ofertas e2e_grade e2e_importacao e2e_turmas \
         e2e_ausencias e2e_alimentacao e2e_processos e2e_diarios e2e_ppi e2e_ppe e2e_importacao2; do
  bash .handoff/e2e/e2e_ambiente.sh >/dev/null 2>&1          # recria banco, migra, seed, sobe servidor na 3123
  echo "$s: $(python3 -I .handoff/e2e/$s.py 2>&1 | grep -E 'FALHA|TUDO CERTO' | tr '\n' ' ')"
done
```

Depois do E2E, desligue o servidor e o banco:
`ss -ltnp | grep :3123` (matar o pid) e `npx prisma dev stop sgc-teste && npx prisma dev rm sgc-teste`.
