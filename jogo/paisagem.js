import {
    Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, BackSide, DoubleSide, CanvasTexture,
    Sprite, SpriteMaterial, AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points,
    PointsMaterial, Color, SRGBColorSpace, CylinderGeometry, Group
} from "./vendor/three-0.187.0.js?v=6a29d2ebbbc4";
import { criarBosque } from "./bosque.js?v=6a29d2ebbbc4";
import { criarRibeira } from "./ribeira.js?v=6a29d2ebbbc4";

function gerador(semente) {
    return ()=>{semente=(Math.imul(1664525,semente)+1013904223)>>>0;return semente/4294967296;};
}

function pintarCeu(random,atualizar) {
    const tela=document.createElement("canvas"), w=2048,h=768;tela.width=w;tela.height=h;
    const ctx=tela.getContext("2d"),f=ctx.createLinearGradient(0,0,0,h);
    for(const [a,cor] of [[0,"#14233e"],[.23,"#293554"],[.41,"#63728f"],[.50,"#c9978a"],[.60,"#aa8b91"],[1,"#6a657b"]])f.addColorStop(a,cor);
    ctx.fillStyle=f;ctx.fillRect(0,0,w,h);
    for(let i=0;i<620;i++){
        const x=random()*w,y=random()*h*.45,r=.25+random()*1.4;
        ctx.fillStyle=`rgba(255,240,207,${(.2+random()*.63)*(1-y/(h*.5))})`;
        ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
        if(r>1.45){ctx.fillRect(x-2.6,y-.35,5.2,.7);ctx.fillRect(x-.3,y-2.4,.6,4.8);}
    }
    const nuvens=document.createElement("canvas"),lw=768,lh=160;nuvens.width=lw;nuvens.height=lh;
    const pincel=nuvens.getContext("2d"),dados=pincel.createImageData(lw,lh);
    const grade=Array.from({length:128*64},()=>random());
    function ruido(x,y){
        const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy);
        const amostra=(i,j)=>grade[(i&127)+128*(j&63)];
        return (1-b)*((1-a)*amostra(ix,iy)+a*amostra(ix+1,iy))+b*((1-a)*amostra(ix,iy+1)+a*amostra(ix+1,iy+1));
    }
    for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){
        const u=x/lw,v=y/lh,a=u*16,b=v*9;
        const n=ruido(a,b)*.50+ruido(a*2,b*2+13)*.28+ruido(a*4,b*4+26)*.15+ruido(a*8,b*8+39)*.07;
        const dens=Math.max(0,(n-.43)*2.8)*Math.sin(Math.PI*v)**1.55;
        const o=(x+y*lw)*4,calor=Math.max(0,(v-.43)*1.6+(n-.5)*.8);
        dados.data[o]=87+calor*112;dados.data[o+1]=90+calor*62;dados.data[o+2]=118+calor*37;dados.data[o+3]=Math.min(175,dens*185);
    }
    pincel.putImageData(dados,0,0);ctx.drawImage(nuvens,0,.17*h,w,.335*h);
    const tex=new CanvasTexture(tela);tex.colorSpace=SRGBColorSpace;
    const panorama=new Image();
    panorama.onload=()=>{
        // Cada metade do horizonte encontra a vizinha na mesma cordilheira.
        const larga=w/2,topo=h*.25,faixa=h*.41;
        const camada=document.createElement("canvas");camada.width=w;camada.height=h;
        const c=camada.getContext("2d");
        c.drawImage(panorama,0,topo, larga,faixa);
        c.save();c.translate(w,0);c.scale(-1,1);c.drawImage(panorama,0,topo, larga,faixa);c.restore();
        const mascara=c.createLinearGradient(0,topo,0,topo+faixa);
        for(const [p,alpha] of [[0,0],[.16,1],[.88,1],[1,0]])mascara.addColorStop(p,`rgba(0,0,0,${alpha})`);
        c.globalCompositeOperation="destination-in";c.fillStyle=mascara;c.fillRect(0,topo,w,faixa);
        ctx.drawImage(camada,0,0);tex.needsUpdate=true;atualizar();
    };
    panorama.src=new URL("./modelos/texturas/serras-da-galicia.webp?v=6a29d2ebbbc4",import.meta.url).href;
    tex.addEventListener("dispose",()=>{panorama.onload=null;});
    return tex;
}

