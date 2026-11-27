# Design Técnico: Layout Verde/Branco, Seed e Filtro por Microárea

- **Banco de Dados (`backend/database.py`):**
  - Garantir que `USUARIO` possua coluna/vinculação de `microarea` (adicionando com `ALTER TABLE` seguro caso ainda não exista na tabela `USUARIO`) e que `PACIENTE` possua `microarea`.
  - Criar rotina de `seed_dados_exemplo()` executada de forma idempotente na inicialização: cria usuários de teste (`gestor@pladipa.gov.br`, `enfermeiro@pladipa.gov.br`, `acs1@pladipa.gov.br` na `Microárea 01` e `acs2@pladipa.gov.br` na `Microárea 02`) e pelo menos 8 pacientes de exemplo distribuídos entre `Microárea 01`, `Microárea 02` e `Microárea 03`, com tratamentos e medicações vinculados.
- **Backend (`backend/app.py`):**
  - No payload do JWT e nas consultas de `GET /api/pacientes` e `GET /api/dashboard/resumo`, verificar `perfil == 'ACS'`: se for `ACS`, aplicar `WHERE microarea = ?` usando a microárea do usuário logado; se for `GESTOR` ou `ENFERMEIRO`, retornar todas as microáreas (permitindo filtro opcional via query string).
- **Frontend (`frontend/`):**
  - Atualizar HTML/CSS para o layout da referência: sidebar fixa à esquerda em verde esmeralda (`#15803d`), perfil do usuário logado com nome, cargo e microárea no topo da sidebar, header branco com campo de busca rápida, linha com 4 cards de KPIs brancos, seção intermediária com gráficos Chart.js em tons de verde (`#16a34a`, `#22c55e`, `#86efac`, `#0f766e`) e seção inferior com condições/pacientes recentes.
