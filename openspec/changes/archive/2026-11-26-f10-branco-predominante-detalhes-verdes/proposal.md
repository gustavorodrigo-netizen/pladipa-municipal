# Proposta: Identidade Visual Branco Predominante com Detalhes Verdes (F10)

## Why

A interface atual usa o verde como bloco estrutural grande (sidebar verde e fundo esverdeado), o que pesa visualmente em telas de leitura e conferência de dados clínicos. Uma identidade predominantemente branca, com o verde restrito a detalhes, traz leveza e foco ao conteúdo sem perder o reconhecimento institucional do PLADIPA Municipal.

## What Changes

- Substituir a sidebar verde por superfície branca/clara, com o verde aplicado a detalhes (borda lateral, ícones, item ativo, avatar e botão de sair) nas telas autenticadas.
- Unificar fundo de páginas, cards, cabeçalhos, filtros, tabelas e modais em branco ou branco-quente, mantendo acentos verdes em títulos, ícones, botão primário, bordas de foco e séries dos gráficos.
- Estender a mesma identidade à tela de login, ao formulário de pacientes e à tela de detalhes/tratamentos/medicações, preservando contraste, hierarquia e estados de foco/hover.
- Atualizar a especificação visual vigente para descrever o novo padrão em todas as telas.
- **Não há mudanças funcionais:** RBAC (`GESTOR` vs `ACS`/`ENFERMEIRO`), F01–F09, dados, endpoints e fluxos permanecem intactos.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `layout-verde-microareas`: atualizar o requisito "Layout Clínico em Paleta Verde e Branca" para descrever o padrão branco predominante com detalhes verdes e estender a identidade ao login, ao dashboard/listagem, aos formulários e aos detalhes, sem alterar os requisitos de seed e RBAC por microárea.

## Impact

- `frontend/style.css`: variáveis de cor, sidebar, topbar, cards, botões, tabelas, modais, estados de foco e sombras.
- `frontend/pacientes.html`, `frontend/paciente-form.html`, `frontend/paciente-detalhes.html`, `frontend/login.html`: ajustes de classes/marcação estrutural quando necessários, preservando ids e atributos usados pelos scripts e testes.
- `frontend/pacientes.js`: paleta das séries do Chart.js, se necessário para manter os detalhes verdes sobre fundo branco.
- `openspec/specs/layout-verde-microareas/spec.md`: atualizado via delta de spec desta mudança.
- Nenhuma alteração em `backend/`, contrato de API, banco de dados ou regras de permissão.

Conflito preexistente sinalizado: as specs `paleta-azul-vermelho` e `paleta-clinica-basica` descrevem paletas já superadas pela implementação atual (verde/branca). Esta mudança não as revisa; trata `layout-verde-microareas` como a especificação visual vigente e não resolve esse conflito histórico.
