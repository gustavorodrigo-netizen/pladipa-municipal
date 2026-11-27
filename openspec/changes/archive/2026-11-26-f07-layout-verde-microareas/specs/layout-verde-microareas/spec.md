## Purpose
Padronizar o layout clínico em paleta verde e branca, garantir carga inicial de dados de exemplo no banco SQLite e aplicar isolamento de visualização por microárea para Agentes Comunitários de Saúde (ACS).

## ADDED Requirements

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
A interface web DEVE adotar estrutura de dashboard com barra lateral esquerda em verde institucional (`#15803d` / `#166534`), área principal com fundo claro (`#f4f7f5`) e cards brancos (`#ffffff`) com bordas suaves, contendo barra de busca superior, 4 cards de resumo no topo, painel de gráficos (circular/rosca e evolução/barras) no centro e tabelas/resumos de pacientes e condições clínicas na parte inferior.

#### Scenario: Renderização visual do dashboard atualizado
- **WHEN** o usuário autenticado abre a tela principal do sistema
- **THEN** a interface exibe o menu lateral verde, os cards brancos com ícones e indicadores, os gráficos atualizados e a listagem filtrada conforme o seu perfil.
