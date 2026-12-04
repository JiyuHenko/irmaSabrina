import { etapas, mantos, peles, chapeus } from "./etapas.js";
import { missoes } from "./missoes.js";
import { criarExploracao } from "./exploracao.js";
import { criarCaderno } from "./caderno.js";

const el = id => document.getElementById(id);
const chave = "expedicao-compostela:jornada:v1";
const aparenciaInicial = {nome:"", capa:mantos[0][1], pele:peles[1][1], chapeu:"viajante"};
const memoriaInicial = {iniciou:false, etapa:0, selos:[], aparencia:aparenciaInicial, som:false, modo:"3D"};
function etapaValida(i) { return Number.isInteger(i) && i >= 0 && i < etapas.length; }
function normalizar(v) {
    const a = v?.aparencia || {};
    const opcao = (valor, lista, padrao) => lista.some(([, id]) => id === valor) ? valor : padrao;
    const indices = lista => Array.isArray(lista) ? [...new Set(lista.filter(etapaValida))] : [];
    const selos = indices(v?.selos);
    const posicoes = {};
    for (const modo of ["2D","3D","interior"]) {
        const p = v?.posicoes?.[modo];
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y) && etapaValida(p.etapa))
            posicoes[modo] = {x:p.x, y:p.y, etapa:p.etapa, porta:p.porta === true};
    }
    return {
        iniciou:v?.iniciou === true, etapa:etapaValida(v?.etapa) ? v.etapa : 0,
        selos, missoes:indices([...selos,...indices(v?.missoes)]), visitas:indices(v?.visitas), posicoes,
        som:v?.som === true, modo:v?.modo === "2D" ? "2D" : "3D", local:v?.local === "interior" ? "interior" : "exterior",
        aparencia:{nome:typeof a.nome === "string" ? a.nome.slice(0,22).trim() : "",
            capa:opcao(a.capa,mantos,aparenciaInicial.capa), pele:opcao(a.pele,peles,aparenciaInicial.pele),
            chapeu:opcao(a.chapeu,chapeus,aparenciaInicial.chapeu)}
    };
}
function ler() {
    try { return normalizar(JSON.parse(localStorage.getItem(chave))); }
    catch { return normalizar(memoriaInicial); }
}
let estado = ler();
function gravar(mudanca) {
    const antes = ler();
    const proximo = {...estado,...mudanca};
    for (const campo of ["selos","missoes","visitas"]) proximo[campo] = [...antes[campo],...estado[campo],...(mudanca[campo] || [])];
    estado = normalizar(proximo);
    try { localStorage.setItem(chave, JSON.stringify(estado)); }
    catch { /* O jogo continua em memória quando o navegador desativa armazenamento. */ }
}
let audio;
function tocar(notas) {
    if (!estado.som) return;
    try {
        audio ||= new AudioContext();
        audio.resume().catch(() => {});
        notas.forEach((hz,i) => {
            const oscilador = audio.createOscillator(), ganho = audio.createGain();
            const tempo = audio.currentTime + i * .13;
            oscilador.type = "sine"; oscilador.frequency.value = hz;
            ganho.gain.setValueAtTime(.001,tempo);
            ganho.gain.exponentialRampToValueAtTime(.085, tempo+.025);
            ganho.gain.exponentialRampToValueAtTime(.001, tempo+.48);
            oscilador.connect(ganho).connect(audio.destination);
            oscilador.start(tempo); oscilador.stop(tempo+.5);
        });
    } catch { /* O áudio é uma preferência opcional. */ }
}
function seloUrl(i) { return `jogo/arte/selo-${i+1}.svg`; }
function svgViajante(a) {
    const svg = el("figura-viajante").content.firstElementChild.cloneNode(true);
    svg.dataset.chapeu = a.chapeu;
    svg.style.setProperty("--capa", a.capa);
    svg.style.setProperty("--pele", a.pele);
    return svg;
}
function atualizarPassaporte() {
    const n = estado.selos.length;
    el("saldo").textContent = n === 1 ? "1 selo conquistado de 6" : `${n} de 6 selos conquistados`;
    el("selos-mapa").textContent = `${n} / 6 selos`;
    el("barra-selos").style.width = (n / etapas.length * 100) + "%";
    el("fim").hidden = n !== etapas.length;
    for (const btn of document.querySelectorAll("[data-selo]")) {
        const i = Number(btn.dataset.selo), tem = estado.selos.includes(i);
        btn.classList.toggle("conquistado", tem);
        btn.setAttribute("aria-label", `${etapas[i].selo}, ${tem ? "conquistado" : "por conquistar"}. Ver etapa.`);
    }
    el("iniciar").querySelector("span").textContent = estado.iniciou ? "Continuar jornada" : "Começar jornada";
    el("nome-viajante").textContent = estado.aparencia.nome || "Meu viajante";
    const som = el("alternar-som");
    som.setAttribute("aria-pressed", String(estado.som));
    som.title = estado.som ? "Silenciar som" : "Ativar som";
    som.setAttribute("aria-label", som.title);
    som.querySelector("use").setAttribute("href", "jogo/sigilos.svg#" + (estado.som ? "som" : "mudo"));
}
let focoAnterior;
function abrir(dialogo) {
    if (naJornada) exploracao.interromper();
    focoAnterior = document.activeElement;
    dialogo.showModal();
}
document.querySelectorAll("dialog:not(#caderno)").forEach(dialogo => {
    dialogo.querySelectorAll("[data-fechar]").forEach(btn => btn.addEventListener("click", () => dialogo.close()));
    dialogo.addEventListener("click", e => {
        if (e.target !== dialogo) return;
        const r = dialogo.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialogo.close();
    });
    dialogo.addEventListener("close", () => { if (!document.querySelector("dialog[open]") && focoAnterior?.checkVisibility?.()) focoAnterior.focus({preventScroll:true}); });
});
el("abrir-ajuda").addEventListener("click", () => abrir(el("ajuda")));
el("alternar-som").addEventListener("click", () => { gravar({som:!estado.som}); atualizarPassaporte(); tocar([293.66,440]); });

