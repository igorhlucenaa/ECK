# Correções aplicadas — novembro/2025 (ECK360)

Resumo consolidado das alterações feitas após os testes de **19/11** e **23/11**, incluindo ajuste de **23/11 (tarde)** para cliente sem projeto ativo. Destina-se a desenvolvimento e ao testador (ex.: Gabriel).

---

## Visão geral

| Rodada | Escopo principal | Status |
|--------|------------------|--------|
| 19/11 | Créditos, competências (i18n), lembretes, participantes | Código aplicado |
| 23/11 | Relatórios: templates, biblioteca, avaliado fantasma, competências no template | Código aplicado + QA parcial |
| 23/11 (tarde) | Hydro / cliente sem projeto em `/reports` | Código aplicado + QA rápido |

**Build:** `ng build --configuration=development` validado na rodada 23/11.  
**Deploy:** pendente de decisão da equipe (alterações apenas locais até push/deploy).

---

## 1. Rodada 19/11 — correções em código

| Área | Problema | Correção |
|------|----------|----------|
| **Pedidos → Novo pedido de crédito** | Hint da validade sobrepondo campos | Hint em linha abaixo das datas (`new-credit-order.component.*`) |
| **Pedidos → Novo pedido de crédito** | Validade manual substituída por “início + 1 ano” | Sugestão automática só enquanto o usuário não editar a validade manualmente |
| **Definições → Competências** | Rótulos mostrando `{{ '...' \| translate }}` | Templates HTML corrigidos (`competencies.component.html`) |
| **Configurações → Lembretes automáticos** | Falta aviso sobre escopo de projetos | Banner `reminders.settings.activeProjectsOnly` |
| **Participantes → envio de e-mail** | Modelo de **lembrete** podia ser escolhido no convite | Filtro: só modelos de convite/cadastro; bloqueio com mensagem se tentar lembrete nessa tela |

**Arquivos principais:**

- `src/app/pages/credit-orders/new-credit-order/`
- `src/app/pages/competencies/`
- `src/app/pages/settings/reminder-settings/`
- `src/app/pages/assessments/participants/participants.component.ts` (+ HTML/i18n)

Itens **somente documentação/orientação** (sem mudança de código): dashboard coluna **Tipo**, fluxo convite vs. lembrete, guia de **Gerenciar templates** — ver [Analise-19-11-respostas.md](./Analise-19-11-respostas.md).

---

## 2. Rodada 23/11 — Relatórios (9 reports)

### 2.1 Tabela relato × correção

| # | Sintoma reportado | Correção técnica / comportamento |
|---|-------------------|----------------------------------|
| **1** | Com projeto existente (ECK), não cria template novo / troca não reflete | **Templates do cliente** (biblioteca); modal **Gerenciar templates** não fecha ao criar; retorno com id e seleção no dropdown; troca de template na biblioteca com projeto travado |
| **2** | Cliente novo: aparece Eliwelton na faixa verde | `clearIndividualReportContext()` + limpeza de estado em `onFilterClientChange()` |
| **3** | Importar template puxa competências de outro modelo | Aplicar template = **só estrutura**; não reaplica `competenciasModelo` do Firestore |
| **4** | Mesmo sem projeto (Hydro) | Mesma limpeza de avaliado ao trocar cliente (item 2) |
| **5** | Montar inativo; confusão com “Templates do cliente” | Biblioteca habilita aba **Montar**; Competências mostra **—** na biblioteca |
| **6–7, 9** | “Cópia de Novo Hydro” com 20 competências em todos os modelos | Modo biblioteca: seções sem injeção em massa; criar/duplicar grava `competenciasModelo: []`; troca de template não contamina contador de competências por seção |
| **8** | Mensagem estranha ao voltar à tela | Toast `reports.sessionRestoredLibrary` quando restaura só biblioteca |

### 2.2 Regras de produto (pós-correção)

1. **Modelo reutilizável por cliente** → **Templates do cliente** (não depender do fluxo com projeto travado).
2. **Template do ciclo** → vincular em **Projetos → Editar projeto** (`reportTemplateId`).
3. **Competências no PDF** → vêm do formulário + aba **Competências**; template = layout/seções.
4. **Projeto com template vinculado** → dropdown de template travado no fluxo “com projeto”; edição de biblioteca via **Gerenciar templates** ou atalho **Templates do cliente**.

### 2.3 Arquivos principais

- `src/app/pages/reports/reports.component.ts` / `.html` / `.scss`
- `src/app/pages/reports/report-template-manage-dialog/`
- `src/assets/i18n/pt-BR.json`, `en.json`, `es.json` (chaves `reports.*`, `reportTemplates.*`)

---

## 3. Ajuste adicional — cliente sem projeto ativo (Hydro)

**Report:** ao escolher cliente + formulário em `/reports`, aparecia toast **“Nenhum projeto ativo utiliza este formulário”** e a sensação de bloqueio.

**Correção (23/11 tarde):**

| Antes | Depois |
|-------|--------|
| Toast de erro ao não achar projeto | **Banner fixo** informativo (`formWithoutActiveProject`) |
| Não carregava contexto do formulário | `loadFormContextWithoutActiveProject()`: carrega **competências/grupos** sem buscar respostas/participantes (evita vazamento de dados de outro cliente) |
| — | Botão no banner para **Templates do cliente** |

**Chaves i18n:**

- `reports.formWorkflow.noProjectBannerTitle`
- `reports.formWorkflow.noProjectBannerBody`

**O que o tester deve ver (ex.: Hydro + Feedback 360°):**

- Sem faixa verde de avaliado de outro cliente.
- Banner amarelo com orientação (não toast).
- Competências do formulário disponíveis para configurar.
- Relatório **com dados de participantes** só após existir **projeto ativo** usando o formulário.

---

## 4. Validação (QA)

### 4.1 Relatórios 23/11 (admin master, `localhost:4200`)

| Cenário | Resultado |
|---------|-----------|
| ECK → Hydro (avaliado fantasma) | **OK** |
| Biblioteca Leroy: trocar templates sem “20 competências” | **OK** |
| Criar template no modal (permanece aberto) | **OK** |
| Restaurar sessão (#8, sair/voltar com Concluir) | **Retestar** |
| Hydro sem projeto (banner, sem toast) | **OK** (após ajuste tarde) |

---

## 5. Checklist rápido para o tester

- [ ] **Hydro:** cliente + formulário → banner, competências carregam, **sem** toast “projeto ativo”.
- [ ] **Trocar cliente** após ver avaliado em outro cliente → **sem** faixa “Visualizando dados individuais”.
- [ ] **Templates do cliente** → criar, duplicar, trocar template → **sem** 20 competências fixas nas seções.
- [ ] **ECK com projeto:** criar template via **Gerenciar templates** dentro da biblioteca.
- [ ] **Pedido de crédito:** validade manual preservada; hint legível.
- [ ] **Participantes:** só modelos de convite no envio inicial.
- [ ] **Competências:** labels em português/inglês, sem chaves cruas.

---

*Atualizado em 23/11/2026 — ECK360*
