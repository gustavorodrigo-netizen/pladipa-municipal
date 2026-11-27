(function () {
    "use strict";

    const API_BASE = ""; // mesma origem
    const LIMITE_PAGINA = 20;

    const tbody = document.getElementById("pacientesBody");
    const emptyMessage = document.getElementById("emptyMessage");
    const listError = document.getElementById("listError");
    const perfilEl = document.getElementById("usuarioPerfil");
    const sidebarNome = document.getElementById("sidebarNome");
    const sidebarMicroarea = document.getElementById("sidebarMicroarea");
    const logoutBtn = document.getElementById("logoutBtn");
    const novoPacienteBtn = document.getElementById("novoPacienteBtn");
    const modal = document.getElementById("deleteModal");
    const modalMessage = document.getElementById("deleteModalMessage");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    const filtrosForm = document.getElementById("filtrosForm");
    const buscaInput = document.getElementById("buscaInput");
    const sexoFiltro = document.getElementById("sexoFiltro");
    const visitaInicio = document.getElementById("visitaInicio");
    const visitaFim = document.getElementById("visitaFim");
    const limparFiltrosBtn = document.getElementById("limparFiltrosBtn");
    const paginaAnterior = document.getElementById("paginaAnterior");
    const paginaProxima = document.getElementById("paginaProxima");
    const paginaInfo = document.getElementById("paginaInfo");

    const resumoErro = document.getElementById("resumoErro");
    const totalPacientesEl = document.getElementById("totalPacientes");
    const totalTratamentosEl = document.getElementById("totalTratamentos");
    const totalMedicacoesEl = document.getElementById("totalMedicacoes");
    const totalCondicoesEl = document.getElementById("totalCondicoes");
    const condicoesLista = document.getElementById("condicoesLista");

    const GRAFICOS = [
        {
            canvasId: "graficoSexo",
            vazioId: "graficoSexoVazio",
            chave: "pacientes_por_sexo",
            tipo: "doughnut",
        },
        {
            canvasId: "graficoCondicao",
            vazioId: "graficoCondicaoVazio",
            chave: "tratamentos_por_condicao",
            tipo: "bar",
        },
        {
            canvasId: "graficoForma",
            vazioId: "graficoFormaVazio",
            chave: "medicacoes_por_forma_farmaceutica",
            tipo: "doughnut",
        },
    ];
    // F10: tons de verde institucional sobre cards brancos (bordas brancas).
    const CORES_GRAFICO = [
        "#15803d", "#16a34a", "#22c55e", "#86efac", "#0f766e",
    ];
    const CARGOS = {
        GESTOR: "Gestor das Informações",
        ACS: "Agente Comunitário de Saúde",
        ENFERMEIRO: "Enfermeiro",
    };
    const instanciasGrafico = {};

    let perfil = null;
    let microarea = "";
    let pacienteParaExcluir = null;
    let paginaAtual = 1;
    let totalPaginas = 1;
    let timerBusca = null;

    function mostrarErro(mensagem) {
        listError.textContent = mensagem;
        listError.style.display = "block";
    }

    function limparErro() {
        listError.textContent = "";
        listError.style.display = "none";
    }

    function formatarData(valor) {
        if (!valor) return "—";
        const partes = valor.split("-");
        return partes.length === 3 ? partes[2] + "/" + partes[1] + "/" + partes[0] : valor;
    }

    function celula(texto) {
        const td = document.createElement("td");
        td.textContent = texto;
        return td;
    }

    function acao(label, href, classe) {
        const link = document.createElement("a");
        link.href = href;
        link.className = "btn btn-small btn-secondary " + classe;
        link.textContent = label;
        return link;
    }

    function renderizar(pacientes) {
        tbody.innerHTML = "";
        emptyMessage.hidden = pacientes.length > 0;

        pacientes.forEach((paciente) => {
            const tr = document.createElement("tr");
            tr.appendChild(celula(paciente.nome));
            tr.appendChild(celula(paciente.cpf));
            tr.appendChild(celula(paciente.microarea || "—"));
            tr.appendChild(celula(formatarData(paciente.data_nascimento)));
            tr.appendChild(celula(paciente.telefone || "—"));
            tr.appendChild(celula(formatarData(paciente.ultima_visita)));

            const acoes = document.createElement("td");
            acoes.className = "acoes";
            acoes.appendChild(acao("Visualizar", "/pacientes/" + paciente.id_paciente, "btn-visualizar"));

            // R07/R08/R09: nenhum controle de escrita para ACS/ENFERMEIRO.
            if (perfil === "GESTOR") {
                acoes.appendChild(acao("Editar", "/pacientes/" + paciente.id_paciente + "/editar", "btn-editar"));
                const excluir = document.createElement("button");
                excluir.type = "button";
                excluir.className = "btn btn-small btn-danger btn-excluir";
                excluir.textContent = "Excluir";
                excluir.dataset.id = paciente.id_paciente;
                excluir.dataset.nome = paciente.nome;
                excluir.addEventListener("click", () => abrirModal(paciente.id_paciente, paciente.nome));
                acoes.appendChild(excluir);
            }
            tr.appendChild(acoes);
            tbody.appendChild(tr);
        });
    }

    function atualizarPaginacao(pagination) {
        if (!pagination) return;
        paginaAtual = pagination.page;
        totalPaginas = pagination.total_pages || 1;
        paginaInfo.textContent =
            "Página " + paginaAtual + " de " + totalPaginas +
            " · " + pagination.total + " paciente(s)";
        paginaAnterior.disabled = paginaAtual <= 1;
        paginaProxima.disabled = paginaAtual >= totalPaginas;
    }

    function construirQuery() {
        const params = new URLSearchParams();
        params.set("page", String(paginaAtual));
        params.set("limit", String(LIMITE_PAGINA));

        const q = buscaInput.value.trim();
        if (q) params.set("q", q);
        if (sexoFiltro.value) params.set("sexo", sexoFiltro.value);
        if (visitaInicio.value) params.set("ultima_visita_inicio", visitaInicio.value);
        if (visitaFim.value) params.set("ultima_visita_fim", visitaFim.value);

        return params.toString();
    }

    function abrirModal(id, nome) {
        pacienteParaExcluir = { id: id, nome: nome };
        modalMessage.textContent = 'Deseja realmente excluir "' + nome + '"? Esta ação não pode ser desfeita.';
        modal.hidden = false;
        confirmDeleteBtn.focus();
    }

    function fecharModal() {
        modal.hidden = true;
        pacienteParaExcluir = null;
    }

    async function api(url, options = {}) {
        const response = await fetch(API_BASE + url, {
            credentials: "include",
            ...options,
        });
        if (response.status === 401) {
            window.location.href = "/login";
            throw new Error("Nao autenticado");
        }
        return response;
    }

    function mostrarErroResumo(mensagem) {
        resumoErro.textContent = mensagem;
        resumoErro.style.display = "block";
    }

    function desenharGrafico(config, agrupamentos) {
        const canvas = document.getElementById(config.canvasId);
        const vazio = document.getElementById(config.vazioId);
        const itens = Array.isArray(agrupamentos[config.chave])
            ? agrupamentos[config.chave]
            : [];
        const temDados = itens.some((item) => item.quantidade > 0);
        const chartDisponivel = typeof Chart !== "undefined";

        if (instanciasGrafico[config.canvasId]) {
            instanciasGrafico[config.canvasId].destroy();
            delete instanciasGrafico[config.canvasId];
        }

        if (!temDados || !chartDisponivel) {
            canvas.hidden = true;
            vazio.textContent = chartDisponivel
                ? "Sem dados para exibir."
                : "Gráfico indisponível (Chart.js não carregado).";
            vazio.hidden = false;
            return;
        }

        canvas.hidden = false;
        vazio.hidden = true;
        instanciasGrafico[config.canvasId] = new Chart(canvas.getContext("2d"), {
            type: config.tipo,
            data: {
                labels: itens.map((item) => item.categoria),
                datasets: [{
                    data: itens.map((item) => item.quantidade),
                    backgroundColor: itens.map(
                        (_, indice) => CORES_GRAFICO[indice % CORES_GRAFICO.length]
                    ),
                    borderColor: "#ffffff",
                    borderWidth: 1,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: config.tipo === "bar" ? "y" : "x",
                scales: config.tipo === "bar"
                    ? { x: { beginAtZero: true, ticks: { precision: 0 } } }
                    : {},
                plugins: {
                    legend: {
                        display: config.tipo !== "bar",
                        position: "bottom",
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const valor = typeof ctx.parsed === "number"
                                    ? ctx.parsed
                                    : (ctx.parsed.x ?? ctx.parsed.y ?? 0);
                                return ctx.label + ": " + valor;
                            },
                        },
                    },
                },
            },
        });
    }

    function renderizarCondicoes(agrupamentos) {
        const itens = (agrupamentos.tratamentos_por_condicao || []).slice(0, 5);
        condicoesLista.innerHTML = "";

        if (itens.length === 0) {
            const vazio = document.createElement("li");
            vazio.className = "empty-message";
            vazio.textContent = "Sem condições registradas.";
            condicoesLista.appendChild(vazio);
            return;
        }

        const maior = Math.max(...itens.map((item) => item.quantidade), 1);
        itens.forEach((item) => {
            const li = document.createElement("li");
            const nome = document.createElement("span");
            nome.className = "condicoes-nome";

            const texto = document.createElement("span");
            texto.textContent = item.categoria;
            const quantidade = document.createElement("span");
            quantidade.className = "condicoes-qtd";
            quantidade.textContent = String(item.quantidade);
            nome.appendChild(texto);
            nome.appendChild(quantidade);

            const barra = document.createElement("div");
            barra.className = "condicoes-barra";
            const preenchimento = document.createElement("span");
            preenchimento.style.width =
                Math.round((item.quantidade / maior) * 100) + "%";
            barra.appendChild(preenchimento);

            li.appendChild(nome);
            li.appendChild(barra);
            condicoesLista.appendChild(li);
        });
    }

    async function carregarResumo() {
        try {
            const response = await api("/api/dashboard/resumo");
            if (!response.ok) {
                mostrarErroResumo("Não foi possível carregar o resumo. Tente novamente.");
                return;
            }
            const resumo = await response.json();
            const totais = resumo.totais || {};
            totalPacientesEl.textContent = String(totais.pacientes ?? 0);
            totalTratamentosEl.textContent = String(totais.tratamentos ?? 0);
            totalMedicacoesEl.textContent = String(totais.medicacoes ?? 0);

            const agrupamentos = resumo.agrupamentos || {};
            totalCondicoesEl.textContent = String(
                (agrupamentos.tratamentos_por_condicao || []).length
            );
            renderizarCondicoes(agrupamentos);
            GRAFICOS.forEach((config) => desenharGrafico(config, agrupamentos));
        } catch (err) {
            if (err.message !== "Nao autenticado") {
                mostrarErroResumo("Não foi possível carregar o resumo. Tente novamente.");
            }
        }
    }

    async function carregarPerfil() {
        const meResponse = await api("/api/me");
        if (!meResponse.ok) throw new Error("Nao foi possivel carregar o perfil");
        const me = await meResponse.json();
        perfil = me.usuario.tipo_perfil;
        microarea = me.usuario.microarea || "";
        sidebarNome.textContent = me.usuario.nome;
        perfilEl.textContent = CARGOS[perfil] || perfil;
        sidebarMicroarea.textContent = perfil === "ACS"
            ? "Microárea: " + (microarea || "não informada")
            : "Todas as microáreas";

        // Defesa em profundidade (R08/R09): remove os controles de escrita do DOM.
        if (perfil !== "GESTOR") {
            novoPacienteBtn.remove();
            modal.remove();
        }
    }

    async function carregarPagina() {
        limparErro();
        try {
            const response = await api("/api/pacientes?" + construirQuery());
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                mostrarErro(data.error || "Não foi possível carregar os pacientes. Tente novamente.");
                return;
            }
            const data = await response.json();
            renderizar(data.pacientes);
            atualizarPaginacao(data.pagination);
        } catch (err) {
            if (err.message !== "Nao autenticado") {
                mostrarErro("Não foi possível carregar os pacientes. Tente novamente.");
            }
        }
    }

    filtrosForm.addEventListener("submit", (event) => {
        event.preventDefault();
        paginaAtual = 1;
        carregarPagina();
    });

    buscaInput.addEventListener("input", () => {
        clearTimeout(timerBusca);
        timerBusca = setTimeout(() => {
            paginaAtual = 1;
            carregarPagina();
        }, 300);
    });

    limparFiltrosBtn.addEventListener("click", () => {
        buscaInput.value = "";
        sexoFiltro.value = "";
        visitaInicio.value = "";
        visitaFim.value = "";
        paginaAtual = 1;
        carregarPagina();
    });

    paginaAnterior.addEventListener("click", () => {
        if (paginaAtual <= 1) return;
        paginaAtual -= 1;
        carregarPagina();
    });

    paginaProxima.addEventListener("click", () => {
        if (paginaAtual >= totalPaginas) return;
        paginaAtual += 1;
        carregarPagina();
    });

    document.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", fecharModal);
    });

    confirmDeleteBtn.addEventListener("click", async () => {
        if (!pacienteParaExcluir) return;
        const id = pacienteParaExcluir.id;
        confirmDeleteBtn.disabled = true;
        try {
            const response = await api("/api/pacientes/" + id, { method: "DELETE" });
            if (response.ok) {
                fecharModal();
                await carregarPagina();
                return;
            }
            const data = await response.json().catch(() => ({}));
            fecharModal();
            mostrarErro(data.error || "Não foi possível excluir o paciente.");
        } catch (err) {
            if (err.message !== "Nao autenticado") {
                fecharModal();
                mostrarErro("Não foi possível conectar ao servidor. Tente novamente.");
            }
        } finally {
            confirmDeleteBtn.disabled = false;
        }
    });

    logoutBtn.addEventListener("click", async () => {
        await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
        window.location.href = "/login";
    });

    (async () => {
        try {
            await carregarPerfil();
            await Promise.all([carregarPagina(), carregarResumo()]);
        } catch (err) {
            if (err.message !== "Nao autenticado") {
                mostrarErro("Não foi possível carregar a página. Tente novamente.");
            }
        }
    })();
})();
