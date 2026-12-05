const distancia = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);

// A altura é só visual: a colisão e as portas continuam usando a posição dos pés.
export function criarSalto() {
    let inicio = null, pausa = null;
    return {
        get ativo() { return inicio !== null; },
        iniciar() {
            if (inicio !== null) return false;
            inicio = performance.now();
            return true;
        },
        altura(agora) {
            if (inicio === null) return 0;
            const t = Math.max(0, ((pausa ?? agora)-inicio)/520);
            if (t >= 1) { inicio = null; return 0; }
            return 4*t*(1-t);
        },
        suspender(ultimoQuadro) {
            if (inicio !== null && pausa === null) pausa = Math.max(inicio, ultimoQuadro);
        },
        retomar() {
            if (pausa !== null) { inicio += performance.now()-pausa; pausa = null; }
        },
        pousar() { inicio = pausa = null; }
    };
}

// Cada obstáculo só é consultado no quadrante em que ele toca o terreno.
export function limitesSolidos(tamanho) {
    const celulas = new Map();
    const chave = (x,y) => Math.floor(x/tamanho)+":"+Math.floor(y/tamanho);
    function retangulo(x,y,rx,ry) {
        const item={x,y,rx,ry};
        for(let i=Math.floor((x-rx)/tamanho);i<=Math.floor((x+rx)/tamanho);i++)
            for(let j=Math.floor((y-ry)/tamanho);j<=Math.floor((y+ry)/tamanho);j++){
                const k=i+":"+j;
                if(!celulas.has(k)) celulas.set(k,[]);
                celulas.get(k).push(item);
            }
    }
    return {retangulo, bloqueado(x,y){
        return celulas.get(chave(x,y))?.some(o=>Math.abs(x-o.x)<o.rx&&Math.abs(y-o.y)<o.ry) || false;
    }};
}

// Do terreno livre até a estrada, procura uma passagem por células transitáveis.
// Uma vez na estrada, a viagem assistida percorre a mesma curva que está desenhada.
function aproximar(origem, alvo, livre, celula) {
    const passa=(a,b)=>{
        const n=Math.max(1,Math.ceil(distancia(a,b)/(celula*.42)));
        for(let i=1;i<=n;i++){
            const t=i/n;
            if(!livre(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)) return false;
        }
        return true;
    };
    if(passa(origem,alvo)) return [alvo];
    const fila=[{...origem,col:0,lin:0,pai:null}], vistos=new Set(["0:0"]);
    const direcoes=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
    for(let i=0;i<fila.length;i++){
        const p=fila[i];
        if(distancia(p,alvo)<celula*2 && passa(p,alvo)){
            const caminho=[alvo];
            for(let q=p;q.pai;q=q.pai) caminho.push({x:q.x,y:q.y});
            caminho.reverse();
            return caminho;
        }
        for(const [dx,dy] of direcoes){
            const col=p.col+dx,lin=p.lin+dy,k=col+":"+lin;
            if(vistos.has(k)) continue;
            const q={x:origem.x+col*celula,y:origem.y+lin*celula,col,lin,pai:p};
            if(!passa(p,q)) continue;
            vistos.add(k);fila.push(q);
        }
    }
    return null;
}

