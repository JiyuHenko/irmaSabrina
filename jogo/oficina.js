import {no,botao,cartografia,perguntasDoCurso,quebraCabeca,palavrasCruzadas,cacaPalavras} from "./tabuleiros.js?v=20925268a5a4";

const jogos=[
    {titulo:"Cartas do Caminho",estacao:"Mesa do cartógrafo",instrucao:"Explore os dois mapas do acervo. Visite três marcos diferentes e registre o que encontrou.",jogar:cartografia},
    {titulo:"Verdadeiro ou falso",estacao:"Oficina do mestre",instrucao:"Julgue cinco afirmações sobre a construção da catedral.",jogar:ctx=>perguntasDoCurso(ctx,true)},
    null,
    {titulo:"Quebra-cabeça do vitral",estacao:"Oficina do vidreiro",instrucao:"Monte o quebra-cabeça de 16 peças. Selecione duas para trocar suas posições.",jogar:quebraCabeca},
    {titulo:"Quiz do Pórtico",estacao:"Oficina do escultor",instrucao:"Observe as cenas e acerte pelo menos quatro das seis perguntas do curso.",jogar:ctx=>perguntasDoCurso(ctx,false)},
    {titulo:"Palavras cruzadas",estacao:"Escritório do cronista",instrucao:"Escolha uma pista e encaixe a palavra. As letras reveladas ajudam nos cruzamentos.",jogar:palavrasCruzadas},
    {titulo:"Caça-palavras do peregrino",estacao:"Mesa do peregrino",instrucao:"Arraste entre a primeira e a última letra, ou selecione as duas pontas. Procure em linhas, colunas e diagonais.",jogar:cacaPalavras}
];
export function criarOficina({idPartida,aoAbrir,aoFechar,aoConcluir,podeResponder,responder}){
    const janela=no("dialog","mesa-dialogo");
    janela.id="mesa-jogos";janela.setAttribute("aria-labelledby","mesa-titulo");
    const cab=no("header","mesa-cab"),titulos=no("div"),rubrica=no("p","rubrica"),titulo=no("h2");titulo.id="mesa-titulo";
    titulos.append(rubrica,titulo);
    const fechar=botao("Voltar ao jogo",()=>sair(),"botao vidro mesa-voltar");
    cab.append(titulos,fechar);
    const corpo=no("section","mesa-corpo"),instrucao=no("p","mesa-instrucao"),area=no("div","mesa-area");
    const rodape=no("footer","mesa-rodape"),medidor=no("p","mesa-progresso"),aviso=no("p","mesa-aviso");aviso.setAttribute("role","status");
    const lista=botao("Outros jogos",()=>abrir(null,false,true),"mesa-link");
    rodape.append(medidor,lista);corpo.append(instrucao,area,aviso);
    janela.append(cab,corpo,rodape);document.body.append(janela);
    let foco,retorno,indice=null,campanha=false,estado={},chave="",aposSair;
    const memoria=new Map();
    function ler(){
        const ativo=memoria.get(chave);
        try {const valor=JSON.parse(localStorage.getItem(chave));if(valor&&typeof valor==="object"&&!Array.isArray(valor))return valor;}
        catch { /* A mesma sessão continua disponível em memória. */ }
        return ativo??{};
    }
    function salvar(dados){
        estado={...estado,...dados};memoria.set(chave,estado);
        try {localStorage.setItem(chave,JSON.stringify(estado));}catch {}
    }
    function jogoFinalizado(texto){
        medidor.textContent="Atividade concluída";area.replaceChildren();aviso.textContent="";
        const bloco=no("div","mesa-final"),imagem=new Image();imagem.src="jogo/arte/selo-"+(indice<6?indice+1:1)+".svg";imagem.alt="";
        bloco.append(imagem,no("h3","","Trabalho concluído"),no("p","",texto||"Você terminou esta atividade."));
        const botoes=no("div","mesa-fim-acoes");
        if(campanha && podeResponder(indice)){
            const i=indice;botoes.append(botao("Responder à pergunta do selo",()=>sair(()=>responder(i)),"botao ouro"));
        }
        botoes.append(botao("Jogar novamente",()=>{estado={};salvar({});partida();},"botao vidro"));
        bloco.append(botoes);area.append(bloco);corpo.scrollTop=0;
    }
    function concluir(mensagem){
        salvar({fim:true,mensagem});
        if(campanha)aoConcluir(indice);
        jogoFinalizado(mensagem);
    }
    function partida(){
        const jogo=jogos[indice];rubrica.textContent=jogo.estacao;titulo.textContent=jogo.titulo;
        instrucao.textContent=jogo.instrucao;instrucao.hidden=false;lista.hidden=false;rodape.hidden=false;
        area.replaceChildren();area.dataset.jogo=indice;aviso.textContent="";medidor.textContent="";
        if(estado.fim){if(campanha)aoConcluir(indice);jogoFinalizado(estado.mensagem);return;}
        jogo.jogar({area,estado,salvar,concluir,aviso:t=>{aviso.textContent=t;},
            progresso:(n,total,rotulo)=>{medidor.textContent=Math.min(n,total)+" / "+total+" "+rotulo;}});
    }
    function biblioteca(){
        rubrica.textContent="Diário do peregrino";titulo.textContent="Mesa de jogos";
        instrucao.hidden=true;rodape.hidden=true;area.removeAttribute("data-jogo");area.replaceChildren();aviso.textContent="";
        const grade=no("div","mesa-biblioteca");
        jogos.forEach((j,i)=>{
            if(!j)return;
            const b=botao("",()=>abrir(i,false,true),"mesa-carta"),selo=new Image();
            selo.src="jogo/arte/selo-"+(i<6?i+1:1)+".svg";selo.alt="";
            const arquivo=i===6?"jogo/arte/caderno-do-viajante.webp":"theme/atlas/etapa-"+(i+1)+".webp";
            b.style.setProperty("--arte-mesa",'url("'+new URL(arquivo,document.baseURI).href+'")');
            b.dataset.jogo=i;b.append(selo,no("strong","",j.titulo),no("small","",j.estacao));grade.append(b);
        });area.append(grade);
    }
    function abrir(i=null,emCampanha=false,interno=false,historico=false){
        if(i!==null&&!jogos[i])return false;
        indice=i;campanha=Boolean(emCampanha&&i!==null&&i<6);
        if(!janela.open){
            foco=document.activeElement;aoAbrir();retorno=document.body.classList.contains("em-jogo")?"jogo":document.body.classList.contains("em-passaporte")?"passaporte":"menu";
            fechar.textContent="Voltar ao "+retorno;janela.showModal();
        }
        if(!historico){
            const registro={...history.state,mesa:{i,campanha,id:idPartida()}};
            if(interno||history.state?.mesa)history.replaceState(registro,"");else history.pushState(registro,"");
        }
        if(i===null)biblioteca();
        else {chave="expedicao-compostela:mesa:"+idPartida()+":"+i+":"+(campanha?"fase":"livre");estado=ler();partida();}
        corpo.scrollTop=0;fechar.focus({preventScroll:true});return true;
    }
    function fecharAtual(){
        if(!janela.open)return;
        janela.close();aoFechar();const proxima=aposSair;aposSair=null;
        if(proxima){proxima();return;}
        const alvo=foco?.isConnected&&foco.getClientRects().length?foco:document.querySelector(".em-jogo #area-exploravel");
        alvo?.focus({preventScroll:true});
    }
    function sair(depois){
        if(!janela.open)return;aposSair=typeof depois==="function"?depois:null;
        if(history.state?.mesa){history.back();return;}fecharAtual();
    }
    function restaurar(){
        const m=history.state?.mesa;
        if(m?.id===idPartida() && (m.i===null||jogos[m.i]))abrir(m.i,m.campanha,true,true);
        else fecharAtual();
    }
    janela.addEventListener("cancel",e=>{e.preventDefault();sair();});
    window.addEventListener("popstate",restaurar);
    document.addEventListener("click",e=>{
        const acao=e.target.closest("[data-mesa-jogos],[data-jogar-atividade]");if(!acao)return;
        acao.closest("dialog[open]")?.close();abrir(acao.hasAttribute("data-jogar-atividade")?Number(acao.dataset.jogarAtividade):null,false);
    });
    function reiniciar(){
        fecharAtual();memoria.clear();
        try {
            jogos.forEach((j,i)=>{
                if(!j)return;
                for(const modo of ["fase","livre"])localStorage.removeItem("expedicao-compostela:mesa:"+idPartida()+":"+i+":"+modo);
            });
        } catch { /* O novo identificador de campanha também isola o tabuleiro. */ }
    }
    return {abrir,restaurar,reiniciar};
}
