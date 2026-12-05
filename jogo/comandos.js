const teclas = {
    KeyW:[0,-1], ArrowUp:[0,-1], KeyS:[0,1], ArrowDown:[0,1],
    KeyA:[-1,0], ArrowLeft:[-1,0], KeyD:[1,0], ArrowRight:[1,0]
};
const campoDeTexto = "input,textarea,select,[contenteditable]:not([contenteditable=false]),dialog";
const controle = "button,a,summary,label,input,select,textarea,dialog,[contenteditable=true],[role=button],[role=link]";
const raio = 38, zonaMorta = 6;
const ritmoDeCorrida = 1.6;

export function ligarComandos({disponivel, direcao, aoParar, interagir, pular}) {
    const mapa = document.getElementById("area-exploravel");
    const pad = document.getElementById("direcional");
    const base = document.getElementById("analogico");
    const acoes = document.getElementById("acoes-toque");
    const tecladas = new Set(), shifts = new Set(), setas = new Map(), pressionadas = new Map();
    let polegar = null, ultimoX = 0, ultimoY = 0, ultimoRitmo = 1;

    function enviar() {
        const ativos = new Set([...tecladas,...setas.values()].map(t => teclas[t].join(",")));
        let x = Number(ativos.has("1,0")) - Number(ativos.has("-1,0")) + (polegar?.dx || 0);
        let y = Number(ativos.has("0,1")) - Number(ativos.has("0,-1")) + (polegar?.dy || 0);
        const escala = Math.max(1,Math.hypot(x,y));
        x /= escala; y /= escala;
        for (const botao of pad.querySelectorAll("[data-tecla]"))
            botao.classList.toggle("pressionado",ativos.has(teclas[botao.dataset.tecla].join(",")));
        const ritmo = shifts.size && tecladas.size && (x || y) ? ritmoDeCorrida : 1;
        if (x === ultimoX && y === ultimoY && ritmo === ultimoRitmo) return;
        ultimoX = x; ultimoY = y; ultimoRitmo = ritmo; direcao(x,y,ritmo);
        if (!x && !y) aoParar();
    }
    function soltar(elemento,id) {
        if (typeof id === "number" && elemento.hasPointerCapture(id)) elemento.releasePointerCapture(id);
    }
    function ocultarPolegar() {
        if (!polegar) return;
        const {id} = polegar; polegar = null;
        base.classList.remove("ativo"); soltar(mapa,id);
    }
    function limpar() {
        ocultarPolegar();
        for (const id of setas.keys()) soltar(pad,id);
        for (const [id,botao] of pressionadas) {
            botao.classList.remove("pressionado"); soltar(botao,id);
        }
        pressionadas.clear(); tecladas.clear(); shifts.clear(); setas.clear(); enviar();
    }
    function acionar(acao) {
        if (!disponivel()) return;
        if (acao === "interagir") interagir();
        if (acao === "pular") pular?.();
    }
    window.addEventListener("keydown",e => {
        if (e.metaKey || e.altKey || e.ctrlKey || e.target.closest?.(campoDeTexto) || !disponivel()) return;
        if (e.code === "Space" && e.target.closest?.(controle)) return;
        if (e.code === "Space" || e.code === "KeyE") {
            if (!e.repeat) acionar(e.code === "Space" ? "pular" : "interagir");
            e.preventDefault(); return;
        }
        if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
            if (!e.repeat) { shifts.add(e.code); enviar(); }
            return;
        }
        if (!teclas[e.code]) return;
        e.preventDefault();
        if (!e.repeat) { tecladas.add(e.code); enviar(); }
    });
    window.addEventListener("keyup",e => { if (shifts.delete(e.code) || tecladas.delete(e.code)) enviar(); });

    // O centro acompanha o dedo depois do alcance máximo, inclusive ao mudar de rumo.
    function atualizarPolegar(e) {
        const r = mapa.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        let dx = x-polegar.x, dy = y-polegar.y;
        const distancia = Math.hypot(dx,dy);
        const intensidade = Math.max(0,Math.min(1,(distancia-zonaMorta)/(raio-zonaMorta)));
        if (distancia > raio) {
            dx *= raio/distancia; dy *= raio/distancia;
            polegar.x = x-dx; polegar.y = y-dy;
        }
        const alcance = Math.min(raio,distancia);
        polegar.dx = alcance ? dx/alcance*intensidade : 0;
        polegar.dy = alcance ? dy/alcance*intensidade : 0;
        base.style.setProperty("--origem-x",polegar.x + "px");
        base.style.setProperty("--origem-y",polegar.y + "px");
        base.style.setProperty("--polegar-x",dx + "px");
        base.style.setProperty("--polegar-y",dy + "px");
        enviar();
    }
    mapa.addEventListener("pointerdown",e => {
        if (!base || e.button !== 0 || polegar || e.target.closest(controle) || !disponivel()) return;
        if (e.pointerType === "mouse" && !matchMedia("(max-width:760px)").matches) return;
        const r = mapa.getBoundingClientRect();
        if(e.target.closest("canvas") && e.clientX > r.left+r.width*.52)return;
        e.preventDefault();
        polegar = {id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top,dx:0,dy:0};
        mapa.setPointerCapture(e.pointerId); base.classList.add("ativo");
        atualizarPolegar(e);
    });
    mapa.addEventListener("pointermove",e => {
        if (polegar?.id !== e.pointerId) return;
        if (!disponivel()) { limpar(); return; }
        atualizarPolegar(e);
    });

    pad.addEventListener("pointerdown",e => {
        const botao = e.target.closest("[data-tecla]");
        if (!botao || !disponivel() || e.button !== 0) return;
        e.preventDefault(); pad.setPointerCapture(e.pointerId);
        setas.set(e.pointerId,botao.dataset.tecla); enviar();
    });
    pad.addEventListener("pointermove",e => {
        if (!pad.hasPointerCapture(e.pointerId)) return;
        const botao = document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-tecla]");
        if (botao && pad.contains(botao)) setas.set(e.pointerId,botao.dataset.tecla);
        else setas.delete(e.pointerId);
        enviar();
    });
    pad.addEventListener("click",e => {
        const botao = e.target.closest("[data-tecla]");
        if (!botao || e.detail !== 0 || !disponivel()) return;
        // Um leitor de tela pode dar um passo sem exigir que o botão seja segurado.
        const id = Symbol();
        setas.set(id,botao.dataset.tecla); enviar();
        setTimeout(() => { if(setas.delete(id)) enviar(); },160);
    });

    acoes?.addEventListener("pointerdown",e => {
        const botao = e.target.closest("[data-acao]");
        if (!botao || botao.disabled || e.button !== 0 || !disponivel()) return;
        e.preventDefault(); botao.setPointerCapture(e.pointerId);
        pressionadas.set(e.pointerId,botao); botao.classList.add("pressionado");
        acionar(botao.dataset.acao);
    });
    acoes?.addEventListener("click",e => {
        const botao = e.target.closest("[data-acao]");
        if (botao && !botao.disabled && e.detail === 0) acionar(botao.dataset.acao);
    });
    for (const tipo of ["pointerup","pointercancel","lostpointercapture"]) {
        mapa.addEventListener(tipo,e => {
            if (polegar?.id === e.pointerId) { ocultarPolegar(); enviar(); }
            const botao = pressionadas.get(e.pointerId);
            if (botao) {
                pressionadas.delete(e.pointerId);
                botao.classList.toggle("pressionado",[...pressionadas.values()].includes(botao));
            }
        });
        pad.addEventListener(tipo,e => { if (setas.delete(e.pointerId)) enviar(); });
    }
    window.addEventListener("blur",limpar);
    document.addEventListener("visibilitychange",() => { if (document.hidden) limpar(); });
    return {limpar,reaplicar:() => direcao(ultimoX,ultimoY,ultimoRitmo)};
}
