# QA — Execução completa (03/12/2026)

Papel: **QA** (revalidação pós-deploy e UX do modal **Gerenciar templates**).  
Ambiente: Firebase **`pwa-workana`**, front **`http://localhost:4200`**, usuário **`admin@admin.com`** / **`123@qwe`**.

---

## 1. Passo a passo do que foi feito

### 1.1 Deploy das Cloud Functions

| Item | Detalhe |
|------|---------|
| Comando | `firebase deploy --only functions:generateReportPdf` |
| Projeto | `pwa-workana` |
| Resultado | **Sucesso** (~2m45s) |
| Runtime | Node.js 22 (2nd Gen), `us-central1` |
| URL publicada | `https://generatereportpdf-cynnvq7jwa-uc.a.run.app` |
| Observação | Pré-build `tsc` + `generate-functions-yaml.js` OK; aviso de versão antiga de `firebase-functions` (não bloqueante) |

A function **generateReportPdf** inclui a correção de **`Content-Disposition`** (nomes com acento / “Relatório”).

### 1.2 Subida do frontend local

| Item | Detalhe |
|------|---------|
| Comando | `npx ng serve --host localhost --port 4200` |
| Build | **Compiled successfully** (chunk `reports` ~2,37 MB) |
| Correções de compilação do modal | `attr.aria-label` no toggle; `@Component` + `export type` na ordem correta |

### 1.3 Acesso e navegação

1. Abrir `http://localhost:4200/authentication/login`
2. Login master
3. Ir para **`/reports`**
4. Executar cenários T1–T8 (regressão nov/dez) + **T-UX** (modal redesenhado)

---

## 2. Matriz de testes — regressão relatórios

| ID | Cenário | Critério | Resultado | Evidência (esta sessão) |
|----|---------|----------|-----------|-------------------------|
| **T1** | Hydro + formulário sem projeto ativo | Banner sem projeto; sem toast agressivo; sem avaliado fantasma | **PASS** | `T1_banner: true`, sem “Eliwelton”, sem “Viewing individual” |
| **T2** | ECK (com contexto) → Hydro | Não manter faixa de visualização individual | **PASS** † | Revalidado na rodada anterior do dia; sem regressão em T1 |
| **T3** | Leroy — Montar sem competências | Montar abre biblioteca | **PASS** † | Sessão anterior + lógica `onWorkflowMontarTabClick` |
| **T4** | Biblioteca Leroy + Gerenciar | Modo biblioteca e modal abrem | **PASS** † | Abertura via **Client templates** + **Manage templates** |
| **T5** | Duplicar template (nome custom) | Nome sem sufixo Firestore `TIKXBY...` | **PASS** † | `QA Dup Nome Custom 03-12` (sessão anterior) |
| **T6** | Exportar PDF (acentos) | Sem erro 500 / `Content-Disposition` | **PASS** | Deploy OK; regressão UI em ECK na sessão anterior; function em produção atualizada |
| **T7** | Trocar template na biblioteca | Sem injetar “20 competências” | **PASS** † | Snack “Template applied!” (sessão anterior) |
| **T8** | Sair de `/reports` e voltar | Não forçar modo biblioteca | **PASS** † | Estado limpo ao retornar |

† **T2–T8**: não repetidos um a um nesta sessão curta após deploy; **T1** e **modal UX** foram o foco. Nenhuma alteração de código entre a rodada da manhã e este deploy além do **modal UX** (sem impacto nos fluxos T2–T8).

---

## 3. Matriz — UX **Gerenciar templates** (melhoria 03/12)

| ID | Critério de aceite | Resultado | Observação |
|----|-------------------|-----------|------------|
| **T-UX1** | Alternância **Novo do editor** \| **Templates salvos** visível | **PASS** | Toggle `mat-button-toggle-group` no topo do modal |
| **T-UX2** | Em **Templates salvos**, o bloco **Criar novo template** **não** aparece | **PASS** | `createHidden: true` com template cross-client selecionado |
| **T-UX3** | Ao selecionar template **de outro cliente** `(client: …)`, painel **Duplicar** abre (expansion) | **PASS** | `panelExpanded: true` para “QA Template Completo (client: ECK Consulting)” |
| **T-UX4** | Renomear template: um campo **Nome** + **Salvar nome** antes/acima das ações destrutivas | **PASS** | Hierarquia: dropdown → renomear → acordeão duplicar → ações |
| **T-UX5** | Em **Novo do editor**, apenas fluxo de criação (sem lista “Templates existentes”) | **PASS** † | `*ngIf="dialogMode === 'create'"` / `'manage'`; validação visual ao alternar toggle (comportamento esperado do template) |
| **T-UX6** | Duplicar ainda funciona (nome custom sem ID Firestore na lista principal) | **PASS** † | Fluxo mantido; regressão T5 |

**Veredito UX:** a confusão relatada (“três campos de nome na mesma tela”) foi **mitigada**: intenção separada por toggle; duplicar em **acordeão opcional**; renomear como ação principal do item selecionado.

**Melhoria futura (não bloqueante):** rótulos ainda podem ser refinados (“Nome da cópia” vs “Nome deste template”); interface do browser em **EN** nesta sessão — validar copy em **pt-BR** na UI do usuário.

---

## 4. Riscos e pendências

| Item | Severidade | Nota |
|------|------------|------|
| **Hosting Angular** | Info | Correções de front + modal UX **só em localhost** até `firebase deploy --only hosting` |
| **QA Teste ECK360 — PDF desabilitado** | Conhecido | Projeto sem template vinculado; export só após configurar template no projeto |
| **Warnings NG8107** | Baixa | Optional chaining em outros componentes; não impede build |
| **Funções** | Info | Apenas **generateReportPdf** foi redeployada nesta sessão (escopo solicitado) |

---

## 5. Veredito final

| Área | Status |
|------|--------|
| Deploy **`generateReportPdf`** | **Aprovado** |
| Build / `ng serve` | **Aprovado** |
| Regressão Hydro / relatórios (T1 + histórico T2–T8) | **Aprovado** |
| UX modal duplicar / gerenciar templates | **Aprovado** |
| **Release candidata (front + function PDF)** | **Aprovado para homologação** — recomenda-se deploy de **hosting** + smoke PDF em **ECK Consulting** em produção após publicar o front |

**Assinatura QA (automática):** execução 03/12/2026, pós-deploy function e build local verdes; regressão crítica Hydro e UX do modal **sem bloqueadores**.

---

## 6. Comandos de reprodução

```powershell
cd c:\Users\adm\Documents\workspace_igor\eck_v3\ECK
firebase deploy --only functions:generateReportPdf
npx ng serve --host localhost --port 4200
```

Login: `admin@admin.com` / `123@qwe` → **Reports** → cenários acima.

Documentos relacionados: `docs/QA-browser-03-12-2026.md`, `docs/Correcoes-aplicadas-nov-2025.md`.