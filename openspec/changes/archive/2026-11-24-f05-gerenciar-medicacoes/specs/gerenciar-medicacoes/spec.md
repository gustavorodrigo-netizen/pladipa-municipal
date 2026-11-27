# Especificação: Gerenciamento de Tratamentos e Medicações (F09)

## Purpose
Permite que exclusivamente o `GESTOR` mantenha atualizado o histórico de tratamentos e medicações de cada paciente[cite: 4, 5].

## ADDED Requirements

### Requirement: CRUD de Tratamentos e Medicações pelo Gestor (F09, R08)
O sistema DEVE permitir exclusivamente ao perfil `GESTOR` adicionar, editar, excluir e visualizar os registros de `TRATAMENTO` e `MEDICAÇÃO` vinculados a um `PACIENTE`[cite: 4, 5].

#### Scenario: Gestor adiciona tratamento e medicação ao paciente
- **WHEN** um usuário `GESTOR` envia dados válidos para `POST /api/pacientes/:id/tratamentos` e `POST /api/tratamentos/:id/medicacoes`[cite: 4, 5]
- **THEN** o sistema cria os registros vinculados ao paciente e retorna status `201 Created`[cite: 4, 5].

#### Scenario: Gestor edita ou exclui medicação existente
- **WHEN** um usuário `GESTOR` envia `PUT /api/medicacoes/:id` ou `DELETE /api/medicacoes/:id`[cite: 4, 5]
- **THEN** o sistema atualiza ou remove a medicação correspondente[cite: 4, 5].

#### Scenario: Bloqueio de manipulação de medicações por ACS ou Enfermeiro
- **WHEN** um usuário `ACS` ou `ENFERMEIRO` envia `POST`, `PUT` ou `DELETE` para endpoints de `/tratamentos` ou `/medicacoes`[cite: 4, 5]
- **THEN** o sistema rejeita a requisição com status `403 Forbidden` (`R08`)[cite: 4].
