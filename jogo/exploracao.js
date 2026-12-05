import {criarCarta} from "./cartografia.js?v=20925268a5a4";
import {criarInterior} from "./interior/interior.js?v=20925268a5a4";
import {ligarComandos} from "./comandos.js?v=20925268a5a4";
import {missoes} from "./missoes.js?v=20925268a5a4";
import {etapas} from "./etapas.js?v=20925268a5a4";
import {criarTravessia,travessias} from "./travessia.js?v=20925268a5a4";

const el = id => document.getElementById(id);
const zonas = ["Nave central","Naves laterais","Cruzeiro","Transepto","Girola","Ábside"];
export function criarExploracao({memoria, gravar, criarAvatar, aoSelecionar, aoVisitar, aoConversar, aoAbrirJogos, aoEncontroNaCarta, moradores, aoResponder, abrirPagina, entrar, sair, aoChegar, aoAchado, podeJogar, podeResponder}) {
    let ativo = false, dentro = false, selecionada = 0, modo = "2D", perto = null;
    let carta, mundo, interior, versao = 0, carregando = false;
    let destino = null, paginaNaChegada = null;
    let travessia = null, fase = null, juntoDoObjeto = false, emPausa = false;
    let pedidoFase=0, rotuloObjeto="";
    let passoPendente=null, rotaPendente=null;
    const renderizador = () => dentro ? interior : modo === "3D" ? mundo : carta;
    const local = () => dentro ? "interior" : modo;
    const disponivel = () => ativo && !emPausa && !document.hidden && !document.querySelector("dialog[open]");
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
        if (perto?.tipo === "banca") { texto = "Banca da feira"; acao = "Abrir mesa de jogos"; }
        if (perto?.tipo === "morador") { texto = perto.nome; acao = "Conversar"; }
        if (perto?.tipo === "saida") { texto = "Porta oeste · Interior"; acao = "Sair da catedral"; }
        if (destino !== null) texto = destino === "porta" ? "A caminho da porta da catedral…" : "A caminho de "+etapas[destino].nome+"…";
        if (perto?.tipo === "etapa" && destino === null) {
            if(precisaTravessia(perto.indice))acao="Iniciar travessia";
            else if(memoria().travessias.includes(perto.indice)&&missoes[perto.indice].pagina)acao="Jogar atividade";
        }
        if (fase !== null) {
            texto = travessias[fase].nome;
            acao = juntoDoObjeto ? rotuloObjeto || "Recolher "+travessias[fase].objeto.toLowerCase() : null;
        }
        el("posicao").textContent = texto || (dentro ? "Explorando a catedral" : "Explorando a Galícia");
        el("interagir").disabled = !acao || destino !== null;
        el("interagir").querySelector("span").textContent = destino !== null ? "A caminho…" : acao || "Interagir";
        const toque=el("acoes-toque").querySelector('[data-acao="interagir"]');
        toque.disabled=el("interagir").disabled; toque.setAttribute("aria-label",acao || "Interagir");
        toque.querySelector("span").textContent=acao?.startsWith("Recolher") ? "Recolher" :
            acao==="Jogar atividade" ? "Jogar" : acao==="Iniciar travessia" ? "Iniciar" : acao==="Entrar na catedral" ? "Entrar" :
            acao==="Sair da catedral" ? "Sair" : acao==="Examinar espaço" ? "Examinar" :
            acao==="Abrir mesa de jogos" ? "Jogar" : acao==="Abrir caderno" ? "Ler" : acao==="Conversar" ? "Conversar" : "Interagir";
        el("rumo-porta").textContent = fase !== null ? "Voltar ao mapa" : dentro ? "Caminhar até a saída" : "Caminhar até a catedral";
    }
    function precisaTravessia(i){ return podeJogar(i) && !memoria().travessias.includes(i); }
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
        aoDestino(i,pagina);
    }
    function aoDestino(i,pagina){
        if(pagina==="morador"){
            const pessoa=moradores.indexOf(i);
            if(pessoa>=0 && !mundo?.conversarNaParada(pessoa))aoEncontroNaCarta(pessoa);
        }else if(pagina==="travessia")jogarFase(i);
        else if(pagina)abrirPagina(pagina);
    }
    function interromper() {
        rotaPendente=null;
        comandos.limpar(); travessia?.direcao(0,0); renderizador()?.parar?.();
        destino = null; paginaNaChegada = null; guardar(); legenda();
    }
    function caminhar(x,y,ritmo=1) {
        if (!disponivel() && (x || y)) return;
        if (fase!==null) {travessia?.direcao(x,y,ritmo);return;}
        if (carregando && !dentro) {passoPendente=[x,y,ritmo];if(x||y)rotaPendente=null;return;}
        if (x || y) { destino = null; paginaNaChegada = null; legenda(); }
        renderizador()?.direcao?.(x,y,ritmo);
    }
    function interagir() {
        if (!disponivel() || destino !== null) return;
        if (fase!==null) travessia?.interagir();
        else if (perto?.tipo === "banca") abrirBanca();
        else if (perto?.tipo === "morador") mundo?.interagirMorador();
        else if (perto?.tipo === "porta") { interromper(); entrar(); }
        else if (perto?.tipo === "saida") sair();
        else if (perto?.tipo === "zona") interior?.interagir();
        else if (perto?.tipo === "etapa") {
            if (precisaTravessia(perto.indice)) jogarFase(perto.indice);
            else if(memoria().travessias.includes(perto.indice)&&missoes[perto.indice].pagina)abrirPagina(missoes[perto.indice].pagina);
            else abrirPagina(etapas[perto.indice].pagina);
        }
    }
    function abrirBanca(){
        if(!disponivel() || dentro || fase!==null || destino!==null)return;
        interromper();aoAbrirJogos?.();
    }
    function pular(){if(disponivel()) (travessia || renderizador())?.pular?.();}
    const comandos = ligarComandos({disponivel,direcao:caminhar,aoParar:guardar,interagir,pular});
    el("pular-campo").addEventListener("click",pular);
    function rumoPorta() {
        sincronizarCenas();
        if(fase!==null){fecharFase();return;}
        if(carregando&&!dentro){rotaPendente=rumoPorta;return;}
        if (dentro) { interior?.irSaida(); return; }
        if (perto?.tipo === "porta" && destino === null) { interagir(); return; }
        comandos.limpar(); destino = "porta"; paginaNaChegada = null;
        legenda(); renderizador()?.irPorta?.();
    }
    function irPara(i,pagina = null) {
        sincronizarCenas();
        if(fase!==null)fecharFase();
        if (dentro || !Number.isInteger(i) || !etapas[i]) return;
        if(carregando){rotaPendente=()=>irPara(i,pagina);return;}
        comandos.limpar(); paginaNaChegada = pagina;
        if (perto?.tipo === "etapa" && perto.indice === i && destino === null) {
            selecionar(i); paginaNaChegada = null;
            aoDestino(i,pagina);
            return;
        }
        destino = i; selecionar(i); legenda(); renderizador()?.irPara(i);
    }
    function ler(slug) {
        if (dentro || travessia) abrirPagina(slug);
        else irPara(selecionada,slug);
    }
    function mostrarModo() {
        el("mundo-travessia").hidden = fase === null;
        el("mundo-interior").hidden = fase !== null || !dentro;
        el("mundo-2d").hidden = fase !== null || dentro || modo !== "2D";
        el("mundo-3d").hidden = fase !== null || dentro || modo !== "3D";
        el("tela-mapa").classList.toggle("no-interior",dentro);
        el("tela-mapa").classList.toggle("na-travessia",fase !== null);
        el("modo-nome").textContent = fase !== null ? "Fase "+(fase+1)+" de 6" : dentro ? "Santiago de Compostela" : modo === "3D" ? "Galícia · Mundo 3D" : "Carta da expedição";
        el("titulo-mapa").textContent = fase !== null ? travessias[fase].nome : dentro ? "Galeria da catedral" : "Caminhos de Compostela";
        for (const v of ["2D","3D"]) el("modo-"+v.toLowerCase()).setAttribute("aria-pressed",String(v === modo));
    }
    async function jogarFase(i){
        if(!ativo||fase!==null||!podeJogar(i))return;
        interromper();fase=i;juntoDoObjeto=false;rotuloObjeto="";selecionar(i);
        const pedido=++pedidoFase;
        const salvo=memoria();
        const bandeira=salvo.faseEmCurso===i ? salvo.bandeiraAtual : salvo.marcos.includes(i)&&!salvo.travessias.includes(i);
        gravar({faseEmCurso:i,bandeiraAtual:bandeira});mostrarModo();sincronizarCenas();legenda();
        const host=document.createElement("div");el("mundo-travessia").replaceChildren(host);
        const opcoesFase={indice:i,aparencia:memoria().aparencia,criarAvatar,marcoInicial:bandeira, ajudaSalto:()=>memoria().saltoAssistido,
            aoPerto:(valor,rotulo)=>{juntoDoObjeto=valor;rotuloObjeto=rotulo;legenda();}, aoMarco:()=>gravar({marcos:[i],bandeiraAtual:true}),
            aoFim:()=>{fecharFase();aoAchado(i);}};
        function ilustrada(){
            if(pedido!==pedidoFase)return;
            travessia?.destruir();opcoesFase.marcoInicial=memoria().bandeiraAtual;
            travessia=criarTravessia(host,opcoesFase);sincronizarCenas();comandos.reaplicar();
        }
        if(salvo.modo==="2D")ilustrada();
        else {
            el("modo-status").textContent="Preparando a travessia…";
            try{
                const {criarTravessia3D}=await import("./travessia3d.js?v=20925268a5a4");
                if(pedido!==pedidoFase)return;
                travessia=criarTravessia3D(host,opcoesFase);
                comandos.reaplicar();
                host.addEventListener("travessia-sem-contexto",ilustrada,{once:true});
            } catch {ilustrada();}
        }
        if(pedido!==pedidoFase)return;
        el("modo-status").textContent="";sincronizarCenas();legenda();
        if(disponivel())el("area-exploravel").focus({preventScroll:true});
    }
    function fecharFase(){
        if(fase===null)return;
        pedidoFase++;comandos.limpar();travessia?.destruir();travessia=null;fase=null;juntoDoObjeto=false;
        el("mundo-travessia").replaceChildren();el("modo-status").textContent="";
        gravar({faseEmCurso:null,bandeiraAtual:false});mostrarModo();sincronizarCenas();legenda();
        if(!dentro && modo==="2D" && memoria().modo==="3D")usarMundo(guardada("3D"),perto?.tipo==="porta");
    }
    function pausar(){
        if(!ativo||emPausa)return;
        emPausa=true;
        (travessia || renderizador())?.suspender();comandos.limpar();guardar();
    }
    function retomar(){
        if(!emPausa)return;
        emPausa=false;
        sincronizarCenas();
    }
    function opcoes(tipo,gate) {
        return {
            etapa:selecionada, aparencia:memoria().aparencia, criarAvatar, etapas,
            onSelecionar:irPara, onChegar:chegou, onConversar:aoConversar, onMesa:abrirBanca,
            onSemRota:() => {
                destino = null; paginaNaChegada = null; legenda();
                el("modo-status").textContent = "Aproxime-se da trilha para seguir até essa parada.";
            },
            onPerto:p => { if (gate) gate(p); else if (ativo && !dentro && modo === tipo) proximidade(p); },
            onRumoPorta:() => { comandos.limpar(); destino = "porta"; paginaNaChegada = null; legenda(); }
        };
    }
    function limparCarregamento(){
        carregando=false;passoPendente=rotaPendente=null;
        el("tela-mapa").classList.remove("carregando-exterior");
        el("mundo-3d").classList.remove("preparando");
    }
    function usarCarta(p, mensagem = "") {
        versao++; limparCarregamento(); mundo?.destruir(); mundo = null;
        carta?.destruir(); modo = "2D"; mostrarModo(); perto = null; destino = null; paginaNaChegada = null;
        carta = criarCarta(el("mundo-2d"), {...opcoes("2D"),posicaoLivre:p});
        el("modo-status").textContent = mensagem; legenda();
    }
    async function usarMundo(posicao, alinharPorta = false) {
        if (!ativo || dentro || carregando || mundo) return;
        const pedido = ++versao;
        carregando = true; el("tela-mapa").classList.add("carregando-exterior");el("modo-status").textContent = "Entrando na Galícia…";
        try {
            const {criarMundo} = await import("./mundo.js?v=20925268a5a4");
            if (pedido !== versao) return;
            const host = el("mundo-3d"); host.classList.add("preparando"); host.hidden = false;
            let localInicial = null, pronto = false;
            const instancia = await criarMundo(host,{...opcoes("3D",p => {
                if (pronto && modo === "3D" && ativo && !dentro) proximidade(p);
                else localInicial = p;
            }),posicaoLivre:posicao});
            if (pedido !== versao) {
                instancia.destruir();
                return;
            }
            mundo = instancia; mundo.personalizar(memoria().aparencia);
            carta?.destruir(); carta = null; modo = "3D"; pronto = true;
            mostrarModo(); proximidade(localInicial); el("modo-status").textContent = "";
            if (alinharPorta) mundo.alinharPorta();
            sincronizarCenas();
        } catch {
            if (pedido === versao) { mostrarModo(); el("modo-status").textContent = "3D indisponível neste dispositivo. Carta 2D ativa."; }
        } finally {
            if (pedido === versao){
                const passo=passoPendente,rota=rotaPendente;limparCarregamento();
                if(disponivel()&&fase===null&&!dentro){if(rota)rota();else if(passo)caminhar(...passo);}
            }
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
    window.addEventListener("blur",() => { if (ativo && !emPausa && destino !== null) interromper(); });
    document.addEventListener("visibilitychange",() => { if (document.hidden && ativo && !emPausa) interromper(); });
    window.addEventListener("pagehide",() => { if (ativo && !emPausa) interromper(); });

    function abrirInterior(retomar) {
        if (dentro) return;
        interromper(); versao++; limparCarregamento();
        dentro = true; selecionar(2); gravar({local:"interior"}); perto = null; mostrarModo();
        el("modo-status").textContent = "";
        interior = criarInterior(el("mundo-interior"),{
            criarAvatar, aparencia:memoria().aparencia, posicaoLivre:retomar ? memoria().posicoes.interior : undefined,
            onPerto:proximidade, onVisita:aoVisitar, visitadas:memoria().visitas, onResponder:() => aoResponder(2), podeResponder:()=>podeResponder(2),
            onFicha:aberta => { if (aberta) comandos.limpar(); },
            onSair:sair
        });
        sincronizarCenas();legenda(); el("area-exploravel").focus({preventScroll:true});
    }
    function fecharInterior() {
        if (!dentro) return;
        interromper(); interior.destruir(); interior = null; dentro = false; mostrarModo();
        if (!renderizador()) usarCarta();
        sincronizarCenas();
        renderizador().alinharPorta();
        gravar({local:"exterior"}); guardar();
        if (modo === "2D" && memoria().modo === "3D") usarMundo(undefined,true);
        el("area-exploravel").focus({preventScroll:true});
    }
    function comecar(i,retomar, peloInterior, pelaTravessia) {
        ativo = true; selecionada = i;
        // A preferência 3D é carregada depois que a carta já responde aos comandos.
        const antes = memoria(), p2 = retomar ? guardada("2D") : undefined, p3 = retomar ? guardada("3D") : undefined;
        usarCarta(p2);
        if (peloInterior) carta.alinharPorta();
        else {
            gravar({local:"exterior"});
            if (antes.modo === "3D" && !pelaTravessia) usarMundo(p3);
        }
    }
    function terminar() {
        if (!ativo) return;
        interromper(); ativo = false; versao++; pedidoFase++; limparCarregamento();
        dentro = false; perto = null; destino = null;
        travessia?.destruir();travessia=null;fase=null;emPausa=false;
        interior?.destruir(); mundo?.destruir(); carta?.destruir();
        interior = mundo = carta = null; mostrarModo();
    }
    function sincronizarCenas(){
        const disponivelAgora=disponivel();
        if (!disponivelAgora) comandos.limpar();
        const visivel=disponivelAgora ? fase!==null ? travessia : renderizador() : null;
        for(const cena of [carta,mundo,interior,travessia]){
            if(cena){if(cena===visivel)cena.retomar();else cena.suspender();}
        }
    }
    const sobreposicoes=new MutationObserver(sincronizarCenas);
    sobreposicoes.observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
    document.addEventListener("visibilitychange",sincronizarCenas);
    function amostrarSom(){
        if(!ativo||emPausa||carregando)return null;
        const cena=fase!==null?travessia:renderizador(),p=cena?.obterPosicao?.();
        if(!p)return null;
        if(fase!==null)return {cena:"fase"+fase,x:p.x,z:p.z??0,solo:cena.noChao,passada:p.z===undefined?56:1.18,material:fase===1?"madeira":"pedra",interior:fase===3||fase===4};
        const tres=modo==="3D"&&!dentro;
        const distanciaRio=tres?Math.abs(p.x-(-1.6+.14*p.y+.62*Math.sin(.67*p.y))):Infinity;
        const material=dentro||perto?.tipo==="porta"?"pedra":cena.materialDoPiso?.(p.x,p.y)||"terra";
        const passada=dentro ? 18 : tres ? 0.68 : 22;
        return {cena:local(),x:p.x,z:p.y,solo:cena.estaNoSolo(),passada,
            material,interior:dentro,sinos:!dentro,agua:Math.max(0,1-distanciaRio/2.5)};
    }
    return {comecar, terminar, abrirInterior, fecharInterior, irPara, ler, rumoPorta, interromper,jogarFase,fecharFase,pausar,retomar,atualizar:legenda,amostrarSom,
        examinar(i){sincronizarCenas();if(dentro && fase===null)interior.irPara(i);},
        get fase(){return fase;},
        get dentro() { return dentro; },
        personalizar(a) { carta?.personalizar(a); mundo?.personalizar(a); interior?.personalizar(a); travessia?.personalizar(a); }};
}
