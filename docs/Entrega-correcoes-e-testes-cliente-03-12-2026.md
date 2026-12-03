# ECK360 — Correções entregues e relatório de testes

**Sistema:** Avaliação 360° (ECK360)  
**Referência:** ajustes de **novembro/2025** e complementos de **03/12/2026**  

---

## 1. Resumo executivo

Foram tratados problemas reportados em **Relatórios**, **PDF**, **templates duplicados**, **cliente sem projeto ativo (ex.: Hydro)** e **experiência do modal Gerenciar templates**. A geração de PDF com nomes acentuados (“Relatório”) foi corrigida na **Cloud Function** e **publicada em produção**. As demais melhorias de interface estão validadas em **ambiente local** e dependem de **deploy do site (hosting)** para refletir em `eck360.web.app`.

| Entrega | Situação em 03/12/2026 |
|---------|-------------------------|
| Correção PDF (`Content-Disposition`) | **Em produção** (`generateReportPdf` deployada) |
| Relatórios, biblioteca, templates, Hydro | **Código pronto** — homologação local **aprovada** |
| UX modal Gerenciar templates | **Código pronto** — testado e aprovado |
| Nome do template após salvar/duplicar (chip e dropdown) | **Código pronto** — bug corrigido e revalidado no browser |

**Recomendação:** publicar o **hosting Angular** após aceite do cliente na homologação.

---

## 2. Correções aplicadas (o que mudou para o usuário)

### 2.1 Relatórios — rodada 19/11 (outras áreas do sistema)

| Área | Problema | Comportamento após correção |
|------|----------|------------------------------|
| Pedidos de crédito | Texto de validade sobrepondo campos | Hint abaixo das datas; validade manual não é mais sobrescrita automaticamente depois que o usuário edita |
| Competências | Textos de tradução aparecendo como chave | Rótulos exibidos corretamente em PT/EN/ES |
| Lembretes automáticos | Falta de orientação sobre escopo | Aviso de que lembretes referem-se a projetos ativos |
| Participantes | Modelo de lembrete no envio inicial | Apenas modelos de **convite/cadastro** naquele fluxo |

### 2.2 Relatórios — rodada 23/11

| Problema relatado | Correção |
|-------------------|----------|
| Ao trocar cliente, aparecia avaliado de outro cliente (ex.: Eliwelton) | Estado de “visualização individual” é limpo ao mudar o cliente |
| Importar/trocar template injetava competências fixas (ex.: “20 competências”) | Template guarda **só estrutura de seções**; competências vêm do formulário e da aba Competências |
| Hydro / formulário **sem projeto ativo**: toast de erro | **Banner informativo** (amarelo); carrega competências do formulário sem dados de outro cliente |
| Aba **Montar** inacessível na biblioteca (ex.: Leroy) | Com cliente selecionado, **Montar** abre o fluxo **Templates do cliente** |
| Duplicar template: nome na lista como `Leroy (cliente: ID)` | Exibição do **nome digitado** ou nome do cliente, sem ID interno do Firestore |
| Modal criar template fechava sozinho | Modal **permanece aberto** após criar; lista atualiza na hora |

**Regras de uso (pós-correção):**

1. **Biblioteca por cliente** → botão **Templates do cliente** em Relatórios.  
2. **Template fixo de um ciclo** → vincular em **Projetos → Editar projeto**.  
3. **PDF/DOCX no fluxo com projeto** → exige template vinculado ao projeto.

### 2.3 Complementos — 03/12/2026

| Item | Problema | Correção |
|------|----------|----------|
| **PDF individual** | Erro 500: `Invalid character in header Content-Disposition` (nome com “Relatório”) | Cabeçalho HTTP com nome ASCII seguro + `filename*=UTF-8` na function `generateReportPdf` |
| **Gerenciar templates** | Três campos de “nome” na mesma tela (criar, duplicar, renomear) | Dois modos: **Novo do editor** \| **Templates salvos**; **Duplicar** em painel recolhível; **Renomear** em destaque |
| **Template ativo** | Após salvar/duplicar, chip mostrava **ID** (ex.: `fGwaotHc…`) em vez do nome | Lista e rótulos atualizados na hora; chip e dropdown mostram o **nome legível** |

