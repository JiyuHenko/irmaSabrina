import {missoes, paginas} from "./missoes.js?v=20925268a5a4";

// As atividades conservam o próprio tabuleiro enquanto o viajante consulta o texto ou volta ao mapa.
export function criarCaderno({aoConcluir, aoJogar, podeResponder, aoResponder, aoIrParaPorta, dentroDaCatedral, aoAbrir, aoFechar, aoPausar, objetivo, idPartida}) {
    const painel = document.getElementById("caderno");
    const abas = document.getElementById("caderno-abas");
    const area = document.getElementById("caderno-paginas");
    const premio = document.getElementById("caderno-selo");
    const mensagem = document.getElementById("caderno-missao");
    const quadros = new Map();
    const interativas = new Set(missoes.map(m => m.pagina).filter(Boolean));
    interativas.add("planta"); interativas.add("mapa");
    let paginaAtual, grupo, origemFoco, depoisDeVoltar;
    let pausado = false;

    function sincronizarQuadro(slug,frame) {
        frame.contentWindow?.postMessage({tipo:"compostela:relogio", pausado:pausado || !painel.open || paginaAtual !== slug},location.origin);
    }
    function sincronizar() { quadros.forEach((frame,slug) => sincronizarQuadro(slug,frame)); }
    function pausar(valor) { pausado = Boolean(valor); sincronizar(); }

    function atualizar() {
        if (grupo === undefined) return;
        const missao = missoes[grupo], liberado = !!missao && podeResponder(grupo);
        mensagem.textContent = !missao ? "" : liberado ? "Missão concluída. A pergunta do selo está liberada." : objetivo?.(grupo) || missao.objetivo;
        premio.hidden = !liberado;
        document.getElementById("caderno-porta").hidden = grupo !== 2 || liberado || dentroDaCatedral();
        document.getElementById("caderno-rodape").hidden = !missao;
    }
    function abrir(slug, doHistorico = false) {
        const indice = paginas.findIndex(lista => lista.some(([p]) => p === slug));
        if (indice < 0) return false;
        if(missoes[indice]?.pagina===slug && aoJogar){
            if(doHistorico){
                const registro={...history.state};delete registro.caderno;delete registro.cadernoPartida;
                history.replaceState(registro,"");fecharPelaRota();aoJogar(indice);
            }else if(painel.open)fechar(()=>aoJogar(indice));
            else aoJogar(indice);
            return true;
        }
        const [,titulo] = paginas[indice].find(([p]) => p === slug);
        const jaAberto = painel.open, focoNasAbas = abas.contains(document.activeElement);
        if (!jaAberto) {
            aoAbrir(); origemFoco = document.activeElement;
            painel.showModal();
        }
        if (!doHistorico) {
            const estado = {...history.state,caderno:slug,cadernoPartida:idPartida()};
            if (jaAberto || history.state?.caderno) history.replaceState(estado,"");
            else history.pushState(estado,"");
        }
        grupo = indice; paginaAtual = slug;
        document.getElementById("caderno-titulo").textContent = titulo;
        document.getElementById("caderno-capitulo").textContent = indice < 6 ? "Caderno · Etapa "+(indice+1) : "Caderno da expedição";
        abas.replaceChildren();
        for (const [p,,rotulo] of paginas[indice]) {
            const botao = document.createElement("button");
            botao.type = "button"; botao.textContent = rotulo;
            if (p === slug) botao.setAttribute("aria-current","page");
            botao.addEventListener("click",() => abrir(p)); abas.append(botao);
        }
        if (focoNasAbas) abas.querySelector("[aria-current]").focus({preventScroll:true});
        for (const [p, frame] of quadros) {
            frame.hidden = p !== slug;
            if (p !== slug && !interativas.has(p)) { frame.remove(); quadros.delete(p); }
        }
        if (!quadros.has(slug)) {
            const frame = document.createElement("iframe");
            frame.title = titulo; frame.allowFullscreen = true; frame.referrerPolicy = "same-origin";
            frame.src = "html/"+slug+".html?expedicao=1";
            quadros.set(slug,frame); area.append(frame);
        }
        atualizar(); sincronizar();
        return true;
    }
    function fecharPelaRota() { if (painel.open) { painel.close(); sincronizar(); } }
    function fechar(depois) {
        if (!painel.open) return;
        fecharPelaRota();
        if (history.state?.caderno) {
            depoisDeVoltar = depois;
            history.back();
        } else depois?.();
    }
    function restaurar() {
        if (history.state?.caderno && (history.state.cadernoPartida||"original")===idPartida()) abrir(history.state.caderno,true);
        else fecharPelaRota();
    }
    window.addEventListener("popstate",() => {
        restaurar();
        const acao = depoisDeVoltar; depoisDeVoltar = null; acao?.();
    });
    painel.addEventListener("cancel",e => { e.preventDefault(); fechar(); });
    painel.querySelector("[data-fechar-caderno]").addEventListener("click",() => fechar());
    painel.addEventListener("close",() => {
        aoFechar();
        if (!document.querySelector("dialog[open]") && origemFoco?.isConnected && origemFoco.getClientRects().length && !origemFoco.disabled) origemFoco.focus({preventScroll:true});
    });
    premio.addEventListener("click",() => {
        if (!podeResponder(grupo)) return;
        const i = grupo; fechar(() => aoResponder(i));
    });
    document.getElementById("caderno-porta").addEventListener("click",() => fechar(aoIrParaPorta));
    window.addEventListener("message", e => {
        if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
        const registro = [...quadros].find(([,frame]) => frame.contentWindow === e.source);
        if (!registro) return;
        const [slug, frame] = registro;
        try {
            if (frame.contentWindow.location.pathname !== new URL(frame.src).pathname) return;
        } catch { return; }
        if (e.data.tipo === "compostela:pronto") {
            sincronizarQuadro(slug,frame);
        } else if (e.data.tipo === "compostela:missao" && e.data.pagina === slug) {
            const i = missoes.findIndex(m => m.pagina === slug);
            if (i >= 0) { aoConcluir(i); atualizar(); }
        } else if (!pausado && painel.open && slug === paginaAtual) {
            if (e.data.tipo === "compostela:pausar") aoPausar?.();
            if (e.data.tipo === "compostela:voltar") fechar();
            if (e.data.tipo === "compostela:pagina" && typeof e.data.pagina === "string") abrir(e.data.pagina);
        }
    });
    function reiniciar(){
        fecharPelaRota();quadros.clear();area.replaceChildren();abas.replaceChildren();
        grupo=paginaAtual=origemFoco=depoisDeVoltar=undefined;pausado=false;
    }
    return {abrir, fecharPelaRota, restaurar, atualizar, pausar, reiniciar};
}
