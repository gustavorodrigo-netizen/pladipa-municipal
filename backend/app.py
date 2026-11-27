"""PLADIPA Municipal - Backend API (F01 Autenticacao + F02-F04 Pacientes).

Rotas:
- POST /api/auth/login
- POST /api/auth/logout
- GET  /api/me              (perfil do usuario autenticado, com microarea)
- GET  /api/dashboard/resumo (indicadores agregados - leitura para todos os perfis)
- GET  /api/pacientes       (busca, filtros e paginacao - F05/F07)
- POST /api/pacientes       (GESTOR)
- GET  /api/pacientes/:id
- GET  /api/pacientes/:id/tratamentos (tratamentos + medicações - F08)
- POST /api/pacientes/:id/tratamentos (GESTOR - F09)
- PUT  /api/tratamentos/:id           (GESTOR - F09)
- DELETE /api/tratamentos/:id         (GESTOR - F09)
- POST /api/tratamentos/:id/medicacoes (GESTOR - F09)
- PUT  /api/medicacoes/:id            (GESTOR - F09)
- DELETE /api/medicacoes/:id          (GESTOR - F09)
- PUT  /api/pacientes/:id   (GESTOR)
- DELETE /api/pacientes/:id (GESTOR)
"""
import functools
import os
import sqlite3
from datetime import date

from flask import Flask, jsonify, redirect, request, send_from_directory

from auth import (
    COOKIE_NAME,
    authenticate,
    decode_token,
    login_route,
    logout_route,
    require_role,
)
from database import (
    PROJECT_ROOT,
    create_medicacao,
    create_paciente,
    create_tratamento,
    delete_medicacao,
    delete_paciente,
    delete_tratamento,
    get_dashboard_resumo,
    get_medicacao_by_id,
    get_paciente_by_cpf,
    get_paciente_by_id,
    get_tratamento_by_id,
    init_db,
    list_pacientes,
    list_tratamentos_with_medicacoes,
    update_medicacao,
    update_paciente,
    update_tratamento,
)

FRONTEND_DIR = os.path.join(PROJECT_ROOT, "frontend")


def parse_positive_int(nome, valor, padrao, maximo=None):
    """Converte um parâmetro de query em inteiro positivo ou retorna erro."""
    if valor is None or valor == "":
        return padrao, None
    try:
        numero = int(valor)
    except (TypeError, ValueError):
        return None, f"{nome} deve ser um número inteiro"
    if numero < 1:
        return None, f"{nome} deve ser maior que zero"
    if maximo is not None and numero > maximo:
        return None, f"{nome} não pode exceder {maximo}"
    return numero, None


def parse_data_param(nome, valor):
    """Valida uma data ISO (AAAA-MM-DD) vinda da query string."""
    if not valor:
        return None, None
    try:
        return date.fromisoformat(valor).isoformat(), None
    except ValueError:
        return None, f"{nome} deve estar no formato AAAA-MM-DD"


def filtro_microarea():
    """Filtro territorial efetivo para listagens e indicadores.

    ACS ve exclusivamente sua microarea vinculada (ausencia equivale a "");
    ENFERMEIRO e GESTOR veem todas, com filtro opcional via query string.
    """
    usuario = request.usuario
    if usuario.get("tipo_perfil") == "ACS":
        return usuario.get("microarea") or ""
    return (request.args.get("microarea") or "").strip() or None


