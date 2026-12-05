import {
    BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
    Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
    SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, RepeatWrapping, TorusGeometry, Vector3
} from "./vendor/three-0.187.0.js?v=20925268a5a4";

import {criarVitrais} from "./vitrais.js?v=20925268a5a4";

const tons = [
    {alto:"#253959", fundo:"#a3abad", sol:"#ffe1ae", pedra:["#7b7980","#8a898a","#8b817a","#97908a"], luz:"#ffd184", casa:"#817779", floresta:"#365b53"},
    {alto:"#593d51", fundo:"#d2a289", sol:"#ffcb8f", pedra:["#94877d","#a49586","#918181","#978a7e"], luz:"#ffbc68", casa:"#9e796b", floresta:"#514f4d"},
    {alto:"#284653", fundo:"#95aaa1", sol:"#fbdda5", pedra:["#817e78","#908b7e","#94927c","#aaa38c"], luz:"#a1efcf", casa:"#7a8d83", floresta:"#335849"},
    {alto:"#22253d", fundo:"#7c7188", sol:"#e0c4e7", pedra:["#686578","#827a8a","#8d858f","#8c7a83"], luz:"#ffabd3", casa:"#858096", floresta:"#39405b"},
    {alto:"#29263c", fundo:"#938695", sol:"#e5c9a4", pedra:["#817986","#908890","#8f808b","#92857d"], luz:"#d0c7ff", casa:"#868694", floresta:"#434054"},
    {alto:"#3c5377", fundo:"#ddb695", sol:"#ffe3a5", pedra:["#9a8a8d","#a69d9e","#8d848f","#a59b90"], luz:"#ffd667", casa:"#9b8084", floresta:"#4d6870"}
];
const respostas = [
    ["Acender o braseiro","O fogo ilumina os pilares da ponte."], ["Girar a manivela","A roda da grua içou a viga."],
    ["Abrir a fonte","A água voltou ao jardim do claustro."], ["Girar o cristal","O vitral projeta suas cores na galeria."],
    ["Iluminar as esculturas","A luz revela os rostos do pórtico."], ["Tocar o sino","O sino oscila sobre os telhados."]
];
function aleatorio(semente) {
    return () => {semente=(Math.imul(semente,1664525)+1013904223)>>>0;return semente/4294967296;};
}
function texturaCeu(paleta,rnd,interior) {
    const tela=document.createElement("canvas");tela.width=1024;tela.height=512;
    const ctx=tela.getContext("2d"),ceu=ctx.createLinearGradient(0,0,0,512);
    ceu.addColorStop(0,paleta.alto);ceu.addColorStop(.75,paleta.fundo);ceu.addColorStop(1,paleta.fundo);
    ctx.fillStyle=ceu;ctx.fillRect(0,0,1024,512);
    if (!interior) {
        for(let i=0;i<100;i++){ctx.fillStyle="rgba(255,245,215,"+(.2+rnd()*.58)+")";ctx.beginPath();ctx.arc(rnd()*1024,rnd()*201,.35+rnd()*.9,0,Math.PI*2);ctx.fill();}
        const x=777,y=82,halo=ctx.createRadialGradient(x,y,12,x,y,71);
        halo.addColorStop(0,"rgba(255,230,181,.28)");halo.addColorStop(1,"rgba(255,223,167,0)");
        ctx.fillStyle=halo;ctx.fillRect(x-74,y-74,148,148);ctx.fillStyle=paleta.sol;ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fill();
    }
    const tex=new CanvasTexture(tela);tex.colorSpace=SRGBColorSpace;
    if(!interior){
        // A linha das serras permanece abaixo dos pináculos da Galícia.
        const horizonte=new Image();
        horizonte.onload=()=>{
            ctx.save();ctx.globalAlpha=.84;ctx.drawImage(horizonte,0,0,1024,314);
            const nevoa=ctx.createLinearGradient(0,229,0,314);
            nevoa.addColorStop(0,paleta.fundo+"00");nevoa.addColorStop(1,paleta.fundo);
            ctx.globalAlpha=1;ctx.fillStyle=nevoa;ctx.fillRect(0,229,1024,86);ctx.restore();
            tex.needsUpdate=true;
        };
        horizonte.src=new URL("./modelos/texturas/serras-da-galicia.webp?v=20925268a5a4",import.meta.url).href;
        tex.addEventListener("dispose",()=>{horizonte.onload=null;});
    }
    return tex;
}
function texturaLuz() {
    const t=document.createElement("canvas");t.width=t.height=64;const c=t.getContext("2d"),g=c.createRadialGradient(32,32,1,32,32,32);
    g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.16,"rgba(255,245,215,.61)");g.addColorStop(.49,"rgba(255,219,161,.16)");g.addColorStop(1,"rgba(255,205,148,0)");c.fillStyle=g;c.fillRect(0,0,64,64);
    return new CanvasTexture(t);
}

