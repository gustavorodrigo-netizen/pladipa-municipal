# Tarefas

- [x] Atualizar `backend/database.py` para suportar vínculo de `microarea` no usuário `ACS` e implementar seed idempotente com usuários, pacientes em diferentes microáreas, tratamentos e medicações
- [x] Atualizar `backend/app.py` para incluir `microarea` no token/sessão e filtrar `GET /api/pacientes` e `GET /api/dashboard/resumo` para que `ACS` veja apenas sua microárea enquanto `ENFERMEIRO` e `GESTOR` veem todas
- [x] Redesenhar `frontend/` (HTML/CSS/JS) seguindo o layout de dashboard clínico da referência com paleta verde e branca, 4 cards de KPI, gráficos Chart.js e listagens inferiores
- [x] Validar regras de microárea (`ACS` vs `ENFERMEIRO`/`GESTOR`) e renderização via testes automatizados
