# AGENTS.md — Governança e Diretrizes Técnicas (PLADIPA Municipal)

Este documento estabelece as regras arquiteturais, os limites de escopo, o modelo de dados e os padrões de qualidade que agentes de código e desenvolvedores devem seguir rigorosamente no repositório **PLADIPA Municipal - Plataforma Digital de Pacientes**[cite: 4].

---

## 1. Contexto do Domínio e Problema
* **Sistema:** PLADIPA Municipal — Plataforma Digital de Pacientes[cite: 4].
* **Missão:** Substituir planilhas extensas e manuais por uma plataforma centralizada e segura para cadastro, atualização, pesquisa e visualização de pacientes, seus tratamentos e suas medicações[cite: 4, 5].
* **Dores Resolvidas:** Lentidão na localização de pacientes, erros de atualização, perda de informações e duplicidade de registros[cite: 4].

---

## 2. Regras de Negócio e Segurança (RBAC) — INVIOLÁVEIS
Toda rota de API, controlador, middleware, query SQL e componente de frontend **deve** obedecer à matriz de permissões dos requisitos `R01` a `R10`[cite: 4]:

### Perfis de Acesso (`PERFIL.tipo_perfil`)
1. **`GESTOR` (Gestor das Informações):**
   * Único perfil com permissão de escrita (`INSERT`, `UPDATE`, `DELETE`)[cite: 4].
   * Funcionalidades autorizadas: `F01` (Login), `F02` (Cadastrar pacientes), `F03` (Editar paciente), `F04` (Excluir paciente), `F05` (Pesquisar paciente), `F06` (Visualizar paciente), `F07` (Filtrar pacientes), `F08` (Visualizar medicação dos pacientes) e `F09` (Adicionar/Editar/Excluir medicação dos pacientes)[cite: 4].
2. **`ACS` (Agente Comunitário de Saúde) e `ENFERMEIRO`:**
   * Perfis estritamente de consulta (`SELECT` / `GET`)[cite: 4].
   * Funcionalidades autorizadas: `F01` (Login), `F05` (Pesquisar paciente), `F06` (Visualizar paciente), `F07` (Filtrar pacientes) e `F08` (Visualizar medicação dos pacientes)[cite: 4].
   * **Proibição Absoluta (`R08`):** Perfis `ACS` e `ENFERMEIRO` são terminantemente impedidos de alterar ou excluir qualquer dado de paciente, tratamento ou medicação[cite: 4, 5].

### Defesa em Profundidade (`R09`, `R10`)
* A restrição `R08` deve ser aplicada em **duas camadas**:
  1. **Frontend:** Ocultar botões e bloquear rotas de formulários de escrita para `ACS` e `ENFERMEIRO`[cite: 4].
  2. **Backend:** Proteger todos os endpoints `POST`, `PUT`, `PATCH` e `DELETE` com middleware RBAC que valide o perfil autenticado e retorne `HTTP 403 Forbidden` para perfis não autorizados[cite: 4].

---

## 3. Fronteiras de Escopo (Proibições)
Está expressamente **proibido** implementar funcionalidades listadas como **Fora do Escopo** no Documento de Visão[cite: 4]:
* Prescrição médica (receituário ou validação clínica)[cite: 4];
* Diagnóstico médico[cite: 4];
* Agendamento de consultas[cite: 4];
* Controle financeiro[cite: 4];
* Prontuário médico completo[cite: 4];
* Qualquer fluxo que permita a `ACS` ou `ENFERMEIRO` editar registros[cite: 4].

---

## 4. Contrato do Banco de Dados (`docs/database-schema.sql`)
Seguir fielmente as 5 tabelas e atributos do Diagrama Entidade-Relacionamento (ERDPlus)[cite: 5]:
* `PERFIL` (`id_perfil`, `tipo_perfil`, `descricao`)[cite: 5]
* `USUARIO` (`id_usuario`, `nome`, `email`, `senha`, `id_perfil`)[cite: 5]
* `PACIENTE` (`id_paciente`, `nome`, `cpf`, `data_nascimento`, `sexo`, `telefone`, `endereco`, `fatores_risco`, `ultima_visita`, `id_usuario`)[cite: 5]
* `TRATAMENTO` (`id_tratamento`, `nome_tratamento`, `condicao_relacionada`, `descricao`, `orientacoes_gerais`, `id_paciente`)[cite: 5]
* `MEDICAÇÃO` (`id_medicacao`, `nome`, `principio_ativo`, `concentracao`, `forma_farmaceutica`, `dosagem`, `frequencia`, `via_administracao`, `id_tratamento`)[cite: 5]

---

## 5. Metodologia Spec-Driven (`openspec/` e `tests/e2e/features/`)
Antes de escrever código de produção, consulte as especificações em `openspec/changes/<feature>/` (`proposal.md`, `design.md`, `tasks.md`) e valide o comportamento final contra os cenários Gherkin em `tests/e2e/features/`[cite: 3].