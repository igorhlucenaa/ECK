# Relatórios — testes adicionais (23/11) — respostas e correções

## O que foi corrigido no código

| # | Relato | Correção |
|---|--------|----------|
| 1–2 | Avaliado (Eliwelton) permanece ao trocar cliente | Limpeza de avaliado, lista e dados ao mudar o cliente |
| 3, 6–7, 9 | Template duplicado traz 20 competências para todos os modelos | Aplicação de template **só estrutura**; competências não vêm mais do `competenciasModelo` salvo; em **modo biblioteca** seções ficam sem competências vinculadas |
| 1, 5 | Criar template / trocar template não reflete na tela | Modal permanece após criar; troca de template aplica no **modo biblioteca** mesmo com projeto vinculado; dropdown habilitado na biblioteca |
| 5 | Aba Montar parece inativa | No modo biblioteca, Montar fica acessível; aba Competências mostra "—" |
| 8 | Mensagem ao voltar à tela | Texto específico quando restaura só o **modo biblioteca** |

---

## 1 e 5 — Criar modelos com projeto já existente (ex.: ECK, Leroy)

**Comportamento esperado:**

- Com projeto e template **vinculados**, o relatório do ciclo usa o template do projeto (campo travado na aba Montar do fluxo “com formulário”).
- Para **criar ou editar modelos reutilizáveis** do cliente, use **Templates do cliente** (modo biblioteca). Lá você escolhe o template, edita seções e salva ou cria novos via **Gerenciar templates…**.
- Depois, vincule o modelo ao projeto em **Projetos → Editar projeto** (`reportTemplateId`).

**Fluxo recomendado:** Cliente → **Templates do cliente** → Montar → Gerenciar/Criar → Salvar → Editar projeto e escolher o template.

---

## 2 e 4 — Hydro / cliente novo sem projeto

A faixa verde “Visualizando dados individuais” só deve aparecer com avaliado do **cliente e formulário atuais**. Ao trocar de cliente, a seleção é limpa automaticamente.

Sem projeto ativo para o formulário, a tela mostra um **aviso fixo** (sem toast de erro) e permite **configurar competências** ou abrir **Templates do cliente**. Relatório com dados de participantes só após criar/ativar um projeto com esse formulário.

---

## 3, 6, 7 e 9 — Competências ao importar / duplicar template

Templates guardam **layout de seções** (e cabeçalho/rodapé). As competências do relatório vêm do **formulário + grupo de competências** na aba Competências, não do arquivo do template.

Duplicar “Cópia de Novo Hydro” **não** copia mais lista de competências salvas no Firestore. Ao trocar de template na biblioteca, as seções atualizam e o contador “X competência(s)” nas seções reflete **0** no modo biblioteca.

Em relatório **com avaliação selecionada**, ao aplicar template só entram nas seções as competências **ativas** na aba Competências.

---

## 8 — Restaurar sessão ao sair e voltar

O sistema guarda cliente, modo biblioteca e template escolhido em `sessionStorage` para continuar a edição. A mensagem na biblioteca foi ajustada para não parecer “relatório de avaliado restaurado”.

Para começar do zero: **X (limpar seleção)** no topo de Relatórios.

---

## Resumo para o testador

1. **Modelos novos por cliente** → **Templates do cliente**, não o fluxo travado por projeto.
2. **Vincular ao projeto** → edição do projeto.
3. **Competências** → aba Competências após escolher formulário; templates = só estrutura.

---

## QA no browser (23/11/2026)

Ambiente: `http://localhost:4200`, Firebase `pwa-workana`, login `admin@admin.com` / `123@qwe`.

| Cenário | Resultado |
|---------|-----------|
| ECK → Hydro: faixa “Visualizando dados” / Eliwelton | **OK** — não aparece “Visualizing individual data”; aba Competências mostra “Configure”, sem “20 active”. |
| Modo biblioteca (Leroy): trocar **Cópia de Novo Hydro** ↔ **Leroy** | **OK** — template aplica (Reaplicar/Salvar habilitados); **nenhum** “20 competency(s)” na página; aba Competências “—”; Leroy com 9 seções. |
| Gerenciar templates: criar **QA Browser Test Leroy** | **OK** — modal permanece aberto; mensagem de criação; template selecionado no dropdown do modal (botão habilita após input + evento Angular). |
| ECK + biblioteca + projeto vinculado | **Observação** — ainda aparece projeto “Feedback Eliwelton” na barra superior ao entrar na biblioteca com ECK + formulário; avaliado individual não aparece na faixa verde. |
| Restaurar sessão (sair para Dashboard e voltar) | **Não validado** — na volta a tela abriu sem cliente (sessão pode não ter sido gravada com modal aberto). Retestar: modo biblioteca → Concluir → sair → voltar. |

**Observação UX:** painel de configuração do builder pode cobrir o botão “Gerenciar templates…” (clique via script funcionou).

**Lixo de teste:** template `QA Browser Test Leroy` criado no cliente Leroy Merlin (pode excluir no modal se desejado).