// Concentra a cantaria, a vegetação e o mobiliário em poucas chamadas de desenho no celular.
function superficieDePedra() {
    const t=document.createElement("canvas");t.width=t.height=128;
    const ctx=t.getContext("2d"),pixels=ctx.createImageData(128,128),rnd=aleatorio(1780);
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
        const j=4*(y*128+x),veio=Math.sin(x*.06+Math.sin(y*.07)*1.3),v=221+Math.round(veio*5+rnd()*25);
        pixels.data.set([v,v-2,v-3,255],j);
    }
    ctx.putImageData(pixels,0,0);
    ctx.globalAlpha=.17;ctx.strokeStyle="#7e7570";
    for(let i=0;i<14;i++){const x=rnd()*128,y=rnd()*128;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4+rnd()*17,y+1+rnd()*3);ctx.stroke();}
    const tex=new CanvasTexture(t);tex.colorSpace=SRGBColorSpace;return tex;
}
// Janelas e reflexos compartilham lotes por textura, mesmo quando há dezenas de vãos.
function vidraria(cena){
    const arte=criarVitrais(),lotes=new Map(),materiais=[];
    function vidro(map,pontos,projetado=false){
        if(!lotes.has(map)){
            const material=new MeshBasicMaterial({map,side:DoubleSide,transparent:true,
                alphaTest:projetado?0:.18,opacity:projetado?.48:1,depthWrite:!projetado});
            lotes.set(map,{material,pos:[],uv:[]});materiais.push(material);
        }
        const {pos,uv}=lotes.get(map),uvs=[[0,0],[1,0],[1,1],[0,1]];
        for(const i of [0,1,2,0,2,3]){pos.push(...pontos[i]);uv.push(...uvs[i]);}
    }
    function painel(map,x,y,z,l,h,lado){
        const ponto=(a,b)=>lado?[x,y+b,z+a]:[x+a,y+b,z];
        vidro(map,[ponto(-l/2,0),ponto(l/2,0),ponto(l/2,h),ponto(-l/2,h)]);
    }
    return {
        janela(i,x,y,z,l,h,lado=false){painel(arte.lancetas[i%3],x,y,z,l,h,lado);},
        rosa(x,y,z,r,lado=false){painel(arte.rosa,x,y-r,z,r*2,r*2,lado);},
        projetar(i,pontos){vidro(arte.projecoes[i%3],pontos,true);},
        revelar(forca){for(const mat of materiais)if(!mat.depthWrite)mat.opacity=.48+.40*forca;},
        fechar(){
            for(const {material,pos,uv} of lotes.values()){
                const geo=new BufferGeometry();geo.setAttribute("position",new Float32BufferAttribute(pos,3));
                geo.setAttribute("uv",new Float32BufferAttribute(uv,2));geo.computeBoundingSphere();cena.add(new Mesh(geo,material));
            }
        },
        destruir(){for(const mat of materiais)mat.map=null;arte.destruir();}
    };
}
function oficina(cena) {
    const geos={
        caixa:new BoxGeometry(1,1,1), coluna:new CylinderGeometry(1,1,1,10),
        cone:new CylinderGeometry(.015,1,1,7), pinha:new IcosahedronGeometry(1,0), bola:new SphereGeometry(1,10,8),
        anel:new TorusGeometry(1,.12,6,22)
    };
    const tinta=new MeshStandardMaterial({roughness:.83,metalness:.08,flatShading:true});
    const cantaria=new MeshStandardMaterial({map:superficieDePedra(),roughness:.96,metalness:.01});
    const blocoTalhado=superficieDePedra();blocoTalhado.wrapS=blocoTalhado.wrapT=RepeatWrapping;
    const argamassa=new MeshStandardMaterial({map:blocoTalhado,bumpMap:blocoTalhado,bumpScale:.047,vertexColors:true,roughness:.93,side:DoubleSide});
    cantaria.bumpMap=cantaria.map;cantaria.bumpScale=.019;
    const amostra=new Image();
    function aplicarAmostra(){
        // A mesma textura serve a cada laje, cuja cor e tamanho variam pela instância.
        const t=cantaria.map.image,ctx=t.getContext("2d");
        t.width=t.height=256;
        ctx.drawImage(amostra,32,25,163,79,0,0,256,256);
        const pixel=ctx.getImageData(0,0,256,256);
        for(let j=0;j<pixel.data.length;j+=4){
            const l=pixel.data[j]*.3+pixel.data[j+1]*.59+pixel.data[j+2]*.11;
            const v=214+(l-161)*.95;
            pixel.data[j]=v+4;pixel.data[j+1]=v+1;pixel.data[j+2]=v;
        }
        ctx.putImageData(pixel,0,0);cantaria.map.needsUpdate=true;
        const tela=blocoTalhado.image;tela.width=tela.height=512;
        const mural=tela.getContext("2d");mural.drawImage(amostra,0,0,512,512);
        blocoTalhado.needsUpdate=true;
    }
    amostra.addEventListener("load",aplicarAmostra,{once:true});
    amostra.src=new URL("./modelos/texturas/cantaria.webp?v=20925268a5a4",import.meta.url).href;
    argamassa.addEventListener("dispose",()=>amostra.removeEventListener("load",aplicarAmostra));
    const brilho=new MeshBasicMaterial({toneMapped:false});
    const formas=new Map(), aux=new Object3D(), vetor=new Vector3(), cima=new Vector3(0,1,0);
    const pos=[],cores=[],uvPedra=[];
    function anotar(tipo,cor,aceso){
        const chave=tipo+(aceso==="pedra"?"-pedra":aceso?"-luz":"");
        if(!formas.has(chave))formas.set(chave,{geo:geos[tipo],material:aceso==="pedra"?cantaria:aceso?brilho:tinta,itens:[]});
        aux.updateMatrix();formas.get(chave).itens.push([aux.matrix.clone(),new Color(cor)]);
    }
    function objeto(tipo,x,y,z,a,b,c,cor,rx=0,ry=0,rz=0,aceso=false) {
        aux.position.set(x,y,z);aux.rotation.set(rx,ry,rz);aux.scale.set(a,b,c);anotar(tipo,cor,aceso);
    }
    function viga(x1,y1,z1,x2,y2,z2,r,cor,redonda=false) {
        vetor.set(x2-x1,y2-y1,z2-z1);const comprimento=vetor.length();if(!comprimento)return;
        aux.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);aux.quaternion.setFromUnitVectors(cima,vetor.normalize());
        aux.scale.set(r,comprimento,r);anotar(redonda?"coluna":"caixa",cor,false);
    }
    function face(a,b,c,d,cor) {
        const tom=new Color(cor);
        const ab=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),ad=new Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
        const normal=ab.cross(ad),horizontal=Math.abs(normal.y)>Math.max(Math.abs(normal.x),Math.abs(normal.z));
        const lateral=Math.abs(normal.x)>Math.abs(normal.z);
        for(const v of [a,b,c,a,c,d]){
            pos.push(...v);cores.push(tom.r,tom.g,tom.b);
            uvPedra.push((lateral&&!horizontal?v[2]:v[0])*.37,(horizontal?v[2]:v[1])*.37);
        }
    }
    function fechar(){
        if(!formas.has("caixa-pedra")){cantaria.map.dispose();cantaria.dispose();}
        for(const {geo,material,itens} of formas.values()){
            const grupo=new InstancedMesh(geo,material,itens.length);
            itens.forEach(([m,cor],i)=>{grupo.setMatrixAt(i,m);grupo.setColorAt(i,cor);});
            grupo.computeBoundingSphere();cena.add(grupo);
        }
        if(pos.length){
            const geo=new BufferGeometry();geo.setAttribute("position",new Float32BufferAttribute(pos,3));geo.setAttribute("color",new Float32BufferAttribute(cores,3));
            geo.setAttribute("uv",new Float32BufferAttribute(uvPedra,2));geo.computeVertexNormals();
            cena.add(new Mesh(geo,argamassa));
        }
    }
    return {objeto,viga,face,fechar};
}
export function construirCenario(cena,indice,pisos,pontoFinal) {
    const p=tons[indice],rnd=aleatorio(107+indice*37),of=oficina(cena),o=of.objeto,viga=of.viga,vidros=vidraria(cena);
    const ceu=texturaCeu(p,rnd,indice===3||indice===4);cena.background=ceu;
    const madeira=["#60402f","#78523b","#8d6140","#92694b"],ouro="#c59a55",ferro="#393d44",cal="#b3a69a";
    const pedra=()=>p.pedra[Math.floor(rnd()*p.pedra.length)];
    const final=-pisos.at(-1).fim, madeiraDoPiso=indice===1, lanternas=[], moveis=[];
    const atlasLuz=texturaLuz(),matHalo=new SpriteMaterial({map:atlasLuz,color:p.luz,transparent:true,opacity:.48,depthWrite:false});
    const caixa=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>o("caixa",x,y,z,w,h,d,c,rx,ry,rz);
    const col=(x,y,z,r,h,c)=>o("coluna",x,y,z,r,h,r,c);
    const pin=(x,y,z,r,h,c)=>o("cone",x,y,z,r,h,r,c);
    const bola=(x,y,z,w,h,d,c)=>o("bola",x,y,z,w,h,d,c);
    function halo(x,y,z,s,mat=matHalo){
        const a=new Sprite(mat);a.position.set(x,y,z);a.scale.setScalar(s);cena.add(a);return a;
    }
    function lanterna(x,y,z,poste=true){
        if(poste){col(x,y+.55,z,.065,1.1,ferro);col(x,y+.09,z,.17,.18,pedra());}
        const base=y+(poste?1.1:0);
        caixa(x,base+.025,z,.37,.07,.37,ferro);pin(x,base+.57,z,.35,.28,ferro);
        o("caixa",x,base+.235,z,.22,.36,.22,p.luz,0,0,0,true);
        for(const dx of [-.14,.14])for(const dz of [-.14,.14])caixa(x+dx,base+.245,z+dz,.035,.39,.035,ferro);
        lanternas.push(halo(x,base+.25,z,1.37));
    }
    function pilar(x,y,z,h,r=.28){
        caixa(x,y+.13,z,r*3.1,.26,r*3.1,pedra());col(x,y+.32,z,r*1.28,.16,cal);
        col(x,y+h*.48,z,r,h*.83,pedra());
        for(const [dx,dz] of [[r*.72,0],[-r*.72,0],[0,r*.72],[0,-r*.72]])col(x+dx,y+h*.49,z+dz,r*.45,h*.76,pedra());
        col(x,y+h-.24,z,r*1.24,.16,pedra());caixa(x,y+h-.07,z,r*2.9,.18,r*2.9,cal);
    }
    function arco(x,y,z,w,h,lado=false,esp=.28,fundo=.48) {
        const centro=(h*h-w*w)/(2*w),r=w+centro,termino=Math.acos(-centro/r);
        const local=(u,v,d)=>lado?[x+d,y+v,z+u]:[x+u,y+v,z+d];
        for(const sinal of [-1,1])for(let i=0;i<8;i++){
            const a=Math.PI+(termino-Math.PI)*(i/8),b=Math.PI+(termino-Math.PI)*((i+1)/8);
            const uv=(ang,rr,d)=>local(sinal*(centro+rr*Math.cos(ang)),rr*Math.sin(ang),d);
            const f=fundo*.5;const v=[uv(a,r,-f),uv(b,r,-f),uv(b,r+esp,-f),uv(a,r+esp,-f),uv(a,r,f),uv(b,r,f),uv(b,r+esp,f),uv(a,r+esp,f)];
            const c=i%3===0?cal:pedra();
            for(const k of [[0,1,2,3],[4,5,6,7],[0,4,5,1],[2,6,7,3]])of.face(v[k[0]],v[k[1]],v[k[2]],v[k[3]],c);
        }
    }
    function arvore(x,y,z,t,folha){
        col(x,y+.65*t,z,.15*t,1.3*t,"#52443d");
        if(folha){for(const [dx,dy,dz,s] of [[0,2.1,0,1],[-.55,1.7,.1,.65],[.4,1.87,-.35,.76]])o("pinha",x+dx*t,y+dy*t,z+dz*t,s*t,1.05*s*t,s*t,p.floresta);}
        else for(let j=0;j<3;j++)pin(x,y+(1.1+j*.65)*t,z,(1.05-j*.2)*t,(1.65-j*.13)*t,j%2?p.floresta:"#355047");
    }
    function torre(x,y,z,t,sino=false){
        const w=2.2*t,h=5*t;caixa(x,y+h*.5,z,w,h,w,pedra());caixa(x,y+h-.2*t,z,w*1.13,.35*t,w*1.13,cal);
        for(const sinal of [-1,1])for(const outro of [-1,1]){
            caixa(x+sinal*w*.43,y+h+.77*t,z+outro*w*.43,.25*t,1.54*t,.25*t,pedra());
        }
        if(sino){col(x,y+h+.8*t,z,.42*t,.64*t,"#ad814a");pin(x,y+h+.51*t,z,.55*t,.4*t,ouro);}
        caixa(x,y+h+1.62*t,z,1.09*w,.23*t,w*1.09,pedra());
        o("cone",x,y+h+3.05*t,z,w*.87,2.85*t,w*.87,"#494458",0,Math.PI/4,0);
        pin(x,y+h+4.63*t,z,.11*t,.55*t,ouro);
        for(const dx of [-.47,.47])for(const dz of [-.47,.47]){
            const bx=x+w*dx,bz=z+w*dz;
            col(bx,y+h+1.91*t,bz,.095*t,.55*t,cal);
            pin(bx,y+h+2.36*t,bz,.155*t,.55*t,pedra());
        }
        for(const sy of [1.3,2.95]){
            caixa(x,y+sy*t,z+w*.504,.23*t,.72*t,.025,"#39333f");caixa(x+w*.505,y+sy*t,z,.026,.72*t,.23*t,"#39333f");
        }
    }
    function casa(x,y,z,t){
        caixa(x,y+.69*t,z,2*t,1.38*t,2.4*t,p.casa);
        for(const sinal of [-1,1])caixa(x+sinal*.50*t,y+1.65*t,z,1.28*t,.15*t,2.68*t,"#6d5460",0,0,sinal*-.48);
        caixa(x-.4*t,y+.8*t,z+1.21*t,.34*t,.42*t,.04*t,p.luz);caixa(x+.43*t,y+.46*t,z+1.21*t,.4*t,.92*t,.04*t,"#453b43");
    }
    function rosacea(x,y,z,t,lado=false){
        vidros.rosa(x,y,z,t,lado);
        o("anel",x,y,z,t*1.019,t*1.019,t*.27,cal,0,lado?Math.PI/2:0);
    }
    function estatua(x,y,z,t){
        caixa(x,y+.15*t,z,.9*t,.3*t,.85*t,cal);o("cone",x,y+.9*t,z,.43*t,1.4*t,.34*t,pedra());
        bola(x,y+1.73*t,z,.24*t,.30*t,.24*t,cal);bola(x,y+1.48*t,z,.46*t,.23*t,.29*t,pedra());
        caixa(x+.13*t,y+1.17*t,z+.28*t,.32*t,.38*t,.1*t,"#a09486",.12,-.12,-.18);
        viga(x-.36*t,y+1.40*t,z,x-.07*t,y+1.13*t,z+.2*t,.17*t,cal);
        for(let k=-2;k<=2;k++){
            viga(x+k*.07*t,y+.46*t,z+.25*t,x+k*.043*t,y+1.24*t,z+.23*t,.042*t,cal,true);
        }
        bola(x,y+1.83*t,z-.04*t,.256*t,.23*t,.225*t,pedra());
        bola(x,y+1.715*t,z+.215*t,.052*t,.069*t,.068*t,cal);
    }
    function horizonte(){
        for(let j=0;j<19;j++){
            const x=(j-9)*5.1,z=final-18-rnd()*9;
            o("pinha",x,-5.8,z,3.8+rnd()*4,4+rnd()*4,4+rnd()*4,p.floresta);
            if(j%2)casa(x,-.9,z+3,.8+rnd()*.45);
        }
        torre(-2.8,-.7,final-17,1.18,true);torre(2.8,-.7,final-17,1.18,true);
        caixa(0,2.03,final-17,4.4,5.42,3.9,p.casa);rosacea(0,3.3,final-14.99,.85);
        o("cone",0,5.75,final-17,3.35,2.35,3.4,"#625a6a",0,Math.PI/4);
        for(let i=-1;i<=1;i++)vidros.janela(i+1,i*.83,.54,final-14.97,.49,1.56);
        for(const dx of [-1.82,1.82]){
            caixa(dx,2.9,final-14.94,.27,5.1,.59,cal);
            pin(dx,5.75,final-14.94,.24,1.0,"#6e6271");
        }
    }
    horizonte();
    const ultimo=pisos.at(-1),meio=Math.floor(pisos.length/2);
    for(const [i,piso] of pisos.entries()){
        const {x,y,inicio,fim,largura}=piso,z=-(inicio+fim)/2,dist=fim-inicio,w=largura;
        if(madeiraDoPiso){
            const n=Math.ceil(dist/.32);
            for(let j=0;j<n;j++)caixa(x,y-.075,-inicio-dist*(j+.5)/n,w,.15,dist/n-.013,madeira[Math.floor(rnd()*madeira.length)]);
            for(const dx of [-w*.42,w*.42]){caixa(x+dx,y-.27,z,.28,.39,dist+.20,madeira[0]);col(x+dx,y-2.7,-inicio-.5,.16,5.45,madeira[1]);col(x+dx,y-2.7,-fim+.5,.16,5.45,madeira[1]);}
        }else{
            caixa(x,y-.62,z,w,1.05,dist,p.pedra[0]);const nx=Math.ceil(w/.91),nz=Math.ceil(dist/.75);
            for(let j=0;j<nz;j++){
                // Meias juntas alternadas nas bordas fazem cada piso parecer assentado à mão.
                const a=x-w/2,b=x+w/2,passo=w/nx,desloc=(j%2)*passo*.5;
                for(let k=-1;k<nx;k++){
                    const esq=Math.max(a,a+desloc+k*passo),dir=Math.min(b,a+desloc+(k+1)*passo);
                    if(dir-esq>.04)o("caixa",(esq+dir)/2,y-.055,-inicio-dist*(j+.5)/nz,dir-esq-.016,.11,dist/nz-.016,pedra(),0,0,0,"pedra");
                }
            }
            for(const s of [-1,1]){
                caixa(x+s*(w/2-.1),y+.065,z,.21,.13,dist,cal);
                if(indice===0||indice===5){
                    for(const d of [inicio+.35,fim-.35]){caixa(x+s*(w/2-.14),y+.36,-d,.32,.72,.35,cal);pin(x+s*(w/2-.14),y+.79,-d,.25,.24,pedra());}
                    caixa(x+s*(w/2-.14),y+.39,z,.15,.12,Math.max(.1,dist-.6),p.pedra[0]);
                }
            }
        }
        // Cavilhas de latão e um motivo em V indicam o eixo do próximo pouso.
        if(i!==pisos.length-1){
            const dest=pisos[i+1],dir=Math.sign(dest.x-x);
            for(const delta of [-.23,.23])viga(x+delta,y+.026,-fim+.90,x+dir*.07,y+.026,-fim+.54,.058,ouro);
        }
        if(i===0 || i===meio){
            const bx=x-w*.5+.37,bz=-inicio-(i===0?.58:1.05);
            col(bx,y+1.02,bz,.055,2.04,"#80593c");pin(bx,y+2.08,bz,.095,.17,ouro);
            const tecido=new Mesh(new BoxGeometry(.55,.36,.028),new MeshStandardMaterial({color:i===meio?"#b65749":"#79505b"}));
            tecido.position.set(bx+.29,y+1.81,bz);cena.add(tecido);moveis.push({tipo:"bandeira",m:tecido});
        }
        lanterna(x+w/2-.33,y,-fim+.47);
    }
    if(indice===0){
        caixa(0,-2.85,final*.5,140,.16,130,"#486f78");
        for(let i=0;i<155;i++){const x=(rnd()-.5)*69,z=7-rnd()*(Math.abs(final)+21);caixa(x,-2.747,z,.21+rnd()*1.5,.015,.035+rnd()*.06,i%3?"#647f86":"#8ba6a2");}
        for(const s of [-1,1])for(let j=0;j<8;j++){
            const z=5-j*5-rnd()*2,x=s*(8+rnd()*3);
            o("pinha",x,-3.10,z,3.5,1.7,4.8,p.floresta);
            arvore(x,-1.6,z,.94+rnd()*.8,j%3===0);if(j%4===1)casa(x+s*2,-1.9,z-2.6,.84);
        }
        for(const f of pisos){
            const z=-(f.inicio+f.fim)/2;
            for(const s of [-1,1])pilar(f.x+s*(f.largura*.5-.33),-2.75,z,2.23,.34);
            arco(f.x,-2.3,z,f.largura*.44,1.85,false,.28,.8);
        }
    }
    if(indice===1){
        caixa(0,-4.95,final*.5,130,.65,134,"#765f55");
        for(let j=0;j<8;j++){
            const z=2-j*4.55;pilar(-6.05,-4.65,z,7.2,.45);arco(-6.05,2.46,z-2.28,2.14,2.7,true);
            const x=6.05;for(const xx of [x,x+2.2]){col(xx,.4,z,.11,9.9,madeira[1]);caixa(xx,2.4,z-2.3,.2,.26,4.6,madeira[0]);}
            viga(x,-1,z,x,2.3,z-4.55,.16,madeira[1]);viga(x,2.3,z,x,-1,z-4.55,.16,madeira[1]);caixa(x+1.1,2.55,z-2.25,2.85,.19,4.55,madeira[1]);
            if(j%2===0){casa(-10,-4.65,z,.95);lanterna(x,2.55,z);}
        }
        for(const s of [-1,1]){viga(4+s*1.1,-4.6,-7,4,4,-7,.24,madeira[0]);}
        caixa(4.5,4.2,-7,6,.28,.3,madeira[1]);viga(4,1.8,-7,6.7,4.2,-7,.2,madeira[0]);
    }
    if(indice===2){
        caixa(0,-2.35,final*.5,120,.35,125,"#66775f");
        for(const s of [-1,1]){
            const x=s*7.20;
            for(let j=0;j<8;j++){
                const z=4-j*4.5;
                pilar(x,-1.6,z,3.5,.31);arco(x,1.84,z-2.25,2.08,2.47,true);
                canteiro(s*4.78,-2.10,z-2.1);arvore(s*9,-1.75,z-1.3,1+j%3*.19,true);
            }
            caixa(x,4.7,final*.5,2.2,.44,Math.abs(final)+13,"#645964");
        }
    }
    function canteiro(x,y,z){caixa(x,y+.15,z,1.45,.32,3.25,cal);caixa(x,y+.34,z,1.29,.18,3.03,"#556c50");for(let j=0;j<7;j++)o("bola",x+(rnd()-.5),y+.54,z+(rnd()-.5)*2.6,.13,.1,.13,j%2?"#ba80a0":"#c7aa72");}
    if(indice===3||indice===4){
        for(const s of [-1,1]){
            const x=s*5.90;
            const fundo=final-8,frente=8,xx=x+s*.10;
            of.face([xx,-3.2,frente],[xx,-3.2,fundo],[xx,8.3,fundo],[xx,8.3,frente],"#d4c6c0");
            caixa(x+s*.67,2.8,final*.5,1.1,10,Math.abs(final)+16,p.pedra[0]);
            for(let j=0;j<8;j++){
                const z=3-j*4.5;pilar(x,-1.9,z,4.5,.4);arco(x,2.52,z-2.25,2.14,3.0,true,.32,.72);
                if(indice===3){
                    rosacea(x-s*.24,4.34,z-2.25,.83,true);
                    for(let k=-1;k<=1;k++){
                        const centro=z-2.25+k*.74;
                        vidros.janela(j+k+1,x-s*.20,.25,centro,.67,3.08,true);
                        arco(x-s*.17,2.21,centro,.36,1.13,true,.085,.15);
                        col(x-s*.17,1.45,centro+.35,.069,2.47,cal);
                    }
                }else{
                    const centro=z-2.25;
                    estatua(x-s*.37,-.35,centro,1.18);lanterna(x-s*.61,-.48,z-.57);
                    arco(x-s*.57,1.97,centro,.70,1.05,true,.12,.53);
                    for(const d of [-.69,.69]){
                        col(x-s*.53,.90,centro+d,.085,2.24,cal);pin(x-s*.53,2.51,centro+d,.13,.55,cal);
                    }
                }
            }
        }
        for(let j=0;j<5;j++){
            const z=3-j*7.5;arco(0,2.5,z,5.66,5.35,false,.3,.50);
            if(indice===4 && j%2===0)arco(0,2.52,z-.36,5.18,5.25,false,.22,.5);
        }
        // Os vãos revelam o pavimento da cripta e os pilares sob as passarelas.
        caixa(0,-3.3,final*.5,13,.37,Math.abs(final)+17,"#4e4852");
        for(const piso of pisos){
            for(const s of [-1,1]){
                const x=piso.x+s*(piso.largura*.48-.2),z=-(piso.fim+piso.inicio)/2;
                pilar(x,-3.15,z,2.21+piso.y,.28);
                if(indice===3)col(x,-2.96,z,.54,.20,cal);
            }
        }
        for(let j=0;j<6;j++){
            const z=5-j*5.7;
            for(const s of [-1,1]){
                viga(s*5.92,2.75,z-1.95,s*3.40,6.21,z-.79,.19,p.pedra[1],true);
                viga(s*3.40,6.21,z-.79,0,7.69,z+.72,.14,cal,true);
                viga(s*5.92,2.75,z+2.3,s*3.40,6.21,z+1.59,.19,p.pedra[1],true);
                viga(s*3.40,6.21,z+1.59,0,7.69,z+.72,.14,cal,true);
            }
            col(0,7.67,z+.72,.25,.20,ouro);
        }
        caixa(0,8.3,final*.5,14,.4,Math.abs(final)+16,"#413c4b");
        of.face([-6.5,-2.8,final-2.38],[6.5,-2.8,final-2.38],[6.5,8.3,final-2.38],[-6.5,8.3,final-2.38],"#cbbeba");
        caixa(0,3.0,final-2.8,13,10,.8,p.pedra[1]);rosacea(0,5.30,final-2.34,1.63);
    }
    if(indice===5){
        for(const s of [-1,1])for(let j=0;j<8;j++){
            const z=5-j*4.7,x=s*(7.6+rnd()*2.3);casa(x,-4.5,z,1.8+rnd()*.65);
            if(j%3===1)torre(x,-3.5,z,.83+rnd()*.21,true);
        }
        for(const s of [-1,1]){torre(s*4.25,ultimo.y-2.8,final-.73,1.11,true);}
    }
    const inicial=pisos[0],interacao={x:inicial.x-inicial.largura*.36,y:inicial.y,z:-inicial.inicio-2.75};
    const at=interacao;
    col(at.x,at.y+.18,at.z,.38,.36,p.pedra[1]);col(at.x,at.y+.42,at.z,.27,.17,cal);
    const baseInterativa=new Group();baseInterativa.position.set(at.x,at.y+.81,at.z);cena.add(baseInterativa);
    const dinam=(pai,geo,cor,x,y,z,brilha=false)=>{
        const m=new Mesh(geo,brilha?new MeshBasicMaterial({color:cor}):new MeshStandardMaterial({color:cor,roughness:.55,metalness:.28}));
        m.position.set(x,y,z);pai.add(m);return m;
    };
    const cubo=new BoxGeometry(1,1,1);
    const bloco=(pai,x,y,z,a,b,c,cor)=>{const m=dinam(pai,cubo,cor,x,y,z);m.scale.set(a,b,c);return m;};
    const roda=new TorusGeometry(.34,.041,7,22);
    if(indice===1||indice===5){dinam(baseInterativa,roda,ouro,0,0,0);for(let j=0;j<3;j++)bloco(baseInterativa,0,0,0,.65,.045,.05,ouro).rotation.z=j*Math.PI/3;}
    else if(indice===0){
        dinam(baseInterativa,new CylinderGeometry(.36,.19,.22,9),ouro,0,-.14,0);
        dinam(baseInterativa,new CylinderGeometry(.01,.16,.4,7),p.luz,0,.10,0,true);
    }else if(indice===2){
        dinam(baseInterativa,new CylinderGeometry(.44,.29,.17,12),cal,0,-.12,0);
        dinam(baseInterativa,new CylinderGeometry(.37,.37,.04,12),"#6798a0",0,-.03,0);
        dinam(baseInterativa,new IcosahedronGeometry(.16,0),ouro,0,.09,0);
    }else{dinam(baseInterativa,new IcosahedronGeometry(.23,0),p.luz,0,0,0,true);}
    const sinal=halo(at.x,at.y+.92,at.z,.8);
    let rodaGrua,corda,carga,sino;
    const agua=[],fachos=[];
    if(indice===1){
        rodaGrua=new Group();rodaGrua.position.set(4.1,3,-6.74);cena.add(rodaGrua);
        dinam(rodaGrua,new TorusGeometry(.88,.10,6,28),madeira[1],0,0,0);
        for(let j=0;j<5;j++)bloco(rodaGrua,0,0,0,1.65,.09,.1,madeira[2]).rotation.z=j*Math.PI/5;
        corda=bloco(cena,7.12,1.75,-7,.045,5,.045,ouro);
        carga=bloco(cena,7.12,-.9,-7,2.15,.32,.45,madeira[1]);
    }
    if(indice===2){
        for(let j=0;j<9;j++){
            const gota=dinam(cena,new SphereGeometry(.052,6,5),"#bce6dd",at.x,at.y,at.z,true);
            gota.visible=false;agua.push(gota);
        }
    }
    if(indice===3){
        for(const [i,piso] of pisos.entries()){
            const x=piso.x,z=-(piso.inicio+piso.fim)/2,y=piso.y+.022;
            vidros.projetar(i,[[x+1.69,y,z-.68],[x+1.78,y,z+.52],[x-1.30,y,z+1.42],[x-1.62,y,z+.16]]);
        }
    }
    if(indice===4){
        for(const s of [-1,1])for(let j=0;j<6;j++){
            const foco=halo(s*5.36,1.31,.75-j*4.5,1.53);foco.visible=false;fachos.push(foco);
        }
    }
    if(indice===5){
        const bx=4.3,bz=-6.2;
        for(const s of [-1,1])caixa(bx+s*.80,1.63,bz,.18,4.4,.18,madeira[1]);
        caixa(bx,3.8,bz,1.95,.2,.24,madeira[0]);o("cone",bx,4.33,bz,1.44,.97,1.44,"#685364",0,Math.PI/4);
        sino=new Group();sino.position.set(bx,3.7,bz);cena.add(sino);
        dinam(sino,new CylinderGeometry(.32,.57,.76,14),"#b98747",0,-.52,0);
        dinam(sino,new CylinderGeometry(.58,.65,.13,14),ouro,0,-.94,0);
        dinam(sino,new SphereGeometry(.13,8,6),"#554a3c",0,-1.12,0);
    }
    // O nicho enquadra o objeto, mas deixa seu interior livre para a aproximação.
    const r=pontoFinal, larguraArco=1.08;
    pilar(r.x-larguraArco,r.y,r.z-.39,1.44,.16);pilar(r.x+larguraArco,r.y,r.z-.39,1.44,.16);
    arco(r.x,r.y+1.44,r.z-.39,larguraArco,1.42,false,.19,.41);
    col(r.x,r.y+.1,r.z,.61,.2,cal);col(r.x,r.y+.38,r.z,.28,.49,ouro);col(r.x,r.y+.65,r.z,.47,.11,cal);
    const rel=new Group();rel.position.set(r.x,r.y+1.14,r.z);cena.add(rel);
    function haste(x1,y1,x2,y2,cor,raio=.035){
        const m=dinam(rel,new CylinderGeometry(raio,raio,Math.hypot(x2-x1,y2-y1),7),cor,(x1+x2)/2,(y1+y2)/2,0);
        m.rotation.z=-Math.atan2(x2-x1,y2-y1);return m;
    }
    if(indice===0){
        for(let i=-3;i<=3;i++){const m=dinam(rel,new SphereGeometry(1,9,7),"#f9ce90",i*.054,.06,0);m.scale.set(.07,.22-.008*Math.abs(i),.065);m.rotation.z=-i*.17;}
    }else if(indice===1){haste(0,.26,-.22,-.23,ouro);haste(0,.26,.22,-.23,ouro);haste(-.13,-.01,.13,-.01,p.luz);}
    else if(indice===2){const an=dinam(rel,roda,ouro,0,.14,0);an.scale.setScalar(.49);haste(0,.02,0,-.32,ouro);haste(0,-.27,.13,-.27,ouro);}
    else if(indice===3){const m=dinam(rel,new IcosahedronGeometry(.28,0),p.luz,0,0,0,true);m.scale.set(.82,1.37,.4);}
    else if(indice===4){for(let j=0;j<7;j++){const ang=j*Math.PI*2/7,m=dinam(rel,new SphereGeometry(.118,8,6),p.luz,Math.sin(ang)*.14,Math.cos(ang)*.14,0);m.scale.set(.8,1.18,.5);}}
    else {for(let j=0;j<8;j++){const a=j*Math.PI/4;haste(0,0,Math.sin(a)*(j%2?.17:.32),Math.cos(a)*(j%2?.17:.32),p.luz,.043);}}
    halo(r.x,r.y+1.14,r.z,.9);
    of.fechar();vidros.fechar();
    let ativado=false,tempoAtivacao=0;
    return {destruir:vidros.destruir,paleta:p,interacao,acao:respostas[indice][0],resposta:respostas[indice][1],
        ativar(){ativado=true;matHalo.opacity=.85;for(const m of [...agua,...fachos])m.visible=true;},
        animar(t,reduz){
            if(!ativado)tempoAtivacao=t;
            const decorrido=ativado?Math.max(0,t-tempoAtivacao):0;
            const acao=ativado?(reduz?1:Math.min(1,decorrido/2.1)):0;
            if(indice===3 && ativado)vidros.revelar(acao);
            if(rodaGrua){
                rodaGrua.rotation.z=-acao*3.4;carga.position.y=-.9+acao*2.25;
                corda.scale.y=4.94-acao*2.25;corda.position.y=4.2-corda.scale.y/2;
            }
            if(ativado)agua.forEach((m,i)=>{
                const a=i*Math.PI*2/agua.length,v=reduz?.42:((decorrido*.75+i/agua.length)%1);
                m.position.set(at.x+Math.cos(a)*v*.33,at.y+.89+4*v*(1-v)*.37,at.z+Math.sin(a)*v*.33);
            });
            if(sino)sino.rotation.z=reduz?0:Math.sin(decorrido*4.5)*Math.exp(-decorrido*.31)*.56;
            if(reduz)return;
            rel.position.y=r.y+1.14+Math.sin(t*2)*.08;rel.rotation.y=Math.sin(t*.85)*.35;
            sinal.scale.setScalar(ativado?1.7+.09*Math.sin(t*8):.75+.11*Math.sin(t*2.4));
            baseInterativa.rotation.z=ativado&&(indice===1||indice===5)?acao*2.9:0;
            for(const {m} of moveis)m.rotation.y=Math.sin(t*2.4+m.position.z)*.16;
            for(let i=0;i<lanternas.length;i++)lanternas[i].scale.setScalar((ativado?1.72:1.32)+.055*Math.sin(t*6+i));
        },ceu,atlasLuz};
}