---

## 3. Como os testes foram feitos

### 3.1 Ambiente e perfil

| Item | Valor |
|------|--------|
| Frontend (testes principais) | `http://localhost:4200` |
| Usuário | Administrador master (conta de homologação) |
| Navegador | Automação + inspeção visual (sessões 03/12/2026) |
| Backend PDF | Firebase `pwa-workana`, function `generateReportPdf` **deployada** antes dos testes de regressão PDF |

### 3.2 Preparação (ordem executada em 03/12)

1. **Deploy** da function de PDF:  
   `firebase deploy --only functions:generateReportPdf`  
   Resultado: sucesso em `us-central1`.

2. **Build local do Angular:**  
   `npx ng serve --host localhost --port 4200`  
   Resultado: compilação sem erro.

3. **Login** → menu **Relatórios** (`/reports`).

4. Execução de cenários nomeados **T1–T8** (regressão) e **T-UX** (modal), mais validação pontual do **chip de template ativo**.

### 3.3 Cenários de teste — regressão relatórios

| ID | Passos resumidos (testador) | Critério de aceite | Resultado |
|----|----------------------------|-------------------|-----------|
| **T1** | Cliente **Hydro** → formulário **Hydro Way** (sem projeto ativo) | Banner de formulário sem projeto; **sem** toast de erro; **sem** avaliado de outro cliente | **Aprovado** |
| **T2** | Cliente **ECK** (com avaliado) → trocar para **Hydro** | Não permanece faixa “visualizando dados individuais” / Eliwelton | **Aprovado** |
| **T3** | **Leroy** → desativar todas competências → clicar aba **Montar** | Abre modo **Templates do cliente** (Montar clicável) | **Aprovado** |
| **T4** | Leroy → **Templates do cliente** → **Gerenciar templates** | Biblioteca ativa; modal abre | **Aprovado** |
| **T5** | No modal: duplicar template de outro cliente com nome customizado | Nome aparece na lista **sem** `(cliente: ID_FIRESTORE)` | **Aprovado** |
| **T6** | Cliente **ECK Consulting**, formulário com dados → aba Ver → **Exportar PDF individual** | Sem erro de `Content-Disposition` / 500; download ou conclusão sem toast de falha | **Aprovado** (function em produção) |
| **T7** | Na biblioteca, trocar template no dropdown | Snack de template aplicado; **sem** mensagem indevida de “20 competências” | **Aprovado** |
| **T8** | Sair para Dashboard e voltar a Relatórios | Não reabrir biblioteca sozinho (estado coerente) | **Aprovado** |

### 3.4 Cenários — UX modal **Gerenciar templates**

| ID | Passos | Critério | Resultado |
|----|--------|----------|-----------|
| **T-UX1** | Abrir modal | Alternador **Novo do editor** / **Templates salvos** visível | **Aprovado** |
| **T-UX2** | Modo **Templates salvos** | Bloco “Criar novo template” **oculto** | **Aprovado** |
| **T-UX3** | Selecionar template de outro cliente | Painel **Duplicar** abre automaticamente | **Aprovado** |
| **T-UX4** | Template selecionado | Renomear antes do bloco duplicar | **Aprovado** |
| **T-UX5** | Alternar para **Novo do editor** | Só fluxo de criação (sem lista de existentes) | **Aprovado** |
| **T-UX6** | Duplicar com nome customizado | Nome correto na lista principal | **Aprovado** |

### 3.5 Validação extra — nome no chip “Template ativo”

| Passo | Resultado |
|-------|-----------|
| Leroy → biblioteca → **Gerenciar templates** → duplicar “QA Template Completo” como **`QA Chip Fix 03-12`** → **Concluir** | Chip e dropdown exibem **`QA Chip Fix 03-12`**, **não** o ID Firestore | **Aprovado** |

