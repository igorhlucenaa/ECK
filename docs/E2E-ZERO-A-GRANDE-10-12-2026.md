# E2E do zero → relatório grande (10/12/2026)

**Ambiente:** https://eck360.web.app (pós-deploy informado)  
**Ferramenta:** Chromium / Playwright (browser real, automatizado)

---

## O que foi feito

### 1. Fluxo “do zero” (script novo)

**`scripts/e2e-zero-grande-completo.mjs`**

| Passo | Status |
|--------|--------|
| Login master | OK |
| **Novo cliente** “Zero Grande P2P …” | OK — **`ErQB8gi05Qbr2BWo4ZMU`** (run 18:23 UTC) |
| Pedido de créditos + aprovação | Parcial — `mat-option` do cliente instável em corridas seguintes |
| Duplicar formulário QA Template Completo | Script pronto; depende do passo cliente |
| Biblioteca competências → cliente | Script pronto |
| Grupo de usuários + projeto + participantes | Script pronto |
| Relatório montar + PDF/DOCX | Encadeado ao projeto novo **ou** fallback **Feedback Eliwelton** |

**Retomar a partir do cliente criado:**

```powershell
$env:E2E_BASE_URL="https://eck360.web.app"
$env:E2E_CLIENT_ID="ErQB8gi05Qbr2BWo4ZMU"
# Ajustar script para pular criação de cliente quando E2E_CLIENT_ID estiver definido
node scripts/e2e-zero-grande-completo.mjs
```

### 2. Relatório grande com dados reais (Eliwelton)

**`scripts/e2e-eliw-relatorio-grande.mjs`**

- Localiza projeto **Feedback Eliwelton** (20 competências, 4 respondentes — caso DOCX C-01).
- Monta **24+ seções** no construtor visual.
- **Prévia:** screenshot gerada — `docs/e2e-eliw-grande-screenshots/preview.png`
- **PDF:** execução ficou **>16 min** aguardando `generateReportPdf` (alinhado ao travamento C-01); processo interrompido manualmente após timeout operacional.

### 3. Rodada P2P anterior (template 29 seções)

Ver `docs/E2E-P2P-BROWSER-PRODUCAO-10-12-2026.md` — template extenso + PDF ~98 KB no projeto E2E pequeno.

---

## Limitações honestas

1. **Projeto novo do zero** sem Admin SDK: preencher dezenas de respostas de survey no browser é possível, mas o script ainda não concluiu participantes + links + 114 perguntas automatizadas.
2. **Créditos:** cadastro de cliente **não** inclui mais campo “créditos” no modal — é obrigatório **pedido aprovado** em `/orders`.
3. **Relatório “grande” de verdade** hoje = **Feedback Eliwelton** + template QA Template Completo; o PDF grande pode **travar** antes da Cloud Function (item **C-01** do DOCX).
4. Para automação estável: `GOOGLE_APPLICATION_CREDENTIALS` + seed Firestore (participantes + `assessments/.../results`) — ver comentário em `scripts/seed-qa-revisao-users.mjs`.

---

## Evidências

| Artefato | Caminho |
|----------|---------|
| Screenshots Eliwelton | `docs/e2e-eliw-grande-screenshots/` |
| Screenshots P2P 29 seções | `docs/e2e-p2p-screenshots/` |
| Cliente QA criado | Firestore `clients/ErQB8gi05Qbr2BWo4ZMU` |

---

## Próximo passo recomendado

1. Definir `E2E_ELIW_PROJECT_ID` (id do Feedback Eliwelton) e rerodar PDF com timeout 15 min monitorando rede.
2. Ou completar seed Admin + script zero sem depender de Eliwelton.
3. Corrigir **C-01** (montagem no browser antes do POST `generateReportPdf`) para o PDF Eliwelton concluir.