def create_app(seed_exemplo=True):
    app = Flask(
        __name__,
        static_folder=FRONTEND_DIR,
        static_url_path="/static",
    )
    app.config["JSON_SORT_KEYS"] = False

    # Inicializa banco (tabelas, perfis e dados de exemplo) na subida.
    with app.app_context():
        init_db(seed_exemplo=seed_exemplo)

    def page_auth(roles=None):
        """Protege paginas HTML: redireciona para /login ou /pacientes."""
        def decorator(f):
            @functools.wraps(f)
            def wrapper(*args, **kwargs):
                token = request.cookies.get(COOKIE_NAME)
                if not token:
                    auth_header = request.headers.get("Authorization", "")
                    if auth_header.startswith("Bearer "):
                        token = auth_header.split(" ", 1)[1]
                payload = decode_token(token) if token else None
                if payload is None:
                    return redirect("/login")
                if roles and payload.get("tipo_perfil") not in roles:
                    return redirect("/pacientes")
                return f(*args, **kwargs)
            return wrapper
        return decorator

    # --- Autenticacao (F01) ---
    app.add_url_rule(
        "/api/auth/login", view_func=login_route, methods=["POST"]
    )
    app.add_url_rule(
        "/api/auth/logout", view_func=logout_route, methods=["POST"]
    )

    @app.route("/api/me", methods=["GET"])
    @authenticate()
    def me():
        return jsonify({"usuario": request.usuario}), 200

    @app.route("/api/dashboard/resumo", methods=["GET"])
    @authenticate()
    def dashboard_resumo():
        """Indicadores por microarea (ACS restrito a sua; demais, todas)."""
        return jsonify(get_dashboard_resumo(microarea=filtro_microarea())), 200

    # --- Paginas ---
    @app.route("/")
    def index():
        return redirect("/pacientes")

    @app.route("/login")
    def login_page():
        return send_from_directory(FRONTEND_DIR, "login.html")

    @app.route("/pacientes")
    @page_auth()
    def pacientes_page():
        return send_from_directory(FRONTEND_DIR, "pacientes.html")

    @app.route("/pacientes/novo")
    @page_auth(["GESTOR"])
    def novo_paciente_page():
        return send_from_directory(FRONTEND_DIR, "paciente-form.html")

    @app.route("/pacientes/<int:id_paciente>/editar")
    @page_auth(["GESTOR"])
    def editar_paciente_page(id_paciente):
        return send_from_directory(FRONTEND_DIR, "paciente-form.html")

    @app.route("/pacientes/<int:id_paciente>")
    @page_auth()
    def detalhes_paciente_page(id_paciente):
        """F06: detalhes do paciente em modo leitura para todos os perfis."""
        return send_from_directory(FRONTEND_DIR, "paciente-detalhes.html")

    # --- API de pacientes (F02, F03, F04) ---
    def parse_paciente_payload(data):
        """Valida e normaliza os campos de PACIENTE. Retorna (dados, erro)."""
        nome = str(data.get("nome") or "").strip()
        cpf = "".join(ch for ch in str(data.get("cpf") or "") if ch.isdigit())
        data_nascimento = str(data.get("data_nascimento") or "").strip()
        sexo = str(data.get("sexo") or "").strip().upper()
        ultima_visita = str(data.get("ultima_visita") or "").strip()

        if not nome:
            return None, "Nome é obrigatório"
        if len(cpf) != 11:
            return None, "CPF deve conter 11 dígitos"
        if sexo not in ("M", "F", "O"):
            return None, "Sexo deve ser M, F ou O"
        try:
            nascimento = date.fromisoformat(data_nascimento)
        except ValueError:
            return None, "Data de nascimento inválida"
        if nascimento > date.today():
            return None, "Data de nascimento não pode ser futura"

        visita = None
        if ultima_visita:
            try:
                visita = date.fromisoformat(ultima_visita).isoformat()
            except ValueError:
                return None, "Última visita inválida"

        return {
            "nome": nome,
            "cpf": cpf,
            "data_nascimento": nascimento.isoformat(),
            "sexo": sexo,
            "telefone": str(data.get("telefone") or "").strip() or None,
            "endereco": str(data.get("endereco") or "").strip() or None,
            "fatores_risco": str(data.get("fatores_risco") or "").strip() or None,
            "ultima_visita": visita,
            "microarea": str(data.get("microarea") or "").strip() or None,
        }, None

    def parse_tratamento_payload(data):
        """Valida os campos de TRATAMENTO. Retorna (dados, erro)."""
        nome = str(data.get("nome_tratamento") or "").strip()
        if not nome:
            return None, "Nome do tratamento é obrigatório"
        return {
            "nome_tratamento": nome,
            "condicao_relacionada": str(data.get("condicao_relacionada") or "").strip() or None,
            "descricao": str(data.get("descricao") or "").strip() or None,
            "orientacoes_gerais": str(data.get("orientacoes_gerais") or "").strip() or None,
        }, None

    def parse_medicacao_payload(data):
        """Valida os campos obrigatórios de MEDICAÇÃO. Retorna (dados, erro)."""
        nome = str(data.get("nome") or "").strip()
        dosagem = str(data.get("dosagem") or "").strip()
        frequencia = str(data.get("frequencia") or "").strip()
        if not nome:
            return None, "Nome da medicação é obrigatório"
        if not dosagem:
            return None, "Dosagem é obrigatória"
        if not frequencia:
            return None, "Frequência é obrigatória"
        return {
            "nome": nome,
            "principio_ativo": str(data.get("principio_ativo") or "").strip() or None,
            "concentracao": str(data.get("concentracao") or "").strip() or None,
            "forma_farmaceutica": str(data.get("forma_farmaceutica") or "").strip() or None,
            "dosagem": dosagem,
            "frequencia": frequencia,
            "via_administracao": str(data.get("via_administracao") or "").strip() or None,
        }, None

    @app.route("/api/pacientes", methods=["GET"])
    @authenticate()
    def listar_pacientes():
        """F05/F07: busca textual, filtros combináveis e paginação (R11)."""
        args = request.args

        page, erro = parse_positive_int("page", args.get("page"), 1)
        if erro:
            return jsonify({"error": erro}), 400
        limit, erro = parse_positive_int("limit", args.get("limit"), 20, maximo=100)
        if erro:
            return jsonify({"error": erro}), 400

        sexo = (args.get("sexo") or "").strip().upper() or None
        if sexo and sexo not in ("M", "F", "O"):
            return jsonify({"error": "Sexo deve ser M, F ou O"}), 400

        ultima_visita, erro = parse_data_param(
            "ultima_visita", args.get("ultima_visita")
        )
        if erro:
            return jsonify({"error": erro}), 400
        visita_inicio, erro = parse_data_param(
            "ultima_visita_inicio", args.get("ultima_visita_inicio")
        )
        if erro:
            return jsonify({"error": erro}), 400
        visita_fim, erro = parse_data_param(
            "ultima_visita_fim", args.get("ultima_visita_fim")
        )
        if erro:
            return jsonify({"error": erro}), 400
        if visita_inicio and visita_fim and visita_inicio > visita_fim:
            return jsonify({
                "error": "ultima_visita_inicio não pode ser posterior a ultima_visita_fim"
            }), 400

        linhas, total = list_pacientes(
            q=args.get("q"),
            sexo=sexo,
            ultima_visita=ultima_visita,
            ultima_visita_inicio=visita_inicio,
            ultima_visita_fim=visita_fim,
            microarea=filtro_microarea(),
            page=page,
            limit=limit,
        )
        total_paginas = max(1, (total + limit - 1) // limit)
        return jsonify({
            "pacientes": [dict(p) for p in linhas],
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "total_pages": total_paginas,
            },
        }), 200

    @app.route("/api/pacientes/<int:id_paciente>", methods=["GET"])
    @authenticate()
    def obter_paciente(id_paciente):
        paciente = get_paciente_by_id(id_paciente)
        if paciente is None:
            return jsonify({"error": "Paciente não encontrado"}), 404
        return jsonify(dict(paciente)), 200

    @app.route("/api/pacientes/<int:id_paciente>/tratamentos", methods=["GET"])
    @authenticate()
    def listar_tratamentos_paciente(id_paciente):
        """F08: tratamentos e medicações em leitura para GESTOR/ACS/ENFERMEIRO."""
        if get_paciente_by_id(id_paciente) is None:
            return jsonify({"error": "Paciente não encontrado"}), 404
        return jsonify(list_tratamentos_with_medicacoes(id_paciente)), 200

    # --- API de tratamentos e medicações (F09: somente GESTOR escreve) ---

    @app.route("/api/pacientes/<int:id_paciente>/tratamentos", methods=["POST"])
    @authenticate()
    @require_role(["GESTOR"])
    def criar_tratamento(id_paciente):
        if get_paciente_by_id(id_paciente) is None:
            return jsonify({"error": "Paciente não encontrado"}), 404
        dados, erro = parse_tratamento_payload(request.get_json(silent=True) or {})
        if erro:
            return jsonify({"error": erro}), 400
        novo_id = create_tratamento(
            id_paciente, dados["nome_tratamento"],
            dados["condicao_relacionada"], dados["descricao"],
            dados["orientacoes_gerais"],
        )
        tratamento = dict(get_tratamento_by_id(novo_id))
        tratamento["medicacoes"] = []
        return jsonify(tratamento), 201

    @app.route("/api/tratamentos/<int:id_tratamento>", methods=["PUT"])
    @authenticate()
    @require_role(["GESTOR"])
    def atualizar_tratamento(id_tratamento):
        if get_tratamento_by_id(id_tratamento) is None:
            return jsonify({"error": "Tratamento não encontrado"}), 404
        dados, erro = parse_tratamento_payload(request.get_json(silent=True) or {})
        if erro:
            return jsonify({"error": erro}), 400
        update_tratamento(
            id_tratamento, dados["nome_tratamento"],
            dados["condicao_relacionada"], dados["descricao"],
            dados["orientacoes_gerais"],
        )
        return jsonify(dict(get_tratamento_by_id(id_tratamento))), 200

    @app.route("/api/tratamentos/<int:id_tratamento>", methods=["DELETE"])
    @authenticate()
    @require_role(["GESTOR"])
    def excluir_tratamento(id_tratamento):
        if get_tratamento_by_id(id_tratamento) is None:
            return jsonify({"error": "Tratamento não encontrado"}), 404
        delete_tratamento(id_tratamento)
        return jsonify({"message": "Tratamento excluído com sucesso"}), 200

    @app.route("/api/tratamentos/<int:id_tratamento>/medicacoes", methods=["POST"])
    @authenticate()
    @require_role(["GESTOR"])
    def criar_medicacao(id_tratamento):
        if get_tratamento_by_id(id_tratamento) is None:
            return jsonify({"error": "Tratamento não encontrado"}), 404
        dados, erro = parse_medicacao_payload(request.get_json(silent=True) or {})
        if erro:
            return jsonify({"error": erro}), 400
        novo_id = create_medicacao(
            id_tratamento, dados["nome"], dados["principio_ativo"],
            dados["concentracao"], dados["forma_farmaceutica"],
            dados["dosagem"], dados["frequencia"], dados["via_administracao"],
        )
        return jsonify(dict(get_medicacao_by_id(novo_id))), 201

    @app.route("/api/medicacoes/<int:id_medicacao>", methods=["PUT"])
    @authenticate()
    @require_role(["GESTOR"])
    def atualizar_medicacao(id_medicacao):
        if get_medicacao_by_id(id_medicacao) is None:
            return jsonify({"error": "Medicação não encontrada"}), 404
        dados, erro = parse_medicacao_payload(request.get_json(silent=True) or {})
        if erro:
            return jsonify({"error": erro}), 400
        update_medicacao(
            id_medicacao, dados["nome"], dados["principio_ativo"],
            dados["concentracao"], dados["forma_farmaceutica"],
            dados["dosagem"], dados["frequencia"], dados["via_administracao"],
        )
        return jsonify(dict(get_medicacao_by_id(id_medicacao))), 200

    @app.route("/api/medicacoes/<int:id_medicacao>", methods=["DELETE"])
    @authenticate()
    @require_role(["GESTOR"])
    def excluir_medicacao(id_medicacao):
        if get_medicacao_by_id(id_medicacao) is None:
            return jsonify({"error": "Medicação não encontrada"}), 404
        delete_medicacao(id_medicacao)
        return jsonify({"message": "Medicação excluída com sucesso"}), 200

    @app.route("/api/pacientes", methods=["POST"])
    @authenticate()
    @require_role(["GESTOR"])
    def criar_paciente():
        dados, erro = parse_paciente_payload(request.get_json(silent=True) or {})
        if erro:
            return jsonify({"error": erro}), 400

        if get_paciente_by_cpf(dados["cpf"]) is not None:
            return jsonify({"error": "CPF já cadastrado"}), 409

        try:
            novo_id = create_paciente(
                dados["nome"], dados["cpf"], dados["data_nascimento"],
                dados["sexo"], dados["telefone"], dados["endereco"],
                dados["fatores_risco"], dados["ultima_visita"],
                request.usuario["id_usuario"], dados["microarea"],
            )
        except sqlite3.IntegrityError:
            return jsonify({"error": "CPF já cadastrado"}), 409

        return jsonify(dict(get_paciente_by_id(novo_id))), 201

    @app.route("/api/pacientes/<int:id_paciente>", methods=["PUT"])
    @authenticate()
    @require_role(["GESTOR"])
    def atualizar_paciente(id_paciente):
        if get_paciente_by_id(id_paciente) is None:
            return jsonify({"error": "Paciente não encontrado"}), 404

        dados, erro = parse_paciente_payload(request.get_json(silent=True) or {})
        if erro:
            return jsonify({"error": erro}), 400

        existente = get_paciente_by_cpf(dados["cpf"])
        if existente is not None and existente["id_paciente"] != id_paciente:
            return jsonify({"error": "CPF já cadastrado"}), 409

        try:
            update_paciente(
                id_paciente, dados["nome"], dados["cpf"],
                dados["data_nascimento"], dados["sexo"], dados["telefone"],
                dados["endereco"], dados["fatores_risco"], dados["ultima_visita"],
                dados["microarea"],
            )
        except sqlite3.IntegrityError:
            return jsonify({"error": "CPF já cadastrado"}), 409

        return jsonify(dict(get_paciente_by_id(id_paciente))), 200

    @app.route("/api/pacientes/<int:id_paciente>", methods=["DELETE"])
    @authenticate()
    @require_role(["GESTOR"])
    def excluir_paciente(id_paciente):
        if get_paciente_by_id(id_paciente) is None:
            return jsonify({"error": "Paciente não encontrado"}), 404

        delete_paciente(id_paciente)
        return jsonify({"message": "Paciente excluído com sucesso"}), 200

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok"}), 200

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
