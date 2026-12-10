# E2E ponta a ponta no browser — produção (10/12/2026)

**Ambiente escolhido:** https://eck360.web.app (Firebase e Cloud Functions reais — melhor simulação de produção que `localhost`).  
**Motor:** Chromium via Playwright (navegador real; `headless` salvo `CI=1`).  
**Script:** `scripts/e2e-p2p-browser-producao.mjs`  
**Evidências visuais:** `docs/e2e-p2p-screenshots/` · JSON: `docs/e2e-p2p-result.json`

---

## Roteiro executado

| # | Etapa | Resultado |
|---|--------|-----------|
| 1 | Login master | OK (~4–6 s) |
| 2 | Relatórios — projeto E2E 07-12, competências ativas | OK |
| 3 | **Montar** — construtor visual: **29 seções** (cliques em componentes, ~11–12 s) | OK |
| 4 | Textos longos em blocos de texto (lorem ×8 por área) | OK |
| 5 | **Novo template** salvo: `P2P Produção Extensa 2026-12-10T18-12-38` | OK |
| 6 | Salvar no toolbar do construtor visual | OK |
| 7 | **Visualizar** — prévia carregada (~**42 s**), corpo ≈ **10 333** caracteres | OK |
| 8 | **PDF** (`exportAction=individualPdf`) | OK — **98 587 bytes** (~14 s) |
| 9 | **DOCX** (`exportAction=docx` via URL) | **FAIL** — resposta ~66 bytes (export não concluiu) |
| 10 | **Publicar** relatório | OK — sem `Failed to fetch` |
| 11 | **Isolamento** admin 0212 — sem projeto E2E alheio | OK |

**Última execução:** 10/12/2026 ~15:12 (horário local).

---

## Observações importantes (produção real)

1. **Template extenso (29 seções)** foi criado e a prévia refletiu volume alto (~42 s para montar preview).  
2. O **PDF por deep link** recarrega o wizard e usa o **template vinculado ao projeto** (`reportTemplateId`); por isso o tamanho (~98 KB) ficou próximo ao smoke anterior (projeto E2E pequeno), mesmo com template novo na biblioteca. Para PDF “gordo” ponta a ponta, o próximo passo é **vincular o template P2P ao projeto** e repetir exportação.  
3. **Console:** `NG0201` (2×) durante o fluxo — alinhado ao **F-03** do DOCX. Outros erros em 0212 (`insufficient permissions` em tema/contagem) são esperados no smoke de isolamento.  
4. **DOCX:** falhou no atalho por query; recomenda-se retestar export Word **na aba Visualizar** com sessão já montada (sem `goto` limpo).

---

## Screenshots (ordem do fluxo)

- `01-login-dashboard.png` … `09-admin-0212-projetos.png`  
- Destaques: `05-montar-secoes-extensas.png`, `07-visualizar-preview.png`, `08c-publicar.png`

---

## Como repetir

```powershell
cd ECK
$env:E2E_BASE_URL="https://eck360.web.app"
# Opcional: janela visível — $env:CI="" 
node scripts/e2e-p2p-browser-producao.mjs
```

---

## Browser Cursor (validação manual)

Sessão no browser integrado: login master já ativo; navegação para  
`/reports?...&reportsStep=1` no cliente/projeto E2E (mesma URL do script).

---

*Complementa `DOCX-BROWSER-ACEITE-FINAL-10-12-2026.md`.*