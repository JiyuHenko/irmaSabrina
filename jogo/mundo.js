import {resolucaoDaCena} from "./resolucao.js?v=20925268a5a4";
import { Scene, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight, FogExp2, GLTFLoader, WebGLRenderer, SRGBColorSpace } from "./vendor/three-0.187.0.js?v=20925268a5a4";
import { etapas } from "./etapas.js?v=20925268a5a4";
import { criarCaminhada, limitesSolidos } from "./caminhada.js?v=20925268a5a4";
import { vilas3D } from "./obstaculos.js?v=20925268a5a4";
import { peregrino, liberarCena } from "./peregrino.js?v=20925268a5a4";
import { criarPaisagem } from "./paisagem.js?v=20925268a5a4";
import { revestirPovoado } from "./revestimentos.js?v=20925268a5a4";
import { lerPiso } from "./chao.js?v=20925268a5a4";

const modelos = new URL("./modelos/", import.meta.url);
const rio = z => -1.6+.14*z+.62*Math.sin(.67*z);
const morros = [[-8,-4.9,3.7,2.2,1.12],[7,-4.7,4.2,2.8,1.47],[1,-6,2,2,1.15],[-9,4,2.8,2,.35],[7.7,3.6,3,2,.6]];
// Mesma superfície e ponte do gerador Blender em modelos/fontes/modelar.py.
function relevo(x,z){
    let base=.49+.09*Math.cos(.97*x+.35*z)+.055*Math.sin(1.5*z+.33*x);
    for(const [cx,cz,rx,rz,h] of morros)base+=h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
    const t=Math.max(0,Math.min(1,(Math.abs(x-rio(z))-.52)/.6));
    const natural=.06+(base-.06)*t;
    const afastamento=Math.max(5.22-x,x-10.08,-7.20-z,z-.39,0);
    const peso=Math.max(0,1-afastamento/.87);
    const nivel=.94+.42*Math.max(0,Math.min(1,(-2.71-z)/.83));
    return natural+(nivel-natural)*peso*peso*(3-2*peso);
}
function terrenoLivre(catedral,bosque,aldeia){
    const solidos=limitesSolidos(1);
    for(const [x,z] of bosque)solidos.retangulo(x,z,.16,.16);
    for(const obstaculo of aldeia)solidos.retangulo(...obstaculo);
    solidos.retangulo(-8.09,1.15,.46,.51);
    for(const obstaculo of [...catedral.paredes,...catedral.guardas])solidos.retangulo(...obstaculo);
    solidos.retangulo(4.57,.30,.40,.40);
    return (x,z)=>{
        if(z< -7.23||z>7.23||solidos.bloqueado(x,z))return false;
        const metade=11.8*Math.sqrt(Math.max(.06,1-(z/7.8)**2));
        let direita=metade+.38*Math.cos(z*1.14);
        if(z< -3.8)direita=Math.max(direita,10.78-.23*Math.abs(z+5.2)-1.16*Math.max(0,-6.95-z));
        if(x< -metade+.32*Math.sin(z*1.4)+.3||x>direita-.3)return false;
        return Math.abs(x-rio(z))>.91 || (z>=1.63&&z<=2.21);
    };
}

function carregarEstilo() {
    if (document.querySelector("link[data-estilo-diorama]")) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("mundo.css?v=20925268a5a4", modelos).href;
    link.dataset.estiloDiorama = "";
    document.head.append(link);
}

const habitantes = [
    {etapa:0,nome:"Peregrina",capa:"#536e77",chapeu:"livre",pele:"#ad765a",
        fala:"A concha é o sinal dos peregrinos. Siga a estrada que sai do acampamento e procure a ponte. Do outro lado, as torres mostram o caminho."},
    {etapa:3,nome:"Mestre canteiro",capa:"#805f46",chapeu:"capuz",pele:"#925f49",
        fala:"Olhe para a pedra antes de seguir. Na catedral, esculturas, arcos e vitrais ajudavam a contar histórias a quem passava por aqui."},
    {etapa:5,nome:"Guardiã do adro",capa:"#845771",chapeu:"viajante",pele:"#d09b77",
        fala:"A entrada fica no alto da escadaria. Lá dentro, caminhe pela nave até o encontro com o transepto e procure as passagens que contornam o altar."}
];
const limitar=(v,min,max)=>Math.max(min,Math.min(max,v));

