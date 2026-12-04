import {
    Scene, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight,
    OrthographicCamera, WebGLRenderer, Vector3, CylinderGeometry, SphereGeometry,
    BoxGeometry, IcosahedronGeometry, GLTFLoader, SRGBColorSpace,
    Sprite, SpriteMaterial, CanvasTexture, AdditiveBlending
} from "./vendor/three-0.187.0.js";
import { etapas } from "./etapas.js";
import { criarCaminhada, limitesSolidos } from "./caminhada.js";
import { bosque3D, vilas3D } from "./obstaculos.js";

const modelos = new URL("./modelos/", import.meta.url);
const niveisZoom = [1, 1.6, 2.4, 3.2];
const tons = { capa: "#a94f37", pele: "#ae754d" };
const corValida = (cor, padrao) => /^#[0-9a-f]{6}$/i.test(cor) ? cor : padrao;
const porta = {x:7.65,y:-2.42};
const rio = z => -1.6+.14*z+.62*Math.sin(.67*z);
const morros = [[-8,-4.9,3.7,2.2,1.12],[7,-4.7,4.2,2.8,1.47],[1,-6,2,2,1.15],[-9,4,2.8,2,.35],[7.7,3.6,3,2,.6]];
// Mesma superfície e ponte do gerador Blender em modelos/fontes/modelar.py.
function relevo(x,z){
    let base=.49+.09*Math.cos(.97*x+.35*z)+.055*Math.sin(1.5*z+.33*x);
    for(const [cx,cz,rx,rz,h] of morros)base+=h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
    const t=Math.max(0,Math.min(1,(Math.abs(x-rio(z))-.52)/.6));
    return .06+(base-.06)*t;
}
const pisoCatedral=relevo(7.65,-4.2)-.09;
function alturaDoPiso(x,z){
    const d=Math.abs(x-rio(z));
    if(z>=1.53&&z<=2.30&&d<1.28)return .66+.14*(1-(d/1.28)**2);
    const solo=relevo(x,z)+.06;
    if(Math.abs(x-porta.x)<.79&&z<=-1.96&&z>=-2.48){
        const degrau=Math.max(1,Math.min(6,Math.floor((-2.00-z)/.12)+1));
        // O adro inclinado liga a cota do terreno à escadaria do modelo.
        const t=Math.max(0,Math.min(1,(-1.96-z)/.31));
        return solo+(Math.max(solo,pisoCatedral-.05+degrau*.06+.018)-solo)*t;
    }
    return solo;
}
function terrenoLivre(){
    const solidos=limitesSolidos(1);
    for(const [x,z] of bosque3D)solidos.retangulo(x,z,.16,.16);
    for(const [x,z] of vilas3D)solidos.retangulo(x,z,.41,.42);
    solidos.retangulo(-8.09,1.15,.46,.51);
    solidos.retangulo(7.65,-4.42,2.09,1.95); // Fachada e corpo da catedral; o adro fica livre.
    solidos.retangulo(4.57,.30,.40,.40);
    solidos.retangulo(1.75,2.62,.38,.25);
    solidos.retangulo(-5.27,-2.93,.38,.25);
    return (x,z)=>{
        if(z< -7.23||z>7.23||solidos.bloqueado(x,z))return false;
        const metade=11.8*Math.sqrt(Math.max(.06,1-(z/7.8)**2));
        if(x< -metade+.32*Math.sin(z*1.4)+.3||x>metade+.38*Math.cos(z*1.14)-.3)return false;
        return Math.abs(x-rio(z))>.91 || (z>=1.63&&z<=2.21);
    };
}

function carregarEstilo() {
    if (document.querySelector("link[data-estilo-diorama]")) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("mundo.css", modelos).href;
    link.dataset.estiloDiorama = "";
    document.head.append(link);
}