let rascunho;
function montarOpcoes(tipo, escolhas) {
    const grupo = el("escolha-"+tipo);
    for (const [rotulo, valor] of escolhas) {
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "radio"; input.name = tipo; input.value = valor; input.setAttribute("aria-label",rotulo);
        const amostra = document.createElement("span");
        if (tipo === "chapeu") amostra.textContent = rotulo;
        else { amostra.style.setProperty("--amostra",valor); label.title = rotulo; }
        input.addEventListener("change", () => {
            rascunho[tipo] = valor;
            el("avatar-preview").replaceChildren(svgViajante(rascunho));
        });
        label.append(input,amostra); grupo.append(label);
    }
}
montarOpcoes("capa",mantos); montarOpcoes("pele",peles); montarOpcoes("chapeu",chapeus);
document.querySelectorAll("[data-personalizar]").forEach(btn => btn.addEventListener("click", () => {
    rascunho = {...estado.aparencia};
    el("apelido").value = rascunho.nome;
    for (const input of el("form-viajante").querySelectorAll("input[type=radio]")) input.checked = input.value === rascunho[input.name];
    el("avatar-preview").replaceChildren(svgViajante(rascunho));
    abrir(el("alfaiate"));
}));
el("form-viajante").addEventListener("submit", e => {
    e.preventDefault();
    gravar({aparencia:{...rascunho,nome:el("apelido").value}});
    atualizarPassaporte();
    exploracao.personalizar(estado.aparencia);
    el("alfaiate").close();
});

