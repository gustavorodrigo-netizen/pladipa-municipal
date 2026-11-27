# Spec Delta: Consulta e Filtros de Pacientes (F05, F06, F07)

## Purpose
Permite que gestores, agentes comunitários de saúde e enfermeiros localizem, filtrem e visualizem rapidamente os pacientes cadastrados, com paginação e acesso somente leitura para os perfis não gestores.

## ADDED Requirements

### Requirement: Pesquisa e Filtragem Rápida de Pacientes (F05, F07, R05, R06, R11, R12)
O sistema DEVE permitir que `GESTOR`, `ACS` e `ENFERMEIRO` pesquisem pacientes por `nome` ou `cpf` e apliquem filtros (`sexo`, `ultima_visita`) com resposta rápida e paginada[cite: 4, 5].

#### Scenario: Busca textual por nome ou CPF
- **WHEN** um usuário autenticado informa um termo de busca em `GET /api/pacientes?q=<termo>`[cite: 4]
- **THEN** o sistema retorna rapidamente os pacientes correspondentes utilizando os índices da tabela `PACIENTE`[cite: 4, 5].

#### Scenario: Filtragem combinada de pacientes
- **WHEN** um usuário seleciona filtros por `sexo` ou `ultima_visita`[cite: 4, 5]
- **THEN** o sistema retorna apenas os registros que satisfazem todos os critérios selecionados[cite: 4].

### Requirement: Visualização Somente Leitura para ACS e Enfermeiros (F06, R07, R08)
O sistema DEVE exibir os dados cadastrais do paciente para `ACS` e `ENFERMEIRO` sem expor controles de criação, edição ou exclusão na interface[cite: 4].

#### Scenario: Visualização de paciente por ACS ou Enfermeiro
- **WHEN** um usuário `ACS` ou `ENFERMEIRO` acessa `/pacientes` ou `/pacientes/:id`[cite: 4]
- **THEN** todos os dados cadastrais são exibidos de forma organizada (`R12`), e nenhum botão de cadastro, edição ou exclusão é renderizado (`R07`, `R08`)[cite: 4].
