"""Testes do dashboard de indicadores (F06) com Flask.test_client().

Os cenários exercitam o endpoint agregado, a autenticacao JWT para os tres
perfis e a presenca dos cards/graficos na pagina principal do dashboard.
"""
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

PROJECT_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = PROJECT_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import auth  # noqa: E402
import database  # noqa: E402

SENHA = "Senha@123"
USUARIOS = [
    ("gestor@teste.pladipa.local", "GESTOR"),
    ("acs@teste.pladipa.local", "ACS"),
    ("enfermeiro@teste.pladipa.local", "ENFERMEIRO"),
]


class DashboardResumoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmpdir = tempfile.TemporaryDirectory()
        cls._db_path = os.path.join(cls._tmpdir.name, "pladipa_test.db")
        cls._db_patch = mock.patch.object(database, "DB_PATH", cls._db_path)
        cls._db_patch.start()

        # Fixture isolada: nao recebe os dados de exemplo da carga inicial.
        database.init_db(seed_exemplo=False)
        cls._seed_usuarios()
        cls._seed_dados()

        # Importado apos o patch; a criacao do app global nao deve receber a
        # carga de exemplo porque esta fixture monta seus proprios registros.
        with mock.patch.object(database, "seed_dados_exemplo"):
            import app as app_module  # noqa: E402

        cls.app = app_module.create_app(seed_exemplo=False)
        cls.app.config.update(TESTING=True)
        cls.client = cls.app.test_client()

    @classmethod
    def tearDownClass(cls):
        cls._db_patch.stop()
        cls._tmpdir.cleanup()

    @classmethod
    def _seed_usuarios(cls):
        for email, tipo in USUARIOS:
            perfil = database.get_perfil_by_tipo(tipo)
            database.create_usuario(
                tipo + " de Teste",
                email,
                auth.hash_password(SENHA),
                perfil["id_perfil"],
            )

    @classmethod
    def _seed_dados(cls):
        id_gestor = database.get_usuario_by_email(USUARIOS[0][0])["id_usuario"]

        p1 = database.create_paciente(
            "Ana Silva", "11144477735", "1980-05-10", "F",
            None, None, None, None, id_gestor,
        )
        p2 = database.create_paciente(
            "Bruno Souza", "11144477736", "1975-02-20", "M",
            None, None, None, None, id_gestor,
        )
        database.create_paciente(
            "Carla Lima", "11144477737", "1990-11-30", "O",
            None, None, None, None, id_gestor,
        )

        t1 = database.create_tratamento(
            p1, "Controle pressorico", "Hipertensao", None, None
        )
        t2 = database.create_tratamento(
            p1, "Acompanhamento", "Hipertensao", None, None
        )
        t3 = database.create_tratamento(
            p2, "Controle glicemico", None, None, None
        )

        database.create_medicacao(
            t1, "Losartana", "Losartana", "50 mg", "Comprimido",
            "1 comp", "1x dia", "Oral",
        )
        database.create_medicacao(
            t1, "Hidroclorotiazida", "HCTZ", "25 mg", "Comprimido",
            "1 comp", "1x dia", "Oral",
        )
        database.create_medicacao(
            t2, "Xarope exemplo", None, None, "Xarope",
            "5 ml", "2x dia", "Oral",
        )
        database.create_medicacao(
            t3, "Insulina", "Insulina", None, None,
            "10 UI", "1x dia", "Subcutanea",
        )

    def _login(self, email):
        resposta = self.client.post(
            "/api/auth/login", json={"email": email, "senha": SENHA}
        )
        self.assertEqual(resposta.status_code, 200)
        return resposta

    def test_resumo_sem_token_retorna_401(self):
        # Cliente novo garante que nenhum cookie de outro teste seja reutilizado.
        cliente = self.app.test_client()
        resposta = cliente.get("/api/dashboard/resumo")
        self.assertEqual(resposta.status_code, 401)
        self.assertIn("error", resposta.get_json())

    def test_resumo_disponivel_para_todos_os_perfis(self):
        for email, tipo in USUARIOS:
            with self.subTest(perfil=tipo):
                self._login(email)
                resposta = self.client.get("/api/dashboard/resumo")
                self.assertEqual(resposta.status_code, 200)
                dados = resposta.get_json()
                self.assertEqual(set(dados), {"totais", "agrupamentos"})
                self.assertEqual(
                    set(dados["agrupamentos"]),
                    {
                        "pacientes_por_sexo",
                        "tratamentos_por_condicao",
                        "medicacoes_por_forma_farmaceutica",
                    },
                )

    def test_totais_e_agrupamentos_refletem_o_banco(self):
        self._login(USUARIOS[0][0])
        dados = self.client.get("/api/dashboard/resumo").get_json()

        self.assertEqual(
            dados["totais"],
            {"pacientes": 3, "tratamentos": 3, "medicacoes": 4},
        )
        agrupamentos = dados["agrupamentos"]
        self.assertEqual(
            [(g["categoria"], g["quantidade"])
             for g in agrupamentos["pacientes_por_sexo"]],
            [("Feminino", 1), ("Masculino", 1), ("Outro", 1)],
        )
        self.assertEqual(
            [(g["categoria"], g["quantidade"])
             for g in agrupamentos["tratamentos_por_condicao"]],
            [("Hipertensao", 2), ("Não informada", 1)],
        )
        self.assertEqual(
            [(g["categoria"], g["quantidade"])
             for g in agrupamentos["medicacoes_por_forma_farmaceutica"]],
            [("Comprimido", 2), ("Não informada", 1), ("Xarope", 1)],
        )

        # Nenhum registro pode ficar de fora dos agrupamentos.
        self.assertEqual(
            sum(g["quantidade"] for g in agrupamentos["pacientes_por_sexo"]),
            dados["totais"]["pacientes"],
        )
        self.assertEqual(
            sum(g["quantidade"] for g in agrupamentos["tratamentos_por_condicao"]),
            dados["totais"]["tratamentos"],
        )
        self.assertEqual(
            sum(g["quantidade"]
                for g in agrupamentos["medicacoes_por_forma_farmaceutica"]),
            dados["totais"]["medicacoes"],
        )

    def test_pagina_principal_renderiza_cards_e_graficos(self):
        self._login(USUARIOS[2][0])  # ENFERMEIRO: dashboard e somente leitura.
        resposta = self.client.get("/pacientes")
        self.assertEqual(resposta.status_code, 200)
        self.assertIn("text/html", resposta.content_type)

        html = resposta.get_data(as_text=True)
        for elemento in (
            'id="totalPacientes"',
            'id="totalTratamentos"',
            'id="totalMedicacoes"',
            'id="graficoSexo"',
            'id="graficoCondicao"',
            'id="graficoForma"',
            "chart.js@4.4.1",
            "/static/pacientes.js",
        ):
            with self.subTest(elemento=elemento):
                self.assertIn(elemento, html)

        # O resumo deve aparecer na seção superior, antes da tabela.
        self.assertLess(html.index("dashboard-resumo"), html.index("pacientesBody"))


if __name__ == "__main__":
    unittest.main()
