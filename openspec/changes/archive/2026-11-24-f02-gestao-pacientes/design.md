# Design Técnico: F02, F03, F04 — Gestão de Pacientes
* **Endpoints (Restritos a `GESTOR`):**
  * `POST /api/pacientes`: Valida campos obrigatórios (`nome`, `cpf`, `data_nascimento`, `sexo`), verifica unicidade de `cpf` (`409 Conflict` se duplicado) e grava `id_usuario` do gestor autenticado[cite: 4, 5].
  * `PUT /api/pacientes/:id`: Atualiza dados do paciente (incluindo `fatores_risco` e `ultima_visita`)[cite: 4, 5].
  * `DELETE /api/pacientes/:id`: Exclui o paciente (e em cascata seus tratamentos/medicações) após confirmação[cite: 4, 5].