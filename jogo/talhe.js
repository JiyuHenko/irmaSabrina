import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Mesh, SRGBColorSpace } from "./vendor/three-0.187.0.js?v=ea98ae4d44f2";

const volta=2*Math.PI;
const quadrantes={la:[0,0],couro:[1,0],pele:[0,1],liso:[1,1],olho:[2,1]};
let atlas;

export function texturaTraje(){
    if(!atlas){
        const lado=192;
        atlas=document.createElement("canvas");atlas.width=3*lado;atlas.height=2*lado;
        const ctx=atlas.getContext("2d"), pixels=ctx.createImageData(atlas.width,atlas.height);
        let estado=24019;
        const ruido=()=>{estado=(Math.imul(1664525,estado)+1013904223)>>>0;return estado/4294967296;};
        for(let y=0;y<atlas.height;y++)for(let x=0;x<atlas.width;x++){
            const i=(y*atlas.width+x)*4, a=x%lado,b=y%lado;
            const fibra=Math.sin(a*.57+b*.1)*Math.sin(b*.28)+Math.sin(a*.135-b*.22);
            let valor=246;
            if(y<lado&&x<lado)valor=221+12*Math.cos((b%8<4?a+b:a-b)*Math.PI*.5)+fibra*4+ruido()*14;
            else if(y<lado)valor=217+fibra*6+ruido()*22+7*Math.sin(b*.09+a*.16+Math.sin(b*.15));
            else if(x<lado)valor=243+ruido()*10+fibra*1.2;
            pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=valor;pixels.data[i+3]=255;
            if(y>=lado&&x>=2*lado){
                const px=(a/lado-.49)*2, py=(.51-b/lado)*.57, r=Math.hypot(px,py);
                let rgb=[192,169,148];
                if(r<.35){
                    const fibra=Math.sin(Math.atan2(py,px)*39)*8+(ruido()-.5)*13;
                    rgb=r>.307?[67,52,42]:[96+fibra,74+fibra,46+fibra];
                    if(r<.149)rgb=[43,35,32];
                    if(Math.hypot(px+.073,py-.082)<.043)rgb=[213,201,174];
                }
                const sombra=1-.16*Math.max(0,py/.28);
                rgb.forEach((canal,k)=>{pixels.data[i+k]=canal*sombra;});
            }
        }
        ctx.putImageData(pixels,0,0);
    }
    const mapa=new CanvasTexture(atlas);mapa.colorSpace=SRGBColorSpace;mapa.anisotropy=2;return mapa;
}