function disco(tipo) {
    const tela=document.createElement("canvas");tela.width=tela.height=128;const ctx=tela.getContext("2d");
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [stop,color] of (tipo==="lua"?[[0,"#fff4d7"],[.44,"#fff0d0"],[.46,"#fff0d0"],[.47,"rgba(247,220,178,.30)"],[.63,"rgba(243,211,176,.12)"],[1,"rgba(243,211,176,0)"]]:[[0,"rgba(255,236,179,1)"],[.12,"rgba(255,219,153,.70)"],[.44,"rgba(245,162,76,.18)"],[1,"rgba(210,126,60,0)"]]))g.addColorStop(stop,color);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    const t=new CanvasTexture(tela);t.colorSpace=SRGBColorSpace;return t;
}

function estandarte(cena,x,y,z,angulo,escala,vinho) {
    const grupo=new Group();grupo.position.set(x,y,z);grupo.rotation.y=angulo;grupo.scale.setScalar(escala);cena.add(grupo);
    const tela=document.createElement("canvas");tela.width=192;tela.height=272;
    const ctx=tela.getContext("2d"),f=ctx.createLinearGradient(0,0,192,0);
    f.addColorStop(0,"#351f35");f.addColorStop(.28,vinho);f.addColorStop(.7,"#67404b");f.addColorStop(1,vinho);
    ctx.fillStyle=f;ctx.fillRect(0,0,192,272);ctx.strokeStyle="#e6c791";ctx.lineWidth=3;
    ctx.strokeRect(9,8,174,249);ctx.lineWidth=2;ctx.strokeRect(15,14,162,237);
    // Concha bordada que orienta o peregrino ao longo da estrada.
    ctx.beginPath();ctx.moveTo(94,164);
    for(let i=0;i<=8;i++){
        const a=Math.PI+(Math.PI*i/8),ex=96+Math.cos(a)*56,ey=136+Math.sin(a)*48;
        ctx.quadraticCurveTo(ex-6,ey-7,ex,ey);
    }
    ctx.lineTo(100,164);ctx.closePath();ctx.fillStyle="#ddbf87";ctx.fill();
    ctx.strokeStyle="#865e4e";ctx.lineWidth=2.4;
    for(let i=1;i<8;i++){const a=Math.PI+Math.PI*i/8;ctx.beginPath();ctx.moveTo(97,159);ctx.lineTo(96+Math.cos(a)*54,136+Math.sin(a)*46);ctx.stroke();}
    const mapa=new CanvasTexture(tela);mapa.colorSpace=SRGBColorSpace;
    const p=[],uv=[],v=(u,t)=>[(u-.5)*.58,-.88*t-(1-Math.abs(u*2-1))*.19*t,.018*Math.cos(u*6*Math.PI)+t*.035];
    for(let i=0;i<8;i++){
        const a=i/8,b=(i+1)/8;
        for(const [u,t] of [[a,0],[a,1],[b,1],[a,0],[b,1],[b,0]]){p.push(...v(u,t));uv.push(u,1-t);}
    }
    const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(p,3));g.setAttribute("uv",new Float32BufferAttribute(uv,2));g.computeVertexNormals();
    grupo.add(new Mesh(g,new MeshStandardMaterial({map:mapa,side:DoubleSide,roughness:.9})));
    const haste=new Mesh(new CylinderGeometry(.022,.022,.77,8),new MeshStandardMaterial({color:0x9e7953,roughness:.64}));
    haste.rotation.z=Math.PI/2;haste.position.y=.026;grupo.add(haste);
}

function plantarFlores(cena,random,rota,alturaDoPiso,livre){
    const pos=[],cor=[],folha=new Color(),paleta=["#55634c","#667354","#6f7b58","#605f4c","#707353"];
    for(let i=0;i<3300;i++){
        const x=random()*22-11,z=random()*14-7;
        if(!livre(x,z)||rota.some(p=>(x-p.x)**2+(z-p.z)**2<.113))continue;
        if(Math.hypot((x+8.55)/.76,(z-3.25)/.54)<1)continue;
        const y=alturaDoPiso(x,z)-.005,flor=random()<.075;
        for(let j=0;j<4;j++){
            const sx=x+(random()-.5)*.095,sz=z+(random()-.5)*.095,a=random()*Math.PI*2,h=.021+random()*.052,dx=Math.cos(a)*.005,dz=Math.sin(a)*.005;
            const ponta=[sx+Math.sin(a+.6)*.038,y+h,sz+Math.cos(a+.6)*.038];
            pos.push(sx-dx,y,sz-dz,sx+dx,y,sz+dz,...ponta);
            folha.set(paleta[(i+j)%paleta.length]);cor.push(folha.r*.7,folha.g*.7,folha.b*.7,folha.r,folha.g,folha.b,folha.r*1.23,folha.g*1.23,folha.b*1.23);
            if(flor&&j===0){
                pos.push(ponta[0]-.014,ponta[1],ponta[2],ponta[0]+.014,ponta[1],ponta[2],ponta[0],ponta[1]+.038,ponta[2]);
                folha.set(i%2?"#ddc59a":"#bb91ac");for(let k=0;k<3;k++)cor.push(folha.r,folha.g,folha.b);
            }
        }
    }
    const geo=new BufferGeometry();geo.setAttribute("position",new Float32BufferAttribute(pos,3));geo.setAttribute("color",new Float32BufferAttribute(cor,3));
    cena.add(new Mesh(geo,new MeshBasicMaterial({side:DoubleSide,vertexColors:true})));
}

