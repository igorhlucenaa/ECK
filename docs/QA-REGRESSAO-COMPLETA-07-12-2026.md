# QA — Regressão completa ECK360

**Data:** 07/12/2026  
**Responsável:** varredura automatizada + browser (master e Admin Cliente)  
**Ambiente:** `http://localhost:4200` (Angular 18) · Firebase `pwa-workana`  
**Build:** `ng serve` — compilação **OK** (warnings CommonJS esperados)

---

## 1. Resumo executivo

| Área | Resultado | Ação |
|------|-----------|------|
| Compilação Angular (dev) | **OK** | — |
| Paridade i18n (5 arquivos) | **OK** (2460 chaves cada) | Corrigidas **12 chaves** faltantes em `de.json` e `fr.json` |
| Idiomas na UI | **PT / EN / ES** | `de`/`fr` existem nos JSON mas **não** estão no seletor do header |
| Rotas master (smoke) | **OK** | 12 rotas via `tmp-master-routes-smoke.mjs` (07/12 noite) |
| Permissões Admin Cliente | **OK** | `/reports` e `/competencies` → **Acesso negado**; projetos só 0212 |
| Isolamento (fake 0212) | **OK** | 4 projetos, sem Wacker (revalidado 07/12) |
| Fluxo ponta a ponta (criar cliente → responder → PDF) | **OK** (cliente **QA E2E 07-12**, §6) | PDF ~98 KB via `scripts/e2e-project-pdf.mjs` |

---

## 2. Internacionalização (i18n)

### 2.1 Correção aplicada

- **Problema:** `de.json` e `fr.json` com **12 chaves** a menos que `pt-BR` (modal Gerenciar templates + banners Hydro/relatórios).
- **Correção:** chaves sincronizadas a partir de `en.json` (fallback até tradução nativa DE/FR).
- **Verificação:** contagem igual **2460** chaves em `pt-BR`, `en`, `es`, `de`, `fr`.

### 2.2 Idiomas expostos ao usuário

| Idioma | Arquivo | Seletor UI |
|--------|---------|------------|
| Português | `pt-BR.json` | Sim |
| English | `en.json` | Sim |
| Español | `es.json` | Sim |
| Deutsch | `de.json` | Não |
| Français | `fr.json` | Não |

**Teste manual 07/12:** em `/reports`, alternância **EN → PT** atualiza títulos (*Relatórios*, *Selecione um formulário primeiro*) — **OK**.

### 2.3 Script de auditoria

- `scripts/audit-i18n-keys.js` — varre templates HTML; falsos positivos em `matTooltip` com aspas escapadas (não é lacuna real de JSON).

---

## 3. Matriz de rotas — Administrador master

Navegação real via Angular (`browser_navigate` + tempo de carga). Critério: página renderizada, sem “Acesso Negado” indevido.

| Rota | Resultado |
|------|-----------|
| `/dashboard` | **OK** |
| `/clients` | **OK** |
| `/projects` | **OK** |
| `/assessments` | **OK** |
| `/assessments/participants` | **OK** |
| `/reports` | **OK** |
| `/competencies` | **OK** |
| `/orders` | **OK** |
| `/users` | **OK** |
| `/mail-templates` | **OK** |
| `/settings` | **OK** |
| `/emails-notifications` | **OK** (requer navegação completa; smoke master) |

---

## 4. Matriz de permissões — Admin Cliente

Conta: `qa.isolamento.0212@fake.eck.test` / `123@qwe` (cliente **QA ECK360 – 0212**).

| Rota | Esperado | Resultado 07/12 |
|------|----------|-----------------|
| `/projects` | Só projetos do cliente | **OK** — 4 resultados, sem Wacker |
| `/reports` | Sem acesso (config `PERMISSIONS`) | **OK** → `/nao-autorizado` |
| `/competencies` | Sem acesso | **OK** → `/nao-autorizado` |
| `/projects/5mlKXUHWEHZEqjHsULnC/edit` | Bloqueio (Wacker) | **OK** (sessão 03/12; manter na checklist) |

Fonte de permissões: `src/app/config/permissions.config.ts`.

---

## 5. Revisão de código (escopo e riscos)

### 5.1 `getDocs` sem filtro (amostra)

Trechos que ainda usam coleção inteira — em geral **master** ou protegidos por **Firestore rules** após deploy:

| Arquivo | Observação |
|---------|------------|
| `dashboard.component.ts` | `loadMasterData` — somente master |
| `clients-list`, `create-user`, `edit-user` | Fluxos master / gestão usuários |
| `reports.component.ts` | `getDocs('reports')` / `competencies` — master ou paths já revisados na auditoria 03/12 |
| `reminder-settings` | `mailTemplates`/`clients` — validar escopo admin_client em QA funcional |

**Recomendação:** manter checklist Gabriel (Network/Firestore) após cada release.

### 5.2 Build

- Warnings: `jspdf-autotable`, `html2canvas`, `pdfmake` (CommonJS) — conhecidos, sem impacto funcional em dev.

---

## 6. Execução E2E — 07/12/2026 (tarde + continuação)

Ambiente: `localhost:4200` · Master `admin@admin.com`.

| Passo | Ação | Resultado |
|-------|------|-----------|
| E1 | Cadastrar cliente **QA E2E 07-12** | **OK** |
| E2 | Pedido de crédito (50 créditos, vigência 07/12/2026–07/12/2027) | **OK** (criado; aprovação clicada na lista) |
| E3 | Formulário **E2E Form 07-12** + 1 pergunta tipo Avaliação, cliente QA E2E | **OK** (salvo → `/assessments`) |
| E4 | Grupo **E2E Grupo 07-12** (cliente QA E2E, *Todos os projetos do cliente*) | **OK** (`/users` → Grupos) |
| E5 | Template **E2E Template 07-12** (biblioteca do cliente em `/reports`) | **OK** |
| E6 | Projeto **E2E Projeto 07-12** (formulário, template, grupo, prazo 31/12/2026) | **OK** — *Salvar* só habilitou após escolher prazo no calendário (não só texto digitado) |
| E7 | Participantes no projeto | **OK** — **E2E Avaliado 07-12** (`e2e.avaliado.0712@fake.eck.test`) + **E2E Gestor 07-12** (`e2e.gestor.0712@fake.eck.test`) |
| E8 | Modelo de e-mail do cliente | **OK** — duplicado do global *Convite Avaliador - Padrão* → **E2E Convite Avaliador 07-12** (`clientId` QA E2E). **Achado:** em Participantes, `loadMailTemplates` só carrega `mailTemplates` com `clientId` do cliente; templates só globais não aparecem no combo (hint *Nenhum modelo disponível*). |
| E9 | Enviar link ao gestor | **OK** — `/assessments/participants`, contexto cliente+projeto, modelo + formulário do projeto, **E2E Gestor 07-12** → **Enviar Links**. Histórico: 1 convite, status *Enviado (Pendente)*. Auto-vínculo ao único avaliado do projeto (`resendLinks` + `getProjectEvaluateeId`). |
| E10 | Resposta pública (gestor) | **OK** — link `localhost:4200/assessment?token=…&participant=zamFh1890H4srtXda06r&assessment=N941qNBjse7ULIOJTbJy`; nota 5 em *pergunta1*; tela *Thank you for completing the survey*. Vínculo `avaliadoId`=`E5A4tYdocqIKHOcXprwZ` gravado no participante gestor. |
| E11 | Modelo + convite **avaliado** | **OK** — **E2E Convite Avaliado 07-12** (`gWM2oLvYfQv3B0NGWDfm`, duplicado do global). Envio via `sendEmail` (HTTP OK). **Achado:** `sendEmail` atualiza `participants.assessmentLinks` mas **não** cria doc em `assessmentLinks`; a UI pública exige esse doc → *Link cancelado* até criar o registro (script `tmp-e2e-fix-avaliado-link.mjs` → `99BxIahw823E8PUpAWiI`). Fluxo completo na UI: `resendLinks()` após `sendEmail` OK. |
| E12 | Resposta pública (avaliado) | **OK** — token `34c136c1…`, `participant=E5A4tYdocqIKHOcXprwZ`; nota em *pergunta1*; survey concluído. |
| E13 | Grupo de competências | **OK** — **E2E Competências 07-12** (`JEfcBBgpEqavJ9hWtnP7`) vinculado ao formulário **E2E Form 07-12**; competência **E2E Competência Teste** → `pergunta1`. |
| E14 | PDF individual | **OK** — projeto **Concluído** (`kS2WWkt8ADlKIldueUJk`); URL `/reports?…&exportAction=individualPdf`; Cloud Function `generateReportPdf` **HTTP 200**, ~98 546 bytes; arquivo `E2E Avaliado 07-12_Relatório Feedback 360_QA E2E 07-12.pdf` em `.e2e-downloads/`. Script `e2e-project-pdf.mjs` aceita `E2E_PROJECT_ID` / `E2E_CLIENT_ID` para não depender da primeira linha da lista de projetos. |
| E15 | Publicar relatório (viewer) | **OK** — aba Visualizar → **Publicar relatório**; UI passa a **Despublicar**; doc `releasedReports/2vojkw8f4YkpzhcA93Gn_N941qNBjse7ULIOJTbJy_E2E_Avaliado_07_12` sem `revokedAt`. |
| E16 | Isolamento Admin Cliente 0212 | **OK** — `qa.isolamento.0212@fake.eck.test`: **4 projetos** (contexto 0212), **sem** menção a **QA E2E 07-12**; `/reports` e `/competencies` → **Acesso negado** (`scripts/tmp-admin-client-smoke.mjs`). |
| E17 | Visualizador E2E + publicado | **Parcial (UI)** — reexecução 07/12 noite: `tmp-viewer-smoke.mjs` passa **isolamento** (`/users` negado), **projeto E2E** na lista, **Relatórios** aberto, **sem Publicar**; **falha** `seesPublishedPreview` (wizard fica em *Selecione acima* / step 2, sem HTML *E2E Competência Teste* no DOM). **API OK:** viewer lê `releasedReports/2vojkw8f4YkpzhcA93Gn_N941qNBjse7ULIOJTbJy_E2E_Avaliado_07_12` (HTTP **200**, `revoked=false`, 1 competência). **Achado:** deep link `restoreReports=1&reportsStep=2` não materializa preview para viewer (possível corrida com `onAssessmentChange` / `filterContextGeneration`). Workaround UAT: **Projetos → Gerar relatório** (fluxo master já validado em E15). |
| E18 | i18n combo gráficos | **Corrigido** — `mat-label` duplicado `{{ '{{ \'Tipo de gráfico\' | translate }}' | translate }}` → `'Tipo de gráfico' \| translate` em `reports.component.html`. |
| E19 | Reenvio UI avaliado + `assessmentLinks` | **OK (fluxo)** — após **DELETE** do doc `assessmentLinks` do avaliado, master em Participantes (cliente **QA E2E 07-12**, projeto **E2E Projeto 07-12**, modelo **E2E Convite Avaliado 07-12**, formulário do projeto) → lista **Não enviado** até existir doc na collection. **Bloqueios:** projeto **Concluído** impede `resendLinks()` (`ensureCanMutateParticipants`); participante com resposta já gravada não pode ser reconvidado pelo checkbox (`completedAt`). **Achado:** sessão logada como **Admin Cliente 0212** (`QA Fake`) lista só um cliente — não é bug de filtro, é perfil errado. **`sendEmail` sozinho** atualiza `participants.assessmentLinks` mas **não** cria `assessmentLinks/{id}`; criação ocorre no **frontend** em `resendLinks()` após HTTP 200 (trecho ~1680–1722 em `participants.component.ts`). Novo doc validado: **`4kLfEDRkhF2F87mu7sTZ`** (`participantId=E5A4tYdocqIKHOcXprwZ`, `status=completed` pois avaliação já respondida). Automação do browser ficou longa em **Enviando...** (possível espera em `loadParticipants()` pós-envio); repetir confirmação visual do snackbar em UAT manual se necessário. **Link público (pós-doc `4kLfEDRkhF2F87mu7sTZ`):** `localhost:4200/assessment?token=…&participant=E5A4tYdocqIKHOcXprwZ&assessment=N941qNBjse7ULIOJTbJy` → **não** exibe *Link cancelado*; mostra *Esta avaliação já foi concluída* (resposta E12 já existente). |
| E20 | Smoke rotas **master** (Playwright) | **OK** — `scripts/tmp-master-routes-smoke.mjs`: 12 rotas (dashboard → emails-notifications) sem *Acesso negado*. |
| E21 | Regressão **PDF** E2E | **OK** — `e2e-project-pdf.mjs` reexecutado: **98 520** bytes, `generateReportPdf` HTTP 200, retorno `/projects`. |
| E22 | Isolamento **Admin 0212** (replay) | **OK** — `tmp-admin-client-smoke.mjs`: 4 projetos, sem QA E2E, `/reports` e `/competencies` negados. |
| E23 | Bloqueio projeto **Wacker** (0212) | **OK** — `tmp-admin-wacker-block.mjs`: `/projects/5mlKXUHWEHZEqjHsULnC/edit` redireciona para `/projects` (não abre edição). |
| E24 | **i18n** JSON paridade | **OK** — 2460 chaves em `pt-BR`, `en`, `es`, `de`, `fr` (script contagem local). |
| E25 | Login viewer (regressão auth) | **OK** — Firebase `signInWithPassword` para `e2e.viewer.0712@fake.eck.test` / `123@qwe`. Smoke Playwright: login com wait pós-login corrigido (`tmp-viewer-smoke.mjs`). |