const botoesEtapa = etapas.map((etapa,i) => {
    const li = document.createElement("li"), btn = document.createElement("button"), img = new Image();
    btn.type = "button"; btn.dataset.etapa = i;
    img.src = seloUrl(i); img.width = 38; img.height = 38; img.alt = "";
    const texto = document.createElement("span"), num = document.createElement("small"), nome = document.createElement("strong");
    num.textContent = "Etapa "+String(i+1).padStart(2,"0"); nome.textContent = etapa.nome;
    texto.append(num,nome); btn.append(img,texto); li.append(btn); el("lista-etapas").append(li);
    btn.addEventListener("click", () => mover(i)); return btn;
});
let atual = estado.etapa, naJornada = false;
function liberada(i) { return estado.missoes.includes(i); }
function ficha(i) {
    const e = etapas[i], missao = missoes[i], concluida = estado.selos.includes(i);
    el("etapa-numero").textContent = `Etapa ${String(i+1).padStart(2,"0")} de 06`;
    el("etapa-selo").src = seloUrl(i); el("etapa-nome").textContent = e.nome; el("etapa-resumo").textContent = e.resumo;
    el("documento-etapa").src = `theme/atlas/etapa-${i+1}.webp`; el("documento-etapa").alt = e.documento;
    el("entrar-etapa").href = "html/"+e.pagina+".html";
    el("etapa-extra").href = "html/"+e.extra[1]+".html"+(e.extra[2] ? "#"+e.extra[2] : "");
    el("etapa-extra").textContent = missao.acao;
    el("etapa-extra").hidden = i === 2 && exploracao.dentro;
    const progresso = i === 2 && !liberada(i) ? ` ${estado.visitas.length}/6 visitados.` : "";
    el("objetivo-missao").textContent = liberada(i) ? (concluida ? "Selo conquistado no passaporte." : "Missão concluída. Responda à pergunta para ganhar o selo.") : missao.objetivo + progresso;
    el("objetivo-missao").parentElement.classList.toggle("concluida",liberada(i));
    el("desafio").disabled = !liberada(i);
    el("desafio").querySelector("span").textContent = concluida ? "Rever pergunta" : liberada(i) ? "Responder ao selo" : "Pergunta bloqueada";
    botoesEtapa.forEach((btn,j) => {
        if (j === i) btn.setAttribute("aria-current","step"); else btn.removeAttribute("aria-current");
        btn.classList.toggle("obtido",estado.selos.includes(j));
    });
}
function concluirMissao(i) {
    if (!etapaValida(i) || liberada(i)) return;
    gravar({missoes:[i]}); ficha(atual); tocar([293.66,369.99]);
}
function visita(i) {
    if (!etapaValida(i) || estado.visitas.includes(i)) return;
    gravar({visitas:[i]});
    if (estado.visitas.length === 6) concluirMissao(2);
    ficha(atual); caderno.atualizar();
}
function selecionar(i,dentro) {
    atual = i; if (estado.etapa !== i) gravar({etapa:i});
    ficha(i);
    if (naJornada && !dentro && !location.hash.endsWith("/catedral"))
        history.replaceState(history.state,"","#jogar/"+(i+1));
}
function entrarNaCatedral() {
    if (exploracao.dentro) return;
    history.pushState({entradaPelaPorta:true},"","#jogar/3/catedral");
    aplicarRota(true);
}
function sairDaCatedral() {
    if (history.state?.entradaPelaPorta) history.back();
    else {
        history.replaceState(null,"","#jogar/3");
        aplicarRota(true);
    }
}
const exploracao = criarExploracao({memoria:() => estado, gravar, criarAvatar:svgViajante, aoSelecionar:selecionar, aoVisitar:visita,
    aoResponder:abrirDesafio,
    abrirPagina:slug => caderno.abrir(slug), entrar:entrarNaCatedral, sair:sairDaCatedral, aoChegar:() => tocar([293.66,392])});
const caderno = criarCaderno({aoConcluir:concluirMissao, podeResponder:liberada, aoResponder:abrirDesafio,
    dentroDaCatedral:() => exploracao.dentro,
    aoIrParaPorta:() => { if (!exploracao.dentro) exploracao.rumoPorta(); },
    aoAbrir:() => { if (naJornada) exploracao.interromper(); }, aoFechar:() => ficha(atual)});
function mover(i) {
    if (!etapaValida(i) || !naJornada) return;
    if (exploracao.dentro) {
        history.replaceState(null,"","#jogar/"+(i+1));
        exploracao.fecharInterior();
    }
    exploracao.irPara(i);
}
el("entrar-etapa").addEventListener("click", e => { e.preventDefault(); exploracao.ler(etapas[atual].pagina); });
el("etapa-extra").addEventListener("click", e => {
    e.preventDefault();
    if (atual === 2) exploracao.rumoPorta(); else exploracao.ler(missoes[atual].pagina);
});
function linkCaderno(link,slug) {
    link.addEventListener("click", e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); caderno.abrir(slug);
    });
}
linkCaderno(el("fim"),"expedicao-concluida");
linkCaderno(document.querySelector('.rodape a[href="html/referencias.html"]'),"referencias");