function peregrino() {
    const grupo = new Group(), corpo = new Group();
    grupo.add(corpo);
    const tinta = color => new MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    const capa = tinta(tons.capa), pele = tinta(tons.pele), couro = tinta("#624530");
    const bege = tinta("#dfb274"), cabelo = tinta("#4c382b"), bota = tinta("#493f35");
    const branco = tinta("#fae4ae");
    const cilindro = (topo, base, h, lados=10) => new CylinderGeometry(topo, base, h, lados);
    const adicionar = (pai, geo, mat, x, y, z) => {
        const obj = new Mesh(geo, mat);
        obj.position.set(x,y,z); pai.add(obj); return obj;
    };
    const pernas = [-1,1].map(lado => {
        const perna = new Group(); perna.position.set(lado*.126,.42,0); corpo.add(perna);
        adicionar(perna, cilindro(.10,.088,.24), couro,0,-.105,0);
        adicionar(perna, new BoxGeometry(.17,.145,.27), bota,0,-.28,.028);
        return perna;
    });
    adicionar(corpo, cilindro(.17,.31,.53,10), capa,0,.64,0);
    adicionar(corpo, cilindro(.21,.34,.19,10), capa,0,.84,0);
    const cabeca = adicionar(corpo, new SphereGeometry(.225,12,9),pele,0,1.07,0);
    cabeca.scale.set(.93,1.08,.90);
    adicionar(corpo,new BoxGeometry(.072,.065,.085),pele,0,1.06,.196);
    for (const x of [-.082,.082]) adicionar(corpo,new SphereGeometry(.023,6,5),cabelo,x,1.12,.168);
    adicionar(corpo, new IcosahedronGeometry(.21,1), cabelo,0,1.19,-.036).scale.set(.97,.73,.91);
    const chapeu=new Group(), capuz=new Group();corpo.add(chapeu,capuz);
    adicionar(chapeu,cilindro(.35,.34,.053,12),bege,0,1.28,-.007).rotation.z=-.065;
    adicionar(chapeu,cilindro(.132,.235,.195),bege,0,1.39,-.03);
    adicionar(chapeu,cilindro(.207,.227,.048),couro,0,1.325,-.029);
    adicionar(capuz,new IcosahedronGeometry(.285,1),capa,0,1.18,-.095).scale.set(.95,1.12,.78);
    adicionar(corpo,cilindro(.044,.044,.98,7),couro,-.335,.54,.11).rotation.x=-.10;
    adicionar(corpo,new SphereGeometry(.072,7,6),pele,-.32,.77,.087);
    adicionar(corpo,new BoxGeometry(.24,.24,.13),couro,.17,.49,.207).rotation.z=-.15;
    adicionar(corpo,new BoxGeometry(.073,.57,.04),bege,.035,.70,.223).rotation.z=.40;
    const concha=adicionar(corpo,new SphereGeometry(.076,7,5),branco,-.10,.84,.247);
    concha.scale.set(1,.84,.32);
    const sombra=adicionar(grupo,cilindro(.31,.31,.012,18),new MeshBasicMaterial({
        color:"#3d4731",transparent:true,opacity:.33,depthWrite:false
    }),0,.015,0);sombra.scale.z=.76;
    grupo.scale.setScalar(1.12);
    return {grupo, personalizar(a={}) {
        capa.color.set(corValida(a.capa,tons.capa)); pele.color.set(corValida(a.pele,tons.pele));
        capuz.visible=a.chapeu==="capuz";chapeu.visible=!capuz.visible && a.chapeu!=="livre";
    }, animar(fase, ativo, salto) {
        const passada=ativo ? Math.sin(fase)*.53 : 0;
        pernas[0].rotation.x=passada-.28*salto;
        pernas[1].rotation.x=-passada-.16*salto;
        corpo.position.y=(ativo?Math.abs(Math.sin(fase))*.055:0)+.73*salto;
        sombra.scale.set(1-.30*salto,1,.76*(1-.30*salto));
    }};
}

function liberar(cena) {
    const geometrias = new Set(), materiais = new Set();
    cena.traverse(obj => {
        if (obj.geometry) geometrias.add(obj.geometry);
        for (const mat of (Array.isArray(obj.material) ? obj.material : [obj.material])) {
            if (mat) materiais.add(mat);
        }
    });
    geometrias.forEach(g=>g.dispose()); materiais.forEach(m=>{m.map?.dispose();m.dispose();});
}

