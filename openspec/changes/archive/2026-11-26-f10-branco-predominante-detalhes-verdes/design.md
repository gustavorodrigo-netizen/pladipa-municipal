# Design: Identidade Visual Branco Predominante com Detalhes Verdes

## Context

O frontend é composto por quatro páginas estáticas (`login.html`, `pacientes.html`, `paciente-form.html`, `paciente-detalhes.html`) que compartilham um único `frontend/style.css`, com paleta centralizada em variáveis CSS em `:root`. Hoje a sidebar é um bloco verde fixo (gradiente `#15803d` → `#166534`) e o fundo da área de conteúdo é `#f4f7f5`. Os scripts de frontend e os testes dependem de ids, classes de estado e atributos `hidden` existentes — inclusive para aplicar RBAC no cliente. A motivação está em `proposal.md`; os requisitos em `specs/layout-verde-microareas/spec.md`.

## Goals / Non-Goals

**Goals:**
- Fazer o branco ser a superfície dominante em todas as telas, com verde apenas em detalhes (ícones, item de navegação ativo, bordas, foco, ações primárias e séries de gráficos).
- Manter um único conjunto de tokens de cor para que login, listagem, formulário e detalhes não divirjam.
- Preservar contraste legível e estados visíveis de foco/hover após a troca de fundo.

**Non-Goals:**
- Alterar backend, banco de dados, contrato de API, seed ou RBAC por perfil/microárea.
- Reescrever markup, renomear ids/classes funcionais ou mudar fluxos de navegação.
- Revisar as specs históricas `paleta-azul-vermelho` e `paleta-clinica-basica` (conflito preexistente registrado na proposta).

## Decisions

1. **Tokens semânticos no `:root` em vez de cores espalhadas.** Manter `--sidebar-bg`, `--primary`, `--bg-page`, `--bg-card`, `--border` etc. como pontos únicos de ajuste, introduzindo tokens para superfície da sidebar e acento verde. Alternativa considerada: substituir cores literalmente em cada regra — rejeitada porque gera divergência entre telas e dificulta reversão.
2. **Sidebar branca com acentos verdes, não remoção da navegação.** Manter a estrutura `.sidebar` / `.app-shell` e trocar o gradiente verde por fundo branco com borda direita, ícones e item `.active` em verde, avatar com fundo verde claro e botão de sair contornado em verde. Alternativa considerada: sidebar em novo layout/topbar horizontal — rejeitada por mudar UX e exigir reescrita de HTML.
3. **CSS-first, com alterações mínimas de HTML/JS.** Ajustar apenas classes/marcação necessárias e a paleta das séries do Chart.js em `pacientes.js`, preservando todos os ids e atributos usados por `app.js`, `pacientes.js`, `paciente-detalhes.js` e testes. Alternativa considerada: refatorar componentes — rejeitada como escopo extra sem ganho funcional.
4. **Verde escuro para texto e verde saturado apenas para preenchimento de ações.** Textos e ícones sobre branco usam `#15803d`/`#166534`; botões primários mantêm preenchimento verde com texto branco; ações de exclusão seguem vermelho discreto sobre branco. Alternativa considerada: verde claro (`#22c55e`) para texto — rejeitada por contraste insuficiente.

## Risks / Trade-offs

- [Contraste reduzido com verde sobre branco] → Usar tons escuros (`#15803d`/`#166534`) para texto e ícones; revisar estados de foco e hover em todas as telas.
- [Regressão de RBAC por mudanças de markup] → Não renomear ids/classes; executar a suíte de testes Python e os cenários Gherkin após a alteração.
- [Specs de paleta conflitantes no repositório] → Não alterá-las nesta mudança; registrar o conflito na proposta e tratar `layout-verde-microareas` como referência visual vigente.
- [Percepção visual subjetiva da tonalidade exata] → Manter a família de verde institucional já usada, limitando decisões posteriores a ajustes de matiz dentro dessa família.

## Migration Plan

1. Ajustar os tokens e as regras em `frontend/style.css`, seguidos das alterações pontuais em HTML e na paleta do Chart.js.
2. Conferir as quatro telas (login, listagem/dashboard, formulário, detalhes) em largura desktop e mobile.
3. Executar os testes automatizados existentes (`pytest`, incluindo dashboard/microárea e cenários e2e) para confirmar que permissões e fluxos não mudaram.
4. Rollback: reverter os arquivos de frontend alterados; não há migração de dados nem mudança de estado persistido.

- **Campo Microárea no Cadastro/Edição (`frontend/` e `backend/app.py`):**
  - Adicionar campo `<select id="paciente-microarea">` (com opções como `Microárea 01`, `Microárea 02`, `Microárea 03`, `Microárea 04`, `Sem microárea`) ou `<input>` no modal/formulário de paciente.
  - Garantir que o JS de abertura do modal (novo e edição) leia/envie `microarea` no JSON para `POST /api/pacientes` e `PUT /api/pacientes/<id>`, e que o backend salve `microarea` no `INSERT` e `UPDATE` da tabela `PACIENTE`.
