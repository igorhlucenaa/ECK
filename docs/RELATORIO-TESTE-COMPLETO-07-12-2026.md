# Relatório de Teste Completo — ECK360

| Campo | Valor |
|--------|--------|
| **Produto** | ECK360 — Avaliação 360° |
| **Tipo de teste** | Regressão funcional + E2E + smoke de permissões |
| **Data** | 07/12/2026 |
| **Ambiente** | Desenvolvimento local (`http://localhost:4200`) |
| **Backend** | Firebase `pwa-workana` (Auth, Firestore, Cloud Functions) |
| **Frontend** | Angular 18 (`ng serve`) |
| **Documento técnico de referência** | `docs/QA-REGRESSAO-COMPLETA-07-12-2026.md` |

---

## 1. Veredito

| Classificação | Detalhe |
|---------------|---------|
| **Resultado geral** | **Aprovado com ressalvas** |
| **Escopo coberto** | Build, i18n, rotas master, isolamento por cliente, fluxo E2E completo (cliente → PDF → publicação), regressões automatizadas |
| **Bloqueio para produção** | Não executado nesta rodada: deploy de hosting + smoke em `eck360.web.app` |
| **Ressalva funcional** | Preview HTML do relatório para **perfil viewer** via deep link em `/reports` (dados publicados OK na API; UI do wizard incompleta) |

---

## 2. Objetivo e escopo

### 2.1 Objetivo

Validar a estabilidade da plataforma ECK360 após correções recentes (relatórios, viewer, participantes, i18n e isolamento multi-cliente), incluindo um **fluxo ponta a ponta** reproduzível com dados de teste dedicados.

### 2.2 Dentro do escopo

- Compilação e smoke de navegação (master)
- Paridade de arquivos de tradução (i18n)
- Matriz de permissões: **admin_master**, **admin_client** (0212), **viewer** (E2E)
- Cenário E2E: criação de cliente, projeto, participantes, envio de links, respostas públicas, competências, PDF individual, publicação de relatório
- Scripts Playwright/Node de regressão
- Correções aplicadas no código durante a QA

### 2.3 Fora do escopo (nesta execução)

- Testes em produção (`eck360.web.app`)
- Testes de carga / performance formal
- Testes automatizados unitários (Karma/Jasmine) em CI
- Tradução nativa completa para alemão e francês (apenas paridade de chaves)

---

## 3. Ambiente e contas de teste

### 3.1 Ambiente

- **URL:** `http://localhost:4200`
- **Projeto Firebase:** `pwa-workana`
- **Funções validadas:** `sendEmail`, `generateReportPdf`
- **Build:** compilação OK; warnings CommonJS conhecidos (`jspdf-autotable`, `html2canvas`, `pdfmake`)

### 3.2 Perfis utilizados

| Perfil | E-mail | Senha | Uso no teste |
|--------|--------|-------|----------------|
| Admin master | `admin@admin.com` | `123@qwe` | E2E E1–E15, E19, smokes master |
| Admin cliente (0212) | `qa.isolamento.0212@fake.eck.test` | `123@qwe` | Isolamento E16, E22, E23 |
| Viewer E2E | `e2e.viewer.0712@fake.eck.test` | `123@qwe` | E17, E25 |

---

## 4. Metodologia

1. **Exploração manual** no browser (Cursor IDE Browser) para fluxos críticos e validação visual.
2. **Scripts de smoke/regressão** (Playwright headless + REST Firestore):
   - `scripts/tmp-admin-client-smoke.mjs`
   - `scripts/tmp-viewer-smoke.mjs`
   - `scripts/tmp-master-routes-smoke.mjs`
   - `scripts/tmp-admin-wacker-block.mjs`
   - `scripts/e2e-project-pdf.mjs`
3. **Verificação de dados** via Firebase Auth / Firestore REST (tokens, `assessmentLinks`, `releasedReports`).
4. **Auditoria i18n:** contagem de chaves nos JSON + `scripts/audit-i18n-keys.js`.