**Nota (bloqueio original E4):** `project-detail.component.ts` exige `reportTemplateId` e `groupIds` não vazios; resolvido com grupo + template antes de salvar o projeto.

**E2E fechado** nesta rodada (07/12), com **E17 preview viewer** como única ressalva funcional de UI (dados publicados OK via API).

### §6.1 Pendências fora de dev

| Item | Status |
|------|--------|
| Hosting `eck360.web.app` + smoke produção | Não executado nesta sessão |
| Preview HTML viewer (E17) via deep link | Corrigir em `reports.component.ts` ou validar fluxo *Projetos → Gerar relatório* como viewer |
| Checkbox / snackbar *Enviar Links* (E19) | Confirmar manualmente snackbar após ajuste de performance em `loadParticipants()` |

---

## 7. Roteiro E2E de referência (repetir em UAT)

Roteiro usado em §6 (cliente **QA E2E 07-12**):

1. **Master:** cliente → formulário → competências → projeto (template + grupo + prazo no calendário).  
2. **Participantes:** avaliado + gestor; modelos de e-mail **por cliente**; **Enviar Links** na UI.  
3. **Público:** `/assessment?token=...` → responder (gestor + avaliado).  
4. **Master:** competências em `/competencies`; **PDF** via Projetos → Gerar relatório ou URL `exportAction=individualPdf`.  
5. **Admin Cliente** (0212): isolamento validado (E16). **Viewer** E2E: `e2e.viewer.0712@fake.eck.test` (E17).

