(function () {
    "use strict";

    const API_BASE = "";
    const form = document.getElementById("pacienteForm");
    const formTitle = document.getElementById("formTitle");
    const salvarBtn = document.getElementById("salvarBtn");
    const errorEl = document.getElementById("formError");
    const perfilEl = document.getElementById("usuarioPerfil");
    const logoutBtn = document.getElementById("logoutBtn");
    const idadeCalculada = document.getElementById("idadeCalculada");
    const fatoresHidden = document.getElementById("fatores_risco");
    const chips = Array.from(document.querySelectorAll(".chip-option[data-value]"));
    const medicacoesList = document.getElementById("medicacoesFormList");
    const addMedicacaoBtn = document.getElementById("addMedicacaoBtn");
    const cancelarFormBtn = document.getElementById("cancelarFormBtn");
    const voltarFormBtn = document.getElementById("voltarFormBtn");

    const campos = ["nome", "cpf", "data_nascimento", "sexo", "microarea", "telefone", "endereco", "fatores_risco", "ultima_visita"];
    let idPaciente = null;
    let formSujo = false;
    let carregandoInicial = true;
    let snapshotInicial = "";

    function mostrarErro(mensagem) {
        errorEl.textContent = mensagem;
        errorEl.style.display = "block";
    }
    function esconderErro() {
        errorEl.style.display = "none";
        errorEl.textContent = "";
    }
    function setLoading(loading) {
        salvarBtn.disabled = loading;
        salvarBtn.textContent = loading ? "Salvando..." : "Salvar Paciente";
    }

    function soDigitos(v) { return String(v || "").replace(/\D/g, ""); }
    function mascaraCpf(v) {
        const d = soDigitos(v).slice(0, 11);
        const p1 = d.slice(0,3), p2 = d.slice(3,6), p3 = d.slice(6,9), p4 = d.slice(9,11);
        let out = p1;
        if (p2) out += "." + p2;
        if (p3) out += "." + p3;
        if (p4) out += "-" + p4;
        return out;
    }
    function mascaraTelefone(v) {
        const d = soDigitos(v).slice(0, 11);
        if (!d) return "";
        const dd = d.slice(0,2);
        const rest = d.slice(2);
        if (d.length <= 2) return "(" + dd;
        if (d.length <= 6) return "(" + dd + ") " + rest;
        if (d.length <= 10) return "(" + dd + ") " + rest.slice(0,4) + "-" + rest.slice(4);
        return "(" + dd + ") " + rest.slice(0,5) + "-" + rest.slice(5,9);
    }

    function calcularIdade(dataNascimento) {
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
    function atualizarIdade() {
        const val = form.data_nascimento.value;
        const idade = calcularIdade(val);
        idadeCalculada.textContent = idade === null ? "Idade: —" : ("Idade: " + idade + (idade === 1 ? " ano" : " anos"));
    }

    function syncFatoresHidden() {
        const selecionados = chips.filter(c => c.classList.contains("is-selected")).map(c => c.dataset.value);
        fatoresHidden.value = selecionados.join(", ");
    }
    function aplicarFatores(valor) {
        const set = new Set(String(valor || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean));
        chips.forEach(c => c.classList.toggle("is-selected", set.has(c.dataset.value.toLowerCase())));
        syncFatoresHidden();
    }

    function criarLinhaMedicacao(dados = {}) {
        const row = document.createElement("div");
        row.className = "medicacao-form-row";
        row.innerHTML = ''
            + '<div class="form-group"><label>Nome</label><input type="text" name="med_nome" maxlength="120" placeholder="Nome do medicamento" value=""></div>'
            + '<div class="form-group"><label>Dosagem</label><input type="text" name="med_dosagem" maxlength="60" placeholder="Ex.: 500 mg" value=""></div>'
            + '<div class="form-group"><label>Frequência</label><input type="text" name="med_frequencia" maxlength="60" placeholder="Ex.: 8/8h" value=""></div>'
            + '<div class="form-group"><label>Via</label><input type="text" name="med_via" maxlength="40" placeholder="Oral" value=""></div>'
            + '<div class="form-group form-group-full"><label>Observações</label><input type="text" name="med_obs" maxlength="200" placeholder="Observações (opcional)" value=""></div>'
            + '<div class="medicacao-form-row-actions"><button type="button" class="btn btn-small btn-danger btn-auto btn-remove-med">Remover</button></div>';
        row.querySelector('[name="med_nome"]').value = dados.nome || "";
        row.querySelector('[name="med_dosagem"]').value = dados.dosagem || "";
        row.querySelector('[name="med_frequencia"]').value = dados.frequencia || dados.posologia || "";
        row.querySelector('[name="med_via"]').value = dados.via_administracao || dados.via || "";
        row.querySelector('[name="med_obs"]').value = dados.observacoes || dados.observacao || "";
        row.querySelector(".btn-remove-med").addEventListener("click", () => {
            row.remove();
            marcarSujo();
        });
        row.querySelectorAll("input").forEach(inp => inp.addEventListener("input", marcarSujo));
        return row;
    }

    function coletarMedicacoes() {
        return Array.from(medicacoesList.querySelectorAll(".medicacao-form-row")).map(row => ({
            nome: row.querySelector('[name="med_nome"]').value.trim(),
            dosagem: row.querySelector('[name="med_dosagem"]').value.trim(),
            frequencia: row.querySelector('[name="med_frequencia"]').value.trim(),
            via_administracao: row.querySelector('[name="med_via"]').value.trim(),
            observacoes: row.querySelector('[name="med_obs"]').value.trim(),
        })).filter(m => m.nome || m.dosagem || m.frequencia || m.via_administracao || m.observacoes);
    }

    function definirModo() {
        const match = window.location.pathname.match(/^\/pacientes\/(\d+)\/editar\/?$/);
        if (match) {
            idPaciente = match[1];
            formTitle.textContent = "Editar Paciente";
        }
    }

    async function carregarPerfil() {
        const response = await fetch(API_BASE + "/api/me", { credentials: "same-origin" });
        if (!response.ok) { window.location.href = "/login"; return false; }
        const data = await response.json();
        perfilEl.textContent = data.usuario.nome + " (" + data.usuario.tipo_perfil + ")";
        if (data.usuario.tipo_perfil !== "GESTOR") { window.location.href = "/pacientes"; return false; }
        return true;
    }

    async function carregarPaciente() {
        if (!idPaciente) return;
        const response = await fetch(API_BASE + "/api/pacientes/" + idPaciente, { credentials: "same-origin" });
        if (!response.ok) { mostrarErro("Não foi possível carregar os dados do paciente."); return; }
        const paciente = await response.json();
        campos.forEach((campo) => {
            if (!form.elements[campo]) return;
            let valor = paciente[campo] || "";
            if (campo === "cpf") valor = mascaraCpf(valor);
            if (campo === "telefone") valor = mascaraTelefone(valor);
            form.elements[campo].value = valor;
        });
        aplicarFatores(paciente.fatores_risco || "");
        atualizarIdade();

        // carregar medicações existentes (de tratamentos) para edição inline
        try {
            const r = await fetch(API_BASE + "/api/pacientes/" + idPaciente + "/tratamentos", { credentials: "same-origin" });
            if (r.ok) {
                const dados = await r.json();
                const tratamentos = Array.isArray(dados) ? dados : (dados.tratamentos || []);
                const meds = [];
                tratamentos.forEach(t => (t.medicacoes || []).forEach(m => meds.push(m)));
                medicacoesList.innerHTML = "";
                if (meds.length) meds.forEach(m => medicacoesList.appendChild(criarLinhaMedicacao(m)));
            }
        } catch (_) { /* silencioso: medicações inline são conveniência */ }
    }

    function coletarDados() {
        const dados = {};
        campos.forEach((campo) => { dados[campo] = (form.elements[campo].value || "").trim(); });
        dados.cpf = soDigitos(dados.cpf);
        dados.telefone = soDigitos(dados.telefone);
        dados.medicacoes = coletarMedicacoes(); // compat: backend ignora campos desconhecidos
        return dados;
    }

    function snapshot() { return JSON.stringify(coletarDados()); }
    function marcarSujo() {
        if (carregandoInicial) return;
        formSujo = snapshot() !== snapshotInicial;
    }

    async function salvar(event) {
        event.preventDefault();
        esconderErro();
        setLoading(true);
        const url = idPaciente ? API_BASE + "/api/pacientes/" + idPaciente : API_BASE + "/api/pacientes";
        const metodo = idPaciente ? "PUT" : "POST";
        try {
            const response = await fetch(url, {
                method: metodo, credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(coletarDados()),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) { mostrarErro(data.error || "Não foi possível salvar o paciente."); return; }
            formSujo = false;
            snapshotInicial = snapshot();
            window.location.href = "/pacientes/" + data.id_paciente;
        } catch (_) {
            mostrarErro("Não foi possível conectar ao servidor. Tente novamente.");
        } finally {
            setLoading(false);
        }
    }

    function confirmarSaida(href) {
        if (!formSujo) { window.location.href = href; return; }
        if (window.confirm("Você tem alterações não salvas. Deseja sair sem salvar?")) {
            formSujo = false;
            window.location.href = href;
        }
    }

    definirModo();
    chips.forEach(chip => chip.addEventListener("click", () => {
        chip.classList.toggle("is-selected");
        syncFatoresHidden();
        marcarSujo();
    }));
    addMedicacaoBtn.addEventListener("click", () => { medicacoesList.appendChild(criarLinhaMedicacao()); marcarSujo(); });

    const cpfInput = form.elements.cpf;
    const telInput = form.elements.telefone;
    cpfInput.addEventListener("input", (e) => { e.target.value = mascaraCpf(e.target.value); marcarSujo(); });
    telInput.addEventListener("input", (e) => { e.target.value = mascaraTelefone(e.target.value); marcarSujo(); });
    form.data_nascimento.addEventListener("change", () => { atualizarIdade(); marcarSujo(); });
    form.addEventListener("input", (e) => { if (e.target !== cpfInput && e.target !== telInput) marcarSujo(); });
    form.addEventListener("change", marcarSujo);

    [cancelarFormBtn, voltarFormBtn].forEach(btn => {
        if (!btn) return;
        btn.addEventListener("click", (e) => { e.preventDefault(); confirmarSaida(btn.getAttribute("href") || "/pacientes"); });
    });
    window.addEventListener("beforeunload", (e) => {
        if (!formSujo) return;
        e.preventDefault();
        e.returnValue = "";
    });

    form.addEventListener("submit", salvar);
    logoutBtn.addEventListener("click", async () => {
        await fetch(API_BASE + "/api/auth/logout", { method: "POST", credentials: "same-origin" });
        window.location.href = "/login";
    });

    carregarPerfil().then(async (autorizado) => {
        if (!autorizado) return;
        await carregarPaciente();
        atualizarIdade();
        syncFatoresHidden();
        snapshotInicial = snapshot();
        formSujo = false;
        carregandoInicial = false;
    });
})();