export function criarCaminhada({rota,indices,porta,livre,celula,velocidade,raioEtapa,raioPorta,
    etapa=0,posicaoLivre,onPerto=()=>{},onChegar=()=>{},onSemRota=()=>{},aoMover,aoMarcar=()=>{},orientar=(x,y)=>[x,y]}) {
    const destinos=indices.map(i=>rota[i]);
    const reduzir=matchMedia("(prefers-reduced-motion: reduce)");
    const salto=criarSalto();
    let p={...destinos[etapa]}, ultimoPerto, xManual=0, yManual=0, ritmoManual=1, caminho=[], meta=null;
    let frame=0,anterior=0,velAssistida=velocidade,encerrado=false,suspenso=false,olhar=0;
    function perto(forcar=false){
        let zona=null;
        if(distancia(p,porta)<=raioPorta) zona={tipo:"porta"};
        else {
            let minimo=raioEtapa;
            destinos.forEach((dest,i)=>{
                const d=distancia(p,dest);
                if(d<=minimo){minimo=d;zona={tipo:"etapa",indice:i};}
            });
        }
        const id=zona?.tipo==="porta" ? "porta" : (zona?.indice ?? null);
        if(forcar||id!==ultimoPerto){
            ultimoPerto=id;
            if(meta===null&&id!==null)aoMarcar(id);
            onPerto(zona);
        }
    }
    function pintar(movendo,delta=0,altura=0){
        aoMover(p,olhar,movendo&&!reduzir.matches,delta,reduzir.matches ? altura*.22 : altura);perto();
    }
    function parar(){
        cancelAnimationFrame(frame);frame=0;xManual=0;yManual=0;ritmoManual=1;caminho=[];meta=null;salto.pousar();
        if(!encerrado) pintar(false);
    }
    function agendar(){
        if(frame||encerrado||suspenso) return;
        anterior=performance.now();frame=requestAnimationFrame(passo);
    }
    function suspender(){
        if(suspenso||encerrado)return;
        suspenso=true;salto.suspender(anterior);
        cancelAnimationFrame(frame);frame=0;xManual=0;yManual=0;ritmoManual=1;
    }
    function retomar(){
        if(!suspenso||encerrado)return;
        suspenso=false;salto.retomar();
        if(caminho.length||salto.ativo)agendar();else pintar(false);
    }
    function passo(agora){
        frame=0;if(encerrado)return;
        const delta=Math.min(.25,Math.max(0,(agora-anterior)/1000));anterior=agora;
        const inicio={...p};
        if(xManual||yManual){
            const rumo=orientar(xManual,yManual);
            const passo=velocidade*ritmoManual*delta;
            const dx=rumo[0]*passo,dy=rumo[1]*passo;
            const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(celula*.4)));
            for(let i=0;i<n;i++){
                const x=p.x+dx/n,y=p.y+dy/n;
                if(livre(x,y)){p.x=x;p.y=y;}
                else if(livre(x,p.y))p.x=x;
                else if(livre(p.x,y))p.y=y;
            }
        }else if(caminho.length){
            let sobra=reduzir.matches?Infinity:delta*velAssistida;
            while(caminho.length && sobra>=0){
                const alvo=caminho[0], d=distancia(p,alvo);
                if(d>sobra){p.x+=(alvo.x-p.x)*sobra/d;p.y+=(alvo.y-p.y)*sobra/d;break;}
                p={...alvo};sobra-=d;caminho.shift();
            }
        }
        const ativo=!!(xManual||yManual||caminho.length);
        const andou=distancia(p,inicio)>1e-6;
        if(andou)olhar=Math.atan2(p.x-inicio.x,p.y-inicio.y);
        pintar(andou&&ativo,delta*ritmoManual,salto.altura(agora));
        if(!caminho.length && meta!==null){
            const concluida=meta;meta=null;
            if(concluida==="porta")perto(true);else onChegar(concluida);
        }
        if((ativo||salto.ativo)&&!encerrado&&!frame)frame=requestAnimationFrame(passo);
    }
    function pular(){
        if(encerrado||suspenso||!salto.iniciar())return false;
        agendar();return true;
    }
    function direcao(dx,dy,ritmo=1){
        if(encerrado||suspenso)return;
        const n=Math.hypot(dx,dy);
        if(!Number.isFinite(n))return;
        ritmoManual=n ? ritmo : 1;
        if(n===0){
            // Soltar uma tecla que nunca moveu o viajante não cancela a viagem por clique.
            if(xManual||yManual){
                xManual=0;yManual=0;
                if(!salto.ativo)parar();
            }
            return;
        }
        xManual=dx/Math.max(1,n);yManual=dy/Math.max(1,n);
        caminho=[];meta=null;agendar();
    }
    function viajar(indice){
        if(encerrado || suspenso || (indice!=="porta"&&!destinos[indice]))return;
        parar();
        const fim=indice==="porta"?rota.length-1:indices[indice];
        let pertoDaRota=0;
        for(let i=1;i<rota.length;i++)if(distancia(p,rota[i])<distancia(p,rota[pertoDaRota]))pertoDaRota=i;
        const inicio=aproximar(p,rota[pertoDaRota],livre,celula);
        if(!inicio){onSemRota();return;}
        const ida=fim>=pertoDaRota?rota.slice(pertoDaRota+1,fim+1):rota.slice(fim,pertoDaRota).reverse();
        caminho=inicio.concat(ida);
        meta=indice;aoMarcar(indice);
        const tamanho=caminho.reduce((s,q,i)=>s+distancia(i?caminho[i-1]:p,q),0);
        velAssistida=Math.max(velocidade,tamanho/2.8);
        if(reduzir.matches||tamanho<celula*.02){
            p={...caminho[caminho.length-1]};caminho=[];meta=null;pintar(false);
            if(indice==="porta")perto(true);else onChegar(indice);
        }else agendar();
    }
    function restaurarPosicao(saved){
        if(encerrado||!saved||!Number.isFinite(saved.x)||!Number.isFinite(saved.y)||!livre(saved.x,saved.y))return false;
        parar();p={x:saved.x,y:saved.y};aoMover(p,olhar,false,0);perto(true);return true;
    }
    if(posicaoLivre&&Number.isFinite(posicaoLivre.x)&&Number.isFinite(posicaoLivre.y)&&livre(posicaoLivre.x,posicaoLivre.y))
        p={x:posicaoLivre.x,y:posicaoLivre.y};
    aoMarcar(etapa);aoMover(p,olhar,false,0);perto(true);
    const perdeuFoco=()=>{if(!suspenso)parar();};
    window.addEventListener("blur",perdeuFoco);
    const ocultou=()=>{if(document.hidden)perdeuFoco();};
    document.addEventListener("visibilitychange",ocultou);
    return {direcao,pular,parar,suspender,retomar,irPara:viajar,irPorta:()=>viajar("porta"),alinharPorta:()=>restaurarPosicao(porta),
        obterPosicao:()=>({...p}),estaNoSolo:()=>!salto.ativo,restaurarPosicao,
        informarPerto:()=>perto(true),
        destruir(){encerrado=true;parar();window.removeEventListener("blur",perdeuFoco);document.removeEventListener("visibilitychange",ocultou);}
    };
}
