import {
    BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide,
    Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
    MeshStandardMaterial, Object3D, RepeatWrapping, SRGBColorSpace, TorusGeometry, Vector3
} from "../vendor/three-0.187.0.js?v=6a29d2ebbbc4";
import {locais, porta, pilares} from "./geometria.js?v=6a29d2ebbbc4";

import {criarVitrais} from "../vitrais.js?v=6a29d2ebbbc4";

// Uma unidade da planta continua sendo a unidade de colisão e de salvamento.
export const escala = .118;
export const mundoX = x => (x-191)*escala;
export const mundoZ = y => (y-194)*escala;
const tau = 2*Math.PI;

function textura(largura,altura,pintar,repetida=false) {
    const tela=document.createElement("canvas"); tela.width=largura; tela.height=altura;
    pintar(tela.getContext("2d"),largura,altura);
    const t=new CanvasTexture(tela); t.colorSpace=SRGBColorSpace;
    if(repetida)t.wrapS=t.wrapT=RepeatWrapping;
    return t;
}
function silhar(piso) {
    return textura(384,384,(c,w,h)=>{
        const cores=piso?["#7a716e","#837b75","#888078","#726b6b","#817674"]:["#968c88","#a2978b","#a99b8c","#90898a","#a09287"];
        c.fillStyle=piso?"#555054":"#746b69";c.fillRect(0,0,w,h);
        let semente=7229;
        const sorte=()=>{semente=(Math.imul(semente,1664525)+1013904223)>>>0;return semente/4294967296;};
        const linhas=piso?4:8, colunas=piso?4:3, a=h/linhas,l=w/colunas;
        for(let j=0;j<linhas;j++)for(let i=-1;i<colunas;i++){
            const x=i*l+(j%2)*l*.5,y=j*a;
            c.fillStyle=cores[Math.floor(sorte()*cores.length)]; c.fillRect(x+1,y+1,l-2,a-2);
            c.fillStyle="#ddcab244"; c.fillRect(x+2,y+2,l-4,1.4);
            c.fillStyle="#29293945"; c.fillRect(x+2,y+a-3,l-4,1.4);
            for(let k=0;k<65;k++){
                c.fillStyle=sorte()>.5?"#f4dfc010":"#201b3213";
                c.fillRect(x+3+sorte()*(l-9),y+3+sorte()*(a-8),1+sorte()*4,1);
            }
        }
    },true);
}
function mosaico() {
    return textura(160,160,c=>{
        c.translate(80,80);c.beginPath();c.arc(0,0,76,0,tau);c.strokeStyle="#d5af72";c.lineWidth=4;c.stroke();
        c.beginPath();c.arc(0,0,64,0,tau);c.strokeStyle="#796666";c.lineWidth=3;c.stroke();
        for(let k=0;k<8;k++){c.save();c.rotate(k*tau/8);c.beginPath();c.moveTo(4,0);c.lineTo(7,-6);c.lineTo(0,-58);c.lineTo(-7,-6);c.closePath();c.fillStyle=k%2?"#b29479":"#d6b47d";c.fill();c.restore();}
        c.beginPath();c.arc(0,0,10,0,tau);c.fillStyle="#c79a65";c.fill();
    });
}
function oclusao() {
    return textura(96,96,(c,w,h)=>{
        const grad=c.createRadialGradient(w/2,h/2,.5,w/2,h/2,w/2);
        grad.addColorStop(0,"#160e19ed");grad.addColorStop(.22,"#211925b0");
        grad.addColorStop(.55,"#241c273a");grad.addColorStop(1,"#241c2700");
        c.fillStyle=grad;c.fillRect(0,0,w,h);
    });
}
function fachos() {
    return textura(128,256,(c,w,h)=>{
        for(let x=0;x<w;x++){
            const u=x/w,borda=Math.sin(Math.PI*u)**1.5;
            const a=borda*(.23+.1*Math.sin(u*48)+.07*Math.sin(u*83+.7));
            const g=c.createLinearGradient(0,0,0,h);
            g.addColorStop(0,"rgba(195,191,210,"+a*.02+")");
            g.addColorStop(.31,"rgba(182,174,205,"+a*.29+")");
            g.addColorStop(.76,"rgba(215,207,209,"+a*.55+")");
            g.addColorStop(1,"rgba(238,213,190,"+a+")");c.fillStyle=g;c.fillRect(x,0,1,h);
        }
    });
}
function folhaDeCapitel(){
    const frente=[[0,0,.02],[-.55,.26,.47],[-.37,.57,.93],[-.57,.78,1.05],[-.15,.74,1.05],[0,1,.92],
        [.15,.74,1.05],[.57,.78,1.05],[.37,.57,.93],[.55,.26,.47]];
    const meio=[0,.48,.99],vert=[];
    for(let i=0;i<frente.length;i++)vert.push(...frente[i],...frente[(i+1)%frente.length],...meio);
    const geo=new BufferGeometry();geo.setAttribute("position",new Float32BufferAttribute(vert,3));geo.computeVertexNormals();
    return geo;
}
export function construirCatedral(cena,aoTexturizar) {
    const raiz=new Group();cena.add(raiz);
    const geometrias=[],materiais=[],texturas=[];
    const guardada=t=>{texturas.push(t);return t;};
    function superficie(cor,props={}) {
        const m=new MeshStandardMaterial({color:cor,roughness:.88,side:DoubleSide,...props}); materiais.push(m);return m;
    }
    function iluminada(props) {const m=new MeshBasicMaterial({side:DoubleSide,...props});materiais.push(m);return m;}
    const parede=superficie(0xffefdc,{map:guardada(silhar(false))}), pavimento=superficie(0xe4d8d0,{map:guardada(silhar(true))});
    const cantaria=new Image();
    cantaria.onload=()=>{
        const t=guardada(new CanvasTexture(cantaria));
        t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;
        parede.map=t;parede.needsUpdate=true;
        const colunas=guardada(t.clone());colunas.repeat.set(.8,1.32);colunas.needsUpdate=true;
        fuste.map=colunas;fuste.needsUpdate=true;
        const lajes=pavimento.map.image, contexto=lajes.getContext("2d");
        contexto.save();contexto.globalCompositeOperation="soft-light";contexto.globalAlpha=.75;
        for(let j=0;j<6;j++)for(let i=0;i<6;i++){
            contexto.drawImage(cantaria,18+(i*79)%470,9+(j*96)%680,95,64,i*64,j*64,64,64);
        }
        contexto.restore();pavimento.map.needsUpdate=true;aoTexturizar();
    };
    cantaria.src=new URL("../modelos/texturas/cantaria.webp?v=6a29d2ebbbc4",import.meta.url).href;
    const pedra=superficie("#a19692"), fuste=superficie("#d5c8b8"), sombra=superficie("#675e65"), friso=superficie("#baaa96"), bronze=superficie("#a47d44",{metalness:.48,roughness:.42});
    const telha=superficie("#534957"), vinho=superficie("#70233a"), forro=superficie("#45404c");
    const vela=iluminada({color:"#ffe0a0"}), ardosia=superficie("#504957");
    const arte=criarVitrais(aoTexturizar);
    const janelas=arte.lancetas.map(map=>iluminada({map,transparent:true,alphaTest:.24}));
    const rosa=iluminada({map:arte.rosa,transparent:true,alphaTest:.24});
    const realce=iluminada({map:guardada(mosaico()),transparent:true,depthWrite:false,opacity:.76});
    const vidrosNoPiso=arte.projecoes.map(map=>iluminada({map,transparent:true,depthWrite:false,opacity:.51}));
    const feixe=iluminada({map:guardada(fachos()),transparent:true,depthWrite:false,opacity:.61});
    const penumbra=iluminada({map:guardada(oclusao()),transparent:true,depthWrite:false,opacity:.78});
    const caixa=new BoxGeometry(1,1,1),cil=new CylinderGeometry(1,1,1,14),haste=new CylinderGeometry(1,1,1,8);
    const cone=new CylinderGeometry(.03,1,1,8),folha=folhaDeCapitel(),anel=new TorusGeometry(1,.045,6,28);
    anel.rotateX(Math.PI/2);geometrias.push(caixa,cil,haste,cone,folha,anel);
    const instancias=new Map(), paineis=new Map(),tr=new Object3D();
    function bloco(geo,mat,x,y,z,w,h,d,angulo=0){
        let porMaterial=instancias.get(geo);
        if(!porMaterial){porMaterial=new Map();instancias.set(geo,porMaterial);}
        let lote=porMaterial.get(mat);if(!lote){lote=[];porMaterial.set(mat,lote);}
        tr.position.set(x,y,z);tr.rotation.set(0,angulo,0);tr.scale.set(w,h,d);tr.updateMatrix();
        lote.push(new Matrix4().copy(tr.matrix));
    }
    function quad(mat,a,b,c,d,uv=[0,0,1,0,1,1,0,1]){
        let lote=paineis.get(mat);if(!lote){lote={pos:[],uv:[]};paineis.set(mat,lote);}
        const vs=[a,b,c,d];for(const i of [0,1,2,0,2,3]){lote.pos.push(...vs[i]);lote.uv.push(uv[i*2],uv[i*2+1]);}
    }
    function piso(x1,z1,x2,z2,mat=pavimento,y=0){
        const a=mundoX(x1), b=mundoX(x2), c=mundoZ(z1),d=mundoZ(z2),s=.36;
        quad(mat,[a,y,c],[a,y,d],[b,y,d],[b,y,c],mat===pavimento?[a*s,c*s,a*s,d*s,b*s,d*s,b*s,c*s]:undefined);
    }
    function muro(ax,az,bx,bz,de=0,ate=6.2,mat=parede) {
        const l=Math.hypot(bx-ax,bz-az)/3;
        quad(mat,[ax,de,az],[bx,de,bz],[bx,ate,bz],[ax,ate,az],[0,de/3,l,de/3,l,ate/3,0,ate/3]);
    }
    function painel(mat,x,y,z,angulo,l,h){
        const a=Math.cos(angulo)*l*.5,b=Math.sin(angulo)*l*.5;
        quad(mat,[x-a,y,z-b],[x+a,y,z+b],[x+a,y+h,z+b],[x-a,y+h,z-b]);
    }
    function mancha(mat,x,z,l,h,y=.006,desvio=0) {
        quad(mat,[x-l/2-desvio,y,z+h/2],[x-l/2+desvio,y,z-h/2],[x+l/2+desvio,y,z-h/2],[x+l/2-desvio,y,z+h/2]);
    }
    function janela(i,x,y,z,ang,l,h) {
        const c=Math.cos(ang),s=Math.sin(ang),a=l*.5;
        painel(janelas[i%3],x,y,z,ang,l,h);
        bloco(caixa,sombra,x,y-.06,z,l+.20,.13,.19,-ang);
        for(const n of [-1,1]){
            const xx=x+n*c*a,zz=z+n*s*a;
            bloco(haste,friso,xx,y+h*.32,zz,.051,h*.65,.051);
        }
        arco(x-c*a,z-s*a,x+c*a,z+s*a,y+h*.65,h*.354,.064,friso);
    }
    // Cada metade de um arco é um segmento circular com centro na linha de nascença oposta.
    const arcoY=(t,altura)=>Math.sqrt(Math.max(0,4-(1+Math.abs(t))**2))*altura/Math.sqrt(3);
    function espaldar(ax,az,bx,bz,nascenca,altura,topo){
        const dx=bx-ax,dz=bz-az,largura=Math.hypot(dx,dz);
        let anterior;
        for(let i=0;i<=16;i++){
            const t=Math.sin((i/16-.5)*Math.PI),u=(t+1)/2,x=ax+dx*u,z=az+dz*u;
            const y=nascenca+arcoY(t,altura),v={baixo:[x,y,z],alto:[x,topo,z],u:u*largura/3};
            if(anterior)quad(parede,anterior.baixo,v.baixo,v.alto,anterior.alto,
                [anterior.u,anterior.baixo[1]/3,v.u,y/3,v.u,topo/3,anterior.u,topo/3]);
            anterior=v;
        }
    }
    function arco(ax,az,bx,bz,nascenca,altura,esp=.12,mat=friso) {
        const dx=bx-ax,dz=bz-az,compr=Math.hypot(dx,dz),nx=-dz/compr*esp*.72,nz=dx/compr*esp*.72;
        let a;
        for(let i=0;i<=16;i++){
            const ang=(i/16-.5)*Math.PI,t=Math.sin(ang),u=(t+1)/2;
            const x=ax+dx*u,z=az+dz*u,y=nascenca+arcoY(t,altura);
            const b=[[x-nx,y,z-nz],[x+nx,y,z+nz],[x+nx,y+esp,z+nz],[x-nx,y+esp,z-nz]];
            if(a)for(let k=0;k<4;k++)quad(mat,a[k],b[k],b[(k+1)%4],a[(k+1)%4]);
            a=b;
        }
    }
    function abobada(ax,az,bx,bz,ex,ez,altura,subida,mat){
        const dx=bx-ax,dz=bz-az;
        let anterior;
        for(let i=0;i<=16;i++){
            const t=Math.sin((i/16-.5)*Math.PI),u=(t+1)/2,y=altura+arcoY(t,subida)+.14;
            const a=[ax+dx*u,y,az+dz*u],b=[a[0]+ex,y,a[2]+ez];
            if(anterior)quad(mat,anterior[0],anterior[1],b,a);
            anterior=[a,b];
        }
    }
    function pilar(x,z){
        const central=z>=mundoZ(171)-.01 && z<=mundoZ(222)+.01 && x>=mundoX(166)-.01&&x<=mundoX(217)+.01;
        const r=central ? .46 : .35;
        bloco(cil,sombra,x,.095,z,r*1.42,.19,r*1.42);bloco(cil,friso,x,.23,z,r*1.24,.11,r*1.24);
        bloco(cil,fuste,x,1.86,z,r,3.2,r);
        for(let j=0;j<4;j++){const a=tau*j/4;bloco(haste,friso,x+Math.cos(a)*r*.83,1.9,z+Math.sin(a)*r*.83,.125,3.15,.125);}
        bloco(cil,sombra,x,3.46,z,r*1.12,.11,r*1.12);bloco(cil,pedra,x,3.59,z,r*1.3,.2,r*1.3);
        bloco(caixa,friso,x,3.76,z,r*2.55,.13,r*2.55);
        bloco(cil,friso,x,.34,z,r*1.12,.07,r*1.12);
        for(let k=0;k<8;k++){
            const a=k*tau/8;
            bloco(folha,friso,x+r*Math.sin(a),3.37,z+r*Math.cos(a),.19,.34,.15,a);
        }
        mancha(penumbra,x,z,r*6.8,r*6.8);
    }
    function tirante(x1,y1,z1,x2,y2,z2){
        const direcao=new Vector3(x2-x1,y2-y1,z2-z1);
        const comprimento=direcao.length();
        let grupo=instancias.get(haste);if(!grupo){grupo=new Map();instancias.set(haste,grupo);}
        if(!grupo.has(bronze))grupo.set(bronze,[]);
        tr.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);
        tr.quaternion.setFromUnitVectors(new Vector3(0,1,0),direcao.normalize());
        tr.scale.set(.016,comprimento,.016);tr.updateMatrix();grupo.get(bronze).push(tr.matrix.clone());
    }
    function candelabro(z){
        const y=4.65,raio=.72;
        bloco(haste,bronze,0,7.32,z,.019,2.94,.019);
        bloco(anel,bronze,0,y,z,raio,raio,raio);bloco(anel,bronze,0,y-.10,z,raio*.95,raio,raio*.95);
        for(let i=0;i<8;i++){
            const a=i*tau/8,x=raio*Math.cos(a),d=raio*Math.sin(a);
            bloco(cil,bronze,x,y+.029,z+d,.095,.07,.095);
            bloco(cil,friso,x,y+.16,z+d,.031,.23,.031);bloco(cone,vela,x,y+.31,z+d,.026,.09,.026);
            if(i%2===0)tirante(x,y+.12,z+d,0,5.87,z);
        }
        bloco(cone,bronze,0,5.94,z,.14,.18,.14);
    }
    // Naves e braços da cruz compartilham a direção das juntas do piso.
    piso(140,100,243,547);piso(14,147,140,246);piso(243,147,370,246);
    for(let k=0;k<16;k++){
        const a=Math.PI+k*Math.PI/16,b=Math.PI+(k+1)*Math.PI/16,c=[mundoX(192),0,mundoZ(101)];
        const v=t=>[mundoX(192+52*Math.cos(t)),0,mundoZ(101+65*Math.sin(t))];
        const va=v(a),vb=v(b),u=p=>[p[0]*.36,p[2]*.36];
        quad(pavimento,c,va,vb,c,[...u(c),...u(va),...u(vb),...u(c)]);
        muro(va[0],va[2],vb[0],vb[2],0,8);
        if(k%3===1){
            const x=(va[0]+vb[0])*.5,z=(va[2]+vb[2])*.5, ang=Math.atan2(vb[2]-va[2],vb[0]-va[0]);
            janela(k,x*.986,2.1,z+.10,ang,1.25,4.8);
        }
    }
    const linha=(ax,ay,bx,by,h=4.93)=>muro(mundoX(ax),mundoZ(ay),mundoX(bx),mundoZ(by),0,h);
    for(const x of [140,243]){linha(x,101,x,147);linha(x,246,x,547);}
    for(const y of [147,246]){linha(14,y,140,y);linha(243,y,370,y);}
    linha(14,147,14,246,7.6);linha(370,246,370,147,7.6);linha(140,547,243,547,8.3);
    // Revestimento simples das abóbadas laterais e lanternim sobre o cruzeiro.
    for(const [a,z,b,f,h] of [[140,101,243,547,5.03],[14,147,370,246,5.03]]){
        // Deixe a abertura da nave alta visível abaixo das abóbadas centrais.
        if(a===140){piso(a,z,166,147,forro,h);piso(217,z,b,147,forro,h);piso(a,246,166,f,forro,h);piso(217,246,b,f,forro,h);}
        else{piso(a,z,140,171,forro,h);piso(a,222,140,f,forro,h);piso(243,z,b,171,forro,h);piso(243,222,b,f,forro,h);}
    }
    const bays=[101,147,171,222,247,272,297,323,348,373,399,424,449,475,500,526,547];
    const x1=mundoX(166), x2=mundoX(217);
    for(let i=0;i<bays.length-1;i++){
        const za=mundoZ(bays[i]),zb=mundoZ(bays[i+1]),zc=(za+zb)*.5,larg=zb-za;
        if(bays[i]===171)continue;
        for(const x of [x1,x2]){
            arco(x,za,x,zb,3.77,1.28,.18,pedra);
            for(const ladoRib of [-.095,.095])arco(x+ladoRib,za,x+ladoRib,zb,3.72,1.29,.073,friso);
            espaldar(x,za,x,zb,3.88,1.28,5.16);
            muro(x,za,x,zb,5.16,6.75);
            janela(i,x+(x===x1?.034:-.034),5.24,zc,Math.PI/2,larg*.48,1.44);
            const lado=x===x1?mundoX(140)+.026:mundoX(243)-.026;
            janela(i+1,lado,1.05,zc,Math.PI/2,Math.min(1.6,larg*.66),3.49);
            if(x===x2 && bays[i]>222 && i%2===0){
                const ponta=zc-2.30;
                // A luz atravessa a janela lateral do poente e perde força no encontro com o piso.
                quad(feixe,[lado-.05,3.94,zc-.64],[lado-.05,3.94,zc+.64],[-1.05,.055,ponta+1.10],[-1.05,.055,ponta-1.10],
                    [0,1,1,1,1,0,0,0]);
                const l=(i+1)%3;
                quad(vidrosNoPiso[l],[3.9,.012,zc+.23],[4.83,.012,zc-1.10],[-1.50,.012,ponta-1.20],[-2.18,.012,ponta+.33]);
            }
        }
        abobada(x1,za,x2,za,0,larg,6.7,2.10,telha);
        arco(x1,za,x2,za,6.69,2.11,.15);
        arco(x1,za,x2,zb,6.68,2.09,.09,pedra);arco(x2,za,x1,zb,6.68,2.09,.09,pedra);
        for(const x of [x1,x2]) bloco(haste,friso,x,5.27,za,.105,3.10,.105);
        bloco(cil,bronze,0,8.73,zc,.16,.15,.16);
    }
    const z1=mundoZ(171), z2=mundoZ(222);
    for(const seq of [[14,40,65,90,115,140,166],[217,243,268,293,318,343,370]]){
        for(let i=0;i<seq.length-1;i++){
            const a=mundoX(seq[i]),b=mundoX(seq[i+1]);for(const z of [z1,z2]){
                arco(a,z,b,z,3.77,1.28,.18,pedra);espaldar(a,z,b,z,3.88,1.28,5.16);
                muro(a,z,b,z,5.16,6.75);
                painel(janelas[i%3],(a+b)/2,5.3,z+(z===z1?.025:-.025),0,(b-a)*.48,1.3);
            }
            abobada(a,z1,a,z2,b-a,0,6.7,2.1,telha);
            arco(a,z1,a,z2,6.69,2.11);arco(a,z1,b,z2,6.68,2.09,.09,pedra);arco(a,z2,b,z1,6.68,2.09,.09,pedra);
            if(i%2===0)for(const y of [147,246])janela(i+1,(a+b)/2,1,mundoZ(y)+(y===147?.05:-.05),0,1.50,3.45);
        }
    }
    for(const y of [285,396,470])candelabro(mundoZ(y));
    pilares.forEach(([px,pz])=>pilar(mundoX(px),mundoZ(pz)));
    const oeste=mundoZ(500);
    for(const [a,b] of [[x1,0],[0,x2]]){
        arco(a,oeste,b,oeste,3.77,1.58,.19);
        arco(a,oeste+.06,b,oeste+.06,3.89,1.66,.085,pedra);
        espaldar(a,oeste,b,oeste,3.94,1.67,5.63);
    }
    for(const z of [z1,z2])arco(x1,z,x2,z,6.64,2.16,.22);
    for(const x of [x1,x2])arco(x,z1,x,z2,6.64,2.16,.22);
    // Lanternim octogonal com aro dourado e pequenas janelas luminosas.
    const centroZ=(z1+z2)/2;
    for(let i=0;i<8;i++){
        const a=i*tau/8-Math.PI/8,b=a+tau/8;
        const xA=Math.cos(a)*4.37,zA=centroZ+Math.sin(a)*4.37,xB=Math.cos(b)*4.37,zB=centroZ+Math.sin(b)*4.37;
        muro(xA,zA,xB,zB,7.18,10.85);painel(janelas[i%3],(xA+xB)*.49,8.12,(zA+zB)*.49,Math.atan2(zB-zA,xB-xA),1.3,2.05);
        quad(forro,[xA,10.85,zA],[xB,10.85,zB],[0,12.7,centroZ],[0,12.7,centroZ]);
    }
    // Botafumeiro suspenso no encontro entre o transepto e a nave.
    const prata=superficie("#bcb4aa",{metalness:.51,roughness:.34});
    bloco(haste,bronze,0,8.3,centroZ,.025,7.2,.025);
    bloco(cil,bronze,0,4.68,centroZ,.10,.14,.10);
    for(const x of [-.20,.20])bloco(haste,prata,x,4.42,centroZ,.019,.46,.019);
    bloco(cone,prata,0,4.08,centroZ,.32,.4,.32);bloco(cil,bronze,0,3.91,centroZ,.36,.085,.36);
    bloco(cil,prata,0,3.78,centroZ,.32,.22,.32);bloco(cil,bronze,0,3.61,centroZ,.19,.11,.19);
    for(const x of [mundoX(14)+.08,mundoX(370)-.08]){
        painel(rosa,x,4.15,centroZ,Math.PI/2,3.2,3.2);
        for(const z of [-1.95,0,1.95])painel(janelas[1],x,1.12,centroZ+z,Math.PI/2,1.38,2.9);
    }
    painel(rosa,0,4.25,mundoZ(38)+.34,0,3.45,3.45);
    painel(rosa,0,4.45,mundoZ(547)-.03,0,3.1,3.1);
    const altar=mundoZ(105);
    bloco(caixa,ardosia,0,.15,altar,4.3,.30,4.8);bloco(caixa,friso,0,.35,altar,3.85,.13,4.4);
    bloco(caixa,pedra,0,1,altar,2.7,1.22,1.38);bloco(caixa,friso,0,1.66,altar,3.04,.17,1.7);
    bloco(caixa,vinho,0,1.25,altar+.875,1.45,.75,.045);
    for(const x of [-1.17,1.17])for(const z of [-.32,.39]){
        bloco(cil,bronze,x,1.87,altar+z,.075,.43,.075);bloco(cil,friso,x,2.16,altar+z,.065,.22,.065);bloco(cone,vela,x,2.32,altar+z,.043,.13,.043);
    }
    for(const [i,p] of [...locais,porta].entries()){
        const w=i===6?7:10;piso(p.x-w,p.y-w,p.x+w,p.y+w,realce,.018);
    }
    // Luminárias ficam presas aos pilares e fora do caminho do viajante.
    for(const py of [147,247,297,348,399,449,500])for(const px of [166,217]){
        const x=mundoX(px)+(px===166?.41:-.41),z=mundoZ(py);
        bloco(caixa,bronze,x,2.31,z,.19,.13,.25);bloco(cil,bronze,x,2.42,z,.15,.10,.15);
        bloco(cil,vela,x,2.59,z,.094,.25,.094);bloco(cone,bronze,x,2.78,z,.15,.17,.15);
    }
    for(const [geo,grupos] of instancias)for(const [mat,lista] of grupos){
        const m=new InstancedMesh(geo,mat,lista.length);
        lista.forEach((matriz,i)=>m.setMatrixAt(i,matriz));m.computeBoundingSphere();raiz.add(m);
    }
    for(const [mat,lote] of paineis){
        const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(lote.pos,3));
        g.setAttribute("uv",new Float32BufferAttribute(lote.uv,2));g.computeVertexNormals();g.computeBoundingSphere();geometrias.push(g);
        raiz.add(new Mesh(g,mat));
    }
    return ()=>{cantaria.onload=null;arte.destruir();raiz.traverse(o=>{if(o.isInstancedMesh)o.dispose();});raiz.removeFromParent();geometrias.forEach(g=>g.dispose());materiais.forEach(m=>m.dispose());texturas.forEach(t=>t.dispose());};
}
