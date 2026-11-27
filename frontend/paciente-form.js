(function () {
    const API_BASE = ""; // mesma origem
    const form = document.getElementById("pacienteForm");
    const formTitle = document.getElementById("formTitle");
    const salvarBtn = document.getElementById("salvarBtn");
    const errorEl = document.getElementById("formError");
    const perfilEl = document.getElementById("usuarioPerfil");
    const logoutBtn = document.getElementById("logoutBtn");
    const campos = [
        "nome", "cpf", "data_nascimento", "sexo", "microarea", "telefone",
        "endereco", "fatores_risco", "ultima_visita",
    ];

    let idPaciente = null;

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

    function definirModo() {
        const match = window.location.pathname.match(/^\/pacientes\/(\d+)\/editar\/?$/);
        if (match) {
            idPaciente = match[1];
            formTitle.textContent = "Editar Paciente";
        }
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

    async function carregarPerfil() {
        const response = await api("/api/me");
        if (!response.ok) throw new Error("Nao foi possivel carregar o perfil");
        const data = await response.json();
        const perfil = data.usuario.tipo_perfil;
        perfilEl.textContent = data.usuario.nome + " (" + perfil + ")";
        // Defesa em profundidade (R08): formularios de escrita sao so do GESTOR.
        if (perfil !== "GESTOR") {
            window.location.href = "/pacientes";
            throw new Error("Acesso proibido");
        }
    }

    async function carregarPaciente() {
        const response = await api("/api/pacientes/" + idPaciente);
        if (!response.ok) throw new Error("Paciente nao encontrado");
        const paciente = await response.json();
        campos.forEach((campo) => {
            if (paciente[campo] != null) form.elements[campo].value = paciente[campo];
        });
    }

    function coletarDados() {
        const dados = {};
        campos.forEach((campo) => {
            dados[campo] = form.elements[campo].value.trim();
        });
        return dados;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        esconderErro();
        setLoading(true);

        const url = idPaciente ? "/api/pacientes/" + idPaciente : "/api/pacientes";
        try {
            const response = await api(url, {
                method: idPaciente ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(coletarDados()),
            });
            if (response.ok) {
                window.location.href = "/pacientes";
                return;
            }
            const data = await response.json().catch(() => ({}));
            mostrarErro(data.error || "Nao foi possivel salvar o paciente.");
        } catch (err) {
            if (err.message !== "Nao autenticado" && err.message !== "Acesso proibido") {
                mostrarErro("Nao foi possivel conectar ao servidor. Tente novamente.");
            }
        } finally {
            setLoading(false);
        }
    });

    logoutBtn.addEventListener("click", async () => {
        await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
        window.location.href = "/login";
    });

    (async () => {
        definirModo();
        try {
            await carregarPerfil();
            if (idPaciente) await carregarPaciente();
        } catch (err) {
            // Redirecionamentos ja foram disparados nas funcoes acima.
        }
    })();
})();
