# Guia de planilhas: como preencher e importar

Para a Coordenação. Cada cadastro do sistema pode ser feito **por tela** ou **por planilha**. A planilha serve para cadastrar muita coisa de uma vez (professores, disciplinas, ofertas, grade, calendário). Este guia explica como funciona e como preencher cada modelo. O mesmo texto resumido está em **Ajuda › Planilhas**.

## 1. Como funciona

1. **Baixe o modelo** na tela "Importar planilha" do módulo (botões `.xlsx` ou `.csv`). Nunca use uma planilha sua: o modelo traz os títulos certos e, quando possível, os dados que já existem.
2. **Preencha** no Excel ou no LibreOffice. A aba **"Instruções"** de cada modelo explica cada coluna.
3. **Envie** o arquivo em "Analisar planilha". **Nada é gravado ainda.**
4. **Confira a prévia.** Cada linha aparece como:
   - **Novo**: será criado;
   - **Alterar**: já existe e será atualizado;
   - **Sem mudança**: igual ao que já está cadastrado;
   - **Ignorado**: não será usado (a linha diz o motivo);
   - **Erro**: precisa ser corrigido.
5. **Confirme.** Se houver qualquer erro, o botão de confirmar não aparece: corrija a planilha e envie de novo. Ao confirmar, o sistema valida tudo outra vez e grava **tudo ou nada**.

A importação **nunca apaga** o que já está cadastrado. Única exceção: a grade no modo "Substituir", que refaz só as turmas presentes no arquivo.

## 2. Regras para todos os modelos

- **Não mude os títulos** da primeira linha, não apague colunas obrigatórias nem reordene. Colunas com título desconhecido são ignoradas (o sistema avisa).
- **Uma linha por item.** Apague as linhas de exemplo que não forem reais. Não deixe títulos ou totais no meio dos dados.
- **Datas** como `dd/mm/aaaa`. **Números** sem unidade (`80`, não `80h`).
- **Opções** exatamente como na aba "Instruções" (Sim/Não; Segunda a Sexta; Propedêutica, Diversificada, Técnica…). Nas células com lista suspensa, escolha na lista.
- **Formato:** `.xlsx` (recomendado) ou `.csv` (separado por vírgula, ponto e vírgula ou tabulação; o Excel em português serve). Outros formatos (`.xls`, `.ods`, `.txt`) não são aceitos: salve como `.xlsx`.
- **Limites:** 1 MB e 500 linhas por envio. Para mais, envie em partes. O navegador avisa antes de enviar se o arquivo passar de 1 MB.
- Planilhas que "explodem" ao abrir (muito maiores por dentro do que o tamanho do arquivo) são recusadas por segurança. Salve de novo como `.xlsx` novo ou como `.csv`.

## 3. Em que ordem cadastrar um ano

| Ordem | O quê | Onde importar | Depende de |
| :--- | :--- | :--- | :--- |
| 1 | **Usuários** (professores, servidores) | Usuários › Importar planilha | nada |
| 1 | **Calendário** do ano | Calendário › Importar planilha | nada |
| 2 | **Disciplinas** (matriz) | Disciplinas › Importar planilha | nada (as **turmas** são cadastradas na tela de Turmas) |
| 3 | **Ofertas** (quem leciona o quê em cada turma) | Ofertas › Importar planilha | usuários, disciplinas e turmas |
| 4 | **Grade** de horários | Grade › Importar planilha | ofertas |
| 5 | **Sábados letivos** | Grade › Sábados letivos › Importar | calendário |

Cada passo só aceita o que já foi cadastrado nos anteriores: se faltar algo, a prévia mostra o erro na linha.

## 4. Modelo por modelo

### 4.1 Usuários
Colunas: **Nome completo*, E-mail*, Perfil***, SIAPE, WhatsApp. (*obrigatória)
- O e-mail é o login. Use o **e-mail institucional real**. As linhas de exemplo (com e-mail de exemplo) são recusadas.
- Perfil: Coordenação, Professor(a), CTP, Direção, Assistência Estudantil ou CCA (CCA (Controle Acadêmico)); use o texto da lista do modelo.
- SIAPE: 7 dígitos. WhatsApp: DDD + número, ex.: `(88) 99999-8888`.
- Só cadastra pessoas **novas**: e-mails já cadastrados são ignorados (para alterar alguém, use a tela do usuário).
- Ao final aparece a **lista de senhas provisórias, uma única vez**: baixe o `.csv` e guarde com cuidado. Cada pessoa troca a senha no primeiro acesso. Apague a lista depois de repassar.

