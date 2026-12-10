# ECK360 — Status de entrega (rodada 10/12/2026)

**Referência:** DOCX `ECK360 — Correções (testes de 02 a 09dez)` · classificação em `CLASSIFICACAO-CORRECOES-DOCX-02-09DEZ.md`  
**Produção:** https://eck360.web.app · Firebase `pwa-workana`  
**Hosting (último deploy prod):** build **`e2f6fc447dcc01fd`** (10/12 tarde — D-10 + auth error)  
**Aceite browser:** `DOCX-BROWSER-ACEITE-FINAL-10-12-2026.md`  
**Functions deployadas nesta rodada:** `notifyReportReleasedCallable`, `notifyReportReleased` (ajustes SMTP/erros)

**Documentos relacionados**

- Reteste automático: `QA-RETESTE-POS-DEPLOY-10-12-2026.md`
- Regressão 07/12: `QA-REGRESSAO-COMPLETA-07-12-2026.md`

---

## Resumo executivo

| Situação | Descrição |
|----------|-----------|
| **Feito + validado em prod** | Isolamento (D-04), templates cross-client (NOVO-13/14), viewer convites (NOVO-11), publicação relatório + callable (NOVO-76), smokes de rotas |
| **Feito no código + deploy, homologação parcial** | Créditos na conclusão (NOVO-59/81), convites/lembretes (NOVO-86/11), cadastro usuário (D-18/D-20), desempenho relatórios (C-01 parcial), confirmações UX, D-21, NOVO-27 |
| **Rodada “faça tudo do DOCX” (10/12 tarde)** | NOVO-64/65/75/77, C-07 bloqueio, D-07, NOVO-26/37/20, NOVO-46/50, sobrescrever template, rótulos créditos |
| **Ainda aberto (V1 DOCX)** | **C-01** completo, painel créditos **projeto** (NOVO-82), convites/E2E, D-17/18, confirmações restantes, Etapa 3 (63/66–72), i18n V2 |

---

## 1. O que foi feito (implementação)

### 1.1 Críticos e segurança

| Código | Entrega | Arquivos / notas |
|--------|---------|------------------|
| **NOVO-13/14** | Bloqueio de mutação em template de **outro cliente** ou global: `scope !== 'client'` → Salvar nome / Sobrescrever / Excluir desabilitados; hint i18n; `assertTemplateOwnedByActiveClient` no server flow | `report-template-manage-dialog`, `reports.component.ts`, `report-templates.util.ts` |
| **D-04** | (Base anterior) isolamento + guards; sem alteração estrutural nesta rodada | `ProjectClientGuard`, rules, `syncUserAccess` |
| **NOVO-76** | Front usa **`httpsCallable('notifyReportReleasedCallable')`** (`UserAdminService.notifyReportReleased`); function trata SMTP/template sem HTTP 500 | `user-admin.service.ts`, `functions/src/report-release-notify.ts` |
| **NOVO-59/81** | Consumo na conclusão só **`type === 'avaliado'`** com `creditReserved`; participantes só reservam crédito em avaliado | `project.service.ts`, `participants.component.ts` |
| **D-05 (parcial)** | `ProjectClientGuard`: admin_client não edita projeto **concluído** por URL direta | `project-client.guard.ts` |

### 1.2 Operação — projetos, e-mails, usuários

| Código | Entrega | Arquivos / notas |
|--------|---------|------------------|
| **NOVO-86 / NOVO-11** | Lembrete só com convite enviado (`deliveryStatus` / `inviteSentAt`); modelos globais em participantes; viewer sem `act-btn--send` na lista; lembrete bloqueado no diálogo se não enviado; contagem “X e-mail(s) enviado(s)” | `functions` (reminders), `email-selection-dialog`, `projects-list`, `participants.component.ts` |
| **D-18 / D-20** | Admin Cliente: criar usuário com Auth secundário, Firestore `client`/`clients`, **`sendBrandedPasswordResetEmail`**, sem senha manual | `add-user-dialog` |
| **NOVO-87 / F-06 (parcial)** | Projetos **concluídos** fora da lista em `/settings`; desativar lembretes (`enabled: false`) sem validar datas | `reminder-settings.component.ts` |
| **NOVO-03/15 (parcial)** | Confirmação antes de **publicar** relatório; concluir/cancelar projeto com textos de **créditos** dinâmicos (`countReservedEvaluatees`) | `reports.component.ts`, `project-detail`, `projects-list`, i18n |
| **D-21 (parcial)** | Edição Master: carrega todos os IDs em `clients[]`; ao salvar admin_client sincroniza `client` + `clients` | `edit-user.component.ts` |

