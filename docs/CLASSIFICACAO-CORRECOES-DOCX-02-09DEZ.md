# ECK360 — Classificação do DOCX «Correções (testes 02 a 09/dez)»

**Fonte:** `docs/ECK360 — Correções (testes de 02 a 09dez).docx` (texto em `docs/_extract-02-09dez.txt`)  
**Cruzamento:** `Correcoes-aplicadas-nov-2025.md`, `Entrega-correcoes-e-testes-cliente-03-12-2026.md`, `QA-REGRESSAO-COMPLETA-07-12-2026.md`, código em `src/` e `functions/`  
**Legenda:**

| Tag | Significado |
|-----|-------------|
| **✅ Já feito** | Pedido atendido em rodada anterior **ou** reteste E2E 07/12 — **não reimplementar** sem novo pedido explícito |
| **🐛 Bug V1** | Defeito ou gap de segurança/dados — corrigir nesta versão |
| **🔮 V2** | Nova capacidade, escopo amplo ou produto futuro (`docs/ECK-V2-FEATURES-LISTA.md`) |

---

## Etapa 1 — Críticos

| # | Código | Assunto | Classificação | Observação |
|---|--------|---------|---------------|------------|
| 1 | C-01, C-15/16/17 | PDF/DOCX travam (relatório grande); PDF corta A4 | **🐛 Bug V1** (parcial **✅**) | **✅** Nome com acento no download (`Content-Disposition` / `generateReportPdf`, 03/12, produção). **✅** PDF pequeno E2E 07/12 (~98 KB). **🐛** Travamento browser 20 competências / sem chamada servidor; **🐛** corte Johari/Destaques/Frequência; fluxo Projetos → Continuar ainda abre Relatórios e trava. |
| 2 | NOVO-59/81, NOVO-82 | Créditos na conclusão; painel do projeto | **🐛 Bug V1** | `ProjectService.concludeProject` consome por `creditReserved` em avaliados (`participants.component` só reserva em `type === 'avaliado'`). Cliente retestou consumo a mais em **07/12** — tratar como aberto até reteste na publicação. NOVO-82 (rótulos/consumidos vs reservados) ligado ao item 3 Etapa 3. |
| 3 | NOVO-13/14, 06/25/32 | Template de outro cliente editável no Gerenciar | **🐛 Bug V1** (UX **✅**) | **✅** Modal 03/12 (modos criar/gerenciar, painel Duplicar abre se `(cliente: …)`, chip com nome não ID). **🐛** Salvar nome / Sobrescrever / Excluir **ainda ativos** sem bloqueio server-side — reproduzido no DOCX 07/12. |
| 4 | NOVO-76, NOVO-77 | E-mail «Relatório Finalizado» | **🐛 Bug V1** (+ UX) | Function `notifyReportReleased` existe (`cors: true`). Frontend: `Failed to fetch` em 03 e 07/12 — **🐛** corrigir até reteste (deploy/CORS/auth/URL). NOVO-77 (confirmação + lista destinatários) pode ficar como melhoria V1 mínima após envio funcionar. |
| 5 | D-04 | Isolamento entre clientes | **✅ Já feito** (+ **🐛** menor) | **✅** Rules, `syncUserAccess`, `ProjectClientGuard`, queries por cliente (03/12); E16/E22/E23 e `tmp-admin-wacker-block` 07/12. **🐛** 2× «insufficient permissions» no console (tema/contagem) — validar rules sem bloquear leitura legítima. |

---

## Etapa 2 — Antes do 1º cliente

