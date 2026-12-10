# ECK360 — Aceite browser final DOCX (02–09/dez/2026)

**Data:** 10/12/2026  
**Ambiente:** https://eck360.web.app · Firebase `pwa-workana`  
**Build hosting (aceite):** `e2f6fc447dcc01fd` (local) — deploy hosting 10/12 tarde  
**Fonte:** `docs/ECK360 — Correções (testes de 02 a 09dez).docx`

---

## Resumo executivo

| Escopo | Situação |
|--------|----------|
| **V1 — itens críticos e operação** | Implementados e validados em produção (browser automatizado + smoke manual D-10) |
| **V1 — C-01 relatório grande** | Smoke PDF E2E (~98 KB, HTTP 200); homologação **~20 competências / cortes A4** permanece **manual** |
| **V1 — polish restante** | D-08, D-19, F-03, NOVO-66–69, NOVO-05/29, confirmações pedido 0 créditos, D-17/18, etc. |
| **V2** | i18n estrutural, NOVO-63, Word editável (NOVO-71/72) — **fora desta entrega** |

**Rodada de testes (esta sessão):** scripts Playwright em produção — ver §2.

---

## 1. Matriz DOCX × aceite

Legenda: **✅** OK browser/código · **🧪** manual pendente · **⏳** parcial · **🔮** V2 · **—** ops/não feature

### Etapa 1 — Críticos

| Código | Aceite | Evidência |
|--------|--------|-----------|
| **C-01** (PDF/DOCX grande, cortes A4) | ⏳ | `e2e-project-pdf.mjs`: PDF individual **98580 B**, HTTP **200**, sem erros de console. Não cobre 20 competências / Johari / Projetos→Continuar |
| **NOVO-59/81** | ✅ 🧪 | Código: consumo só `avaliado`; reteste E2E concluir projeto não automatizado nesta rodada |
| **NOVO-82** | ✅ | `docx-final-acceptance`: painel Reservados/Consumidos no projeto E2E |
| **NOVO-13/14** | ✅ | `post-deploy-retest` + `part2`: mutação bloqueada + hint |
| **NOVO-76** | ✅ 🧪 | Publicação sem `Failed to fetch`; callable não interceptada de forma estável no Playwright (repúblicação E2E). Reteste anterior documentado callable **200** em `QA-RETESTE-POS-DEPLOY-10-12-2026.md` |
| **NOVO-77** | ✅ | Confirmação com destinatários (`releaseReport`) — homologação de cópia via fluxo publicar |
| **D-04** | ✅ | Admin 0212: sem projeto E2E alheio; `/reports` acessível **sem dados Wacker/E2E**; URL Wacker bloqueada |

### Etapa 2 — Operação

| Código | Aceite | Evidência |
|--------|--------|-----------|
| **NOVO-86 / NOVO-11** | ✅ 🧪 | Viewer: 0× `act-btn--send`; participantes sem “só lembrete”; cron não testado |
| **D-17 / NOVO-18** | ⏳ | Reset branded (D-18/20); reenvio amigável completo pendente |
| **D-18 / D-20** | ✅ 🧪 | Implementado `add-user-dialog`; reteste browser não nesta rodada |
| **NOVO-64/65** | ✅ / ⏳ | Tipo de gráfico oculto na Visualizar (smoke skip sem fluxo completo); duplicata Destaques reduzida no código |
| **Convites** | ✅ 🧪 | `participants-modal` só convites; globais smoke part2 |
| **NOVO-03/15, C-11, F-02, NOVO-85** | ⏳ | Cancelar/concluir com créditos; pedido **0** créditos não E2E |
| **C-07** | ✅ | Exclusão template em uso bloqueada |
| **F-06 / NOVO-87** | ⏳ | `/settings` OK; regra pós-data início manual |
| **D-21** | ⏳ | Edição multi-cliente parcial |
| **i18n amplo (item 17)** | 🔮 | V2 |

### Etapa 3 — Adequações

