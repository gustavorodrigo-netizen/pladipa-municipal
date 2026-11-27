# gestao-pacientes Specification

## Purpose
TBD ... Update Purpose after archive

## Requirements

### Requirement: Cadastro de Pacientes pelo Gestor (F02, R02)
O sistema DEVE permitir exclusivamente ao perfil `GESTOR` cadastrar novos registros na tabela `PACIENTE` (`nome`, `cpf`, `data_nascimento`, `sexo`, `telefone`, `endereco`, `fatores_risco`, `ultima_visita`), vinculando o `id_usuario` do gestor responsável[cite: 4, 5].

#### Scenario: Cadastro válido de novo paciente
- **WHEN** um usuário `GESTOR` submete os dados obrigatórios com um `cpf` inédito[cite: 4, 5]
- **THEN** o registro é persistido na tabela `PACIENTE` e retorna status `201 Created`[cite: 4, 5].

#### Scenario: Bloqueio de cadastro com CPF duplicado
- **WHEN** um usuário `GESTOR` tenta cadastrar um paciente com um `cpf` já existente na base[cite: 4, 5]
- **THEN** o sistema rejeita a operação com status `409 Conflict` e exibe mensagem de duplicidade[cite: 4].

### Requirement: Edição e Exclusão de Pacientes pelo Gestor (F03, F04, R03, R04, R08)
O sistema DEVE permitir exclusivamente ao perfil `GESTOR` editar ou excluir registros de `PACIENTE`, impedindo que `ACS` e `ENFERMEIRO` executem essas ações[cite: 4, 5].

#### Scenario: Edição de paciente pelo Gestor
- **WHEN** um usuário `GESTOR` envia dados atualizados para `PUT /api/pacientes/:id`[cite: 4]
- **THEN** o sistema atualiza o registro correspondente na tabela `PACIENTE`[cite: 4, 5].

#### Scenario: Exclusão de paciente pelo Gestor
- **WHEN** um usuário `GESTOR` confirma a exclusão em `DELETE /api/pacientes/:id`[cite: 4]
- **THEN** o sistema remove o paciente (e em cascata seus registros dependentes de `TRATAMENTO` e `MEDICACAO`)[cite: 4, 5].

#### Scenario: Tentativa de alteração ou exclusão por ACS ou Enfermeiro
- **WHEN** um usuário com perfil `ACS` ou `ENFERMEIRO` envia `POST`, `PUT` ou `DELETE` para `/api/pacientes`[cite: 4]
- **THEN** o sistema bloqueia a operação com status `403 Forbidden` (`R08`)[cite: 4].
