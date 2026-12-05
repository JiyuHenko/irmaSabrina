import {resolucaoDaCena} from "./resolucao.js?v=ea98ae4d44f2";
import { DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from "./vendor/three-0.187.0.js?v=ea98ae4d44f2";
import { peregrino } from "./peregrino.js?v=ea98ae4d44f2";
import { travessias, inicioDoSaltoAssistido, ritmoMaximoNaTravessia } from "./travessia.js?v=ea98ae4d44f2";
import { construirCenario } from "./cenarios3d.js?v=ea98ae4d44f2";

const limitar=(n,a,b)=>Math.max(a,Math.min(b,n));
const velocidade=4.25, impulso=5.85, gravidade=13.4, margemPes=.12;

function desenharPercurso(indice) {
    const curvas=[[0,-.75,.62,.28],[0,.7,-.91,.55,.1],[0,-.68,.92,.2,-.72],[0,.81,-.82,.48,-.48],[0,-.93,.4,-.74,.72],[0,.75,-.71,.93,-.81,.18]];
    return travessias[indice].plataformas.map(([inicio,fim,altura],i)=>({
        inicio:inicio*.023,fim:fim*.023,y:-altura*.019,x:curvas[indice][i],largura:i===0||i===travessias[indice].plataformas.length-1?4.65:indice===1?3.35:3.86
    }));
}
function liberar(cena) {
    const geometrias=new Set(),materiais=new Set(),texturas=new Set();
    cena.traverse(obj=>{
        if(obj.isInstancedMesh)obj.dispose();
        if(obj.geometry)geometrias.add(obj.geometry);
        for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
            if(!mat)continue;materiais.add(mat);if(mat.map)texturas.add(mat.map);
        }
    });
    if(cena.background?.isTexture)texturas.add(cena.background);
    for(const tex of texturas)tex.dispose();
    for(const g of geometrias)g.dispose();
    for(const mat of materiais)mat.dispose();
}

