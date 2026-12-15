# Matriz de permissões (referência cliente)

Fonte: tabela enviada pela homologação (dez/2026).  
Legenda: **Pode** = permitido · **Não** = bloqueado.

| # | Ação | Master | Admin Cliente | Visualizador |
|---|------|--------|---------------|--------------|
| 1 | Ver dados de outros clientes | Pode | Não | Não |
| 2 | Cadastrar e editar clientes | Pode | Não | Não |
| 3 | Pedir créditos | Pode | Pode | Não |
| 4 | Aprovar créditos | Pode | Não | Não |
| 5 | Criar e editar projeto em andamento | Pode | Pode | Não |
| 6 | Editar projeto concluído | Pode | Não | Não |
| 7 | Cancelar ou excluir projeto | Pode | Não | Não |
| 8 | Cadastrar avaliados e avaliadores | Pode | Pode | Não |
| 9 | Enviar convites | Pode | Pode | Não |
| 10 | Configurar lembretes | Pode | Pode | Pode |
| 11 | Acompanhar quem respondeu | Pode | Pode | Pode |
| 12 | Montar template de relatório | Pode | Não | Não |
| 13 | Publicar e despublicar relatório | Pode | Não | Não |
| 14 | Ver relatório na tela | Pode | Pode | Pode |
| 15 | Exportar PDF | Pode | Pode | Pode |
| 16 | Exportar Word | Pode | Não | Não |
| 17 | Exportar Excel (base) | Pode | Não | Não |
| 18 | Cadastrar usuários do cliente | Pode | Não | Não |

## Alinhamento no ECK360 (após ajustes 14/12)

| Item | Situação |
|------|----------|
| Isolamento entre clientes + `userAccess` | Corrigido (deploy 14/12); relogin obrigatório |
| Admin Cliente em `/reports` | Rota liberada; só **Visualizar** + PDF |
| Montar / publicar / Word / Excel | Somente **Master** na UI |
| Admin Cliente – Usuários | Aba **Usuários** oculta; **Grupos** para operação (sem “cadastrar usuário” da matriz) |
| Visualizador – participantes/convites | Restrito ao escopo do grupo; sem cadastro de avaliados |

## Pendente de validação com a cliente

- Admin Cliente em **Grupos**: criar/editar grupo é necessário à operação, embora a linha 18 fale só em “cadastrar usuários”. Confirmar se **somente Master** deve criar grupos.
- Visualizador: confirmar se **PDF** é só de relatório **já publicado** (comportamento atual).