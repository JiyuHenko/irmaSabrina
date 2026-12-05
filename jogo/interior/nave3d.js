import {resolucaoDaCena} from "../resolucao.js?v=ea98ae4d44f2";
import {Color,DirectionalLight,Fog,HemisphereLight,PerspectiveCamera,PointLight,Scene,SRGBColorSpace,Vector3,WebGLRenderer} from "../vendor/three-0.187.0.js?v=ea98ae4d44f2";
import {peregrino,liberarCena} from "../peregrino.js?v=ea98ae4d44f2";
import {construirCatedral,escala,mundoX,mundoZ} from "./arquitetura.js?v=ea98ae4d44f2";
import {construirGaleria} from "./galeria.js?v=ea98ae4d44f2";
import {expositores,locais,porta,transitavel} from "./geometria.js?v=ea98ae4d44f2";

function dentroDoQuadro(pontos,x,y){
    let sinal=0;
    for(let i=0;i<4;i++){
        const a=pontos[i],b=pontos[(i+1)%4],det=(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);
        if(!det)continue;
        if(sinal && Math.sign(det)!==sinal)return false;
        sinal=Math.sign(det);
    }
    return !!sinal;
}

export function criarNave3D(vista,{aparencia,carregarFichas,aoQuadro,aoFalhar,aoCamera,ocupado}){
    const canvas=document.createElement("canvas");
    canvas.className="ci-canvas";canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label","Nave tridimensional da catedral com uma galeria de fotografias. Arraste para olhar ao redor.");
    const renderer=new WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power"});
    renderer.outputColorSpace=SRGBColorSpace;
    const cena=new Scene();cena.background=new Color("#403b38");cena.fog=new Fog("#a29a90",30,115);
    const camera=new PerspectiveCamera(67,1,.065,105);
    cena.add(new HemisphereLight("#f3ece2","#a8a399",1.14));
    const poente=new DirectionalLight("#f3d9ae",1.22);poente.position.set(12,9,7);cena.add(poente);
    const luar=new DirectionalLight("#b0c0d6",.72);luar.position.set(13,8,-19);cena.add(luar);
    const capela=new PointLight("#ffdfa3",28,12,1.55);capela.position.set(1.15,4.15,mundoZ(136));cena.add(capela);
    const candeia=new PointLight("#ffdab8",6.3,8,1.9);cena.add(candeia);
    const avatar=peregrino();avatar.personalizar(aparencia);cena.add(avatar.grupo);
    let removida=false,ativa=true,suspensa=false,largura=1,altura=1,yaw=0,inclinacao=.06;
    let ultimoP=null,ultimoRumo=Math.PI,ultimaFase=0,ultimoPulo=0,andando=false;
    let gesto=null;
    const limparEstrutura=construirCatedral(cena,renderizar);
    const galeria=construirGaleria(cena,carregarFichas,renderizar);
    vista.prepend(canvas);

    const resolucao=resolucaoDaCena(renderer,renderizar);
    function renderizar(){
        if(!removida&&ativa&&ultimoP&&largura>1&&altura>1)renderer.render(cena,camera);
    }
    function atualizarCamera(){
        if(!ultimoP)return;
        const x=mundoX(ultimoP.x),z=mundoZ(ultimoP.y),s=Math.sin(yaw),c=Math.cos(yaw);
        const maximo=largura/altura<.87?3.7:3.45;
        let d=.24;
        // A câmera encurta o braço junto a um muro. No vestíbulo existe espaço
        // para olhar para a nave mesmo estando sobre o limiar da porta oeste.
        for(let passo=.30;passo<=maximo;passo+=.13){
            const px=ultimoP.x+s*passo/escala,py=ultimoP.y+c*passo/escala;
            const vestibulo=py>508 && py<546 && px>143 && px<240;
            if(!vestibulo&&!transitavel(px,py))break;
            d=passo;
        }
        camera.position.set(x+s*d,1.95+d*.16+inclinacao*2.7,z+c*d);
        camera.lookAt(x-s*4.1,2.08-inclinacao*2.7,z-c*4.1);
        camera.updateMatrixWorld();
        avatar.grupo.visible=d>.7;
        candeia.position.set(x+1.3,3.5,z-.45);
    }
    function mostrar(p,rumo,fase,movendo,pulo){
        ultimoP=p;ultimoRumo=rumo;ultimaFase=fase;andando=movendo;ultimoPulo=pulo;
        if(!ativa||removida)return;
        avatar.grupo.position.set(mundoX(p.x),.035,mundoZ(p.y));avatar.grupo.rotation.y=rumo;
        avatar.animar(fase,movendo,pulo);
        atualizarCamera();renderizar();
    }
    function redimensionar(w,h){
        largura=w;altura=h;resolucao.ajustar(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
        atualizarCamera();renderizar();
    }
    function girar(delta,vertical=0){
        if(suspensa||ocupado()||!ativa)return;
        yaw+=delta;inclinacao=Math.max(-.39,Math.min(.45,inclinacao+vertical));
        atualizarCamera();renderizar();aoCamera();
    }
    function movimento(dx,dy){
        const c=Math.cos(yaw),s=Math.sin(yaw);
        return {x:c*dx+s*dy,y:-s*dx+c*dy};
    }
    function olharExpositor(i){
        if(!ultimoP||!expositores[i])return;
        const alvo=locais[i].olhar ?? expositores[i];
        yaw=Math.atan2(ultimoP.x-alvo.x,ultimoP.y-alvo.y);
        inclinacao=locais[i].olhar ? -.22 : .32;
        atualizarCamera();renderizar();aoCamera();
    }
    function projetarPino(i){
        if(!ultimoP||!ativa)return null;
        const saida=i===locais.length,l=saida?porta:expositores[i];
        const dist=Math.hypot(ultimoP.x-l.x,ultimoP.y-l.y)*escala;
        if(dist>8.6||(saida&&dist<2.0))return null;
        const v=new Vector3(mundoX(l.x),saida?.8:2.13,mundoZ(l.y)).project(camera);
        if(v.z<=-1||v.z>=1||Math.abs(v.x)>.91||Math.abs(v.y)>.88)return null;
        return {x:(v.x+1)*largura/2,y:(1-v.y)*altura/2};
    }
    function alvoNaTela(x,y){
        let alvo=null,menor=Infinity;
        for(let i=0;i<locais.length;i++){
            const l=expositores[i],dist=Math.hypot(ultimoP.x-l.x,ultimoP.y-l.y)*escala;
            if(dist>10||dist>=menor)continue;
            const p=galeria.projetar(i,camera,largura,altura);
            if(p&&dentroDoQuadro(p,x,y)){menor=dist;alvo=i;}
        }
        return alvo;
    }
    function pressionar(e){
        if(!ativa||suspensa||ocupado()||e.button!==0||gesto||!ultimoP)return;
        const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,alvo=alvoNaTela(x,y);
        if(e.pointerType!=="mouse"&&x<r.width*.51&&alvo===null)return;
        e.stopPropagation(); e.preventDefault();canvas.setPointerCapture(e.pointerId);
        gesto={id:e.pointerId,x:e.clientX,y:e.clientY,origemX:e.clientX,origemY:e.clientY,arrastou:false,alvo};
    }
    function arrastar(e){
        if(e.pointerId!==gesto?.id)return;
        if(Math.hypot(e.clientX-gesto.origemX,e.clientY-gesto.origemY)>5)gesto.arrastou=true;
        if(gesto.arrastou)girar(-(e.clientX-gesto.x)*.007,-(e.clientY-gesto.y)*.0025);
        gesto.x=e.clientX;gesto.y=e.clientY;e.stopPropagation();
    }
    function soltar(e){
        if(e.pointerId!==gesto?.id)return;
        const anterior=gesto;gesto=null;
        if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
        e.stopPropagation();
        if(e.type==="pointerup"&&!anterior.arrastou&&anterior.alvo!==null&&!suspensa&&!ocupado())aoQuadro(anterior.alvo);
    }
    function teclado(e){
        if(!ativa||suspensa||ocupado()||e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.("input,select,textarea,dialog"))return;
        if(e.code==="KeyQ"||e.code==="KeyR"){
            e.preventDefault();girar(e.code==="KeyQ"?-.17:.17);
        }
    }
    function perdeuContexto(e){e.preventDefault();if(!removida)aoFalhar();}
    canvas.addEventListener("pointerdown",pressionar);canvas.addEventListener("pointermove",arrastar);
    for(const tipo of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(tipo,soltar);
    canvas.addEventListener("webglcontextlost",perdeuContexto);window.addEventListener("keydown",teclado);
    return {mostrar,redimensionar,movimento,projetarPino,olharExpositor,
        personalizar(a){avatar.personalizar(a);renderizar();},
        carregarFotos(){galeria.carregar();},
        suspender(valor){suspensa=valor;if(valor)gesto=null;},
        exibir(valor){
            ativa=valor;canvas.hidden=!valor;
            if(valor&&ultimoP){mostrar(ultimoP,ultimoRumo,ultimaFase,andando,ultimoPulo);galeria.carregar();}
        },
        destruir(){
            removida=true;gesto=null;window.removeEventListener("keydown",teclado);
            canvas.removeEventListener("webglcontextlost",perdeuContexto);
            galeria.destruir();limparEstrutura();liberarCena(avatar.grupo);cena.clear();
            resolucao.destruir();renderer.dispose();renderer.forceContextLoss();canvas.remove();
        }
    };
}
