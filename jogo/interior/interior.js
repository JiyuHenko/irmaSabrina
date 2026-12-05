import { locais, porta, expositores, transitavel, vizinhanca, rotaEntre, retomarNaPlanta } from "./geometria.js?v=20925268a5a4";
import { criarSalto } from "../caminhada.js?v=20925268a5a4";

const ns = "http://www.w3.org/2000/svg";
const planta = new URL("../planta/tracado.svg?v=20925268a5a4", import.meta.url).href;
const acervo = new URL("../../html/planta.html?v=20925268a5a4", import.meta.url);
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
                const item={ nome:ficha.querySelector("h3").textContent, texto:ficha.querySelector("p").textContent,
                    foto:url.href, alt:imagem.alt, credito:ficha.querySelector("figcaption").textContent };
                // A atividade da planta reúne cruzeiro e transepto em uma mesma foto.
                // Para o segundo expositor usamos a imagem das Prateiras do mapa do curso.
                if(local.id==="transepto"){
                    item.foto=new URL("../content/resources/17.jfif",acervo).href;
                    item.alt="Fachada das Prateiras na extremidade sul do transepto";
                    item.credito="Fachada das Prateiras · Acervo do curso, autoria não identificada";
                    item.texto+=" A fotografia mostra as Prateiras, a fachada na extremidade sul do transepto.";
                }
                return item;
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
    link.href = new URL("./interior.css?v=20925268a5a4",import.meta.url).href;
    document.head.append(link);
}

