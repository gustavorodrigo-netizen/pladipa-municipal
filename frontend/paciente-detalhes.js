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
    const prontuarioNome = document.getElementById("prontuarioNome");
    const errorEl = document.getElementById("detailError");
    const dadosEl = document.getElementById("dadosPaciente");
    const tratamentosEl = document.getElementById("tratamentosConteudo");
    const badgeIdade = document.getElementById("badgeIdade");
    const badgeSexo = document.getElementById("badgeSexo");
    const badgeMicroarea = document.getElementById("badgeMicroarea");
    const metaCpf = document.getElementById("metaCpf");
    const metaSus = document.getElementById("metaSus");
    const copiarCpfBtn = document.getElementById("copiarCpfBtn");
    const copiarSusBtn = document.getElementById("copiarSusBtn");
    const imprimirProntuarioBtn = document.getElementById("imprimirProntuarioBtn");
    const fatoresRiscoConteudo = document.getElementById("fatoresRiscoConteudo");
    const medicacoesUsoConteudo = document.getElementById("medicacoesUsoConteudo");
    const historicoConteudo = document.getElementById("historicoConteudo");
    const copiarListaMedBtn = document.getElementById("copiarListaMedBtn");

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
    let pacienteAtual = null;
    let tratamentosAtuais = [];
    let medicacoesTextoCopia = "";

    const camposFormTratamento = [
        "nome_tratamento", "condicao_relacionada", "descricao", "orientacoes_gerais",
    ];
    const camposFormMedicacao = [
        "nome", "principio_ativo", "concentracao", "forma_farmaceutica",
        "dosagem", "frequencia", "via_administracao",
    ];

    const camposPessoais = [
        ["data_nascimento", "Data de Nascimento"],
        ["telefone", "Telefone"],
        ["endereco", "Endereço"],
        ["ultima_visita", "Última Visita"],
        ["microarea", "Microárea"],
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
        const partes = String(valor).split("-");
        return partes.length === 3 ? partes[2] + "/" + partes[1] + "/" + partes[0] : valor;
    }
    function formatarCpf(cpf) {
        const d = String(cpf || "").replace(/\D/g, "");
        return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : (cpf || "—");
    }
    function formatarTelefone(tel) {
        const d = String(tel || "").replace(/\D/g, "");
        if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
        if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
        return tel || "—";
    }
    function telefoneHref(tel) {
        const d = String(tel || "").replace(/\D/g, "");
        if (!d) return "";
        if (d.length >= 10 && d.length <= 11) return "https://wa.me/55" + d;
        return "tel:+" + d;
    }
    function obterIdade(dataNascimento) {
        if (!dataNascimento) return null;
        const p = String(dataNascimento).split("-");
        if (p.length !== 3) return null;
        const a = parseInt(p[0],10), m = parseInt(p[1],10)-1, d = parseInt(p[2],10);
        if ([a,m,d].some(Number.isNaN)) return null;
        const hoje = new Date();
        let idade = hoje.getFullYear() - a;
        if (hoje.getMonth() < m || (hoje.getMonth() === m && hoje.getDate() < d)) idade--;
        return idade < 0 ? null : idade;
    }
    function formatarIdade(dataNascimento) {
        const i = obterIdade(dataNascimento);
        return i === null ? "—" : (i === 1 ? "1 ano" : i + " anos");
    }

    function copiarTexto(texto, btn) {
        if (!texto || !btn) return;
        const span = btn.querySelector(".btn-copy-text");
        const original = span ? span.textContent : "Copiar";
        navigator.clipboard.writeText(texto).then(() => {
            btn.classList.add("copied");
            if (span) span.textContent = "Copiado!";
            btn.disabled = true;
            setTimeout(() => { btn.classList.remove("copied"); if (span) span.textContent = original; btn.disabled = false; }, 2000);
        }).catch(() => {
            if (span) { span.textContent = "Falha"; setTimeout(() => { span.textContent = original; }, 2000); }
        });
    }

    function renderizar(paciente) {
        pacienteAtual = paciente;
        dadosEl.innerHTML = "";
        prontuarioNome.textContent = paciente.nome || "Paciente";
        badgeIdade.textContent = "Idade: " + formatarIdade(paciente.data_nascimento);
        badgeSexo.textContent = "Sexo: " + (sexos[paciente.sexo] || "Não informado");
        badgeMicroarea.textContent = "Microárea: " + (paciente.microarea || "Não informada");
        badgeMicroarea.className = "pill-badge " + (paciente.microarea ? "pill-sage" : "pill-neutral");

        metaCpf.textContent = formatarCpf(paciente.cpf);
        copiarCpfBtn.disabled = !paciente.cpf;
        copiarCpfBtn.onclick = () => copiarTexto(String(paciente.cpf || "").replace(/\D/g, ""), copiarCpfBtn);

        const sus = paciente.cartao_sus || paciente.cns || "";
        metaSus.textContent = sus || "Não informado";
        copiarSusBtn.disabled = !sus;
        copiarSusBtn.onclick = () => copiarTexto(String(sus), copiarSusBtn);

        camposPessoais.forEach(([campo, rotulo]) => {
            const dt = document.createElement("dt");
            dt.textContent = rotulo;
            const dd = document.createElement("dd");
            if (campo === "telefone" && paciente.telefone) {
                const a = document.createElement("a");
                a.href = telefoneHref(paciente.telefone);
                a.className = "telefone-link num-cell";
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                a.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 3.69 12.8a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 2.6 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L6.91 9.91a16 16 0 0 0 7.18 7.18l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg><span>' + formatarTelefone(paciente.telefone) + '</span>';
                dd.appendChild(a);
            } else if (campo === "data_nascimento") {
                dd.textContent = formatarData(paciente[campo]);
                dd.classList.add("num-cell");
            } else if (campo === "ultima_visita") {
                dd.textContent = formatarData(paciente[campo]);
                dd.classList.add("num-cell");
            } else {
                dd.textContent = valorTexto(paciente[campo]);
            }
            dadosEl.appendChild(dt);
            dadosEl.appendChild(dd);
        });

        // fatores de risco
        fatoresRiscoConteudo.innerHTML = "";
        const riscos = String(paciente.fatores_risco || "").split(",").map(s => s.trim()).filter(Boolean);
        if (riscos.length) {
            riscos.forEach(r => {
                const pill = document.createElement("span");
                pill.className = "pill-badge pill-cream";
                pill.textContent = r;
                fatoresRiscoConteudo.appendChild(pill);
            });
        } else {
            const pill = document.createElement("span");
            pill.className = "pill-badge pill-neutral";
            pill.textContent = "Nenhum informado";
            fatoresRiscoConteudo.appendChild(pill);
        }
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

    function renderizarMedicacoesUso(tratamentos) {
        medicacoesUsoConteudo.innerHTML = "";
        const itens = [];
        tratamentos.forEach(t => {
            (t.medicacoes || []).forEach(m => {
                itens.push({ t: t.nome_tratamento || "Tratamento", m });
            });
        });
        if (!itens.length) {
            medicacoesUsoConteudo.appendChild(mensagemVazia("Nenhuma medicação em uso registrada."));
            medicacoesTextoCopia = "";
            if (copiarListaMedBtn) copiarListaMedBtn.disabled = true;
            return;
        }
        const ul = document.createElement("ul");
        ul.className = "med-uso-list";
        const linhas = ["Medicações em uso - " + (pacienteAtual ? pacienteAtual.nome : "Paciente"), ""];
        itens.forEach(({t, m}) => {
            const li = document.createElement("li");
            li.className = "med-uso-item";
            const nome = criarElemento("strong", "med-uso-nome", valorTexto(m.nome));
            const meta = [];
            if (m.dosagem) meta.push(m.dosagem);
            if (m.frequencia) meta.push(m.frequencia);
            if (m.via_administracao) meta.push(m.via_administracao);
            const det = criarElemento("span", "med-uso-det num-cell", meta.join(" · ") || "Posologia não informada");
            const obs = m.observacoes ? criarElemento("span", "med-uso-obs", "Obs.: " + m.observacoes) : null;
            li.appendChild(nome);
            li.appendChild(det);
            if (obs) li.appendChild(obs);
            ul.appendChild(li);
            let linha = "- " + (m.nome || "") + (meta.length ? " (" + meta.join(", ") + ")" : "");
            if (m.observacoes) linha += " - Obs.: " + m.observacoes;
            linhas.push(linha);
        });
        medicacoesUsoConteudo.appendChild(ul);
        medicacoesTextoCopia = linhas.join("\n");
        if (copiarListaMedBtn) copiarListaMedBtn.disabled = false;
    }

    function renderizarHistorico(tratamentos) {
        historicoConteudo.innerHTML = "";
        if (!tratamentos.length) {
            historicoConteudo.appendChild(mensagemVazia("Nenhum histórico clínico registrado."));
            return;
        }
        const ul = document.createElement("ul");
        ul.className = "historico-list";
        tratamentos.forEach(t => {
            const li = document.createElement("li");
            li.className = "historico-item";
            li.appendChild(criarElemento("strong", "historico-titulo", valorTexto(t.nome_tratamento)));
            const partes = [];
            if (t.condicao_relacionada) partes.push("Condição: " + t.condicao_relacionada);
            if (t.descricao) partes.push(t.descricao);
            if (t.orientacoes_gerais) partes.push("Orientações: " + t.orientacoes_gerais);
            li.appendChild(criarElemento("p", "historico-desc", partes.join(" | ") || "Sem observações registradas."));
            ul.appendChild(li);
        });
        historicoConteudo.appendChild(ul);
    }

    async function carregarTratamentos() {
        const response = await api("/api/pacientes/" + idPaciente + "/tratamentos");
        if (!response.ok) {
            tratamentosAtuais = [];
            tratamentosEl.innerHTML = "";
            tratamentosEl.appendChild(mensagemVazia("Não foi possível carregar tratamentos e medicações."));
            renderizarMedicacoesUso([]);
            renderizarHistorico([]);
            return;
        }
        const dados = await response.json();
        tratamentosAtuais = Array.isArray(dados) ? dados : (dados.tratamentos || []);
        renderizarTratamentos(tratamentosAtuais);
        renderizarMedicacoesUso(tratamentosAtuais);
        renderizarHistorico(tratamentosAtuais);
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

    if (imprimirProntuarioBtn) {
        imprimirProntuarioBtn.addEventListener("click", () => window.print());
    }
    if (copiarListaMedBtn) {
        copiarListaMedBtn.addEventListener("click", () => copiarTexto(medicacoesTextoCopia, copiarListaMedBtn));
    }

    if (novoTratamentoBtn) novoTratamentoBtn.addEventListener("click", () => abrirModalTratamento());

    if (confirmDeleteBtn) confirmDeleteBtn.addEventListener("click", async () => {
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
