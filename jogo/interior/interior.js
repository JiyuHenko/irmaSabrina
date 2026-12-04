import { locais, porta, transitavel, vizinhanca, rotaEntre } from "./geometria.js";
import { criarSalto } from "../caminhada.js";

const ns = "http://www.w3.org/2000/svg";
const planta = new URL("../planta/tracado.svg", import.meta.url).href;
const acervo = new URL("../../html/planta.html", import.meta.url);
let fichas;
function carregarFichas() {
    if (!fichas) {
        fichas = fetch(acervo).then(async resposta => {
            if (!resposta.ok) throw new Error("Acervo indisponível");
            const fonte = new DOMParser().parseFromString(await resposta.text(), "text/html");
            return locais.map(local => {
                const ficha = fonte.querySelector(`.pr-ficha[data-ficha="${local.id}"]`);
                const imagem = ficha.querySelector("figure img");
                const url = new URL(imagem.getAttribute("src"), acervo);
                if (url.origin !== acervo.origin) throw new Error("Imagem indisponível");
                return { nome:ficha.querySelector("h3").textContent, texto:ficha.querySelector("p").textContent,
                    foto:url.href, alt:imagem.alt, credito:ficha.querySelector("figcaption").textContent };
            });
        }).catch(erro => { fichas = null; throw erro; });
    }
    return fichas;
}

function svg(tag, attrs = {}) {
    const no = document.createElementNS(ns, tag);
    for (const [k,v] of Object.entries(attrs)) no.setAttribute(k,v);
    return no;
}
function html(tag, classe, texto) {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto) no.textContent = texto;
    return no;
}
function botao(classe, rotulo, texto) {
    const btn = html("button", classe, texto);
    btn.type = "button"; btn.title = rotulo; btn.setAttribute("aria-label",rotulo);
    return btn;
}
function estilo() {
    if (document.querySelector("link[data-estilo-interior]")) return;
    const link = document.createElement("link");
    link.rel = "stylesheet"; link.dataset.estiloInterior = "";
    link.href = new URL("./interior.css",import.meta.url).href;
    document.head.append(link);
}

