import {CanvasTexture, Color, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace} from "./vendor/three-0.187.0.js?v=ea98ae4d44f2";

// O GLB une o povoado em uma malha de cores por vértice. Reagrupamos as faces
// por ofício para que terreno, lajes, ardósia e cantaria tenham escala física.
const rocha=new Set(["b1a5a7","d0c1b2","a3949a","82798a","d9c6a4","d8c3a3","b6a6a5","baae9e","a49aaa","c4b191","aa9f82","c7b79b","b9ac8e","c9b99e","8b8385","8f8792"]);
const telha=new Set(["876575","836373","906875","776a7c","776576","605c72","827081","b97755","8b8674"]);
function telaMaterial(pintar) {
    const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
    const ctx=canvas.getContext("2d");pintar(ctx);
    const mapa=new CanvasTexture(canvas);mapa.colorSpace=SRGBColorSpace;mapa.wrapS=mapa.wrapT=RepeatWrapping;mapa.anisotropy=4;
    return mapa;
}
function grao(ctx,rng,total,tons,comprimento){
    for(let i=0;i<total;i++){
        ctx.fillStyle=tons[i%tons.length];
        ctx.fillRect(rng()*256,rng()*256,.55+rng()*comprimento,.55+rng()*1.8);
    }
}
export async function revestirPovoado(cena,url){
    let estado=3150;
    const rng=()=>{estado=(Math.imul(estado,1664525)+1013904223)>>>0;return estado/4294967296;};
    const relva=telaMaterial(ctx=>{
        ctx.fillStyle="#9ca48e";ctx.fillRect(0,0,256,256);
        for(let i=0;i<160;i++){
            const x=rng()*256,y=rng()*256,r=5+12*rng(),grad=ctx.createRadialGradient(x,y,0,x,y,r);
            grad.addColorStop(0,i%3?"#b9b98e81":"#68796866");grad.addColorStop(1,"#97978000");ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,2*r,2*r);
        }
        grao(ctx,rng,6000,["#b0b29b8a","#65765e5b","#e3d8ab59"],3);
    });
    const pedras=telaMaterial(ctx=>{
        ctx.fillStyle="#82786f";ctx.fillRect(0,0,256,256);
        for(let j=-1;j<9;j++)for(let i=-1;i<8;i++){
            const x=i*42.667+(j%2)*21.333,y=j*32,c=160+Math.floor(rng()*41);
            ctx.beginPath();ctx.roundRect(x+1.5,y+1.5,39.7,29,[5,4,6,3]);ctx.fillStyle=`rgb(${c+15},${c+7},${c})`;ctx.fill();
            ctx.beginPath();ctx.moveTo(x+4,y+25);ctx.lineTo(x+5,y+6);ctx.lineTo(x+13,y+3.5);ctx.lineTo(x+35,y+3.5);ctx.strokeStyle="#f5e7d458";ctx.stroke();
        }
        grao(ctx,rng,5800,["#6a5d573b","#e4d7c948"],2.8);
    });
    const ardosia=telaMaterial(ctx=>{
        ctx.fillStyle="#777078";ctx.fillRect(0,0,256,256);
        for(let j=-1;j<9;j++)for(let i=-1;i<8;i++){
            const x=i*42.667+(j%2)*21.333,y=j*32,c=149+Math.floor(rng()*42);
            ctx.beginPath();ctx.roundRect(x+1,y-4,40.5,35,[0,0,8,5]);ctx.fillStyle=`rgb(${c},${c-6},${c-3})`;ctx.fill();
            ctx.fillStyle="#f1dfd532";ctx.fillRect(x+7,y+29,24,1.5);
        }
        grao(ctx,rng,2600,["#4b4b5537","#eddcd838"],2.6);
    });
    const imagem=new Image(),calcada=new Image(),silhares=new Image();imagem.src=url;
    calcada.src=new URL("./modelos/texturas/calcada-galega.webp?v=ea98ae4d44f2",import.meta.url).href;
    silhares.src=new URL("./modelos/texturas/granito-compostela.webp?v=ea98ae4d44f2",import.meta.url).href;
    await Promise.allSettled([imagem.decode(),calcada.decode(),silhares.decode()]);
    if(calcada.naturalWidth){
        const tela=pedras.image;tela.width=tela.height=512;
        tela.getContext("2d").drawImage(calcada,0,0,512,512);pedras.needsUpdate=true;
    }
    const cantaria=imagem.naturalWidth?telaMaterial(ctx=>{
        ctx.drawImage(imagem,0,0,256,256);ctx.fillStyle="#f4eadd30";ctx.fillRect(0,0,256,256);
    }):pedras;
    const obradoiro=silhares.naturalWidth?new CanvasTexture(silhares):cantaria;
    obradoiro.colorSpace=SRGBColorSpace;obradoiro.wrapS=obradoiro.wrapT=RepeatWrapping;
    obradoiro.anisotropy=4;obradoiro.needsUpdate=true;
    // A talha e os capitéis saem do interior de um bloco, sem juntas de argamassa.
    const talhada=silhares.naturalWidth?telaMaterial(ctx=>{
        ctx.drawImage(silhares,410,24,100,100,0,0,256,256);
        ctx.fillStyle="rgba(250,246,235,.55)";ctx.fillRect(0,0,256,256);
    }):null;
    const pedraClara=new Color("#e9e5dc");
    const cor=new Color(), granito=1,grama=2,estrada=3,telhado=4;
    cena.traverse(mesh=>{
        if(mesh.material?.name==="Bosque simplificado"){mesh.visible=false;return;}
        const fachada=mesh.material?.name==="Cantaria do Obradoiro";
        if(mesh.material?.name==="Granito esculpido"){
            mesh.material.map=talhada;mesh.material.roughness=.86;
            mesh.receiveShadow=true;mesh.castShadow=true;
            if(talhada){
                const pos=mesh.geometry.attributes.position,uv=new Float32Array(pos.count*2);
                const n=mesh.geometry.attributes.normal;
                for(let i=0;i<pos.count;i++){
                    const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
                    uv[i*2]=(nx>ny && nx>nz ? pos.getZ(i) : pos.getX(i))*7;
                    uv[i*2+1]=(ny>nx && ny>nz ? pos.getZ(i) : pos.getY(i))*7;
                }
                mesh.geometry.setAttribute("uv",new Float32BufferAttribute(uv,2));
            }
            return;
        }
        if(!mesh.isMesh || (!fachada && !["Pigmentos do diorama","Piso percorrivel"].includes(mesh.material?.name)))return;
        const geo=mesh.geometry, base=mesh.material, pos=geo.attributes.position, normal=geo.attributes.normal, cores=geo.attributes.color;
        const grupos=[[],[],[],[],[]],uv=new Float32Array(2*pos.count), ix=geo.index;
        for(let t=0;t<ix.count;t+=3){
            const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2);
            cor.fromBufferAttribute(cores,a);
            const pigmento=cor.getHexString(), hex=Number.parseInt(pigmento,16), r=hex>>16,g=hex>>8&255,bl=hex&255;
            let tipo=0;
            if(fachada||rocha.has(pigmento))tipo=granito;
            else if(telha.has(pigmento))tipo=telhado;
            else if(pigmento==="c7b89c"||pigmento==="9e8476")tipo=estrada;
            else if(base.name==="Piso percorrivel" || (normal.getY(a)>.55&&pos.getY(a)>.12&&r>=104&&r<=133&&g>=130&&g<=153&&bl>=126&&bl<=154&&g>r&&Math.abs(g-bl)<7))tipo=grama;
            grupos[tipo].push(a,b,c);
            if(!tipo)continue;
            const nx=Math.abs(normal.getX(a)),ny=Math.abs(normal.getY(a)),nz=Math.abs(normal.getZ(a));
            const tamanho=fachada ? .95 : [1,.89,.94,.58,.72][tipo];
            for(const v of [a,b,c]){
                const x=pos.getX(v),y=pos.getY(v),z=pos.getZ(v);
                if(tipo===grama){
                    // As duas metades de um painel encontram a mesma terra úmida.
                    const beira=Math.abs(x-(-1.6+.14*z+.62*Math.sin(.67*z)));
                    const seco=Math.min(1,Math.max(0,(beira-.56)/.59));
                    const luz=.91+.055*Math.sin(x*1.4+z*.38)+.043*Math.cos(z*1.43-x*.52);
                    cor.setRGB((.27-.043*seco)*luz,(.22+.087*seco)*luz,(.165+.052*seco)*luz);
                    cores.setXYZ(v,cor.r,cor.g,cor.b);
                }
                const horizontal=ny>nx&&ny>nz;
                uv[v*2]=(horizontal||nz>nx?x:z)/tamanho;
                uv[v*2+1]=(horizontal?z:y)/tamanho;
            }
        }
        if(fachada){
            for(let i=0;i<cores.count;i++){
                cor.fromBufferAttribute(cores,i).lerp(pedraClara,.68);
                cores.setXYZ(i,cor.r,cor.g,cor.b);
            }
        }
        const materiais=[base,...[fachada?obradoiro:cantaria,relva,pedras,ardosia].map(mapa=>{
            const m=base.clone();m.map=mapa;m.roughness=1;
            if(fachada && mapa===obradoiro){m.bumpMap=mapa;m.bumpScale=.010;m.roughness=.89;}
            return m;
        })];
        geo.setAttribute("uv",new Float32BufferAttribute(uv,2));geo.setIndex(grupos.flat());geo.clearGroups();
        cores.needsUpdate=true;
        let inicio=0;grupos.forEach((g,i)=>{geo.addGroup(inicio,g.length,i);inicio+=g.length;});
        mesh.material=materiais;mesh.castShadow=true;mesh.receiveShadow=true;
    });
}
