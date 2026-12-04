const telas=new Set();
let preferencia="auto";

export function definirResolucao(valor){
    if(valor===preferencia)return;
    preferencia=valor;
    for(const atualizar of telas)atualizar();
}

// A área em pixels limita a carga também em monitores ultralargos e celulares de alto DPI.
export function resolucaoDaCena(renderer,redesenhar){
    let largura=0,altura=0;
    function aplicar(){
        if(!largura||!altura)return;
        const dpr=window.devicePixelRatio||1,celular=matchMedia("(pointer:coarse)").matches;
        let densidade=Math.min(dpr,celular?1.4:1.65),limite=celular?1150000:1800000;
        if(preferencia==="leve"){densidade=Math.min(dpr,.85);limite=680000;}
        if(preferencia==="alta"){densidade=Math.min(2,Math.max(1.4,dpr));limite=3200000;}
        renderer.setDrawingBufferSize(largura,altura,Math.min(densidade,Math.sqrt(limite/(largura*altura))));
    }
    function alterar(){aplicar();redesenhar();}
    telas.add(alterar);
    return {
        ajustar(w,h){largura=Math.round(w);altura=Math.round(h);aplicar();},
        destruir(){telas.delete(alterar);}
    };
}
