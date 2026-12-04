import { Scene, HemisphereLight, DirectionalLight, PerspectiveCamera, WebGLRenderer, Mesh, CylinderGeometry, MeshStandardMaterial, SRGBColorSpace } from "./vendor/three-0.187.0.js?v=79501fc024a2";
import { peregrino, liberarCena } from "./peregrino.js?v=79501fc024a2";

export function criarRetrato(host,aparencia) {
    const canvas=document.createElement("canvas");
    const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=SRGBColorSpace;
    renderer.setClearColor(0,0);
    const cena=new Scene(), pessoa=peregrino(), camera=new PerspectiveCamera(34,1,.02,15);
    cena.add(pessoa.grupo,new HemisphereLight(0xffefdc,0xb6a1be,2.0));
    const principal=new DirectionalLight(0xffd99d,2.6);principal.position.set(-2,3,4);cena.add(principal);
    const recorte=new DirectionalLight(0xaccbf1,2.2);recorte.position.set(2,2,-2);cena.add(recorte);
    const base=new Mesh(new CylinderGeometry(.52,.55,.065,40),new MeshStandardMaterial({color:0x6b6270,roughness:.92}));
    base.position.y=-.032;cena.add(base);pessoa.personalizar(aparencia);
    let angulo=.32,origem=null,ativa=true;
    canvas.setAttribute("aria-label","Viajante em três dimensões. Arraste ou use as setas para girar.");canvas.tabIndex=0;
    canvas.style.cssText="position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;cursor:grab";
    host.classList.add("retrato-em-3d");
    const antiga=host.style.minHeight,posicao=host.style.position;
    if(getComputedStyle(host).position==="static")host.style.position="relative";
    host.style.minHeight="clamp(160px, 29vh, 258px)";
    host.replaceChildren(canvas);
    function pintar(){
        if(!ativa)return;
        pessoa.grupo.rotation.y=angulo;
        renderer.render(cena,camera);
    }
    function ajustar(){
        const w=host.clientWidth,h=host.clientHeight;
        if(w<=1||h<=1)return;
        camera.aspect=w/h;
        const distancia=Math.max(2.76,1.75/camera.aspect);
        camera.position.set(0,1.16,distancia);camera.lookAt(0,.73,0);camera.updateProjectionMatrix();
        renderer.setSize(w,h,false);pintar();
    }
    const ro=new ResizeObserver(ajustar);ro.observe(host);
    canvas.addEventListener("pointerdown",e=>{origem={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener("pointermove",e=>{if(origem?.id===e.pointerId){angulo+=(e.clientX-origem.x)*.018;origem.x=e.clientX;pintar();}});
    canvas.addEventListener("lostpointercapture",()=>{origem=null;});
    canvas.addEventListener("keydown",e=>{
        if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();angulo+=e.key==="ArrowLeft"?-.27:.27;pintar();}
    });
    ajustar();
    return {personalizar(a){pessoa.personalizar(a);pintar();},destruir(){
        if(!ativa)return;ativa=false;ro.disconnect();canvas.remove();host.classList.remove("retrato-em-3d");host.style.minHeight=antiga;host.style.position=posicao;
        liberarCena(cena);renderer.dispose();renderer.forceContextLoss();
    }};
}
