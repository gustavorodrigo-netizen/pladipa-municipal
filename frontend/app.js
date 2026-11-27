(function () {
    const API_BASE = ""; // mesma origem; ajuste se o backend estiver em outro dominio
    const LOGIN_ENDPOINT = "/api/auth/login";

    const form = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const senhaInput = document.getElementById("senha");
    const btn = document.getElementById("loginBtn");
    const errorEl = document.getElementById("errorMessage");

    function mostrarErro(mensagem) {
        errorEl.textContent = mensagem;
        errorEl.style.display = "block";
    }

    function esconderErro() {
        errorEl.style.display = "none";
    }

    function setLoading(loading) {
        btn.disabled = loading;
        btn.textContent = loading ? "Entrando..." : "Entrar";
        if (loading) esconderErro();
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        esconderErro();
        setLoading(true);

        try {
            const response = await fetch(LOGIN_ENDPOINT, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include", // envia/recebe cookies (HttpOnly)
                body: JSON.stringify({
                    email: emailInput.value.trim(),
                    senha: senhaInput.value,
                }),
            });

            if (response.ok) {
                const data = await response.json();
                // Autenticacao bem-sucedida -> redireciona para /pacientes
                window.location.href = "/pacientes";
            } else if (response.status === 401) {
                // Credenciais invalidas (R09): mensagem generica, sem revelar se o email existe
                mostrarErro("Credenciais invalidas. Verifique seu e-mail e senha.");
            } else {
                const data = await response.json().catch(() => ({}));
                mostrarErro(data.error || "Erro ao autenticar. Tente novamente.");
            }
        } catch (err) {
            mostrarErro("Nao foi possível conectar ao servidor. Tente novamente.");
        } finally {
            setLoading(false);
        }
    });
})();
