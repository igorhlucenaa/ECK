# Análise de testes — 19/11/2025 — Respostas e correções

Documento complementar ao material *Analise 19.11* (prints e áudio). Itens corrigidos no código estão indicados; demais são orientações de produto/uso.

---

## Correções aplicadas no sistema

| Item | Problema | O que foi feito |
|------|-----------|-----------------|
| Novo pedido de crédito | Texto de sugestão da validade sobrepondo campos | Hint movido para fora do campo, em linha dedicada abaixo das datas |
| Novo pedido de crédito | Validade voltava para ~1 ano ao salvar/clicar | Sugestão automática só enquanto o usuário não alterar manualmente a data de validade |
| Competências | Labels exibindo `{{ '...' \| translate }}` | Corrigidos os `mat-label` no modal de grupo e no formulário de competência |
| Lembretes automáticos | Falta de aviso sobre projetos ativos | Faixa informativa no topo da tela |
| Participantes → envio | Possível escolher modelo de lembrete antes do convite | Lista de modelos restrita a convite/cadastro; lembrete fica em Configurações |

---

## 1. Dashboard — coluna **Tipo** (Alertas Operacionais)

Hoje o painel gera alertas automaticamente com **três valores** na coluna Tipo (chaves i18n em `pt-BR.json`):

| Nível (filtro) | Tipo (`category`) | Quando aparece |
|----------------|-------------------|----------------|
| Crítico | **Prazo Vencido** | Projeto ativo/em andamento com prazo já passado e ainda há participantes sem concluir a avaliação |
| Atenção | **Prazo Próximo** | Projeto ativo com prazo entre hoje e 7 dias e taxa de resposta &lt; 100% |
| Aviso | **Sem Créditos** | Cliente com saldo de créditos = 0 (independente de projeto) |

**Descrição** costuma ser o nome do projeto (prazo) ou mensagem de créditos esgotados (cliente).

Quando um mesmo cliente aparece com “Prazo Próximo” e outro com “Sem Créditos”, são **dois alertas distintos** (projeto vs. financeiro). A coluna Tipo indica a regra; a coluna Cliente + Descrição indicam o contexto.

**Possível evolução (não implementada):** incluir na descrição o prazo em dias ou o nome do projeto também no alerta de créditos, para leitura mais rápida na mesma tela.

---

## 2. Participantes — Configuração de envio vs. lembrete

**Pergunta:** Dá para enviar lembrete antes do disparo do convite?

**Resposta:**

- Esta tela é o fluxo de **disparo inicial** (convite ou cadastro). O envio registra o link de avaliação e, se houver lembretes automáticos configurados no projeto, agenda o próximo lembrete — mas **não** substitui o convite.
- **Lembretes** (modelos tipo Lembrete — Avaliado/Avaliador) devem ser usados em **Configurações → Lembretes automáticos** ou pelos disparos automáticos agendados **depois** que o participante já recebeu convite (status “Enviado”).
- **Ajuste feito:** o seletor “Modelo de E-mail” em Participantes não lista mais modelos só de lembrete, evitando ordem invertida na prática.

Fluxo recomendado:

1. Configurar projeto + participantes  
2. Em Participantes: escolher modelo de **convite** e enviar  
3. Opcional: ativar lembretes automáticos no projeto  
4. Lembretes manuais em massa (se existir fluxo específico) só após convite enviado  

---

## 3. Lembretes automáticos — projetos ativos

**Pedido:** Aviso de que lembretes só podem ser criados para projetos ativos.

**Resposta:** O sistema só lista projetos com status **Ativo** ou **Em andamento** (e equivalentes legados). Se o cliente não tiver nenhum, a mensagem “Nenhum projeto ativo” / “Este cliente não possui projetos ativos” é esperada. Foi adicionado um aviso fixo no topo explicando isso antes da seleção.

Para configurar lembretes: ativar ou manter um projeto em andamento; concluídos/cancelados não entram na lista.

---

## 4. Pedidos de crédito — validade e layout

