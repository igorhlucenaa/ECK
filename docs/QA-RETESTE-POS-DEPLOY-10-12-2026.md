# QA — Reteste pós-deploy (10/12/2026)

**Deploy:** `firebase deploy --only "hosting,functions:notifyReportReleasedCallable"` · projeto `pwa-workana`  
**URL:** https://eck360.web.app  
**Build hosting:** `ng build --configuration=production` (hash `87973cbd6adaa667` — rodada 10/12 tarde)  
**Function nova:** `notifyReportReleasedCallable` (us-central1)

---

## Resumo

| Resultado | Qtd |
|-----------|-----|
| **OK** | 21+ checks automáticos |
| **Pendente / manual** | 4 itens (créditos E2E, PDF grande, cadastro usuário, lembrete cron) — ver `STATUS-ENTREGA-10-12-2026.md` |

---

## Etapa 1 — Críticos

| Código | Item | Reteste | Resultado |
|--------|------|---------|-----------|
| **D-04** | Isolamento Admin Cliente 0212 | Playwright `post-deploy-retest-10dez.mjs` + `tmp-admin-wacker-block.mjs` | **OK** — sem projetos E2E alheios; `/reports` bloqueado; URL Wacker `/edit` redireciona para `/projects` |
| **NOVO-13/14** | Template outro cliente | `post-deploy-retest-part2.mjs` (10/12 tarde) | **OK** — Leroy → Gerenciar templates → `Cópia de ECK Consulting (cliente: ECK Consulting)` → Salvar nome / Sobrescrever / Excluir **desabilitados** + hint `.rtm-dialog__foreign-hint` visível. *Nota:* usar `page.evaluate(click)` no botão `.rp-template-active__manage` (clique Playwright puro não abre o dialog por overlay). |
| **NOVO-59/81** | Créditos na conclusão | — | **Não retestado** nesta sessão (exige ciclo projeto novo) |
| **NOVO-76** | E-mail relatório publicado | `scripts/retest-novo-76-publish.mjs` | **OK** — projeto E2E 07-12: publicar na aba Visualizar; callable `notifyReportReleasedCallable` HTTP **200**, sem `Failed to fetch`. Function: SMTP ausente/template inválido vira `errors[]` (não 500). |
| **C-01** | PDF/DOCX grande / A4 | — | **Não retestado** (Feedback Eliwelton) |

---

## Etapa 2 — Operação

| Código | Item | Reteste | Resultado |
|--------|------|---------|-----------|
| **NOVO-11** | Viewer sem disparo convites | Playwright | **OK** — `button.act-btn--send` = 0 com `e2e.viewer.0712@fake.eck.test` |
| **NOVO-86** | Lembrete só pós-convite | — | **Não retestado** (cron + cenário Pendente) |
| **D-18/D-20** | Cadastro usuário Admin Cliente | — | **Não retestado** (evitar criar conta em prod sem pedido) |
| **D-05** | Editar projeto concluído | Proxy via guard Wacker | **OK** guard alheio; concluído+URL direta: checklist manual |

---

## Smoke geral pós-deploy

| Script | Base | Resultado |
|--------|------|-----------|
| `tmp-master-routes-smoke.mjs` | eck360.web.app | **OK** — 12 rotas |
| `tmp-admin-wacker-block.mjs` | eck360.web.app | **OK** |
| `post-deploy-retest-10dez.mjs` | eck360.web.app | D-04, NOVO-11 OK; NOVO-13/14 corrigido no script (clique nativo) |
| `post-deploy-retest-part2.mjs` | eck360.web.app | **OK** — NOVO-13/14, NOVO-11 globais, rota `/settings` |

---

## Código adicional (10/12 — sem reteste automático ainda)

- **C-01 (parcial):** `prewarmPreviewCache()` assíncrono + yields na exportação; loop de resultados em `onAssessmentChange` cede a UI a cada 4 docs quando ≥12 resultados (hash `62bd1b5117f0eecd`).
- **NOVO-03/15 (parcial):** confirmação antes de **publicar** relatório; concluir/cancelar projeto com textos de **créditos** dinâmicos.
- **NOVO-27 (parcial):** prévia de questionário e **Testar formulário** substituem `{{nome_avaliado}}` por nome de exemplo.
- **D-21 (parcial):** edição de usuário carrega todos os `clients[]` e sincroniza campo `client` ao salvar.

---

## Checklist manual recomendado (Gabriel)

1. ~~**NOVO-13/14:**~~ Validado em produção (Playwright 10/12).  
2. ~~**NOVO-76:**~~ Validado (`retest-novo-76-publish.mjs`). Validar e-mail real se templates/SMTP configurados.  
3. **NOVO-59/81:** 1 avaliado + N avaliadores → concluir → saldo −1 só pelo avaliado.  
4. **C-01:** Feedback Eliwelton → PDF/DOCX (tempo e download).  
5. **Participantes:** globais no combo + confirmação “X e-mails enviados”.  
6. **Clientes → Adicionar usuário:** sem troca de sessão; e-mail de primeiro acesso.

---

## Comandos usados

```powershell
cd ECK
npx ng build --configuration=production
firebase deploy --only "hosting,functions:notifyReportReleasedCallable" --project pwa-workana
$env:E2E_BASE_URL="https://eck360.web.app"
node scripts/post-deploy-retest-10dez.mjs
node scripts/tmp-master-routes-smoke.mjs
node scripts/tmp-admin-wacker-block.mjs
```