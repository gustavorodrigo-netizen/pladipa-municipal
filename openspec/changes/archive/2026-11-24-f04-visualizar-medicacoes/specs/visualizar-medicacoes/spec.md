# Especificação: Visualização de Tratamentos e Medicações dos Pacientes (F08)

## Purpose
Permite que `ACS`, `ENFERMEIRO` e `GESTOR` visualizem de forma clara os tratamentos e as medicações vinculadas a cada paciente[cite: 4, 5].

## ADDED Requirements

### Requirement: Consulta de Medicações por Paciente (F08, R07, R11, R12)
O sistema DEVE permitir que `ACS`, `ENFERMEIRO` e `GESTOR` visualizem os tratamentos (`TRATAMENTO`) e as medicações (`MEDICACAO`) vinculadas a um paciente específico[cite: 4, 5].

#### Scenario: Visualização de tratamentos e medicações nos detalhes do paciente
- **WHEN** um usuário autenticado (`ACS`, `ENFERMEIRO` ou `GESTOR`) acessa os detalhes de um paciente (`GET /api/pacientes/:id/tratamentos`)[cite: 4, 5]
- **THEN** o sistema exibe cada `TRATAMENTO` (`nome_tratamento`, `condicao_relacionada`, `descricao`, `orientacoes_gerais`) acompanhado de suas respectivas `MEDICACAO` (`nome`, `principio_ativo`, `concentracao`, `forma_farmaceutica`, `dosagem`, `frequencia`, `via_administracao`)[cite: 5].

#### Scenario: Interface de medicações em modo somente leitura para ACS/Enfermeiro
- **WHEN** um usuário `ACS` ou `ENFERMEIRO` visualiza a seção de medicações do paciente[cite: 4]
- **THEN** o sistema não exibe botões para adicionar, editar ou excluir tratamentos ou medicações (`R07`, `R08`)[cite: 4, 5].