### 1.3 Relatórios, PDF e UX

| Código | Entrega | Arquivos / notas |
|--------|---------|------------------|
| **C-01 (parcial)** | `prewarmPreviewCache()` assíncrono com yields (`≥12` competências); export com `prewarmPreviewCacheForExport`; loop de resultados em `onAssessmentChange` com yield a cada 4 docs se `≥12` resultados | `reports.component.ts` |
| **NOVO-27 (parcial)** | Prévia questionário e **Testar formulário**: `{{nome_avaliado}}` → nome de exemplo | `preview-questionnaire`, `assessment-preview` |
| **C-07** | Exclusão de template **bloqueada** se houver projeto vinculado | `excluirTemplatePorId` + i18n `deleteInUseBlocked` |
| **NOVO-64/65** | Tipo de gráfico oculto na aba Visualizar; intros Destaques sem duplicar texto da seção | `reports.component.html/ts` |
| **NOVO-75/68 (parcial)** | Média sem autoavaliação = valor único; “—” sem respondentes na linha Média (Frequência) | `reports.component.html` |
| **NOVO-77** | Confirmação de publicação lista destinatários (avaliado + equipe do projeto) | `releaseReport` + `describeReportPublishRecipients` |
| **D-07** | Menu **Clientes** só para `admin_master` | `sidebar-data.ts` |
| **NOVO-26/37** | Competências: formulários filtrados por cliente (master) | `fetchAssessmentsForClientScope` |
| **NOVO-20** | Grupo de usuários: master só vê usuários do cliente selecionado | `create-user-group.component.ts` |
| **NOVO-46/50** | Pedidos: coluna Reservados; Consumidos no lugar de Utilizados | `credit-orders.*` |
| **Sobrescrever template** | Confirmação antes de salvar; `clientId` preservado no merge | `atualizarTemplateNoFirebase` |

### 1.4 i18n

- Chaves novas: `reports.publish.*`, `projects.conclude.*`, `projects.cancel.*`, `assessment.preview.sampleEvaluatedName`, templates estrangeiros (`reportTemplates.manage.foreign*`) em **pt-BR**, **en**, **es**.

### 1.5 Automação QA (scripts)

| Script | Uso |
|--------|-----|
| `scripts/post-deploy-retest-10dez.mjs` | D-04, NOVO-11, NOVO-13/14, smoke rotas master |
| `scripts/post-deploy-retest-part2.mjs` | NOVO-13/14, globais participantes, `/settings` |
| `scripts/retest-novo-76-publish.mjs` | Publicar relatório E2E 07-12 + callable |
| `scripts/debug-reports-library.mjs` | Debug modal Gerenciar templates |
| `scripts/tmp-master-routes-smoke.mjs`, `tmp-admin-wacker-block.mjs` | Smokes já existentes |

**Nota E2E:** em alguns botões Angular, usar `page.evaluate(() => document.querySelector('...')?.click())` em vez de clique Playwright puro (tour/overlay).

### 1.6 Deploy realizados (10/12/2026)

1. `hosting` + `functions:notifyReportReleasedCallable` (manhã)  
2. `hosting` (rodada confirmações / UX) — hash `87973cbd6adaa667`  
3. `functions:notifyReportReleasedCallable` + `notifyReportReleased` + `hosting` (correção SMTP/500)  
4. `hosting` — hash **`62bd1b5117f0eecd`** (yields `onAssessmentChange`)

---

## 2. O que foi validado em produção (eck360.web.app)

| Código | Resultado | Evidência |
|--------|-----------|-----------|
| **D-04** | OK | Admin 0212 sem projetos E2E alheios; `/reports` negado; URL Wacker → `/projects` |
| **NOVO-13/14** | OK | Leroy → template `(cliente: ECK Consulting)` → mutação bloqueada + hint |
| **NOVO-11** | OK | Viewer: 0× `button.act-btn--send` |
| **NOVO-76** | OK | E2E 07-12: publicar na aba Visualizar; callable **HTTP 200**; sem `Failed to fetch` |
| **Smoke rotas** | OK | 12 rotas master; `/settings` carrega |
| **NOVO-11 globais (smoke)** | OK | Participantes: não exibe “Nenhum modelo” isolado (part2) |

---

## 3. O que falta

### 3.1 Homologação manual / E2E (código já em prod)

