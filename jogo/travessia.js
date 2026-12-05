import { ilustrarCenario } from "./cenarios.js?v=20925268a5a4";

// As travessias são cenários de aventura inspirados no curso.
export const travessias = [
    {nome:"A ponte dos peregrinos", objeto:"Concha de viagem", tema:"bosque", ceu:"#314a58", luz:"#f0ca86", plataformas:[[0,265,0],[312,500,0],[548,755,0],[820,1060,-8]]},
    {nome:"O andaime dos mestres", objeto:"Compasso do mestre", tema:"torres", ceu:"#62404b", luz:"#f4bb79", plataformas:[[0,215,0],[249,405,-27],[452,620,-52],[667,855,-25],[916,1130,-44]]},
    {nome:"O claustro das lanternas", objeto:"Chave de bronze", tema:"arcos", ceu:"#394958", luz:"#b6dbb8", plataformas:[[0,220,0],[270,433,-13],[493,655,0],[721,900,-31],[965,1180,-18]]},
    {nome:"A galeria de vidro", objeto:"Fragmento de vitral", tema:"vitral", ceu:"#594166", luz:"#eab8ca", plataformas:[[0,210,0],[257,390,-34],[448,640,-57],[698,827,-30],[895,1100,-53]]},
    {nome:"As sombras do Pórtico", objeto:"Flor de pedra", tema:"arcos", ceu:"#334052", luz:"#c9c1f0", plataformas:[[0,210,0],[269,412,-20],[476,655,-43],[726,855,-10],[927,1150,-30]]},
    {nome:"A vigília das torres", objeto:"Estrela da rosácea", tema:"torres", ceu:"#414565", luz:"#f1ce91", plataformas:[[0,190,0],[240,368,-22],[427,564,-50],[626,767,-27],[836,960,-56],[1034,1280,-33]]}
];
const ns = "http://www.w3.org/2000/svg";
const limite = (n,a,b) => Math.max(a,Math.min(b,n));
// Nas passarelas estreitas a corrida é mais contida. O salto mantém a mesma altura.
export const ritmoMaximoNaTravessia = 1.35;
export function inicioDoSaltoAssistido(borda, inicio, fim, desnivel, velocidade, impulso, gravidade) {
    const tempoNoAr=(impulso+Math.sqrt(Math.max(0,impulso*impulso-2*gravidade*desnivel)))/gravidade;
    const pouso=inicio+(fim-inicio)/3;
    return Math.min(borda,pouso-velocidade*tempoNoAr);
}
function no(tag, attrs = {}) {
    const node = document.createElementNS(ns,tag);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
    return node;
}
function forma(grupo,tag,attrs) { const n = no(tag,attrs); grupo.append(n); return n; }
function fundo(svg, fase) {
    return ilustrarCenario(svg, fase, travessias.indexOf(fase), forma);
}

