import { Scene, HemisphereLight, DirectionalLight, PerspectiveCamera, WebGLRenderer, Mesh, CylinderGeometry, MeshStandardMaterial, SRGBColorSpace } from "./vendor/three-0.187.0.js?v=ea98ae4d44f2";
import { peregrino, liberarCena } from "./peregrino.js?v=ea98ae4d44f2";

function estiloDoRetrato(){
    if(document.querySelector("link[data-estilo-retrato]"))return;
    const link=document.createElement("link");link.dataset.estiloRetrato="";link.rel="stylesheet";
    link.href=new URL("./retrato.css?v=ea98ae4d44f2",import.meta.url).href;document.head.append(link);
}
export function criarRetrato(host,aparencia){
    const canvas=document.createElement("canvas");
    const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputColorSpace=SRGBColorSpace;
    renderer.setClearColor(0,0);estiloDoRetrato();
    const cena=new Scene(),pessoa=peregrino(),camera=new PerspectiveCamera(31,1,.015,15);
    cena.add(pessoa.grupo,new HemisphereLight(0xe3e9fa,0x9b8270,1.02));
    const janela=new DirectionalLight(0xffe1b6,2.25);janela.position.set(-2.4,3.0,3.2);cena.add(janela);
    const reflexo=new DirectionalLight(0xb6c7e5,.52);reflexo.position.set(2.7,1.6,2.8);cena.add(reflexo);
    const recorte=new DirectionalLight(0xf7c58e,1.55);recorte.position.set(1.5,2.2,-2.3);cena.add(recorte);
    const base=new Mesh(new CylinderGeometry(.338,.353,.057,48),new MeshStandardMaterial({color:0x514747,roughness:.92}));
    base.position.y=-.030;cena.add(base);pessoa.personalizar(aparencia);
    let angulo=.27,origem=null,ativa=true,aproximada=false,quadro=0,ultimo=0,tempo=0;
    const reduzir=matchMedia("(prefers-reduced-motion: reduce)");
    canvas.setAttribute("aria-label","Viajante em três dimensões. Arraste ou use as setas para girar.");canvas.tabIndex=0;
    const lupa=document.createElement("button");lupa.type="button";lupa.className="retrato-enquadrar";
    lupa.textContent="Ver rosto";lupa.setAttribute("aria-pressed","false");
    const moldura=host.closest(".retrato");
    host.classList.add("retrato-em-3d");moldura?.classList.add("retrato-modelado");host.replaceChildren(canvas,lupa);
    function pintar(){
        if(!ativa)return;
        pessoa.grupo.rotation.y=angulo;pessoa.repousar(tempo);
        renderer.render(cena,camera);
    }
    function passo(t){
        quadro=0;
        if(!ativa||document.hidden||reduzir.matches||!host.getClientRects().length)return;
        if(t-ultimo>=75){tempo+=Math.min(.12,(t-ultimo)/1000);ultimo=t;pintar();}
        quadro=requestAnimationFrame(passo);
    }
    function animacao(){
        cancelAnimationFrame(quadro);quadro=0;ultimo=performance.now();
        if(!document.hidden&&!reduzir.matches)quadro=requestAnimationFrame(passo);
        else pintar();
    }
    function ajustar(){
        const w=host.clientWidth,h=host.clientHeight;
        if(w<=1||h<=1)return;
        camera.aspect=w/h;
        const foco=aproximada?1.164:.682;
        const distancia=Math.max(aproximada ? .91 : 2.75,(aproximada ? .38 : .67)/(.555*camera.aspect));
        camera.position.set(0,foco+distancia*.095,distancia);camera.lookAt(0,foco,0);camera.updateProjectionMatrix();
        renderer.setSize(w,h,false);pintar();animacao();
    }
    const ro=new ResizeObserver(ajustar);ro.observe(host);
    canvas.addEventListener("pointerdown",e=>{if(e.button!==0)return;origem={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener("pointermove",e=>{if(origem?.id===e.pointerId){angulo+=(e.clientX-origem.x)*.016;origem.x=e.clientX;pintar();}});
    canvas.addEventListener("lostpointercapture",()=>{origem=null;});
    canvas.addEventListener("keydown",e=>{
        if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();angulo+=e.key==="ArrowLeft"?-.27:.27;pintar();}
    });
    lupa.addEventListener("click",()=>{
        aproximada=!aproximada;lupa.textContent=aproximada?"Corpo inteiro":"Ver rosto";
        lupa.setAttribute("aria-pressed",String(aproximada));ajustar();
    });
    document.addEventListener("visibilitychange",animacao);reduzir.addEventListener("change",animacao);
    ajustar();
    return {personalizar(a){pessoa.personalizar(a);pintar();},destruir(){
        if(!ativa)return;ativa=false;ro.disconnect();cancelAnimationFrame(quadro);
        document.removeEventListener("visibilitychange",animacao);reduzir.removeEventListener("change",animacao);
        canvas.remove();lupa.remove();host.classList.remove("retrato-em-3d");moldura?.classList.remove("retrato-modelado");
        liberarCena(cena);renderer.dispose();renderer.forceContextLoss();
    }};
}