let etapaProva = 0;
function abrirDesafio(i = atual) {
    if (!etapaValida(i) || !liberada(i)) return;
    etapaProva = i;
    const e = etapas[etapaProva];
    el("prova").classList.remove("carimbado");
    el("prova-selo").src = seloUrl(i); el("prova-rubrica").textContent = "Desafio da etapa "+(i+1);
    el("titulo-prova").textContent = "Selo da "+e.selo;
    if ([1,3].includes(i)) el("titulo-prova").textContent = "Selo do "+e.selo;
    el("pergunta").textContent = e.pergunta; el("resposta-info").textContent = ""; el("prova-avancar").hidden = true;
    el("respostas").replaceChildren();
    e.opcoes.forEach((opcao,j) => {
        const btn = document.createElement("button");
        btn.type = "button"; btn.textContent = opcao;
        btn.addEventListener("click", () => {
            if (j !== e.certa) {
                btn.disabled = true;
                el("resposta-info").textContent = "Ainda não. Observe as outras pistas e tente outra resposta.";
                return;
            }
            const jaTinha = estado.selos.includes(etapaProva);
            gravar({selos:[etapaProva]}); atualizarPassaporte(); ficha(atual);
            if (!jaTinha) el("prova").classList.add("carimbado");
            for (const resposta of el("respostas").children) resposta.disabled = true;
            btn.classList.add("correta");
            el("resposta-info").textContent = (jaTinha ? "Resposta certa. " : "Selo conquistado! ")+e.motivo;
            const avancar = el("prova-avancar");
            avancar.textContent = estado.selos.length === 6 ? "Ver passaporte completo" : etapaProva < 5 ? "Caminhar à próxima etapa" : "Ver meu passaporte";
            avancar.hidden = false; avancar.focus(); tocar([293.66,369.99,440,587.33]);
        });
        el("respostas").append(btn);
    });
    abrir(el("prova"));
}
el("desafio").addEventListener("click", () => abrirDesafio());
el("prova-avancar").addEventListener("click", () => {
    el("prova").close();
    if (estado.selos.length === 6 || etapaProva === 5) navegar("passaporte");
    else if (naJornada) mover(etapaProva+1);
    else navegar("jogar/"+(etapaProva+2));
});
let seloSelecionado = 0;
document.querySelectorAll("[data-selo]").forEach(btn => btn.addEventListener("click", () => {
    const i = Number(btn.dataset.selo); seloSelecionado = i;
    el("selo-detalhe").src = seloUrl(i); el("titulo-selo").textContent = etapas[i].selo;
    el("selo-estado").textContent = estado.selos.includes(i) ? "Selo conquistado" : "Por conquistar";
    el("selo-origem").textContent = `Etapa ${i+1} · ${etapas[i].nome}. `+etapas[i].resumo;
    abrir(el("selo-info"));
}));
el("selo-ir").addEventListener("click", () => { el("selo-info").close(); navegar("jogar/"+(seloSelecionado+1)); });
function navegar(rota) { if (location.hash === "#"+rota) aplicarRota(true); else location.hash = rota; }
function aplicarRota(focar = false) {
    const hash = location.hash.slice(1);
    if (hash === "atividades") { location.replace("atlas.html#atividades"); return; }
    const jogo = /^(jogar|percurso)(?:\/([1-6]))?(?:\/(catedral|porta))?$/.exec(hash), passaporte = hash === "passaporte";
    el("tela-inicio").hidden = !!jogo; el("tela-mapa").hidden = !jogo;
    document.body.classList.toggle("em-jogo",!!jogo);
    for (const a of document.querySelectorAll(".topo [data-rota]")) {
        if (a.dataset.rota === (jogo ? "jogar" : passaporte ? "passaporte" : "inicio")) a.setAttribute("aria-current","page");
        else a.removeAttribute("aria-current");
    }
    if (jogo) {
        const primeiraAbertura = !naJornada;
        const dentro = jogo[3] === "catedral" || (primeiraAbertura && !jogo[2] && estado.local === "interior");
        const destino = dentro ? 2 : jogo[2] ? Number(jogo[2])-1 : estado.etapa;
        if (dentro && jogo[3] !== "catedral") history.replaceState(history.state,"","#jogar/3/catedral");
        if (primeiraAbertura) {
            const retomar = destino === estado.etapa;
            naJornada = true; atual = destino; gravar({iniciou:true,etapa:destino}); atualizarPassaporte();
            exploracao.comecar(destino,retomar,dentro); ficha(atual);
            if (focar) tocar([220,293.66,369.99]);
        }
        if (dentro) exploracao.abrirInterior(primeiraAbertura);
        else if (exploracao.dentro) { exploracao.fecharInterior(); ficha(atual); }
        else if (!primeiraAbertura && destino !== atual) mover(destino);
        if (jogo[3] === "porta") {
            history.replaceState(history.state,"","#jogar/"+(destino+1));
            exploracao.rumoPorta();
        }
        if (focar) { window.scrollTo(0,0); el("area-exploravel").focus({preventScroll:true}); }
    } else {
        if (naJornada) { caderno.fecharPelaRota(); exploracao.terminar(); naJornada = false; }
        if (passaporte) {
            el("passaporte").scrollIntoView({block:"start"});
            if (focar) el("passaporte").focus({preventScroll:true});
        } else window.scrollTo(0,0);
    }
}
document.querySelectorAll("[data-rota]").forEach(a => a.addEventListener("click", e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); navegar(a.dataset.rota);
}));
document.querySelector(".skip-game").addEventListener("click",e => {
    e.preventDefault();
    el(naJornada ? "area-exploravel" : "principal").focus();
});
window.addEventListener("hashchange", () => aplicarRota(true));
window.addEventListener("storage", event => {
    if (event.key !== chave) return;
    const nova = ler();
    estado = {...estado, selos:nova.selos, missoes:nova.missoes, visitas:nova.visitas, aparencia:nova.aparencia, som:nova.som};
    atualizarPassaporte(); ficha(atual); caderno.atualizar();
    exploracao.personalizar(estado.aparencia);
});
document.body.classList.add("com-jogo");
atualizarPassaporte(); aplicarRota();
caderno.restaurar();