export function criarTravessia3D(host, {indice,aparencia,marcoInicial,aoMarco,aoPerto,aoFim,ajudaSalto}) {
    const fase=travessias[indice],pisos=desenharPercurso(indice),meio=Math.floor(pisos.length/2);
    const ultimo=pisos.at(-1),pontoFinal={x:ultimo.x+.36,y:ultimo.y,z:-ultimo.fim+1.17};
    const canvas=document.createElement("canvas");
    canvas.className="tr-palco tr-palco-3d";canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label",fase.nome+" em três dimensões, com vista atrás do viajante");
    const renderer=new WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:"high-performance"});
    renderer.outputColorSpace=SRGBColorSpace;
    const cena=new Scene(),camera=new PerspectiveCamera(56,1,.075,125);
    const cenario=construirCenario(cena,indice,pisos,pontoFinal);
    cena.fog=new Fog(cenario.paleta.fundo,Math.abs(pontoFinal.z)*.72,Math.abs(pontoFinal.z)+39);
    const interno=indice===3||indice===4;
    const luz=new HemisphereLight(interno?"#c8c7df":"#e6e7ec",interno?"#7b6578":"#657173",interno?.95:1.20);
    const sol=new DirectionalLight(cenario.paleta.sol,interno?1.42:1.84);sol.position.set(-9,15,8);
    const recorte=new DirectionalLight(indice===3?"#947ac1":"#a9bed8",interno?.69:.77);recorte.position.set(6,6,-10);
    cena.add(luz,sol,recorte);
    const viajante=peregrino();viajante.personalizar(aparencia);cena.add(viajante.grupo);
    const dica=document.createElement("p");dica.className="tr-aviso";dica.setAttribute("role","status");
    const instrucao=matchMedia("(pointer:coarse)").matches?"Empurre o analógico para a frente. Salte os vãos até o relicário.":"Avance com W ou ↑. Use Espaço para saltar os vãos até o relicário.";
    dica.textContent=marcoInicial?"Bandeira alcançada. Continue até o relicário.":instrucao;
    host.replaceChildren(canvas,dica);

    let salvo=Boolean(marcoInicial),piso=salvo?meio:0;
    let x=pisos[piso].x,z=-pisos[piso].inicio-(salvo?1.22:.75),y=pisos[piso].y;
    let dx=0,dz=0,ritmoManual=1,vy=0,coyote=.12,filaSalto=0,angulo=Math.PI,tempo=0,passada=0;
    let suspensa=false,encerrada=false,perdeu=false,quadro=0,ultimoTempo=performance.now(),ultimaPintura=-1;
    let contato="",ambienteAtivado=false,largura=0,altura=0;
    const reduz=matchMedia("(prefers-reduced-motion: reduce)"),alvoCamera=new Vector3(),olhar=new Vector3();
    let cameraY=y;
    function ajustarCamera(dt,imediato=false){
        const vertical=camera.aspect<.79;
        const k=imediato?1:1-Math.exp(-dt*9);
        const pisoCamera=piso===null?Math.max(-.45,y-.35):y;
        cameraY+=(pisoCamera-cameraY)*(imediato?1:1-Math.exp(-dt*3.7));
        alvoCamera.set(x*.82+.12,cameraY+(vertical?3.32:3.13),z+(vertical?4.30:3.8));
        camera.position.lerp(alvoCamera,k);
        olhar.set(x*.84,cameraY+1.00,z-(vertical?2.35:2.7));camera.lookAt(olhar);
    }
    function renderizar(dt,imediato=false){
        viajante.grupo.position.set(x,y,z);viajante.grupo.rotation.y=angulo;
        viajante.animar(passada,Boolean((dx||dz)&&piso!==null)&&!reduz.matches,0,piso===null&&!reduz.matches);
        cenario.animar(tempo,reduz.matches);ajustarCamera(dt,imediato);renderer.render(cena,camera);
    }
    const resolucao=resolucaoDaCena(renderer,()=>{if(!encerrada&&!perdeu)renderizar(0,true);});
    function tamanho(){
        if(encerrada||perdeu)return;
        const r=host.getBoundingClientRect();
        if(r.width<1||r.height<1)return;
        const w=Math.round(r.width),h=Math.round(r.height);if(w===largura&&h===altura)return;
        largura=w;altura=h;camera.aspect=w/h;camera.fov=w/h<.79?63:56;camera.updateProjectionMatrix();
        resolucao.ajustar(w,h);renderizar(0,true);
    }
    function checarObjetos(){
        let novo="";
        if(piso===pisos.length-1 && Math.hypot(x-pontoFinal.x,z-pontoFinal.z)<1.53)novo="reliquia";
        else if(piso===0&&!ambienteAtivado && Math.hypot(x-cenario.interacao.x,z-cenario.interacao.z)<1.03)novo="ambiente";
        if(novo!==contato){
            contato=novo;
            aoPerto(Boolean(novo),novo==="reliquia"?"Recolher "+fase.objeto.toLowerCase():novo==="ambiente"?cenario.acao:null);
        }
    }
    function renascer(){
        piso=salvo?meio:0;const p=pisos[piso];
        x=p.x;z=-p.inicio-(salvo?1.22:.75);y=p.y;vy=0;coyote=.12;filaSalto=0;angulo=Math.PI;
        dica.textContent=salvo?"De volta à bandeira. Tente o próximo salto.":"De volta à trilha. Pule perto da borda.";
        ajustarCamera(0,true);checarObjetos();
    }
    function mover(dt) {
        const anteriorY=y,anteriorZ=z,atual=piso!==null?pisos[piso]:null;
        const dentroDaLargura=p=>Math.abs(x-p.x)<=p.largura/2+margemPes;
        const sobre=p=>dentroDaLargura(p)&&-z>=p.inicio-margemPes&&-z<=p.fim+margemPes;
        const rapidez=velocidade*ritmoManual;
        if(atual && ajudaSalto?.() && dz<-.15 && piso<pisos.length-1){
            const proxima=pisos[piso+1];
            const partida=ritmoManual===1 ? atual.fim-.30 : inicioDoSaltoAssistido(atual.fim-.30,proxima.inicio,proxima.fim,proxima.y-atual.y,-dz*rapidez,impulso,gravidade);
            if(-z>=partida)filaSalto=.16;
        }
        if(filaSalto>0 && coyote>0){vy=impulso;piso=null;coyote=0;filaSalto=0;}
        x=limitar(x+dx*rapidez*dt,-8,8);
        z=limitar(z+dz*rapidez*dt,-ultimo.fim+.25,-.18);
        if(atual && piso!==null && !sobre(atual)){piso=null;coyote=.12;}
        if(piso===null){
            y+=vy*dt-.5*gravidade*dt*dt;vy-=gravidade*dt;
            if(vy<=0)for(let i=0;i<pisos.length;i++){
                const p=pisos[i];
                if(anteriorY>=p.y-.006&&y<=p.y&&sobre(p)){y=p.y;vy=0;piso=i;break;}
            }
        }
        coyote=piso!==null?.12:Math.max(0,coyote-dt);
        filaSalto=Math.max(0,filaSalto-dt);
        if(dx||dz){
            const face=Math.atan2(dx,dz);
            angulo+=Math.atan2(Math.sin(face-angulo),Math.cos(face-angulo))*(1-Math.exp(-dt*16));
            passada+=dt*12*ritmoManual*Math.min(1,Math.hypot(dx,dz));
        }
        if(piso===meio && !salvo && -z>pisos[meio].inicio+.33){
            salvo=true;aoMarco();dica.textContent="Bandeira alcançada. A travessia continua daqui se você cair.";
        }
        if(y< -3.25)renascer();
        else if(anteriorZ!==z||dx||piso!==null)checarObjetos();
    }
    function rodar(agora){
        quadro=0;if(suspensa||encerrada||perdeu||document.hidden)return;
        const dt=Math.min(.12,Math.max(0,(agora-ultimoTempo)/1000));ultimoTempo=agora;tempo+=dt;
        let resto=dt;while(resto>.000001){const t=Math.min(1/90,resto);mover(t);resto-=t;}
        const ativo=Boolean(dx||dz||piso===null||filaSalto>0);
        if(ativo || agora-ultimaPintura>=(reduz.matches?200:64)){renderizar(dt);ultimaPintura=agora;}
        quadro=requestAnimationFrame(rodar);
    }
    function agendar(){
        if(!quadro&&!encerrada&&!suspensa&&!perdeu&&!document.hidden){
            ultimoTempo=performance.now();quadro=requestAnimationFrame(rodar);
        }
    }
    function direcao(h,v,ritmo=1){
        if(suspensa||encerrada||perdeu)return;
        const n=Math.max(1,Math.hypot(h,v));dx=h/n;dz=v/n;
        ritmoManual=dx||dz ? Math.min(ritmo,ritmoMaximoNaTravessia) : 1;
    }
    function pular(){if(!suspensa&&!encerrada&&!perdeu)filaSalto=.17;}
    function interagir(){
        if(suspensa||encerrada||perdeu)return;
        if(contato==="reliquia"){aoFim(indice);return;}
        if(contato==="ambiente"){ambienteAtivado=true;cenario.ativar();dica.textContent=cenario.resposta;checarObjetos();}
    }
    function suspender(){suspensa=true;dx=dz=filaSalto=0;ritmoManual=1;cancelAnimationFrame(quadro);quadro=0;}
    function retomar(){suspensa=false;agendar();}
    function visibilidade(){if(document.hidden){dx=dz=filaSalto=0;ritmoManual=1;cancelAnimationFrame(quadro);quadro=0;}else agendar();}
    function perda(e){e.preventDefault();perdeu=true;cancelAnimationFrame(quadro);quadro=0;host.dispatchEvent(new CustomEvent("travessia-sem-contexto"));}
    const observador=new ResizeObserver(tamanho);observador.observe(host);
    canvas.addEventListener("webglcontextlost",perda);document.addEventListener("visibilitychange",visibilidade);
    tamanho();checarObjetos();agendar();
    function destruir(){
        if(encerrada)return;encerrada=true;suspender();observador.disconnect();resolucao.destruir();
        canvas.removeEventListener("webglcontextlost",perda);document.removeEventListener("visibilitychange",visibilidade);
        cenario.destruir();liberar(cena);renderer.dispose();renderer.forceContextLoss();canvas.remove();dica.remove();
    }
    return {direcao,pular,interagir,suspender,retomar,destruir,get noChao(){return piso!==null;},obterPosicao:()=>({x,y,z}),
        personalizar(a){viajante.personalizar(a);if(!encerrada&&!perdeu)renderizar(0);}};
}
