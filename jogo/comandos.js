const teclas = {
    KeyW:[0,-1], ArrowUp:[0,-1], KeyS:[0,1], ArrowDown:[0,1],
    KeyA:[-1,0], ArrowLeft:[-1,0], KeyD:[1,0], ArrowRight:[1,0]
};

export function ligarComandos({disponivel, direcao, aoParar, interagir}) {
    const pad = document.getElementById("direcional");
    const tecladas = new Set(), toques = new Map();
    let ultimoX = 0, ultimoY = 0;
    function enviar() {
        const ativos = new Set([...tecladas,...toques.values()].map(t => teclas[t].join(",")));
        const x = Number(ativos.has("1,0")) - Number(ativos.has("-1,0"));
        const y = Number(ativos.has("0,1")) - Number(ativos.has("0,-1"));
        pad.querySelectorAll("[data-tecla]").forEach(b => b.classList.toggle("pressionado",ativos.has(teclas[b.dataset.tecla].join(","))));
        if (x === ultimoX && y === ultimoY) return;
        ultimoX = x; ultimoY = y; direcao(x,y);
        if (!x && !y) aoParar();
    }
    function limpar() { tecladas.clear(); toques.clear(); enviar(); }
    function editando(e) {
        return e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true],dialog");
    }
    window.addEventListener("keydown",e => {
        if (e.metaKey || e.altKey || e.ctrlKey || editando(e) || !disponivel()) return;
        if (e.code === "KeyE") {
            if (!e.repeat) interagir();
            e.preventDefault(); return;
        }
        if (!teclas[e.code]) return;
        e.preventDefault(); tecladas.add(e.code); enviar();
    });
    window.addEventListener("keyup",e => { if (tecladas.delete(e.code)) enviar(); });
    pad.addEventListener("pointerdown",e => {
        const b = e.target.closest("[data-tecla]");
        if (!b || !disponivel() || e.button !== 0) return;
        e.preventDefault(); pad.setPointerCapture(e.pointerId);
        toques.set(e.pointerId,b.dataset.tecla); enviar();
    });
    pad.addEventListener("pointermove",e => {
        if (!pad.hasPointerCapture(e.pointerId)) return;
        const b = document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-tecla]");
        if (b && pad.contains(b)) toques.set(e.pointerId,b.dataset.tecla); else toques.delete(e.pointerId);
        enviar();
    });
    for (const tipo of ["pointerup","pointercancel","lostpointercapture"]) pad.addEventListener(tipo,e => {
        if (toques.delete(e.pointerId)) enviar();
    });
    // Um acionamento de tecnologia assistiva também dá um passo sem exigir pressão contínua.
    pad.addEventListener("click",e => {
        const b = e.target.closest("[data-tecla]");
        if (!b || e.detail !== 0 || !disponivel()) return;
        const tecla = b.dataset.tecla;
        tecladas.add(tecla); enviar();
        setTimeout(() => { tecladas.delete(tecla); enviar(); },160);
    });
    window.addEventListener("blur",limpar);
    document.addEventListener("visibilitychange",() => { if (document.hidden) limpar(); });
    return {limpar};
}
