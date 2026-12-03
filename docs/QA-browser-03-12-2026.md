# QA no browser — 03/12/2026

Ambiente: `http://localhost:4200`, master `admin@admin.com` / `123@qwe`, Firebase `pwa-workana`.  
Executado em 03/12/2026 (~14h–15h BRT).

| ID | Cenário | Critério | Resultado | Notas |
|----|---------|----------|-----------|-------|
| T1 | Hydro — cliente + formulário sem projeto | Banner amarelo; **sem** toast erro; **sem** Eliwelton | **PASS** | Banner `rp-no-project-banner` / fluxo sem projeto; sem snack de erro; sem faixa de avaliado individual |
| T2 | ECK → Hydro | Sem faixa “Visualizando dados individuais” | **PASS** | Após ECK (Eliwelton) → Hydro: `eliwelton: false`, `visualizing: false` |
| T3 | Leroy — Montar sem competências | Aba Montar **clicável** (Modelos do cliente); abre biblioteca | **PASS** | `Disable all` → clique Montar: `montarWasDisabled: false`, modo biblioteca ativo |
| T4 | Leroy — Templates do cliente | Banner biblioteca; Montar ativo; Gerenciar templates | **PASS** | “Template library mode”; aba Build = “Template library”; modal Gerenciar abre |
| T5 | Leroy — duplicar template | Nome digitado no dropdown **sem** `(cliente: ID firestore)` | **PASS** | `QA Dup Nome Custom 03-12` no seletor do diálogo e no combobox principal do editor |
| T6 | QA — exportar PDF | Sem erro `Content-Disposition`; download OK | **PASS** | UI: ECK Consulting + formulário modelo → Export individual PDF clicável, **sem** snack 500/`Content-Disposition`. Smoke function: POST com nome “Relatório…” → HTTP 200 (sessão anterior) |
| T7 | Biblioteca — trocar template | Sem “20 competência(s)” indevido | **PASS** | Leroy → Leroy / QA Dup: snack “Template applied!”; sem menção a 20 competências |
| T8 | Sessão biblioteca (opcional) | Concluir → sair → voltar | **PASS**† | Saída de `/reports` (dashboard) e retorno: **não** reabre biblioteca (comportamento esperado); estado limpo |

### Observações

- **QA Teste ECK360:** export PDF permanece **desabilitado** até template no projeto (“Template not configured in project”); preview com “Relatório Feedback 360°” carrega — teste de regressão PDF feito em **ECK Consulting** (nome com acento no título do relatório).
- Template de lixo opcional: `QA Browser Test Leroy`; criado na sessão: `QA Dup Nome Custom 03-12`.
- Interface em **EN** no browser; textos de snack mistos PT/EN conforme i18n existente.
- Correções de front (UX Montar, nome template) válidas **apenas em localhost** até deploy do Angular.

† T8 valida persistência **não** manter modo biblioteca após navegação — alinhado a UX de sessão nova na página.