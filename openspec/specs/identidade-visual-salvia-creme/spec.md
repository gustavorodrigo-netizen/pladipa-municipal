# identidade-visual-salvia-creme Specification

## Purpose
Definir a identidade visual oficial e única do PLADIPA Municipal: paleta Sálvia e Creme Quente, limpa, institucional e acessível, aplicada de forma consistente em todas as telas.

## Requirements

### Requirement: Paleta Sálvia e Creme Quente
A interface web DEVE utilizar a paleta oficial:
- Verde institucional (primário/ações/ênfase): `#14532d`
- Verde escuro hover: `#0f3f22`
- Verde médio/apoio: `#2f6f4e`
- Fundo da página (creme quente): `#faf8f3`
- Superfície de cards: `#fffdf9`
- Bordas suaves: `#d5e2d7` / `#cde0d1`
- Verde suave de destaque/fundo: `#e4efe6`
- Texto principal: `#1c2b22`
- Texto secundário: `#55695d`
- Alerta/exclusão: `#b91c1c` com fundos claros `#fef2f2`/`#fee2e2`

Não DEVEM ser usados azul clínico, vermelho estrutural de destaque, ou paletas antigas como identidade principal.

#### Scenario: Renderização com paleta oficial
- **WHEN** o usuário acessa qualquer tela do sistema
- **THEN** cores, superfícies e contrastes seguem a paleta Sálvia e Creme Quente.

### Requirement: Tipografia e Componentes
A interface DEVE usar tipografia `Plus Jakarta Sans` para títulos/destaques e `Inter` para texto de interface, com fallback do sistema. Botões DEVEM ter hierarquia clara:
- Primário: preenchido verde institucional, texto claro.
- Secundário: fundo claro/neutro com borda suave.
- Perigo: vermelho discreto, sem bloco pesado.

#### Scenario: Hierarquia de ações
- **WHEN** ações primárias, secundárias e de exclusão aparecem na mesma tela
- **THEN** cada tipo é visualmente distinguível por cor, borda e contraste.

### Requirement: Consistência e RBAC Visual
Todas as telas (login, painel/pacientes, formulário, detalhes) DEVEM compartilhar a mesma identidade. Controles de escrita NÃO DEVEM ser exibidos para `ACS`/`ENFERMEIRO`; a identidade visual não altera RBAC.

#### Scenario: Navegação consistente
- **WHEN** o usuário navega entre login, painel, formulário e detalhes
- **THEN** a identidade visual permanece consistente e os controles respeitam o perfil.
