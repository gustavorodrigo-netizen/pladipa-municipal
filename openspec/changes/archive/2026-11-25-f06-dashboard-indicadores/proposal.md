# Proposta: Dashboard com Indicadores Resumidos e Gráficos Circulares

## Objetivo
Adicionar uma seção de resumo gerencial no dashboard principal exibindo totais consolidados e gráficos circulares (pizza/rosca) de distribuição dos dados cadastrados.

## Escopo
- Criar endpoint `GET /api/dashboard/resumo` protegido por autenticação JWT (`GESTOR`, `ACS` e `ENFERMEIRO`).
- Exibir cards com totais de pacientes, tratamentos e medicações.
- Renderizar gráficos circulares usando Chart.js (via CDN).
- Manter o esquema das 5 tabelas do SQLite sem alterações e sem adicionar prescrição ou agendamento.
