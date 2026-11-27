# 02 — Stack Técnica e Padrões de Implementação

## 1. Arquitetura em Camadas
* **Frontend:** Interface web responsiva com controle de visibilidade de componentes baseado no perfil (`GESTOR`, `ACS`, `ENFERMEIRO`)[cite: 4].
* **Backend (API REST):** Camada de serviços com autenticação baseada em sessão/token, validação de esquema de entrada e middleware RBAC[cite: 4].
* **Banco de Dados Relacional:** SGBD SQL compatível com o script `docs/database-schema.sql`, garantindo integridade referencial, restrições `UNIQUE` e índices de consulta[cite: 4, 5].

## 2. Segurança (`R01`, `R08`, `R09`, `R10`)
* Senhas armazenadas em `USUARIO.senha` utilizando hash seguro (`bcrypt` ou `argon2`)[cite: 4, 5].
* Middleware `authorize(['GESTOR'])` obrigatório em todas as rotas de mutação (`POST`, `PUT`, `DELETE`) de pacientes, tratamentos e medicações[cite: 4, 5].
* Qualquer requisição sem token válido retorna `401 Unauthorized`; requisições de `ACS` ou `ENFERMEIRO` em rotas de escrita retornam `403 Forbidden`[cite: 4].

## 3. Desempenho (`R11`, `R12`)
* Listagens paginadas no servidor (`page`, `limit`) para suportar milhares de registros sem degradação de tempo de resposta[cite: 4].
* Índices B-Tree aplicados nas colunas de pesquisa (`PACIENTE.nome`, `PACIENTE.cpf`, `PACIENTE.ultima_visita`, `TRATAMENTO.id_paciente`, `MEDICACAO.id_tratamento`)[cite: 4, 5].