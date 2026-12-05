import { Color } from "./vendor/three-0.187.0.js?v=20925268a5a4";

// O próprio Blender marca as faces que recebem os pés: terreno, estrada,
// escadaria e tabuleiro. A procura fica restrita ao quadrado ocupado pelo pé.
export function lerPiso(cena){
    const zonas=new Map(),passo=.56;
    const indice=v=>Math.floor(v/passo);
    const chave=(x,z)=>(x+96)*256+z+96;
    cena.traverse(mesh=>{
        if(mesh.material?.name!=="Piso percorrivel")return;
        const {index,attributes:{position:p,color:cores}}=mesh.geometry,cor=new Color();
        for(let i=0;i<index.count;i+=3){
            const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
            const x=p.getX(a),y=p.getY(a),z=p.getZ(a);
            const bx=p.getX(b)-x,bz=p.getZ(b)-z,cx=p.getX(c)-x,cz=p.getZ(c)-z;
            const d=bx*cz-cx*bz;
            if(Math.abs(d)<1e-8)continue;
            const pedra=["c7b89c","9e8476","c4b191"].includes(cor.fromBufferAttribute(cores,a).getHexString());
            const face={x,y,z,bx,bz,cx,cz,by:p.getY(b)-y,cy:p.getY(c)-y,d,pedra};
            const i0=indice(x+Math.min(0,bx,cx)),i1=indice(x+Math.max(0,bx,cx));
            const j0=indice(z+Math.min(0,bz,cz)),j1=indice(z+Math.max(0,bz,cz));
            for(let u=i0;u<=i1;u++)for(let v=j0;v<=j1;v++){
                const k=chave(u,v);
                if(!zonas.has(k))zonas.set(k,[]);
                zonas.get(k).push(face);
            }
        }
    });
    function amostrar(x,z,material=false){
        let maior=-Infinity,pedra=false;
        const faces=zonas.get(chave(indice(x),indice(z)));
        if(!faces)return;
        for(const f of faces){
            const dx=x-f.x,dz=z-f.z;
            const u=(dx*f.cz-dz*f.cx)/f.d,v=(dz*f.bx-dx*f.bz)/f.d;
            if(u>=-.00001&&v>=-.00001&&u+v<=1.00001){
                const y=f.y+u*f.by+v*f.cy;
                if(y>maior){maior=y;pedra=f.pedra;}
            }
        }
        return material?(pedra?"pedra":"terra"):Number.isFinite(maior)?maior:undefined;
    }
    return amostrar;
}