export async function criarMundo(container,{etapa=0,aparencia={},onSelecionar=()=>{},onChegar=()=>{},
    onPerto=()=>{},onRumoPorta=()=>{},onSemRota,onConversar,onMesa,posicaoLivre}={}) {
    const canvas=document.createElement("canvas");
    const renderer=new WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:"high-performance"});
    renderer.outputColorSpace=SRGBColorSpace;

    let mapa,trilha;
    try {
        [mapa,trilha]=await Promise.all([new GLTFLoader().loadAsync(new URL("compostela.glb?v=20925268a5a4",modelos).href),
            fetch(new URL("trilha.json?v=20925268a5a4",modelos)).then(r=>{if(!r.ok)throw Error("Trilha indisponível");return r.json();})]);
    } catch(e){renderer.dispose();renderer.forceContextLoss();throw e;}
    carregarEstilo();
    const cena=new Scene(),camera=new PerspectiveCamera(56,1,.035,105);
    cena.fog=new FogExp2(0x989098,.035);
    renderer.setClearColor(0x666c87);
    const visitante=peregrino();visitante.personalizar(aparencia);visitante.grupo.scale.setScalar(.31);
    cena.add(mapa.scene,visitante.grupo);
    const ceu=new HemisphereLight(0xe0e9fd,0x92866d,1.15);
    const sol=new DirectionalLight(0xffdfb9,2.22);sol.position.set(-8.2,8.5,3.5);sol.castShadow=true;
    const tamanhoSombra=matchMedia("(pointer:coarse)").matches?1024:2048;
    sol.shadow.mapSize.set(tamanhoSombra,tamanhoSombra);
    Object.assign(sol.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:.15,far:32});sol.shadow.camera.updateProjectionMatrix();
    sol.shadow.normalBias=.010;sol.shadow.bias=-.00045;
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    const borda=new DirectionalLight(0xb6c9ff,.53);borda.position.set(7,6,4);cena.add(ceu,sol,borda);
    const pontos=trilha.pontos.map(p=>new Vector3(...p)),indices=trilha.paradas.slice();
    const marcos=indices.map(i=>pontos[i]);
    const piso=lerPiso(mapa.scene),alturaDoPiso=(x,z)=>piso(x,z)??relevo(x,z);
    const ancoras=trilha.postes??marcos.map(p=>[p.x-.48,p.z+.38]);
    const postes=ancoras.map(([x,z])=>({x,z,y:alturaDoPiso(x,z)}));
    const aldeia=trilha.aldeia ?? [...vilas3D.map(([x,z])=>[x,z,.41,.42]),[1.75,2.62,.38,.25],[-5.27,-2.93,.38,.25]];
    await revestirPovoado(mapa.scene,new URL("texturas/cantaria.webp?v=20925268a5a4",modelos).href,pontos,aldeia);
    const catedral=trilha.catedral;
    const porta={x:catedral.porta[0],y:catedral.porta[1]};
    const rota=pontos.map(p=>({x:p.x,y:p.z})).concat(catedral.subida.map(([x,y])=>({x,y})));
    const livre=terrenoLivre(catedral,trilha.bosque,aldeia), paredes=limitesSolidos(1);
    const ambientar=criarPaisagem(cena,postes,alturaDoPiso,pontos,livre,trilha.bosque,rio,()=>{
        renderer.shadowMap.needsUpdate=true;atualizar();
    });
    for(const obstaculo of aldeia)paredes.retangulo(...obstaculo);
    for(const obstaculo of catedral.paredes)paredes.retangulo(...obstaculo);
    paredes.retangulo(-8.09,1.15,.50,.52);
    const raiz=document.createElement("div");raiz.className="mundo-diorama mundo-terceira-pessoa";
    canvas.setAttribute("aria-label","Galícia em terceira pessoa");
    const cartelas=document.createElement("div");cartelas.className="mundo-cartelas";
    raiz.append(canvas,cartelas);container.append(raiz);
    const semMovimento=matchMedia("(prefers-reduced-motion: reduce)");
    let guia,destruido=false,perdido=false,pausa=false,quadro=0,largura=1,altura=1,ativoNaTela=true;
    let ultimoFrame=0,tempo=0,fase=0,forcar=true,primeiroPasso=true;
    let pertoTrilha=null,ultimoPerto="",moradorAtual=null,conversaAberta=null,origem=null;
    const inicio=posicaoLivre&&livre(posicaoLivre.x,posicaoLivre.y)?posicaoLivre:rota[indices[etapa]];
    let yaw=anguloCatedral(inicio.x,inicio.y),inclinacao=.14,distancia=1.82;
    function anguloCatedral(x,z){return Math.hypot(porta.x-x,porta.y-z)<1.2?0:Math.atan2(x-porta.x,z-porta.y);}
    const criarBotao=(rotulo,classe)=>{
        const b=document.createElement("button");b.type="button";b.className=classe;
        b.title=rotulo;b.setAttribute("aria-label",rotulo);return b;
    };
    const alvos=indices.map((n,i)=>{
        const b=criarBotao("Caminhar até "+etapas[i].nome,"mundo-parada"),s=document.createElement("span");
        s.textContent=i+1;b.append(s);cartelas.append(b);b.addEventListener("click",()=>onSelecionar(i));
        const p=postes[i];
        return {botao:b,ponto:new Vector3(p.x,p.y+.81,p.z),alcance:6};
    });
    const botaoPorta=criarBotao("Caminhar até a porta da catedral","mundo-porta");
    botaoPorta.append(document.createElement("span"));cartelas.append(botaoPorta);
    botaoPorta.addEventListener("click",()=>{onRumoPorta();guia.irPorta();});
    alvos.push({botao:botaoPorta,ponto:new Vector3(porta.x,alturaDoPiso(porta.x,porta.y)+.70,porta.y),alcance:10});
    const mesa=trilha.mesaJogos;
    function distanciaDaBanca(){
        const p=visitante.grupo.position;
        return mesa?Math.hypot(p.x-mesa.acesso[0],p.z-mesa.acesso[1]):Infinity;
    }
    if(mesa && onMesa){
        const botao=criarBotao("Jogar na banca da feira","mundo-morador");
        botao.textContent="Mesa de jogos";cartelas.append(botao);
        botao.addEventListener("click",()=>{if(distanciaDaBanca()<1.4)onMesa();});
        const ponto=new Vector3(...mesa.ponto);ponto.y+=.14;
        alvos.push({botao,ponto,alcance:1.12});
    }
    const moradores=habitantes.map((h,i)=>{
        const p=pontos[indices[h.etapa]],candidatos=h.etapa===5?
            [[1.07,.16],[-1.13,.17]]:[[.65,-.91],[.94,.51],[-.9,.68],[-.75,-.84],[1.17,0],[0,1.08]];
        const [dx,dz]=candidatos.find(([x,z])=>livre(p.x+x,p.z+z)&&Math.hypot(p.x+x-porta.x,p.z+z-porta.y)>.65) || candidatos[0];
        const ator=peregrino();ator.personalizar(h);ator.grupo.scale.setScalar(.307);
        ator.grupo.position.set(p.x+dx,alturaDoPiso(p.x+dx,p.z+dz),p.z+dz);ator.grupo.rotation.y=Math.atan2(-dx,-dz);
        cena.add(ator.grupo);
        const b=criarBotao("Conversar com "+h.nome,"mundo-morador");b.textContent=h.nome;cartelas.append(b);
        b.addEventListener("click",()=>conversar(i));
        const alvo={botao:b,ponto:ator.grupo.position.clone().add(new Vector3(0,.53,0)),alcance:1.05};
        alvos.push(alvo);return {...h,ator,botao:b,indice:i};
    });
    const controles=document.createElement("div");controles.className="mundo-camera";
    controles.setAttribute("role","group");controles.setAttribute("aria-label","Câmera em terceira pessoa");
    function controle(rotulo,icone,acao){const b=criarBotao(rotulo,"");b.textContent=icone;b.addEventListener("click",acao);controles.append(b);}
    controle("Olhar à esquerda (Q)","↶",()=>girar(-.39));controle("Olhar à direita (R)","↷",()=>girar(.39));
    controle("Enquadrar a catedral","⌖",()=>{const p=visitante.grupo.position;yaw=anguloCatedral(p.x,p.z);inclinacao=.14;atualizar();});
    raiz.append(controles);
    const dialogo=document.createElement("dialog");dialogo.className="mundo-fala";
    const personagem=document.createElement("h2");personagem.id="mundo-nome-interlocutor";dialogo.setAttribute("aria-labelledby",personagem.id);
    const mensagem=document.createElement("p"),painel=document.createElement("div"),voltar=criarBotao("Voltar à exploração","botao ouro");voltar.textContent="Continuar viagem";
    dialogo.append(personagem,mensagem,painel,voltar);raiz.append(dialogo);
    function conversar(i=moradorAtual?.indice,alcance=1.06){
        if(!Number.isInteger(i)||!moradores[i]||dialogo.open||pausa)return false;
        const m=moradores[i],p=m.ator.grupo.position,hero=visitante.grupo.position;
        if(Math.hypot(hero.x-p.x,hero.z-p.z)>alcance)return false;
        guia.parar();guia.suspender();conversaAberta=m;
        m.ator.grupo.rotation.y=Math.atan2(hero.x-p.x,hero.z-p.z);
        personagem.textContent=m.nome;mensagem.textContent=m.fala;painel.replaceChildren();onConversar?.(i,painel);
        dialogo.showModal();voltar.focus();atualizar();return true;
    }
    voltar.addEventListener("click",()=>dialogo.close());
    dialogo.addEventListener("close",()=>{
        conversaAberta=null;if(!destruido&&!pausa){guia.retomar();container.closest("[tabindex]")?.focus({preventScroll:true});atualizar();}
    });
    function informarPerto(forcarAviso=false){
        const hero=visitante.grupo.position;moradorAtual=null;
        if(!pertoTrilha){
            for(const m of moradores){const p=m.ator.grupo.position;if(Math.hypot(hero.x-p.x,hero.z-p.z)<.72){moradorAtual=m;break;}}
        }
        const banca=onMesa && distanciaDaBanca()<.55;
        const zona=pertoTrilha || (banca ? {tipo:"banca"} : moradorAtual ? {tipo:"morador",indice:moradorAtual.indice,nome:moradorAtual.nome}:null);
        const chave=zona?zona.tipo+String(zona.indice??""):"fora";
        if(forcarAviso||chave!==ultimoPerto){ultimoPerto=chave;onPerto(zona);}
    }
    const mirar=new Vector3(),proj=new Vector3();
    function enquadrar(){
        const p=visitante.grupo.position,s=Math.sin(yaw),c=Math.cos(yaw);
        // Na chegada, abre o quadro na direção das torres. Virar a câmera
        // devolve a distância habitual de exploração em terceira pessoa.
        const dx=p.x-porta.x,dz=p.z-porta.y,dist=Math.hypot(dx,dz);
        const profundidade=dx*s+dz*c;
        const adro=limitar((7.3-dist)/3.3,0,1)*limitar((profundidade/Math.max(.001,dist)-.55)/.42,0,1)*limitar((dz+.1)/.85,0,1);
        const retrato=largura/altura<.75;
        const boom=distancia*(retrato?1.12:1)+adro*(retrato?2.35:1.85);
        let recuo=boom;
        for(let a=.22;a<boom;a+=.09){
            if(paredes.bloqueado(p.x+a*s,p.z+a*c)){recuo=Math.max(.36,a-.16);break;}
        }
        const x=p.x+s*recuo,z=p.z+c*recuo;
        const y=Math.max(p.y+.37+recuo*Math.tan(inclinacao),alturaDoPiso(x,z)+.14);
        const normal=Math.atan2(p.y+.36-y,recuo+.46);
        const anguloPe=Math.atan2(p.y-y,recuo);
        const anguloTorre=Math.atan2(5.72-y,Math.max(.4,recuo+profundidade+.45));
        const alturaMira=normal+adro*((anguloPe+anguloTorre)*.5-normal)+limitar((.14-inclinacao)*1.03,-.55,.88);
        camera.position.set(x,y,z);mirar.set(p.x-.46*s,y+(recuo+.46)*Math.tan(alturaMira),p.z-.46*c);
        camera.lookAt(mirar);camera.updateMatrixWorld();
        for(const alvo of alvos){
            const d=Math.hypot(alvo.ponto.x-p.x,alvo.ponto.z-p.z);
            proj.copy(alvo.ponto).project(camera);
            const px=(proj.x+1)*largura*.5,py=(1-proj.y)*altura*.5;
            const oculto=d>alvo.alcance||proj.z<0||proj.z>=1||px<20||px>largura-20||py<26||py>altura-28;
            alvo.botao.hidden=oculto;
            if(!oculto)alvo.botao.style.transform=`translate(${Math.round(px)}px,${Math.round(py)}px) translate(-50%,-100%)`;
        }
    }
    function disponivel(){return !destruido&&!perdido&&ativoNaTela&&!document.hidden&&!container.hidden&&container.getClientRects().length>0;}
    function pintar(agora){
        quadro=0;if(!disponivel())return;
        const ambiente=!pausa&&!conversaAberta&&!semMovimento.matches&&!document.querySelector("dialog[open]");
        if(forcar || (ambiente&&agora-ultimoFrame>=75)){
            if(ambiente){tempo+=Math.min(.12,(agora-ultimoFrame)/1000);ambientar(tempo);
                for(const m of moradores)m.ator.repousar?.(tempo+m.indice*2);}
            ultimoFrame=agora;forcar=false;enquadrar();renderer.render(cena,camera);
        }
        if(ambiente)quadro=requestAnimationFrame(pintar);
    }
    function atualizar(){forcar=true;if(!quadro&&disponivel())quadro=requestAnimationFrame(pintar);}
    const resolucao=resolucaoDaCena(renderer,atualizar);
    function redimensionar(){
        const r=container.getBoundingClientRect();if(r.width<2||r.height<2)return;
        largura=r.width;altura=r.height;camera.aspect=largura/altura;camera.updateProjectionMatrix();
        resolucao.ajustar(largura,altura);atualizar();
    }
    function girar(a){if(!pausa&&!conversaAberta){yaw+=a;atualizar();}}
    canvas.addEventListener("pointerdown",e=>{
        if(origem||pausa||conversaAberta||e.button!==0)return;
        const r=canvas.getBoundingClientRect();if(e.pointerType!=="mouse"&&e.clientX<r.left+r.width*.52)return;
        e.stopPropagation();e.preventDefault();origem={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
        canvas.classList.add("girando");
    });
    canvas.addEventListener("pointermove",e=>{
        if(origem?.id!==e.pointerId)return;
        e.stopPropagation();yaw-=(e.clientX-origem.x)*.008;inclinacao=limitar(inclinacao+(e.clientY-origem.y)*.003,-.64,.82);
        origem.x=e.clientX;origem.y=e.clientY;atualizar();
    });
    canvas.addEventListener("lostpointercapture",()=>{origem=null;canvas.classList.remove("girando");});
    function teclas(e){
        if(!disponivel()||pausa||conversaAberta||document.querySelector("dialog[open]")||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.("input,textarea,select,[contenteditable=true]"))return;
        if(e.code==="KeyQ"||e.code==="KeyR"){e.preventDefault();girar((e.code==="KeyQ"?-1:1)*.16);}
    }
    function contextoPerdido(e){e.preventDefault();if(destruido)return;perdido=true;container.dispatchEvent(new CustomEvent("mundoperdido"));}
    canvas.addEventListener("webglcontextlost",contextoPerdido);
    window.addEventListener("keydown",teclas);
    const observer=new ResizeObserver(redimensionar);observer.observe(container);
    const visivel=new IntersectionObserver(([e])=>{ativoNaTela=e.isIntersecting;if(ativoNaTela)atualizar();});visivel.observe(container);
    const paineis=new MutationObserver(atualizar);paineis.observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
    document.addEventListener("visibilitychange",atualizar);
    redimensionar();
    guia=criarCaminhada({rota,indices,porta,etapa,posicaoLivre,onChegar,onSemRota,livre,
        onPerto:p=>{pertoTrilha=p;informarPerto(true);},celula:.22,velocidade:2.05,raioEtapa:.70,raioPorta:.32,
        orientar:(x,y)=>[x*Math.cos(yaw)+y*Math.sin(yaw),-x*Math.sin(yaw)+y*Math.cos(yaw)],
        aoMarcar:i=>{alvos.slice(0,indices.length).forEach((t,j)=>{if(j===i)t.botao.setAttribute("aria-current","step");else t.botao.removeAttribute("aria-current");});},
        aoMover:(p,angulo,andando,delta,salto=0)=>{
            fase+=delta*14;visitante.grupo.position.set(p.x,alturaDoPiso(p.x,p.y),p.y);
            if(primeiroPasso){visitante.grupo.rotation.y=yaw+Math.PI;primeiroPasso=false;}
            else if(andando)visitante.grupo.rotation.y=angulo;
            visitante.animar(fase,andando,salto);informarPerto();atualizar();
        }});
    return {...guia,materialDoPiso:(x,z)=>piso(x,z,true)??"terra",
        interagirMorador:()=>conversar(),conversarNaParada:i=>conversar(i,1.65),personalizar(a){visitante.personalizar(a);atualizar();},
        suspender(){pausa=true;guia.suspender();atualizar();},retomar(){pausa=false;if(!conversaAberta)guia.retomar();atualizar();},
        destruir(){
            if(destruido)return;destruido=true;guia.destruir();cancelAnimationFrame(quadro);
            window.removeEventListener("keydown",teclas);document.removeEventListener("visibilitychange",atualizar);
            canvas.removeEventListener("webglcontextlost",contextoPerdido);observer.disconnect();resolucao.destruir();visivel.disconnect();paineis.disconnect();
            if(dialogo.open)dialogo.close();raiz.remove();sol.shadow.dispose();liberarCena(cena);renderer.dispose();renderer.forceContextLoss();
        }
    };
}
