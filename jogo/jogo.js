import { etapas, mantos, peles, chapeus } from "./etapas.js";
import { criarCarta } from "./cartografia.js";

const el = id => document.getElementById(id);
const chave = "expedicao-compostela:jornada:v1";
const aparenciaInicial = {nome:"", capa:mantos[0][1], pele:peles[1][1], chapeu:"viajante"};
const memoriaInicial = {iniciou:false, etapa:0, selos:[], aparencia:aparenciaInicial, som:false, modo:"3D"};
function etapaValida(i) { return Number.isInteger(i) && i >= 0 && i < etapas.length; }
function normalizar(v) {
    const a = v?.aparencia || {};
    const opcao = (valor, lista, padrao) => lista.some(([, id]) => id === valor) ? valor : padrao;
    return {
        iniciou:v?.iniciou === true, etapa:etapaValida(v?.etapa) ? v.etapa : 0,
        selos:Array.isArray(v?.selos) ? [...new Set(v.selos.filter(etapaValida))] : [],
        som:v?.som === true, modo:v?.modo === "2D" ? "2D" : "3D",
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
    // Selos já conquistados em outra aba também pertencem ao passaporte.
    const antes = ler();
    estado = normalizar({...estado, ...mudanca, selos:[...antes.selos, ...estado.selos, ...(mudanca.selos || [])]});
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
    focoAnterior = document.activeElement;
    dialogo.showModal();
}
document.querySelectorAll("dialog").forEach(dialogo => {
    dialogo.querySelectorAll("[data-fechar]").forEach(btn => btn.addEventListener("click", () => dialogo.close()));
    dialogo.addEventListener("click", e => {
        if (e.target !== dialogo) return;
        const r = dialogo.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialogo.close();
    });
    dialogo.addEventListener("close", () => { if (focoAnterior?.checkVisibility?.()) focoAnterior.focus({preventScroll:true}); });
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
    carta?.personalizar(estado.aparencia); mundo?.personalizar(estado.aparencia);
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
let atual = estado.etapa, carta, mundo, sessaoMapa = 0, tentativa = 0, carregando = false, modo = "2D", naJornada = false;
function ficha(i) {
    const e = etapas[i], concluida = estado.selos.includes(i);
    el("etapa-numero").textContent = `Etapa ${String(i+1).padStart(2,"0")} de 06`;
    el("etapa-selo").src = seloUrl(i); el("etapa-nome").textContent = e.nome; el("etapa-resumo").textContent = e.resumo;
    el("documento-etapa").src = `theme/atlas/etapa-${i+1}.webp`;
    el("documento-etapa").alt = e.documento;
    el("entrar-etapa").href = "html/"+e.pagina+".html";
    el("etapa-extra").href = "html/"+e.extra[1]+".html"+(e.extra[2] ? "#"+e.extra[2] : "");
    el("etapa-extra").textContent = e.extra[0]; el("desafio").lastChild.textContent = concluida ? " Rever desafio" : " Desafio do selo";
    botoesEtapa.forEach((btn,j) => {
        if (j === i) btn.setAttribute("aria-current","step"); else btn.removeAttribute("aria-current");
        btn.classList.toggle("obtido",estado.selos.includes(j));
    });
}
function chegou(i) {
    if (!naJornada || i !== atual) return;
    el("posicao").textContent = `Parada ${i+1} · ${etapas[i].nome}`;
    tocar([293.66,392]);
}
function mover(i) {
    if (!etapaValida(i) || !naJornada) return;
    if (atual === i) return;
    atual = i; gravar({etapa:i}); ficha(i);
    history.replaceState(null,"","#jogar/"+(i+1));
    el("posicao").textContent = "A caminho de "+etapas[i].nome+"…";
    (modo === "3D" ? mundo : carta)?.irPara(i);
}
function mostrarModo(novo) {
    modo = novo;
    el("mundo-3d").hidden = novo !== "3D";
    el("mundo-2d").hidden = novo !== "2D";
    el("modo-nome").textContent = novo === "3D" ? "Diorama da expedição" : "Carta da expedição";
    for (const nome of ["2D","3D"]) el("modo-"+nome.toLowerCase()).setAttribute("aria-pressed",String(novo === nome));
}
function montarCarta() {
    carta?.destruir();
    carta = criarCarta(el("mundo-2d"), {etapa:atual, aparencia:estado.aparencia, onSelecionar:mover, onChegar:chegou, etapas, criarAvatar:svgViajante});
}
function usarCarta(mensagem="") {
    tentativa++; carregando = false;
    mundo?.destruir(); mundo = null;
    mostrarModo("2D"); montarCarta();
    el("modo-status").textContent = mensagem;
    el("posicao").textContent = `Parada ${atual+1} · ${etapas[atual].nome}`;
}
async function usarMundo() {
    if (!naJornada || carregando || mundo) return;
    const sessao = sessaoMapa, pedido = ++tentativa;
    carregando = true;
    el("modo-status").textContent = "Preparando o diorama…";
    try {
        const {criarMundo} = await import("./mundo.js");
        if (sessao !== sessaoMapa || pedido !== tentativa) return;
        // Um elemento invisível por visibility conserva dimensões para a câmera.
        const host = el("mundo-3d"); host.classList.add("preparando"); host.hidden = false;
        const inicio = atual;
        const instancia = await criarMundo(host,{etapa:inicio,aparencia:estado.aparencia,onSelecionar:mover,onChegar:chegou});
        if (sessao !== sessaoMapa || pedido !== tentativa) { instancia.destruir(); return; }
        mundo = instancia; mundo.personalizar(estado.aparencia);
        carta?.destruir(); carta = null;
        host.classList.remove("preparando"); mostrarModo("3D"); el("modo-status").textContent = "";
        if (inicio !== atual) mundo.irPara(atual);
        else el("posicao").textContent = `Parada ${atual+1} · ${etapas[atual].nome}`;
    } catch {
        if (sessao === sessaoMapa && pedido === tentativa) usarCarta("3D indisponível neste dispositivo. Carta 2D ativa.");
    } finally {
        if (pedido === tentativa) carregando = false;
        if (!carregando) el("mundo-3d").classList.remove("preparando");
    }
}
el("mundo-3d").addEventListener("mundoperdido", () => { if (naJornada) usarCarta("Exibindo a carta 2D."); });
el("modo-2d").addEventListener("click", () => { gravar({modo:"2D"}); usarCarta(); });
el("modo-3d").addEventListener("click", () => { gravar({modo:"3D"}); usarMundo(); });

let etapaProva = 0;
function abrirDesafio() {
    etapaProva = atual;
    const e = etapas[etapaProva];
    el("prova").classList.remove("carimbado");
    el("prova-selo").src = seloUrl(atual); el("prova-rubrica").textContent = "Desafio da etapa "+(atual+1);
    el("titulo-prova").textContent = "Selo da "+e.selo;
    if ([1,3].includes(atual)) el("titulo-prova").textContent = "Selo do "+e.selo;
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
el("desafio").addEventListener("click", abrirDesafio);
el("prova-avancar").addEventListener("click", () => {
    el("prova").close();
    if (estado.selos.length === 6 || etapaProva === 5) navegar("passaporte");
    else mover(etapaProva+1);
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
    const jogo = /^(jogar|percurso)(?:\/([1-6]))?$/.exec(hash), passaporte = hash === "passaporte";
    el("tela-inicio").hidden = !!jogo; el("tela-mapa").hidden = !jogo;
    document.body.classList.toggle("em-jogo",!!jogo);
    for (const a of document.querySelectorAll(".topo [data-rota]")) {
        if (a.dataset.rota === (jogo ? "jogar" : passaporte ? "passaporte" : "inicio")) a.setAttribute("aria-current","page");
        else a.removeAttribute("aria-current");
    }
    if (jogo) {
        const destino = jogo[2] ? Number(jogo[2])-1 : estado.etapa;
        if (!naJornada) {
            naJornada = true; atual = destino; gravar({iniciou:true, etapa:atual});
            atualizarPassaporte(); ficha(atual); usarCarta();
            if (estado.modo === "3D") usarMundo();
            if (focar) tocar([220,293.66,369.99]);
        } else mover(destino);
        window.scrollTo(0,0);
        if (focar) el("titulo-mapa").focus({preventScroll:true});
    } else {
        if (naJornada) {
            naJornada = false; sessaoMapa++; tentativa++; carregando = false;
            mundo?.destruir(); carta?.destruir(); mundo = null; carta = null;
        }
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
window.addEventListener("hashchange", () => aplicarRota(true));
window.addEventListener("storage", event => {
    if (event.key !== chave) return;
    const nova = ler();
    estado = {...estado, selos:nova.selos, aparencia:nova.aparencia, som:nova.som};
    atualizarPassaporte(); ficha(atual);
    carta?.personalizar(estado.aparencia); mundo?.personalizar(estado.aparencia);
});
document.body.classList.add("com-jogo");
atualizarPassaporte(); aplicarRota();
