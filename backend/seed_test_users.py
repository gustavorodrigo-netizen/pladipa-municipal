"""Seed rápido de usuários de teste (F01/RBAC).

Uso (com as dependências do backend instaladas):
    python backend/seed_test_users.py

Cria, de forma idempotente, um usuário para cada perfil. Usuários com o
mesmo e-mail já cadastrado não são alterados.
"""
from auth import hash_password
from database import get_connection, init_db

SENHA_PADRAO = "Senha@123"

USUARIOS = [
    ("Gestor de Teste", "gestor@teste.pladipa.local", "GESTOR"),
    ("ACS de Teste", "acs@teste.pladipa.local", "ACS"),
    ("Enfermeiro de Teste", "enfermeiro@teste.pladipa.local", "ENFERMEIRO"),
]


def main():
    init_db()
    conn = get_connection()
    try:
        for nome, email, tipo_perfil in USUARIOS:
            perfil = conn.execute(
                "SELECT id_perfil FROM PERFIL WHERE tipo_perfil = ?",
                (tipo_perfil,),
            ).fetchone()
            if perfil is None:
                raise RuntimeError("Perfil não encontrado: " + tipo_perfil)

            existente = conn.execute(
                "SELECT id_usuario FROM USUARIO WHERE email = ?", (email,)
            ).fetchone()
            if existente is not None:
                print(f"[já existe] {tipo_perfil}: {email} (id={existente['id_usuario']})")
                continue

            cursor = conn.execute(
                """
                INSERT INTO USUARIO (nome, email, senha, id_perfil)
                VALUES (?, ?, ?, ?)
                """,
                (nome, email, hash_password(SENHA_PADRAO), perfil["id_perfil"]),
            )
            conn.commit()
            print(f"[criado] {tipo_perfil}: {email} (id={cursor.lastrowid})")

        print(f"\nSenha dos usuários criados: {SENHA_PADRAO}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
