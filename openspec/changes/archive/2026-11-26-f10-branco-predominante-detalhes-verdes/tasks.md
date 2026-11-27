# Tasks

## 1. Tokens e componentes base

- [x] 1.1 Atualizar as variáveis de cor em `:root` em `frontend/style.css` para superfícies brancas com acentos verdes institucionais, preservando os nomes de tokens usados; verifique por inspeção do CSS que não resta gradiente verde na sidebar nem fundo esverdeado na área de conteúdo.
- [x] 1.2 Ajustar botões, campos, mensagens de erro e estados de foco/hover para contraste sobre branco; verifique que `.btn-primary` segue verde com texto branco, `.btn-danger` permanece discreto e o foco continua visível.

## 2. Dashboard e listagem

- [x] 2.1 Converter `.sidebar` em superfície branca com detalhes verdes (borda, ícones, item `.active`, avatar e botão de sair) sem renomear ids ou classes funcionais; verifique em `frontend/pacientes.html` que navegação, nome/perfil/microárea e logout continuam presentes e utilizáveis.
- [x] 2.2 Aplicar fundo branco/claro a topbar, cards de KPI, filtros, tabelas e modais em `frontend/style.css`, mantendo a regra `[hidden]`; verifique que o dashboard continua com 4 KPIs, gráficos, filtros e ações de paciente corretas para cada perfil.

## 3. Login, formulário e detalhes

- [x] 3.1 Ajustar a tela de login (CSS e, se necessário, `frontend/login.html`) para cartão e fundo brancos com título e botão primário verdes; verifique que inputs, mensagem de erro e texto de acesso permanecem legíveis.
- [x] 3.2 Aplicar a mesma identidade a `frontend/paciente-form.html` e `frontend/paciente-detalhes.html`, incluindo os modais de tratamento e medicação; verifique que botões de escrita continuam ocultos para `ACS`/`ENFERMEIRO` e disponíveis para `GESTOR`.

## 4. Gráficos e verificação integrada

- [x] 4.1 Ajustar a paleta das séries do Chart.js em `frontend/pacientes.js` para tons de verde sobre cards brancos; verifique que os três gráficos continuam renderizando com os dados de exemplo e bordas brancas.
- [x] 4.2 Executar a suíte de testes existente (`pytest tests/`, incluindo dashboard e microárea) e conferir visualmente as quatro telas em largura desktop e mobile; verifique que RBAC, filtros e fluxos não regrediram e registre o comando e o resultado.

## Workflow follow-up

- Revisar a mudança e arquivar com `/opsx-archive` após a validação.
- [x] Adicionar o campo de Microárea no formulário/modal de cadastro e edição de pacientes no frontend e garantir sua persistência no backend (`POST` e `PUT /api/pacientes`)
