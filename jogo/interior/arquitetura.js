import {
    BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide,
    Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
    MeshStandardMaterial, Object3D, RepeatWrapping, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector3
} from "../vendor/three-0.187.0.js?v=20925268a5a4";
import {locais, porta, pilares} from "./geometria.js?v=20925268a5a4";

import {capelaMaior} from "./capela-maior.js?v=20925268a5a4";
import {criarVitrais} from "../vitrais.js?v=20925268a5a4";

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
// Cal e pó de granito em várias escalas. As manchas são periódicas nas duas
// direções para que as abóbadas possam percorrer mais de um tramo sem emendas.
function cal(){
    return textura(256,256,(c,w,h)=>{
        const pixels=c.createImageData(w,h),dados=pixels.data;
        let estado=117;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            estado=(Math.imul(estado,1664525)+1013904223)>>>0;
            const a=tau*x/w,b=tau*y/h;
            const n=238+3.2*Math.sin(a*3+Math.cos(b*2))+2.2*Math.cos(b*5+Math.sin(a*3))+
                1.5*Math.sin(b*9-a*7)+1.4*Math.cos(b*15+a*9)+(estado/4294967296-.5)*11;
            const i=(x+y*w)*4;dados[i]=n+2;dados[i+1]=n+1;dados[i+2]=n;dados[i+3]=255;
        }
        c.putImageData(pixels,0,0);
    },true);
}
function alisar(g){
    // O lote de um material inclui curvas distintas. Preserve vincos estruturais
    // e deixe a luz variar continuamente apenas entre faces de orientação próxima.
    const p=g.attributes.position,n=g.attributes.normal,unicos=new Map(),vertices=[];
    for(let i=0;i<p.count;i++){
        const chave=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*5000)).join(",");
        const normal=new Vector3(n.getX(i),n.getY(i),n.getZ(i));
        let grupos=unicos.get(chave);
        if(!grupos){grupos=[];unicos.set(chave,grupos);}
        let grupo=grupos.find(g=>g.ref.dot(normal)>.72);
        if(!grupo){grupo={ref:normal.clone(),soma:new Vector3()};grupos.push(grupo);}
        grupo.soma.add(normal);vertices.push(grupo);
    }
    for(const grupos of unicos.values())for(const g of grupos)g.soma.normalize();
    for(let i=0;i<vertices.length;i++){const v=vertices[i].soma;n.setXYZ(i,v.x,v.y,v.z);}
}
function mosaico() {
    return textura(160,160,c=>{
        c.translate(80,80);c.beginPath();c.arc(0,0,76,0,tau);c.strokeStyle="#d5af72";c.lineWidth=4;c.stroke();
        c.beginPath();c.arc(0,0,64,0,tau);c.strokeStyle="#796666";c.lineWidth=3;c.stroke();
        for(let k=0;k<8;k++){c.save();c.rotate(k*tau/8);c.beginPath();c.moveTo(4,0);c.lineTo(7,-6);c.lineTo(0,-58);c.lineTo(-7,-6);c.closePath();c.fillStyle=k%2?"#b29479":"#d6b47d";c.fill();c.restore();}
        c.beginPath();c.arc(0,0,10,0,tau);c.fillStyle="#c79a65";c.fill();
    });
}
function pinturaDoPresbiterio(){
    return textura(384,384,(c,w,h)=>{
        c.fillStyle="#a87b43";c.fillRect(0,0,w,h);
        for(let j=-1;j<=3;j++)for(let i=-1;i<=3;i++){
            c.save();c.translate(i*128+64*(j%2),j*128);
            for(let k=0;k<4;k++){
                c.rotate(Math.PI/2);
                c.strokeStyle="#dbc687";c.lineWidth=2.3;c.beginPath();c.moveTo(0,0);
                c.bezierCurveTo(11,14,51,14,50,32);c.bezierCurveTo(48,46,32,42,37,34);c.stroke();
                c.fillStyle="#696b4d";c.beginPath();c.moveTo(16,12);c.quadraticCurveTo(31,12,35,1);c.quadraticCurveTo(19,0,16,12);c.fill();
                c.fillStyle="#b95333";c.beginPath();c.arc(50,33,2.7,0,tau);c.fill();
            }
            c.fillStyle="#dec388";c.beginPath();c.arc(0,0,5.2,0,tau);c.fill();
            c.strokeStyle="#805535";c.lineWidth=1;c.stroke();c.restore();
        }
        const p=c.getImageData(0,0,w,h);let seed=19871;
        for(let k=0;k<p.data.length;k+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=(seed/4294967296-.5)*16;
            p.data[k]+=n;p.data[k+1]+=n;p.data[k+2]+=n;}
        c.putImageData(p,0,0);
    },true);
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
    const pedra=superficie("#a59c91"),fuste=superficie("#e4dbce"),sombra=superficie("#82776e");
    const friso=superficie("#b6aca0"),bronze=superficie("#936938",{metalness:.32,roughness:.4});
    const calFina=guardada(cal());
    const reboco=superficie("#e7e1d4",{map:calFina}),rebocoLateral=superficie("#d0cabc",{map:calFina});
    const policromia=superficie("#f0d49b",{map:guardada(pinturaDoPresbiterio())});
    const ouro=superficie("#d4a345",{metalness:.37,roughness:.39,map:calFina});
    const ouroClaro=superficie("#f0cc80",{metalness:.29,roughness:.38,map:calFina});
    const ouroVelho=superficie("#9c7033",{metalness:.23,roughness:.53});
    const entalhe=superficie("#e4bd75",{metalness:.15,roughness:.58});
    const repuxado=superficie("#ded8cd",{metalness:.32,roughness:.40});
    const soalhoDoDesvao=superficie("#786d60");
    const vela=iluminada({color:"#ffdf9e"});
    const imagens=[];
    function carregarMapa(url,aplicar){
        const img=new Image();imagens.push(img);
        img.onload=()=>{
            const t=guardada(new CanvasTexture(img));t.colorSpace=SRGBColorSpace;
            t.wrapS=t.wrapT=RepeatWrapping;t.anisotropy=3;aplicar(t);aoTexturizar();
        };
        img.src=url.href;
    }
    carregarMapa(new URL("../modelos/texturas/granito-compostela.webp?v=20925268a5a4",import.meta.url),t=>{
        parede.map=t;parede.needsUpdate=true;
        const pedraDeArco=guardada(t.clone());pedraDeArco.repeat.set(.14,.16);pedraDeArco.needsUpdate=true;
        pedra.map=pedraDeArco;pedra.needsUpdate=true;friso.map=pedraDeArco;friso.needsUpdate=true;
        const coluna=guardada(t.clone());coluna.repeat.set(1,2.25);coluna.needsUpdate=true;
        fuste.map=coluna;fuste.needsUpdate=true;
    });
    carregarMapa(new URL("../modelos/texturas/lajes-catedral.webp?v=20925268a5a4",import.meta.url),t=>{
        t.repeat.set(.78,.78);pavimento.map=t;pavimento.needsUpdate=true;
    });
    carregarMapa(new URL("../modelos/texturas/talha-capela-maior.webp?v=20925268a5a4",import.meta.url),t=>{
        entalhe.map=t;entalhe.bumpMap=t;entalhe.bumpScale=.045;entalhe.needsUpdate=true;
        // O relevo cinzelado do frontal de prata reflete a luz dos castiçais.
        const prata=guardada(textura(512,512,(c,w,h)=>{
            c.drawImage(t.image,0,0,w,h);const pixels=c.getImageData(0,0,w,h),d=pixels.data;
            for(let i=0;i<d.length;i+=4){
                const tom=87+(d[i]*.29+d[i+1]*.60+d[i+2]*.11)*.72;
                d[i]=tom;d[i+1]=tom;d[i+2]=tom;
            }
            c.putImageData(pixels,0,0);
        },true));prata.repeat.set(2.5,1);
        repuxado.map=prata;repuxado.bumpMap=prata;repuxado.bumpScale=.035;repuxado.needsUpdate=true;
    });
    const arte=criarVitrais(aoTexturizar);
    const janelas=arte.lancetas.map(map=>iluminada({map,transparent:true,alphaTest:.24}));
    const rosa=iluminada({map:arte.rosa,transparent:true,alphaTest:.24});
    const realce=iluminada({map:guardada(mosaico()),transparent:true,depthWrite:false,opacity:.76});
    const vidrosNoPiso=arte.projecoes.map(map=>iluminada({map,transparent:true,depthWrite:false,opacity:.51}));
    const feixe=iluminada({map:guardada(fachos()),transparent:true,depthWrite:false,opacity:.61});
    const penumbra=iluminada({map:guardada(oclusao()),transparent:true,depthWrite:false,opacity:.78});
    const caixa=new BoxGeometry(1,1,1),cil=new CylinderGeometry(1,1,1,16),haste=new CylinderGeometry(1,1,1,8);
    const cordao=new CylinderGeometry(1,1,1,7,1,true);
    const cone=new CylinderGeometry(.03,1,1,8),folha=folhaDeCapitel(),anel=new TorusGeometry(1,.045,6,28);
    const esfera=new SphereGeometry(1,12,8);
    anel.rotateX(Math.PI/2);geometrias.push(caixa,cil,haste,cone,folha,anel,esfera,cordao);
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
    const arcoY=(t,altura)=>Math.sqrt(Math.max(0,1-t*t))*altura;
    function espaldar(ax,az,bx,bz,nascenca,altura,topo,mat=parede){
        const dx=bx-ax,dz=bz-az,largura=Math.hypot(dx,dz);
        let anterior;
        for(let i=0;i<=16;i++){
            const t=Math.sin((i/16-.5)*Math.PI),u=(t+1)/2,x=ax+dx*u,z=az+dz*u;
            const y=nascenca+arcoY(t,altura),v={baixo:[x,y,z],alto:[x,topo,z],u:u*largura/3};
            if(anterior)quad(mat,anterior.baixo,v.baixo,v.alto,anterior.alto,
                [anterior.u,anterior.baixo[1]/3,v.u,y/3,v.u,topo/3,anterior.u,topo/3]);
            anterior=v;
        }
    }
    function arco(ax,az,bx,bz,nascenca,altura,esp=.12,mat=friso){
        const dx=(bx-ax)/2,dz=(bz-az)/2,r=Math.hypot(dx,dz),ox=dx/r,oz=dz/r;
        const mx=(ax+bx)/2,mz=(az+bz)/2;
        let anterior;
        for(let i=0;i<=22;i++){
            const a=Math.PI*i/22,cs=Math.cos(a),sn=Math.sin(a);
            const canto=(dr,p)=>[mx+(r+dr)*cs*ox-p*oz,nascenca+(altura+dr)*sn,mz+(r+dr)*cs*oz+p*ox];
            const atual=[canto(0,-esp*.74),canto(0,esp*.74),canto(esp,esp*.74),canto(esp,-esp*.74)];
            if(anterior){
                const tom=mat===pedra&&i%4===0?friso:mat;
                for(let k=0;k<4;k++)quad(tom,anterior[k],atual[k],atual[(k+1)%4],anterior[(k+1)%4]);
            }
            anterior=atual;
        }
    }
    const corte=(inicio,fim,i,n)=>inicio+(fim-inicio)*i/n;
    function berco(ax,az,bx,bz,ex,ez,base,h,mat){
        let anterior;
        for(let i=0;i<=32;i++){
            const a=i*Math.PI/32,u=(1-Math.cos(a))*.5,y=base+h*Math.sin(a);
            const p=[ax+(bx-ax)*u,y,az+(bz-az)*u],q=[p[0]+ex,y,p[2]+ez];
            if(anterior){
                const u0=(i-1)*Math.PI/32*h*.48,u1=i*Math.PI/32*h*.48,v=Math.hypot(ex,ez)*.48;
                quad(mat,anterior[0],anterior[1],q,p,[u0,0,u0,v,u1,v,u1,0]);
            }
            anterior=[p,q];
        }
    }
    // Uma abóbada de aresta resulta da intersecção de dois meios cilindros.
    // Amostrar simetricamente mantém a continuidade das diagonais e das juntas entre tramos.
    function aresta(xa,za,xb,zb){
        const n=8,base=3.78,h=1.53;
        const ponto=(i,j)=>{
            const u=-Math.cos(Math.PI*i/n),v=-Math.cos(Math.PI*j/n);
            return [corte(xa,xb,1+u,2),base+Math.max(arcoY(u,h),arcoY(v,h)),corte(za,zb,1+v,2)];
        };
        for(let i=0;i<n;i++)for(let j=0;j<n;j++){
            const a=ponto(i,j),b=ponto(i+1,j),c=ponto(i+1,j+1),d=ponto(i,j+1);
            // Triangulação ao longo da aresta em cada quadrante da abóbada.
            const curva=(i<n/2)===(j<n/2)?[a,b,c,d]:[b,c,d,a];
            quad(rebocoLateral,...curva,curva.flatMap(v=>[v[0]*.47,v[2]*.47]));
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
    const vertical=new Vector3(0,1,0);
    function barra(mat,x1,y1,z1,x2,y2,z2,raio){
        const direcao=new Vector3(x2-x1,y2-y1,z2-z1);
        const comprimento=direcao.length();
        let grupo=instancias.get(cordao);if(!grupo){grupo=new Map();instancias.set(cordao,grupo);}
        if(!grupo.has(mat))grupo.set(mat,[]);
        tr.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);
        tr.quaternion.setFromUnitVectors(vertical,direcao.normalize());
        tr.scale.set(raio,comprimento,raio);tr.updateMatrix();grupo.get(mat).push(tr.matrix.clone());
    }
    const tirante=(...args)=>barra(bronze,...args,.016);
    function candelabro(z){
        const y=4.65,raio=.72;
        bloco(haste,bronze,0,7.92,z,.019,4.04,.019);
        bloco(anel,bronze,0,y,z,raio,raio,raio);bloco(anel,bronze,0,y-.10,z,raio*.95,raio,raio*.95);
        for(let i=0;i<8;i++){
            const a=i*tau/8,x=raio*Math.cos(a),d=raio*Math.sin(a);
            bloco(cil,bronze,x,y+.029,z+d,.095,.07,.095);
            bloco(cil,friso,x,y+.16,z+d,.031,.23,.031);bloco(cone,vela,x,y+.31,z+d,.026,.09,.026);
            if(i%2===0)tirante(x,y+.12,z+d,0,5.87,z);
        }
        bloco(cone,bronze,0,5.94,z,.14,.18,.14);
    }
    const x1=mundoX(166),x2=mundoX(217),z1=mundoZ(171),z2=mundoZ(222);
    const oesteX=mundoX(140),lesteX=mundoX(243),centroZ=(z1+z2)*.5;
    const base=6.87,subida=3.04,topo=base+subida;
    piso(140,101,243,547);piso(14,147,140,246);piso(243,147,370,246);
    // A camada inferior das lajes fecha as juntas do pavimento também ao longe.
    piso(139.8,100.8,243.2,547.2,soalhoDoDesvao,-.08);
    piso(13.8,146.8,370.2,246.2,soalhoDoDesvao,-.08);
    const linha=(ax,ay,bx,by,h)=>muro(mundoX(ax),mundoZ(ay),mundoX(bx),mundoZ(by),0,h);
    for(const x of [140,243]){linha(x,101,x,147,7.52);linha(x,246,x,547,7.52);}
    for(const y of [147,246]){linha(14,y,140,y,7.52);linha(243,y,370,y,7.52);}
    linha(14,147,14,246,topo+.11);linha(370,246,370,147,topo+.11);linha(140,547,243,547,topo+.11);
    // O extradorso, sob os telhados, fecha também as juntas oblíquas vistas
    // pelas tribunas. As paredes de empena e a cinta são contínuas até ao intradorso.
    for(const x of [140,243]){
        for(const [a,b] of [[101,147],[246,547]])muro(mundoX(x),mundoZ(a),mundoX(x),mundoZ(b),7.48,7.84,soalhoDoDesvao);
    }
    for(const y of [147,246])for(const [a,b] of [[14,140],[243,370]]){
        muro(mundoX(a),mundoZ(y),mundoX(b),mundoZ(y),7.48,7.84,soalhoDoDesvao);
    }
    const cumeeira=(x,z,a,b,rotacionada=false)=>{
        const ponto=(u,v,h)=>rotacionada?[v,h,u]:[u,h,v];
        for(const [u,v,hu,hv] of [[x,(x+z)/2,7.82,10.66],[(x+z)/2,z,10.66,7.82]]){
            quad(soalhoDoDesvao,ponto(u,a,hu),ponto(v,a,hv),ponto(v,b,hv),ponto(u,b,hu));
        }
    };
    cumeeira(oesteX,lesteX,mundoZ(101),z1);
    cumeeira(oesteX,lesteX,z2,mundoZ(547));
    cumeeira(mundoZ(147),mundoZ(246),mundoX(14),x1,true);
    cumeeira(mundoZ(147),mundoZ(246),x2,mundoX(370),true);
    function arcada(ax,az,bx,bz,ladoX,ladoZ){
        arco(ax,az,bx,bz,3.77,1.37,.23,pedra);
        const sx=ladoX*.13,sz=ladoZ*.13;
        arco(ax+sx,az+sz,bx+sx,bz+sz,3.79,1.39,.084,friso);
        espaldar(ax,az,bx,bz,3.80,1.41,5.48);
        const dx=bx-ax,dz=bz-az,mx=ax+dx/2,mz=az+dz/2,c=Math.hypot(dx,dz);
        const viga=(y,h,l,m)=>bloco(caixa,m,mx,y,mz,c,h,l,-Math.atan2(dz,dx));
        viga(5.43,.11,.27,friso);
        // Janelas geminadas abertas para a galeria entre a abóbada baixa e o telhado lateral.
        for(let i=0;i<2;i++){
            const aa=.07+i*.45,bb=.48+i*.45,px=ax+dx*aa,pz=az+dz*aa,qx=ax+dx*bb,qz=az+dz*bb;
            const r=Math.min(.57,c*.205);
            arco(px,pz,qx,qz,5.91,r,.104,pedra);
            espaldar(px,pz,qx,qz,5.92,r,base+.14);
        }
        for(const [aa,bb] of [[0,.07],[.48,.52],[.93,1]])muro(ax+dx*aa,az+dz*aa,ax+dx*bb,az+dz*bb,5.453,base+.14);
        for(const u of [.069,.50,.931]){
            const x=ax+dx*u,z=az+dz*u;
            bloco(cil,fuste,x,5.67,z,.09,.43,.09);bloco(cil,friso,x,5.9,z,.14,.09,.14);
        }
        viga(base-.08,.14,.30,friso);
        bloco(haste,friso,ax,5.28,az,.112,3.09,.112);
    }
    const tramos=[101,124,147,171,222,247,272,297,323,348,373,399,424,449,475,500,526,547];
    for(let i=0;i<tramos.length-1;i++){
        if(tramos[i]===171)continue;
        const za=mundoZ(tramos[i]),zb=mundoZ(tramos[i+1]),zc=(za+zb)/2;
        for(const [xi,xf,s] of [[oesteX,x1,1],[lesteX,x2,-1]]){
            arcada(xf,za,xf,zb,s,0);
            aresta(Math.min(xi,xf),za,Math.max(xi,xf),zb);
            arco(xi,za,xf,za,3.73,1.52,.12,pedra);
            quad(rebocoLateral,[xi,7.51,za],[xf,base+.12,za],[xf,base+.12,zb],[xi,7.51,zb]);
            if(tramos[i+1]<=147||tramos[i]>=247){
                janela(i+1,xi+s*.10,1.13,zc,Math.PI/2,1.04,2.70);
                if(i%2===0){
                    janela(i+2,xi+s*.10,5.43,zc,Math.PI/2,.72,1.35);
                    if(s<0&&tramos[i]>=247){
                        quad(feixe,[xi-.12,3.80,zc-.42],[xi-.12,3.80,zc+.42],[-.62,.04,zc-.79],[-.62,.04,zc-2.1],
                            [0,1,1,1,1,0,0,0]);
                        quad(vidrosNoPiso[i%3],[3.9,.012,zc+.16],[4.5,.012,zc-.80],[-1,.012,zc-2.45],[-1.7,.012,zc-1.2]);
                    }
                }
            }
        }
        berco(x1,za,x2,za,0,zb-za,base,subida,tramos[i]<147?policromia:reboco);
        arco(x1,za,x2,za,base-.08,subida-.09,.19,tramos[i]<147?ouroVelho:pedra);
    }
    for(const seq of [[14,40,65,90,115,140,166],[217,243,268,293,318,343,370]]){
        for(let i=0;i<seq.length-1;i++){
            const a=mundoX(seq[i]),b=mundoX(seq[i+1]);
            for(const [zi,zf,s] of [[mundoZ(147),z1,1],[mundoZ(246),z2,-1]]){
                arcada(a,zf,b,zf,0,s);
                if(seq[i]>=243||seq[i+1]<=140){
                    aresta(a,Math.min(zi,zf),b,Math.max(zi,zf));
                    arco(a,zi,a,zf,3.73,1.52,.12,pedra);
                    quad(rebocoLateral,[a,7.51,zi],[a,base+.12,zf],[b,base+.12,zf],[b,7.51,zi]);
                    janela(i+1,(a+b)/2,1.1,zi+s*.12,0,1.05,2.72);
                    if(i%2===0)janela(i+2,(a+b)/2,5.46,zi+s*.12,0,.74,1.37);
                }
            }
            berco(a,z1,a,z2,b-a,0,base,subida,reboco);arco(a,z1,a,z2,base-.08,subida-.09,.19,pedra);
        }
    }
    for(const y of [285,396,470])candelabro(mundoZ(y));
    pilares.forEach(([px,pz])=>pilar(mundoX(px),mundoZ(pz)));
    // Anteparo do Pórtico da Glória e os apoios entre os tramos extremos.
    const oeste=mundoZ(500);
    for(const [a,b] of [[x1,0],[0,x2]]){
        arco(a,oeste,b,oeste,3.77,1.49,.19);arco(a,oeste+.07,b,oeste+.07,3.89,1.50,.088,pedra);
        espaldar(a,oeste,b,oeste,3.94,1.54,5.63);
    }
    // Os pendentes adaptam o quadrado do cruzeiro ao octógono do lanternim.
    const cx=(x1+x2)/2,rz=(z2-z1)/2,rx=(x2-x1)/2;
    const anelLanterna=(a,r,y)=>{
        const setor=Math.PI/4,delta=(a+Math.PI*2+setor/2)%setor-setor/2;
        const dist=r/Math.cos(delta);
        return [cx+dist*Math.cos(a),y,centroZ+dist*Math.sin(a)];
    };
    function bordaDoCruzeiro(a){
        const u=Math.cos(a),v=Math.sin(a),k=1/Math.max(Math.abs(u),Math.abs(v));
        const x=u*k,z=v*k,t=Math.min(Math.abs(x),Math.abs(z));
        return [cx+x*rx,base+arcoY(t,subida),centroZ+z*rz];
    }
    for(let i=0;i<64;i++){
        const a=i*tau/64,b=(i+1)*tau/64,aa=bordaDoCruzeiro(a),bb=bordaDoCruzeiro(b);
        const p=anelLanterna(a,2.44,10.12),q=anelLanterna(b,2.44,10.12);
        quad(reboco,aa,bb,q,p);
        quad(friso,p,q,anelLanterna(b,2.48,10.28),anelLanterna(a,2.48,10.28));
        quad(parede,anelLanterna(a,2.5,10.28),anelLanterna(b,2.5,10.28),anelLanterna(b,2.5,12.25),anelLanterna(a,2.5,12.25),
            [i/20,0,(i+1)/20,0,(i+1)/20,.7,i/20,.7]);
        for(let j=0;j<8;j++){
            const dome=(u,t)=>anelLanterna(u,2.5*Math.cos(t*Math.PI/2),12.25+1.97*Math.sin(t*Math.PI/2));
            quad(reboco,dome(a,j/8),dome(b,j/8),dome(b,(j+1)/8),dome(a,(j+1)/8));
        }
    }
    for(let i=0;i<8;i++){
        const a=i*tau/8,s=Math.sin(a),c=Math.cos(a);
        janela(i,cx+2.45*c,10.50,centroZ+2.45*s,a+Math.PI/2,.90,1.45);
    }
    for(const z of [z1,z2])arco(x1,z,x2,z,base-.12,subida-.10,.24,pedra);
    for(const x of [x1,x2])arco(x,z1,x,z2,base-.12,subida-.10,.24,pedra);
    // A girola gira em torno do hemiciclo do presbitério. O semidomo e a
    // abóbada anular partilham exatamente a mesma curva de nascente.
    const centroApse=mundoZ(101),rxExt=(lesteX-oesteX)/2,rzExt=65*escala,rzInt=34*escala;
    const polar=(a,rx,rz,y)=>[cx+rx*Math.cos(a),y,centroApse-rz*Math.sin(a)];
    for(let i=0;i<48;i++){
        const a=Math.PI*i/48,b=Math.PI*(i+1)/48;
        const o=polar(a,rxExt,rzExt,0),p=polar(b,rxExt,rzExt,0),c=[cx,0,centroApse];
        const uv=v=>[v[0]*.36,v[2]*.36];
        quad(pavimento,c,p,o,c,[...uv(c),...uv(p),...uv(o),...uv(c)]);
        const fundo=[cx,-.08,centroApse];quad(soalhoDoDesvao,fundo,polar(b,rxExt+.03,rzExt+.03,-.08),polar(a,rxExt+.03,rzExt+.03,-.08),fundo);
        quad(soalhoDoDesvao,polar(a,rxExt,rzExt,7.53),polar(b,rxExt,rzExt,7.53),polar(b,rxExt,rzExt,7.84),polar(a,rxExt,rzExt,7.84));
        quad(soalhoDoDesvao,polar(a,rxExt,rzExt,7.82),polar(b,rxExt,rzExt,7.82),[cx,10.71,centroApse],[cx,10.71,centroApse]);
        const distancia=(t)=>t*(rxExt+rzExt)*.5/3;
        quad(parede,o,p,polar(b,rxExt,rzExt,7.57),polar(a,rxExt,rzExt,7.57),
            [distancia(a),0,distancia(b),0,distancia(b),2.52,distancia(a),2.52]);
        for(let j=0;j<12;j++){
            const cupula=(ang,t)=>polar(ang,rx*Math.cos(t*Math.PI/2),rzInt*Math.cos(t*Math.PI/2),base+subida*Math.sin(t*Math.PI/2));
            quad(policromia,cupula(a,j/12),cupula(b,j/12),cupula(b,(j+1)/12),cupula(a,(j+1)/12),
                [4*i/48,2*j/12,4*(i+1)/48,2*j/12,4*(i+1)/48,2*(j+1)/12,4*i/48,2*(j+1)/12]);
            const ambul=(ang,t)=>{
                const u=(1-Math.cos(t*Math.PI))/2;
                return polar(ang,rx+(rxExt-rx)*u,rzInt+(rzExt-rzInt)*u,3.78+1.53*Math.sin(t*Math.PI));
            };
            quad(rebocoLateral,ambul(a,j/12),ambul(b,j/12),ambul(b,(j+1)/12),ambul(a,(j+1)/12));
        }
        quad(rebocoLateral,polar(a,rx,rzInt,base+.09),polar(b,rx,rzInt,base+.09),polar(b,rxExt,rzExt,7.55),polar(a,rxExt,rzExt,7.55));
    }
    for(let i=0;i<6;i++){
        const a=i*Math.PI/6,b=(i+1)*Math.PI/6,mid=(a+b)/2;
        const p=polar(a,rx,rzInt,0),q=polar(b,rx,rzInt,0),o=polar(a,rxExt,rzExt,0);
        arcada(p[0],p[2],q[0],q[2],-Math.cos(mid),Math.sin(mid));
        // Fecho curvo entre corda da arcada e o arranque curvo da concha.
        for(let j=0;j<8;j++){
            const t=j/8,u=(j+1)/8;
            const corda=v=>[p[0]+(q[0]-p[0])*v,base+.08,p[2]+(q[2]-p[2])*v];
            quad(reboco,corda(t),corda(u),polar(a+(b-a)*u,rx,rzInt,base),polar(a+(b-a)*t,rx,rzInt,base));
        }
        arco(p[0],p[2],o[0],o[2],3.74,1.51,.13,pedra);
        const w=polar(mid,rxExt-.13,rzExt-.13,0);
        janela(i,w[0],1.22,w[2],Math.atan2(-rzExt*Math.cos(mid),-rxExt*Math.sin(mid)),.98,2.67);
    }
    arco(x1,centroApse,x2,centroApse,base-.09,subida-.09,.20,pedra);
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
    painel(rosa,0,5.53,mundoZ(547)-.04,0,3.0,3.0);
    mancha(penumbra,0,mundoZ(107),6.6,6.9);
    capelaMaior({z:mundoZ(107),bloco,quad,arco,superficie,caixa,cil,esfera,folha,
        barra,ouro,ouroClaro,ouroVelho,entalhe,repuxado,vela});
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
        g.setAttribute("uv",new Float32BufferAttribute(lote.uv,2));g.computeVertexNormals();if(mat===reboco||mat===rebocoLateral||mat===policromia||mat===ouro||mat.userData.drapeado)alisar(g);g.computeBoundingSphere();geometrias.push(g);
        raiz.add(new Mesh(g,mat));
    }
    return ()=>{imagens.forEach(img=>img.onload=null);arte.destruir();raiz.traverse(o=>{if(o.isInstancedMesh)o.dispose();});raiz.removeFromParent();geometrias.forEach(g=>g.dispose());materiais.forEach(m=>m.dispose());texturas.forEach(t=>t.dispose());};
}
