import {
    BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh,
    MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3
} from "./vendor/three-0.187.0.js?v=20925268a5a4";

function graveto(pinheiro,random) {
    const tela=document.createElement("canvas");tela.width=tela.height=256;
    const c=tela.getContext("2d");
    const verdes=pinheiro?["#566858","#566e57","#758261","#87966c"]:["#56633b","#6c7848","#879552","#97a65b","#a8ae68"];
    function broto(x,y,a,escala,nivel){
        const fimX=x+Math.sin(a)*escala,fimY=y-Math.cos(a)*escala;
        c.lineCap="round";c.strokeStyle=pinheiro?"#645841":"#62503c";c.lineWidth=Math.max(.7,escala*.065);
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(a)*escala*.65,y-escala*.45,fimX,fimY);c.stroke();
        if(nivel>0){
            broto(fimX,fimY,a+(random()-.5)*.46,escala*.65,nivel-1);
            for(const lado of [-1,1]){
                const t=.43+random()*.30;
                broto(x+(fimX-x)*t,y+(fimY-y)*t,a+lado*(.44+random()*.48),escala*(.50+random()*.21),nivel-1);
            }
        }
        if(nivel>2)return;
        const n=pinheiro?27:10;
        for(let i=0;i<n;i++){
            const t=random(),lado=i%2?1:-1;
            const xx=x+(fimX-x)*t,yy=y+(fimY-y)*t;
            const ang=a+lado*(.48+random()*.95),tam=pinheiro?6+random()*10:4+random()*7;
            c.save();c.translate(xx,yy);c.rotate(ang);c.fillStyle=verdes[Math.floor(random()*verdes.length)];
            c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(tam*(pinheiro?.065:.26),-tam*.46,0,-tam);c.quadraticCurveTo(-tam*(pinheiro?.06:.25),-tam*.55,0,0);c.fill();c.restore();
        }
    }
    for(const lado of [-1,1])broto(128,249,lado*.63,61,4);
    broto(127,255,.09,79,4);
    const textura=new CanvasTexture(tela);textura.colorSpace=SRGBColorSpace;
    return textura;
}

function adicionarGalho(posicoes,cores,uvs,inicio,fim,r0,r1,cor){
    const eixo=fim.clone().sub(inicio).normalize();
    const lateral=new Vector3(0,1,0).cross(eixo);
    if(lateral.lengthSq()<.01)lateral.set(1,0,0);else lateral.normalize();
    const frontal=eixo.clone().cross(lateral).normalize();
    const secao=(p,r,i)=>p.clone().addScaledVector(lateral,Math.cos(i*Math.PI/3)*r).addScaledVector(frontal,Math.sin(i*Math.PI/3)*r);
    const v0=inicio.y/.46,v1=v0+inicio.distanceTo(fim)/.46,largura=2*Math.PI*r0/.34;
    for(let i=0;i<6;i++){
        const a=secao(inicio,r0,i),b=secao(inicio,r0,i+1),c=secao(fim,r1,i+1),d=secao(fim,r1,i);
        const u0=i/6*largura,u1=(i+1)/6*largura;
        uvs.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
        const luz=.90+Math.cos(i)*.10;
        for(const pt of [a,b,c,a,c,d]){
            posicoes.push(pt.x,pt.y,pt.z);cores.push(cor.r*luz,cor.g*luz,cor.b*luz);
        }
    }
}