export function criarInterior(container, {
    aparencia, criarAvatar, onPerto = () => {}, onVisita = () => {}, onSair = () => {},
    onFicha = () => {}, visitadas = [], onResponder, podeResponder = () => true, posicaoLivre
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
    const alternar=botao("ci-alternar","Alternar entre a galeria 3D e a planta","Ver planta");
    const opcoesVista=html("div","ci-vistas");opcoesVista.append(zoom,alternar);
    ferramentas.append(destinos,opcoesVista);
    const vista = html("div","ci-vista"); vista.tabIndex = -1;
    const informacao=html("p","ci-informacao","Entrando na galeria…");informacao.setAttribute("role","status");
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
    vista.append(informacao);raiz.append(ferramentas,vista,ficha); container.replaceChildren(raiz);
    let p = retomarNaPlanta(posicaoLivre);
    let frame = 0, ultimo = 0, dx = 0, dy = 0, ritmoManual = 1, rota = [], meta = null, amplitude = 0;
    let suspenso = false, alturaDaFigura = 0;
    const pulo = criarSalto();
    let perto, chavePerto = "_", vertical = false, ampliada = false, unidade = 1;
    let aberta = -1, versaoFicha = 0, origemFoco = null, removida = false;
    let largura = 1, altura = 1;
    let nave=null, em3D=false, preparando=false,rumo=Math.PI, aparenciaAtual=aparencia;
    let saltoAtual=0;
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
        if(em3D && nave) {
            alvos.forEach((btn,i)=>{
                const ponto=nave.projetarPino(i);btn.hidden=!ponto;
                if(ponto){btn.style.left=ponto.x+"px";btn.style.top=ponto.y+"px";}
            });
            return;
        }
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
        if(em3D&&nave){
            nave.mostrar(p,rumo,amplitude,!!(dx||dy||meta!==null)&&!reduzido.matches,saltoAtual);
            posicionarCamera();
        }
        avisarPerto();
    }
    function ajustar() {
        const r = vista.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return;
        largura = r.width; altura = r.height; vertical = r.height > r.width * 1.05;
        diagrama.setAttribute("transform",vertical ? "matrix(1 0 0 1 0 0)" : "matrix(0 1 -1 0 600 0)");
        if(nave)nave.redimensionar(largura,altura);
        posicionarCamera(); desenhar();
    }
    function personalizar(config) {
        aparenciaAtual=config;nave?.personalizar(config);
        const avatar = criarAvatar(config);
        avatar.setAttribute("width","25"); avatar.setAttribute("height","35");
        avatar.setAttribute("x","-12.5"); avatar.setAttribute("y","-33");
        figura.replaceChildren(avatar);
    }
    function parar() {
        cancelAnimationFrame(frame); frame = 0;
        dx = 0; dy = 0; ritmoManual = 1; rota = []; meta = null; pulo.pousar();saltoAtual=0;
        if (!removida) desenhar(0);
    }
    function suspender() {
        if (removida || suspenso) return;
        suspenso = true; pulo.suspender(ultimo);nave?.suspender(true);
        cancelAnimationFrame(frame); frame = 0; dx = dy = 0; ritmoManual = 1;
    }
    function retomar() {
        if (removida || !suspenso) return;
        suspenso = false; pulo.retomar();nave?.suspender(false);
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
            const anotacao=onVisita(indice);
            if(typeof anotacao==="string")aviso.textContent=anotacao;
            nave?.carregarFotos();
            descobertas.add(indice); marcarVisita(indice);
            legenda.textContent = `Catedral · ${descobertas.size} de ${locais.length} espaços visitados`;
            selo.hidden = descobertas.size !== locais.length || !onResponder || !podeResponder();
        } catch {
            if (ticket !== versaoFicha || !ficha.open || removida) return;
            aviso.textContent = "A observação não carregou. Tente novamente."; repetir.hidden = false;
        }
    }
    function observar(indice) {
        if (removida || ficha.open) return;
        parar(); aberta = indice;
        if(em3D){
            const e=locais[indice].olhar ?? expositores[indice];
            rumo=Math.atan2(e.x-p.x,e.y-p.y);
            desenhar(0);nave.olharExpositor(indice);origemFoco=vista;
        }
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
        const anteriorX=p.x,anteriorY=p.y;
        if (meta !== null) {
            let restante = 255*dt;
            while (rota.length && restante > 0) {
                const q = rota[0], x = q.x-p.x, y = q.y-p.y, d = Math.hypot(x,y);
                if (d <= restante) { p = {x:q.x,y:q.y}; rota.shift(); restante -= d; }
                else { p.x += restante*x/d; p.y += restante*y/d; restante = 0; }
            }
            if (!rota.length) { concluir(); return; }
        } else if (dx || dy) {
            const vetor=em3D?nave.movimento(dx,dy):{x:vertical?dx:dy,y:vertical?dy:-dx};
            const rapidez=(em3D?37:94)*ritmoManual;
            const sx = vetor.x*rapidez*dt, sy = vetor.y*rapidez*dt;
            const passos=Math.max(1,Math.ceil(Math.hypot(sx,sy)/3));
            for(let i=0;i<passos;i++){
                const x=p.x+sx/passos,y=p.y+sy/passos;
                if(transitavel(x,y)){p.x=x;p.y=y;}
                else if(transitavel(x,p.y))p.x=x;
                else if(transitavel(p.x,y))p.y=y;
            }
        }
        if(Math.abs(p.x-anteriorX)+Math.abs(p.y-anteriorY)>.001)rumo=Math.atan2(p.x-anteriorX,p.y-anteriorY);
        amplitude += dt*11*ritmoManual;
        saltoAtual=pulo.altura(agora)*(reduzido.matches ? .23 : 1);
        const balanco = (dx || dy || meta !== null) && !reduzido.matches ? Math.abs(Math.sin(amplitude))*.95 : 0;
        desenhar(balanco + saltoAtual*15);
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
    function direcao(x,y,ritmo=1) {
        if (removida || suspenso || ficha.open || !Number.isFinite(x) || !Number.isFinite(y)) return;
        const d = Math.hypot(x,y);
        ritmoManual = d ? ritmo : 1;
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
    function modo(tres) {
        em3D=tres;raiz.dataset.ciModo=tres?"3d":"planta";
        mapa.hidden=tres;zoom.hidden=tres;
        alternar.textContent=tres?"Ver planta":"Galeria 3D";
        alternar.setAttribute("aria-label",tres?"Ver planta da catedral":"Entrar na galeria 3D");
        alternar.title=alternar.getAttribute("aria-label");
        nave?.exibir(tres);ajustar();
    }
    function falhou3D(){
        nave?.destruir();nave=null;modo(false);
        informacao.textContent="Galeria na planta · selecione um espaço para ver a foto.";informacao.hidden=false;
    }
    async function abrirGaleria(){
        if(preparando||removida)return;
        if(nave){informacao.hidden=true;modo(true);return;}
        preparando=true;alternar.disabled=true;
        try{
            const {criarNave3D}=await import("./nave3d.js?v=20925268a5a4");if(removida)return;
            nave=criarNave3D(vista,{aparencia:aparenciaAtual,carregarFichas,aoQuadro:i=>caminharA(i,vista),
                aoFalhar:falhou3D,aoCamera:posicionarCamera,ocupado:()=>removida||suspenso||document.hidden||!!document.querySelector("dialog[open]")});
            informacao.hidden=true;modo(true);if(suspenso)nave.suspender(true);
        }catch{if(!removida)falhou3D();}
        finally{preparando=false;alternar.disabled=false;}
    }
    alternar.addEventListener("click",()=>{if(em3D){modo(false);informacao.hidden=true;}else abrirGaleria();});
    const observador = new ResizeObserver(ajustar); observador.observe(vista);
    function perdeuFoco() { if (!suspenso) parar(); }
    function visibilidade() { if (document.hidden) perdeuFoco(); }
    window.addEventListener("blur",perdeuFoco); document.addEventListener("visibilitychange",visibilidade);
    personalizar(aparencia); ajustar(); avisarPerto();abrirGaleria();
    return { direcao, pular, parar, suspender, retomar, interagir, personalizar, obterPosicao:() => ({x:p.x,y:p.y}),
        estaNoSolo:()=>!pulo.ativo,irPara:i => caminharA(i), irSaida:() => caminharA(-1),
        destruir() {
            removida = true; versaoFicha++; parar(); observador.disconnect();nave?.destruir();
            window.removeEventListener("blur",perdeuFoco); document.removeEventListener("visibilitychange",visibilidade);
            if (ficha.open) { ficha.close(); onFicha(false); }
            raiz.remove();
        }
    };
}
