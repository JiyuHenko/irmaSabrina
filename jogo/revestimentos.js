import {CanvasTexture, Color, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace} from "./vendor/three-0.187.0.js?v=20925268a5a4";

import {desgasteDaAldeia,mesclarTerreno} from "./terreno.js?v=20925268a5a4";

const rocha=new Set(["b1a5a7","d0c1b2","a3949a","82798a","d9c6a4","d8c3a3","b6a6a5","baae9e","a49aaa","c4b191","aa9f82","c7b79b","b9ac8e","c9b99e","8b8385","8f8792"]);
const telha=new Set(["876575","836373","906875","776a7c","776576","605c72","827081","b97755","8b8674"]);

async function carregar(url) {
    const imagem=new Image();
    imagem.src=url;
    try { await imagem.decode(); } catch { return null; }
    const mapa=new CanvasTexture(imagem);
    mapa.colorSpace=SRGBColorSpace;mapa.wrapS=mapa.wrapT=RepeatWrapping;mapa.anisotropy=4;
    return mapa;
}

// A trama continua a cor do tecido do próprio modelo. Nos capitéis usamos
// uma amostra do interior do silhar, sem as juntas entre os blocos.
function detalhe(granito,linho) {
    const tela=document.createElement("canvas");tela.width=tela.height=128;
    const c=tela.getContext("2d");
    if(linho){
        c.fillStyle="#e2d8bf";c.fillRect(0,0,128,128);
        for(let i=0;i<128;i+=4){
            c.fillStyle="#b3a58b";c.fillRect(i,0,1,128);c.fillRect(0,i,128,1);
            c.fillStyle="#fff7e5";
            for(let j=(i%8 ? 4 : 0);j<128;j+=8)c.fillRect(i+1,j+1,2,3);
        }
    }else{
        if(!granito)return null;
        c.drawImage(granito.image,410,24,100,100,0,0,128,128);
        c.fillStyle="rgba(250,246,235,.55)";c.fillRect(0,0,128,128);
    }
    const mapa=new CanvasTexture(tela);mapa.colorSpace=SRGBColorSpace;
    mapa.wrapS=mapa.wrapT=RepeatWrapping;mapa.anisotropy=4;return mapa;
}

function projetar(uv,v,pos,normal,tamanho,telhado=false) {
    const x=pos.getX(v),y=pos.getY(v),z=pos.getZ(v);
    const nx=normal.getX(v),ny=normal.getY(v),nz=normal.getZ(v);
    const horizontal=Math.abs(ny)>=Math.max(Math.abs(nx),Math.abs(nz));
    let u=horizontal||Math.abs(nz)>=Math.abs(nx)?x:z, altura=horizontal?z:y;
    if(telhado && ny>.12){
        // A direção de máxima inclinação muda com cada água do telhado.
        const h=Math.hypot(nx,nz);
        if(h>.15){u=(nz*x-nx*z)/h;altura=h*y-ny*(nx*x+nz*z)/h;}
    }
    uv[v*2]=u/tamanho;uv[v*2+1]=altura/tamanho;
}

