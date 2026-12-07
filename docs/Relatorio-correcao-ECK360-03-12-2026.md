# Relatório de Correção — ECK360

**Sistema:** Avaliação 360° (ECK360)  
**Data do relatório:** 03/12/2026  
**Versão de referência:** ajustes nov/2025 + complementos e segurança 03/12/2026  

---

## 1. Resumo executivo

Este documento consolida **problemas reportados**, **correções implementadas**, **testes realizados** e **status de publicação** em produção.

| Linha de trabalho | Situação em 03/12/2026 |
|-------------------|-------------------------|
| Relatórios, templates, cliente sem projeto ativo (Hydro), UX modal | **Homologado** em `localhost:4200` — front aguarda **deploy hosting** |
| Exportação PDF (acentos no nome do arquivo) | **Corrigido e publicado** (`generateReportPdf`) |
| **Isolamento por cliente (Admin Cliente)** — vazamento Wacker/outros | **Rules + Function publicadas**; **front homologado**; hosting pendente |
| Conta de teste QA (cenário Gabriel) | **Validada** com usuário fake Admin Cliente 0212 |

**Conclusão:** as correções estão **aptas para produção completa** após deploy do **hosting** e smoke final em `eck360.web.app` (Relatórios + 1 PDF + login Admin Cliente 0212).

---

## 2. Problemas originais e correções

### 2.1 Relatórios e biblioteca de templates

| # | Problema | Correção |
|---|----------|----------|
| R1 | Ao trocar cliente, permaneciam dados de avaliado de outro cliente | Limpeza do estado de “visualização individual” ao mudar o cliente |
| R2 | Template importado injetava pacote fixo de competências (“20 competências”) | Template guarda apenas estrutura; competências vêm do formulário e da aba Competências |
| R3 | Cliente/formulário sem projeto ativo (ex.: Hydro): erro em toast | Banner informativo; carrega competências do formulário sem misturar outro cliente |
| R4 | Aba Montar inacessível na biblioteca | Com cliente selecionado, fluxo **Templates do cliente** |
| R5 | Nome duplicado exibindo `(cliente: ID_FIRESTORE)` | Nome legível na listagem |
| R6 | Modal de template fechava após criar | Modal permanece aberto; lista atualiza |
| R7 | PDF individual: erro HTTP 500 (`Content-Disposition` com acentos) | Cabeçalho ASCII + `filename*=UTF-8` na Cloud Function |
| R8 | Modal Gerenciar templates confuso (muitos campos de nome) | Modos **Novo do editor** / **Templates salvos**; duplicar recolhível |
| R9 | Chip “template ativo” mostrava ID Firestore após salvar/duplicar | Chip e dropdown exibem nome digitado |

**Regras de uso pós-correção**

1. Biblioteca por cliente → **Relatórios** → **Templates do cliente**.  
2. Template fixo de ciclo → **Projetos → Editar projeto**.  
3. PDF/DOCX com projeto → exige template vinculado ao projeto.

### 2.2 Outras melhorias (nov/2025)

| Área | Correção |
|------|----------|
| Pedidos de crédito | Hint de validade; edição manual não é sobrescrita |
| Competências | Traduções PT/EN/ES |
| Lembretes | Aviso de escopo (projetos ativos) |
| Participantes | Envio inicial só com modelos convite/cadastro |

### 2.3 Segurança — isolamento Admin Cliente (03/12/2026)

**Problema (Gabriel / QA ECK360 – 0212):** usuário **Admin Cliente** visualizava no console ou na interface dados de **outros clientes** (ex.: Wacker); URL direta `/projects/{id}/edit` permitia abrir projeto alheio.

**Causa raiz:** consultas amplas no front (`getDocs` sem filtro) e ausência de regras Firestore por `clientId` / papel do usuário.

**Correções aplicadas**

| Camada | O quê |
|--------|--------|
| **Firestore** | `firestore.rules` — leitura/escrita em `projects`, `participants`, `assessments`, `results`, `reports`, `clients`, `mailTemplates`, `creditOrders`, `reportTemplates`, `competencies`, etc., atreladas a `userAccess/{uid}` |
| **Backend** | Callable **`syncUserAccess`** — após login/sessão grava `role`, `clients[]`, `projectIds[]` (viewer) |
| **Front** | Queries com `where('clientId', 'in', …)`; **`ProjectClientGuard`** em `/projects/:id/edit`; escopo em relatórios, participantes, usuários, competências, pedidos de crédito, templates de e-mail por projeto |
| **Sessão** | `auth.service`, `user-admin.service`, `app.component` — sincronização de acesso após autenticação |

**Fluxo público** `/assessment?...` **mantido** (participante sem login) — regras públicas necessárias ao formulário.

---

## 3. Testes realizados

### 3.1 Ambiente

| Item | Valor |
|------|--------|
| Front (homologação) | `http://localhost:4200` |
| Backend | Firebase `pwa-workana` (functions e rules em produção onde indicado) |
| Master QA | `admin@admin.com` / `123@qwe` |

### 3.2 Relatórios e templates (03/12)

