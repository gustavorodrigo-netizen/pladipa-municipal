# paleta-azul-vermelho Specification

## Purpose
Definir a nova identidade visual em azul e vermelho com hierarquia clara de botões destacáveis no frontend do PLADIPA Municipal.

## Requirements

### Requirement: Paleta Azul e Vermelho no Dashboard e Gráficos
A interface web DEVE utilizar azul clínico (`#1d4ed8` / `#1e40af`) como cor estrutural principal (sidebar, cabeçalhos e indicadores primários), combinada com branco (`#ffffff`), fundo claro (`#f8fafc`) e acentos em vermelho (`#dc2626`) para alertas, badges de atenção e séries contrastantes nos gráficos Chart.js.

#### Scenario: Visualização da interface atualizada
- **WHEN** o usuário autenticado acessa o dashboard e as telas de gestão
- **THEN** o menu lateral, os cards de KPIs e os gráficos circulares/de barras exibem a combinação equilibrada de azul e vermelho sobre fundo claro.

### Requirement: Hierarquia Visual de Botões Destacáveis
Os botões da interface DEVEM possuir estilos e cores distintos conforme o tipo de ação:
- **Botões de Destaque / Ação Principal** (ex.: `+ Novo Paciente`, `Salvar`, `Cadastrar`): estilo preenchido com alto contraste (azul vibrante `#2563eb` ou vermelho de destaque `#dc2626` com sombra suave e efeito hover).
- **Botões Críticos / Alerta** (ex.: `Excluir`, `Remover`, `Sair`): estilo em vermelho (`#dc2626` / `#fef2f2` com borda vermelha).
- **Botões Secundários / Consulta** (ex.: `Editar`, `Detalhes`, `Limpar Filtro`, `Cancelar`): estilo contornado (`outline`) ou neutro em cinza/azul claro para não competir com as ações principais.

#### Scenario: Diferenciação visual entre botões na mesma tela
- **WHEN** o usuário visualiza a barra de ações e as linhas da tabela de pacientes
- **THEN** os botões principais, secundários e de exclusão apresentam cores e contrastes claramente distintos entre si.