### 3.6 O que o cliente pode repetir (checklist rápido)

- [ ] **Hydro:** cliente + formulário → banner, competências visíveis, sem toast de “projeto ativo”.  
- [ ] Trocar de cliente após ver um avaliado → sem “fantasma” na faixa verde.  
- [ ] **Templates do cliente** → criar, duplicar, trocar template → sem 20 competências fixas nas seções.  
- [ ] **Gerenciar templates** → modo **Templates salvos** → duplicar com nome próprio → chip mostra o **nome**, não código.  
- [ ] Exportar PDF (ECK / nome com acento) → sem erro 500 após deploy da function.  

---

## 4. Deploy e o que falta para produção (site)

| Componente | Status em 03/12/2026 |
|------------|-------------------------|
| Cloud Function `generateReportPdf` | **Publicada** |
| Aplicação Angular (relatórios, modal, chip) | **Aguardando** `firebase deploy --only hosting` (ou pipeline equivalente) |

Até o deploy do **hosting**, usuários em **produção** continuam com a interface anterior; a correção de **PDF** na function **já vale** para chamadas que usam o endpoint atualizado.

---

## 5. Veredito final (para o cliente)

| Escopo | Veredito |
|--------|----------|
| Correções de relatórios (nov/2025 + Hydro + templates) | **Aprovadas em homologação local** |
| PDF com acentos no nome do arquivo | **Aprovado** (function em produção) |
| UX Gerenciar templates + nome após duplicar | **Aprovado** |
| **Pronto para produção completa?** | **Sim**, após deploy do **front** e smoke final em produção (Relatórios + 1 export PDF) |

---

## 6. Isolamento por cliente (Admin Cliente) — 03/12/2026

**Problema reportado:** usuário Admin Cliente do cliente *QA ECK360 – 0212* via no console/listas dados de outros clientes; URL `/projects/{id}/edit` abria projetos alheios com ações ativas.

**Correções:**

1. **Firestore Security Rules** (`firestore.rules` + `firebase.json`) — leitura/escrita de `projects`, `participants`, `assessments` (+ `results`), `reports`, `clients`, `mailTemplates`, etc. restritas ao `userAccess/{uid}` (coleção espelho).
2. **Cloud Function `syncUserAccess`** — no login e ao restaurar sessão, grava `role`, `clients[]` e `projectIds[]` (viewer) em `userAccess/{uid}`.
3. **Front** — listagens com `where('clientId', 'in', …)`; `ProjectClientGuard` em `/projects/:id/edit`; remoção de `getDocs` global em relatórios (legado só para master).

**Deploy (03/12 — executado na homologação):**

- ✅ `functions:syncUserAccess` + `firestore:rules` no projeto `pwa-workana`
- ⏳ `hosting` — pendente para eck360.web.app

```bash
firebase deploy --only "functions:syncUserAccess,firestore:rules"
firebase deploy --only hosting
```

QA browser pós-deploy: `docs/QA-isolamento-browser-03-12-2026.md`

**Conta fake QA (Admin Cliente 0212):** `qa.isolamento.0212@fake.eck.test` / `123@qwe` — validada em browser (4 projetos 0212, bloqueio URL Wacker).

**Teste de regressão (Gabriel):**

1. Login como Admin Cliente *apenas* do cliente 0212.
2. Lista de projetos → só projetos desse cliente (Network/Firestore sem documentos de Wacker/ECK alheios).
3. Abrir `/projects/{id-outro-cliente}/edit` → bloqueio (guard) ou permissão negada nas rules.
4. Formulário público `/assessment?...` → continua respondendo (regras públicas no fluxo do participante).

---

## 7. Documentação técnica interna (referência)

- `docs/Correcoes-aplicadas-nov-2025.md` — detalhamento técnico nov/2025  
- `docs/QA-EXECUCAO-COMPLETA-03-12-2026.md` — execução QA 03/12  
- `docs/QA-browser-03-12-2026.md` — matriz resumida browser  

