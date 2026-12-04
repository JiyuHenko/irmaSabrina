import {
    BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide,
    Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
    MeshStandardMaterial, Object3D, RepeatWrapping, SRGBColorSpace
} from "../vendor/three-0.187.0.js?v=79501fc024a2";
import {locais, porta, pilares} from "./geometria.js?v=79501fc024a2";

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
function vidro(rotulo) {
    return textura(192,384,(c,w,h)=>{
        const arco=()=>{c.beginPath();c.moveTo(5,h-5);c.lineTo(5,132);c.quadraticCurveTo(7,66,96,6);c.quadraticCurveTo(185,66,187,132);c.lineTo(187,h-5);c.closePath();};
        arco();c.clip();c.fillStyle="#303345";c.fillRect(0,0,w,h);
        const cores=["#3770a9","#5aaeb3","#ba657e","#8e3e65","#d4aa65","#7894c4"];
        for(let j=-1;j<12;j++)for(let i=-1;i<5;i++){
            const x=i*48+(j%2)*24,y=j*36;
            c.fillStyle=cores[Math.abs(i*3+j*5+rotulo)%cores.length];c.strokeStyle="#323548";c.lineWidth=2.5;
            c.beginPath();c.moveTo(x,y-27);c.lineTo(x+24,y+8);c.lineTo(x,y+43);c.lineTo(x-24,y+8);c.closePath();c.fill();c.stroke();
        }
        for(const [x,y,r] of [[96,125,45],[96,254,55]]){
            c.strokeStyle="#efd898";c.lineWidth=5;c.fillStyle="#563e65";c.beginPath();c.arc(x,y,r,0,tau);c.fill();c.stroke();
            for(let k=0;k<8;k++){
                const a=k*tau/8, b=a+.29;
                c.beginPath();c.moveTo(x,y);
                c.quadraticCurveTo(x+Math.cos(b)*r*.88,y+Math.sin(b)*r*.88,x+Math.cos(a)*r*.88,y+Math.sin(a)*r*.88);
                c.quadraticCurveTo(x+Math.cos(a-.34)*r*.64,y+Math.sin(a-.34)*r*.64,x,y);
                c.fillStyle=k%2?"#68a7c1":"#e8b577";c.fill();
            }
            c.beginPath();c.arc(x,y,r*.19,0,tau);c.fillStyle="#ffda93";c.fill();
        }
        c.fillStyle="#302b3d";c.fillRect(0,h-11,w,6);c.fillRect(2,181,w-4,4);
        arco();c.strokeStyle="#dfc194";c.lineWidth=11;c.stroke();
    });
}
function rosacea() {
    return textura(256,256,(c)=>{
        c.translate(128,128);
        const disco=(r,cor)=>{c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=cor;c.fill();};
        disco(127,"#b7a284");disco(120,"#363449");disco(113,"#674666");
        for(let i=0;i<12;i++){
            c.save();c.rotate(tau*i/12);c.lineWidth=3;c.strokeStyle="#ceae82";
            c.beginPath();c.moveTo(18,0);c.bezierCurveTo(49,-23,85,-19,107,0);c.bezierCurveTo(82,20,48,24,18,0);
            c.fillStyle=i%3===0?"#bd668a":i%3===1?"#5395c2":"#68b7b8";c.fill();c.stroke();
            c.beginPath();c.moveTo(55,0);c.lineTo(77,-12);c.lineTo(95,0);c.lineTo(77,12);c.closePath();c.fillStyle="#e2a971";c.fill();
            c.restore();
        }
        disco(24,"#d4aa6d");disco(18,"#7d4563");disco(10,"#ffda93");
    });
}
function mosaico() {
    return textura(160,160,c=>{
        c.translate(80,80);c.beginPath();c.arc(0,0,76,0,tau);c.strokeStyle="#d5af72";c.lineWidth=4;c.stroke();
        c.beginPath();c.arc(0,0,64,0,tau);c.strokeStyle="#796666";c.lineWidth=3;c.stroke();
        for(let k=0;k<8;k++){c.save();c.rotate(k*tau/8);c.beginPath();c.moveTo(4,0);c.lineTo(7,-6);c.lineTo(0,-58);c.lineTo(-7,-6);c.closePath();c.fillStyle=k%2?"#b29479":"#d6b47d";c.fill();c.restore();}
        c.beginPath();c.arc(0,0,10,0,tau);c.fillStyle="#c79a65";c.fill();
    });
}
function luzColorida() {
    return textura(96,192,(c,w,h)=>{
        const g=c.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,h*.5);
        g.addColorStop(0,"#eac99544");g.addColorStop(.35,"#ab91b435");g.addColorStop(1,"#81659b00");
        c.fillStyle=g;c.fillRect(0,0,w,h);
        c.globalCompositeOperation="destination-out";c.strokeStyle="#000a";c.lineWidth=3;
        for(let i=-h;i<w+h;i+=24){c.beginPath();c.moveTo(i,0);c.lineTo(i+h*.6,h);c.stroke();}
    });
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
    cantaria.src=new URL("../modelos/texturas/cantaria.webp?v=79501fc024a2",import.meta.url).href;
    const pedra=superficie("#ae9f94"), fuste=superficie("#e6d8c8"), sombra=superficie("#746d73"), friso=superficie("#bba68f"), bronze=superficie("#a58550",{metalness:.35});
    const telha=superficie("#817c8c"), vinho=superficie("#7e344a"), forro=superficie("#575367");
    const vela=iluminada({color:"#ffe0a0"}), ardosia=superficie("#504957");
    const janelas=[0,2,4].map(i=>iluminada({map:guardada(vidro(i)),transparent:true,alphaTest:.25}));
    const rosa=iluminada({map:guardada(rosacea()),transparent:true,alphaTest:.25});
    const realce=iluminada({map:guardada(mosaico()),transparent:true,depthWrite:false});
    const luz=iluminada({map:guardada(luzColorida()),transparent:true,depthWrite:false});
    const caixa=new BoxGeometry(1,1,1),cil=new CylinderGeometry(1,1,1,10),haste=new CylinderGeometry(1,1,1,7);
    const cone=new CylinderGeometry(.03,1,1,6);
    geometrias.push(caixa,cil,haste,cone);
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
            painel(janelas[k%3],x*.986,2.1,z+.10,ang,1.25,4.8);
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
            espaldar(x,za,x,zb,3.88,1.28,5.16);
            muro(x,za,x,zb,5.16,6.75);
            painel(janelas[i%3],x+(x===x1?.018:-.018),5.30,zc,Math.PI/2,larg*.42,1.35);
            const lado=x===x1?mundoX(140)+.026:mundoX(243)-.026;
            painel(janelas[(i+1)%3],lado,1.08,zc,Math.PI/2,Math.min(1.48,larg*.63),3.42);
            if(i%2===1){
                const ladoX=x===x1?151:230; piso(ladoX-11,bays[i]-5,ladoX+11,bays[i]+24,luz,.012);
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
            if(i%2===0)for(const y of [147,246])painel(janelas[(i+1)%3],(a+b)/2,1,mundoZ(y)+(y===147?.03:-.03),0,1.4,3.35);
        }
    }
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
    return ()=>{cantaria.onload=null;raiz.traverse(o=>{if(o.isInstancedMesh)o.dispose();});raiz.removeFromParent();geometrias.forEach(g=>g.dispose());materiais.forEach(m=>m.dispose());texturas.forEach(t=>t.dispose());};
}