| Prioridade | Código | Ação |
|------------|--------|------|
| Alta | **NOVO-59/81** | Criar/concluir projeto: 1 avaliado + N avaliadores → saldo **−1** só no avaliado; conferir painel |
| Alta | **C-01** | Caso **Eliwelton** / muitas competências: abrir relatório, PDF, DOCX, tempo, **cortes A4** |
| Média | **NOVO-86** | Participante sem convite: lembrete não deve disparar; com convite sim (incl. cron) |
| Média | **D-18/D-20** | Clientes → Adicionar usuário: sem troca de sessão; e-mail primeiro acesso |
| Média | **Participantes** | Confirmar globais no combo + snackbar “X e-mails enviados” em cenário real |
| Baixa | **D-05** | URL direta projeto **concluído** (admin cliente), além do guard projeto alheio |
| Baixa | **NOVO-76 e-mail** | Cadastrar templates `relatorioFinalizado` / `relatorioFinalizadoEquipe` no cliente e validar envio SMTP real |

### 3.2 Desenvolvimento V1 ainda aberto (DOCX 02–09/dez)

**Etapa 1 — críticos**

| Código | Pendência |
|--------|-----------|
| **C-01** | Travamento ao **montar** relatório com ~20 competências; cortes PDF (Johari, Destaques, Frequência); fluxo Projetos → Continuar |
| **NOVO-82 / NOVO-46/50** | Rótulos e painel **reservados vs consumidos** no projeto |
| **NOVO-77** | UX pós-publicação: lista de destinatários / confirmação enriquecida (após NOVO-76 base OK) |

**Etapa 2 — operação**

| Código | Pendência |
|--------|-----------|
| **D-17 / NOVO-18** | Primeiro acesso / reenvio de link amigável (além do reset atual) |
| **NOVO-64/65** | Seletor tipo de gráfico **dentro** do relatório; textos duplicados em Destaques |
| **Convites (resto)** | Modo “Disparar convites”; pré-seleção; alinhamento `sendEmail` vs `assessmentLinks` |
| **NOVO-03/15, C-11, F-02, NOVO-85** | Confirmações: pedido **0** créditos, cancelar projeto (contexto completo DOCX), etc. |
| **C-07** | Excluir template **em uso** — critério completo (projetos/publicações) |
| **F-06 / NOVO-87** | Desativar lembrete **após** data de início (validar regra de negócio) |
| **D-05/06/07** | PDF vs perfil; menu Clientes; demais permissões admin_client |

**Etapa 3 — adequações**

| Código | Pendência |
|--------|-----------|
| **NOVO-75** | Média geral em Frequência |
| **NOVO-27** | Outros placeholders / fluxos além da prévia corrigida |
| **NOVO-37, 26, 20** | Seletores sem filtro de cliente |
| **NOVO-66–69** | Polish cores, vírgula, grupos vazios |
| **D-08, D-10, D-19, F-03, F-09** | Polish diversos |
| **D-04 menor** | 2× `insufficient permissions` no console |

### 3.3 V2 / operações

| Item | Descrição |
|------|-----------|
| **i18n estrutural (item 17)** | Relatório inteiro, idioma do respondente, e-mails por idioma |
| **NOVO-63, NOVO-71/72** | Defasagem por competência; Word editável |
| **Limpeza Firestore** | Dados de teste (ops, não feature) |
| **Tour de produto em prod** | Opcional para QA (`disableProductTour` ou `localStorage` nos scripts) |

---

## 4. Comandos úteis

```powershell
cd ECK
npx ng build --configuration=production
firebase deploy --only hosting --project pwa-workana
firebase deploy --only "functions:notifyReportReleasedCallable,functions:notifyReportReleased" --project pwa-workana

$env:E2E_BASE_URL="https://eck360.web.app"
node scripts/post-deploy-retest-10dez.mjs
node scripts/post-deploy-retest-part2.mjs
node scripts/retest-novo-76-publish.mjs
```

**Contas QA (não commitar senhas em repos públicos)**

- Master: `admin@admin.com`
- Admin isolamento 0212: `qa.isolamento.0212@fake.eck.test`
- Viewer: `e2e.viewer.0712@fake.eck.test`
- Projeto E2E: `kS2WWkt8ADlKIldueUJk` · cliente `2vojkw8f4YkpzhcA93Gn`

---

## 5. Ordem sugerida para o próximo ciclo

1. **NOVO-59/81** + **C-01 (Eliwelton)** em produção  
2. **NOVO-86** + **D-20** + templates e-mail relatório finalizado (envio real)  
3. Confirmações restantes + **NOVO-82** + **C-07**  
4. Etapa 3 conforme prioridade do cliente  

---

*Gerado em 10/12/2026 — consolidar com `QA-RETESTE-POS-DEPLOY-10-12-2026.md` após cada deploy.*