function portal(cena,base) {
    function revestimento(x,y,z,w,h,porta=false){
        const t=document.createElement("canvas");t.width=160;t.height=256;const c=t.getContext("2d");
        if(porta){
            c.fillStyle="#633f35";c.fillRect(0,0,160,256);
            for(let i=0;i<8;i++){
                const u=i*20;c.fillStyle=i%2?"#9b6750":"#875540";c.fillRect(u+2,0,17,256);
                c.strokeStyle="#633d35";c.lineWidth=1;
                for(let j=0;j<3;j++){c.beginPath();c.moveTo(u+5+j*4,0);c.bezierCurveTo(u+j*3,74,u+23-j*2,126,u+6+j*3,256);c.stroke();}
            }
            c.fillStyle="#432f36";c.fillRect(78,0,4,256);
            for(const altura of [98,197])for(const s of [-1,1]){
                const ox=s<0?0:160;c.beginPath();c.moveTo(ox,altura);c.lineTo(ox-s*54,altura+2);c.lineTo(ox-s*66,altura+5);
                c.lineTo(ox-s*55,altura+9);c.lineTo(ox,altura+11);c.fill();
                for(let j=1;j<4;j++){c.beginPath();c.arc(ox-s*j*14,altura+5,2,0,2*Math.PI);c.fillStyle="#d2ad71";c.fill();c.fillStyle="#432f36";}
            }
            for(const xx of [66,94]){c.beginPath();c.arc(xx,155,6,0,2*Math.PI);c.strokeStyle="#e5bb72";c.lineWidth=3;c.stroke();}
        }else{
            c.fillStyle="#3e3443";c.fillRect(0,0,160,256);
            for(let j=-1;j<8;j++)for(let i=-1;i<6;i++){
                const xx=i*38+(j%2)*19,yy=j*31;
                c.beginPath();c.moveTo(xx,yy-24);c.lineTo(xx+14,yy);c.lineTo(xx,yy+24);c.lineTo(xx-14,yy);c.closePath();
                c.fillStyle=["#cd9182","#976778","#d6ae6f","#a7bcc1","#d9a361"][(i+2*j+15)%5];c.fill();
                c.strokeStyle="#5c4550";c.lineWidth=2;c.stroke();
            }
            for(let k=0;k<6;k++){
                c.save();c.translate(80,86);c.rotate(k*Math.PI/3);c.beginPath();c.ellipse(0,-22,12,20,0,0,Math.PI*2);
                c.fillStyle=k%2?"#b76972":"#d29a73";c.fill();c.strokeStyle="#654a4d";c.lineWidth=3;c.stroke();c.restore();
            }
            c.beginPath();c.arc(80,86,11,0,2*Math.PI);c.fillStyle="#f6d68f";c.fill();
        }
        const mapa=new CanvasTexture(t);mapa.colorSpace=SRGBColorSpace;
        // A soleira e a janela têm um contorno em arco, separado da moldura de pedra.
        const perfil=[[-.5,0],[.5,0],[.5,.7]];
        for(let i=1;i<=12;i++){const a=Math.PI*i/12;perfil.push([.5*Math.cos(a),.7+.3*Math.sin(a)]);}
        const pos=[],uv=[];
        for(let i=1;i<perfil.length-1;i++)for(const [u,v] of [perfil[0],perfil[i],perfil[i+1]]){
            pos.push(u*w,v*h,0);uv.push(u+.5,v);
        }
        const geo=new BufferGeometry();geo.setAttribute("position",new Float32BufferAttribute(pos,3));geo.setAttribute("uv",new Float32BufferAttribute(uv,2));geo.computeVertexNormals();
        const material=porta?new MeshStandardMaterial({map:mapa,roughness:.93}):new MeshBasicMaterial({map:mapa});
        const vitral=new Mesh(geo,material);vitral.position.set(x,y,z);cena.add(vitral);
    }
    revestimento(7.65,base+.14,-2.456,.36,.57,true);
    revestimento(7.65,base+1.015,-2.448,.29,.49);
    for(const lado of [-1,1])revestimento(7.65+lado*.52,base+1.09,-2.471,.14,.37);
    for(const lado of [-1,1])revestimento(7.65+lado*1.27,base+.85,-2.467,.15,.45);
}

