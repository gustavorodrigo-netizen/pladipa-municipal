# 03 — Especificação de Interface e Fluxos de Tela (UI Spec)

## 1. Tela de Login (`/login`) — `F01`, `R01`, `R09`
* **Componentes:** Inputs `email` e `senha` (`USUARIO`), botão `Entrar`[cite: 5].
* **Fluxo:** Autentica credenciais e armazena sessão com `tipo_perfil` (`GESTOR`, `ACS` ou `ENFERMEIRO`), redirecionando para `/pacientes`[cite: 4, 5].

## 2. Painel de Listagem e Busca (`/pacientes`) — `F02`–`F07`, `R11`, `R12`
* **Ações de Topo:** Botão `+ Novo Paciente` renderizado **somente** se `tipo_perfil === 'GESTOR'`[cite: 4, 5].
* **Busca e Filtros (`F05`, `F07`):**
  * Campo de busca rápida por `nome` ou `cpf`[cite: 4, 5].
  * Filtros combináveis por `sexo` (`M`, `F`, `O`) e intervalo de `ultima_visita`[cite: 4, 5].
* **Tabela Paginada:** Colunas `Nome`, `CPF`, `Data de Nascimento`, `Telefone`, `Última Visita` e `Ações`[cite: 5].
  * Se `ACS` ou `ENFERMEIRO`: Exibe apenas `Visualizar`[cite: 4].
  * Se `GESTOR`: Exibe `Visualizar`, `Editar` e `Excluir`[cite: 4].

## 3. Formulário de Paciente (`/pacientes/novo` e `/pacientes/:id/editar`) — `F02`, `F03`
* **Acesso:** Exclusivo `GESTOR`[cite: 4].
* **Campos (`PACIENTE`):** `nome`, `cpf` (11 dígitos, único), `data_nascimento`, `sexo`, `telefone`, `endereco`, `fatores_risco` e `ultima_visita`[cite: 5].

## 4. Detalhes do Paciente, Tratamentos e Medicações (`/pacientes/:id`) — `F06`, `F08`, `F09`
* **Cartão de Dados Cadastrais:** Exibe todos os atributos de `PACIENTE` em modo leitura[cite: 4, 5].
* **Seção de Tratamentos e Medicações:**
  * Lista cada `TRATAMENTO` (`nome_tratamento`, `condicao_relacionada`, `descricao`, `orientacoes_gerais`)[cite: 5].
  * Dentro de cada tratamento, exibe a tabela/lista de `MEDICAÇÃO` (`nome`, `principio_ativo`, `concentracao`, `forma_farmaceutica`, `dosagem`, `frequencia`, `via_administracao`)[cite: 5].
  * **Visão `ACS` / `ENFERMEIRO` (`F08`, `R07`, `R08`):** Somente leitura, sem botões de criação, edição ou exclusão[cite: 4].
  * **Visão `GESTOR` (`F09`):** Botão `+ Novo Tratamento`, botão `+ Adicionar Medicação` por tratamento, e ações `Editar` / `Excluir` em cada item[cite: 4, 5].