---

## 5. Resumo dos resultados

| Área | Status | Evidência |
|------|--------|-----------|
| Compilação Angular (dev) | OK | `ng serve` sem erro bloqueante |
| i18n — paridade JSON (5 idiomas) | OK | 2460 chaves cada (`pt-BR`, `en`, `es`, `de`, `fr`) |
| i18n — UI (PT / EN / ES) | OK | Alternância em `/reports` |
| Smoke 12 rotas master | OK | E20 — `tmp-master-routes-smoke.mjs` |
| Permissões admin_client 0212 | OK | E16, E22 — 4 projetos; `/reports` e `/competencies` negados |
| Bloqueio projeto outro cliente (Wacker) | OK | E23 — redirect para `/projects` |
| Fluxo E2E QA E2E 07-12 | OK | E1–E15, E19 |
| PDF individual | OK | E14, E21 — ~98 KB, HTTP 200 |
| Viewer — dados publicados (API) | OK | `releasedReports` HTTP 200, não revogado |
| Viewer — preview HTML (deep link) | **Parcial** | E17 — wizard não exibe preview no DOM |
| Hosting produção | Não testado | Pendente checklist §8 |

**Contagem E2E:** 24 passos **OK** ou **OK com observação** · 1 passo **parcial (UI)** · itens de produção **pendentes**.

---

## 6. Dados de teste E2E (referência)

| Entidade | ID / valor |
|----------|------------|
| Cliente | `2vojkw8f4YkpzhcA93Gn` — **QA E2E 07-12** |
| Formulário | `N941qNBjse7ULIOJTbJy` — **E2E Form 07-12** (`pergunta1`, rating) |
| Projeto | `kS2WWkt8ADlKIldueUJk` — **E2E Projeto 07-12** (Concluído) |
| Template relatório | `pEwQCnagWUVh7GTL10gb` |
| Grupo usuários | `fPCZG7Qw63hPBMRAnZ9a` — **E2E Grupo 07-12** |
| Grupo competências | `JEfcBBgpEqavJ9hWtnP7` — **E2E Competências 07-12** |
| Avaliado | `E5A4tYdocqIKHOcXprwZ` — `e2e.avaliado.0712@fake.eck.test` |
| Gestor | `zamFh1890H4srtXda06r` — `e2e.gestor.0712@fake.eck.test` |
| Template e-mail gestor | `jevFlEvgsM89EU7K9Ee1` — **E2E Convite Avaliador 07-12** |
| Template e-mail avaliado | `gWM2oLvYfQv3B0NGWDfm` — **E2E Convite Avaliado 07-12** |
| Snapshot publicado | `releasedReports/2vojkw8f4YkpzhcA93Gn_N941qNBjse7ULIOJTbJy_E2E_Avaliado_07_12` |
| `assessmentLinks` avaliado (pós E19) | `4kLfEDRkhF2F87mu7sTZ` |
| Viewer (Auth uid / user doc) | `oMBT4IEG45N7ReeLo8TJHXzCL4H3` / `6rS2gQzHWpHOfMqaNIlI` |
| PDF gerado | `.e2e-downloads/E2E Avaliado 07-12_Relatório Feedback 360_QA E2E 07-12.pdf` (~98 520 bytes) |

---

## 7. Execução detalhada — passos E1 a E25

### 7.1 Fluxo de negócio (E1–E15)

