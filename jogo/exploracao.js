import {criarCarta} from "./cartografia.js";
import {criarInterior} from "./interior/interior.js";
import {ligarComandos} from "./comandos.js";
import {etapas} from "./etapas.js";

const el = id => document.getElementById(id);
const zonas = ["Nave central","Naves laterais","Cruzeiro","Transepto","Girola","Ábside"];
export function criarExploracao({memoria, gravar, criarAvatar, aoSelecionar, aoVisitar, aoResponder, abrirPagina, entrar, sair, aoChegar}) {
    let ativo = false, dentro = false, selecionada = 0, modo = "2D", perto = null;
    let carta, mundo, interior, versao = 0, gesto = 0, carregando = false;
    let destino = null, paginaNaChegada = null;
    const renderizador = () => dentro ? interior : modo === "3D" ? mundo : carta;
    const local = () => dentro ? "interior" : modo;
    const disponivel = () => ativo && !document.hidden && !document.querySelector("dialog[open]");
    function guardar() {
        const p = renderizador()?.obterPosicao?.();
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
        const registro = {x:p.x, y:p.y, etapa:selecionada, porta:perto?.tipo === "porta"};
        gravar({posicoes:{...memoria().posicoes,[local()]:registro}});
    }
    function guardada(chave) {
        const p = memoria().posicoes[chave];
        return p?.etapa === selecionada ? p : undefined;
    }
    function selecionar(i) {
        selecionada = i;
        aoSelecionar(i,dentro);
    }
    function legenda() {
        let texto, acao;
        if (perto?.tipo === "etapa") { texto = "Parada "+(perto.indice+1)+" · "+etapas[perto.indice].nome; acao = "Abrir caderno"; }
        if (perto?.tipo === "porta") { texto = "Porta da catedral"; acao = "Entrar na catedral"; }
        if (perto?.tipo === "zona") { texto = zonas[perto.indice]; acao = "Examinar espaço"; }
        if (perto?.tipo === "saida") { texto = "Porta oeste · Interior"; acao = "Sair da catedral"; }
        if (destino !== null) texto = destino === "porta" ? "A caminho da porta da catedral…" : "A caminho de "+etapas[destino].nome+"…";
        el("posicao").textContent = texto || (dentro ? "Explorando a planta" : "Explorando a Galícia");
        el("interagir").disabled = !acao || destino !== null;
        el("interagir").querySelector("span").textContent = destino !== null ? "A caminho…" : acao || "Interagir";
        el("rumo-porta").textContent = dentro ? "Caminhar até a saída" : "Caminhar até a catedral";
    }
    function proximidade(ponto) {
        perto = ponto;
        if (destino === "porta" && perto?.tipo === "porta") destino = null;
        if (perto?.tipo === "etapa" && destino === null && selecionada !== perto.indice) selecionar(perto.indice);
        legenda();
    }
    function chegou(i) {
        if (!ativo || dentro || destino !== i) return;
        destino = null; selecionar(i); legenda(); guardar(); aoChegar();
        const pagina = paginaNaChegada; paginaNaChegada = null;
        if (pagina) abrirPagina(pagina);
    }
    function interromper() {
        comandos.limpar(); renderizador()?.parar?.();
        destino = null; paginaNaChegada = null; guardar(); legenda();
    }
    function caminhar(x,y) {
        if (!disponivel() && (x || y)) return;
        if (x || y) { gesto++; destino = null; paginaNaChegada = null; legenda(); }
        renderizador()?.direcao?.(x,y);
    }
    function interagir() {
        if (!disponivel() || destino !== null) return;
        if (perto?.tipo === "porta") { interromper(); entrar(); }
        else if (perto?.tipo === "saida") sair();
        else if (perto?.tipo === "zona") interior?.interagir();
        else if (perto?.tipo === "etapa") abrirPagina(etapas[perto.indice].pagina);
    }
    const comandos = ligarComandos({disponivel,direcao:caminhar,aoParar:guardar,interagir});
    function rumoPorta() {
        if (dentro) { interior?.irSaida(); return; }
        if (perto?.tipo === "porta" && destino === null) { interagir(); return; }
        comandos.limpar(); gesto++; destino = "porta"; paginaNaChegada = null;
        legenda(); renderizador()?.irPorta?.();
    }
    function irPara(i,pagina = null) {
        if (dentro || !Number.isInteger(i) || !etapas[i]) return;
        comandos.limpar(); gesto++; paginaNaChegada = pagina;
        if (perto?.tipo === "etapa" && perto.indice === i && destino === null) {
            selecionar(i); paginaNaChegada = null; if (pagina) abrirPagina(pagina);
            return;
        }
        destino = i; selecionar(i); legenda(); renderizador()?.irPara(i);
    }
    function ler(slug) {
        if (dentro) abrirPagina(slug);
        else irPara(selecionada,slug);
    }
    function mostrarModo() {
        el("mundo-interior").hidden = !dentro;
        el("mundo-2d").hidden = dentro || modo !== "2D";
        el("mundo-3d").hidden = dentro || modo !== "3D";
        el("tela-mapa").classList.toggle("no-interior",dentro);
        el("modo-nome").textContent = dentro ? "Interior da catedral" : modo === "3D" ? "Diorama da expedição" : "Carta da expedição";
        el("titulo-mapa").textContent = dentro ? "Dentro da catedral" : "Mapa da jornada";
        for (const v of ["2D","3D"]) el("modo-"+v.toLowerCase()).setAttribute("aria-pressed",String(v === modo));
    }
    function opcoes(tipo,gate) {
        return {
            etapa:selecionada, aparencia:memoria().aparencia, criarAvatar, etapas,
            onSelecionar:irPara, onChegar:chegou,
            onSemRota:() => {
                destino = null; paginaNaChegada = null; legenda();
                el("modo-status").textContent = "Aproxime-se da trilha para seguir até essa parada.";
            },
            onPerto:p => { if (gate) gate(p); else if (ativo && !dentro && modo === tipo) proximidade(p); },
            onRumoPorta:() => { comandos.limpar(); gesto++; destino = "porta"; paginaNaChegada = null; legenda(); }
        };
    }
    function usarCarta(p, mensagem = "") {
        versao++; carregando = false; mundo?.destruir(); mundo = null;
        carta?.destruir(); modo = "2D"; mostrarModo(); perto = null; destino = null; paginaNaChegada = null;
        carta = criarCarta(el("mundo-2d"), {...opcoes("2D"),posicaoLivre:p});
        el("modo-status").textContent = mensagem; legenda();
    }
    async function usarMundo(posicao, alinharPorta = false) {
        if (!ativo || dentro || carregando || mundo) return;
        const pedido = ++versao, inicioGesto = gesto;
        carregando = true; el("modo-status").textContent = "Preparando o diorama…";
        try {
            const {criarMundo} = await import("./mundo.js");
            if (pedido !== versao) return;
            const host = el("mundo-3d"); host.classList.add("preparando"); host.hidden = false;
            let localInicial = null, pronto = false;
            const instancia = await criarMundo(host,{...opcoes("3D",p => {
                if (pronto && modo === "3D" && ativo && !dentro) proximidade(p);
                else localInicial = p;
            }),posicaoLivre:posicao});
            if (pedido !== versao || gesto !== inicioGesto) {
                instancia.destruir();
                if (pedido === versao) { mostrarModo(); el("modo-status").textContent = "Carta ativa. Selecione 3D para mudar de vista."; }
                return;
            }
            mundo = instancia; mundo.personalizar(memoria().aparencia);
            carta?.destruir(); carta = null; modo = "3D"; pronto = true;
            mostrarModo(); proximidade(localInicial); el("modo-status").textContent = "";
            if (alinharPorta) mundo.alinharPorta();
        } catch {
            if (pedido === versao) { mostrarModo(); el("modo-status").textContent = "3D indisponível neste dispositivo. Carta 2D ativa."; }
        } finally {
            if (pedido === versao) { carregando = false; el("mundo-3d").classList.remove("preparando"); }
        }
    }
    el("modo-2d").addEventListener("click",() => {
        if (modo === "2D" && !carregando) return;
        interromper(); const porta = perto?.tipo === "porta";
        gravar({modo:"2D"}); usarCarta(guardada("2D")); if (porta) carta.alinharPorta();
    });
    el("modo-3d").addEventListener("click",() => {
        if (modo === "3D") return;
        interromper(); gravar({modo:"3D"}); usarMundo(guardada("3D"),perto?.tipo === "porta");
    });
    el("mundo-3d").addEventListener("mundoperdido",() => {
        if (!ativo) return;
        if (dentro) { mundo?.destruir(); mundo = null; modo="2D"; return; }
        const porta = perto?.tipo === "porta";
        interromper(); usarCarta(guardada("2D"),"Exibindo a carta 2D."); if (porta) carta.alinharPorta();
    });
    el("interagir").addEventListener("click",interagir);
    el("rumo-porta").addEventListener("click",rumoPorta);
    window.addEventListener("blur",() => { if (ativo && destino !== null) interromper(); });
    document.addEventListener("visibilitychange",() => { if (document.hidden && ativo) interromper(); });
    window.addEventListener("pagehide",() => { if (ativo) interromper(); });

    function abrirInterior(retomar) {
        if (dentro) return;
        interromper(); versao++; carregando = false;
        dentro = true; selecionar(2); gravar({local:"interior"}); perto = null; mostrarModo();
        el("modo-status").textContent = "";
        interior = criarInterior(el("mundo-interior"),{
            criarAvatar, aparencia:memoria().aparencia, posicaoLivre:retomar ? memoria().posicoes.interior : undefined,
            onPerto:proximidade, onVisita:aoVisitar, visitadas:memoria().visitas, onResponder:() => aoResponder(2),
            onFicha:aberta => { if (aberta) comandos.limpar(); },
            onSair:sair
        });
        legenda(); el("area-exploravel").focus({preventScroll:true});
    }
    function fecharInterior() {
        if (!dentro) return;
        interromper(); interior.destruir(); interior = null; dentro = false; mostrarModo();
        if (!renderizador()) usarCarta();
        renderizador().alinharPorta();
        gravar({local:"exterior"}); guardar();
        if (modo === "2D" && memoria().modo === "3D") usarMundo(undefined,true);
        el("area-exploravel").focus({preventScroll:true});
    }
    function comecar(i,retomar, peloInterior) {
        ativo = true; selecionada = i;
        // A preferência 3D é carregada depois que a carta já responde aos comandos.
        const antes = memoria(), p2 = retomar ? guardada("2D") : undefined, p3 = retomar ? guardada("3D") : undefined;
        usarCarta(p2);
        if (peloInterior) carta.alinharPorta();
        else {
            gravar({local:"exterior"});
            if (antes.modo === "3D") usarMundo(p3);
        }
    }
    function terminar() {
        if (!ativo) return;
        interromper(); ativo = false; versao++; carregando = false;
        dentro = false; perto = null; destino = null;
        interior?.destruir(); mundo?.destruir(); carta?.destruir();
        interior = mundo = carta = null; mostrarModo();
    }
    return {comecar, terminar, abrirInterior, fecharInterior, irPara, ler, rumoPorta, interromper,
        get dentro() { return dentro; },
        personalizar(a) { carta?.personalizar(a); mundo?.personalizar(a); interior?.personalizar(a); }};
}
