const arte = caminho => new URL(caminho, import.meta.url).href;

const prologo = [
    {
        titulo: "Luzes na encosta",
        texto: "Anoitece na Galícia. Para lá da ponte, duas torres brilham entre as árvores. Você ajeita o manto e segue pela estrada de Compostela.",
        imagem: "./arte/compostela.webp",
        descricao: "Um viajante de manto observa uma ponte e as torres iluminadas da catedral."
    },
    {
        titulo: "Um caderno em branco",
        texto: "Na primeira página há lugar para uma concha. Nas outras, para mais cinco selos. Em cada parada, uma descoberta e uma pergunta vão preencher seu passaporte.",
        imagem: "./arte/caderno-do-viajante.webp",
        descricao: "À luz de uma vela, uma concha de peregrino repousa sobre as páginas de um caderno."
    },
    {
        titulo: "Vozes na pedra",
        texto: "Quem ergueu a catedral? Que histórias essas figuras contam? O caminho começa no acampamento. Encontre a primeira parada e abra seu caderno.",
        imagem: "../theme/atlas/etapa-5.webp",
        descricao: "Detalhe das figuras esculpidas em pedra no Pórtico da Glória."
    }
];

const epilogo = {
    titulo: "Seis selos, um caminho",
    texto: "Você reconhece a nave, o cruzeiro e as figuras do Pórtico. Agora, quando olha para as torres de Compostela, lembra das mãos que as ergueram e dos viajantes que vieram antes. Seu passaporte guarda essa história.",
    imagem: "../theme/atlas/obradoiro.webp",
    descricao: "Vista da fachada da catedral a partir da praça do Obradoiro."
};

function criar(tag, classe, texto) {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto) no.textContent = texto;
    return no;
}

function botao(classe, texto) {
    const no = criar("button", classe, texto);
    no.type = "button";
    return no;
}

export function criarNarrativa({aoIniciar, aoFinalizar, aoRetomar}) {
    const dialogo = criar("dialog", "narrativa");
    dialogo.id = "narrativa";
    dialogo.setAttribute("aria-labelledby","narrativa-titulo");
    dialogo.setAttribute("aria-describedby","narrativa-texto");
    const quadro = criar("div","narrativa-quadro");
    const imagem = criar("img","narrativa-paisagem");
    const topo = criar("div","narrativa-topo");
    const rubrica = criar("p","narrativa-rubrica");
    const pular = botao("narrativa-pular","Pular prólogo");
    topo.append(rubrica,pular);

    const relato = criar("div","narrativa-relato");
    const titulo = criar("h2");
    titulo.id = "narrativa-titulo";
    titulo.tabIndex = -1;
    const texto = criar("p","narrativa-texto");
    texto.id = "narrativa-texto";
    const selos = criar("ul","narrativa-selos");
    selos.setAttribute("aria-label","Selos conquistados");
    ["Concha","Arco","Planta","Pergaminho","Escultura","Rosácea"].forEach((nome,i) => {
        const li = criar("li");
        const selo = criar("img");
        selo.src = arte("./arte/selo-"+(i+1)+".svg");
        selo.alt = nome;
        li.append(selo); selos.append(li);
    });
    relato.append(titulo,texto,selos);

    const controles = criar("div","narrativa-controles");
    const passos = criar("div","narrativa-passos");
    passos.setAttribute("aria-hidden","true");
    prologo.forEach(() => passos.append(criar("i")));
    const botoes = criar("div","narrativa-botoes");
    const anterior = botao("narrativa-anterior","Voltar");
    const avancar = botao("narrativa-avancar","Avançar");
    botoes.append(anterior,avancar); controles.append(passos,botoes);
    quadro.append(imagem,topo,relato,controles);
    dialogo.append(quadro); document.body.append(dialogo);

    let fim = false, indice = 0;
    function desenhar() {
        const cena = fim ? epilogo : prologo[indice];
        dialogo.dataset.cena = fim ? "final" : String(indice+1);
        imagem.src = arte(cena.imagem);
        imagem.alt = cena.descricao;
        titulo.textContent = cena.titulo;
        texto.textContent = cena.texto;
        rubrica.textContent = fim ? "Epílogo · Expedição concluída" : "Prólogo · "+(indice+1)+" de "+prologo.length;
        pular.textContent = fim ? "Voltar ao jogo" : "Pular prólogo";
        selos.hidden = !fim;
        passos.hidden = fim;
        anterior.hidden = fim || indice === 0;
        avancar.textContent = fim ? "Ver passaporte" : indice === prologo.length-1 ? "Começar a caminhada" : "Avançar";
        [...passos.children].forEach((p,i) => p.classList.toggle("atual",i === indice));
        if (dialogo.open) titulo.focus({preventScroll:true});
    }
    function fechar() {
        if (dialogo.open) dialogo.close();
        document.documentElement.classList.remove("lendo-narrativa");
    }
    function concluir() {
        if (!dialogo.open) return;
        fechar();
        if (fim) aoFinalizar(); else aoIniciar();
    }
    function seguir() {
        if (!dialogo.open) return;
        if (fim || indice === prologo.length-1) concluir();
        else { indice++; desenhar(); }
    }
    function voltar() {
        if (fim || !indice) return;
        indice--; desenhar();
    }
    function abrir(final) {
        fim = final; indice = 0;
        desenhar();
        if (!dialogo.open) dialogo.showModal();
        document.documentElement.classList.add("lendo-narrativa");
        titulo.focus({preventScroll:true});
    }
    function sair(){
        if(!fim){concluir();return;}
        fechar();aoRetomar();
    }
    pular.addEventListener("click",sair);
    avancar.addEventListener("click",seguir);
    anterior.addEventListener("click",voltar);
    dialogo.addEventListener("cancel",e => { e.preventDefault(); sair(); });
    dialogo.addEventListener("keydown",e => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            if (!e.repeat) (e.key === "ArrowLeft" ? voltar : seguir)();
        } else if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button")) {
            e.preventDefault();
            if (!e.repeat) seguir();
        }
    });
    const menu = document.querySelector(".titulo-menu");
    menu?.addEventListener("keydown",e => {
        const opcoes = [...menu.querySelectorAll("a,button")].filter(item=>!item.hidden);
        const atual = opcoes.indexOf(e.target);
        if (atual < 0 || e.altKey || e.metaKey || e.ctrlKey) return;
        let proxima;
        if (e.key === "ArrowDown") proxima = (atual+1)%opcoes.length;
        else if (e.key === "ArrowUp") proxima = (atual+opcoes.length-1)%opcoes.length;
        else if (e.key === "Home") proxima = 0;
        else if (e.key === "End") proxima = opcoes.length-1;
        else return;
        e.preventDefault(); opcoes[proxima].focus();
    });
    return {prologo:() => abrir(false), epilogo:() => abrir(true), fechar};
}
