# Design Técnico: F09 — Gerenciar Medicação
* **Endpoints (Restritos a `GESTOR` via `requireRole(['GESTOR'])`):**
  * `POST /api/pacientes/:id/tratamentos`: Cria registro em `TRATAMENTO`[cite: 5].
  * `PUT /api/tratamentos/:id` e `DELETE /api/tratamentos/:id`: Edita ou remove tratamento[cite: 5].
  * `POST /api/tratamentos/:id/medicacoes`: Adiciona registro em `MEDICAÇÃO` vinculado ao tratamento[cite: 5].
  * `PUT /api/medicacoes/:id` e `DELETE /api/medicacoes/:id`: Atualiza ou exclui medicação[cite: 5].