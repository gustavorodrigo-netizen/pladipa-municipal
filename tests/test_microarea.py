"""Testes do RBAC territorial (F07) e do novo layout do dashboard.

Cenarios validados:
- carga inicial idempotente com usuarios/pacientes em microareas distintas;
- token/sessao com microarea;
- ACS restrito a sua microarea em listagem e indicadores;
- ENFERMEIRO/GESTOR com visao consolidada e filtro opcional;
- permissoes de escrita inalteradas (R08/R10);
- presenca da sidebar branca com detalhes verdes, cards brancos, dos 4 KPIs, dos graficos e das listagens.
"""
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock
from urllib.parse import quote

PROJECT_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = PROJECT_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import database  # noqa: E402

SENHA = database.SENHA_SEED
GESTOR = "gestor@pladipa.gov.br"
ENFERMEIRO = "enfermeiro@pladipa.gov.br"
ACS1 = "acs1@pladipa.gov.br"
ACS2 = "acs2@pladipa.gov.br"
MICROAREAS = ("Microárea 01", "Microárea 02", "Microárea 03")


class MicroareaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmpdir = tempfile.TemporaryDirectory()
        cls._db_path = os.path.join(cls._tmpdir.name, "microarea_test.db")
        cls._db_patch = mock.patch.object(database, "DB_PATH", cls._db_path)
        cls._db_patch.start()

        database.init_db()  # carga de exemplo idempotente

        import app as app_module  # noqa: E402

        cls.app = app_module.create_app()
        cls.app.config.update(TESTING=True)

    @classmethod
    def tearDownClass(cls):
        cls._db_patch.stop()
        cls._tmpdir.cleanup()

    def cliente_logado(self, email):
        cliente = self.app.test_client()
        resposta = cliente.post(
            "/api/auth/login", json={"email": email, "senha": SENHA}
        )
        self.assertEqual(resposta.status_code, 200, resposta.get_data(as_text=True))
        return cliente, resposta

    @staticmethod
    def contagens(microarea=None):
        """Totais diretos do banco para comparar com a API."""
        conn = database.get_connection()
        try:
            where = (
                "WHERE COALESCE(p.microarea, '') = ?"
                if microarea is not None else ""
            )
            params = [microarea] if microarea is not None else []
            return {
                "pacientes": conn.execute(
                    f"SELECT COUNT(*) FROM PACIENTE p {where}", params
                ).fetchone()[0],
                "tratamentos": conn.execute(
                    "SELECT COUNT(*) FROM TRATAMENTO t "
                    "JOIN PACIENTE p ON p.id_paciente = t.id_paciente "
                    f"{where}",
                    params,
                ).fetchone()[0],
                "medicacoes": conn.execute(
                    "SELECT COUNT(*) FROM MEDICACAO m "
                    "JOIN TRATAMENTO t ON t.id_tratamento = m.id_tratamento "
                    "JOIN PACIENTE p ON p.id_paciente = t.id_paciente "
                    f"{where}",
                    params,
                ).fetchone()[0],
            }
        finally:
            conn.close()

    def test_seed_cria_usuarios_e_pacientes_em_microareas_distintas(self):
        conn = database.get_connection()
        try:
            microareas = {
                linha[0] for linha in
                conn.execute("SELECT DISTINCT microarea FROM PACIENTE")
            }
            self.assertTrue(set(MICROAREAS).issubset(microareas))
            self.assertGreaterEqual(
                conn.execute("SELECT COUNT(*) FROM PACIENTE").fetchone()[0], 8
            )
            self.assertGreater(
                conn.execute("SELECT COUNT(*) FROM TRATAMENTO").fetchone()[0], 0
            )
            self.assertGreater(
                conn.execute("SELECT COUNT(*) FROM MEDICACAO").fetchone()[0], 0
            )

            acs = conn.execute(
                """
                SELECT u.email, u.microarea
                FROM USUARIO u
                JOIN PERFIL p ON p.id_perfil = u.id_perfil
                WHERE p.tipo_perfil = 'ACS' AND u.email IN (?, ?)
                ORDER BY u.email
                """,
                (ACS1, ACS2),
            ).fetchall()
            self.assertEqual(
                [(linha["email"], linha["microarea"]) for linha in acs],
                [(ACS1, "Microárea 01"), (ACS2, "Microárea 02")],
            )
        finally:
            conn.close()

    def test_seed_e_idempotente(self):
        tabelas = ("USUARIO", "PACIENTE", "TRATAMENTO", "MEDICACAO")
        conn = database.get_connection()
        try:
            antes = {
                tabela: conn.execute(f"SELECT COUNT(*) FROM {tabela}").fetchone()[0]
                for tabela in tabelas
            }
        finally:
            conn.close()

        database.init_db()  # segunda inicializacao nao deve duplicar nada

        conn = database.get_connection()
        try:
            depois = {
                tabela: conn.execute(f"SELECT COUNT(*) FROM {tabela}").fetchone()[0]
                for tabela in tabelas
            }
        finally:
            conn.close()
        self.assertEqual(depois, antes)

    def test_login_e_sessao_incluem_microarea(self):
        cliente, resposta = self.cliente_logado(ACS1)
        self.assertEqual(
            resposta.get_json()["usuario"]["microarea"], "Microárea 01"
        )
        self.assertEqual(
            cliente.get("/api/me").get_json()["usuario"]["microarea"],
            "Microárea 01",
        )

        _, resposta_gestor = self.cliente_logado(GESTOR)
        self.assertIsNone(resposta_gestor.get_json()["usuario"]["microarea"])

    def test_acs_ve_apenas_pacientes_e_indicadores_da_sua_microarea(self):
        for email, microarea in ((ACS1, "Microárea 01"), (ACS2, "Microárea 02")):
            with self.subTest(usuario=email):
                cliente, _ = self.cliente_logado(email)
                esperado = self.contagens(microarea)

                dados = cliente.get("/api/pacientes?limit=100").get_json()
                self.assertEqual(dados["pagination"]["total"], esperado["pacientes"])
                self.assertTrue(all(
                    paciente["microarea"] == microarea
                    for paciente in dados["pacientes"]
                ))

                resumo = cliente.get("/api/dashboard/resumo").get_json()["totais"]
                self.assertEqual(resumo, esperado)

                # O query string nao pode ampliar o escopo do ACS.
                tentativa = cliente.get(
                    "/api/pacientes?limit=100&microarea=" + quote("Microárea 03")
                ).get_json()
                self.assertEqual(tentativa["pagination"]["total"], esperado["pacientes"])

    def test_enfermeiro_e_gestor_veem_todas_as_microareas(self):
        for email in (ENFERMEIRO, GESTOR):
            with self.subTest(usuario=email):
                cliente, _ = self.cliente_logado(email)
                esperado = self.contagens()

                dados = cliente.get("/api/pacientes?limit=100").get_json()
                self.assertEqual(dados["pagination"]["total"], esperado["pacientes"])
                self.assertEqual(
                    {paciente["microarea"] for paciente in dados["pacientes"]},
                    set(MICROAREAS),
                )
                self.assertEqual(
                    cliente.get("/api/dashboard/resumo").get_json()["totais"],
                    esperado,
                )

    def test_filtro_opcional_por_microarea_para_enfermeiro_e_gestor(self):
        microarea = "Microárea 02"
        esperado = self.contagens(microarea)
        for email in (ENFERMEIRO, GESTOR):
            with self.subTest(usuario=email):
                cliente, _ = self.cliente_logado(email)
                filtro = quote(microarea)

                dados = cliente.get(
                    f"/api/pacientes?limit=100&microarea={filtro}"
                ).get_json()
                self.assertEqual(dados["pagination"]["total"], esperado["pacientes"])
                self.assertTrue(all(
                    paciente["microarea"] == microarea
                    for paciente in dados["pacientes"]
                ))

                resumo = cliente.get(
                    f"/api/dashboard/resumo?microarea={filtro}"
                ).get_json()["totais"]
                self.assertEqual(resumo, esperado)

    def test_gestor_persiste_microarea_no_cadastro_e_na_edicao(self):
        cliente, _ = self.cliente_logado(GESTOR)
        cpf = "11122233399"
        payload = {
            "nome": "Paciente Microárea",
            "cpf": cpf,
            "data_nascimento": "1990-01-01",
            "sexo": "F",
            "microarea": "Microárea 04",
        }

        html = cliente.get("/pacientes/novo").get_data(as_text=True)
        self.assertIn('id="microarea"', html)
        self.assertIn('name="microarea"', html)

        resposta = cliente.post("/api/pacientes", json=payload)
        self.assertEqual(resposta.status_code, 201, resposta.get_data(as_text=True))
        criado = resposta.get_json()
        self.assertEqual(criado["microarea"], "Microárea 04")
        id_paciente = criado["id_paciente"]

        try:
            self.assertEqual(
                cliente.get(f"/api/pacientes/{id_paciente}").get_json()["microarea"],
                "Microárea 04",
            )

            payload["microarea"] = "Microárea 02"
            resposta = cliente.put(f"/api/pacientes/{id_paciente}", json=payload)
            self.assertEqual(resposta.status_code, 200, resposta.get_data(as_text=True))
            self.assertEqual(resposta.get_json()["microarea"], "Microárea 02")
            self.assertEqual(
                cliente.get(f"/api/pacientes/{id_paciente}").get_json()["microarea"],
                "Microárea 02",
            )

            # O vínculo territorial passa a valer para o ACS da nova microárea.
            acs2, _ = self.cliente_logado(ACS2)
            visiveis = acs2.get("/api/pacientes?limit=100").get_json()["pacientes"]
            self.assertTrue(any(p["id_paciente"] == id_paciente for p in visiveis))
            acs1, _ = self.cliente_logado(ACS1)
            visiveis = acs1.get("/api/pacientes?limit=100").get_json()["pacientes"]
            self.assertFalse(any(p["id_paciente"] == id_paciente for p in visiveis))
        finally:
            self.assertEqual(
                cliente.delete(f"/api/pacientes/{id_paciente}").status_code, 200
            )

    def test_acs_continua_bloqueado_para_escrita(self):
        cliente, _ = self.cliente_logado(ACS1)
        self.assertEqual(
            cliente.post("/api/pacientes", json={}).status_code, 403
        )
        self.assertEqual(
            cliente.put("/api/pacientes/1", json={}).status_code, 403
        )
        self.assertEqual(cliente.delete("/api/pacientes/1").status_code, 403)

    def test_dashboard_renderiza_layout_clinico_com_kpis_e_graficos(self):
        cliente, _ = self.cliente_logado(ACS1)
        html = cliente.get("/pacientes").get_data(as_text=True)

        for elemento in (
            'class="sidebar"',
            'id="sidebarNome"',
            'id="usuarioPerfil"',
            'id="sidebarMicroarea"',
            'id="dashboard-resumo"',
            'id="totalPacientes"',
            'id="totalTratamentos"',
            'id="totalMedicacoes"',
            'id="totalCondicoes"',
            'id="graficoSexo"',
            'id="graficoCondicao"',
            'id="graficoForma"',
            'id="condicoesLista"',
            'id="pacientesBody"',
            "chart.js@4.4.1",
            "/static/pacientes.js",
        ):
            with self.subTest(elemento=elemento):
                self.assertIn(elemento, html)

        self.assertLess(html.index("dashboard-resumo"), html.index("pacientesBody"))

        css = (PROJECT_ROOT / "frontend" / "style.css").read_text(encoding="utf-8")
        for cor in (
            "#15803d", "#166534", "#f8fafc", "#ffffff",
            "#16a34a", "#22c55e", "#0f766e", "#dc2626", "#fef2f2",
        ):
            with self.subTest(cor=cor):
                self.assertIn(cor, css)

        # Paleta layout-verde-microareas: nao ha mais bloco vermelho de acao.
        self.assertNotIn(".btn-cta-red", css)
        for classe in (".btn-primary", ".btn-danger", ".btn-secondary"):
            with self.subTest(classe=classe):
                self.assertIn(classe, css)

        js = (PROJECT_ROOT / "frontend" / "pacientes.js").read_text(encoding="utf-8")
        for cor in ("#16a34a", "#22c55e", "#86efac", "#0f766e"):
            with self.subTest(cor=cor):
                self.assertIn(cor, js)
        self.assertIn('tipo: "bar"', js)


if __name__ == "__main__":
    unittest.main()
