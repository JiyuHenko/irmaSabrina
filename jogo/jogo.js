import {definirResolucao} from "./resolucao.js?v=20925268a5a4";
import { etapas, mantos, peles, chapeus } from "./etapas.js?v=20925268a5a4";
import { missoes, paginas } from "./missoes.js?v=20925268a5a4";
import { criarExploracao } from "./exploracao.js?v=20925268a5a4";
import {criarOficina} from "./oficina.js?v=20925268a5a4";
import { criarCaderno } from "./caderno.js?v=20925268a5a4";
import { criarNarrativa } from "./narrativa.js?v=20925268a5a4";
import { criarTrilha } from "./trilha.js?v=20925268a5a4";
import { travessias } from "./travessia.js?v=20925268a5a4";
import { abrirPartida } from "./partida.js?v=20925268a5a4";
import { ligarInterface } from "./interface.js?v=20925268a5a4";

import {criarPedidos,pedidos} from "./pedidos.js?v=20925268a5a4";
import {criarSomDoCaminho} from "./som-do-caminho.js?v=20925268a5a4";
const el = id => document.getElementById(id);
const aparenciaInicial = {nome:"", capa:mantos[0][1], pele:peles[1][1], chapeu:"viajante"};
const memoriaInicial = {iniciou:false, etapa:0, selos:[], aparencia:aparenciaInicial, som:true, modo:"3D"};
function etapaValida(i) { return Number.isInteger(i) && i >= 0 && i < etapas.length; }
function normalizar(v) {
    const a = v?.aparencia || {};
    const opcao = (valor, lista, padrao) => lista.some(([, id]) => id === valor) ? valor : padrao;
    const indices = lista => Array.isArray(lista) ? [...new Set(lista.filter(etapaValida))] : [];
    const selos = indices(v?.selos);
    const pedidosValidos=lista=>indices(lista).filter(i=>i<pedidos.length);
    const folios=pedidosValidos(v?.folios);
    const anotacoes=pedidosValidos([...folios,...pedidosValidos(v?.anotacoes)]);
    const posicoes = {};
    for (const modo of ["2D","3D","interior"]) {
        const p = v?.posicoes?.[modo];
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y) && etapaValida(p.etapa))
            posicoes[modo] = {x:p.x, y:p.y, etapa:p.etapa, porta:p.porta === true};
    }
    return {
        iniciou:v?.iniciou === true, etapa:etapaValida(v?.etapa) ? v.etapa : 0,
        selos, missoes:indices([...selos,...indices(v?.missoes)]), visitas:indices(v?.visitas), posicoes,
        folios,anotacoes,pedidos:pedidosValidos([...anotacoes,...pedidosValidos(v?.pedidos)]),
        travessias:indices([...selos,...indices(v?.travessias ?? v?.missoes)]), marcos:indices(v?.marcos),
        faseEmCurso:etapaValida(v?.faseEmCurso) ? v.faseEmCurso : null,bandeiraAtual:v?.bandeiraAtual===true,
        paginaSalva:paginas.some(lista=>lista.some(([slug])=>slug===v?.paginaSalva)) ? v.paginaSalva : null,
        prologo:v?.prologo === true || v?.iniciou === true, saltoAssistido:v?.saltoAssistido === true,
        resolucao:["alta","leve"].includes(v?.resolucao)?v.resolucao:"auto",
        som:v?.som !== false, volume:Number.isFinite(v?.volume) ? Math.min(1,Math.max(0,v.volume)) : .55,
        modo:v?.modo === "2D" ? "2D" : "3D", local:v?.local === "interior" ? "interior" : "exterior",
        aparencia:{nome:typeof a.nome === "string" ? a.nome.slice(0,22).trim() : "",
            capa:opcao(a.capa,mantos,aparenciaInicial.capa), pele:opcao(a.pele,peles,aparenciaInicial.pele),
            chapeu:opcao(a.chapeu,chapeus,aparenciaInicial.chapeu)}
    };
}
const partida=abrirPartida(normalizar,memoriaInicial);
let estado=partida.estado;
function gravar(mudanca){estado=partida.gravar(mudanca);}
const trilha=criarTrilha();
const somDoCaminho=criarSomDoCaminho(()=>exploracao.amostrarSom());
function atualizarSom() {
    somDoCaminho.definir(estado.som?estado.volume:0);
    trilha.definir({ativa:estado.som,pausada:el("pausa").open,volume:estado.volume});
    el("pausa-som").checked=estado.som; el("ajuda-salto").checked=estado.saltoAssistido;
    el("pausa-volume").value=Math.round(estado.volume*100);el("volume-atual").value=el("pausa-volume").value+"%";
}
// O navegador autoriza a trilha quando o jogador dá o primeiro comando.
for(const evento of ["click","keydown"]) document.addEventListener(evento,()=>{trilha.despertar();somDoCaminho.despertar();},{once:true,capture:true});
let audio;
function tocar(notas) {
    if (!estado.som || !estado.volume || el("pausa").open) return;
    try {
        audio ||= new AudioContext();
        audio.resume().catch(() => {});
        notas.forEach((hz,i) => {
            const oscilador = audio.createOscillator(), ganho = audio.createGain();
            const tempo = audio.currentTime + i * .13;
            oscilador.type = "sine"; oscilador.frequency.value = hz;
            ganho.gain.setValueAtTime(.001,tempo);
            ganho.gain.exponentialRampToValueAtTime(Math.max(.001,.085*estado.volume), tempo+.025);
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
    definirResolucao(estado.resolucao);el("resolucao-3d").value=estado.resolucao;
    encontros.atualizar();
    const n = estado.selos.length;
    el("saldo").textContent = n === 1 ? "1 selo conquistado de 6" : `${n} de 6 selos conquistados`;
    el("selos-mapa").textContent = `${n} / 6 selos`;
    el("barra-selos").style.width = (n / etapas.length * 100) + "%";
    el("fim").hidden = n !== etapas.length;
    el("cred-titular").textContent = estado.aparencia.nome || "Peregrino de Compostela";
    el("voltar-partida").lastElementChild.textContent = estado.iniciou || naJornada ? "Voltar ao jogo" : "Começar a jogar";
    const seguinte=proximaFase();
    el("cred-etiqueta").textContent = seguinte<0 ? "Expedição concluída" : "Próximo selo · "+etapas[seguinte].selo;
    let pista="Você pode continuar explorando o caminho.";
    if(seguinte>=0){
        pista=missoes[seguinte].objetivo;
        if(!estado.travessias.includes(seguinte))pista="Percorra a fase “"+etapas[seguinte].nome+"”.";
        else if(estado.missoes.includes(seguinte))pista="A pergunta do selo está disponível no diário.";
    }else if(estado.folios.length<pedidos.length)pista="Converse com os moradores para completar seu álbum.";
    el("cred-passagem").textContent=pista;
    for (const btn of document.querySelectorAll("[data-selo]")) {
        const i = Number(btn.dataset.selo), tem = estado.selos.includes(i);
        const situacao=tem ? "Carimbado" : i===seguinte ? "A caminho" : "Por conquistar";
        btn.querySelector(".selo-status").textContent=situacao;
        btn.classList.toggle("conquistado", tem);
        btn.classList.toggle("proximo-selo",i===seguinte);
        btn.setAttribute("aria-label", `${etapas[i].selo}, ${situacao}. Ver etapa.`);
    }
    el("iniciar").querySelector("span").textContent = estado.iniciou ? "Continuar jogo" : "Novo jogo";
    el("novo-jogo").hidden = !estado.iniciou;
    el("nome-viajante").textContent = estado.aparencia.nome || "Meu viajante";
    const som = el("alternar-som");
    som.setAttribute("aria-pressed", String(estado.som));
    som.title = estado.som ? "Silenciar som" : "Ativar som";
    som.setAttribute("aria-label", som.title); atualizarSom();
    som.querySelector("use").setAttribute("href", "jogo/sigilos.svg#" + (estado.som ? "som" : "mudo"));
}
let focoAnterior;
function abrir(dialogo) {
    if (naJornada) exploracao.interromper();
    focoAnterior = document.activeElement;
    dialogo.showModal();
}
document.querySelectorAll("dialog:not(#caderno):not(#pausa)").forEach(dialogo => {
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

let rascunho, retrato, iniciarAposAlfaiate=false, pedidoRetrato=0;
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
            if(retrato)retrato.personalizar(rascunho);
            else el("avatar-preview").replaceChildren(svgViajante(rascunho));
        });
        label.append(input,amostra); grupo.append(label);
    }
}
montarOpcoes("capa",mantos); montarOpcoes("pele",peles); montarOpcoes("chapeu",chapeus);
async function personalizar(iniciar=false) {
    const pedido=++pedidoRetrato;
    iniciarAposAlfaiate=iniciar;
    rascunho = {...estado.aparencia};
    el("form-viajante").querySelector("button[type=submit]").lastChild.textContent=iniciar ? "Começar a expedição" : "Salvar viajante";
    el("apelido").value = rascunho.nome;
    for (const input of el("form-viajante").querySelectorAll("input[type=radio]")) input.checked = input.value === rascunho[input.name];
    el("avatar-preview").replaceChildren(svgViajante(rascunho));
    abrir(el("alfaiate"));
    try {
        const {criarRetrato}=await import("./retrato3d.js?v=20925268a5a4");
        if(pedido===pedidoRetrato && el("alfaiate").open)retrato=criarRetrato(el("avatar-preview"),rascunho);
    } catch { /* O mesmo viajante pode ser personalizado com o retrato ilustrado. */ }
}
el("alfaiate").addEventListener("close",()=>{
    pedidoRetrato++;retrato?.destruir();retrato=null;
});
document.querySelectorAll("[data-personalizar]").forEach(btn=>btn.addEventListener("click",()=>personalizar()));
el("form-viajante").addEventListener("submit", e => {
    e.preventDefault();
    gravar({aparencia:{...rascunho,nome:el("apelido").value}});
    atualizarPassaporte();
    exploracao.personalizar(estado.aparencia);
    el("alfaiate").close();
    if(iniciarAposAlfaiate){iniciarAposAlfaiate=false;narrativa.prologo();}
});

const botoesEtapa = etapas.map((etapa,i) => {
    const li = document.createElement("li"), btn = document.createElement("button"), img = new Image();
    btn.type = "button"; btn.dataset.etapa = i;
    img.src = seloUrl(i); img.width = 38; img.height = 38; img.alt = "";
    const texto = document.createElement("span"), num = document.createElement("small"), nome = document.createElement("strong");
    num.textContent = "Fase "+String(i+1).padStart(2,"0"); nome.textContent = etapa.nome;
    texto.append(num,nome); btn.append(img,texto); li.append(btn); el("lista-etapas").append(li);
    btn.addEventListener("click", () => mover(i)); return btn;
});
let atual = estado.etapa, naJornada = false, visitandoGaleria=false, retornoPassaporte=null;
function proximaFase(){return etapas.findIndex((_,i)=>!estado.selos.includes(i));}
function faseAcessivel(i){return estado.selos.includes(i)||i===proximaFase()||(estado.missoes.includes(i)&&estado.travessias.includes(i));}
function liberada(i) { return faseAcessivel(i)&&estado.travessias.includes(i)&&estado.missoes.includes(i); }
function ficha(i) {
    const e = etapas[i], missao = missoes[i], concluida = estado.selos.includes(i);
    el("hud-selo").src=seloUrl(i);
    el("etapa-numero").textContent = `Fase ${String(i+1).padStart(2,"0")} de 06`;
    el("etapa-selo").src = seloUrl(i); el("etapa-nome").textContent = e.nome; el("etapa-resumo").textContent = e.resumo;
    el("documento-etapa").src = `theme/atlas/etapa-${i+1}.webp`; el("documento-etapa").alt = e.documento;
    el("entrar-etapa").href = "html/"+e.pagina+".html";
    el("etapa-extra").href = "html/"+e.extra[1]+".html"+(e.extra[2] ? "#"+e.extra[2] : "");
    el("etapa-extra").textContent = missao.acao;
    const achado=estado.travessias.includes(i), disponivel=faseAcessivel(i);
    el("iniciar-fase").textContent = achado ? "Rejogar travessia" : "Jogar · "+travessias[i].nome;
    el("iniciar-fase").disabled = !disponivel;
    el("iniciar-fase").classList.toggle("ouro",!achado);el("iniciar-fase").classList.toggle("vidro",achado);
    el("etapa-extra").hidden = !achado || (i === 2 && exploracao.dentro);
    const passos=[achado,estado.missoes.includes(i),concluida];
    document.querySelectorAll(".passos-fase li").forEach((p,j)=>{p.classList.toggle("feito",passos[j]);});
    const progresso = i === 2 && !liberada(i) ? ` ${estado.visitas.length}/6 visitados.` : "";
    el("objetivo-missao").textContent = !disponivel ? "Conquiste o selo da fase "+(proximaFase()+1)+" para avançar na campanha." :
        !achado ? "Alcance o relicário para encontrar "+travessias[i].objeto.toLowerCase()+"." :
        liberada(i) ? (concluida ? "Selo conquistado no passaporte." : "Missão concluída. Responda à pergunta para ganhar o selo.") : missao.objetivo + progresso;
    el("objetivo-missao").parentElement.classList.toggle("concluida",liberada(i));
    el("desafio").disabled = !liberada(i);
    el("desafio").querySelector("span").textContent = concluida ? "Rever pergunta" : liberada(i) ? "Responder ao selo" : "Pergunta bloqueada";
    botoesEtapa.forEach((btn,j) => {
        if (j === i) btn.setAttribute("aria-current","step"); else btn.removeAttribute("aria-current");
        btn.classList.toggle("obtido",estado.selos.includes(j));
        btn.classList.toggle("fechado",!faseAcessivel(j));
        btn.querySelector("small").textContent = "Fase "+String(j+1).padStart(2,"0")+(faseAcessivel(j) ? "" : " · Bloqueada");
    });
}
function concluirMissao(i) {
    if (!etapaValida(i) || estado.missoes.includes(i)) return;
    gravar({missoes:[i]}); ficha(atual); tocar([293.66,369.99]);
}
function visita(i) {
    if (!etapaValida(i))return "";
    const nota=encontros.observar(i);
    if(estado.visitas.includes(i))return nota;
    gravar({visitas:[i]});
    if (estado.visitas.length === 6) concluirMissao(2);
    ficha(atual); caderno.atualizar();return nota;
}
function aoAchado(i){
    gravar({travessias:[i]}); ficha(i);exploracao.atualizar();tocar([293.66,392,493.88]);
    if(i===2){if(!exploracao.dentro)exploracao.rumoPorta();}
    else oficina.abrir(i,true);
}
function selecionar(i,dentro) {
    atual = i; if (!visitandoGaleria && estado.etapa !== i) gravar({etapa:i});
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
    if(visitandoGaleria){navegar("inicio");return;}
    if (history.state?.entradaPelaPorta) history.back();
    else {
        history.replaceState(null,"","#jogar/3");
        aplicarRota(true);
    }
}
const encontros=criarPedidos({memoria:()=>estado,gravar,premiar:()=>tocar([293.66,440,587.33]),
    local:()=>exploracao.fase!==null?"travessia":exploracao.dentro?"interior":"exterior",
    viajar(i,destino){
        el("diario-campo").close();
        if(destino==="foto" && exploracao.dentro)exploracao.examinar(pedidos[i].zona);
        else if(destino==="foto" || exploracao.dentro)exploracao.rumoPorta();
        else exploracao.irPara(pedidos[i].parada,"morador");
    }});
const exploracao = criarExploracao({memoria:() => estado, gravar:m=>{if(!visitandoGaleria)gravar(m);}, criarAvatar:svgViajante, aoSelecionar:selecionar, aoVisitar:i=>visitandoGaleria?"":visita(i),
    aoConversar:encontros.conversa, moradores:pedidos.map(p=>p.parada),aoEncontroNaCarta(i){
        el("morador-carta").textContent=pedidos[i].morador;encontros.conversa(i,el("conversa-carta"));abrir(el("encontro-carta"));
    },
    podeResponder:i=>!visitandoGaleria && liberada(i),
    aoResponder:abrirDesafio, aoAchado, podeJogar:faseAcessivel, aoAbrirJogos:()=>oficina.abrir(),
    abrirPagina:slug => caderno.abrir(slug), entrar:entrarNaCatedral, sair:sairDaCatedral, aoChegar:() => tocar([293.66,392])});
const oficina=criarOficina({idPartida:()=>partida.id,aoConcluir:concluirMissao,
    podeResponder:liberada,responder:abrirDesafio,
    aoAbrir(){if(naJornada)exploracao.interromper();trilha.cena("caderno");},
    aoFechar(){ficha(atual);trilha.cena("mapa");}
});
const caderno = criarCaderno({aoConcluir:concluirMissao,
    aoJogar:i=>oficina.abrir(i,naJornada&&!visitandoGaleria&&faseAcessivel(i)&&estado.travessias.includes(i)), podeResponder:liberada, aoResponder:abrirDesafio,
    idPartida:()=>partida.id,
    aoPausar:abrirPausa,
    objetivo:i=>{
        if(!faseAcessivel(i))return "Você pode explorar este caderno. O selo fica disponível quando chegar a esta fase da campanha.";
        if(!estado.travessias.includes(i))return "Para conquistar o selo, encontre o objeto na travessia desta fase. "+(estado.missoes.includes(i) ? "A missão do caderno já está concluída." : missoes[i].objetivo);
        return "Objeto encontrado · "+travessias[i].objeto+". "+missoes[i].objetivo;
    },
    dentroDaCatedral:() => exploracao.dentro,
    aoIrParaPorta:() => { if (!exploracao.dentro) exploracao.rumoPorta(); },
    aoAbrir:() => { if (naJornada) exploracao.interromper(); trilha.cena("caderno"); }, aoFechar:() => {ficha(atual);trilha.cena("mapa");}});
el("iniciar-fase").addEventListener("click",()=>{
    if(!faseAcessivel(atual))return;
    if(exploracao.dentro)exploracao.jogarFase(atual);else exploracao.irPara(atual,"travessia");
});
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
el("fim").addEventListener("click",e=>{e.preventDefault();if(estado.selos.length===6)narrativa.epilogo();});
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
            avancar.textContent = estado.selos.length === 6 ? "Ver o epílogo" : "Jogar a próxima fase";
            avancar.hidden = false; avancar.focus(); tocar([293.66,369.99,440,587.33]);
        });
        el("respostas").append(btn);
    });
    abrir(el("prova"));
}
el("desafio").addEventListener("click", () => abrirDesafio());
el("prova-avancar").addEventListener("click", () => {
    el("prova").close();
    if (estado.selos.length === 6) narrativa.epilogo();
    else if (naJornada) iniciarSeguinte(proximaFase());
    else navegar("jogar/"+(proximaFase()+1));
});
function iniciarSeguinte(i){
    if(exploracao.dentro){history.replaceState(null,"","#jogar/"+(i+1));exploracao.fecharInterior();}
    exploracao.irPara(i,"travessia");el("area-exploravel").focus();
}
const narrativa=criarNarrativa({
    aoIniciar:()=>{
        gravar({prologo:true});trilha.despertar();navegar("jogar");
    },
    aoFinalizar:()=>navegar("passaporte"),
    aoRetomar:voltarAoJogo
});
el("rever-prologo").addEventListener("click",()=>{el("opcoes-menu").close();narrativa.prologo();});
el("extras-menu").addEventListener("click",()=>abrir(el("opcoes-menu")));
el("abrir-ajuda-menu").addEventListener("click",()=>{el("opcoes-menu").close();abrir(el("ajuda"));});
el("abrir-diario").addEventListener("click",()=>{encontros.atualizar();abrir(el("diario-campo"));});
for(const id of ["diario-campo","opcoes-menu"]){
    el(id).addEventListener("click",event=>{
        if(event.target.closest("[data-rota],[data-etapa],[data-personalizar],#iniciar-fase,#etapa-extra,#entrar-etapa,#desafio,#rumo-porta,#modo-3d,#modo-2d"))el(id).close();
    },true);
}
el("novo-jogo").addEventListener("click",()=>abrir(el("confirmar-novo")));
el("confirmar-reinicio").addEventListener("click",()=>{
    if(naJornada){exploracao.terminar();naJornada=false;}
    caderno.reiniciar();oficina.reiniciar();narrativa.fechar();
    for(const d of document.querySelectorAll("dialog[open]"))d.close();
    estado=partida.nova({som:estado.som,volume:estado.volume,saltoAssistido:estado.saltoAssistido,resolucao:estado.resolucao});
    atual=0;history.replaceState(null,"","#inicio");aplicarRota();atualizarPassaporte();ficha(0);personalizar(true);
});
function abrirPausa(){
    if(!naJornada||el("pausa").open||document.querySelector("#narrativa[open]"))return;
    exploracao.pausar();caderno.pausar(true);
    el("pausa-fase").textContent=visitandoGaleria?"Galeria da catedral":"Fase "+(atual+1)+" · "+etapas[atual].nome;
    el("menu-partida").textContent=visitandoGaleria?"Voltar ao menu":"Salvar e voltar ao menu";
    el("pausa-selo").src=seloUrl(atual);el("pausa").showModal();atualizarSom();
    el("retomar-partida").focus();
}
function fecharPausa(retomar=true){
    if(!el("pausa").open)return;
    el("pausa").close();caderno.pausar(false);atualizarSom();
    if(retomar)exploracao.retomar();
}
el("abrir-pausa").addEventListener("click",abrirPausa);el("caderno-pausa").addEventListener("click",abrirPausa);
el("retomar-partida").addEventListener("click",()=>fecharPausa());
el("pausa").addEventListener("cancel",e=>{e.preventDefault();fecharPausa();});
el("pausa-som").addEventListener("change",e=>{gravar({som:e.target.checked});atualizarPassaporte();});
el("resolucao-3d").addEventListener("change",e=>{gravar({resolucao:e.target.value});definirResolucao(estado.resolucao);});
el("ajuda-salto").addEventListener("change",e=>gravar({saltoAssistido:e.target.checked}));
el("pausa-volume").addEventListener("input",e=>{gravar({volume:Number(e.target.value)/100});atualizarSom();});
el("menu-partida").addEventListener("click",()=>{
    if(!visitandoGaleria)gravar({paginaSalva:el("caderno").open ? history.state?.caderno : null});
    fecharPausa(false);caderno.fecharPelaRota();
    for(const d of document.querySelectorAll("dialog[open]"))d.close();
    navegar("inicio");
});
window.addEventListener("keydown",e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
    if(document.body.classList.contains("em-passaporte")){
        if(e.key==="Escape"&&!document.querySelector("dialog[open]")){
            e.preventDefault();if(estado.iniciou||naJornada)voltarAoJogo();else navegar("inicio");
        }
        return;
    }
    if(!naJornada)return;
    if(e.code==="KeyP" && !e.target.closest?.("input,textarea,select,[contenteditable=true]")){
        e.preventDefault();if(el("pausa").open)fecharPausa();else abrirPausa();
    }else if(e.key==="Escape"&&!document.querySelector("dialog[open]")){e.preventDefault();abrirPausa();}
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
function rotaSalva(){return estado.local==="interior" ? "jogar/3/catedral" : "jogar/"+(estado.etapa+1);}
function voltarAoJogo(){
    if(naJornada && !retornoPassaporte && !visitandoGaleria){
        el("area-exploravel").focus({preventScroll:true});return;
    }
    if(!estado.iniciou && !retornoPassaporte){navegar("inicio");return;}
    navegar(retornoPassaporte || rotaSalva());
}
el("voltar-partida").addEventListener("click",e=>{
    if(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    if(estado.iniciou || naJornada)voltarAoJogo();else personalizar(true);
});
function aplicarRota(focar = false) {
    let hash = location.hash.slice(1);
    if(hash==="retomar"){
        hash=estado.iniciou ? rotaSalva() : "inicio";
        history.replaceState(null,"","#"+hash);
    }
    if (hash === "atividades") { history.replaceState(null,"","#inicio");aplicarRota();oficina.abrir();return; }
    const galeria=hash==="galeria";
    const jogo = galeria ? ["galeria","jogar","3","catedral"] : /^(jogar|percurso)(?:\/([1-6]))?(?:\/(catedral|porta))?$/.exec(hash), passaporte = hash === "passaporte";
    if(passaporte && naJornada && !retornoPassaporte){
        retornoPassaporte=visitandoGaleria?"galeria":rotaSalva();
        exploracao.pausar();
    }else if(!passaporte && retornoPassaporte){
        retornoPassaporte=null;
        if(jogo && galeria===visitandoGaleria)exploracao.retomar();
    }
    if(!passaporte && naJornada && galeria!==visitandoGaleria){exploracao.terminar();naJornada=false;}
    if(!passaporte)visitandoGaleria=galeria;
    el("abrir-diario").hidden=galeria;
    el("sair-galeria").hidden=!galeria;
    el("sair-galeria").textContent=estado.iniciou?"Voltar ao jogo":"Menu inicial";
    if(el("pausa").open)fecharPausa(false);
    if(focar)narrativa.fechar();
    el("tela-inicio").hidden = !!jogo; el("tela-mapa").hidden = !jogo;
    document.body.classList.toggle("em-jogo",!!jogo);
    somDoCaminho.atualizar();
    document.body.classList.toggle("em-passaporte",passaporte);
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
            naJornada = true; atual = destino; if(!galeria)gravar({iniciou:true,etapa:destino}); atualizarPassaporte();
            exploracao.comecar(destino,retomar,dentro,estado.faseEmCurso===destino); ficha(atual);
            if (focar) tocar([220,293.66,369.99]);
        }
        if (dentro) exploracao.abrirInterior(primeiraAbertura&&!galeria);
        else if (exploracao.dentro) { exploracao.fecharInterior(); ficha(atual); }
        else if (!primeiraAbertura && destino !== atual) mover(destino);
        if (jogo[3] === "porta") {
            history.replaceState(history.state,"","#jogar/"+(destino+1));
            exploracao.rumoPorta();
        }
        if(primeiraAbertura && jogo[3]!=="porta"){
            if(!dentro && estado.faseEmCurso===destino && faseAcessivel(destino))exploracao.jogarFase(destino);
        }
        if (focar) { window.scrollTo(0,0); el("area-exploravel").focus({preventScroll:true}); }
        if(primeiraAbertura && !galeria && estado.paginaSalva){
            const pagina=estado.paginaSalva;gravar({paginaSalva:null});
            if(!jogo[2] && !history.state?.caderno)caderno.abrir(pagina);
        }
    } else {
        if (naJornada && !passaporte) { caderno.fecharPelaRota(); exploracao.terminar(); naJornada = false; }
        if (passaporte) {
            atualizarPassaporte();
            window.scrollTo(0,0);
            el("passaporte").scrollIntoView({block:"start"});
            if (focar) el("voltar-partida").focus({preventScroll:true});
        } else window.scrollTo(0,0);
    }
}
document.querySelectorAll("[data-rota]").forEach(a => a.addEventListener("click", e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if(a.dataset.rota==="jogar"&&!estado.iniciou){personalizar(true);return;}
    navegar(a.dataset.rota);
}));
document.querySelector(".skip-game").addEventListener("click",e => {
    e.preventDefault();
    el(naJornada ? "area-exploravel" : "principal").focus();
});
window.addEventListener("hashchange", () => aplicarRota(true));
function conferirPartida(){
    if(!partida.mudouPartida())return false;
    history.replaceState(null,"","#inicio");location.reload();return true;
}
window.addEventListener("pageshow",conferirPartida);
window.addEventListener("storage", event => {
    if(conferirPartida() || !partida.registroAtual(event))return;
    estado=partida.sincronizar();
    atualizarPassaporte(); ficha(atual); caderno.atualizar();
    exploracao.personalizar(estado.aparencia);
});
document.body.classList.add("com-jogo");
ligarInterface({
    antesDeAtualizar(){if(naJornada)exploracao.interromper();},
    mostrarInstalacao(texto){el("opcoes-menu").close();el("instalar-texto").textContent=texto;abrir(el("instalacao"));}
});
atualizarPassaporte(); aplicarRota();
caderno.restaurar();
oficina.restaurar();
