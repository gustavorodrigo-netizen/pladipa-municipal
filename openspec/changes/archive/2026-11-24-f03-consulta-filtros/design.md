# Design Técnico: F05, F06, F07 — Consulta e Filtros
* **Endpoints (Acesso: `GESTOR`, `ACS`, `ENFERMEIRO`):**
  * `GET /api/pacientes?q=&sexo=&ultima_visita=&page=1&limit=20`: Filtra usando índices SQL em `nome`, `cpf`, `sexo` e `ultima_visita`[cite: 4, 5].
  * `GET /api/pacientes/:id`: Retorna todos os dados cadastrais do paciente[cite: 4, 5].