| # | Código | Assunto | Classificação | Observação |
|---|--------|---------|---------------|------------|
| 6 | NOVO-86 | Lembrete antes do convite | **🐛 Bug V1** | Cron usa `assessmentLinks` + `isReminderDue` sem exigir convite/disparo inicial claro; UI permite modelo lembrete em «Não enviado». Nov/2025 só filtrou lembrete na **Configuração de envio** da listagem principal. |
| 7 | D-17, NOVO-18 | E-mail primeiro acesso / link curto | **🐛 Bug V1** | Fluxo Firebase reset em vez de boas-vindas; sem reenvio amigável — não tratado nas rodadas 03/12 ou 07/12. |
| 8 | D-20, D-18 | Admin Cliente cria usuário | **🐛 Bug V1** | Troca de sessão, perfil incompleto, `where(undefined)` — crítico Etapa 2. |
| 10 | NOVO-64/65 | Relatório na tela / Word | **Misto** | **✅** Chave `{{ 'Tipo de gráfico' \| translate }}` (E18 / 09/12 reteste cliente). **🐛** Seletor de tipo de gráfico **dentro** do relatório; títulos/textos duplicados em Destaques. |
| 11 | NOVO-38/49, 53–56, E-02 | Convites / Participantes | **Misto** | **✅** Listagem normal: só `PARTICIPANT_DISPATCH_EMAIL_TYPES` (nov/2025). **🐛** Modelos **globais** não entram em `loadMailTemplates` (só `where('clientId', '==', filterClient)`). **🐛** Modo «Disparar convites» (`isEmailSendingMode`) lista **todos** os tipos. **🐛** Pré-seleção, confirmação de quantidade, bloqueio viewer — abertos. Sessão 07/12 documentou `sendEmail` vs `assessmentLinks` / UI «Enviar links». |
| 12 | NOVO-03/15, C-11, F-02, NOVO-85 | Confirmações críticas | **🐛 Bug V1** | Pedido 0 adquiridos, cancelar projeto sem contexto, publicar sem destinatários — não homologados como resolvidos. |
| 14 | C-07 | Excluir template em uso | **🐛 Bug V1** | Sem guard de projetos/publicações vinculadas. |
| 15 | F-06, NOVO-87 | Lembretes (desativar / projetos concluídos) | **🐛 Bug V1** (parcial **✅**) | **✅** Banner «só projetos ativos» (nov/2025). **🐛** Desativar após data início; lista com concluídos. |
| 16 | D-21 | Usuário com 2 clientes na edição Master | **🐛 Bug V1** | Lista vs formulário inconsistente. |
| 17 | i18n EN/ES (amplo) | Cobertura + idioma respondente | **🔮 V2** (+ **🐛** pontual) | **✅** 12 chaves `de`/`fr` + paridade 2460 (07/12); EN/ES no seletor. **🔮** Relatório completo traduzido, idioma por participante, e-mails por idioma, glossário nativo. **🐛** Misturas PT/EN ainda válidas como bugs de cobertura onde há chave mas não uso. |

---

## Etapa 3 — Adequações

| Área | Código | Classificação | Observação |
|------|--------|---------------|------------|
| Frequência — média geral | NOVO-75 | **🐛 Bug V1** | Regra de cálculo definida no DOCX; não homologada. |
| Defasagem por competência | NOVO-63 | **🔮 V2** | Nova dimensão de análise. |
| Cores / vírgula / grupos vazios / texto vazio | NOVO-66–69 | **Misto** | NOVO-67/68 **🐛**; NOVO-69 polish **🐛**; NOVO-66 pode ser V1 polish. |
| Word editável + Defasagem no Word | NOVO-71/72 | **🔮 V2** (+ **🐛** export) | Word editável = produto v2; ausência de seção = **🐛** export. |
| Prévia «Testar questionário» | NOVO-27 | **🐛 Bug V1** | Placeholder `{{nome_avaliado}}`. |
| Telas cliente errado / restaurar sessão | NOVO-05/07/29/41/42 | **Misto** | **✅** `restoreReportsWizardFromQuery` aplica `clientId` primeiro (sessão 07/12). **🐛** Lembretes / Adicionar participante / mensagem de restore pouco clara. |
| Seletores sem filtro cliente | NOVO-37, 26, 20 | **🐛 Bug V1** | Templates projeto, formulário competências, grupo usuários. |
| Nomenclatura créditos / coluna reservados | NOVO-46/50 | **🐛 Bug V1** | Alinhado a NOVO-82. |
| Permissões admin_client | D-05, D-06, D-07 | **🐛 Bug V1** | PDF vs perfil; menu Clientes; editar concluído por URL. |
| Template selecionado ao fechar modal | NOVO-16/33 | **✅ Já feito** | 03/12: `selectedTemplateId` ao **Concluir**; cliente ainda não retestou em produção. |
| D-08, D-10, D-19, F-03, F-09, textos PT, NG0201 | vários | **🐛 Bug V1** (polish) | Inclui «Carregando dados…» vs `reports.export.generatingPdf` (chave existe; wiring PT pode faltar). |
| Limpeza dados de teste | — | **Ops** | Não é feature; tarefa de base/Firestore. |