> **Limite desta planilha:** até 100 pessoas novas por envio. Cada senha provisória é protegida com um cálculo lento de propósito (cerca de 1 segundo por pessoa); a prévia informa quanto a gravação vai levar. Para mais de 100, envie em partes.

### 4.2 Disciplinas
Colunas: Código, **Disciplina*, Carga horária*, Núcleo*, Ano***, Semestre, Exige prática, Link da ementa, Ativa.
- O modelo já vem com o catálogo atual: edite e acrescente linhas.
- Uma linha atualiza a disciplina de mesmo Código (ou, sem código, de mesmo nome).
- Núcleo: Propedêutica, Diversificada ou Técnica. Ano: 1, 2 ou 3. Semestre: "Anual" para propedêuticas e diversificadas; nas técnicas, o semestre do curso (1º ano: 1 ou 2; 2º ano: 3 ou 4; 3º ano: 5 ou 6).
- Carga horária só com o número de horas.

### 4.3 Ofertas (distribuição das disciplinas)
Colunas: **Ano letivo*, Turma*, Disciplina*, E-mail do professor***.
- O modelo traz todas as disciplinas da matriz para cada turma ativa. **Preencha o e-mail do professor** nas linhas que faltam; linhas sem professor são ignoradas (preencha só o que já está definido).
- Turma: o **código** (ex.: `REDES-1`). Disciplina: o nome exato do catálogo ou o código. E-mail: o do cadastro de usuários.
- A disciplina precisa ser do ano do curso da turma. Para turma noturna, use disciplinas avulsas.

### 4.4 Grade horária
Colunas: **Turma*, Dia*, Disciplina*** (a coluna é obrigatória; a célula vazia libera o horário), Turno, Bloco, Início, Fim, Professor.
- Uma linha por aula. O modelo traz a grade atual ou, para turma sem grade, uma linha por aula semanal prevista: você só preenche **Dia** e **horário**.
- Horário: preencha o **Início** (os horários válidos aparecem na aba "Instruções") **ou** o **Turno** com o **Bloco** (A, B, C, D). A coluna Fim é só informativa. Linhas sem dia e sem horário são ignoradas.
- Disciplina: nome ou código, como cadastrado em **Ofertas** da turma. Professor (opcional): nome ou e-mail; se preenchido, precisa ser o da oferta.
- A prévia confere **choques de horário**.
- Escolha o semestre e o modo na tela:
  - **Completar**: muda só as linhas enviadas;
  - **Substituir**: deixa as turmas presentes na planilha exatamente como nela (as outras não mudam).
- Os horários da noite são os blocos A a D (18:30 a 22:00), só para turmas noturnas.

### 4.5 Calendário
Colunas: **Tipo*, Início***, Término, Descrição, Motivo, Aulas, Imprevisto, Segue a grade de.
- Uma linha por item: etapas (N1 a N4), semestres, sábados letivos, feriados, recessos, reuniões etc. Os tipos aceitos estão na aba "Instruções".
- Término vazio = um dia só (etapas e semestres precisam de término).
- Para montar o ano seguinte: **exporte o calendário do ano anterior**, troque as datas e importe escolhendo o novo ano.

### 4.6 Sábados letivos
Colunas: **Data*, Segue a grade de***, Observação.
- A data tem de ser um **sábado**. "Segue a grade de": Segunda a Sexta (por extenso).

## 5. Erros comuns

| Mensagem | O que fazer |
| :--- | :--- |
| "Faltam colunas obrigatórias" | Os títulos foram mudados ou apagados. Volte ao modelo. |
| "O arquivo passa de 1 MB" | Divida a planilha em partes. |
| "A planilha tem mais de 500 linhas" | Envie em partes. |
| "O arquivo não é uma planilha .xlsx válida" | O arquivo foi renomeado. Abra-o e salve como `.xlsx` de verdade. |
| "Não pôde ser aberta com segurança" | Abra no Excel/LibreOffice e salve como novo `.xlsx` ou como `.csv`. |
| Acentos trocados (`Ã§`) | Salve o `.csv` como "UTF-8" ou use `.xlsx`. |
| Linha com **Erro** na prévia | A linha diz o motivo (ex.: professor não cadastrado). Corrija e envie de novo. |

## 6. Dados pessoais

A planilha de usuários contém nomes, e-mails e telefones. Depois de importar, **apague o arquivo** do computador e das pastas sincronizadas. O sistema não guarda a planilha enviada: só os dados já validados.
