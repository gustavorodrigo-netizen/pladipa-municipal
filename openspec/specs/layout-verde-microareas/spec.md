# layout-verde-microareas Specification

## Purpose
Padronizar o layout clínico em paleta verde e branca, garantir carga inicial de dados de exemplo no banco SQLite e aplicar isolamento de visualização por microárea para Agentes Comunitários de Saúde (ACS).

## Requirements

### Requirement: Controle de Acesso por Microárea (RBAC Territorial)
O sistema DEVE filtrar os dados retornados nas listagens de pacientes (`GET /api/pacientes`) e nos indicadores do dashboard (`GET /api/dashboard/resumo`) de acordo com o perfil do usuário autenticado:
- Usuários com perfil `ACS` DEVEM visualizar exclusivamente os pacientes e indicadores pertencentes à sua microárea vinculada.
- Usuários com perfil `ENFERMEIRO` ou `GESTOR` DEVEM visualizar os pacientes e indicadores de todas as microáreas cadastradas.

#### Scenario: ACS consulta pacientes e dashboard
- **WHEN** um usuário autenticado com perfil `ACS` (vinculado à microárea "Microárea 01") acessa `GET /api/pacientes` ou `GET /api/dashboard/resumo`
- **THEN** o sistema retorna apenas os registros e contadores referentes aos pacientes da "Microárea 01".

#### Scenario: Enfermeiro ou Gestor consulta pacientes e dashboard
- **WHEN** um usuário autenticado com perfil `ENFERMEIRO` ou `GESTOR` acessa `GET /api/pacientes` ou `GET /api/dashboard/resumo`
- **THEN** o sistema retorna os registros e contadores consolidados de todas as microáreas.

### Requirement: Carga Inicial de Dados de Exemplo (Seed)
O sistema DEVE inserir automaticamente registros de exemplo (pacientes distribuídos em múltiplas microáreas, tratamentos e medicações) na inicialização do banco caso as tabelas estejam vazias, sem duplicar registros em reinicializações subsequentes.

#### Scenario: Primeira inicialização do banco de dados
- **WHEN** o sistema inicia com o banco sem pacientes cadastrados
- **THEN** o banco é populado com usuários de teste (incluindo ACS com microárea definida), pacientes de exemplo em diferentes microáreas, tratamentos e medicações.

### Requirement: Layout Clínico em Paleta Verde e Branca
A interface web DEVE adotar estrutura de dashboard com fundo predominantemente branco (`#ffffff` em cards, cabeçalho e superfícies; `#f8fafc` na área de conteúdo), mantendo a barra lateral em branco com detalhes verdes institucionais (`#15803d` / `#166534`) em ícones, item ativo, bordas e destaques, barra de busca superior, 4 cards de resumo no topo, painel de gráficos no centro e tabelas/resumos de pacientes e condições clínicas na parte inferior.

#### Scenario: Renderização visual do dashboard atualizado
- **WHEN** o usuário autenticado abre a tela principal do sistema
- **THEN** a interface exibe o menu lateral branco com detalhes verdes, os cards brancos com ícones e indicadores, os gráficos com séries em tons de verde sobre fundo claro e a listagem filtrada conforme o seu perfil.

### Requirement: Identidade Visual Consistente em Todas as Telas
Todas as telas da aplicação (login, listagem/dashboard, formulário de paciente e detalhes de paciente com tratamentos/medicações) DEVEM compartilhar a identidade predominantemente branca, com o verde restrito a detalhes de navegação, títulos, ícones, ações primárias, estados de foco e séries de gráficos, preservando contraste legível e as regras de exibição por perfil.

#### Scenario: Navegação entre telas mantém a identidade
- **WHEN** o usuário acessa sucessivamente o login, o dashboard, o formulário de paciente e os detalhes de um paciente
- **THEN** todas as telas exibem fundo branco ou branco-quente com detalhes verdes, sem blocos estruturais grandes em verde e sem alterar os controles visíveis para o seu perfil.

#### Scenario: Ações de escrita continuam restritas por perfil
- **WHEN** um usuário `ACS` ou `ENFERMEIRO` acessa qualquer tela com a nova identidade visual
- **THEN** nenhum botão ou formulário de criação, edição ou exclusão é exibido e a identidade visual não altera as regras de acesso.