| ID | Descrição | Resultado |
|----|-----------|-----------|
| **E1** | Cadastro cliente **QA E2E 07-12** | OK |
| **E2** | Pedido de crédito (50 créditos, vigência 07/12/2026–07/12/2027) | OK |
| **E3** | Formulário **E2E Form 07-12** + pergunta avaliação | OK |
| **E4** | Grupo **E2E Grupo 07-12** (todos os projetos do cliente) | OK |
| **E5** | Template de relatório **E2E Template 07-12** | OK |
| **E6** | Projeto **E2E Projeto 07-12** (formulário, template, grupo, prazo no calendário) | OK — *Salvar* depende de prazo escolhido no datepicker |
| **E7** | Participantes avaliado + gestor | OK |
| **E8** | Modelos de e-mail por cliente (convite avaliador/avalido) | OK — ver achado #1 |
| **E9** | Envio de link ao gestor pela UI (**Enviar Links**) | OK — auto-vínculo ao avaliado |
| **E10** | Resposta pública do gestor (`/assessment?token=…`) | OK |
| **E11** | Convite avaliado + envio | OK — ver achados #2 e #3 |
| **E12** | Resposta pública do avaliado | OK |
| **E13** | Grupo de competências vinculado ao formulário | OK |
| **E14** | PDF individual (projeto concluído, Cloud Function) | OK ~98 KB |
| **E15** | Publicar relatório (master) para viewer | OK — snapshot em `releasedReports` |

### 7.2 Segurança e perfis (E16–E17, E22–E25)

| ID | Descrição | Resultado |
|----|-----------|-----------|
| **E16** | Isolamento admin_client 0212 (sem dados QA E2E) | OK |
| **E17** | Viewer: projeto, relatórios, snapshot API, sem botão Publicar | **Parcial (UI preview)** — ver achado #4 |
| **E22** | Replay smoke isolamento 0212 | OK |
| **E23** | Bloqueio edição projeto Wacker para 0212 | OK — redirect `/projects` |
| **E25** | Autenticação viewer (Firebase + smoke Playwright) | OK |

### 7.3 Correções e regressões (E18–E21, E24)

| ID | Descrição | Resultado |
|----|-----------|-----------|
| **E18** | Label i18n duplicado “Tipo de gráfico” em relatórios | Corrigido |
| **E19** | Reenvio / recriação `assessmentLinks` + link público | OK (fluxo) — ver achados #2, #3, #5 |
| **E20** | Smoke 12 rotas master | OK |
| **E21** | Regressão export PDF E2E | OK |
| **E24** | Paridade 2460 chaves i18n | OK |

---

## 8. Matriz de rotas — administrador master

Critério: página carrega sem “Acesso negado” indevido.

| Rota | Status |
|------|--------|
| `/dashboard` | OK |
| `/clients` | OK |
| `/projects` | OK |
| `/assessments` | OK |
| `/assessments/participants` | OK |
| `/reports` | OK |
| `/competencies` | OK |
| `/orders` | OK |
| `/users` | OK |
| `/mail-templates` | OK |
| `/settings` | OK |
| `/emails-notifications` | OK |

---

## 9. Matriz de permissões — admin cliente 0212

Conta: `qa.isolamento.0212@fake.eck.test`

| Rota / ação | Esperado | Status |
|-------------|----------|--------|
| `/projects` | Apenas projetos do cliente 0212 (4 itens) | OK |
| `/reports` | Sem permissão | OK → não autorizado |
| `/competencies` | Sem permissão | OK → não autorizado |
| `/projects/5mlKXUHWEHZEqjHsULnC/edit` (Wacker) | Bloqueio | OK → não permanece na tela de edição |

---

## 10. Achados de produto e QA (consolidado)

| # | Severidade | Área | Descrição |
|---|------------|------|-----------|
| 1 | Baixa / UX | Participantes | `loadMailTemplates` lista só templates com `clientId` do cliente; globais não aparecem no combo. |
| 2 | Média | E-mail / Functions | Cloud Function `sendEmail` atualiza `participants.assessmentLinks` mas **não** cria documento na collection `assessmentLinks`. A rota pública `/assessment` exige esse documento. |
| 3 | Informativa | Participantes | Fluxo correto na UI: `resendLinks()` após HTTP 200 de `sendEmail` cria/atualiza `assessmentLinks` (`participants.component.ts`, ~1680–1722). |
| 4 | Média | Relatórios / Viewer | Deep link `/reports?…&restoreReports=1&reportsStep=2` não renderiza preview HTML para viewer; snapshot legível via API. Workaround: **Projetos → Gerar relatório**. Possível corrida com `onAssessmentChange` / `filterContextGeneration`. |
| 5 | Baixa | Participantes | Projeto **Concluído** bloqueia `resendLinks()`; participante com resposta (`completedAt`) não pode ser selecionado para reconvite. |
| 6 | Baixa | QA | Sessão errada (admin_client 0212) faz parecer que cliente QA E2E “sumiu” do combo — comportamento esperado por perfil. |
| 7 | Baixa | i18n | `de.json` e `fr.json` sincronizados (2460 chaves) mas **não** expostos no seletor do header. |
| 8 | Informativa | Performance | Automação UI em **Enviar Links** pode permanecer em “Enviando…” (suspeita: `loadParticipants()` pós-envio); confirmar snackbar manualmente. |

