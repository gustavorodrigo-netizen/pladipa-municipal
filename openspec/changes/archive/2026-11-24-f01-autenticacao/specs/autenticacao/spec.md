# Especificação: Autenticação e Controle de Acesso por Perfil (F01)

## Requisitos

### Requisito: Autenticação de Usuários (R01, R09, R10)
O sistema DEVE autenticar os usuários (`USUARIO`) através de credenciais válidas (`email` e `senha`) e associar a sessão ao seu respectivo perfil (`PERFIL.tipo_perfil`: `GESTOR`, `ACS` ou `ENFERMEIRO`), protegendo as informações contra acesso não autorizado[cite: 4, 5].

#### Cenário: Login com credenciais válidas
- **QUANDO** um usuário envia `email` e `senha` válidos para `POST /api/auth/login`[cite: 5]
- **ENTÃO** o sistema autentica o usuário, identifica seu `tipo_perfil` (`GESTOR`, `ACS` ou `ENFERMEIRO`) e inicia uma sessão autenticada[cite: 4, 5].

#### Cenário: Tentativa de acesso com credenciais inválidas
- **QUANDO** um usuário envia `email` inexistente ou `senha` incorreta[cite: 5]
- **ENTÃO** o sistema rejeita a autenticação com status `401 Unauthorized` e impede o acesso às rotas internas[cite: 4].

#### Cenário: Acesso anônimo a rotas protegidas
- **QUANDO** uma requisição sem sessão/token válido tenta acessar `/pacientes` ou `/api/pacientes`[cite: 4]
- **ENTÃO** o sistema bloqueia o acesso e redireciona para `/login` (ou retorna `401 Unauthorized` na API)[cite: 4].