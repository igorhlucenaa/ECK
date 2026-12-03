# QA browser — isolamento por cliente (pós-deploy)

**Data:** 03/12/2026  
**Ambiente:** `http://localhost:4200` → Firebase **`pwa-workana`** (rules + function em produção)  
**Deploy executado:** `functions:syncUserAccess` + `firestore:rules` ✅

---

## Deploy

```
firebase deploy --only "functions:syncUserAccess,firestore:rules"
```

- Function `syncUserAccess(us-central1)` criada com sucesso.
- Rules publicadas (avisos de compilação: função `assessmentClientId` não usada — cosmético).

---

## Testes browser

| # | Cenário | Conta | Resultado |
|---|---------|-------|-----------|
| T1 | Login + dashboard master após rules | `admin@admin.com` / `123@qwe` | **PASS** — dashboard global carrega |
| T2 | Master vê projetos Wacker + QA 0212 | master | **PASS** — lista inclui *Wacker teste dezembro* e *QA ECK360 – 0212* |
| T3 | Admin cliente lista projetos | `qa.admin.rev61@admin.com` / `123@qwe` | **PASS** — **0 projetos** na UI; **sem** Wacker/0212 no texto da página |
| T4 | URL direta projeto outro cliente | admin cliente → `/projects/5mlKXUHWEHZEqjHsULnC/edit` (Wacker) | **PASS** — redireciona para `/projects` (guard + rules) |
| T5 | Login conta Gabriel (QA Admin) | `opaz.samara+admin@gmail.com` / `123@qwe` | **NÃO EXECUTADO** — credencial Auth inválida com `123@qwe` (permanece na tela de login) |
| T6 | Admin cliente **QA 0212** (conta fake) | `qa.isolamento.0212@fake.eck.test` / `123@qwe` | **PASS** — **4 projetos**, todos cliente **QA ECK360 – 0212**; texto da página **sem** Wacker |
| T7 | URL direta Wacker (fake 0212) | fake → `/projects/5mlKXUHWEHZEqjHsULnC/edit` | **PASS** — redireciona para `/projects`; conteúdo sem Wacker |

**ID referência (Wacker):** `5mlKXUHWEHZEqjHsULnC` — obtido via master → *Edit project*.

### Conta fake (criada para QA — cenário Gabriel)

| Campo | Valor |
|-------|--------|
| Nome | QA Fake Isolamento 0212 |
| E-mail | `qa.isolamento.0212@fake.eck.test` |
| Papel | Admin Cliente |
| Cliente | QA ECK360 – 0212 |
| Senha | `123@qwe` (master → menu **more_horiz** → **Definir senha de acesso** — **não** o botão `key`, que envia e-mail) |

Projetos visíveis para esta conta: *360 – Pendente QA – 0212*, *Cancelamento*, *Diagnóstico*, *Avaliado* (4 de 4).

---

## Para Gabriel repetir o teste

1. Master → **Usuários** → `opaz.samara+admin@gmail.com` → **Definir senha de acesso** (`123@qwe` ou senha acordada).
2. Login Admin Cliente **QA ECK360 – 0212**.
3. **Projetos:** só clientes 0212 (esperado ~4, não 7).
4. Abrir `/projects/5mlKXUHWEHZEqjHsULnC/edit` → bloqueio + volta à lista.
5. DevTools → Network → Firestore: sem leituras de `projects`/`participants` de outros `clientId`.

---

## Observações

- `ng serve` em `localhost:4200` — callable `syncUserAccess` aponta para **produção** (`useFunctionsEmulator: false`).
- Hosting do front em **eck360.web.app** ainda não foi atualizado nesta rodada (só rules + function).