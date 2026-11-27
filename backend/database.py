"""Database layer for PLADIPA Municipal - F01 Autenticacao.

Initializes the relational schema from docs/database-schema.sql, seeds the
initial profiles (GESTOR, ACS, ENFERMEIRO) and, on startup, loads idempotent
example data (usuarios, pacientes por microarea, tratamentos e medicacoes).
"""
import sqlite3
import os

import bcrypt

# Resolve the project root (parent of backend/)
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
-- Busca textual (F05): permite LIKE por prefixo case-insensitive usando índice.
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

# nome, email, perfil, microarea vinculada (None para GESTOR/ENFERMEIRO)
SEED_USUARIOS = [
    ("Gestor das Informações", "gestor@pladipa.gov.br", "GESTOR", None),
    ("Enfermeira Municipal", "enfermeiro@pladipa.gov.br", "ENFERMEIRO", None),
    ("Agente Comunitário 01", "acs1@pladipa.gov.br", "ACS", "Microárea 01"),
    ("Agente Comunitário 02", "acs2@pladipa.gov.br", "ACS", "Microárea 02"),
]


def _paciente_exemplo(nome, cpf, nascimento, sexo, microarea, condicao,
                      medicacoes, telefone=None, endereco=None, fatores=None,
                      visita="2026-11-10"):
    """Monta um registro de exemplo com um tratamento e suas medicações."""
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


# Pelo menos 8 pacientes distribuidos entre tres microareas (spec F07).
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
    # Necessario para aplicar os ON DELETE CASCADE definidos no schema.
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(seed_exemplo=True):
    """Cria tabelas, aplica migracoes seguras e semeia perfis/dados de exemplo.

    `seed_exemplo=False` permite que testes isolados montem seu proprio
    conjunto de dados sem receber os registros de demonstracao.
    """
    conn = get_connection()
    try:
        conn.executescript(SCHEMA_SQL)

        # Migracao para bancos ja existentes: preserva registros e apenas
        # acrescenta as colunas necessarias ao RBAC territorial.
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
    """Carga inicial idempotente de usuarios, pacientes, tratamentos e medicacoes.

    As chaves naturais (email do usuario, CPF do paciente, nome do tratamento
    por paciente e nome da medicacao por tratamento) garantem que outra
    inicializacao nao duplique registros.
    """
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
    """Return a USUARIO row joined with its PERFIL, or None."""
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
    """Retorna o paciente pelo CPF, ou None se não existir."""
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
    """Insere um novo paciente e retorna o id_paciente gerado."""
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
    """Retorna um paciente pelo id, ou None se não existir."""
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT * FROM PACIENTE WHERE id_paciente = ?",
            (id_paciente,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def list_pacientes(q=None, sexo=None, ultima_visita=None,
                   ultima_visita_inicio=None, ultima_visita_fim=None,
                   microarea=None, page=1, limit=20):
    """Lista pacientes com busca, filtros e paginação no servidor.

    Busca textual por prefixo de nome (case-insensitive, usa
    idx_paciente_nome_busca) ou de CPF. Os filtros são combinados com AND.
    Retorna uma tupla (linhas da página, total de registros filtrados).
    """
    condicoes = []
    params = []

    termo = (q or "").strip()
    if termo:
        busca = []
        # Escapa curingas do LIKE para tratar a entrada como texto literal.
        prefixo = (termo.replace("\\", "\\\\")
                        .replace("%", "\\%")
                        .replace("_", "\\_") + "%")
        busca.append("nome COLLATE NOCASE LIKE ? ESCAPE '\\'")
        params.append(prefixo)

        digitos = "".join(ch for ch in termo if ch.isdigit())
        if digitos:
            busca.append("cpf LIKE ?")
            params.append(digitos + "%")

        condicoes.append("(" + " OR ".join(busca) + ")")

    if sexo:
        condicoes.append("sexo = ?")
        params.append(sexo)

    if ultima_visita:
        condicoes.append("ultima_visita = ?")
        params.append(ultima_visita)
    else:
        if ultima_visita_inicio:
            condicoes.append("ultima_visita >= ?")
            params.append(ultima_visita_inicio)
        if ultima_visita_fim:
            condicoes.append("ultima_visita <= ?")
            params.append(ultima_visita_fim)

    # None = sem restricao territorial; "" = pacientes sem microarea vinculada.
    if microarea is not None:
        condicoes.append("COALESCE(microarea, '') = ?")
        params.append(microarea)

    where = (" WHERE " + " AND ".join(condicoes)) if condicoes else ""
    offset = (page - 1) * limit

    conn = get_connection()
    try:
        total = conn.execute(
            "SELECT COUNT(*) FROM PACIENTE" + where, params
        ).fetchone()[0]
        cur = conn.execute(
            """
            SELECT id_paciente, nome, cpf, data_nascimento, sexo, telefone,
                   endereco, fatores_risco, ultima_visita, id_usuario, microarea
            FROM PACIENTE
            """
            + where
            + " ORDER BY nome COLLATE NOCASE, id_paciente LIMIT ? OFFSET ?",
            params + [limit, offset],
        )
        return cur.fetchall(), total
    finally:
        conn.close()


def update_paciente(id_paciente, nome, cpf, data_nascimento, sexo, telefone,
                    endereco, fatores_risco, ultima_visita, microarea=None):
    """Atualiza os dados cadastrais de um paciente."""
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
    """Exclui o paciente; tratamentos/medicações cascateiam pelo FK."""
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
    """F08: lista tratamentos de um paciente com suas medicações agrupadas.

    Usa LEFT JOIN para manter tratamentos ainda sem medicação cadastrada.
    Retorna uma lista de dicionários, cada um com os campos de TRATAMENTO
    e a chave `medicacoes` contendo os campos de MEDICACAO relacionados.
    """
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


# --- F09: escrita de tratamentos e medicações (somente GESTOR na API) ---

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
    """Remove o tratamento; medicações cascateiam pela FK."""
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


# --- Dashboard: indicadores resumidos (somente leitura) ---

def get_dashboard_resumo(microarea=None):
    """Totais e agrupamentos de PACIENTE, TRATAMENTO e MEDICACAO.

    `microarea=None` consolida todas as microareas; qualquer outro valor
    (inclusive "") restringe os indicadores a essa microarea. Valores vazios
    ou nulos de condicao/forma sao reunidos em "Não informada" para que
    nenhum registro fique fora dos graficos.
    """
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

        por_forma = conn.execute(
            f"""
            SELECT COALESCE(NULLIF(TRIM(m.forma_farmaceutica), ''),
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
            "medicacoes_por_forma_farmaceutica": agrupar(por_forma),
        },
    }