---

## Itens atendidos em rodadas anteriores (não refazer)

Consolidado para evitar trabalho duplicado:

### Novembro/2025 (`Correcoes-aplicadas-nov-2025.md`)

- Pedidos de crédito: hint validade + não sobrescrever validade manual (**D-08** parcial).
- Competências: rótulos i18n na tela.
- Lembretes: banner projetos ativos (**item 15** parcial).
- Participantes (tela lista): só convite/cadastro, não lembrete (**item 11** parcial).

### 03/12/2026 (`Entrega-correcoes-e-testes-cliente-03-12-2026.md`)

- PDF: header acentos (**item 1** parcial).
- Relatórios: avaliado fantasma ao trocar cliente; template sem «20 competências»; Hydro banner; biblioteca/Montar; modal Gerenciar UX; chip nome pós-duplicar.
- Isolamento Admin Cliente (base do **D-04**).

### 07/12/2026 (`QA-REGRESSAO-COMPLETA-07-12-2026.md` + sessão E2E)

- **`Tipo de gráfico` traduzido** (**NOVO-64** parcial).
- **Viewer:** `carregarRelatoriosSalvos` / `releasedReports` (API OK; deep link preview ainda falha — **🐛** E17).
- i18n `de`/`fr` sincronizados (não expostos no header).
- Smokes: master routes, admin_client block Wacker, PDF script pequeno.

### Sessão de código recente (checklist P1–P8 — homologação local)

Melhorias já implementadas no repositório alinhadas ao DOCX (reteste produção pendente):

| Tema DOCX | Entrega recente |
|-----------|-----------------|
| NOVO-13/14 UX | P2 — escopo templates + modal (sem bloqueio Salvar/Excluir) |
| C-01 fluxo projeto concluído | P3 — PDF direto / modal enxuto |
| Item 15 / lembretes | P4 — filtro tipo Lembrete + labels |
| Templates e-mail globais (visão master) | P5 — badges escopo em `mail-templates` |
| Convite no projeto | P6 — template de convite no editar projeto |
| Projetos (ações/lista) | P7 — refresh pós-delete |
| NOVO-05/29 restore relatórios | `restoreReportsWizardFromQuery` + `clientId` primeiro |
| NOVO-27 / e-mail reset | P1/P8 — cópia formulário + segurança reset |

---

## Resumo executivo

| Classificação | Quantidade (itens/agrupamentos DOCX) | Prioridade sugerida |
|---------------|--------------------------------------|---------------------|
| **✅ Já feito** (não refazer) | Isolamento core, PDF acentos, relatórios nov/23/11, modal/chip templates, filtro convite na lista, `Tipo de gráfico`, restore `clientId`, melhorias P1–P8 locais | Só **reteste** em `eck360.web.app` após deploy hosting |
| **🐛 Bug V1** | Etapa 1 itens 1–4 (exceto partes ✅); quase toda Etapa 2; maioria Etapa 3 | Ordem: **1 → 3 → 2 → 4 → 8 → 11 → 6** |
| **🔮 V2** | i18n estrutural + idioma respondente (item 17); Word editável; Defasagem por competência (NOVO-63); itens em `ECK-V2-FEATURES-LISTA.md` | Roadmap v2 |

---

## Deploy

Várias correções **✅** existem só em **código local** ou function pontual. Até `firebase deploy --only hosting`, o cliente continuará vendo comportamento antigo em vários itens **mesmo com código corrigido no repo**.