| ID | Cenário | Resultado |
|----|---------|-----------|
| T1 | Hydro — formulário sem projeto ativo | **Aprovado** |
| T2 | Troca ECK → Hydro — sem “fantasma” de avaliado | **Aprovado** |
| T3 | Leroy — aba Montar / Templates do cliente | **Aprovado** |
| T4–T5 | Gerenciar templates — duplicar com nome customizado | **Aprovado** |
| T6 | Exportar PDF individual (acentos) | **Aprovado** (function em produção) |
| T7–T8 | Trocar template / navegação Relatórios | **Aprovado** |
| T-UX1–6 | UX modal Gerenciar templates | **Aprovado** |
| Extra | Chip template ativo após duplicar | **Aprovado** |

### 3.3 Isolamento por cliente — browser (pós-deploy rules)

| ID | Cenário | Conta | Resultado |
|----|---------|-------|-----------|
| I1 | Master após novas rules | `admin@admin.com` | **PASS** |
| I2 | Master vê Wacker + QA 0212 | master | **PASS** |
| I3 | Admin cliente sem projetos na conta | `qa.admin.rev61@admin.com` | **PASS** — 0 projetos; sem Wacker |
| I4 | URL Wacker com admin outro cliente | rev61 → `/projects/5mlKXUHWEHZEqjHsULnC/edit` | **PASS** — redireciona para `/projects` |
| I5 | Conta Gabriel (opaz) | `opaz.samara+admin@gmail.com` | **Não testado** — senha Auth desconhecida |
| I6 | Admin Cliente **só 0212** (conta fake) | `qa.isolamento.0212@fake.eck.test` | **PASS** — **4 projetos** QA 0212; **sem** Wacker |
| I7 | URL Wacker com fake 0212 | fake → projeto `5mlKXUHWEHZEqjHsULnC` | **PASS** — redireciona; sem vazamento na UI |

**Referência Wacker (outro cliente):** projeto `5mlKXUHWEHZEqjHsULnC` — *Wacker teste dezembro*.

**Conta fake para QA (replicar Gabriel)**

| Campo | Valor |
|-------|--------|
| E-mail | `qa.isolamento.0212@fake.eck.test` |
| Senha | `123@qwe` |
| Papel / Cliente | Admin Cliente — **QA ECK360 – 0212** |
| Projetos visíveis | Pendente, Cancelamento, Diagnóstico, Avaliado (4) |

Master: **Usuários** → ⋮ → **Definir senha de acesso** (não usar o botão `key`, que envia e-mail).

---

## 4. Deploy e produção

| Componente | Comando / artefato | Status 03/12/2026 |
|------------|-------------------|-------------------|
| PDF | `firebase deploy --only functions:generateReportPdf` | **Publicado** |
| Isolamento | `firebase deploy --only "functions:syncUserAccess,firestore:rules"` | **Publicado** |
| Interface Angular | `firebase deploy --only hosting` | **Pendente** (`eck360.web.app`) |

Até o **hosting**, usuários em produção podem continuar com **interface antiga**; **PDF** e **rules/function de acesso** já valem no backend publicado.

```bash
# Já executado (isolamento)
firebase deploy --only "functions:syncUserAccess,firestore:rules"

# Pendente para UI completa
firebase deploy --only hosting
```

---

## 5. Checklist para o cliente validar

### Relatórios

- [ ] Hydro (ou cliente sem projeto): banner, sem toast de erro, sem avaliado de outro cliente.  
- [ ] Templates do cliente: criar, duplicar, trocar — sem pacote fixo de competências indevido.  
- [ ] Gerenciar templates: chip mostra **nome**, não ID.  
- [ ] Exportar PDF com acento no nome — sem erro 500.

### Segurança (Admin Cliente 0212)

- [ ] Login → **Projetos**: apenas projetos do cliente (esperado ~4 para 0212, não 7 globais).  
- [ ] Abrir `/projects/5mlKXUHWEHZEqjHsULnC/edit` → bloqueio e volta à lista.  
- [ ] DevTools → sem leituras óbvias de outros `clientId` (opcional).  
- [ ] Formulário público de avaliação continua funcionando.

### Conta real Gabriel (se aplicável)

- [ ] Master define senha de `opaz.samara+admin@gmail.com` e repete checklist acima.

---

## 6. Veredito

| Escopo | Veredito |
|--------|----------|
| Relatórios (nov/2025 + 03/12) | **Aprovado** em homologação local |
| PDF com acentos | **Aprovado** em produção |
| Isolamento Admin Cliente (rules + sync + front) | **Aprovado** em homologação; rules/function **em produção** |
| **Go-live site completo** | **Sim**, após **hosting** + smoke em produção |

---

## 7. Referências internas

| Documento | Conteúdo |
|-----------|----------|
| `Entrega-correcoes-e-testes-cliente-03-12-2026.md` | Entrega detalhada + mesma matriz de testes |
| `QA-isolamento-browser-03-12-2026.md` | QA isolamento passo a passo |
| `Auditoria-isolamento-cliente-03-12-2026.md` | Matriz técnica rules × front |
| `Correcoes-aplicadas-nov-2025.md` | Detalhamento técnico nov/2025 |
