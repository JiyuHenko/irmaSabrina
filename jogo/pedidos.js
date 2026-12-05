// Cada fólio liga um encontro na estrada a uma observação no acervo do curso.
export const pedidos=[
    {nome:"Uma volta pelo altar",morador:"Peregrina",parada:0,zona:4,espaco:"Girola",
        fala:"Cheguei com outros viajantes. Quando a nave estiver cheia, por onde podemos passar atrás do altar? Procure a fotografia da girola e me conte o que encontrou.",
        pergunta:"Como você descreveria o caminho da fotografia?",respostas:["Um corredor que contorna o altar.","Uma escada que sobe até os sinos."],certa:0,
        retorno:"Então podemos acompanhar a curva. Vou desenhar esse caminho para os próximos peregrinos.",
        registro:"Na cabeceira da igreja, a girola faz uma curva por trás da capela principal.",foto:"14.jfif",credito:"Románico Aragonés, conforme o acervo do curso"},
    {nome:"O ritmo da pedra",morador:"Mestre canteiro",parada:3,zona:0,espaco:"Nave central",
        fala:"Meus aprendizes olham sempre para o alto. Quero mostrar o que acontece no chão. Vá até a fotografia da nave central e observe como ela se separa das passagens laterais.",
        pergunta:"O que se repete dos dois lados da nave?",respostas:["Uma parede contínua e fechada.","Fileiras de pilares."],certa:1,
        retorno:"Pilar após pilar, o olhar segue até o cruzeiro. Esse é o desenho que eu procurava.",
        registro:"Duas fileiras de pilares acompanham o eixo da nave e delimitam as passagens laterais.",foto:"13.jfif",credito:"Miguel Hermoso Cuesta"},
    {nome:"Sob o incensário",morador:"Guardiã do adro",parada:5,zona:2,espaco:"Cruzeiro",
        fala:"Quando perguntam pelo Botafumeiro, preciso indicar onde ele fica. Observe a fotografia do cruzeiro e descubra quais caminhos da catedral se encontram ali.",
        pergunta:"Em que ponto fica o cruzeiro?",respostas:["Na porta que dá para a praça.","Atrás da capela principal.","No encontro da nave com o transepto."],certa:2,
        retorno:"É ali que se vê o grande incensário nas celebrações em que ele é utilizado. Guarde esse encontro no seu álbum.",
        registro:"O cruzeiro reúne a nave e o transepto. Ali se instala o Botafumeiro.",foto:"66.jfif",credito:"Wikimedia Commons, conforme o acervo do curso"}
];

function no(tag,texto,classe){
    const elemento=document.createElement(tag);
    if(texto)elemento.textContent=texto;
    if(classe)elemento.className=classe;
    return elemento;
}
function botao(texto,acao){
    const b=no("button",texto,"botao vidro");b.type="button";b.addEventListener("click",acao);return b;
}
export function criarPedidos({memoria,gravar,viajar,local,premiar}){
    const diario=document.getElementById("pedidos-lista"),album=document.getElementById("album-folios");
    function passo(i){
        const e=memoria();
        return e.folios.includes(i)?3:e.anotacoes.includes(i)?2:e.pedidos.includes(i)?1:0;
    }
    function atualizar(){
        const total=memoria().folios.length;
        document.getElementById("conta-folios").textContent=total+"/3 fólios";
        const zona=local();
        diario.replaceChildren();album.replaceChildren();
        for(const [i,p] of pedidos.entries()){
            const n=passo(i),linha=no("li"),info=no("div");
            info.append(no("small",p.morador),no("strong",p.nome));
            const rumo=n===1?"Examine a fotografia · "+p.espaco:n===2?"Entregue sua anotação":n===3?"Fólio no passaporte":"Ouça o pedido na parada "+(p.parada+1);
            info.append(no("p",rumo));linha.append(info);
            if(n!==3 && zona!=="travessia"){
                const destino=n===1?"foto":"morador";
                const acao=destino==="foto"?(zona==="interior"?"Ir ao quadro":"Ir à catedral"):(zona==="interior"?"Ir à saída":"Encontrar");
                const guia=botao(acao,()=>viajar(i,destino));guia.setAttribute("aria-label",acao+" · "+p.nome);linha.append(guia);
            }
            diario.append(linha);
            if(n!==3)continue;
            const pagina=no("figure"),foto=new Image();
            foto.loading="lazy";foto.src="content/resources/"+p.foto;foto.alt=p.espaco;
            const legenda=no("figcaption");legenda.append(no("small",p.morador),no("h3",p.nome),no("p",p.registro),no("small",p.credito));
            pagina.append(foto,legenda);album.append(pagina);
        }
        document.getElementById("album-vazio").hidden=total>0;
        document.getElementById("album-contagem").textContent=total+" de "+pedidos.length+" fólios";
        document.getElementById("album-titulo").textContent=total===3?"Álbum de um cronista de Compostela":"Álbum do viajante";
    }
    function conversa(i,painel){
        const p=pedidos[i];if(!p)return;
        painel.className="pedido-conversa";painel.replaceChildren(no("h3",p.nome));
        const n=passo(i);
        if(n===0){
            painel.append(no("p",p.fala),botao("Aceitar pedido",()=>{gravar({pedidos:[i]});atualizar();conversa(i,painel);painel.querySelector("p").focus();}));
        }else if(n===1){
            painel.append(no("p","Pedido no diário. Examine a fotografia no espaço "+p.espaco+" e depois volte aqui."));
        }else if(n===2){
            const aviso=no("p");aviso.setAttribute("role","status");
            painel.append(no("p",p.pergunta));
            for(const [k,resposta] of p.respostas.entries()){
                const b=botao(resposta,()=>{
                    if(k!==p.certa){aviso.textContent="Lembre-se da ficha de "+p.espaco+" e tente outra resposta.";b.disabled=true;return;}
                    gravar({folios:[i]});atualizar();conversa(i,painel);premiar();painel.querySelector("p").focus();
                });painel.append(b);
            }
            painel.append(aviso);
        }else painel.append(no("p",p.retorno),no("small","Fólio guardado no passaporte."));
        painel.querySelector("p").tabIndex=-1;
    }
    function observar(zona){
        const i=pedidos.findIndex(p=>p.zona===zona);
        if(i<0||passo(i)!==1)return "";
        gravar({anotacoes:[i]});atualizar();return "Anotação registrada · "+pedidos[i].nome+". Volte para conversar com "+pedidos[i].morador+".";
    }
    return {atualizar,conversa,observar};
}