// Cada peça rígida tem uma malha. Botões, costuras e divisões de tecido compartilham a mesma chamada de desenho.
export function talhar(pai,material,cores,nome){
    const pontos=[],indices=[],tons=[],uv=[],variaveis=[],costuras=[];
    const tintas=new Map();
    function vertice(p,tinta,tecido,u,v,luz){
        const n=pontos.length/3;
        if(!tintas.has(tinta))tintas.set(tinta,new Color(cores[tinta]||tinta));
        const cor=tintas.get(tinta);
        pontos.push(...p);tons.push(cor.r*luz,cor.g*luz,cor.b*luz);
        if(cores[tinta])variaveis.push([n,tinta,luz]);
        const [cx,cy]=quadrantes[tecido];
        uv.push((cx+.018+.964*u)/3,1-(cy+.018+.964*(1-v))/2);
        return n;
    }
    function superficie(perfil,tinta,tecido="la",op={}){
        const n=op.n||16, inicio=op.inicio||0, arco=op.arco??volta;
        const base=pontos.length/3;
        perfil.forEach(([y,rx,rz,cx=0,cz=0],j)=>{
            for(let i=0;i<=n;i++){
                const u=i/n,v=j/(perfil.length-1),a=inicio+u*arco;
                const p=[cx+rx*Math.sin(a),y,cz+rz*Math.cos(a)];
                if(op.ajustar)op.ajustar(p,a,v,j);
                const luz=op.sombra?op.sombra(a,v,j):1;
                vertice(p,tinta,tecido,u,v,luz);
                if(j>0&&i>0){
                    const d=base+j*(n+1)+i,c=d-1,b=d-n-1,h=b-1;
                    indices.push(h,b,d,h,d,c);
                }
            }
            const ini=base+j*(n+1),fim=ini+n;
            if(arco===volta && [0,1,2].every(k=>Math.abs(pontos[3*ini+k]-pontos[3*fim+k])<1e-6))costuras.push([ini,fim]);
        });
    }
    function painel(colunas,linhas,coordenada,tinta,tecido="pele"){
        const base=pontos.length/3;
        for(let j=0;j<=linhas;j++)for(let i=0;i<=colunas;i++){
            const u=i/colunas,v=j/linhas;
            vertice(coordenada(u,v),tinta,tecido,u,v,1);
            if(i&&j){const d=base+j*(colunas+1)+i,c=d-1,b=d-colunas-1,a=b-1;indices.push(a,b,d,a,d,c);}
        }
    }
    function ovo(centro,raios,tinta,tecido="liso",n=12,faixas=8){
        const [x,y,z]=centro,[rx,ry,rz]=raios,perfil=[];
        for(let i=0;i<=faixas;i++){
            const b=-Math.PI/2+Math.PI*i/faixas,r=Math.max(.0005,Math.cos(b));
            perfil.push([y+ry*Math.sin(b),rx*r,rz*r,x,z]);
        }
        superficie(perfil,tinta,tecido,{n});
    }
    function cordao(rota,raio,tinta,tecido="couro",n=6){
        const base=pontos.length/3;
        rota.forEach((p,j)=>{
            const a=rota[Math.max(0,j-1)],b=rota[Math.min(rota.length-1,j+1)];
            const h=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;
            const d=b.map((c,i)=>(c-a[i])/h);
            const u=Math.abs(d[2])<.93?[d[1],-d[0],0]:[0,d[2],-d[1]];
            const l=Math.hypot(...u);for(let k=0;k<3;k++)u[k]/=l;
            const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
            const r=Array.isArray(raio)?raio[j]:raio;
            for(let i=0;i<=n;i++){
                const ang=i/n*volta,s=Math.sin(ang),c=Math.cos(ang);
                vertice(p.map((o,k)=>o+r*(u[k]*c+v[k]*s)),tinta,tecido,i/n,j/(rota.length-1),1);
                if(i&&j){const f=base+j*(n+1)+i,e=f-1,b=f-n-1,a=b-1;indices.push(a,b,f,a,f,e);}
            }
        });
    }
    function faixa(rota,largura,tinta,tecido="couro"){
        const base=pontos.length/3;
        rota.forEach((p,i)=>{
            const q=rota[Math.min(rota.length-1,i+1)],t=rota[Math.max(0,i-1)];
            const dx=q[0]-t[0],dy=q[1]-t[1],l=Math.hypot(dx,dy)||1;
            for(const s of [-1,1])vertice([p[0]+s*dy/l*largura*.5,p[1]-s*dx/l*largura*.5,p[2]],tinta,tecido,(1+s)/2,i/(rota.length-1),1);
            if(i){const d=base+2*i;indices.push(d-2,d-1,d+1,d-2,d+1,d);}
        });
    }
    function montar(){
        const geo=new BufferGeometry();
        geo.setAttribute("position",new Float32BufferAttribute(pontos,3));geo.setIndex(indices);geo.computeVertexNormals();
        const normais=geo.attributes.normal;
        for(const [a,b] of costuras){
            const x=normais.getX(a)+normais.getX(b),y=normais.getY(a)+normais.getY(b),z=normais.getZ(a)+normais.getZ(b);
            const d=Math.hypot(x,y,z)||1;normais.setXYZ(a,x/d,y/d,z/d);normais.setXYZ(b,x/d,y/d,z/d);
        }
        geo.setAttribute("color",new Float32BufferAttribute(tons,3));geo.setAttribute("uv",new Float32BufferAttribute(uv,2));
        const mesh=new Mesh(geo,material);mesh.name=nome;pai.add(mesh);
        return variaveis.length?paleta=>{
            const c=geo.getAttribute("color");
            for(const [i,k,l] of variaveis){const tinta=paleta[k];c.setXYZ(i,tinta.r*l,tinta.g*l,tinta.b*l);}
            c.needsUpdate=true;
        }:null;
    }
    return {superficie,painel,ovo,cordao,faixa,montar};
}
