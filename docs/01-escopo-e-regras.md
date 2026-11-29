**01 — Escopo, Requisitos e Regras de Negócio**  
**1. Contexto e Justificativa**  
Atualmente, os dados dos pacientes são mantidos em planilhas gigantes e manuais, o que causa demora nas consultas, erros de cadastro, dados desatualizados e duplicidade de registros\[cite: 4\]. O PLADIPA centraliza essas informações em uma base relacional estruturada com controle de acesso por perfil\[cite: 4\].  
**2. Escopo do Produto**  
- **Dentro do Escopo:** Login por perfil; cadastro, edição, exclusão, pesquisa e visualização de pacientes; filtros de consulta; controle de acesso por perfil; visualização e gerenciamento das medicações de cada paciente\[cite: 4\].  
- **Fora do Escopo:** Prescrição médica; diagnóstico médico; agendamento de consultas; controle financeiro; prontuário médico completo; alteração de dados por ACS/Enfermeiros\[cite: 4\].  
**3. Requisitos Funcionais e Não Funcionais**  
- **R01 (RF):** Autenticação dos usuários\[cite: 4\].  
- **R02 (RF):** Gestor cadastra pacientes\[cite: 4\].  
- **R03 (RF):** Gestor edita dados dos pacientes\[cite: 4\].  
- **R04 (RF):** Gestor exclui registros\[cite: 4\].  
- **R05 (RF):** Gestor pesquisa pacientes\[cite: 4\].  
- **R06 (RF):** ACS e Enfermeiros pesquisam pacientes\[cite: 4\].  
- **R07 (RF):** ACS e Enfermeiros apenas visualizam os dados\[cite: 4\].  
- **R08 (RF):** Impedir que ACS e Enfermeiros alterem ou excluam informações\[cite: 4\].  
- **R09 (RNF):** Autenticação e controle de acesso conforme o perfil do usuário\[cite: 4\].  
- **R10 (RNF):** Proteger informações dos pacientes contra acesso não autorizado\[cite: 4\].  
- **R11 (RNF):** Telas principais com resposta rápida durante utilização normal\[cite: 4\].  
- **R12 (RNF):** Manter dados organizados e disponíveis para consulta\[cite: 4\].  
**4. Regras de Negócio da Modelagem (ERDPlus)**  
- **RN01 (Unicidade):** O CPF do paciente (`PACIENTE.cpf`) é único e obrigatório, impedindo duplicidade de cadastros\[cite: 4, 5\].  
- **RN02 (Hierarquia Clínica Informativa):** Cada `PACIENTE` possui um ou mais registros de `TRATAMENTO` (`nome_tratamento`, `condicao_relacionada`, `descricao`, `orientacoes_gerais`), e cada `TRATAMENTO` contém suas respectivas `MEDICAÇÃO` (`nome`, `principio_ativo`, `concentracao`, `forma_farmaceutica`, `dosagem`, `frequencia`, `via_administracao`)\[cite: 5\].  
- **RN03 (Rastreabilidade):** Todo cadastro de paciente registra o `id_usuario` do `GESTOR` que o incluiu\[cite: 4, 5\].  
- RN04(CORREÇÃO): é obrigatorio que a quantidade de digito do cpf seja 11 e o formato tambem.  
