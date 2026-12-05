import {Group,BoxGeometry,PlaneGeometry,Mesh,MeshStandardMaterial,CanvasTexture,SRGBColorSpace,Vector3} from "../vendor/three-0.187.0.js?v=20925268a5a4";
import {locais,expositores} from "./geometria.js?v=20925268a5a4";
import {mundoX,mundoZ} from "./arquitetura.js?v=20925268a5a4";

const largura=1.48,altura=1.17,centro=1.30;

function quebra(c,texto,max) {
    const linhas=[];let linha="";
    for(const palavra of texto.trim().split(/\s+/)){
        const junto=linha?linha+" "+palavra:palavra;
        if(linha && c.measureText(junto).width>max){linhas.push(linha);linha=palavra;}else linha=junto;
    }
    if(linha)linhas.push(linha);return linhas;
}
function imprimir(canvas,nome,credito,imagem) {
    const c=canvas.getContext("2d");
    const w=canvas.width,h=canvas.height;
    c.fillStyle="#322e2b";c.fillRect(0,0,w,h);
    c.strokeStyle="#a48855";c.lineWidth=2;c.strokeRect(15,15,w-30,h-30);
    const margem=32,alto=28,hFoto=h-147,disponivel=w-2*margem;
    c.fillStyle="#272522";c.fillRect(margem,alto,disponivel,hFoto);
    if(imagem){
        const s=Math.min(disponivel/imagem.naturalWidth,hFoto/imagem.naturalHeight);
        const fw=imagem.naturalWidth*s,fh=imagem.naturalHeight*s;
        c.drawImage(imagem,margem+(disponivel-fw)/2,alto+(hFoto-fh)/2,fw,fh);
    }
    c.fillStyle="#fff1cd";c.font="bold 36px Georgia";c.fillText(nome,margem,h-72);
    c.fillStyle="#e2d7bf";c.font="24px Georgia";
    for(const [i,linha] of quebra(c,credito,w-margem*2).entries())c.fillText(linha,margem,h-42+i*25);
}
export function construirGaleria(cena,carregarFichas,atualizar) {
    const raiz=new Group();cena.add(raiz);
    const cubo=new BoxGeometry(1,1,1),plano=new PlaneGeometry(largura,altura);
    const carvalho=new MeshStandardMaterial({color:"#49362f",roughness:.75});
    const ouro=new MeshStandardMaterial({color:"#b69a66",metalness:.35,roughness:.48});
    const materiais=[carvalho,ouro],texturas=[],obras=[],pendentes=new Set();
    let removida=false;
    function madeira(grupo,mat,x,y,z,w,h,d) {
        const m=new Mesh(cubo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);grupo.add(m);
    }
    expositores.forEach((e,i)=>{
        const g=new Group();g.position.set(mundoX(e.x),0,mundoZ(e.y));g.rotation.y=e.angulo;raiz.add(g);
        madeira(g,carvalho,0,.075,-.12,.65,.15,.51);
        madeira(g,ouro,0,.16,-.12,.47,.036,.34);
        madeira(g,carvalho,0,.68,-.12,.16,1.05,.15);
        const mesa=new Group();mesa.position.y=centro;mesa.rotation.x=-.48;g.add(mesa);
        madeira(mesa,carvalho,0,0,0,largura+.09,altura+.09,.12);
        for(const y of [-altura*.5-.012,altura*.5+.012])madeira(mesa,ouro,0,y,.063,largura+.06,.023,.024);
        for(const x of [-largura*.5-.012,largura*.5+.012])madeira(mesa,ouro,x,0,.063,.023,altura+.046,.024);
        const papel=document.createElement("canvas");papel.width=768;papel.height=608;
        imprimir(papel,locais[i].nome,"",null);
        const textura=new CanvasTexture(papel);textura.colorSpace=SRGBColorSpace;texturas.push(textura);
        const m=new MeshStandardMaterial({map:textura,roughness:.92});materiais.push(m);
        const tela=new Mesh(plano,m);tela.position.z=.069;mesa.add(tela);
        obras.push({mesa,papel,textura,carregada:false});
    });
    // Imagens e autoria vêm do mesmo acervo que alimenta as fichas ampliadas.
    async function carregar() {
        let fichas;
        try {fichas=await carregarFichas();}catch{return;}
        if(removida)return;
        await Promise.all(fichas.map(async (ficha,i)=>{
            const obra=obras[i];if(obra.carregada||pendentes.has(i))return;
            pendentes.add(i);
            try{
                const foto=new Image();foto.src=ficha.foto;await foto.decode();if(removida)return;
                imprimir(obra.papel,ficha.nome,ficha.credito,foto);obra.textura.needsUpdate=true;obra.carregada=true;atualizar();
            }catch{/* Uma nova observação ou retorno à nave repete a leitura. */}
            finally{pendentes.delete(i);}
        }));
    }
    function projetar(i,camera,w,h){
        const obra=obras[i];if(!obra)return null;
        obra.mesa.updateWorldMatrix(true,false);
        const pontos=[[-largura/2,-altura/2],[largura/2,-altura/2],[largura/2,altura/2],[-largura/2,altura/2]].map(([x,y])=>{
            const v=new Vector3(x,y,.069).applyMatrix4(obra.mesa.matrixWorld).project(camera);
            return {x:(v.x+1)*w*.5,y:(1-v.y)*h*.5,z:v.z};
        });
        return pontos.every(p=>p.z>-1 && p.z<1)?pontos:null;
    }
    carregar();
    return {carregar,projetar,destruir(){
        removida=true;raiz.removeFromParent();plano.dispose();cubo.dispose();materiais.forEach(m=>m.dispose());texturas.forEach(t=>t.dispose());
    }};
}
