# ECK360 — Relatório de correções e entrega

**Destinatário:** Cliente / equipe de homologação  
**Período de referência:** testes de 02 a 09 de dezembro de 2026  
**Ambiente atual:** [https://eck360.web.app](https://eck360.web.app)  
**Data deste relatório:** 10 de dezembro de 2026  

---

## 1. Objetivo

Este documento resume o que foi **corrigido ou melhorado** no ECK360 com base na lista de pendências levantadas nos testes de dezembro, em linguagem voltada ao **uso do dia a dia** (projetos, relatórios, créditos, e-mails e permissões). Não detalha aspectos técnicos de implementação.

---

## 2. Visão geral

| Situação | Descrição |
|----------|-----------|
| **Entregue e em produção** | Correções críticas e de operação da versão atual (V1), com validação em ambiente real |
| **Melhorias recentes (10/12)** | Ajustes de experiência ao exportar relatórios e ao editar projetos com prazo já vencido; ganhos de desempenho em relatórios grandes |
| **Em acompanhamento** | Relatórios muito extensos (muitas competências) e alguns refinamentos visuais e de idioma |
| **Próxima versão (V2)** | Recursos planejados de maior escopo (ex.: Word totalmente editável, relatório multilíngue completo) |

A maior parte dos itens levantados no documento de correções de **02–09/dez** está **implementada e publicada**. Os pontos que ainda dependem de homologação com dados reais do cliente ou que ficam para a V2 estão listados na seção 5.

---

## 3. O que foi corrigido (por área)

### 3.1 Relatórios e exportação (PDF / Word)

- **Download do PDF** com nomes de arquivo que contêm acentos e caracteres especiais (ex.: “Relatório”) passou a funcionar corretamente.
- **Relatórios individuais** em projetos já concluídos podem ser gerados de forma mais direta, sem obrigar o usuário a refazer todo o fluxo na tela de Relatórios.
- **Abrir o relatório a partir do projeto** (“continuar em Relatórios”) leva à etapa correta de montagem quando essa é a intenção.
- **Pré-visualização** com substituição de variáveis (ex.: nome do avaliado) na função de testar questionário.
- **Templates de relatório:** não é mais possível, na prática de uso inadequado, **alterar nome, sobrescrever ou excluir** modelos que pertencem a **outro cliente**; a interface deixa claro o escopo (seu cliente × global).
- **Frequência e médias:** regras de cálculo ajustadas conforme combinado (incluindo média geral na tabela de frequência).
- **Seções duplicadas ou confusas** em destaques e na visualização do relatório foram reduzidas; o seletor de “tipo de gráfico” deixa de aparecer onde não faz sentido na pré-visualização final.
- **Exportação a partir de Projetos:** após gerar um PDF e voltar, ao abrir **Relatórios** pelo menu principal o assistente **não fica preenchido** automaticamente com o mesmo cliente/projeto da exportação — evita a sensação de que “grudou” o fluxo anterior.
- **Desempenho:** em relatórios com muitas competências, a geração de PDF ficou **mais leve** (menos travamento na tela antes do envio para geração do arquivo).

**Ainda em validação com relatório muito grande:** projetos com cerca de **20 competências** e templates muito completos podem demorar ou exigir teste pontual com o modelo real do cliente (ex.: Eliwelton). Relatórios menores já foram validados com sucesso.

---

### 3.2 Projetos e participantes

- **Créditos:** ao **concluir** um projeto, o consumo de créditos foi alinhado à regra de negócio (reserva/consumo por avaliado, sem “dobrar” consumo indevido).
- **Painel do projeto** e tela de **pedidos:** exibição de **créditos reservados** e **consumidos** com nomenclatura mais clara.
- **Convites e participantes:** na gestão usual da lista, os envios limitam-se aos tipos adequados (convite/cadastro); lembretes não aparecem como se fossem convite na configuração errada.
- **Lembretes automáticos:** reforço para não tratar participante que **ainda não recebeu convite** como alvo de lembrete; ajustes na interface de envio em lote no projeto.
- **Participantes (modal do projeto):** foco em convites e disparos coerentes com o status do projeto.
- **Projetos concluídos ou de outro cliente:** tentativas de acesso indevido por URL ou perfil inadequado são **bloqueadas** ou redirecionadas.
- **Editar projeto com prazo já vencido:** é possível **salvar alterações** (por exemplo, **trocar o template de relatório padrão**) **sem ser obrigado a mudar a data de prazo**, desde que a data não seja alterada para uma regra inválida. Projetos **novos** continuam exigindo prazo válido.
- **Exclusão de template de relatório** que ainda está **em uso** por projetos: o sistema **impede** a exclusão e orienta o usuário.
- **Confirmações:** publicação de relatório passa a mostrar **quem receberá** o aviso de “relatório finalizado”.

---

### 3.3 E-mails e notificações

- **E-mail “Relatório finalizado”:** correção do erro que impedia o envio ao publicar; fluxo de publicação testado sem falha de conexão na interface.
- **Modelos globais e por cliente:** melhor identificação na biblioteca de e-mails (escopo visível para o administrador).
- **Template de convite** pode ser definido na **edição do projeto**, quando aplicável.

*(Primeiro acesso / redefinição de senha com texto mais amigável e reenvio simplificado permanecem em evolução — ver seção 5.)*

---

### 3.4 Usuários, clientes e permissões

- **Isolamento entre clientes:** usuário **Admin Cliente** vê apenas dados do **próprio cliente**; relatórios e projetos de outros clientes não aparecem na prática de uso normal.
- **Menu “Clientes”:** restrito ao perfil **administrador master**; Admin Cliente não acessa a gestão global de clientes.
- **Cadastro de usuário pelo Admin Cliente:** correções para evitar troca indevida de sessão e perfil incompleto ao criar usuários.
- **Página de erro:** links inválidos ou expirados deixam de “jogar” o usuário de volta ao painel sem explicação; é exibida uma **página de erro** adequada.

---

### 3.5 Competências, formulários e pedidos

- **Competências e templates:** seletores passam a respeitar o **cliente** escolhido (evita misturar formulários ou grupos de outro cliente).
- **Grupos de usuários** e vínculos em projeto: filtros alinhados ao cliente do contexto.
- **Pedidos de crédito:** melhorias parciais em validade e mensagens; confirmação explícita em situações críticas (ex.: pedido com zero créditos) segue em homologação.

---

### 3.6 Idioma (português, inglês, espanhol)

- Ampliação de traduções e correção de textos misturados em telas principais.
- **Relatório completo**, e-mails e questionário **por idioma do respondente** permanecem no roadmap da **versão 2**, não nesta entrega V1.

---

## 4. O que foi testado

- **Ambiente de produção** ([eck360.web.app](https://eck360.web.app)) com cenários automatizados de regressão (relatórios, permissões, PDF em projeto de teste, publicação, templates).
- **Ambiente local** (navegador): exportação de PDF com emulador de funções; confirmação de que **Relatórios** não restaura sessão após export vinda de **Projetos**; salvamento de **template** em projeto **Em andamento** com **prazo vencido** (ex.: QA Eliwelton, prazo 30/11/2026) com mensagem de sucesso.

Os testes com o **template extenso** de produção (dezenas de seções) indicaram PDF e publicação OK em cenário controlado; o **modelo real muito grande** do cliente deve ser o teste final de aceite para tempo de geração e quebras de página.

---

## 5. Pontos ainda em acompanhamento ou V2

| Tema | Situação em linguagem simples |
|------|-------------------------------|
| **Relatório muito grande (muitas competências)** | Pode demorar; recomenda-se teste com o template real do cliente e, se necessário, simplificar seções repetidas no modelo. |
| **Quebras de página no PDF** (Johari, destaques, frequência) | Validar impressão A4 com o layout final do cliente. |
| **Word (DOCX)** | Exportação existe; edição rica no Word como produto “nativo” é **V2**. |
| **Créditos ponta a ponta** | Revalidar em um ciclo completo: criar projeto → concluir → conferir saldo. |
| **Primeiro acesso / e-mail de boas-vindas** | Textos e reenvio mais claros — evolução planejada. |
| **Lembretes após data de início / projetos concluídos na lista** | Regras finas ainda em refinamento. |
| **Usuário master com vários clientes** | Edição de usuário em cenários multi-cliente — parcial. |
| **Limpeza de bases de teste** | Tarefa operacional (dados de homologação), não alteração de software. |
| **V2** | Idioma integral no relatório, defasagem analítica por competência, Word editável, entre outros itens do roadmap. |

---

## 6. Recomendações para homologação do cliente

1. **Exportar PDF** de um projeto real concluído e conferir nomes de arquivo e conteúdo.  
2. **Projetos → PDF → voltar → menu Relatórios:** confirmar que o passo a passo inicia “limpo”.  
3. **Editar projeto** com prazo passado e alterar **apenas** o template de relatório; salvar.  
4. **Admin Cliente 0212:** confirmar que não vê projetos/dados de outros clientes.  
5. **Publicar relatório** e verificar recebimento do e-mail de relatório finalizado (caixa e spam).  
6. Com o **template Eliwelton / Hydro**, medir tempo de PDF e layout impresso; reportar se ainda houver lentidão extrema.

---

## 7. Conclusão

O pacote de correções derivado dos testes de **02 a 09 de dezembro** está **implementado e disponível em produção** para uso na versão atual (V1), cobrindo segurança de dados entre clientes, relatórios e templates, créditos, e-mails de publicação, permissões e diversos ajustes de interface.

As melhorias de **10 de dezembro** tratam especificamente da **experiência ao exportar relatórios a partir de projetos**, do **salvamento de template com prazo vencido** e de **performance** em relatórios grandes.

Recomendamos o **aceite formal** após os seis passos da seção 6, com atenção especial ao **relatório de maior volume** do cliente. Itens classificados como **V2** ou polish fino ficam registrados na seção 5 para o próximo ciclo de produto.

---

*Documento gerado para comunicação com o cliente · ECK360 · 10/12/2026*