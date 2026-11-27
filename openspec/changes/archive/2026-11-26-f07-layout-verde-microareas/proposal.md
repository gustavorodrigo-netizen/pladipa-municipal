# Proposta: Novo Layout Verde e Branco, Dados Iniciais (Seed) e Filtro por Microárea

## Objetivo
1. Redesenhar a interface do dashboard com layout moderno inspirado em sistemas clínicos (menu lateral esquerdo fixo, barra superior com busca, grade superior com 4 cards de KPIs, gráficos de evolução/distribuição e listagens inferiores) utilizando paleta de cores verde e branca.
2. Inserir dados de exemplo (seed idempotente) de pacientes, tratamentos e medicações em diferentes microáreas para que o sistema já inicie populado.
3. Aplicar regra de RBAC por microárea: usuários com perfil `ACS` visualizam e consultam indicadores apenas dos pacientes vinculados à sua microárea, enquanto `ENFERMEIRO` e `GESTOR` visualizam todas as microáreas.