export function criarTravessia(host,{indice,aparencia,criarAvatar,marcoInicial,aoMarco,aoPerto,aoFim,ajudaSalto}) {
    const fase = travessias[indice], base = 222;
    const pisos = fase.plataformas.map(([a,b,h]) => ({a,b,y:base+h}));
    const meio = Math.floor(pisos.length/2), ultimo = pisos.at(-1);
    const chegada = ultimo.b-66, marco = pisos[meio].a+35;
    let salvo = !!marcoInicial, x = salvo ? marco : 50, y = salvo ? pisos[meio].y : pisos[0].y;
    let vx=0, vy=0, ritmoManual=1, pe=salvo?meio:0, graca=.09, pedido=0, face=1, tempo=0, largura=680, cam=0;
    let frame=0,anterior=0,pausada=false,encerrada=false, perto=false;
    const reduz=matchMedia("(prefers-reduced-motion: reduce)");
    const svg=no("svg",{class:"tr-palco",role:"img","aria-label":fase.nome+" · Cenário de plataformas"});
    const layers=fundo(svg,fase);
    const mundo=forma(svg,"g",{});
    const plataforma=(p,i) =>{
        const w=p.b-p.a;
        forma(mundo,"rect",{x:p.a,y:p.y,width:w,height:110,fill:"url(#tr-pedra)"});
        forma(mundo,"rect",{x:p.a-2,y:p.y,width:w+4,height:6,rx:1,fill:"#b5a090"});
        forma(mundo,"path",{d:`M${p.a} ${p.y+7}h${w}`,stroke:"#ddb987",opacity:".65"});
        for(let a=p.a+23;a<p.b-12;a+=58){
            forma(mundo,"path",{d:`M${a} 330v-${307-p.y}q0-10 11-17 11 7 11 17v${307-p.y}z`,fill:"#232434",stroke:"#615766","stroke-width":2});
        }
        if(i===meio||i===0){
            const a=i===meio?marco:p.a+34;
            forma(mundo,"path",{d:`M${a} ${p.y}v-44m0 2h22l-5 7 5 8h-22`,stroke:"#bfa483",fill:"#813e55","stroke-width":2});
        }
    };
    pisos.forEach(plataforma);
    const relicario=forma(mundo,"g",{transform:`translate(${chegada} ${ultimo.y})`});
    forma(relicario,"path",{d:"M-17 0v-39q0-12 17-24 17 12 17 24V0z",fill:"#2b2535",stroke:fase.luz,"stroke-width":2});
    const objeto=forma(relicario,"g",{transform:"translate(0 -29)",fill:"none",stroke:fase.luz,"stroke-width":1.7,"stroke-linejoin":"round","stroke-linecap":"round"});
    const gravuras=[
        "M-3 9-11 0Q-14-7-7-8Q-4-13 0-10Q5-13 8-8Q15-7 11 0L3 9ZM-7-5 0 7 6-6M0-8v15",
        "M-2-8a3 3 0 1 0 5 0 3 3 0 1 0-5 0ZM-1-5-9 11-2 3M2-5l7 16-7-8M-4 1q4 3 8 0",
        "M-3-2a5 5 0 1 1 5-6 5 5 0 0 1-5 6Zm3-1 9 9-2 2-3-3-2 2-2-2 2-2",
        "M-8-5 0-12 10-5 6 7-4 12-10 3Z M0-12-2-1 10-5M-2-1l8 8M-2-1l-2 13M-10 3l8-4",
        "M0-3q-8-12-10-3-1 5 6 6-13 0-7 6 4 4 9-3-7 10 1 10 7 0 3-9 8 10 11 3 1-5-8-7 12-1 7-7-5-5-9 4 4-12-3-12-5 1 0 12z",
        "M0-12 3-3 12 0 3 3 0 12-3 3-12 0-3-3ZM-8-8l3 3M8-8 5-5M8 8 5 5M-8 8l3-3"
    ];
    forma(objeto,"path",{d:gravuras[indice]});
    const pessoa=forma(mundo,"g",{class:"tr-ator"});
    function personalizar(a){const avatar=criarAvatar(a);for(const [k,v] of Object.entries({x:-21,y:-55,width:42,height:56}))avatar.setAttribute(k,v);pessoa.replaceChildren(avatar);}
    personalizar(aparencia);
    const dica=document.createElement("p");dica.className="tr-aviso";dica.setAttribute("role","status");
    const mensagemInicial=salvo?"Bandeira alcançada. Continue até o relicário.":"Siga à direita e salte os vãos até o relicário.";
    dica.textContent=mensagemInicial;
    host.replaceChildren(svg,dica);
    function desenhar(){
        cam=limite(x-largura*.32,0,Math.max(0,ultimo.b-largura));
        layers.longe.setAttribute("transform",`translate(${-cam*.16} 0)`);
        layers.perto.setAttribute("transform",`translate(${-cam*.4} 0)`);
        mundo.setAttribute("transform",`translate(${-cam} 0)`);
        const passo=!reduz.matches && pe!==null && vx ? Math.abs(Math.sin(tempo*15))*1.8:0;
        pessoa.setAttribute("transform",`translate(${x} ${y-passo}) scale(${face} 1)`);
        const contato=pe===pisos.length-1 && Math.abs(x-chegada)<36;
        if(contato!==perto){perto=contato;aoPerto(perto);}
    }
    function ajustar(){const r=host.getBoundingClientRect();if(!r.width||!r.height)return;
        largura=limite(320*r.width/r.height,290,1060);svg.setAttribute("viewBox",`0 0 ${largura} 320`);desenhar();}
    const tamanho=new ResizeObserver(ajustar);tamanho.observe(host);ajustar();
    function renascer(){
        pe=salvo?meio:0;x=salvo?marco:50;y=pisos[pe].y;vy=0;graca=.09;pedido=0;
        dica.textContent=salvo?"De volta à bandeira. Tente o próximo salto.":"De volta à trilha. Salte perto da borda.";
    }
    function fisica(dt){
        tempo+=dt*ritmoManual;const antesY=y, atual=pe===null?null:pisos[pe];
        const velocidade=vx*200*ritmoManual;
        if(atual && ajudaSalto() && vx>.15 && atual!==ultimo){
            const proxima=pisos[pe+1];
            const partida=ritmoManual===1 ? atual.b-12 : inicioDoSaltoAssistido(atual.b-12,proxima.a,proxima.b,atual.y-proxima.y,velocidade,404,960);
            if(x>=partida)pedido=.13;
        }
        if(pedido>0 && graca>0){vy=-404;pe=null;graca=0;pedido=0;}
        x=limite(x+velocidade*dt,10,chegada+12);
        if(pe!==null && (x<pisos[pe].a || x>pisos[pe].b)){pe=null;graca=.09;}
        if(pe===null){
            vy+=960*dt;y+=vy*dt;
            if(vy>0) for(let i=0;i<pisos.length;i++){const p=pisos[i];
                if(x>=p.a && x<=p.b && antesY<=p.y+.01 && y>=p.y){y=p.y;vy=0;pe=i;break;}}
        }
        graca=pe!==null?.09:Math.max(0,graca-dt);pedido=Math.max(0,pedido-dt);
        if(!salvo && pe===meio && x>=marco-10){salvo=true;aoMarco();dica.textContent="Bandeira alcançada. Seu progresso nesta travessia foi salvo.";}
        if(y>350)renascer();
    }
    function passo(agora){
        frame=0;if(pausada||encerrada)return;
        let dt=Math.min(.06,(agora-anterior)/1000);anterior=agora;
        while(dt>.00001){const t=Math.min(dt,1/120);fisica(t);dt-=t;}
        desenhar();
        if(vx||pe===null||pedido>0) frame=requestAnimationFrame(passo);
    }
    function agendar(){if(!frame&&!pausada&&!encerrada){anterior=performance.now();frame=requestAnimationFrame(passo);}}
    function direcao(dx,dy,ritmo=1){
        if(pausada||encerrada)return;
        vx=limite(dx,-1,1);ritmoManual=vx ? Math.min(ritmo,ritmoMaximoNaTravessia) : 1;
        if(vx)face=Math.sign(vx);agendar();
    }
    function pular(){if(pausada||encerrada)return;pedido=.14;agendar();}
    function suspender(){pausada=true;vx=0;ritmoManual=1;pedido=0;cancelAnimationFrame(frame);frame=0;}
    function retomar(){pausada=false;agendar();}
    function interagir(){if(perto&&!pausada&&!encerrada){aoFim(indice);}}
    function destruir(){encerrada=true;suspender();tamanho.disconnect();host.replaceChildren();}
    return {direcao,pular,interagir,suspender,retomar,personalizar,destruir,obterPosicao:()=>({x,y:0}),get noChao(){return pe!==null;}};
}
