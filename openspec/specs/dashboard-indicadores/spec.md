# dashboard-indicadores Specification

## Purpose
Fornecer indicadores resumidos e gráficos circulares no dashboard principal do PLADIPA Municipal para visualização consolidada dos pacientes, tratamentos e medicações cadastrados.

## Requirements

### Requirement: Endpoint de Resumo do Dashboard
O sistema DEVE disponibilizar o endpoint `GET /api/dashboard/resumo` protegido por autenticação JWT (cookie `HttpOnly`), acessível em modo de somente leitura para todos os perfis autenticados (`GESTOR`, `ACS` e `ENFERMEIRO`).

#### Scenario: Consulta autenticada ao resumo gerencial
- **WHEN** um usuário autenticado (`GESTOR`, `ACS` ou `ENFERMEIRO`) envia uma requisição `GET /api/dashboard/resumo`
- **THEN** o sistema retorna HTTP 200 com os contadores totais e as listas agrupadas por categoria para renderização dos gráficos circulares.

#### Scenario: Acesso não autenticado bloqueado
- **WHEN** uma requisição sem cookie JWT válido é enviada para `GET /api/dashboard/resumo`
- **THEN** o sistema bloqueia o acesso e retorna HTTP 401.

### Requirement: Exibição de Cards Resumidos e Gráficos Circulares no Dashboard
A interface principal do dashboard DEVE apresentar uma seção superior contendo cards com os valores numéricos resumidos e pelo menos dois gráficos circulares (tipo `doughnut` ou `pie`, renderizados via Chart.js).

#### Scenario: Carregamento inicial dos indicadores na interface
- **WHEN** o usuário autenticado acessa a página principal do dashboard após o login
- **THEN** o frontend consome `GET /api/dashboard/resumo`, preenche os cards de resumo com os totais atualizados e desenha os gráficos circulares com legendas e proporções visíveis.