export function criarInterior(container, {
    aparencia, criarAvatar, onPerto = () => {}, onVisita = () => {}, onSair = () => {},
    onFicha = () => {}, visitadas = [], onResponder, posicaoLivre
} = {}) {
    estilo();
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
    const raiz = html("div","ci-interior"), ferramentas = html("div","ci-opcoes");
    const destinos = html("select","ci-destinos");
    destinos.dataset.ciDestino = ""; destinos.setAttribute("aria-label","Caminhar até um espaço da catedral");
    destinos.add(new Option("Caminhar até…",""));
    locais.forEach((l,i) => destinos.add(new Option(`${i+1} · ${l.nome}`,String(i))));
    destinos.add(new Option("Porta oeste · Saída","saida"));
    const zoom = botao("ci-zoom","Aproximar o viajante","Aproximar");
    zoom.setAttribute("aria-pressed","false");
    ferramentas.append(destinos,zoom);
    const vista = html("div","ci-vista"); vista.tabIndex = -1;
    const mapa = svg("svg",{class:"ci-mapa","aria-hidden":"true"});
    const diagrama = svg("g"), detalhe = svg("image", {href:planta, width:384, height:600,opacity:".88"});
    // Destaca o piso por baixo do traçado original; os muros e pilares continuam visíveis.
    const piso = svg("path", {class:"ci-piso",d:"M140 523V246H15V148H140V101C140 18 243 18 243 101V148H369V246H243V523Z"});
    diagrama.append(piso,detalhe);
    const pessoa = svg("g", {class:"ci-figura"});
    const sombra = svg("ellipse",{cy:"-1",rx:"7.7",ry:"3",fill:"#090d17",opacity:".8"});
    const luz = svg("ellipse",{cy:"-.5",rx:"11",ry:"5.4",fill:"none",stroke:"#edca87","stroke-width":"1.5"});
    const figura = svg("g");
    pessoa.append(luz,sombra,figura); mapa.append(diagrama,pessoa); vista.append(mapa);
    const descobertas = new Set(visitadas);
    const alvos = [...locais, porta].map((l,i) => {
        const saida = i === locais.length;
        const btn = botao("ci-ponto"+(saida ? " ci-saida":""),saida ? "Caminhar até a saída oeste" : `Explorar ${l.nome}`,saida ? "⇤" : String(i+1));
        if (saida) btn.dataset.ciSaida = ""; else btn.dataset.ciZona = String(i);
        btn.addEventListener("click",() => caminharA(saida ? -1 : i,btn));
        vista.append(btn);
        return btn;
    });
    const ficha = html("dialog","ci-ficha"); ficha.dataset.ciFicha = "";
    ficha.setAttribute("aria-label","Observação no interior da catedral");
    const fechar = botao("ci-fechar","Fechar observação","Fechar");
    const legenda = html("p","ci-local"), titulo = html("h2","ci-titulo");
    const corpo = html("div","ci-corpo"), texto = html("p","ci-texto");
    const blocoFoto = html("figure","ci-foto"), foto = new Image(), credito = html("figcaption");
    const aviso = html("p","ci-aviso"); aviso.setAttribute("role","status");
    const repetir = botao("ci-repetir","Tentar carregar a observação novamente","Tentar novamente");
    const selo = botao("botao ouro","Responder à pergunta do selo da Planta","Responder ao selo da Planta");
    selo.hidden = true;
    repetir.hidden = true;
    blocoFoto.append(foto,credito); corpo.append(blocoFoto,texto);
    ficha.append(fechar,legenda,titulo,aviso,repetir,corpo,selo);
    raiz.append(ferramentas,vista,ficha); container.replaceChildren(raiz);
    const restauravel = Number.isFinite(posicaoLivre?.x) && Number.isFinite(posicaoLivre?.y)
        && transitavel(posicaoLivre.x,posicaoLivre.y);
    let p = restauravel ? {...posicaoLivre} : {...porta};
    let frame = 0, ultimo = 0, dx = 0, dy = 0, rota = [], meta = null, amplitude = 0;
    let suspenso = false, alturaDaFigura = 0;
    const pulo = criarSalto();
    let perto, chavePerto = "_", vertical = false, ampliada = false, unidade = 1;
    let aberta = -1, versaoFicha = 0, origemFoco = null, removida = false;
    let largura = 1, altura = 1;
    const projeto = ponto => vertical ? {x:ponto.x,y:ponto.y} : {x:600-ponto.y,y:ponto.x};

    function avisarPerto() {
        const novo = vizinhanca(p);
        const chave = novo?.tipo === "zona" ? String(novo.indice) : novo?.tipo || "";
        if (chave === chavePerto) return;
        chavePerto = chave; perto = novo;
        alvos.forEach((a,i) => a.classList.toggle("ci-perto",novo?.tipo === "zona" ? i === novo.indice : novo?.tipo === "saida" && i === locais.length));
        onPerto(novo);
    }
    function posicionarCamera() {
        const margem = 19, totalX = vertical ? 384 : 600, totalY = vertical ? 600 : 384;
        const escala = Math.min(largura/(totalX+2*margem),altura/(totalY+2*margem))*(ampliada ? 2 : 1);
        const w = largura/escala, h = altura/escala, centro = projeto(p);
        const inicio = (c,len,max) => len >= max+2*margem ? (max-len)/2 : Math.max(-margem,Math.min(c-len/2,max+margem-len));
        const ox = inicio(centro.x,w,totalX), oy = inicio(centro.y,h,totalY);
        unidade = 1/escala;
        mapa.setAttribute("viewBox",`${ox} ${oy} ${w} ${h}`);
        [...locais,porta].forEach((l,i) => {
            const q = projeto(l);
            // Deixar o pino acima do viajante quando os dois chegam ao mesmo ponto.
            const x = (q.x-ox)*escala, y = (q.y-oy)*escala - (i === locais.length ? 9 : 13);
            const btn = alvos[i];
            btn.hidden = x < 10 || x > largura - 10 || y < 10 || y > altura-10;
            btn.style.left = x+"px"; btn.style.top = y+"px";
        });
    }
    function desenhar(salto=alturaDaFigura) {
        alturaDaFigura = salto;
        if (ampliada) posicionarCamera();
        const q = projeto(p);
        const tamanho = Math.max(.7,Math.min(1.75,unidade));
        pessoa.setAttribute("transform",`translate(${q.x} ${q.y}) scale(${tamanho})`);
        figura.setAttribute("transform",`translate(0 ${-salto})`);
        avisarPerto();
    }
    function ajustar() {
        const r = vista.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return;
        largura = r.width; altura = r.height; vertical = r.height > r.width * 1.05;
        diagrama.setAttribute("transform",vertical ? "matrix(1 0 0 1 0 0)" : "matrix(0 1 -1 0 600 0)");
        posicionarCamera(); desenhar();
    }
    function personalizar(config) {
        const avatar = criarAvatar(config);
        avatar.setAttribute("width","25"); avatar.setAttribute("height","35");
        avatar.setAttribute("x","-12.5"); avatar.setAttribute("y","-33");
        figura.replaceChildren(avatar);
    }
    function parar() {
        cancelAnimationFrame(frame); frame = 0;
        dx = 0; dy = 0; rota = []; meta = null; pulo.pousar();
        if (!removida) desenhar(0);
    }
    function suspender() {
        if (removida || suspenso) return;
        suspenso = true; pulo.suspender(ultimo);
        cancelAnimationFrame(frame); frame = 0; dx = dy = 0;
    }
    function retomar() {
        if (removida || !suspenso) return;
        suspenso = false; pulo.retomar();
        if (meta !== null || pulo.ativo) iniciarFrame();
        else desenhar(0);
    }
    function focarMapa() {
        if (removida || document.querySelector("dialog[open]")) return;
        const alvo = origemFoco?.isConnected && !origemFoco.hidden ? origemFoco : vista;
        alvo.focus({preventScroll:true});
    }
    async function carregarObservacao(indice) {
        const ticket = ++versaoFicha;
        aviso.textContent = "Carregando observação…"; repetir.hidden = true; corpo.hidden = true; selo.hidden = true;
        try {
            const item = (await carregarFichas())[indice];
            if (ticket !== versaoFicha || !ficha.open || removida) return;
            foto.src = item.foto; foto.alt = item.alt;
            await foto.decode();
            if (ticket !== versaoFicha || !ficha.open || removida) return;
            credito.textContent = item.credito; texto.textContent = item.texto;
            titulo.textContent = item.nome; aviso.textContent = ""; corpo.hidden = false;
            onVisita(indice);
            descobertas.add(indice); marcarVisita(indice);
            legenda.textContent = `Catedral · ${descobertas.size} de ${locais.length} espaços visitados`;
            selo.hidden = descobertas.size !== locais.length || !onResponder;
        } catch {
            if (ticket !== versaoFicha || !ficha.open || removida) return;
            aviso.textContent = "A observação não carregou. Tente novamente."; repetir.hidden = false;
        }
    }
    function observar(indice) {
        if (removida || ficha.open) return;
        parar(); aberta = indice;
        titulo.textContent = locais[indice].nome; legenda.textContent = `Interior da catedral · ${indice+1}/6`;
        ficha.showModal(); onFicha(true); fechar.focus({preventScroll:true});
        carregarObservacao(indice);
    }
    function interagir() {
        if (removida || ficha.open || !perto) return;
        if (perto.tipo === "saida") { parar(); onSair(); }
        else { origemFoco = document.activeElement; observar(perto.indice); }
    }
    function concluir() {
        const alvo = meta;
        parar();
        if (alvo === -1) onSair();
        else if (Number.isInteger(alvo)) observar(alvo);
    }
    function andar(agora) {
        frame = 0;
        if (removida || suspenso || ficha.open) return;
        const dt = Math.max(0,Math.min((agora-ultimo)/1000,.045));
        ultimo = agora;
        if (meta !== null) {
            let restante = 255*dt;
            while (rota.length && restante > 0) {
                const q = rota[0], x = q.x-p.x, y = q.y-p.y, d = Math.hypot(x,y);
                if (d <= restante) { p = {x:q.x,y:q.y}; rota.shift(); restante -= d; }
                else { p.x += restante*x/d; p.y += restante*y/d; restante = 0; }
            }
            if (!rota.length) { concluir(); return; }
        } else if (dx || dy) {
            const sx = (vertical ? dx : dy)*94*dt, sy = (vertical ? dy : -dx)*94*dt;
            if (transitavel(p.x+sx,p.y+sy)) { p.x+=sx; p.y+=sy; }
            else if (transitavel(p.x+sx,p.y)) p.x+=sx;
            else if (transitavel(p.x,p.y+sy)) p.y+=sy;
        }
        amplitude += dt*11;
        const balanco = (dx || dy || meta !== null) && !reduzido.matches ? Math.abs(Math.sin(amplitude))*.95 : 0;
        desenhar(balanco + pulo.altura(agora)*(reduzido.matches ? 3.5 : 15));
        if (dx || dy || meta !== null || pulo.ativo) frame = requestAnimationFrame(andar);
    }
    function iniciarFrame() {
        if (!suspenso && !frame) { ultimo = performance.now(); frame = requestAnimationFrame(andar); }
    }
    function pular() {
        if (removida || suspenso || ficha.open || !pulo.iniciar()) return false;
        iniciarFrame();
        return true;
    }
    function direcao(x,y) {
        if (removida || suspenso || ficha.open || !Number.isFinite(x) || !Number.isFinite(y)) return;
        const d = Math.hypot(x,y);
        if (!d) {
            if (dx || dy) {
                dx = 0; dy = 0;
                if (!pulo.ativo) parar();
            }
            return;
        }
        meta = null; rota = [];
        dx = x/Math.max(1,d); dy = y/Math.max(1,d); iniciarFrame();
    }
    function caminharA(indice, foco) {
        if (removida || suspenso || ficha.open || (indice !== -1 && !locais[indice])) return;
        parar(); origemFoco = foco || document.activeElement;
        const destino = indice === -1 ? porta : locais[indice];
        const caminho = rotaEntre(p,destino);
        if (!caminho.length) return;
        meta = indice;
        if (reduzido.matches) { p = {x:destino.x,y:destino.y}; concluir(); }
        else { rota = caminho; iniciarFrame(); }
    }
    fechar.addEventListener("click",() => ficha.close());
    selo.addEventListener("click",() => { ficha.close(); focarMapa(); onResponder?.(); });
    function marcarVisita(i) {
        alvos[i].classList.add("ci-visitado");
        alvos[i].setAttribute("aria-label",locais[i].nome + " · Visitado. Ver observação");
        alvos[i].title = locais[i].nome + " · Visitado";
        destinos.options[i+1].text = `${i+1} · ${locais[i].nome} ✓`;
    }
    descobertas.forEach(marcarVisita);
    ficha.addEventListener("close",() => {
        if (ficha.open) return;
        aberta = -1; versaoFicha++;
        if (!removida) { onFicha(false); focarMapa(); }
    });
    ficha.addEventListener("click",event => {
        if (event.target !== ficha) return;
        const r = ficha.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) ficha.close();
    });
    repetir.addEventListener("click",() => { if (aberta >= 0) carregarObservacao(aberta); });
    destinos.addEventListener("change",() => {
        const v = destinos.value;
        destinos.value = "";
        if (v !== "") caminharA(v === "saida" ? -1 : Number(v),destinos);
    });
    zoom.addEventListener("click",() => {
        ampliada = !ampliada;
        zoom.textContent = ampliada ? "Planta inteira" : "Aproximar";
        zoom.setAttribute("aria-pressed",String(ampliada));
        zoom.setAttribute("aria-label",ampliada ? "Mostrar planta inteira" : "Aproximar o viajante");
        zoom.title = zoom.getAttribute("aria-label");
        ajustar();
    });
    const observador = new ResizeObserver(ajustar); observador.observe(vista);
    function perdeuFoco() { if (!suspenso) parar(); }
    function visibilidade() { if (document.hidden) perdeuFoco(); }
    window.addEventListener("blur",perdeuFoco); document.addEventListener("visibilitychange",visibilidade);
    personalizar(aparencia); ajustar(); avisarPerto();
    return { direcao, pular, parar, suspender, retomar, interagir, personalizar, obterPosicao:() => ({x:p.x,y:p.y}),
        irPara:i => caminharA(i), irSaida:() => caminharA(-1),
        destruir() {
            removida = true; versaoFicha++; parar(); observador.disconnect();
            window.removeEventListener("blur",perdeuFoco); document.removeEventListener("visibilitychange",visibilidade);
            if (ficha.open) { ficha.close(); onFicha(false); }
            raiz.remove();
        }
    };
}