export function criarBosque(cena,arvores,random,atualizar){
    const copas=[[],[]],posicoes=[],cores=[],uvs=[],matriz=new Object3D(),tom=new Color();
    const cascas=["#e7d6bc","#e0d2b8","#eddfd1","#e0d9cd"];
    for(const [x,z,y,hOriginal] of arvores){
        const h=hOriginal*(1.03+random()*.13),pinheiro=random()<.30?1:0;
        const ang=random()*Math.PI*2, curva=.03+random()*.09, raio=(pinheiro?.24:.32)*h;
        const pe=new Vector3(x,y,z),tronco=proporcao=>new Vector3(x+Math.cos(ang)*curva*h*proporcao,
            y+h*proporcao,z+Math.sin(ang)*curva*h*proporcao);
        const corTronco=new Color(cascas[Math.floor(random()*cascas.length)]);
        const galho=(inicio,fim,r0,r1)=>adicionarGalho(posicoes,cores,uvs,inicio,fim,r0,r1,corTronco);
        galho(pe,tronco(.12),h*.067,h*.046);
        galho(tronco(.12),tronco(.40),h*.046,h*.033);
        galho(tronco(.40),tronco(.69),h*.033,h*.021);
        galho(tronco(.69),tronco(.97),h*.021,h*.004);
        const ramos=pinheiro?25:19;
        for(let j=0;j<ramos;j++){
            const t=(j+.25)/ramos,a=ang+j*2.39996+(random()-.5)*.61;
            const copa=pinheiro ? .30+.65*t : .27+.58*t;
            const r=raio*(pinheiro?(1-.79*t):(.82+.32*Math.sin(t*Math.PI)-.42*t))*(.76+random()*.39);
            const origem=tronco(copa),cotovelo=origem.clone().add(new Vector3(Math.cos(a)*r*.58,h*(pinheiro?.015:.062),Math.sin(a)*r*.58));
            const ponta=origem.clone().add(new Vector3(Math.cos(a)*r,h*(pinheiro?.035:.15),Math.sin(a)*r));
            galho(origem,cotovelo,h*(pinheiro?.01:.018),h*.008);
            galho(cotovelo,ponta,h*.008,h*.002);
            // A copa é formada por ramos volumétricos orientados a vários azimutes.
            const largura=(pinheiro?.31:.36)*h*(.76+random()*.42)*(1-.4*t);
            const altura=largura*(pinheiro?.73:.94);
            for(let k=0;k<3;k++){
                const pos=cotovelo.clone().lerp(ponta,k*.28);
                matriz.position.set(pos.x,pos.y-.017*h,pos.z);
                matriz.rotation.set((random()-.5)*.65,a+k*1.87+(random()-.5)*.65,(random()-.5)*1.12);
                matriz.scale.set(largura*(.9+random()*.25),altura,1);matriz.updateMatrix();
                const calor=.65+.33*(copa+.12*random()),v=.81+random()*.24;
                tom.setRGB(v*calor*1.02,v*(.85+.15*copa),v*(pinheiro?.82:.70));
                copas[pinheiro].push([matriz.matrix.clone(),tom.clone()]);
            }
        }
    }
    const madeira=new BufferGeometry();
    madeira.setAttribute("position",new Float32BufferAttribute(posicoes,3));
    madeira.setAttribute("color",new Float32BufferAttribute(cores,3));madeira.computeVertexNormals();
    madeira.setAttribute("uv",new Float32BufferAttribute(uvs,2));
    const bruto=new MeshStandardMaterial({color:"#81755f",vertexColors:true,roughness:.98});
    const troncos=new Mesh(madeira,bruto);
    troncos.castShadow=troncos.receiveShadow=true;cena.add(troncos);
    const plano=new PlaneGeometry(1,1);plano.translate(0,.5,0);
    const folhosas=graveto(false,random),agulhas=graveto(true,random);
    let ativa=true;
    const casca=new Image();
    casca.onload=()=>{
        if(!ativa)return;
        const textura=new CanvasTexture(casca);textura.colorSpace=SRGBColorSpace;
        textura.wrapS=textura.wrapT=RepeatWrapping;textura.anisotropy=4;
        bruto.map=bruto.bumpMap=textura;bruto.bumpScale=.007;bruto.color.set("#ffffff");
        bruto.needsUpdate=true;atualizar();
    };
    casca.src=new URL("./modelos/texturas/casca-carvalho.webp?v=20925268a5a4",import.meta.url).href;
    const imagem=new Image();
    imagem.onload=()=>{
        if(!ativa)return;
        const tela=folhosas.image;
        tela.width=tela.height=512;
        const c=tela.getContext("2d");c.clearRect(0,0,tela.width,tela.height);
        c.drawImage(imagem,0,0,tela.width,tela.height);folhosas.needsUpdate=true;atualizar();
    };
    imagem.src=new URL("./modelos/texturas/ramo-carvalho.webp?v=20925268a5a4",import.meta.url).href;
    folhosas.addEventListener("dispose",()=>{ativa=false;imagem.onload=casca.onload=null;});
    copas.forEach((lista,i)=>{
        const m=new MeshStandardMaterial({map:i?agulhas:folhosas,side:DoubleSide,alphaTest:.46,roughness:1,
            emissive:i?0x192317:0x282d1d,emissiveIntensity:.48});
        const inst=new InstancedMesh(plano,m,lista.length);
        lista.forEach(([matrix,color],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,color);});
        inst.castShadow=true;inst.receiveShadow=true;cena.add(inst);
    });
}
