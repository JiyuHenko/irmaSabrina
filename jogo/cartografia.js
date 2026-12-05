import { criarCaminhada, limitesSolidos } from "./caminhada.js?v=ea98ae4d44f2";
import { bosque2D, vilas2D } from "./obstaculos.js?v=ea98ae4d44f2";

// Geometria no mesmo sistema de coordenadas da ilustração em arte/trilha.svg.
const ns = "http://www.w3.org/2000/svg";
const paradas = [[92,331],[204,251],[329,279],[428,179],[558,197],[657,118]];
const estrada = "M92 331 C130 328 140 258 204 251 S278 305 329 279 S372 176 428 179 S502 224 558 197 S631 124 691 100";
const rio = "M220 -24C188 18 200 49 259 84S306 137 347 166s32 34 48 48c29 25 4 51 32 84s0 63-11 84-9 38-3 68";
const porta = {x:682,y:94};

function elemento(nome, atributos) {
    const el = document.createElementNS(ns, nome);
    for (const [key,value] of Object.entries(atributos)) el.setAttribute(key,value);
    return el;
}
function amostrar(d,passo) {
    const path=elemento("path",{d}), total=path.getTotalLength();
    const n=Math.ceil(total/passo);
    return Array.from({length:n+1},(_,i)=>{
        const p=path.getPointAtLength(total*i/n);
        return {x:p.x,y:p.y};
    });
}

export function criarCarta(container, {etapa=0, aparencia, onSelecionar=()=>{}, onChegar=()=>{}, onPerto=()=>{},
    onRumoPorta=()=>{}, onSemRota, posicaoLivre, criarAvatar, etapas}) {
    const mapa=elemento("svg",{viewBox:"0 0 800 430",class:"mapa-papel",role:"group","aria-label":"Mapa ilustrado da jornada"});
    const fundo=elemento("image",{href:"jogo/arte/trilha.svg",width:800,height:430});
    mapa.append(fundo);
    const rota=amostrar(estrada,3.5);
    const indices=paradas.map(([x,y])=>rota.reduce((melhor,p,i)=>
        Math.hypot(p.x-x,p.y-y)<Math.hypot(rota[melhor].x-x,rota[melhor].y-y)?i:melhor,0));
    rota.push(porta);
    const margens=amostrar(rio,2);
    const cursoRio=[];
    for(let i=1;i<margens.length;i++){
        const a=margens[i-1],b=margens[i];
        for(let y=Math.ceil(a.y);y<=Math.floor(b.y);y++)
            cursoRio[y]=a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
    }
    const solidos=limitesSolidos(20);
    for(const [x,y,escala] of bosque2D)solidos.retangulo(x,y,2.9*escala,2.1*escala);
    for(const [x,y,escala] of vilas2D)solidos.retangulo(x,y-2.5*escala,15*escala,8*escala);
    solidos.retangulo(688,78,32,13);
    function livre(x,y){
        if(x<12||x>788||y<17||y>416||solidos.bloqueado(x,y))return false;
        if(Math.abs(x-cursoRio[Math.round(y)])>13)return true;
        // No encontro da água com a estrada, apenas a largura do tabuleiro permite passar.
        return x>357&&x<414&&rota.some(p=>Math.hypot(x-p.x,y-p.y)<7.2);
    }
    let guia;
    const marcos=paradas.map((_,i)=>{
        const {x,y}=rota[indices[i]];
        const a=elemento("a",{href:"#jogar/"+(i+1),transform:"translate("+x+" "+y+")",class:"parada","aria-label":"Etapa "+(i+1)+", "+etapas[i].nome});
        const numero=elemento("text",{y:5,"text-anchor":"middle","aria-hidden":"true"});
        numero.textContent=i+1;
        a.append(elemento("circle",{r:16}),numero);
        a.addEventListener("click",e=>{e.preventDefault();onSelecionar(i);});
        mapa.append(a);return a;
    });
    const portal=elemento("a",{href:"#jogar",class:"portal-ilustrado",role:"button","aria-label":"Caminhar até a porta da catedral",transform:"translate("+porta.x+" "+porta.y+")"});
    const titulo=elemento("title",{});titulo.textContent="Porta da catedral";
    portal.append(titulo,elemento("path",{d:"M0 0v-11",fill:"none",stroke:"#ffe4a1","stroke-width":2}),
        elemento("path",{d:"M-14 -12v-12q0-7 14-16 14 9 14 16v12z",fill:"#54293f",stroke:"#f0d399","stroke-width":2.4}),
        elemento("path",{d:"M-5 -15v-11q0-4 5-7 5 3 5 7v11M-6 -15H6",fill:"none",stroke:"#fff1cc","stroke-width":2.1}));
    function atePorta(){onRumoPorta();guia.irPorta();}
    portal.addEventListener("click",e=>{e.preventDefault();atePorta();});
    portal.addEventListener("keydown",e=>{if(e.key===" "){e.preventDefault();atePorta();}});
    mapa.append(portal);
    const viajante=elemento("g",{"aria-hidden":"true",class:"viajante-no-mapa"});
    const sombra=elemento("ellipse",{rx:9,ry:3,fill:"#302437",opacity:".4","pointer-events":"none","aria-hidden":"true"});
    mapa.append(sombra,viajante); container.replaceChildren(mapa);
    function personalizar(a){
        const figura=criarAvatar(a);
        Object.entries({x:-18,y:-48,width:36,height:50}).forEach(([k,v])=>figura.setAttribute(k,v));
        viajante.replaceChildren(figura);
    }
    let fase=0, esquerda=false;
    personalizar(aparencia);
    guia=criarCaminhada({rota,indices,porta,livre,etapa,posicaoLivre,onPerto,onChegar,onSemRota,
        celula:5.5,velocidade:104,raioEtapa:19,raioPorta:11,
        aoMarcar:i=>{
            marcos.forEach((el,j)=>{
                el.classList.toggle("atual",i===j);
                if(i===j)el.setAttribute("aria-current","step");else el.removeAttribute("aria-current");
            });
            if(i==="porta")portal.setAttribute("aria-current","location");else portal.removeAttribute("aria-current");
        },
        aoMover(p,angulo,andando,delta,salto=0){
            fase+=delta*12;
            if(andando&&Math.abs(Math.sin(angulo))>.1)esquerda=Math.sin(angulo)<0;
            const y=p.y-(andando?Math.abs(Math.sin(fase))*2:0)-18*salto;
            sombra.setAttribute("transform",`translate(${p.x} ${p.y}) scale(${1-.42*salto})`);
            viajante.setAttribute("transform","translate("+p.x+" "+y+") scale("+(esquerda?-1:1)+" 1)");
        }});
    const observer=new ResizeObserver(()=>guia.informarPerto());
    observer.observe(container);
    return {...guia,personalizar,destruir(){observer.disconnect();guia.destruir();mapa.remove();}};
}