Contas úteis:

| Perfil | Conta |
|--------|--------|
| Master | `admin@admin.com` / `123@qwe` |
| Admin Cliente 0212 | `qa.isolamento.0212@fake.eck.test` / `123@qwe` |
| Viewer E2E | `e2e.viewer.0712@fake.eck.test` / `123@qwe` |

---

## 8. Checklist rápido antes de produção

- [ ] `firebase deploy --only hosting`  
- [ ] Smoke em `eck360.web.app`: login, projetos, 1 export PDF  
- [ ] Admin Cliente 0212: 4 projetos, URL Wacker bloqueada  
- [ ] Alternar PT / EN / ES em login, dashboard e relatórios  
- [ ] (Opcional) incluir DE/FR no seletor ou remover arquivos não usados  

---

## 9. Artefatos alterados nesta QA

| Artefato | Mudança |
|----------|---------|
| `src/assets/i18n/de.json` | +12 chaves |
| `src/assets/i18n/fr.json` | +12 chaves |
| `scripts/audit-i18n-keys.js` | novo utilitário de auditoria |
| `scripts/e2e-project-pdf.mjs` | export PDF direto por `clientId`/`projectId` |
| `src/app/pages/reports/reports.component.ts` | viewer: skip `reports` salvos + `allSettled` no filtro cliente |
| `src/app/pages/reports/reports.component.html` | label i18n Tipo de gráfico |
| `scripts/tmp-viewer-smoke.mjs` / `tmp-e2e-create-viewer.mjs` | smoke viewer E2E |
| `scripts/tmp-master-routes-smoke.mjs` / `tmp-admin-wacker-block.mjs` | smoke master + Wacker |
| `docs/QA-REGRESSAO-COMPLETA-07-12-2026.md` | §6 E1–E25 |

---

## 10. Veredito

**Homologação de regressão (código + smoke + i18n + permissões):** **APROVADA COM RESSALVAS**

- Ressalva 1: **hosting** ainda não publicado nesta rodada.  
- Ressalva 2: **E2E completo** executado em dev (§6); repetir em UAT/hosting antes de release.  
- Ressalva 3: **de/fr** sincronizados mas não oferecidos na UI — alinhar produto (expor ou documentar como “futuro”).