---

## 11. Correções de código aplicadas durante a QA

| Arquivo | Alteração |
|---------|-----------|
| `src/assets/i18n/de.json` | +12 chaves (paridade com `pt-BR`) |
| `src/assets/i18n/fr.json` | +12 chaves |
| `src/app/pages/reports/reports.component.ts` | Viewer: early return em `carregarRelatoriosSalvos()`; `Promise.allSettled` em `onFilterClientChange`; restauração de query com avaliado/tab Visualizar |
| `src/app/pages/reports/reports.component.html` | Correção label i18n “Tipo de gráfico” |
| `scripts/e2e-project-pdf.mjs` | Export PDF por `clientId`/`projectId` (sem depender da primeira linha da lista) |

---

## 12. Scripts e artefatos de teste

| Script | Finalidade |
|--------|------------|
| `scripts/e2e-project-pdf.mjs` | Regressão PDF individual E2E |
| `scripts/tmp-admin-client-smoke.mjs` | Isolamento admin_client 0212 |
| `scripts/tmp-viewer-smoke.mjs` | Smoke viewer (relatórios, sem Publicar, preview) |
| `scripts/tmp-master-routes-smoke.mjs` | Smoke 12 rotas master |
| `scripts/tmp-admin-wacker-block.mjs` | Bloqueio projeto Wacker |
| `scripts/audit-i18n-keys.js` | Auditoria chaves i18n vs templates |
| `scripts/tmp-e2e-*` | Utilitários pontuais (query, links, viewer setup) |

---

## 13. Pendências e recomendações

### 13.1 Antes do go-live

- [ ] `firebase deploy --only hosting`
- [ ] Smoke em **produção**: login, listagem de projetos, 1 export PDF
- [ ] Repetir isolamento 0212 e bloqueio Wacker em produção
- [ ] Alternar PT / EN / ES em login, dashboard e relatórios
- [ ] Validar viewer: fluxo **Projetos → Gerar relatório** ou corrigir deep link (E17)

### 13.2 Melhorias sugeridas (backlog)

1. Alinhar `sendEmail` com criação de `assessmentLinks` **ou** documentar obrigatoriedade de **Enviar Links** na UI.
2. Corrigir carregamento do preview viewer via query string (`restoreReports` + `reportsStep=2`).
3. Decidir produto: expor DE/FR no seletor ou manter apenas arquivos de fallback.
4. Revisar performance de `loadParticipants()` após envio em massa.

---

## 14. Conclusão

A rodada de testes de **07/12/2026** demonstra que o **fluxo principal do ECK360** — desde a configuração do cliente e projeto até respostas 360°, competências, geração de PDF e publicação para visualizador — está **funcional no ambiente de desenvolvimento**, com **isolamento multi-cliente** e **smokes de regressão** consistentes.

A homologação é **aprovada com ressalvas**: (1) validação em **hosting de produção** ainda não realizada; (2) **preview do relatório para viewer via URL direta** permanece incompleto na interface, embora os dados publicados estejam corretos no Firestore; (3) pequenos pontos de UX/documentação em templates de e-mail e i18n DE/FR.

---

*Relatório gerado com base na execução consolidada em `docs/QA-REGRESSAO-COMPLETA-07-12-2026.md`.*