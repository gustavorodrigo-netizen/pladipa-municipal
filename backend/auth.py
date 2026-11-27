"""Authentication and RBAC for PLADIPA Municipal - F01 Autenticacao.

Provides:
- password hashing/verification (bcrypt)
- POST /api/auth/login  -> validates {email, senha}, issues JWT HttpOnly cookie
- POST /api/auth/logout -> clears the session cookie
- authenticate middleware -> populates request.usuario from a valid token
- require_role(roles) middleware -> 403 Forbidden when perfil not allowed

Security (R01, R08, R09, R10):
- Senhas armazenadas com hash seguro (bcrypt).
- Rotas de mutacao exigem perfil GESTOR; ACS/ENFERMEIRO recebem 403 Forbidden.
- Requisicao sem token valido retorna 401 Unauthorized.
"""
import os
import functools
from flask import request, jsonify, make_response, current_app

import jwt
import bcrypt

from database import get_usuario_by_email

JWT_SECRET = os.environ.get("PLADIPA_JWT_SECRET", "dev-secret-change-in-production")
JWT_ALGORITHM = "HS256"
COOKIE_NAME = "pladipa_token"
COOKIE_OPTIONS = dict(
    httponly=True,
    secure=False,            # True em producao com HTTPS
    samesite="Lax",
    path="/",
)


def hash_password(senha: str) -> str:
    """Gera hash bcrypt de uma senha."""
    return bcrypt.hashpw(senha.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(senha: str, senha_hash: str) -> bool:
    """Verifica uma senha contra seu hash bcrypt."""
    try:
        return bcrypt.checkpw(senha.encode("utf-8"), senha_hash.encode("utf-8"))
    except Exception:
        return False


def create_token(usuario: dict) -> str:
    """Emite JWT contendo {id_usuario, nome, tipo_perfil, microarea}."""
    dados = dict(usuario)
    payload = {
        "id_usuario": dados["id_usuario"],
        "nome": dados["nome"],
        "tipo_perfil": dados["tipo_perfil"],
        "microarea": dados.get("microarea"),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict | None:
    """Decodifica e valida um JWT. Retorna None se invalido/expirado."""
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except Exception:
        return None


def _set_auth_cookie(response, token: str | None = None):
    """Define ou limpa o cookie de autenticação HttpOnly."""
    if token is None:
        response.delete_cookie(COOKIE_NAME, path=COOKIE_OPTIONS["path"])
    else:
        response.set_cookie(COOKIE_NAME, token, **COOKIE_OPTIONS)
    return response


def login_route():
    """POST /api/auth/login

    Body: { email, senha }
    Sucesso: 200 com { usuario } e cookie HttpOnly.
    Falha: 401 Unauthorized (credenciais invalidas).
    """
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip()
    senha = data.get("senha") or ""

    if not email or not senha:
        return jsonify({"error": "Email e senha sao obrigatorios"}), 400

    usuario = get_usuario_by_email(email)
    if usuario is None or not verify_password(senha, usuario["senha"]):
        # Resposta generica para nao revelar se o email existe
        return jsonify({"error": "Credenciais invalidas"}), 401

    token = create_token(usuario)
    response = make_response(
        jsonify({
            "message": "Autenticacao realizada com sucesso",
            "usuario": {
                "id_usuario": usuario["id_usuario"],
                "nome": usuario["nome"],
                "email": usuario["email"],
                "tipo_perfil": usuario["tipo_perfil"],
                "microarea": usuario["microarea"],
            },
        })
    )
    _set_auth_cookie(response, token)
    return response, 200


def logout_route():
    """POST /api/auth/logout -> limpa o cookie de sessao."""
    response = make_response(jsonify({"message": "Logout realizado com sucesso"}))
    _set_auth_cookie(response, None)
    return response, 200


def authenticate():
    """Middleware: popula request.usuario a partir do token valido.

    Usado como decorator ou before_request. Retorna 401 quando nao ha
    token valido (acesso anonimaco a rotas protegidas).
    """
    def decorator(f):
        @functools.wraps(f)
        def wrapper(*args, **kwargs):
            token = request.cookies.get(COOKIE_NAME)
            if not token:
                auth_header = request.headers.get("Authorization", "")
                if auth_header.startswith("Bearer "):
                    token = auth_header.split(" ", 1)[1]
            if not token:
                return jsonify({"error": "Nao autenticado"}), 401
            payload = decode_token(token)
            if payload is None:
                return jsonify({"error": "Token invalido ou expirado"}), 401
            request.usuario = {
                "id_usuario": payload.get("id_usuario"),
                "nome": payload.get("nome"),
                "tipo_perfil": payload.get("tipo_perfil"),
                "microarea": payload.get("microarea"),
            }
            return f(*args, **kwargs)
        return wrapper
    return decorator


def require_role(roles):
    """Middleware RBAC: permite apenas perfis em `roles`.

    Deve ser encapilhado apos authenticate(). ACS/ENFERMEIRO em rotas de
    escrita (GESTOR apenas) recebem 403 Forbidden (R08, R10).
    """
    def decorator(f):
        @functools.wraps(f)
        def wrapper(*args, **kwargs):
            usuario = getattr(request, "usuario", None)
            if usuario is None:
                return jsonify({"error": "Nao autenticado"}), 401
            if usuario["tipo_perfil"] not in roles:
                return jsonify({"error": "Acesso proibido"}), 403
            return f(*args, **kwargs)
        return wrapper
    return decorator