export async function revestirPovoado(cena,urlCantaria,pontos,casas){
    const [cantaria,calcada,granito,alvenaria,madeira,lousa,barro,prado,sedimento]=await Promise.all([
        urlCantaria,new URL("./modelos/texturas/calcada-galega.webp?v=20925268a5a4",import.meta.url),
        new URL("./modelos/texturas/granito-compostela.webp?v=20925268a5a4",import.meta.url),
        new URL("./modelos/texturas/alvenaria-ribadiso.webp?v=20925268a5a4",import.meta.url),
        new URL("./modelos/texturas/castanheiro.webp?v=20925268a5a4",import.meta.url),
        new URL("./modelos/texturas/lousa-courel.webp?v=20925268a5a4",import.meta.url),
        new URL("./modelos/texturas/telha-curva.webp?v=20925268a5a4",import.meta.url),
        new URL("./modelos/texturas/prado-atlantico.webp?v=20925268a5a4",import.meta.url),
        new URL("./modelos/texturas/margem-do-iso.webp?v=20925268a5a4",import.meta.url)
    ].map(carregar));
    const desgaste=desgasteDaAldeia(pontos,casas);
    const materiais=new Map([
        ["Cantaria do Obradoiro",{mapa:granito,tamanho:.95,clarear:.68,relevo:.010}],
        ["Granito esculpido",{mapa:detalhe(granito,false),tamanho:.143}],
        ["Alvenaria da aldeia",{mapa:alvenaria,tamanho:.84,clarear:.82,relevo:.011}],
        ["Madeira de castanheiro",{mapa:madeira,tamanho:.45,clarear:.64,relevo:.003}],
        ["Telha de barro",{mapa:barro,tamanho:.55,clarear:.82,telhado:true,relevo:.008}],
        ["Lousa galega",{mapa:lousa,tamanho:.62,clarear:.82,telhado:true,relevo:.007}],
        ["Granito da ponte",{mapa:granito,tamanho:.78,clarear:.68,relevo:.012}],
        ["Linho da feira",{mapa:detalhe(null,true),tamanho:.12}]
    ]);
    const cor=new Color(),neutro=new Color("#ebe5d9");
    cena.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const base=mesh.material;
        if(base.name==="Bosque simplificado"){mesh.visible=false;return;}
        const geo=mesh.geometry,{position:pos,normal,color:cores}=geo.attributes;
        const oficio=materiais.get(base.name);
        if(oficio){
            const uv=new Float32Array(2*pos.count);
            for(let i=0;i<pos.count;i++){
                projetar(uv,i,pos,normal,oficio.tamanho,oficio.telhado);
                if(oficio.clarear && oficio.mapa){
                    cor.fromBufferAttribute(cores,i).lerp(neutro,oficio.clarear);
                    cores.setXYZ(i,cor.r,cor.g,cor.b);
                }
            }
            geo.setAttribute("uv",new Float32BufferAttribute(uv,2));cores.needsUpdate=true;
            base.map=oficio.mapa;base.roughness=.90;
            if(oficio.relevo){base.bumpMap=oficio.mapa;base.bumpScale=oficio.relevo;}
            base.needsUpdate=true;mesh.receiveShadow=mesh.castShadow=true;return;
        }
        const piso=base.name==="Piso percorrivel";
        if(!piso && base.name!=="Pigmentos do diorama")return;
        const mapas=[null,cantaria,prado,calcada,lousa],tamanhos=[1,.89,.88,.64,.62];
        const grupos=mapas.map(()=>[]),uv=new Float32Array(2*pos.count),ix=geo.index;
        for(let t=0;t<ix.count;t+=3){
            const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2);
            const pigmento=cor.fromBufferAttribute(cores,a).getHexString();
            let tipo=0;
            if(rocha.has(pigmento))tipo=1;
            else if(telha.has(pigmento))tipo=4;
            else if(pigmento==="c7b89c"||pigmento==="9e8476")tipo=3;
            else if(piso)tipo=2;
            grupos[tipo].push(a,b,c);
            if(!tipo)continue;
            for(const v of [a,b,c]){
                projetar(uv,v,pos,normal,tamanhos[tipo],tipo===4);
                if(tipo===2){
                    const x=pos.getX(v),z=pos.getZ(v),margem=Math.abs(x-(-1.6+.14*z+.62*Math.sin(.67*z)));
                    const seco=Math.min(1,Math.max(0,(margem-.56)/.8));
                    const luz=.91+.075*Math.sin(x*1.4+z*.38)+.055*Math.cos(z*1.43-x*.52);
                    if(prado)cor.setRGB((.87-.15*seco)*luz,(.63+.16*seco)*luz,(.49+.16*seco)*luz);
                    else cor.setRGB(.18*luz,.23*luz,.12*luz);
                    cores.setXYZ(v,cor.r,cor.g,cor.b);
                }
            }
        }
        geo.setIndex(grupos.flat());geo.clearGroups();
        const acabamentos=[];let inicio=0;
        grupos.forEach((g,i)=>{
            if(!g.length)return;
            const m=i?base.clone():base;
            if(i){m.map=mapas[i];m.roughness=.96;}
            if(i===2)mesclarTerreno(m,sedimento,desgaste);
            geo.addGroup(inicio,g.length,acabamentos.length);inicio+=g.length;acabamentos.push(m);
        });
        geo.setAttribute("uv",new Float32BufferAttribute(uv,2));cores.needsUpdate=true;
        mesh.material=acabamentos;mesh.castShadow=mesh.receiveShadow=true;
    });
}
