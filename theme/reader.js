(() => {
    if (window.parent === window || new URLSearchParams(location.search).get("expedicao") !== "1") return;

    document.documentElement.classList.add("leitor-expedicao");
    const pagina = location.pathname.split("/").pop().replace(/\.html$/, "");
    const curso = new Map(Array.from(document.querySelectorAll("#siteNav a[href]"), link => {
        const url = new URL(link.href);
        return [url.pathname, url.pathname.split("/").pop().replace(/\.html$/, "")];
    }));
    const inicio = new URL("../index.html", location.href);
    const visitados = new Set();
    let concluida = false;
    let pausaDoCaderno = false;
    let pausada = document.hidden;
    const atrasos = new Set();
    const midias = new Set();

    function enviar(tipo, dados = {}) {
        window.parent.postMessage({ tipo: "compostela:" + tipo, ...dados }, location.origin);
    }

    function concluir(missao) {
        if (missao === pagina && !concluida) {
            concluida = true;
            enviar("missao", { pagina });
        }
    }

    function armar(atraso) {
        atraso.inicio = performance.now();
        atraso.id = setTimeout(() => {
            atrasos.delete(atraso);
            atraso.acao();
        }, atraso.restante);
    }
    function suspenderMidia(midia) {
        if (midia && !midia.paused && !midia.ended) {
            midias.add(midia);
            midia.pause();
        }
    }
    function atualizarPausa() {
        const proxima = pausaDoCaderno || document.hidden;
        if (proxima === pausada) return;
        pausada = proxima;
        for (const atraso of atrasos) {
            if (pausada) {
                clearTimeout(atraso.id);
                atraso.restante = Math.max(0, atraso.restante - (performance.now() - atraso.inicio));
            } else armar(atraso);
        }
        const somJogo = window.$exeDevices?.iDevice?.gamification?.media?.playerAudio;
        if (pausada) {
            document.querySelectorAll("audio,video").forEach(suspenderMidia);
            suspenderMidia(somJogo);
        } else {
            for (const midia of midias) {
                if (midia.isConnected || midia === somJogo) midia.play().catch(() => {});
            }
            midias.clear();
        }
    }
    window.addEventListener("message",e => {
        if (e.origin !== location.origin || e.source !== window.parent ||
            e.data?.tipo !== "compostela:relogio" || typeof e.data.pausado !== "boolean") return;
        pausaDoCaderno = e.data.pausado;
        atualizarPausa();
    });
    document.addEventListener("visibilitychange",atualizarPausa);
    document.addEventListener("play",e => { if (pausada) suspenderMidia(e.target); },true);
    window.CompostelaMissao = {
        concluir,
        get pausada() { return pausada; },
        agendar(acao, duracao) {
            const atraso = {acao,restante:duracao};
            atrasos.add(atraso);
            if (!pausada) armar(atraso);
        },
        visitarPonto(instancia, id) {
            if (pagina !== "caminho-de-santiago") return;
            visitados.add(instancia + ":" + id);
            const status = document.querySelector(".leitor-pontos");
            if (status) status.textContent = Math.min(3, visitados.size) + " de 3 pontos do Caminho descobertos";
            if (visitados.size >= 3) concluir(pagina);
        }
    };
    if (pagina === "caminho-de-santiago") {
        const status = document.createElement("p");
        status.className = "leitor-pontos";
        status.setAttribute("role", "status");
        status.textContent = "Descubra três pontos diferentes nos mapas do Caminho.";
        document.querySelector(".idevice_node.map")?.before(status);
    }

    for (const link of document.querySelectorAll("article a[href]")) {
        const url = new URL(link.href);
        if (url.origin !== location.origin && ["https:", "http:"].includes(url.protocol)) {
            link.target = "_blank";
            link.relList.add("noopener", "noreferrer");
        }
    }
    document.addEventListener("click", event => {
        const link = event.target.closest("a[href]");
        if (!link || event.defaultPrevented || link.getAttribute("href").startsWith("#")) return;
        const url = new URL(link.href);
        if (url.origin !== location.origin) return;
        if (url.pathname === inicio.pathname || url.pathname === new URL("./", inicio).pathname) {
            event.preventDefault();
            enviar("voltar");
        } else if (curso.has(url.pathname)) {
            event.preventDefault();
            enviar("pagina", { pagina: curso.get(url.pathname) });
        }
    });

    for (const foto of document.querySelectorAll(".exe-text-template figure img")) {
        if (foto.closest("a,button")) continue;
        const figura = foto.closest("figure");
        const descricao = figura.querySelector(".title")?.textContent.trim() || foto.alt || "Fotografia";
        const ampliar = document.createElement("button");
        ampliar.type = "button";
        ampliar.className = "leitor-ampliar";
        ampliar.setAttribute("aria-label", "Ampliar imagem · " + descricao);
        ampliar.setAttribute("aria-haspopup", "dialog");
        foto.replaceWith(ampliar);
        ampliar.append(foto);
        ampliar.addEventListener("click", () => {
            const dialogo = document.createElement("dialog");
            dialogo.className = "leitor-fotografia";
            dialogo.setAttribute("aria-label", descricao);
            const fechar = document.createElement("button");
            fechar.type = "button";
            fechar.className = "leitor-fechar-foto";
            fechar.textContent = "Fechar imagem";
            const visor = document.createElement("div");
            visor.className = "leitor-visor";
            const zoom = document.createElement("button");
            zoom.type = "button";
            zoom.className = "leitor-zoom";
            zoom.setAttribute("aria-label", "Imagem em tamanho original");
            zoom.setAttribute("aria-pressed", "false");
            zoom.addEventListener("click", () => {
                zoom.setAttribute("aria-pressed", String(zoom.getAttribute("aria-pressed") !== "true"));
            });
            const imagem = document.createElement("img");
            imagem.src = foto.currentSrc || foto.src;
            imagem.alt = foto.alt || descricao;
            const legenda = document.createElement("p");
            legenda.textContent = figura.querySelector("figcaption")?.textContent.trim() || descricao;
            zoom.append(imagem);
            visor.append(zoom);
            dialogo.append(fechar, visor, legenda);
            document.body.append(dialogo);
            fechar.addEventListener("click", () => dialogo.close());
            dialogo.addEventListener("close", () => dialogo.remove(), { once: true });
            dialogo.showModal();
        });
    }

    document.addEventListener("keydown", event => {
        if ((event.key === "p" || event.key === "P") && !event.repeat && !event.defaultPrevented &&
            !event.ctrlKey && !event.altKey && !event.metaKey && !event.isComposing &&
            !event.target.closest?.("input:not([type=radio]):not([type=checkbox]):not([type=button]),textarea,select,[contenteditable]:not([contenteditable=false])")) {
            event.preventDefault(); enviar("pausar"); return;
        }
        if (event.key !== "Escape" || event.defaultPrevented || document.fullscreenElement || document.querySelector("dialog[open]")) return;
        const botoesFechar = document.querySelectorAll(".MQP-LinkDetailClose,.MQP-LinkClose,.MQP-LinkCloseOptions,.CCGMP-LinkClose");
        const aberto = Array.from(botoesFechar).find(botao => botao.getClientRects().length);
        event.preventDefault();
        if (aberto) aberto.click();
        else enviar("voltar");
    });
    enviar("pronto");
})();

(() => {
    const toggle = document.getElementById("siteNavToggler");
    const menu = document.getElementById("siteNav");
    const compact = window.matchMedia("(max-width: 850px)");
    const menuParameter = new URLSearchParams(location.search).get("nav");

    function setMenu(open) {
        document.body.classList.toggle("siteNav-off", !open);
        toggle.setAttribute("aria-expanded", String(open));
        menu.hidden = !open;
    }

    toggle.hidden = false;
    setMenu(menuParameter === null ? !compact.matches : menuParameter === "true");
    toggle.addEventListener("click", () => setMenu(menu.hidden));
    compact.addEventListener("change", () => setMenu(!compact.matches));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && compact.matches && !menu.hidden) {
            setMenu(false);
            toggle.focus();
        }
    });

    for (const button of document.querySelectorAll(".box-toggle")) {
        const article = button.closest("article");
        const content = article.querySelector(".box-content");
        content.id ||= article.id + "-content";
        button.setAttribute("aria-controls", content.id);
        button.setAttribute("aria-expanded", "true");
        new MutationObserver(() => {
            button.setAttribute("aria-expanded", String(!article.classList.contains("minimized")));
        }).observe(article, { attributes: true, attributeFilter: ["class"] });
    }
})();