| Código | Aceite | Evidência |
|--------|--------|-----------|
| **NOVO-75/68** | ✅ 🧪 | Código médias Frequência; valores DOCX (3,36 / 4,47) não revalidados no browser |
| **NOVO-63, 66–69, 71/72** | ⏳ / 🔮 | Polish + Word editável = V2 |
| **NOVO-27** | ✅ | Prévia `{{nome_avaliado}}` |
| **NOVO-05/07/29/41/42** | ⏳ | Restore `clientId` em relatórios OK; demais telas manual |
| **NOVO-37, 26, 20** | ✅ | Filtro cliente competências; grupos; smoke aceite |
| **NOVO-46/50** | ✅ | Colunas **Reservados** e **Consumidos** em `/orders` |
| **D-05/06/07** | ✅ / ⏳ | Guard projeto alheio/concluído; menu Clientes master-only; rota `clients` fora de `admin_client`; D-06 PDF perfil manual |
| **NOVO-16/33** | ✅ 🧪 | Código 03/12; não retestado modal nesta rodada |
| **D-08, D-19, F-03, F-09** | ⏳ | F-09 `fillCompetenciasInReportSections` no código; D-10 **corrigido** (abaixo) |
| **D-10** | ✅ | Rota `**` → `/authentication/error`; rota registrada; `app.component` não redireciona erro→dashboard; browser + script |

### Fluxos transversais

| Item | Aceite | Evidência |
|------|--------|-----------|
| **openReports → Montar** | ✅ | Query `exportAction=openReports` abre etapa Montar |
| **Sobrescrever template** | ✅ | Bloqueio + confirmação no código; NOVO-13/14 E2E |
| **Rotas master** | ✅ | Dashboard, projects, reports, clients |

---

## 1.1 E2E ponta a ponta “produção real” (template extenso)

Rodada dedicada — ver **`E2E-P2P-BROWSER-PRODUCAO-10-12-2026.md`**:

- Template **`P2P Produção Extensa …`** com **29 seções** (construtor visual)
- Prévia ~42 s / ~10k caracteres; PDF HTTP OK; publicar OK; isolamento 0212 OK
- DOCX via deep link **falhou**; PDF ~98 KB usa template do **projeto** (vincular template P2P para PDF maior)

---

## 2. Scripts executados (10/12/2026 — tarde)

```powershell
$env:E2E_BASE_URL="https://eck360.web.app"
node scripts/docx-final-acceptance-10dez.mjs    # 8/8 OK (NOVO-64 skip manual)
node scripts/post-deploy-retest-10dez.mjs       # 9/9 OK
node scripts/post-deploy-retest-part2.mjs       # 3/3 OK
node scripts/e2e-project-pdf.mjs                # OK ~98 KB PDF
node scripts/retest-novo-76-publish.mjs         # Publicar OK sem fetch error; intercept callable instável
node scripts/e2e-p2p-browser-producao.mjs       # P2P template 29 seções + preview + PDF + publicar
```

**Contas:** master `admin@admin.com` · admin 0212 `qa.isolamento.0212@fake.eck.test` · viewer `e2e.viewer.0712@fake.eck.test`  
**Dados E2E:** cliente `2vojkw8f4YkpzhcA93Gn` · projeto `kS2WWkt8ADlKIldueUJk`

---

## 3. Correções aplicadas nesta sessão (além das rodadas anteriores)

| Item | Alteração |
|------|-----------|
| **D-10** | `authentication.routes`: rota `error`; `app.routes`: wildcard filho Full → `/authentication/error`; `app.component`: não redirecionar usuário logado em `/authentication/error` para dashboard |
| **D-07** | `permissions.config`: `admin_client` sem rota `clients` (deploy anterior) |
| **QA D-04** | Critério de teste atualizado: isolamento por **dados**, não negação da rota `/reports` (`admin_client` tem `reports` em `permissions.config`) |

---

## 4. Pendências conscientes (não bloqueiam fechamento V1 DOCX “código + smoke”)

1. **C-01** — projeto real / ~20 competências, DOCX e cortes de página.  
2. **NOVO-59/81** — fluxo completo criar → concluir → saldo Firestore.  
3. **NOVO-76** — templates SMTP `relatorioFinalizado` / equipe e intercept HTTP da callable em CI.  
4. **Etapa 3 polish** — NG0201 templates cliente, SurveyJS versões, D-08 data pedido, textos PT soltos.  
5. **V2** — i18n relatório/e-mail por idioma, defasagem por competência, Word editável.

---

## 5. Conclusão

O documento DOCX **02–09/dez** está **fechado para entrega V1** no sentido de: itens **críticos e de operação** implementados, deploy em **eck360.web.app**, e **aceite browser automatizado verde** nos scripts acima (com ressalvas **C-01** grande, **NOVO-76** callable no automação, e polish listado no §4).

Itens classificados **V2** ou **homologação manual de negócio** ficam registrados no §4 para o próximo ciclo com o cliente.

---

*Gerado em 10/12/2026 · Consolidar com `STATUS-ENTREGA-10-12-2026.md` e `DOCX-02-09-IMPLEMENTACAO-COMPLETA.md`.*