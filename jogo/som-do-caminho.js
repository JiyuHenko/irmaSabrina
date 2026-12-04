// Sons curtos de sola, madeira e pedra, e a reverberação da nave.
export function criarSomDoCaminho(amostrar){
    let contexto,saida,eco,ruido,volume=0,gesto=false,pulso=0,anterior=null,distancia=0,ultimoPasso=0;
    let corrente,ganhoRio,proximoSino=0;
    function preparar(){
        contexto=new AudioContext();
        saida=contexto.createGain();saida.gain.value=0;saida.connect(contexto.destination);
        ruido=contexto.createBuffer(1,contexto.sampleRate*2,contexto.sampleRate);
        const dados=ruido.getChannelData(0);let anterior=0;
        for(let i=0;i<dados.length;i++){
            anterior=anterior*.58+(Math.random()*2-1)*.42;dados[i]=anterior;
        }
        const impulso=contexto.createBuffer(2,Math.round(contexto.sampleRate*1.65),contexto.sampleRate);
        for(let canal=0;canal<2;canal++){
            const a=impulso.getChannelData(canal);
            for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3.3);
        }
        eco=contexto.createConvolver();eco.buffer=impulso;
        const reflexo=contexto.createGain();reflexo.gain.value=.47;eco.connect(reflexo).connect(saida);
        ganhoRio=contexto.createGain();ganhoRio.gain.value=0;
        const filtro=contexto.createBiquadFilter();filtro.type="lowpass";filtro.frequency.value=1150;filtro.Q.value=.4;
        corrente=contexto.createBufferSource();corrente.buffer=ruido;corrente.loop=true;
        corrente.connect(filtro).connect(ganhoRio).connect(saida);corrente.start();
    }
    function pisar(material,pouso,interior){
        const agora=contexto.currentTime,forte=pouso?1.5:1,variacao=.91+Math.random()*.18;
        const fonte=contexto.createBufferSource(),filtro=contexto.createBiquadFilter(),g=contexto.createGain();
        fonte.buffer=ruido;fonte.playbackRate.value=variacao;
        filtro.type="lowpass";filtro.frequency.value=material==="terra"?1700:material==="madeira"?690:2700;
        g.gain.setValueAtTime(.002,agora);g.gain.exponentialRampToValueAtTime(.38*forte,agora+.009);g.gain.exponentialRampToValueAtTime(.001,agora+.15);
        fonte.connect(filtro).connect(g).connect(saida);if(interior)g.connect(eco);
        fonte.start(agora,Math.random());fonte.stop(agora+.17);
        const base=contexto.createOscillator(),corpo=contexto.createGain();
        base.frequency.setValueAtTime((material==="madeira"?158:95)*variacao,agora);base.frequency.exponentialRampToValueAtTime(48,agora+.085);
        corpo.gain.setValueAtTime(.09*forte,agora);corpo.gain.exponentialRampToValueAtTime(.001,agora+.095);
        base.connect(corpo).connect(saida);base.start();base.stop(agora+.10);
    }
    function sino(){
        const agora=contexto.currentTime;
        for(const [freq,nivel,cauda] of [[196,.053,3.4],[390,.023,2.1],[476,.012,1.8],[804,.008,.85]]){
            const o=contexto.createOscillator(),g=contexto.createGain();o.frequency.value=freq;
            g.gain.setValueAtTime(.0001,agora);g.gain.exponentialRampToValueAtTime(nivel,agora+.018);g.gain.exponentialRampToValueAtTime(.0001,agora+cauda);
            o.connect(g);g.connect(saida);g.connect(eco);o.start();o.stop(agora+cauda);
        }
    }
    function escutar(){
        const p=amostrar(),agora=contexto.currentTime;
        ganhoRio.gain.setTargetAtTime((p?.agua||0)*.19,agora,.32);
        if(!p){anterior=null;distancia=0;return;}
        if(!anterior||p.cena!==anterior.cena){anterior=p;distancia=0;proximoSino=agora+10;return;}
        const d=Math.hypot(p.x-anterior.x,p.z-anterior.z)/p.passada;
        const pouso=p.solo&&!anterior.solo;
        distancia=p.solo && d<3.5?distancia+d:0;
        if((distancia>=1||pouso)&&agora-ultimoPasso>.23){
            pisar(p.material,pouso,p.interior);distancia=0;ultimoPasso=agora;
        }
        if(p.sinos && agora>=proximoSino){sino();proximoSino=agora+63;}
        anterior=p;
    }
    function atualizar(){
        const ativo=gesto&&volume>0&&document.body.classList.contains("em-jogo")&&!document.hidden&&!document.querySelector("dialog[open]");
        if(!contexto || !ativo){
            if(pulso){clearInterval(pulso);pulso=0;anterior=null;distancia=0;}
            if(contexto){
                saida.gain.value=0;ganhoRio.gain.value=0;
                if(contexto.state==="running")contexto.suspend().catch(()=>{});
            }
            return;
        }
        saida.gain.value=volume*.64;
        if(contexto.state!=="running")contexto.resume().catch(()=>{});
        if(!pulso)pulso=setInterval(escutar,100);
    }
    const paineis=new MutationObserver(atualizar);paineis.observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
    document.addEventListener("visibilitychange",atualizar);
    return {
        despertar(){gesto=true;try{if(!contexto)preparar();atualizar();}catch{/* O jogo também roda sem áudio sintetizado. */}},
        definir(ganho){volume=ganho;atualizar();},atualizar
    };
}
