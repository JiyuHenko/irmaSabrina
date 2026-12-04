const arquivo = new URL("./audio/vigilia-das-estrelas.mp3?v=daaee1257c8b", import.meta.url);

export function criarTrilha() {
    const musica = new Audio();
    musica.preload = "none";
    musica.loop = true;

    let ativa = false;
    let pausada = false;
    let volume = 0.5;
    let ambiente = "menu";
    let houveGesto = false;
    let paginaAusente = false;

    function atualizar() {
        const ganho = ambiente === "caderno" ? 0.55 : 1;
        musica.volume = volume * ganho;
        if (!houveGesto || !ativa || pausada || !volume || paginaAusente || document.hidden) {
            musica.pause();
            return;
        }
        if (!musica.src) musica.src = arquivo.href;
        if (musica.paused) {
            // Um navegador pode suspender o play pendente ao ocultar a página.
            // O próximo gesto ou pageshow repete a tentativa se a música estiver ativa.
            musica.play().catch(() => {});
        }
    }

    function despertar() {
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        houveGesto = true;
        atualizar();
    }

    document.addEventListener("visibilitychange", atualizar);
    window.addEventListener("pagehide", () => { paginaAusente = true; atualizar(); });
    window.addEventListener("pageshow", () => { paginaAusente = false; atualizar(); });

    return {
        despertar,
        definir(opcoes) {
            if (typeof opcoes.ativa === "boolean") ativa = opcoes.ativa;
            if (typeof opcoes.pausada === "boolean") pausada = opcoes.pausada;
            if (Number.isFinite(opcoes.volume)) volume = Math.min(1, Math.max(0, opcoes.volume));
            atualizar();
        },
        cena(nome) {
            ambiente = nome;
            atualizar();
        }
    };
}
