"""Database layer for PLADIPA Municipal."""
import sqlite3
import os
from datetime import date

import bcrypt

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(PROJECT_ROOT, "pladipa.db")

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS PERFIL (
    id_perfil INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo_perfil VARCHAR(50) NOT NULL UNIQUE,
    descricao VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS USUARIO (
    id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    id_perfil INT NOT NULL,
    microarea VARCHAR(80),
    FOREIGN KEY (id_perfil) REFERENCES PERFIL(id_perfil)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_usuario_email ON USUARIO(email);
CREATE INDEX IF NOT EXISTS idx_usuario_perfil ON USUARIO(id_perfil);

CREATE TABLE IF NOT EXISTS PACIENTE (
    id_paciente INTEGER PRIMARY KEY AUTOINCREMENT,
    nome VARCHAR(150) NOT NULL,
    cpf VARCHAR(11) NOT NULL UNIQUE,
    data_nascimento DATE NOT NULL,
    sexo CHAR(1) NOT NULL CHECK (sexo IN ('M', 'F', 'O')),
    telefone VARCHAR(20),
    endereco VARCHAR(255),
    fatores_risco TEXT,
    ultima_visita DATE,
    id_usuario INT NOT NULL,
    microarea VARCHAR(80),
    FOREIGN KEY (id_usuario) REFERENCES USUARIO(id_usuario)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_paciente_nome ON PACIENTE(nome);
CREATE INDEX IF NOT EXISTS idx_paciente_nome_busca ON PACIENTE(nome COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_paciente_cpf ON PACIENTE(cpf);
CREATE INDEX IF NOT EXISTS idx_paciente_sexo ON PACIENTE(sexo);
CREATE INDEX IF NOT EXISTS idx_paciente_ultima_visita ON PACIENTE(ultima_visita);

CREATE TABLE IF NOT EXISTS TRATAMENTO (
    id_tratamento INTEGER PRIMARY KEY AUTOINCREMENT,
    nome_tratamento VARCHAR(150) NOT NULL,
    condicao_relacionada VARCHAR(150),
    descricao TEXT,
    orientacoes_gerais TEXT,
    id_paciente INT NOT NULL,
    FOREIGN KEY (id_paciente) REFERENCES PACIENTE(id_paciente)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS MEDICACAO (
    id_medicacao INTEGER PRIMARY KEY AUTOINCREMENT,
    nome VARCHAR(150) NOT NULL,
    principio_ativo VARCHAR(150),
    concentracao VARCHAR(80),
    forma_farmaceutica VARCHAR(80),
    dosagem VARCHAR(80) NOT NULL,
    frequencia VARCHAR(100) NOT NULL,
    via_administracao VARCHAR(80),
    id_tratamento INT NOT NULL,
    FOREIGN KEY (id_tratamento) REFERENCES TRATAMENTO(id_tratamento)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tratamento_paciente ON TRATAMENTO(id_paciente);
CREATE INDEX IF NOT EXISTS idx_medicacao_tratamento ON MEDICACAO(id_tratamento);
"""

SEED_PERFIS = [
    ("GESTOR", "Gestor das Informações: cadastra, edita, exclui e consulta pacientes, tratamentos e medicações."),
    ("ACS", "Agente Comunitário de Saúde: pesquisa, filtra e visualiza pacientes, tratamentos e medicações."),
    ("ENFERMEIRO", "Enfermeiro: pesquisa, filtra e visualiza pacientes, tratamentos e medicações."),
]

SENHA_SEED = "Senha@123"

SEED_USUARIOS = [
    ("Gestor das Informações", "gestor@pladipa.gov.br", "GESTOR", None),
    ("Enfermeira Municipal", "enfermeiro@pladipa.gov.br", "ENFERMEIRO", None),
    ("Agente Comunitário 01", "acs1@pladipa.gov.br", "ACS", "Microárea 01"),
    ("Agente Comunitário 02", "acs2@pladipa.gov.br", "ACS", "Microárea 02"),
]


def _paciente_exemplo(nome, cpf, nascimento, sexo, microarea, condicao,
                      medicacoes, telefone=None, endereco=None, fatores=None,
                      visita="2026-11-10"):
    return {
        "nome": nome,
        "cpf": cpf,
        "data_nascimento": nascimento,
        "sexo": sexo,
        "telefone": telefone,
        "endereco": endereco,
        "fatores_risco": fatores,
        "ultima_visita": visita,
        "microarea": microarea,
        "condicao": condicao,
        "nome_tratamento": "Acompanhamento de " + condicao,
        "medicacoes": medicacoes,
    }


SEED_PACIENTES = [
    _paciente_exemplo(
        "Ana Paula Souza", "39053344705", "1982-03-14", "F", "Microárea 01",
        "Hipertensão",
        [("Losartana", "Losartana", "50 mg", "Comprimido", "1 comp", "1x dia", "Oral")],
        "(61) 99901-1001", "Rua das Palmeiras, 12", "Tabagismo", "2026-11-18",
    ),
    _paciente_exemplo(
        "Carlos Eduardo Lima", "16899535009", "1970-09-22", "M", "Microárea 01",
        "Diabetes tipo 2",
        [("Metformina", "Metformina", "850 mg", "Comprimido", "1 comp", "2x dia", "Oral")],
        "(61) 99901-1002", "Rua do Comércio, 45", "Sedentarismo", "2026-11-12",
    ),
    _paciente_exemplo(
        "Maria das Graças", "04548728904", "1958-12-05", "F", "Microárea 01",
        "Hipertensão",
        [("Anlodipino", "Anlodipino", "5 mg", "Comprimido", "1 comp", "1x dia", "Oral")],
        "(61) 99901-1003", "Av. Central, 210", "Obesidade", "2026-11-05",
    ),
    _paciente_exemplo(
        "João Batista Pereira", "52998224725", "1965-06-18", "M", "Microárea 02",
        "Asma",
        [("Salbutamol", "Salbutamol", "100 mcg", "Inalador", "2 jatos", "4x dia", "Inalatória")],
        "(61) 99902-2001", "Rua da Saúde, 78", None, "2026-11-20",
    ),
    _paciente_exemplo(
        "Luciana Ferreira", "25360103014", "1990-01-30", "F", "Microárea 02",
        "Diabetes tipo 2",
        [("Insulina glargina", "Insulina", "100 UI/mL", "Solução", "10 UI", "1x dia", "Subcutânea")],
        "(61) 99902-2002", "Rua Nova, 33", "Histórico familiar", "2026-11-16",
    ),
    _paciente_exemplo(
        "Pedro Henrique Alves", "28717222067", "1978-07-11", "M", "Microárea 02",
        "Hipertensão",
        [("Enalapril", "Enalapril", "10 mg", "Comprimido", "1 comp", "2x dia", "Oral")],
        "(61) 99902-2003", "Rua Bela Vista, 9", "Tabagismo", "2026-11-09",
    ),
    _paciente_exemplo(
        "Sofia Martins", "12345678909", "2001-04-25", "F", "Microárea 03",
        "Asma",
        [("Budesonida", "Budesonida", "200 mcg", "Inalador", "1 jato", "2x dia", "Inalatória")],
        "(61) 99903-3001", "Rua do Lago, 64", "Rinite alérgica", "2026-11-22",
    ),
    _paciente_exemplo(
        "Raimundo Nonato", "11144477735", "1949-10-08", "M", "Microárea 03",
        "Diabetes tipo 2",
        [("Glibenclamida", "Glibenclamida", "5 mg", "Comprimido", "1 comp", "1x dia", "Oral")],
        "(61) 99903-3002", "Av. Brasil, 502", "Polimedicação", "2026-11-03",
    ),
]


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(seed_exemplo=True):
    conn = get_connection()
    try:
        conn.executescript(SCHEMA_SQL)

        colunas_usuario = {
            linha["name"] for linha in conn.execute("PRAGMA table_info(USUARIO)")
        }
        if "microarea" not in colunas_usuario:
            conn.execute("ALTER TABLE USUARIO ADD COLUMN microarea VARCHAR(80)")

        colunas_paciente = {
            linha["name"] for linha in conn.execute("PRAGMA table_info(PACIENTE)")
        }
        if "microarea" not in colunas_paciente:
            conn.execute("ALTER TABLE PACIENTE ADD COLUMN microarea VARCHAR(80)")

        conn.execute("CREATE INDEX IF NOT EXISTS idx_usuario_microarea ON USUARIO(microarea)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_paciente_microarea ON PACIENTE(microarea)")

        cur = conn.cursor()
        for tipo, descricao in SEED_PERFIS:
            cur.execute(
                "INSERT OR IGNORE INTO PERFIL (tipo_perfil, descricao) VALUES (?, ?)",
                (tipo, descricao),
            )
        conn.commit()
    finally:
        conn.close()

    if seed_exemplo:
        seed_dados_exemplo()


def seed_dados_exemplo():
    conn = get_connection()
    try:
        senha_hash = bcrypt.hashpw(
            SENHA_SEED.encode("utf-8"), bcrypt.gensalt()
        ).decode("utf-8")

        for nome, email, tipo, microarea in SEED_USUARIOS:
            perfil = conn.execute(
                "SELECT id_perfil FROM PERFIL WHERE tipo_perfil = ?", (tipo,)
            ).fetchone()
            if perfil is None:
                continue
            conn.execute(
                """
                INSERT OR IGNORE INTO USUARIO
                    (nome, email, senha, id_perfil, microarea)
                VALUES (?, ?, ?, ?, ?)
                """,
                (nome, email, senha_hash, perfil["id_perfil"], microarea),
            )

        responsavel = conn.execute(
            "SELECT id_usuario FROM USUARIO WHERE email = ?",
            ("gestor@pladipa.gov.br",),
        ).fetchone()
        if responsavel is None:
            responsavel = conn.execute(
                "SELECT id_usuario FROM USUARIO ORDER BY id_usuario LIMIT 1"
            ).fetchone()
        if responsavel is None:
            return
        id_responsavel = responsavel["id_usuario"]

        for paciente in SEED_PACIENTES:
            existente = conn.execute(
                "SELECT id_paciente FROM PACIENTE WHERE cpf = ?", (paciente["cpf"],)
            ).fetchone()
            if existente is None:
                cur = conn.execute(
                    """
                    INSERT INTO PACIENTE
                        (nome, cpf, data_nascimento, sexo, telefone, endereco,
                         fatores_risco, ultima_visita, id_usuario, microarea)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        paciente["nome"], paciente["cpf"],
                        paciente["data_nascimento"], paciente["sexo"],
                        paciente["telefone"], paciente["endereco"],
                        paciente["fatores_risco"], paciente["ultima_visita"],
                        id_responsavel, paciente["microarea"],
                    ),
                )
                id_paciente = cur.lastrowid
            else:
                id_paciente = existente["id_paciente"]

            tratamento = conn.execute(
                """
                SELECT id_tratamento FROM TRATAMENTO
                WHERE id_paciente = ? AND nome_tratamento = ?
                """,
                (id_paciente, paciente["nome_tratamento"]),
            ).fetchone()
            if tratamento is None:
                cur = conn.execute(
                    """
                    INSERT INTO TRATAMENTO
                        (nome_tratamento, condicao_relacionada, descricao,
                         orientacoes_gerais, id_paciente)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        paciente["nome_tratamento"], paciente["condicao"],
                        "Acompanhamento longitudinal pela equipe da atenção básica.",
                        "Registrar evolução clínica e adesão às medicações em cada visita.",
                        id_paciente,
                    ),
                )
                id_tratamento = cur.lastrowid
            else:
                id_tratamento = tratamento["id_tratamento"]

            for nome, principio, concentracao, forma, dosagem, frequencia, via in paciente["medicacoes"]:
                existe = conn.execute(
                    "SELECT 1 FROM MEDICACAO WHERE id_tratamento = ? AND nome = ?",
                    (id_tratamento, nome),
                ).fetchone()
                if existe is None:
                    conn.execute(
                        """
                        INSERT INTO MEDICACAO
                            (nome, principio_ativo, concentracao, forma_farmaceutica,
                             dosagem, frequencia, via_administracao, id_tratamento)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (nome, principio, concentracao, forma, dosagem,
                         frequencia, via, id_tratamento),
                    )
        conn.commit()
    finally:
        conn.close()


def get_perfil_by_tipo(tipo_perfil):
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT id_perfil, tipo_perfil, descricao FROM PERFIL WHERE tipo_perfil = ?",
            (tipo_perfil,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def get_usuario_by_email(email):
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            SELECT u.id_usuario, u.nome, u.email, u.senha, u.id_perfil,
                   u.microarea, p.tipo_perfil, p.descricao
            FROM USUARIO u
            JOIN PERFIL p ON u.id_perfil = p.id_perfil
            WHERE u.email = ?
            """,
            (email,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def create_usuario(nome, email, senha_hash, id_perfil, microarea=None):
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO USUARIO (nome, email, senha, id_perfil, microarea)
            VALUES (?, ?, ?, ?, ?)
            """,
            (nome, email, senha_hash, id_perfil, microarea),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def get_paciente_by_cpf(cpf):
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT * FROM PACIENTE WHERE cpf = ?",
            (cpf,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def create_paciente(nome, cpf, data_nascimento, sexo, telefone, endereco,
                    fatores_risco, ultima_visita, id_usuario, microarea=None):
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO PACIENTE
                (nome, cpf, data_nascimento, sexo, telefone, endereco,
                 fatores_risco, ultima_visita, id_usuario, microarea)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (nome, cpf, data_nascimento, sexo, telefone, endereco,
             fatores_risco, ultima_visita, id_usuario, microarea),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def get_paciente_by_id(id_paciente):
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT * FROM PACIENTE WHERE id_paciente = ?",
            (id_paciente,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def _subtrair_anos(data_ref, anos):
    try:
        return data_ref.replace(year=data_ref.year - anos)
    except ValueError:
        return data_ref.replace(month=2, day=28, year=data_ref.year - anos)


def _escapar_like(texto):
    return (
        texto.replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )


def get_filtros_opcoes(microarea=None):
    """Retorna listas distintas para popular os seletores de filtro."""
    parametros = [microarea] if microarea is not None else []
    where_pac = "WHERE COALESCE(p.microarea, '') = ?" if microarea is not None else ""

    conn = get_connection()
    try:
        microareas = [
            row[0] for row in conn.execute(
                """
                SELECT DISTINCT TRIM(microarea) AS val
                FROM PACIENTE
                WHERE microarea IS NOT NULL AND TRIM(microarea) != ''
                ORDER BY val COLLATE NOCASE
                """
            ).fetchall()
        ]

        tratamentos = [
            row[0] for row in conn.execute(
                f"""
                SELECT DISTINCT TRIM(t.nome_tratamento) AS val
                FROM TRATAMENTO t
                JOIN PACIENTE p ON p.id_paciente = t.id_paciente
                {where_pac}
                {"AND" if where_pac else "WHERE"} t.nome_tratamento IS NOT NULL AND TRIM(t.nome_tratamento) != ''
                ORDER BY val COLLATE NOCASE
                """,
                parametros,
            ).fetchall()
        ]

        medicacoes = [
            row[0] for row in conn.execute(
                f"""
                SELECT DISTINCT TRIM(m.nome) AS val
                FROM MEDICACAO m
                JOIN TRATAMENTO t ON t.id_tratamento = m.id_tratamento
                JOIN PACIENTE p ON p.id_paciente = t.id_paciente
                {where_pac}
                {"AND" if where_pac else "WHERE"} m.nome IS NOT NULL AND TRIM(m.nome) != ''
                ORDER BY val COLLATE NOCASE
                """,
                parametros,
            ).fetchall()
        ]

        fatores_raw = conn.execute(
            f"""
            SELECT DISTINCT TRIM(p.fatores_risco) AS val
            FROM PACIENTE p
            {where_pac}
            {"AND" if where_pac else "WHERE"} p.fatores_risco IS NOT NULL AND TRIM(p.fatores_risco) != ''
            """,
            parametros,
        ).fetchall()

        fatores_set = set()
        for row in fatores_raw:
            for item in row[0].split(","):
                limpo = item.strip()
                if limpo:
                    fatores_set.add(limpo)

        return {
            "microareas": microareas,
            "tratamentos": tratamentos,
            "medicacoes": medicacoes,
            "fatores_risco": sorted(fatores_set, key=lambda x: x.lower()),
        }
    finally:
        conn.close()


def list_pacientes(q=None, sexo=None, ultima_visita=None,
                   ultima_visita_inicio=None, ultima_visita_fim=None,
                   microarea=None, faixa_etaria=None, tratamento=None,
                   medicacao=None, fator_risco=None, page=1, limit=20):
    """Lista pacientes com busca, filtros combináveis e paginação no servidor."""
    condicoes = []
    params = []

    termo = (q or "").strip()
    if termo:
        busca = []
        prefixo = _escapar_like(termo) + "%"
        busca.append("p.nome COLLATE NOCASE LIKE ? ESCAPE '\\'")
        params.append(prefixo)

        digitos = "".join(ch for ch in termo if ch.isdigit())
        if digitos:
            busca.append("p.cpf LIKE ?")
            params.append(digitos + "%")

        condicoes.append("(" + " OR ".join(busca) + ")")

    if sexo:
        condicoes.append("p.sexo = ?")
        params.append(sexo)

    if ultima_visita:
        condicoes.append("p.ultima_visita = ?")
        params.append(ultima_visita)
    else:
        if ultima_visita_inicio:
            condicoes.append("p.ultima_visita >= ?")
            params.append(ultima_visita_inicio)
        if ultima_visita_fim:
            condicoes.append("p.ultima_visita <= ?")
            params.append(ultima_visita_fim)

    if microarea is not None:
        condicoes.append("COALESCE(p.microarea, '') = ?")
        params.append(microarea)

    if faixa_etaria:
        hoje = date.today()
        if faixa_etaria == "0-17":
            limite_min = _subtrair_anos(hoje, 18)
            condicoes.append("p.data_nascimento > ?")
            params.append(limite_min.isoformat())
        elif faixa_etaria == "18-39":
            limite_max = _subtrair_anos(hoje, 18)
            limite_min = _subtrair_anos(hoje, 40)
            condicoes.append("p.data_nascimento <= ? AND p.data_nascimento > ?")
            params.extend([limite_max.isoformat(), limite_min.isoformat()])
        elif faixa_etaria == "40-59":
            limite_max = _subtrair_anos(hoje, 40)
            limite_min = _subtrair_anos(hoje, 60)
            condicoes.append("p.data_nascimento <= ? AND p.data_nascimento > ?")
            params.extend([limite_max.isoformat(), limite_min.isoformat()])
        elif faixa_etaria == "60+":
            limite_max = _subtrair_anos(hoje, 60)
            condicoes.append("p.data_nascimento <= ?")
            params.append(limite_max.isoformat())

    if tratamento:
        condicoes.append(
            """
            EXISTS (
                SELECT 1 FROM TRATAMENTO t
                WHERE t.id_paciente = p.id_paciente
                  AND (t.nome_tratamento COLLATE NOCASE LIKE ? ESCAPE '\\'
                       OR t.condicao_relacionada COLLATE NOCASE LIKE ? ESCAPE '\\')
            )
            """
        )
        padrao_trat = "%" + _escapar_like(tratamento.strip()) + "%"
        params.extend([padrao_trat, padrao_trat])

    if medicacao:
        condicoes.append(
            """
            EXISTS (
                SELECT 1 FROM MEDICACAO m
                JOIN TRATAMENTO t ON t.id_tratamento = m.id_tratamento
                WHERE t.id_paciente = p.id_paciente
                  AND m.nome COLLATE NOCASE LIKE ? ESCAPE '\\'
            )
            """
        )
        padrao_med = "%" + _escapar_like(medicacao.strip()) + "%"
        params.append(padrao_med)

    if fator_risco:
        condicoes.append("p.fatores_risco COLLATE NOCASE LIKE ? ESCAPE '\\'")
        params.append("%" + _escapar_like(fator_risco.strip()) + "%")

    where = (" WHERE " + " AND ".join(condicoes)) if condicoes else ""
    offset = (page - 1) * limit

    conn = get_connection()
    try:
        total = conn.execute(
            "SELECT COUNT(*) FROM PACIENTE p" + where, params
        ).fetchone()[0]
        cur = conn.execute(
            """
            SELECT p.id_paciente, p.nome, p.cpf, p.data_nascimento, p.sexo, p.telefone,
                   p.endereco, p.fatores_risco, p.ultima_visita, p.id_usuario, p.microarea
            FROM PACIENTE p
            """
            + where
            + " ORDER BY p.nome COLLATE NOCASE, p.id_paciente LIMIT ? OFFSET ?",
            params + [limit, offset],
        )
        return cur.fetchall(), total
    finally:
        conn.close()


def update_paciente(id_paciente, nome, cpf, data_nascimento, sexo, telefone,
                    endereco, fatores_risco, ultima_visita, microarea=None):
    conn = get_connection()
    try:
        conn.execute(
            """
            UPDATE PACIENTE
               SET nome = ?, cpf = ?, data_nascimento = ?, sexo = ?,
                   telefone = ?, endereco = ?, fatores_risco = ?,
                   ultima_visita = ?, microarea = COALESCE(?, microarea)
             WHERE id_paciente = ?
            """,
            (nome, cpf, data_nascimento, sexo, telefone, endereco,
             fatores_risco, ultima_visita, microarea, id_paciente),
        )
        conn.commit()
    finally:
        conn.close()


def delete_paciente(id_paciente):
    conn = get_connection()
    try:
        conn.execute(
            "DELETE FROM PACIENTE WHERE id_paciente = ?",
            (id_paciente,),
        )
        conn.commit()
    finally:
        conn.close()


def list_tratamentos_with_medicacoes(id_paciente):
    conn = get_connection()
    try:
        linhas = conn.execute(
            """
            SELECT t.id_tratamento, t.nome_tratamento, t.condicao_relacionada,
                   t.descricao, t.orientacoes_gerais, t.id_paciente,
                   m.id_medicacao, m.nome, m.principio_ativo, m.concentracao,
                   m.forma_farmaceutica, m.dosagem, m.frequencia,
                   m.via_administracao
            FROM TRATAMENTO t
            LEFT JOIN MEDICACAO m ON m.id_tratamento = t.id_tratamento
            WHERE t.id_paciente = ?
            ORDER BY t.nome_tratamento COLLATE NOCASE, t.id_tratamento,
                     m.nome COLLATE NOCASE, m.id_medicacao
            """,
            (id_paciente,),
        ).fetchall()
    finally:
        conn.close()

    tratamentos = []
    por_id = {}
    for linha in linhas:
        dados = dict(linha)
        id_tratamento = dados.pop("id_tratamento")
        tratamento = por_id.get(id_tratamento)
        if tratamento is None:
            tratamento = {
                "id_tratamento": id_tratamento,
                "nome_tratamento": dados["nome_tratamento"],
                "condicao_relacionada": dados["condicao_relacionada"],
                "descricao": dados["descricao"],
                "orientacoes_gerais": dados["orientacoes_gerais"],
                "id_paciente": dados["id_paciente"],
                "medicacoes": [],
            }
            por_id[id_tratamento] = tratamento
            tratamentos.append(tratamento)

        if dados["id_medicacao"] is not None:
            tratamento["medicacoes"].append({
                "id_medicacao": dados["id_medicacao"],
                "nome": dados["nome"],
                "principio_ativo": dados["principio_ativo"],
                "concentracao": dados["concentracao"],
                "forma_farmaceutica": dados["forma_farmaceutica"],
                "dosagem": dados["dosagem"],
                "frequencia": dados["frequencia"],
                "via_administracao": dados["via_administracao"],
            })

    return tratamentos


def get_tratamento_by_id(id_tratamento):
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT * FROM TRATAMENTO WHERE id_tratamento = ?",
            (id_tratamento,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def create_tratamento(id_paciente, nome_tratamento, condicao_relacionada,
                      descricao, orientacoes_gerais):
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO TRATAMENTO
                (nome_tratamento, condicao_relacionada, descricao,
                 orientacoes_gerais, id_paciente)
            VALUES (?, ?, ?, ?, ?)
            """,
            (nome_tratamento, condicao_relacionada, descricao,
             orientacoes_gerais, id_paciente),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def update_tratamento(id_tratamento, nome_tratamento, condicao_relacionada,
                      descricao, orientacoes_gerais):
    conn = get_connection()
    try:
        conn.execute(
            """
            UPDATE TRATAMENTO
               SET nome_tratamento = ?, condicao_relacionada = ?,
                   descricao = ?, orientacoes_gerais = ?
             WHERE id_tratamento = ?
            """,
            (nome_tratamento, condicao_relacionada, descricao,
             orientacoes_gerais, id_tratamento),
        )
        conn.commit()
    finally:
        conn.close()


def delete_tratamento(id_tratamento):
    conn = get_connection()
    try:
        conn.execute(
            "DELETE FROM TRATAMENTO WHERE id_tratamento = ?",
            (id_tratamento,),
        )
        conn.commit()
    finally:
        conn.close()


def get_medicacao_by_id(id_medicacao):
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT * FROM MEDICACAO WHERE id_medicacao = ?",
            (id_medicacao,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def create_medicacao(id_tratamento, nome, principio_ativo, concentracao,
                     forma_farmaceutica, dosagem, frequencia, via_administracao):
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO MEDICACAO
                (nome, principio_ativo, concentracao, forma_farmaceutica,
                 dosagem, frequencia, via_administracao, id_tratamento)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (nome, principio_ativo, concentracao, forma_farmaceutica,
             dosagem, frequencia, via_administracao, id_tratamento),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def update_medicacao(id_medicacao, nome, principio_ativo, concentracao,
                     forma_farmaceutica, dosagem, frequencia, via_administracao):
    conn = get_connection()
    try:
        conn.execute(
            """
            UPDATE MEDICACAO
               SET nome = ?, principio_ativo = ?, concentracao = ?,
                   forma_farmaceutica = ?, dosagem = ?, frequencia = ?,
                   via_administracao = ?
             WHERE id_medicacao = ?
            """,
            (nome, principio_ativo, concentracao, forma_farmaceutica,
             dosagem, frequencia, via_administracao, id_medicacao),
        )
        conn.commit()
    finally:
        conn.close()


def delete_medicacao(id_medicacao):
    conn = get_connection()
    try:
        conn.execute(
            "DELETE FROM MEDICACAO WHERE id_medicacao = ?",
            (id_medicacao,),
        )
        conn.commit()
    finally:
        conn.close()


def get_dashboard_resumo(microarea=None):
    """Totais e agrupamentos de PACIENTE, TRATAMENTO e MEDICACAO."""
    parametros = [microarea] if microarea is not None else []
    where_paciente = (
        "WHERE COALESCE(microarea, '') = ?" if microarea is not None else ""
    )
    where_vinculado = (
        "WHERE COALESCE(p.microarea, '') = ?" if microarea is not None else ""
    )

    conn = get_connection()
    try:
        totais = dict(conn.execute(
            f"""
            SELECT
                (SELECT COUNT(*) FROM PACIENTE {where_paciente}) AS pacientes,
                (SELECT COUNT(*) FROM TRATAMENTO t
                   JOIN PACIENTE p ON p.id_paciente = t.id_paciente
                   {where_vinculado}) AS tratamentos,
                (SELECT COUNT(*) FROM MEDICACAO m
                   JOIN TRATAMENTO t ON t.id_tratamento = m.id_tratamento
                   JOIN PACIENTE p ON p.id_paciente = t.id_paciente
                   {where_vinculado}) AS medicacoes
            """,
            parametros * 3,
        ).fetchone())

        por_sexo = conn.execute(
            f"""
            SELECT CASE sexo
                       WHEN 'M' THEN 'Masculino'
                       WHEN 'F' THEN 'Feminino'
                       WHEN 'O' THEN 'Outro'
                   END AS categoria,
                   COUNT(*) AS quantidade
            FROM PACIENTE
            {where_paciente}
            GROUP BY sexo
            ORDER BY quantidade DESC, categoria COLLATE NOCASE
            """,
            parametros,
        ).fetchall()

        por_condicao = conn.execute(
            f"""
            SELECT COALESCE(NULLIF(TRIM(t.condicao_relacionada), ''),
                            'Não informada') AS categoria,
                   COUNT(*) AS quantidade
            FROM TRATAMENTO t
            JOIN PACIENTE p ON p.id_paciente = t.id_paciente
            {where_vinculado}
            GROUP BY categoria
            ORDER BY quantidade DESC, categoria COLLATE NOCASE
            """,
            parametros,
        ).fetchall()

        por_medicacao = conn.execute(
            f"""
            SELECT COALESCE(NULLIF(TRIM(m.nome), ''),
                            'Não informada') AS categoria,
                   COUNT(*) AS quantidade
            FROM MEDICACAO m
            JOIN TRATAMENTO t ON t.id_tratamento = m.id_tratamento
            JOIN PACIENTE p ON p.id_paciente = t.id_paciente
            {where_vinculado}
            GROUP BY categoria
            ORDER BY quantidade DESC, categoria COLLATE NOCASE
            """,
            parametros,
        ).fetchall()
    finally:
        conn.close()

    def agrupar(linhas):
        return [
            {"categoria": linha["categoria"], "quantidade": linha["quantidade"]}
            for linha in linhas
        ]

    return {
        "totais": totais,
        "agrupamentos": {
            "pacientes_por_sexo": agrupar(por_sexo),
            "tratamentos_por_condicao": agrupar(por_condicao),
            "medicacoes_por_nome": agrupar(por_medicacao),
            "medicacoes_por_forma_farmaceutica": agrupar(por_medicacao),
        },
    }
