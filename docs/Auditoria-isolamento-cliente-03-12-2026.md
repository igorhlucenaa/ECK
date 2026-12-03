# Auditoria — isolamento por cliente (Admin Cliente)

**Data:** 03/12/2026  
**Escopo:** regras Firestore + front + `syncUserAccess` + guards

---

## 1. Veredito resumido

| Camada | Status | Observação |
|--------|--------|------------|
| **Firestore rules (repo)** | ✅ Atualizado | `firestore.rules` + `firebase.json`; inclui `creditOrders`, `reportTemplates`, `competencies` |
| **Firestore rules (produção)** | ⚠️ **Não verificado neste ambiente** | É preciso `firebase deploy --only firestore:rules` e login na CLI |
| **Function `syncUserAccess`** | ✅ No código | Deploy pendente; sem ela + login, `userAccess/{uid}` falta e o admin_client perde acesso |
| **Guards (rotas)** | ⚠️ Parcial | `ProjectClientGuard` só em `/projects/:id/edit`; `project-detail` valida `clientId` no load |
| **Listagens front (críticas)** | ✅ Corrigidas nesta auditoria | Ver §3 |
| **Fluxo público `/assessment`** | ⚠️ Trade-off | `isPublic()` ainda permite leitura/escrita anônima em paths do participante (necessário ao formulário) |

---

## 2. Matriz de conformidade — Firestore (`firestore.rules`)

| Coleção | Regra admin_client | Query compatível (`where clientId`) |
|---------|-------------------|-------------------------------------|
| `projects` | `clientAllowed` + viewer `projectIds` | ✅ `where('clientId', 'in', …)` |
| `participants` | idem | ✅ |
| `assessments` | idem + `isGlobalTemplate` | ✅ |
| `assessments/*/results` | via `canReadAssessment` | ✅ get/list por assessment escopado |
| `assessmentLinks` | client/project | ✅ queries com filtro recomendadas |
| `reports` | `clientId` | ✅ |
| `reportTemplates` | `clientId` | ✅ |
| `competencyGroups` | `clientId` | ✅ |
| `competencies` | `clientId` | ✅ |
| `mailTemplates` | global ou `clientId` | ✅ |
| `clients` | só IDs permitidos (`get` por id) | ⚠️ `getDocs(collection)` negado para não-master |
| `users` | próprio e-mail + mesmo cliente | ✅ queries `client` / `clients` |
| `userGroups` | `clientId` ou membro | ✅ |
| `creditOrders` | `clientId` | ✅ |
| `creditTransactions` | `shareClientWithUser` | Depende de campo no doc |
| `userAccess` | só leitura do próprio uid | N/A (só Function grava) |

**Dependência obrigatória:** documento `userAccess/{auth.uid}` após `syncUserAccess` (login ou refresh com sessão).

---

## 3. Matriz de conformidade — Frontend

| Tela / serviço | Antes | Agora |
|----------------|-------|-------|
| `projects-list` | Escopado por role | ✅ |
| `participants` | Escopado; master no `else` | ✅ |
| `dashboard` `loadClientData` | Escopado | ✅ |
| `dashboard` `loadMasterData` | Só master | ✅ |
| `clients-list` | Só master lista tudo | ✅ |
| **`users`** | `getDocs` em clients/projects/grupos | ✅ **Corrigido** |
| **`reports` `loadAssessments`** | `getDocs` total | ✅ **Corrigido** |
| **`reports` `loadAllAvailableGroups`** | `competencyGroups` total | ✅ **Corrigido** |
| `reports` `carregarRelatoriosSalvos` | Legado só master | ✅ |
| **`assessment-list` `loadProjects`** | Total | ✅ **Corrigido** |
| **`competencies` `loadAssessments`** | Total | ✅ **Corrigido** |
| **`credit-orders`** | admin sem clientIds lia tudo | ✅ **Corrigido** |
| **`project-detail` mailTemplates** | Coleção inteira | ✅ **Query por `projectId`** |
| `project-detail` load projeto | Checa `clientId` admin_client | ✅ |
| `ProjectClientGuard` | Só `:id/edit` | ⚠️ Ver §4 |

**Pendências menores (não bloqueiam rules, mas ideal evoluir):**

- `users/create-user`, `edit-user`: ainda podem carregar `getDocs(projects|clients)` no master path — revisar se admin_client abre essas telas.
- `participants-modal`, `add-participant-modal`: verificar `getDocs(projects)` sem filtro em fluxos master.
- `reports` (~L10089): `getDocs(competencies)` sem filtro — rules bloqueiam listagem ampla para admin_client após deploy.
- `dashboard` tabela exploratória master (`loadTableData` ~L1370): só master.

---

## 4. Rotas e guards

| Rota | Proteção admin_client |
|------|------------------------|
| `/projects/:id/edit` | `ProjectClientGuard` + rules |
| `/projects/:id/users` | Só `AuthGuard` — confiar em rules + UI |
| `/projects/:clientId/templates` | `:id` = **cliente** (não projeto) — guard de projeto **não** se aplica; escopo por `userClientIds` nos componentes |
| `/assessment` | Pública (sem login) |

---

## 5. Riscos residuais conhecidos

1. **`isPublic()` amplo** em `projects`, `participants`, `assessments`, `clients` (get): participante anônimo precisa; evita scraping com tokens, não com rules atuais.
2. **`assessmentLinks` write` pública** — necessária para conclusão do link; mitigar no médio prazo com Cloud Function de submit.
3. **Rules / Function não deployados** — em produção o comportamento do Gabriel **permanece** até deploy na ordem: `functions:syncUserAccess` → `firestore:rules` → `hosting`.
4. **`syncUserAccess` falhou** — login segue, mas rules negam quase tudo; ver console `syncUserAccess indisponível`.

---

## 6. Checklist de teste (Gabriel)

- [ ] Login Admin Cliente 0212 → Network sem batches de `projects`/`participants` de outros `clientId`.
- [ ] `/projects/{id-outro}/edit` → snack + redirect ou `permission-denied`.
- [ ] Salvar projeto do próprio cliente → OK.
- [ ] Relatórios / Participantes / Pedidos de crédito → só dados do cliente.
- [ ] Link `/assessment?...` sem login → ainda responde.
- [ ] Master → visão global intacta.

---

## 7. Comandos de deploy

```bash
firebase deploy --only functions:syncUserAccess
firebase deploy --only firestore:rules
firebase deploy --only hosting
```