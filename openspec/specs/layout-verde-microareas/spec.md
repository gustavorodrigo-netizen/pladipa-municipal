# layout-verde-microareas Specification

## Purpose
Padronizar o layout clínico do dashboard e aplicar isolamento de visualização por microárea para ACS, alinhado à identidade visual oficial Sálvia e Creme Quente.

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

### Requirement: Layout Clínico com Identidade Oficial
A interface web DEVE adotar estrutura de dashboard com sidebar, cards de resumo, gráficos e tabela de pacientes, usando a identidade oficial Sálvia e Creme Quente (`#14532d`, `#faf8f3`, `#fffdf9`, `#d5e2d7`, Plus Jakarta Sans/Inter). A barra de busca deve estar alinhada na toolbar da tabela, sem bordas duplicadas e com ícone SVG centralizado.

#### Scenario: Renderização visual do dashboard atualizado
- **WHEN** o usuário autenticado abre a tela principal do sistema
- **THEN** a interface exibe layout alinhado, paleta oficial, gráficos legíveis e listagem filtrada conforme seu perfil.

### Requirement: Identidade Visual Consistente em Todas as Telas
Todas as telas (login, painel, formulário, detalhes com tratamentos/medicações) DEVEM compartilhar a identidade oficial e preservar RBAC visual.

#### Scenario: Ações de escrita continuam restritas por perfil
- **WHEN** um usuário `ACS` ou `ENFERMEIRO` acessa qualquer tela
- **THEN** nenhum controle de criação, edição ou exclusão é exibido.
