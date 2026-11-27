(function () {
    "use strict";

    const match = window.location.pathname.match(/^\/pacientes\/(\d+)\/?$/);
    if (!match) {
        window.location.href = "/pacientes";
        return;
    }
    const idPaciente = match[1];

    const perfilEl = document.getElementById("usuarioPerfil");
    const logoutBtn = document.getElementById("logoutBtn");
    const editarBtn = document.getElementById("editarPacienteBtn");
    const titulo = document.getElementById("tituloDetalhes");
    const errorEl = document.getElementById("detailError");
    const dadosEl = document.getElementById("dadosPaciente");
    const tratamentosEl = document.getElementById("tratamentosConteudo");

    // F09: controles de escrita, presentes no DOM apenas para GESTOR.
    const novoTratamentoBtn = document.getElementById("novoTratamentoBtn");
    const tratamentoModal = document.getElementById("tratamentoModal");
    const tratamentoForm = document.getElementById("tratamentoForm");
    const tratamentoModalTitle = document.getElementById("tratamentoModalTitle");
    const tratamentoError = document.getElementById("tratamentoError");
    const medicacaoModal = document.getElementById("medicacaoModal");
    const medicacaoForm = document.getElementById("medicacaoForm");
    const medicacaoModalTitle = document.getElementById("medicacaoModalTitle");
    const medicacaoError = document.getElementById("medicacaoError");
    const deleteModal = document.getElementById("deleteModal");
    const deleteModalMessage = document.getElementById("deleteModalMessage");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    let perfil = null;
    let tratamentoEmEdicao = null;
    let medicacaoEmEdicao = null;
    let idTratamentoParaMedicacao = null;
    let itemParaExcluir = null;

    const camposFormTratamento = [
        "nome_tratamento", "condicao_relacionada", "descricao", "orientacoes_gerais",
    ];
    const camposFormMedicacao = [
        "nome", "principio_ativo", "concentracao", "forma_farmaceutica",
        "dosagem", "frequencia", "via_administracao",
    ];

    const campos = [
        ["nome", "Nome"],
        ["cpf", "CPF"],
        ["data_nascimento", "Data de Nascimento"],
        ["sexo", "Sexo"],
        ["telefone", "Telefone"],
        ["endereco", "Endereço"],
        ["fatores_risco", "Fatores de Risco"],
        ["ultima_visita", "Última Visita"],
    ];

    const sexos = { M: "Masculino", F: "Feminino", O: "Outro" };

    // Hierarquia visual (F08/F09): criação em verde, edição em contorno e exclusão em vermelho.
    const ESTILOS_ACAO = {
        "btn-adicionar": "btn-primary",
        "btn-editar": "btn-secondary",
        "btn-excluir": "btn-danger",
    };

    // F08: todos os campos exibidos em modo somente leitura (sem ações de escrita).
    const camposTratamento = [
        ["condicao_relacionada", "Condição Relacionada"],
        ["descricao", "Descrição"],
        ["orientacoes_gerais", "Orientações Gerais"],
    ];

    const colunasMedicacao = [
        ["nome", "Nome"],
        ["principio_ativo", "Princípio Ativo"],
        ["concentracao", "Concentração"],
        ["forma_farmaceutica", "Forma Farmacêutica"],
        ["dosagem", "Dosagem"],
        ["frequencia", "Frequência"],
        ["via_administracao", "Via de Administração"],
    ];

    function mostrarErro(mensagem) {
        errorEl.textContent = mensagem;
        errorEl.style.display = "block";
    }

    function formatarData(valor) {
        if (!valor) return "—";
        const partes = valor.split("-");
        return partes.length === 3 ? partes[2] + "/" + partes[1] + "/" + partes[0] : valor;
    }

    function formatarValor(campo, valor) {
        if (valor === null || valor === undefined || valor === "") return "—";
        if (campo === "data_nascimento" || campo === "ultima_visita") return formatarData(valor);
        if (campo === "sexo") return sexos[valor] || valor;
        return valor;
    }

    function renderizar(paciente) {
        dadosEl.innerHTML = "";
        titulo.textContent = paciente.nome;

        campos.forEach(([campo, rotulo]) => {
            const dt = document.createElement("dt");
            dt.textContent = rotulo;
            const dd = document.createElement("dd");
            dd.textContent = formatarValor(campo, paciente[campo]);
            if (campo === "fatores_risco") dd.classList.add("texto-longo");
            dadosEl.appendChild(dt);
            dadosEl.appendChild(dd);
        });
    }

    function valorTexto(valor) {
        return valor === null || valor === undefined || valor === "" ? "—" : String(valor);
    }

    function criarElemento(tag, classe, texto) {
        const el = document.createElement(tag);
        if (classe) el.className = classe;
        el.textContent = texto;
        return el;
    }

    function mensagemVazia(mensagem) {
        return criarElemento("p", "empty-message", mensagem);
    }

    function criarBotaoAcao(label, classe, handler) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-small " +
            (ESTILOS_ACAO[classe] || "btn-secondary") + " " + classe;
        btn.textContent = label;
        btn.addEventListener("click", handler);
        return btn;
    }

    function esconderErroModal(errorEl) {
        errorEl.textContent = "";
        errorEl.style.display = "none";
    }

    function mostrarErroModal(errorEl, mensagem) {
        errorEl.textContent = mensagem;
        errorEl.style.display = "block";
    }

    function coletarFormulario(form, campos) {
        const dados = {};
        campos.forEach((campo) => {
            dados[campo] = form.elements[campo].value.trim();
        });
        return dados;
    }

    function renderizarMedicacoes(medicacoes, idTratamento) {
        if (!medicacoes.length) {
            return mensagemVazia("Nenhuma medicação cadastrada para este tratamento.");
        }

        const wrapper = criarElemento("div", "table-card", "");
        const tabela = document.createElement("table");
        tabela.className = "medicacoes-table";

        const cabecalho = document.createElement("tr");
        colunasMedicacao.forEach(([, rotulo]) => {
            cabecalho.appendChild(criarElemento("th", null, rotulo));
        });
        if (perfil === "GESTOR") {
            cabecalho.appendChild(criarElemento("th", null, "Ações"));
        }
        const thead = document.createElement("thead");
        thead.appendChild(cabecalho);
        tabela.appendChild(thead);

        const tbody = document.createElement("tbody");
        medicacoes.forEach((medicacao) => {
            const linha = document.createElement("tr");
            colunasMedicacao.forEach(([campo]) => {
                linha.appendChild(criarElemento("td", null, valorTexto(medicacao[campo])));
            });
            if (perfil === "GESTOR") {
                const acoes = document.createElement("td");
                acoes.className = "acoes";
                acoes.appendChild(criarBotaoAcao("Editar", "btn-editar", () =>
                    abrirModalMedicacao(idTratamento, medicacao)));
                acoes.appendChild(criarBotaoAcao("Excluir", "btn-excluir", () =>
                    abrirModalExclusao("medicacao", medicacao.id_medicacao, medicacao.nome)));
                linha.appendChild(acoes);
            }
            tbody.appendChild(linha);
        });
        tabela.appendChild(tbody);

        wrapper.appendChild(tabela);
        return wrapper;
    }

    function renderizarTratamentos(tratamentos) {
        tratamentosEl.innerHTML = "";
        if (!tratamentos.length) {
            tratamentosEl.appendChild(
                mensagemVazia("Nenhum tratamento cadastrado para este paciente.")
            );
            return;
        }

        tratamentos.forEach((tratamento) => {
            const card = criarElemento("article", "tratamento-card", "");
            const cabecalho = criarElemento("div", "tratamento-cabecalho", "");
            cabecalho.appendChild(
                criarElemento("h4", "tratamento-titulo", valorTexto(tratamento.nome_tratamento))
            );
            if (perfil === "GESTOR") {
                const acoes = criarElemento("div", "item-acoes", "");
                acoes.appendChild(criarBotaoAcao("+ Adicionar Medicação", "btn-adicionar", () =>
                    abrirModalMedicacao(tratamento.id_tratamento)));
                acoes.appendChild(criarBotaoAcao("Editar", "btn-editar", () =>
                    abrirModalTratamento(tratamento)));
                acoes.appendChild(criarBotaoAcao("Excluir", "btn-excluir", () =>
                    abrirModalExclusao("tratamento", tratamento.id_tratamento,
                                       tratamento.nome_tratamento)));
                cabecalho.appendChild(acoes);
            }
            card.appendChild(cabecalho);

            const detalhes = document.createElement("dl");
            detalhes.className = "detail-grid tratamento-detalhes";
            camposTratamento.forEach(([campo, rotulo]) => {
                detalhes.appendChild(criarElemento("dt", null, rotulo));
                detalhes.appendChild(criarElemento("dd", null, valorTexto(tratamento[campo])));
            });
            card.appendChild(detalhes);

            card.appendChild(criarElemento("h5", "medicacoes-titulo", "Medicações"));
            card.appendChild(renderizarMedicacoes(
                tratamento.medicacoes || [], tratamento.id_tratamento
            ));
            tratamentosEl.appendChild(card);
        });
    }

    async function api(url, options = {}) {
        const response = await fetch(url, { credentials: "include", ...options });
        if (response.status === 401) {
            window.location.href = "/login";
            throw new Error("Nao autenticado");
        }
        return response;
    }

    async function carregarPerfil() {
        const response = await api("/api/me");
        if (!response.ok) throw new Error("Nao foi possivel carregar o perfil");
        const data = await response.json();
        perfil = data.usuario.tipo_perfil;
        perfilEl.textContent = data.usuario.nome + " (" + perfil + ")";

        // Defesa em profundidade (R08/R09): nenhum controle de escrita no DOM
        // para ACS/ENFERMEIRO, tanto para paciente quanto para medicações.
        if (perfil !== "GESTOR") {
            editarBtn.remove();
            novoTratamentoBtn.remove();
            tratamentoModal.remove();
            medicacaoModal.remove();
            deleteModal.remove();
        } else {
            editarBtn.href = "/pacientes/" + idPaciente + "/editar";
            editarBtn.hidden = false;
            novoTratamentoBtn.hidden = false;
        }
    }

    async function carregarPaciente() {
        const response = await api("/api/pacientes/" + idPaciente);
        if (!response.ok) {
            if (response.status === 404) {
                mostrarErro("Paciente não encontrado.");
            } else {
                mostrarErro("Não foi possível carregar os dados do paciente.");
            }
            return;
        }
        renderizar(await response.json());
    }

    async function carregarTratamentos() {
        const response = await api("/api/pacientes/" + idPaciente + "/tratamentos");
        if (!response.ok) {
            tratamentosEl.innerHTML = "";
            tratamentosEl.appendChild(
                mensagemVazia("Não foi possível carregar tratamentos e medicações.")
            );
            return;
        }
        const dados = await response.json();
        const tratamentos = Array.isArray(dados) ? dados : (dados.tratamentos || []);
        renderizarTratamentos(tratamentos);
    }

    // --- F09: formulários e confirmação de exclusão (apenas GESTOR) ---

    function abrirModalTratamento(tratamento) {
        const origem = tratamento || {};
        tratamentoEmEdicao = tratamento || null;
        tratamentoModalTitle.textContent = tratamento ? "Editar Tratamento" : "Novo Tratamento";
        camposFormTratamento.forEach((campo) => {
            tratamentoForm.elements[campo].value = origem[campo] || "";
        });
        esconderErroModal(tratamentoError);
        tratamentoModal.hidden = false;
    }

    function abrirModalMedicacao(idTratamento, medicacao) {
        const origem = medicacao || {};
        idTratamentoParaMedicacao = idTratamento;
        medicacaoEmEdicao = medicacao || null;
        medicacaoModalTitle.textContent = medicacao ? "Editar Medicação" : "Adicionar Medicação";
        camposFormMedicacao.forEach((campo) => {
            medicacaoForm.elements[campo].value = origem[campo] || "";
        });
        esconderErroModal(medicacaoError);
        medicacaoModal.hidden = false;
    }

    function abrirModalExclusao(tipo, id, nome) {
        itemParaExcluir = { tipo: tipo, id: id };
        deleteModalMessage.textContent =
            'Deseja realmente excluir "' + nome + '"? Esta ação não pode ser desfeita.';
        deleteModal.hidden = false;
        confirmDeleteBtn.focus();
    }

    tratamentoForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        esconderErroModal(tratamentoError);
        const url = tratamentoEmEdicao
            ? "/api/tratamentos/" + tratamentoEmEdicao.id_tratamento
            : "/api/pacientes/" + idPaciente + "/tratamentos";
        try {
            const response = await api(url, {
                method: tratamentoEmEdicao ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(coletarFormulario(tratamentoForm, camposFormTratamento)),
            });
            if (response.ok) {
                tratamentoModal.hidden = true;
                await carregarTratamentos();
                return;
            }
            const data = await response.json().catch(() => ({}));
            mostrarErroModal(tratamentoError, data.error || "Não foi possível salvar o tratamento.");
        } catch (err) {
            if (err.message !== "Nao autenticado") {
                mostrarErroModal(tratamentoError, "Não foi possível conectar ao servidor. Tente novamente.");
            }
        }
    });

    medicacaoForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        esconderErroModal(medicacaoError);
        const url = medicacaoEmEdicao
            ? "/api/medicacoes/" + medicacaoEmEdicao.id_medicacao
            : "/api/tratamentos/" + idTratamentoParaMedicacao + "/medicacoes";
        try {
            const response = await api(url, {
                method: medicacaoEmEdicao ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(coletarFormulario(medicacaoForm, camposFormMedicacao)),
            });
            if (response.ok) {
                medicacaoModal.hidden = true;
                await carregarTratamentos();
                return;
            }
            const data = await response.json().catch(() => ({}));
            mostrarErroModal(medicacaoError, data.error || "Não foi possível salvar a medicação.");
        } catch (err) {
            if (err.message !== "Nao autenticado") {
                mostrarErroModal(medicacaoError, "Não foi possível conectar ao servidor. Tente novamente.");
            }
        }
    });

    document.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", () => {
            const modal = el.closest(".modal");
            if (modal) modal.hidden = true;
            itemParaExcluir = null;
        });
    });

    novoTratamentoBtn.addEventListener("click", () => abrirModalTratamento());

    confirmDeleteBtn.addEventListener("click", async () => {
        if (!itemParaExcluir) return;
        const alvo = itemParaExcluir;
        confirmDeleteBtn.disabled = true;
        try {
            const url = alvo.tipo === "tratamento"
                ? "/api/tratamentos/" + alvo.id
                : "/api/medicacoes/" + alvo.id;
            const response = await api(url, { method: "DELETE" });
            deleteModal.hidden = true;
            itemParaExcluir = null;
            if (response.ok) {
                await carregarTratamentos();
                return;
            }
            const data = await response.json().catch(() => ({}));
            mostrarErro(data.error || "Não foi possível excluir o registro.");
        } catch (err) {
            if (err.message !== "Nao autenticado") {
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
            await carregarPaciente();
            await carregarTratamentos();
        } catch (err) {
            if (err.message !== "Nao autenticado") {
                mostrarErro("Não foi possível carregar a página. Tente novamente.");
            }
        }
    })();
})();
