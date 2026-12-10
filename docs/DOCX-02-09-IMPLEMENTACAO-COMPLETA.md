# ECK360 — Implementação vs DOCX (02–09/dez/2026)

**Fonte:** `docs/ECK360 — Correções (testes de 02 a 09dez).docx` · texto em `_extract-02-09dez.txt`  
**Build local (rodada atual):** `ng build --configuration=production` · hash **`e2f6fc447dcc01fd`** (deploy hosting 10/12)  
**Aceite browser:** `docs/DOCX-BROWSER-ACEITE-FINAL-10-12-2026.md`  
**Legenda:** ✅ implementado (código) · 🧪 precisa reteste em prod · ⏳ parcial · ❌ aberto / V2

---

## Etapa 1 — Críticos

| Item | Status | Notas |
|------|--------|-------|
| **C-01** PDF/Word trava + cortes A4 | ⏳ | `prewarmPreviewCache`, yields em `onAssessmentChange`; falta validar ~20 competências, Johari/Destaques/Frequência, fluxo Projetos→Continuar |
| **NOVO-59/81** Créditos na conclusão | ✅ 🧪 | `ProjectService.concludeProject` + reserva só `type === 'avaliado'` |
| **NOVO-82** Painel créditos do projeto | ✅ | Card Reservados/Consumidos em `project-detail` |
| **NOVO-13/14** Template cross-client | ✅ 🧪 | `assertTemplateOwnedByActiveClient`, modal `scope === 'client'` |
| **NOVO-76** E-mail relatório finalizado | ✅ 🧪 | Callable + tratamento SMTP |
| **NOVO-77** Destinatários antes de publicar | ✅ | Confirmação lista avaliado + equipe (`loadProjectUsersForReleasePreview`) |
| **D-04** Isolamento | ✅ 🧪 | Guards + retestes automatizados |

---

## Etapa 2 — Antes do primeiro cliente

| Item | Status | Notas |
|------|--------|-------|
| **NOVO-86 / NOVO-11** Lembrete pós-convite | ✅ 🧪 | `PARTICIPANT_DISPATCH_EMAIL_TYPES`, deliveryStatus |
| **D-17 / NOVO-18** Primeiro acesso | ⏳ | Reset branded (D-18/20); reenvio amigável completo pendente |
| **D-18 / D-20** Cadastro Admin Cliente | ✅ 🧪 | Auth secundário + reset |
| **NOVO-64/65** Gráfico + Destaques | ✅ | Tipo de gráfico oculto na Visualizar; intros Destaques condicionais |
| **Convites (38/49/53…)** | ✅ | `participants-modal` só convites (sem lembrete no combo) |
| **NOVO-03/15, C-11, F-02, NOVO-85** Confirmações | ⏳ | Cancelar projeto com nome + créditos; pedido 0 créditos etc. |
| **C-07** Excluir template em uso | ✅ | **Bloqueio** (não “excluir mesmo assim”) |
| **F-06 / NOVO-87** Lembretes | ⏳ | `enabled: false`; regra pós-data início a validar |
| **D-21** Usuário dois clientes | ⏳ | `edit-user` sync `clients[]` |

---

## Etapa 3 — Adequações

| Item | Status | Notas |
|------|--------|-------|
| **NOVO-75 / NOVO-68** Média sem auto + “—” | ✅ | `getMediaSemAutoavaliacao` colspan único; médias por grupo com “—” sem respondentes |
| **NOVO-63, 66–69, 71/72** Defasagem / polish | ⏳ | 69 texto vazio; 68/75 médias; 71 prewarm gap; Word editável = V2 |
| **NOVO-27** `{{nome_avaliado}}` | ✅ | Prévia + assessment-preview |
| **NOVO-05/07/29…** Persistência cliente | ⏳ | Snackbar sessão restaurada com cliente/formulário |
| **NOVO-37, 26, 20** Filtro por cliente | ✅ | Competências: `fetchAssessmentsForClientScope`; grupos: `loadUsers(clientId)` para master |
| **NOVO-46/50** Créditos pedidos | ✅ | Coluna **Reservados**; **Consumidos** no lugar de Utilizados |
| **D-06** PDF admin_client | ⏳ | `canExportPdf` já inclui admin_client — retestar bloqueio real |
| **D-07** Menu Clientes | ✅ | Sidebar só `admin_master` |
| **D-05** Projeto concluído URL | ✅ | `ProjectClientGuard` |
| **D-10** | ✅ 🧪 | Página 404 em `/authentication/error` (+ wildcard + auth redirect) |
| **D-08, D-19, F-03, F-09, NOVO-16/33…** | ⏳ | Polish; F-09 preenchimento competências em código; ver aceite final §4 |
| **Sobrescrever template** | ✅ | Confirmação antes de `atualizarTemplateNoFirebase`; `clientId` não alterado no merge |
| **i18n estrutural (item 17)** | ❌ | V2 |

---

## Arquivos tocados nesta rodada (10/12 tarde)

- `reports.component.ts` / `.html` — NOVO-64/65/75/77, C-07, sobrescrever
- `sidebar-data.ts` (vertical + horizontal) — D-07
- `competencies.component.ts` — NOVO-26/37
- `create-user-group.component.ts` — NOVO-20
- `participants.component.html` — NOVO-82 (rótulos)
- `credit-orders.*` — NOVO-46/50
- `src/assets/i18n/*` — chaves novas

---

## Próximos passos

1. `firebase deploy --only hosting --project pwa-workana`  
2. Retestes: `post-deploy-retest-10dez.mjs`, `retest-novo-76-publish.mjs`, caso **C-01** manual  
3. Fechar **C-01** completo e polish Etapa 3 restante  

*Atualizado em 10/12/2026.*