**Layout:** O texto longo da sugestão de validade não fica mais dentro do campo ao lado da data (evita sobreposição com “Notas”).

**Datas:** Ao escolher início, o sistema ainda **sugere** início + 1 ano. Se o usuário alterar a validade (ex.: 2028 ou menos de um mês), esse valor é **mantido** ao criar o pedido. Na aprovação, continua valendo a data gravada no pedido (não há imposição fixa de 12 meses na interface de novo pedido).

---

## 5. Competências — textos em colchetes

Era bug de template: rótulos tinham uma expressão `translate` dentro de outra. Corrigido nos pontos reportados (grupo novo, avaliação vinculada, nome, descrição, questões vinculadas).

---

## 6. Relatórios — templates (dúvida do áudio / Gabriel)

Transcrição resumida: dificuldade na **primeira criação** vs. **edição** via **Gerenciar template**, ao **aplicar** ou **sobrescrever**, e entender se surge um “novo nome”; dúvida sobre a melhor forma de selecionar template após criar o projeto.

### Conceitos

| Ação | Onde | Efeito |
|------|------|--------|
| **Template ativo** (dropdown no relatório) | Aba de montagem do relatório | Escolhe qual estrutura (seções) carregar no **editor atual** |
| **Aplicar / Reaplicar template** | Botão ao lado do dropdown | Copia a `configuracao` do template Firestore para o relatório em edição; preenche competências da avaliação atual; pode **substituir** alterações não salvas (há confirmação) |
| **Nome do relatório** | Campo de nome | Ao aplicar template, o nome do template pode ser copiado para esse campo — **não** cria um novo documento sozinho |
| **Gerenciar templates** (modal) | Menu do relatório | Opera sobre a coleção `reportTemplates` (criar, duplicar, renomear, excluir) |

### Gerenciar templates — opções importantes

1. **Criar novo** — salva um template **vazio** com o nome informado (estrutura você monta no editor e depois usa “Atualizar/sobrescrever com editor”).
2. **Duplicar** — copia um template existente para **novo ID e nome** (útil para variantes por cliente).
3. **Renomear** — altera só o `nome` no Firestore; o ID não muda.
4. **Usar no editor** — fecha o modal e seleciona esse template no dropdown; em seguida use **Aplicar** se quiser carregar a estrutura.
5. **Sobrescrever com editor** — grava no template selecionado a estrutura **atual** do editor (substitui o conteúdo daquele template, não cria nome novo automaticamente).
6. **Excluir** — remove o template do Firestore.

### Por que “não aparecia um novo nome”?

- **Aplicar** não cria template novo: só carrega um existente no editor.
- **Sobrescrever** atualiza o template **já selecionado** no modal.
- Para um **nome novo**, use **Criar novo** ou **Duplicar** e defina o nome explicitamente.

### Fluxo recomendado após criar o projeto

1. Abrir **Relatórios** com cliente, formulário e (se houver) competências carregadas.  
2. Se o projeto trouxer template padrão, o sistema pode aplicar automaticamente (quando configurado no projeto).  
3. Para mudar de base: escolher **Template ativo** → **Aplicar** (ou Reaplicar).  
4. Ajustar seções e competências no editor.  
5. Salvar o **relatório** (documento de trabalho) com o nome desejado.  
6. Para reutilizar em outros projetos: **Gerenciar** → **Sobrescrever** (atualiza modelo) ou **Duplicar** (novo modelo com outro nome).

### Diferença “primeira vez” vs. “edição”

- **Primeira vez:** muitas vezes você monta do zero ou aplica um template global; o relatório salvo é um documento em `reports`.
- **Edição com template:** o documento do relatório já existe; aplicar template **troca a estrutura visual/seções** do editor — vale conferir se há alterações não salvas antes de aplicar.

---

## 7. Próximos testes

Conforme o áudio, novos ciclos internos podem trazer mais itens. Este arquivo pode ser atualizado a cada rodada (data no título).

---

*Gerado em 19/11/2025 — ECK360*