function acenderLanternas(cena, balizas) {
    const pigmento=document.createElement("canvas");
    pigmento.width=pigmento.height=64;
    const ctx=pigmento.getContext("2d"), brilho=ctx.createRadialGradient(32,32,0,32,32,32);
    brilho.addColorStop(0,"rgba(255,214,143,.82)");
    brilho.addColorStop(.14,"rgba(255,183,98,.47)");
    brilho.addColorStop(.44,"rgba(245,161,74,.18)");
    brilho.addColorStop(1,"rgba(236,153,70,0)");
    ctx.fillStyle=brilho;ctx.fillRect(0,0,64,64);
    const material=new SpriteMaterial({map:new CanvasTexture(pigmento),blending:AdditiveBlending,depthWrite:false});
    for(const ponto of balizas){
        const luz=new Sprite(material);
        luz.position.copy(ponto).add(new Vector3(-.48,.81,.38));luz.scale.set(1.12,1.12,1);cena.add(luz);
    }
}

export async function criarMundo(container, {etapa=0, aparencia={}, onSelecionar=()=>{}, onChegar=()=>{},
    onPerto=()=>{},onRumoPorta=()=>{},onSemRota,posicaoLivre}={}) {
    const canvas=document.createElement("canvas");
    const opcoes={alpha:true,antialias:true,powerPreference:"low-power"};
    let contexto;
    try { contexto=canvas.getContext("webgl2",opcoes); } catch { /* Usa-se a versão vetorial. */ }
    if (!contexto) throw new Error("WebGL 2 indisponível");
    const renderer=new WebGLRenderer({canvas,context:contexto,...opcoes});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
    renderer.setClearColor(0x000000,0);renderer.outputColorSpace=SRGBColorSpace;
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;
    let mapa,trilha;
    try {
        [mapa,trilha]=await Promise.all([
            new GLTFLoader().loadAsync(new URL("compostela.glb",modelos).href),
            fetch(new URL("trilha.json",modelos)).then(r=>{
                if(!r.ok) throw new Error("Trilha indisponível");
                return r.json();
            })
        ]);
    } catch (erro) {renderer.dispose();renderer.forceContextLoss();throw erro;}
    carregarEstilo();
    const cena=new Scene(), camera=new OrthographicCamera(-15,15,10,-10,.1,120);
    const visitante=peregrino();visitante.personalizar(aparencia);cena.add(mapa.scene,visitante.grupo);
    mapa.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=true;}});
    const ceu=new HemisphereLight(0xc2c6f7,0x978093,1.58);cena.add(ceu);
    const sol=new DirectionalLight(0xf4d9c7,1.52);sol.position.set(-8,15,9);sol.castShadow=true;
    Object.assign(sol.shadow.camera,{left:-15,right:15,top:13,bottom:-13,near:1,far:55});
    sol.shadow.mapSize.set(1024,1024); sol.shadow.bias=-.0003;sol.shadow.normalBias=.022;
    cena.add(sol,sol.target);renderer.shadowMap.needsUpdate=true;
    camera.position.set(4.7,20.5,28);camera.lookAt(0,1,0);camera.updateMatrixWorld();

    const raiz=document.createElement("div");
    raiz.className="mundo-diorama";
    canvas.setAttribute("aria-hidden","true");
    const cartelas=document.createElement("div");cartelas.className="mundo-cartelas";
    raiz.append(canvas,cartelas);container.append(raiz);
    const pontos=trilha.pontos.map(p=>new Vector3(...p));
    acenderLanternas(cena, trilha.paradas.map(i=>pontos[i]));
    const rota=pontos.map(p=>({x:p.x,y:p.z}));
    rota.push(porta);
    const indices=trilha.paradas.slice();indices[5]-=7; // O último marco precede o umbral.
    let guia, quadro=0, largura=1, altura=1, perdido=false, destruido=false, fase=0;
    let nivelZoom=0, zoom=1, transicaoZoom=null;
    const movimentoReduzido=matchMedia("(prefers-reduced-motion: reduce)");
    const botoes=indices.map((n,i)=>{
        const b=document.createElement("button");b.type="button";b.className="mundo-parada";
        b.setAttribute("aria-label",`Ir à etapa ${i+1}: ${etapas[i].nome}`); b.title=etapas[i].nome;
        const s=document.createElement("span");s.textContent=String(i+1);b.append(s);
        b.addEventListener("click",()=>onSelecionar(i));cartelas.append(b);
        const p=pontos[n].clone().add(new Vector3(.48,.18,.38));
        return {botao:b,ponto:p};
    });
    const botaoPorta=document.createElement("button");
    botaoPorta.type="button";botaoPorta.className="mundo-porta";
    botaoPorta.setAttribute("aria-label","Caminhar até a porta da catedral");botaoPorta.title="Porta da catedral";
    const iconePorta=document.createElement("span");iconePorta.setAttribute("aria-hidden","true");
    botaoPorta.append(iconePorta);cartelas.append(botaoPorta);
    botaoPorta.addEventListener("click",()=>{onRumoPorta();guia.irPorta();});
    const alvosVisuais=[...botoes,{botao:botaoPorta,ponto:new Vector3(porta.x,alturaDoPiso(porta.x,porta.y)+1.20,porta.y)}];
    const controles=document.createElement("div");
    controles.className="mundo-camera";
    controles.setAttribute("role","group");
    controles.setAttribute("aria-label","Câmera do mapa 3D");
    function controle(rotulo, simbolo, acao){
        const botao=document.createElement("button");
        botao.type="button";botao.title=rotulo;botao.setAttribute("aria-label",rotulo);
        botao.textContent=simbolo;botao.addEventListener("click",acao);
        controles.append(botao);
        return botao;
    }
    const menos=controle("Afastar câmera","−",()=>definirZoom(nivelZoom-1));
    const mais=controle("Aproximar do peregrino","+",()=>definirZoom(nivelZoom+1));
    const geral=controle("Reenquadrar o percurso inteiro","⛶",()=>definirZoom(0));
    const escala=document.createElement("span");
    escala.className="mundo-escala";escala.setAttribute("aria-live","polite");escala.setAttribute("aria-atomic","true");
    controles.append(escala);raiz.append(controles);
    function informarZoom(){
        const fator=niveisZoom[nivelZoom].toLocaleString("pt-BR");
        escala.textContent=fator+"×";
        escala.setAttribute("aria-label","Ampliação de "+fator+" vezes");
        menos.setAttribute("aria-disabled",String(nivelZoom===0));
        mais.setAttribute("aria-disabled",String(nivelZoom===niveisZoom.length-1));
        geral.setAttribute("aria-disabled",String(nivelZoom===0));
    }
    const vista={x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity}, temp=new Vector3();
    mapa.scene.updateMatrixWorld(true);
    mapa.scene.traverse(obj=>{
        const atributo=obj.geometry?.getAttribute("position");if(!atributo)return;
        for(let i=0;i<atributo.count;i++){
            temp.fromBufferAttribute(atributo,i).applyMatrix4(obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
            vista.x0=Math.min(vista.x0,temp.x);vista.x1=Math.max(vista.x1,temp.x);
            vista.y0=Math.min(vista.y0,temp.y);vista.y1=Math.max(vista.y1,temp.y);
        }
    });
    function desenhar(){if(!destruido&&!perdido)renderer.render(cena,camera);}
    function enquadrar(){
        const aspecto=largura/altura;
        const alturaGeral=Math.max((vista.y1-vista.y0)*1.10,(vista.x1-vista.x0)*1.055/aspecto);
        const alturaVisivel=alturaGeral/zoom, larguraVisivel=alturaVisivel*aspecto;
        const centroX=(vista.x0+vista.x1)/2, centroY=(vista.y0+vista.y1)/2;
        // Desliza da vista geral para o viajante sem mostrar espaço além das bordas.
        const foco=temp.copy(visitante.grupo.position);
        foco.y+=visitante.grupo.scale.y;
        foco.applyMatrix4(camera.matrixWorldInverse);
        const margemX=(alturaGeral*aspecto-larguraVisivel)/2, margemY=(alturaGeral-alturaVisivel)/2;
        const aproximacao=Math.min(1,(zoom-1)/.6);
        const x=centroX+Math.max(-margemX,Math.min(margemX,(foco.x-centroX)*aproximacao));
        const y=centroY+Math.max(-margemY,Math.min(margemY,(foco.y-centroY)*aproximacao));
        camera.left=x-larguraVisivel/2;camera.right=x+larguraVisivel/2;
        camera.top=y+alturaVisivel/2;camera.bottom=y-alturaVisivel/2;
        camera.updateProjectionMatrix();
        alvosVisuais.forEach(({botao,ponto})=>{
            const p=temp.copy(ponto).project(camera);
            const px=(p.x+1)*largura/2, py=(1-p.y)*altura/2;
            botao.hidden=px<8||px>largura-8||py<8||py>altura-8;
            botao.style.transform=`translate(${px}px,${py}px) translate(-50%,-50%)`;
        });
    }
    function redimensionar(){
        const rect=container.getBoundingClientRect();
        largura=Math.max(1,Math.round(rect.width));altura=Math.max(1,Math.round(rect.height));
        visitante.grupo.scale.setScalar(largura<480?1.33:1.12);
        renderer.setSize(largura,altura,false);
        enquadrar();desenhar();guia?.informarPerto();
    }
    function agendar(){
        if(!quadro&&!destruido&&!perdido){
            quadro=requestAnimationFrame(avancar);
        }
    }
    function definirZoom(novoNivel){
        if(destruido||perdido||novoNivel<0||novoNivel>=niveisZoom.length||novoNivel===nivelZoom)return;
        nivelZoom=novoNivel;informarZoom();
        if(movimentoReduzido.matches){
            transicaoZoom=null;zoom=niveisZoom[novoNivel];enquadrar();desenhar();
        }else{
            transicaoZoom={inicio:performance.now(),de:zoom,para:niveisZoom[novoNivel]};
            agendar();
        }
    }
    function avancar(tempo){
        quadro=0;
        if(destruido||perdido)return;
        const ajustando=transicaoZoom!==null;
        if(ajustando){
            const t=movimentoReduzido.matches?1:Math.min(1,(tempo-transicaoZoom.inicio)/250);
            zoom=transicaoZoom.de+(transicaoZoom.para-transicaoZoom.de)*(1-Math.pow(1-t,3));
            if(t===1){zoom=transicaoZoom.para;transicaoZoom=null;}
        }
        if(zoom>1||ajustando)enquadrar();
        desenhar();
        if(transicaoZoom)quadro=requestAnimationFrame(avancar);
    }
    function contextoPerdido(event){
        event.preventDefault();if(destruido||perdido)return;
        perdido=true;cancelAnimationFrame(quadro);guia?.parar();
        container.dispatchEvent(new CustomEvent("mundoperdido",{bubbles:true}));
    }
    canvas.addEventListener("webglcontextlost",contextoPerdido);
    const observer=new ResizeObserver(redimensionar);observer.observe(container);
    // Converte o direcional da tela nos eixos horizontais do diorama.
    const raio=Math.hypot(camera.position.x,camera.position.z);
    const leste=camera.position.z/raio,sul=camera.position.x/raio;
    informarZoom();redimensionar();
    guia=criarCaminhada({rota,indices,porta,etapa,posicaoLivre,onPerto,onChegar,onSemRota,livre:terrenoLivre(),
        celula:.22,velocidade:3.1,raioEtapa:.77,raioPorta:.40,
        orientar:(x,y)=>[x*leste+y*sul,-x*sul+y*leste],
        aoMarcar:indice=>{
            botoes.forEach(({botao},i)=>{
                if(i===indice)botao.setAttribute("aria-current","step");else botao.removeAttribute("aria-current");
            });
            if(indice==="porta")botaoPorta.setAttribute("aria-current","location");else botaoPorta.removeAttribute("aria-current");
        },
        aoMover(p,angulo,andando,delta,salto=0){
            fase+=delta*13;
            visitante.grupo.position.set(p.x,alturaDoPiso(p.x,p.y),p.y);
            visitante.grupo.rotation.y=angulo;
            visitante.animar(fase,andando,salto);
            if(zoom>1)enquadrar();
            desenhar();
        }});
    return {...guia,personalizar(a){visitante.personalizar(a);desenhar();},destruir(){
        if(destruido)return;destruido=true;
        guia.destruir();cancelAnimationFrame(quadro);observer.disconnect();canvas.removeEventListener("webglcontextlost",contextoPerdido);
        raiz.remove();liberar(cena);sol.shadow.dispose();renderer.dispose();
        if (!contexto.isContextLost()) renderer.forceContextLoss();
    }};
}
