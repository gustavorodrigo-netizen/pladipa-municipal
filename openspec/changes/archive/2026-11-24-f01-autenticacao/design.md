# Design Técnico: F01 — Autenticação
* **Endpoint:** `POST /api/auth/login` recebe `{ email, senha }`.
* **Fluxo:** Busca registro em `USUARIO` com join em `PERFIL` (`id_perfil`), verifica hash de `senha` e emite token JWT/Cookie `HttpOnly` com `{ id_usuario, nome, tipo_perfil }`[cite: 5].
* **Middleware RBAC:** `requireRole(roles: string[])` valida o token e bloqueia com `403 Forbidden` qualquer acesso não autorizado[cite: 4].