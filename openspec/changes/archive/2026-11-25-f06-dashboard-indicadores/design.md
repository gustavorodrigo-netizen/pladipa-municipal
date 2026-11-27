# Design Técnico: Dashboard com Indicadores e Gráficos Circulares

- **Backend (`backend/app.py` e `backend/database.py`):** Criar consulta SQL agregada (`COUNT(*)`, `GROUP BY`) nas tabelas existentes (`PACIENTE`, `TRATAMENTO`, `MEDICACAO`) e expor em `GET /api/dashboard/resumo` usando o decorator de autenticação JWT já existente.
- **Frontend (`frontend/`):** Adicionar seção superior com cards de resumo numérico e elementos `<canvas>` alimentados via Chart.js (CDN) a partir de `fetch('/api/dashboard/resumo')`.