export function criarPaisagem(cena,postes,alturaDoPiso,rota,livre,bosque,curso,baseFachada,atualizar){
    const random=gerador(1981);
    const ceu=new Mesh(new SphereGeometry(77,64,32),new MeshBasicMaterial({map:pintarCeu(random,atualizar),side:BackSide,depthWrite:false,fog:false}));
    ceu.renderOrder=-10;cena.add(ceu);
    const lua=new Sprite(new SpriteMaterial({map:disco("lua"),fog:false,depthWrite:false,transparent:true}));
    lua.position.set(41,13,-32);lua.scale.set(2.1,2.1,1);cena.add(lua);
    const geo=new BufferGeometry(), em=[], cores=[];
    const camadas=[[0,-.16,"#535f50"],[12,-.18,"#505f4e"],[16,.31,"#536354"],[21,.46,"#626d64"],[27,.89,"#6f7876"],[34,1.04,"#7d8384"],[42,1.5,"#93949c"]], n=110;
    const aneis=camadas.map(([raio,altura,cor],j)=>Array.from({length:n},(_,i)=>{
        const a=i*2*Math.PI/n,r=raio*(1+.035*Math.cos(5*a+.9*j));
        const elevacao=j<2?altura:altura+(Math.sin(3*a+j)+Math.cos(7*a+j*.61)*.6+Math.sin(17*a+j*2)*.23)*j*.14+random()*.08;
        return [Math.cos(a)*r,elevacao,Math.sin(a)*r*.85,cor];
    }));
    function triangulo(a,b,c){
        const tint=new Color(a[3]);tint.multiplyScalar(.94+.12*random());
        for(const p of [a,b,c]){em.push(p[0],p[1],p[2]);cores.push(tint.r,tint.g,tint.b);}
    }
    for(let j=0;j<aneis.length-1;j++)for(let i=0;i<n;i++){
        const k=(i+1)%n;triangulo(aneis[j][i],aneis[j+1][i],aneis[j+1][k]);triangulo(aneis[j][i],aneis[j+1][k],aneis[j][k]);
    }
    geo.setAttribute("position",new Float32BufferAttribute(em,3));geo.setAttribute("color",new Float32BufferAttribute(cores,3));geo.computeVertexNormals();
    cena.add(new Mesh(geo,new MeshBasicMaterial({vertexColors:true,side:DoubleSide})));
    criarBosque(cena,bosque,random,atualizar);
    const agua=criarRibeira(cena,curso,alturaDoPiso,random);
    plantarFlores(cena,random,rota,alturaDoPiso,livre);
    estandarte(cena,-8.45,alturaDoPiso(-8.09,1.15)+.48,1.07,-Math.PI/2,.44,"#864152");
    for(const lado of [-1,1])estandarte(cena,7.65+lado*1.27,baseFachada+.76,-2.45,0,.71,"#7b364d");
    portal(cena,baseFachada);
    const materialFacho=new SpriteMaterial({map:disco("chama"),blending:AdditiveBlending,transparent:true,depthWrite:false});
    const luzes=[];
    for(const p of postes){
        const luz=new Sprite(materialFacho);luz.position.set(p.x,p.y+.58,p.z);
        luz.scale.setScalar(.63);cena.add(luz);luzes.push(luz);
    }
    const moscas=[];
    for(let i=0;i<60;i++){
        const x=random()*19-9.5,z=random()*10-5;moscas.push(x,alturaDoPiso(x,z)+.31+random()*.46,z);
    }
    const atributos=new Float32BufferAttribute(moscas,3), vagaGeo=new BufferGeometry();
    vagaGeo.setAttribute("position",atributos);
    const vagalumes=new Points(vagaGeo,new PointsMaterial({size:.048,color:"#ffd49a",transparent:true,opacity:.80,depthWrite:false,map:materialFacho.map,blending:AdditiveBlending}));
    cena.add(vagalumes);
    return tempo=>{
        agua(tempo);
        for(let i=0;i<luzes.length;i++)luzes[i].scale.setScalar(.34+Math.sin(tempo*2.6+i)*.025);
        for(let i=0;i<moscas.length;i+=3)atributos.setXYZ(i/3,moscas[i]+Math.sin(tempo*.45+i)*.13,moscas[i+1]+Math.sin(tempo*.64+i)*.085,moscas[i+2]+Math.cos(tempo*.33+i)*.1);
        atributos.needsUpdate=true;
    };
}
