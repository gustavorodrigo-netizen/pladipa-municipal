(function () {
    "use strict";

    const API_BASE = "";
    const LIMITE_PADRAO = 20;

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
    const faixaEtariaFiltro = document.getElementById("faixaEtariaFiltro");
    const microareaFiltroGroup = document.getElementById("microareaFiltroGroup");
    const microareaFiltro = document.getElementById("microareaFiltro");
    const tratamentoFiltro = document.getElementById("tratamentoFiltro");
    const medicacaoFiltro = document.getElementById("medicacaoFiltro");
    const fatorRiscoFiltro = document.getElementById("fatorRiscoFiltro");
    const visitaInicio = document.getElementById("visitaInicio");
    const visitaFim = document.getElementById("visitaFim");
    const limparFiltrosBtn = document.getElementById("limparFiltrosBtn");
    const paginaAnterior = document.getElementById("paginaAnterior");
    const paginaProxima = document.getElementById("paginaProxima");
    const paginaInfo = document.getElementById("paginaInfo");
    const pageSizeSelect = document.getElementById("pageSizeSelect");
    const contadorPacientes = document.getElementById("contadorPacientes");
    const exportarCsvBtn = document.getElementById("exportarCsvBtn");
    const sortHeaders = Array.from(document.querySelectorAll(".th-sortable[data-sort]"));

    const resumoErro = document.getElementById("resumoErro");
    const totalPacientesEl = document.getElementById("totalPacientes");
    const totalTratamentosEl = document.getElementById("totalTratamentos");
    const totalMedicacoesEl = document.getElementById("totalMedicacoes");
    const totalCondicoesEl = document.getElementById("totalCondicoes");

    const medicacoesModal = document.getElementById("medicacoesModal");
    const medicacoesModalResumo = document.getElementById("medicacoesModalResumo");
    const medicacoesDetalhesLista = document.getElementById("medicacoesDetalhesLista");
    const copiarMedicacoesBtn = document.getElementById("copiarMedicacoesBtn");

    const GRAFICOS = [
        {
            canvasId: "graficoSexo",
            vazioId: "graficoSexoVazio",
            chave: "pacientes_por_sexo",
            tipo: "doughnut",
            mostrarLegenda: true,
        },
        {
            canvasId: "graficoCondicao",
            vazioId: "graficoCondicaoVazio",
            chave: "tratamentos_por_condicao",
            tipo: "bar",
            mostrarLegenda: false,
        },
        {
            canvasId: "graficoForma",
            vazioId: "graficoFormaVazio",
            chave: "medicacoes_por_nome",
            tipo: "doughnut",
            mostrarLegenda: false,
        },
    ];

    const CORES_GRAFICO = [
        "#15803d", "#16a34a", "#22c55e", "#86efac", "#0f766e",
        "#0d9488", "#047857", "#65a30d", "#4d7c0f", "#14532d",
    ];
    const CORES_SEXO = ["#78c845", "#117a37", "#4ade80"];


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
    let totalRegistros = 0;
    let limitePagina = LIMITE_PADRAO;
    let timerBusca = null;
    let sortKey = "";
    let sortDir = "asc";
    let pacientesPaginaAtual = [];
    let medicacoesTextoCopia = "";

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
        const partes = String(valor).split("-");
        return partes.length === 3 ? partes[2] + "/" + partes[1] + "/" + partes[0] : valor;
    }

    function sexoExtenso(sexo) {
        if (sexo === "F") return "Feminino";
        if (sexo === "M") return "Masculino";
        if (sexo === "O") return "Outro";
        return "Não informado";
    }

    function obterIdadeNumero(dataNascimento) {
        if (!dataNascimento) return null;
        const partes = String(dataNascimento).split("-");
        if (partes.length !== 3) return null;
        const ano = parseInt(partes[0], 10);
        const mes = parseInt(partes[1], 10) - 1;
        const dia = parseInt(partes[2], 10);
        if (isNaN(ano) || isNaN(mes) || isNaN(dia)) return null;
        const hoje = new Date();
        let idade = hoje.getFullYear() - ano;
        const mesAtual = hoje.getMonth();
        if (mesAtual < mes || (mesAtual === mes && hoje.getDate() < dia)) idade--;
        return idade < 0 ? null : idade;
    }

    function calcularIdade(dataNascimento) {
        const idade = obterIdadeNumero(dataNascimento);
        if (idade === null) return "—";
        return idade === 1 ? "1 ano" : idade + " anos";
    }

    function formatarCpf(cpf) {
        const digitos = String(cpf || "").replace(/\D/g, "");
        if (digitos.length !== 11) return cpf || "—";
        return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }

    function formatarTelefone(telefone) {
        const digitos = String(telefone || "").replace(/\D/g, "");
        if (digitos.length === 11) return digitos.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
        if (digitos.length === 10) return digitos.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
        return telefone || "—";
    }

    function telefoneHref(telefone) {
        const digitos = String(telefone || "").replace(/\D/g, "");
        if (!digitos) return "";
        if (digitos.length >= 10 && digitos.length <= 11) return "https://wa.me/55" + digitos;
        return "tel:+" + digitos;
    }

    function csvEsc(valor) {
        const s = String(valor == null ? "" : valor);
        if (/[",\n;]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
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

    function popularSelect(selectEl, valores, labelPadrao) {
        const valorAtual = selectEl.value;
        selectEl.innerHTML = "";
        const optPadrao = document.createElement("option");
        optPadrao.value = "";
        optPadrao.textContent = labelPadrao;
        selectEl.appendChild(optPadrao);

        (valores || []).forEach((item) => {
            const opt = document.createElement("option");
            opt.value = item;
            opt.textContent = item;
            selectEl.appendChild(opt);
        });

        if (valores && valores.includes(valorAtual)) {
            selectEl.value = valorAtual;
        }
    }

    async function carregarOpcoesFiltros() {
        try {
            const res = await fetch(API_BASE + "/api/filtros/opcoes", {
                credentials: "same-origin",
            });
            if (!res.ok) return;
            const opcoes = await res.json();

            if (perfil === "GESTOR" || perfil === "ENFERMEIRO") {
                microareaFiltroGroup.hidden = false;
                popularSelect(microareaFiltro, opcoes.microareas, "Todas");
            } else {
                microareaFiltroGroup.hidden = true;
            }

            popularSelect(tratamentoFiltro, opcoes.tratamentos, "Todos");
            popularSelect(medicacaoFiltro, opcoes.medicacoes, "Todas");
            popularSelect(fatorRiscoFiltro, opcoes.fatores_risco, "Todos");
        } catch (e) {
            // Mantém opções padrão caso falhe
        }
    }

    function ordenarPacientes(lista) {
        if (!sortKey) return lista.slice();
        const dir = sortDir === "desc" ? -1 : 1;
        return lista.slice().sort((a, b) => {
            let va, vb;
            if (sortKey === "nome") {
                va = (a.nome || "").toLowerCase();
                vb = (b.nome || "").toLowerCase();
                return va < vb ? -1 * dir : va > vb ? 1 * dir : 0;
            }
            if (sortKey === "idade") {
                va = obterIdadeNumero(a.data_nascimento);
                vb = obterIdadeNumero(b.data_nascimento);
                va = va === null ? -1 : va;
                vb = vb === null ? -1 : vb;
                return (va - vb) * dir;
            }
            if (sortKey === "ultima_visita") {
                va = a.ultima_visita || "";
                vb = b.ultima_visita || "";
                return va < vb ? -1 * dir : va > vb ? 1 * dir : 0;
            }
            return 0;
        });
    }

    function atualizarIndicadoresOrdenacao() {
        sortHeaders.forEach((th) => {
            const key = th.dataset.sort;
            const indicator = th.querySelector(".sort-indicator");
            const active = key === sortKey;
            th.setAttribute("aria-sort", active ? (sortDir === "asc" ? "ascending" : "descending") : "none");
            if (indicator) indicator.textContent = active ? (sortDir === "asc" ? "↑" : "↓") : "↕";
            th.classList.toggle("is-sorted", active);
        });
    }

    function renderizar(pacientes) {
        tbody.innerHTML = "";
        emptyMessage.hidden = pacientes.length > 0;

        pacientes.forEach((paciente) => {
            const tr = document.createElement("tr");

            const tdNome = document.createElement("td");
            tdNome.className = "paciente-nome-cell";
            const nomeLink = document.createElement("a");
            nomeLink.href = "/pacientes/" + paciente.id_paciente;
            nomeLink.className = "nome-link";
            nomeLink.textContent = paciente.nome || "—";
            const sexoSub = document.createElement("span");
            sexoSub.className = "nome-sub";
            sexoSub.textContent = sexoExtenso(paciente.sexo);
            tdNome.appendChild(nomeLink);
            tdNome.appendChild(sexoSub);
            tr.appendChild(tdNome);

            const tdCpf = celula(formatarCpf(paciente.cpf));
            tdCpf.className = "num-cell";
            tr.appendChild(tdCpf);

            const tdMicro = document.createElement("td");
            const badgeMicro = document.createElement("span");
            badgeMicro.className = paciente.microarea ? "pill-badge pill-sage" : "pill-badge pill-neutral";
            badgeMicro.textContent = paciente.microarea || "Sem microárea";
            tdMicro.appendChild(badgeMicro);
            tr.appendChild(tdMicro);

            const tdIdade = celula(calcularIdade(paciente.data_nascimento));
            tdIdade.className = "num-cell";
            tr.appendChild(tdIdade);

            const tdRisco = document.createElement("td");
            const riscos = String(paciente.fatores_risco || "").split(",").map((r) => r.trim()).filter(Boolean);
            if (riscos.length) {
                const wrap = document.createElement("div");
                wrap.className = "risco-pills";
                riscos.slice(0, 2).forEach((risco) => {
                    const pill = document.createElement("span");
                    pill.className = "pill-badge pill-cream";
                    pill.textContent = risco;
                    wrap.appendChild(pill);
                });
                if (riscos.length > 2) {
                    const extra = riscos.slice(2);
                    const mais = document.createElement("span");
                    mais.className = "pill-badge pill-neutral pill-more";
                    mais.textContent = "+" + extra.length;
                    mais.title = extra.join(", ");
                    wrap.appendChild(mais);
                }
                tdRisco.appendChild(wrap);
            } else {
                const pill = document.createElement("span");
                pill.className = "pill-badge pill-neutral";
                pill.textContent = "Nenhum";
                tdRisco.appendChild(pill);
            }
            tr.appendChild(tdRisco);

            const tdTel = document.createElement("td");
            tdTel.className = "num-cell";
            if (paciente.telefone) {
                const telLink = document.createElement("a");
                telLink.className = "telefone-link";
                telLink.href = telefoneHref(paciente.telefone);
                telLink.target = "_blank";
                telLink.rel = "noopener noreferrer";
                telLink.title = "Contatar por telefone/WhatsApp";
                telLink.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 3.69 12.8a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 2.6 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L6.91 9.91a16 16 0 0 0 7.18 7.18l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg><span>' + formatarTelefone(paciente.telefone) + '</span>';
                tdTel.appendChild(telLink);
            } else {
                tdTel.textContent = "—";
            }
            tr.appendChild(tdTel);

            const tdVisita = celula(formatarData(paciente.ultima_visita));
            tdVisita.className = "num-cell";
            tr.appendChild(tdVisita);

            const acoes = document.createElement("td");
            acoes.className = "acoes";
            const ver = document.createElement("a");
            ver.href = "/pacientes/" + paciente.id_paciente;
            ver.className = "action-icon-btn btn-visualizar";
            ver.title = "Visualizar paciente";
            ver.setAttribute("aria-label", "Visualizar " + paciente.nome);
            ver.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
            acoes.appendChild(ver);
            if (perfil === "GESTOR") {
                const editar = document.createElement("a");
                editar.href = "/pacientes/" + paciente.id_paciente + "/editar";
                editar.className = "action-text-link btn-editar";
                editar.textContent = "Editar";
                acoes.appendChild(editar);

                const excluir = document.createElement("button");
                excluir.type = "button";
                excluir.className = "action-text-link action-danger btn-excluir";
                excluir.textContent = "Excluir";
                excluir.addEventListener("click", () => abrirModal(paciente));
                acoes.appendChild(excluir);
            }
            tr.appendChild(acoes);
            tbody.appendChild(tr);
        });
    }

    function abrirModal(paciente) {
        pacienteParaExcluir = paciente;
        modalMessage.textContent =
            "Deseja realmente excluir o paciente " + paciente.nome +
            " (CPF " + paciente.cpf + ")?";
        modal.hidden = false;
    }

    function fecharModal() {
        modal.hidden = true;
        pacienteParaExcluir = null;
    }

    function abrirMedicacoesModal() {
        if (medicacoesModal) {
            medicacoesModal.hidden = false;
            medicacoesModal.style.display = "block";
        }
    }

    function fecharMedicacoesModal() {
        if (medicacoesModal) {
            medicacoesModal.style.display = "none";
            medicacoesModal.hidden = true;
        }
    }

    function atualizarPaginacao(pagination) {
        paginaAtual = pagination.page;
        totalPaginas = pagination.total_pages;
        totalRegistros = pagination.total;
        limitePagina = pagination.limit || limitePagina;
        paginaInfo.textContent = "Página " + paginaAtual + " de " + totalPaginas;
        paginaAnterior.disabled = paginaAtual <= 1;
        paginaProxima.disabled = paginaAtual >= totalPaginas;
        const inicio = totalRegistros === 0 ? 0 : (paginaAtual - 1) * limitePagina + 1;
        const fim = totalRegistros === 0 ? 0 : inicio + Math.max(0, (tbody ? tbody.children.length : 0) - 1);
        if (contadorPacientes) {
            contadorPacientes.textContent = "Mostrando " + inicio + "–" + fim + " de " + totalRegistros + " pacientes";
        }
        if (pageSizeSelect && String(limitePagina) !== pageSizeSelect.value) {
            pageSizeSelect.value = String(limitePagina);
        }
    }

    function montarQuery(pagina) {
        const params = new URLSearchParams();
        params.set("page", String(pagina));
        params.set("limit", String(limitePagina));

        const q = buscaInput.value.trim();
        if (q) params.set("q", q);
        if (sexoFiltro.value) params.set("sexo", sexoFiltro.value);
        if (faixaEtariaFiltro.value) params.set("faixa_etaria", faixaEtariaFiltro.value);
        if ((perfil === "GESTOR" || perfil === "ENFERMEIRO") && microareaFiltro.value) {
            params.set("microarea", microareaFiltro.value);
        }
        if (tratamentoFiltro.value) params.set("tratamento", tratamentoFiltro.value);
        if (medicacaoFiltro.value) params.set("medicacao", medicacaoFiltro.value);
        if (fatorRiscoFiltro.value) params.set("fator_risco", fatorRiscoFiltro.value);
        if (visitaInicio.value) params.set("ultima_visita_inicio", visitaInicio.value);
        if (visitaFim.value) params.set("ultima_visita_fim", visitaFim.value);
        return params.toString();
    }

    function temFiltroAtivo() {
        return Boolean(
            buscaInput.value.trim() ||
            sexoFiltro.value ||
            faixaEtariaFiltro.value ||
            microareaFiltro.value ||
            tratamentoFiltro.value ||
            medicacaoFiltro.value ||
            fatorRiscoFiltro.value ||
            visitaInicio.value ||
            visitaFim.value
        );
    }

    async function carregarPacientes(pagina = 1) {
        limparErro();
        const res = await fetch(API_BASE + "/api/pacientes?" + montarQuery(pagina), {
            credentials: "same-origin",
        });
        if (res.status === 401) {
            window.location.href = "/login";
            return;
        }
        const data = await res.json();
        if (!res.ok) {
            mostrarErro(data.error || "Erro ao carregar pacientes.");
            return;
        }
        emptyMessage.textContent = temFiltroAtivo()
            ? "Nenhum paciente corresponde aos filtros aplicados."
            : "Nenhum paciente cadastrado.";
        pacientesPaginaAtual = Array.isArray(data.pacientes) ? data.pacientes : [];
        renderizar(ordenarPacientes(pacientesPaginaAtual));
        atualizarIndicadoresOrdenacao();
        atualizarPaginacao(data.pagination);
    }

    function renderizarGrafico(cfg, itens) {
        const canvas = document.getElementById(cfg.canvasId);
        const vazio = document.getElementById(cfg.vazioId);
        if (!canvas) return;

        if (instanciasGrafico[cfg.canvasId]) {
            instanciasGrafico[cfg.canvasId].destroy();
            delete instanciasGrafico[cfg.canvasId];
        }

        const temDados = Array.isArray(itens) && itens.length > 0;
        canvas.hidden = !temDados;
        if (vazio) vazio.hidden = temDados;
        if (!temDados || typeof window.Chart !== "function") return;

        const isBarra = cfg.tipo === "bar";
        const isSexo = cfg.canvasId === "graficoSexo";
        const totalItens = itens.reduce((acc, item) => acc + item.quantidade, 0);
        const paleta = isSexo ? CORES_SEXO : CORES_GRAFICO;
        const dataset = {
            label: "Quantidade",
            data: itens.map((item) => item.quantidade),
            backgroundColor: isBarra
                ? "#16a34a"
                : itens.map((_, i) => paleta[i % paleta.length]),
        };
        if (isBarra) {
            dataset.borderRadius = 6;
            dataset.maxBarThickness = 36;
        } else {
            dataset.borderColor = "#ffffff";
            dataset.borderWidth = 2;
        }

        instanciasGrafico[cfg.canvasId] = new window.Chart(canvas.getContext("2d"), {
            type: cfg.tipo,
            plugins: [],
            data: {
                labels: itens.map((item) => item.categoria),
                datasets: [dataset],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                events: ["mousemove", "mouseout", "click", "touchstart", "touchmove"],
                cutout: cfg.tipo === "doughnut" ? (isSexo ? "58%" : "64%") : undefined,
                plugins: {
                    legend: {
                        display: Boolean(cfg.mostrarLegenda),
                        position: "bottom",
                        labels: { boxWidth: 12, padding: 14 },
                    },
                    tooltip: {
                        enabled: true,
                        callbacks: {
                            label: function (context) {
                                const nome = context.label || "";
                                const qtd = context.parsed || 0;
                                if (isBarra) {
                                    return " " + nome + ": " + qtd;
                                }
                                const pct = totalItens > 0
                                    ? ((qtd / totalItens) * 100).toFixed(1).replace(".", ",")
                                    : "0,0";
                                return " " + nome + ": " + qtd + (qtd === 1 ? " registro" : " registros") + " (" + pct + "%)";
                            },
                        },
                    },
                },
                scales: isBarra ? {
                    x: { grid: { display: false } },
                    y: { beginAtZero: true, ticks: { precision: 0 } },
                } : undefined,
            },
        });
    }

    function renderizarDetalhesMedicacoes(medicacoes) {
        if (!medicacoesDetalhesLista) return;
        medicacoesDetalhesLista.innerHTML = "";
        fecharMedicacoesModal();
        medicacoesTextoCopia = "";
        if (copiarMedicacoesBtn) copiarMedicacoesBtn.disabled = true;

        if (!Array.isArray(medicacoes) || medicacoes.length === 0) {
            if (medicacoesModalResumo) {
                medicacoesModalResumo.textContent = "Nenhuma medicação registrada no filtro atual.";
            }
            return;
        }

        const total = medicacoes.reduce((acc, item) => acc + (item.quantidade || 0), 0);
        if (medicacoesModalResumo) {
            medicacoesModalResumo.textContent =
                "Total de " + total + (total === 1 ? " prescrição" : " prescrições") +
                " distribuídas em " + medicacoes.length +
                (medicacoes.length === 1 ? " medicação." : " medicações distintas.");
        }

        const linhasCopia = ["Medicações utilizadas - PLADIPA Municipal", ""];
        medicacoes.forEach((item, index) => {
            const li = document.createElement("li");
            const nome = document.createElement("span");
            nome.className = "condicao-nome";
            nome.style.display = "inline-flex";
            nome.style.alignItems = "center";
            nome.style.gap = "0.5rem";

            const cor = document.createElement("span");
            cor.style.width = "10px";
            cor.style.height = "10px";
            cor.style.borderRadius = "50%";
            cor.style.display = "inline-block";
            cor.style.flexShrink = "0";
            cor.style.backgroundColor = CORES_GRAFICO[index % CORES_GRAFICO.length];

            const texto = document.createElement("span");
            texto.textContent = item.categoria;

            nome.appendChild(cor);
            nome.appendChild(texto);

            const pct = total > 0
                ? (((item.quantidade || 0) / total) * 100).toFixed(1).replace(".", ",")
                : "0,0";
            const badge = document.createElement("span");
            badge.className = "condicao-qtd";
            badge.textContent = (item.quantidade || 0) + ((item.quantidade || 0) === 1 ? " item" : " itens") + " (" + pct + "%)";

            li.appendChild(nome);
            li.appendChild(badge);
            medicacoesDetalhesLista.appendChild(li);
            linhasCopia.push("- " + item.categoria + ": " + (item.quantidade || 0) + ((item.quantidade || 0) === 1 ? " item" : " itens"));
        });

        medicacoesTextoCopia = linhasCopia.join("\n");
        if (copiarMedicacoesBtn) copiarMedicacoesBtn.disabled = false;
    }


    async function carregarResumo() {
        if (!resumoErro) return;
        resumoErro.textContent = "";
        resumoErro.style.display = "none";

        const params = new URLSearchParams();
        if ((perfil === "GESTOR" || perfil === "ENFERMEIRO") && microareaFiltro && microareaFiltro.value) {
            params.set("microarea", microareaFiltro.value);
        }
        const qs = params.toString() ? "?" + params.toString() : "";

        const res = await fetch(API_BASE + "/api/dashboard/resumo" + qs, {
            credentials: "same-origin",
        });
        if (res.status === 401) {
            window.location.href = "/login";
            return;
        }
        const data = await res.json();
        if (!res.ok) {
            resumoErro.textContent = data.error || "Erro ao carregar indicadores.";
            resumoErro.style.display = "block";
            return;
        }

        const condicoes = data.agrupamentos.tratamentos_por_condicao || [];
        const medicacoes = data.agrupamentos.medicacoes_por_nome || [];
        totalPacientesEl.textContent = String(data.totais.pacientes);
        totalTratamentosEl.textContent = String(data.totais.tratamentos);
        totalMedicacoesEl.textContent = String(data.totais.medicacoes);
        if (totalCondicoesEl) totalCondicoesEl.textContent = String(condicoes.length);
        renderizarDetalhesMedicacoes(medicacoes);

        GRAFICOS.forEach((cfg) => {
            renderizarGrafico(cfg, data.agrupamentos[cfg.chave] || []);
        });
    }

    async function confirmarExclusao() {
        if (!pacienteParaExcluir) return;
        const id = pacienteParaExcluir.id_paciente;
        fecharModal();

        const res = await fetch(API_BASE + "/api/pacientes/" + id, {
            method: "DELETE",
            credentials: "same-origin",
        });
        if (!res.ok) {
            const data = await res.json();
            mostrarErro(data.error || "Não foi possível excluir o paciente.");
            return;
        }
        const destino = tbody.children.length === 1 && paginaAtual > 1
            ? paginaAtual - 1
            : paginaAtual;
        await Promise.all([carregarPacientes(destino), carregarResumo(), carregarOpcoesFiltros()]);
    }

    async function iniciar() {
        const res = await fetch(API_BASE + "/api/me", { credentials: "same-origin" });
        if (!res.ok) {
            window.location.href = "/login";
            return;
        }
        const { usuario } = await res.json();
        perfil = usuario.tipo_perfil;
        microarea = usuario.microarea || "";
        if (sidebarNome) sidebarNome.textContent = usuario.nome;
        perfilEl.textContent = CARGOS[perfil] || perfil;
        if (sidebarMicroarea) {
            sidebarMicroarea.textContent = perfil === "ACS"
                ? (microarea || "Sem microárea vinculada")
                : "Todas as microáreas";
        }
        novoPacienteBtn.hidden = perfil !== "GESTOR";

        await carregarOpcoesFiltros();
        await Promise.all([carregarResumo(), carregarPacientes(1)]);
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            fecharMedicacoesModal();
            if (modal && !modal.hidden) {
                fecharModal();
            }
        }
    });

    filtrosForm.addEventListener("submit", (event) => {
        event.preventDefault();
        carregarPacientes(1);
        carregarResumo();
    });

    buscaInput.addEventListener("input", () => {
        clearTimeout(timerBusca);
        timerBusca = setTimeout(() => carregarPacientes(1), 250);
    });

    [
        sexoFiltro,
        faixaEtariaFiltro,
        microareaFiltro,
        tratamentoFiltro,
        medicacaoFiltro,
        fatorRiscoFiltro,
        visitaInicio,
        visitaFim,
    ].forEach((campo) => {
        if (campo) {
            campo.addEventListener("change", () => {
                carregarPacientes(1);
                if (campo === microareaFiltro) {
                    carregarResumo();
                }
            });
        }
    });

    limparFiltrosBtn.addEventListener("click", () => {
        buscaInput.value = "";
        sexoFiltro.value = "";
        faixaEtariaFiltro.value = "";
        microareaFiltro.value = "";
        tratamentoFiltro.value = "";
        medicacaoFiltro.value = "";
        fatorRiscoFiltro.value = "";
        visitaInicio.value = "";
        visitaFim.value = "";
        carregarPacientes(1);
        carregarResumo();
    });

    paginaAnterior.addEventListener("click", () => {
        if (paginaAtual > 1) carregarPacientes(paginaAtual - 1);
    });
    paginaProxima.addEventListener("click", () => {
        if (paginaAtual < totalPaginas) carregarPacientes(paginaAtual + 1);
    });
    if (pageSizeSelect) {
        pageSizeSelect.value = String(limitePagina);
        pageSizeSelect.addEventListener("change", () => {
            const v = parseInt(pageSizeSelect.value, 10);
            if ([10, 25, 50].includes(v)) {
                limitePagina = v;
                carregarPacientes(1);
            }
        });
    }
    sortHeaders.forEach((th) => {
        const btn = th.querySelector(".th-sort-btn");
        if (!btn) return;
        btn.addEventListener("click", () => {
            const key = th.dataset.sort;
            if (sortKey === key) {
                sortDir = sortDir === "asc" ? "desc" : "asc";
            } else {
                sortKey = key;
                sortDir = "asc";
            }
            atualizarIndicadoresOrdenacao();
            renderizar(ordenarPacientes(pacientesPaginaAtual));
        });
    });
    if (exportarCsvBtn) {
        exportarCsvBtn.addEventListener("click", async () => {
            exportarCsvBtn.disabled = true;
            try {
                const base = montarQuery(1);
                const params = new URLSearchParams(base);
                params.set("page", "1");
                params.set("limit", "100");
                let pagina = 1;
                let total = 1;
                const todos = [];
                while (pagina <= total) {
                    params.set("page", String(pagina));
                    const res = await fetch(API_BASE + "/api/pacientes?" + params.toString(), { credentials: "same-origin" });
                    if (res.status === 401) { window.location.href = "/login"; return; }
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || "Erro ao exportar");
                    (data.pacientes || []).forEach((p) => todos.push(p));
                    total = data.pagination ? data.pagination.total_pages : 1;
                    pagina += 1;
                }
                const header = ["Nome", "Sexo", "CPF", "Microárea", "Idade", "Fatores de Risco", "Telefone", "Última Visita"];
                const linhas = todos.map((p) => [
                    p.nome || "",
                    sexoExtenso(p.sexo),
                    formatarCpf(p.cpf),
                    p.microarea || "Sem microárea",
                    calcularIdade(p.data_nascimento),
                    p.fatores_risco || "",
                    formatarTelefone(p.telefone),
                    formatarData(p.ultima_visita),
                ].map(csvEsc).join(";"));
                const csv = "\uFEFF" + header.map(csvEsc).join(";") + "\n" + linhas.join("\n");
                const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                const hoje = new Date().toISOString().slice(0, 10);
                a.href = url;
                a.download = "pacientes-pladipa-" + hoje + ".csv";
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
            } catch (e) {
                mostrarErro(e.message || "Não foi possível exportar o CSV.");
            } finally {
                exportarCsvBtn.disabled = false;
            }
        });
    }

    confirmDeleteBtn.addEventListener("click", confirmarExclusao);
    modal.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", fecharModal);
    });

    logoutBtn.addEventListener("click", async () => {
        await fetch(API_BASE + "/api/auth/logout", {
            method: "POST",
            credentials: "same-origin",
        });
        window.location.href = "/login";
    });



    const navItems = Array.from(document.querySelectorAll(".sidebar-nav .nav-item[data-nav-target]"));

    function definirNavAtivo(targetId) {
        navItems.forEach((link) => {
            const ativo = link.getAttribute("data-nav-target") === targetId;
            link.classList.toggle("active", ativo);
            if (ativo) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    }

    function obterElementoAlvoNav(targetId) {
        if (!targetId) return null;
        if (targetId === "secaoFiltros") {
            const direto =
                document.getElementById("secaoFiltros") ||
                document.getElementById("filtros") ||
                document.getElementById("painelFiltros") ||
                document.getElementById("filtrosForm") ||
                document.querySelector(".filters-section, .filtros-section, .filters-bar, .filtros-bar, .filtros-card, .filters-card");
            if (direto) return direto;

            const qualquerSelect = document.querySelector(".dashboard-page select, main select");
            if (qualquerSelect) {
                return (
                    qualquerSelect.closest("section, form, .card, .panel, .box, div[class*='filtr'], div[class*='filter']") ||
                    qualquerSelect.parentElement
                );
            }
        }
        return document.getElementById(targetId);
    }

    navItems.forEach((link) => {
        link.addEventListener("click", (event) => {
            const targetId = link.getAttribute("data-nav-target");
            const destino = obterElementoAlvoNav(targetId);
            if (!destino) return;

            event.preventDefault();
            definirNavAtivo(targetId);
            destino.scrollIntoView({ behavior: "smooth", block: "start" });

            if (targetId === "secaoFiltros") {
                destino.style.transition = "box-shadow 0.35s ease";
                destino.style.boxShadow = "0 0 0 3px rgba(20, 83, 45, 0.25)";
                setTimeout(() => {
                    destino.style.boxShadow = "";
                }, 1100);

                const primeiroCampo = destino.querySelector("select, input, button");
                if (primeiroCampo) {
                    setTimeout(() => primeiroCampo.focus({ preventScroll: true }), 400);
                }
            }
            history.replaceState(null, "", "#" + targetId);
        });
    });

    window.addEventListener("scroll", () => {
        const scrollPos = window.scrollY + 180;
        const secPacientes = document.getElementById("pacientesLista");

        if (secPacientes && scrollPos >= secPacientes.offsetTop) {
            definirNavAtivo("pacientesLista");
        } else {
            definirNavAtivo("dashboard-resumo");
        }
    }, { passive: true });


    window.addEventListener("scroll", () => {
        const scrollPos = window.scrollY + 180;
        const secPacientes = document.getElementById("pacientesLista");
        if (secPacientes && scrollPos >= secPacientes.offsetTop) {
            definirNavAtivo("pacientesLista");
        } else {
            definirNavAtivo("dashboard-resumo");
        }
    }, { passive: true });

    const abrirMedicacoesBtn = document.getElementById("abrirMedicacoesModalBtn");
    if (abrirMedicacoesBtn) {
        abrirMedicacoesBtn.addEventListener("click", (e) => {
            e.preventDefault();
            abrirMedicacoesModal();
        });
    }
    if (medicacoesModal) {
        medicacoesModal.querySelectorAll("[data-close-modal]").forEach((el) => {
            el.addEventListener("click", fecharMedicacoesModal);
        });
    }
    if (copiarMedicacoesBtn) {
        const copyText = copiarMedicacoesBtn.querySelector(".btn-copy-text");
        copiarMedicacoesBtn.disabled = true;
        copiarMedicacoesBtn.addEventListener("click", async () => {
            if (!medicacoesTextoCopia) return;
            const original = copyText ? copyText.textContent : "Copiar lista";
            try {
                await navigator.clipboard.writeText(medicacoesTextoCopia);
                copiarMedicacoesBtn.classList.add("copied");
                if (copyText) copyText.textContent = "Copiado!";
                copiarMedicacoesBtn.disabled = true;
                setTimeout(() => {
                    copiarMedicacoesBtn.classList.remove("copied");
                    if (copyText) copyText.textContent = original;
                    copiarMedicacoesBtn.disabled = !medicacoesTextoCopia;
                }, 2000);
            } catch (_) {
                if (copyText) copyText.textContent = "Falha ao copiar";
                setTimeout(() => { if (copyText) copyText.textContent = original; }, 2000);
            }
        });
    }

    iniciar();
})();
