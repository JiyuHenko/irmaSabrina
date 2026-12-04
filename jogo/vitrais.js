import {CanvasTexture, SRGBColorSpace} from "./vendor/three-0.187.0.js?v=6a29d2ebbbc4";

const tau=2*Math.PI;
const joias=[["#173a75","#3568af","#90244a","#daac50","#678a89"],["#7c2944","#ab4a54","#2b486c","#e7b86c","#578d9a"],["#384379","#445ea8","#79569a","#d6ac67","#7a9aa8"]];

function superficie(w,h){
    const tela=document.createElement("canvas");tela.width=w;tela.height=h;
    const textura=new CanvasTexture(tela);textura.colorSpace=SRGBColorSpace;textura.anisotropy=2;
    return textura;
}

function ogiva(c,w,h,inset){
    const x0=inset,x1=w-inset,y=h*.34,meio=w/2;
    c.beginPath();c.moveTo(x0,h-inset);c.lineTo(x0,y);
    c.bezierCurveTo(x0,y*.59,meio*.47,y*.36,meio,inset);
    c.bezierCurveTo(w-meio*.47,y*.36,x1,y*.59,x1,y);
    c.lineTo(x1,h-inset);c.closePath();
}
function lanceta(t,i,imagem){
    const c=t.image.getContext("2d"),w=t.image.width,h=t.image.height,cores=joias[i];
    c.clearRect(0,0,w,h);c.save();ogiva(c,w,h,3);c.clip();
    if(imagem){
        const terco=imagem.naturalWidth/3;
        c.drawImage(imagem,i*terco,0,terco,imagem.naturalHeight,0,0,w,h);
    }else{
        c.fillStyle="#33313a";c.fillRect(0,0,w,h);c.lineWidth=1.8;c.strokeStyle="#262938";
        const g=w/7;
        for(let y=-2;y<19;y++)for(let x=-1;x<8;x++){
            const a=x*g+(y&1)*g/2,b=y*g;
            c.beginPath();c.moveTo(a,b-g);c.lineTo(a+g/2,b);c.lineTo(a,b+g);c.lineTo(a-g/2,b);c.closePath();
            c.fillStyle=cores[Math.abs(y*13+x*17+i)%5];c.fill();c.stroke();
        }
    }
    for(const [e,cor,peso] of [[4,"#312b30",7],[10,"#c99b64",3],[15,"#423442",3]]){
        ogiva(c,w,h,e);c.strokeStyle=cor;c.lineWidth=peso;c.stroke();
    }
    for(const frac of [.39,.72]){c.fillStyle="#252731b0";c.fillRect(0,Math.round(h*frac),w,2);}
    c.restore();t.needsUpdate=true;
}

function desenharRosa(t){
    const c=t.image.getContext("2d"),size=t.image.width;
    c.clearRect(0,0,size,size);c.save();c.translate(size/2,size/2);c.scale(size/512,size/512);
    function disco(r,cor){
        c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=cor;c.fill();
    }
    function aro(r,linha,cor){c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=cor;c.lineWidth=linha;c.stroke();}
    function petala(ri,ro,l,cor,moldura){
        c.beginPath();c.moveTo(ri,0);c.bezierCurveTo(ri+(ro-ri)*.43,-l,ro-13,-l*.87,ro,0);
        c.bezierCurveTo(ro-13,l*.87,ri+(ro-ri)*.43,l,ri,0);c.closePath();c.fillStyle=cor;c.fill();
        c.strokeStyle=moldura;c.lineWidth=4.5;c.stroke();
    }
    disco(252,"#302d38");aro(246,6,"#ab987c");aro(236,3,"#73615d");
    for(let i=0;i<24;i++){
        c.save();c.rotate(i*tau/24);petala(165,231,20,joias[i%3][(i+1)%5],"#292834");
        petala(177,223,12,joias[(i+1)%3][i%5],"#423a45");aroLocal(204,0,3.8,"#f3cb79");c.restore();
    }
    for(let i=0;i<12;i++){
        c.save();c.rotate((i+.25)*tau/12);
        petala(37,178,40,i%3===0?"#983a54":i%3===1?"#224b87":"#684b88","#b7a588");
        petala(49,165,31,i%3===0?"#a8495f":"#497ba1","#363443");
        petala(66,145,22,i%2?"#762f54":"#31557a","#d1ac7d");
        c.strokeStyle="#322d3d";c.lineWidth=2.1;for(const x of [81,101,124]){c.beginPath();c.moveTo(x,-20);c.quadraticCurveTo(x+9,0,x,20);c.stroke();}
        aroLocal(151,0,4,"#ffc27d");c.restore();
    }
    function aroLocal(x,y,r,cor){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=cor;c.fill();}
    disco(42,"#9e8169");disco(35,"#782c43");aro(26,2.5,"#e8bc7c");
    for(let i=0;i<8;i++){c.save();c.rotate(i*tau/8);petala(5,30,7,"#e1a758","#4e3b42");c.restore();}
    disco(8,"#fff0ae");c.restore();t.needsUpdate=true;
}

function projecao(textura,janela){
    const c=textura.image.getContext("2d"),w=textura.image.width,h=textura.image.height;
    c.clearRect(0,0,w,h);c.save();
    c.filter="blur(2px) saturate(1.5) brightness(1.3)";c.drawImage(janela.image,8,9,w-16,h-18);
    c.filter="none";c.globalCompositeOperation="destination-in";
    const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#ffffff20");grad.addColorStop(.18,"#ffffffd0");grad.addColorStop(.7,"#ffffffdf");grad.addColorStop(1,"#ffffff20");
    c.fillStyle=grad;c.fillRect(0,0,w,h);c.restore();
    // O chumbo intercepta a luz; só os fragmentos translúcidos tingem a cantaria.
    const pixels=c.getImageData(0,0,w,h);
    for(let k=0;k<pixels.data.length;k+=4){
        const v=Math.max(pixels.data[k],pixels.data[k+1],pixels.data[k+2])/255;
        pixels.data[k+3]*=v*v;
    }
    c.putImageData(pixels,0,0);textura.needsUpdate=true;
}

// O vitral e sua projeção no chão são duas leituras da mesma imagem.
export function criarVitrais(aoCarregar=()=>{}){
    const lancetas=joias.map(()=>superficie(256,512)),projecoes=joias.map(()=>superficie(128,256)),rosa=superficie(512,512);
    const todas=[...lancetas,...projecoes,rosa];
    const imagem=new Image();
    function pintar(fonte){lancetas.forEach((t,i)=>{lanceta(t,i,fonte);projecao(projecoes[i],t);});}
    pintar(null);desenharRosa(rosa);
    imagem.onload=()=>{pintar(imagem);aoCarregar();};
    imagem.src=new URL("./modelos/texturas/vitrais-da-peregrinacao.webp?v=6a29d2ebbbc4",import.meta.url).href;
    return {lancetas,projecoes,rosa,destruir(){imagem.onload=null;todas.forEach(t=>t.dispose());}};
}
