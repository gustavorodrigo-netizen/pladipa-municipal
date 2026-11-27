# Spec Delta

## MODIFIED Requirements

### Requirement: Layout Clínico em Paleta Verde e Branca
A interface web DEVE adotar estrutura de dashboard com fundo predominantemente branco (`#ffffff` em cards, cabeçalho e superfícies; `#f8fafc` na área de conteúdo), mantendo a barra lateral em branco com detalhes verdes institucionais (`#15803d` / `#166534`) em ícones, item ativo, bordas e destaques, barra de busca superior, 4 cards de resumo no topo, painel de gráficos no centro e tabelas/resumos de pacientes e condições clínicas na parte inferior.

#### Scenario: Renderização visual do dashboard atualizado
- **WHEN** o usuário autenticado abre a tela principal do sistema
- **THEN** a interface exibe o menu lateral branco com detalhes verdes, os cards brancos com ícones e indicadores, os gráficos com séries em tons de verde sobre fundo claro e a listagem filtrada conforme o seu perfil.

## ADDED Requirements

### Requirement: Identidade Visual Consistente em Todas as Telas
Todas as telas da aplicação (login, listagem/dashboard, formulário de paciente e detalhes de paciente com tratamentos/medicações) DEVEM compartilhar a identidade predominantemente branca, com o verde restrito a detalhes de navegação, títulos, ícones, ações primárias, estados de foco e séries de gráficos, preservando contraste legível e as regras de exibição por perfil.

#### Scenario: Navegação entre telas mantém a identidade
- **WHEN** o usuário acessa sucessivamente o login, o dashboard, o formulário de paciente e os detalhes de um paciente
- **THEN** todas as telas exibem fundo branco ou branco-quente com detalhes verdes, sem blocos estruturais grandes em verde e sem alterar os controles visíveis para o seu perfil.

#### Scenario: Ações de escrita continuam restritas por perfil
- **WHEN** um usuário `ACS` ou `ENFERMEIRO` acessa qualquer tela com a nova identidade visual
- **THEN** nenhum botão ou formulário de criação, edição ou exclusão é exibido e a identidade visual não altera as regras de acesso.
