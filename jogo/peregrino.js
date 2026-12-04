import {
    Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, DoubleSide, BufferGeometry, Float32BufferAttribute,
    BoxGeometry, CylinderGeometry, SphereGeometry, IcosahedronGeometry, TorusGeometry
} from "./vendor/three-0.187.0.js?v=daaee1257c8b";

const tom = (cor, padrao) => /^#[0-9a-f]{6}$/i.test(cor) ? cor : padrao;
const tecido = cor => new MeshStandardMaterial({color:cor,roughness:.94,flatShading:true});

// Manto aberto na frente e mais comprido nas costas, com pregas no tecido.
function talharManto() {
    const atributos=[], gomos=18;
    function ponto(j,i) {
        const a=(.15 + i/gomos*1.70)*Math.PI, lado=Math.cos(a);
        const ondula=Math.cos(i*Math.PI*.96);
        const raio=[.155,.29,.39][j]+ondula*[0,.018,.036][j];
        const altura=[.97,.82,.32+lado*.083+(i%2)*.016][j];
        return [Math.sin(a)*raio,altura,Math.cos(a)*(raio*.72)-j*.049];
    }
    for(let j=0;j<2;j++)for(let i=0;i<gomos;i++){
        const a=ponto(j,i),b=ponto(j,i+1),c=ponto(j+1,i+1),d=ponto(j+1,i);
        atributos.push(...a,...b,...c,...a,...c,...d);
    }
    const geo=new BufferGeometry();
    geo.setAttribute("position",new Float32BufferAttribute(atributos,3));geo.computeVertexNormals();
    return geo;
}

export function peregrino() {
    const grupo=new Group(), corpo=new Group();
    grupo.add(corpo);
    const manto=tecido("#a34e55");manto.side=DoubleSide;
    const pele=tecido("#b78063"), tunica=tecido("#5b5d65"), couro=tecido("#53372e"), bota=tecido("#332730");
    const forro=tecido("#d8b57c"), cabelo=tecido("#3c2b30"), ouro=new MeshStandardMaterial({color:"#ddae63",metalness:.38,roughness:.45});
    const linha=tecido("#a68161"), marfim=tecido("#eddbb3"), olhos=tecido("#392b31");
    function montar(pai,geo,mat,x,y,z){
        const mesh=new Mesh(geo,mat);mesh.position.set(x,y,z);pai.add(mesh);return mesh;
    }
    const bola=(pai,x,y,z,r,mat,sx=1,sy=1,sz=1)=>{
        const q=montar(pai,new SphereGeometry(r,10,8),mat,x,y,z);q.scale.set(sx,sy,sz);return q;
    };
    const cil=(pai,x,y,z,cima,baixo,h,mat,n=10)=>montar(pai,new CylinderGeometry(cima,baixo,h,n),mat,x,y,z);
    const caixa=(pai,x,y,z,w,h,d,mat)=>montar(pai,new BoxGeometry(w,h,d),mat,x,y,z);
    const membros=[-1,1].map(s=>{
        const perna=new Group();perna.position.set(s*.113,.46,0);corpo.add(perna);
        cil(perna,0,-.13,0,.086,.07,.27,tunica);
        cil(perna,0,-.315,0,.083,.079,.20,bota);
        cil(perna,0,-.241,0,.095,.092,.042,couro);
        bola(perna,0,-.400,.045,.103,bota,.88,.61,1.36);
        const braco=new Group();braco.position.set(s*.22,.86,.002);corpo.add(braco);
        cil(braco,s*.028,-.11,0,.087,.065,.24,tunica);
        bola(braco,s*.052,-.255,.04,.065,pele,.89,1.05,1);
        return {perna,braco};
    });
    cil(corpo,0,.653,0,.193,.268,.49,tunica,12);
    cil(corpo,0,.69,0,.218,.234,.068,couro,12);
    caixa(corpo,0,.692,.227,.083,.047,.018,ouro);
    const capa=montar(corpo,talharManto(),manto,0,0,0);
    cil(corpo,0,.882,0,.152,.297,.143,manto,12);
    bola(corpo,.05,.879,.202,.052,marfim,1,.89,.33);
    const argola=montar(corpo,new TorusGeometry(.037,.009,5,10),ouro,-.043,.887,.211);
    argola.rotation.z=.4;
    const cabeca=new Group();cabeca.position.y=1.116;corpo.add(cabeca);
    bola(cabeca,0,0,0,.207,pele,.93,1.13,.90);
    bola(cabeca,0,-.005,.174,.058,pele,.64,.77,.8);
    for(const s of [-1,1]){
        bola(cabeca,.181*s,-.006,-.001,.044,pele,.58,1,.72);
        bola(cabeca,.075*s,.031,.158,.024,olhos,.77,.85,.44);
        caixa(cabeca,.078*s,.078,.151,.062,.016,.013,cabelo).rotation.z=s*.14;
    }
    montar(cabeca,new IcosahedronGeometry(.209,1),cabelo,0,.093,-.04).scale.set(.98,.78,.91);
    const chapeu=new Group(), capuz=new Group();corpo.add(chapeu,capuz);
    cil(chapeu,0,1.267,-.007,.333,.323,.033,forro,18).rotation.z=-.066;
    cil(chapeu,0,1.372,-.023,.124,.213,.193,forro,12);
    cil(chapeu,0,1.316,-.02,.199,.221,.047,couro,12);
    bola(chapeu,-.13,1.323,.142,.041,marfim,1,1,.35);
    montar(capuz,new IcosahedronGeometry(.251,1),manto,0,1.18,-.087).scale.set(.98,1.16,.83);
    for(const s of [-1,1])bola(capuz,s*.171,1.151,.06,.073,manto,.69,1.89,.7);
    const cajado=new Group();cajado.position.set(-.075,-.175,.071);membros[0].braco.add(cajado);
    cil(cajado,0,0,0,.023,.034,1.14,couro,7).rotation.x=-.06;
    bola(cajado,0,.59,-.039,.048,ouro,.8,1.1,.8);
    const bolsa=caixa(corpo,.162,.535,.172,.18,.15,.10,couro);bolsa.rotation.z=-.10;
    caixa(corpo,.16,.56,.231,.15,.035,.018,linha);
    caixa(corpo,.015,.736,.193,.045,.45,.023,couro).rotation.z=.51;
    caixa(corpo,0,.681,-.268,.29,.239,.14,couro);
    const rolo=cil(corpo,0,.815,-.291,.075,.075,.37,forro);rolo.rotation.z=Math.PI/2;
    for(const s of [-1,1])cil(corpo,s*.103,.815,-.29,.079,.079,.023,couro).rotation.z=Math.PI/2;
    const sombra=cil(grupo,0,.009,0,.272,.272,.006,new MeshBasicMaterial({color:"#292832",transparent:true,opacity:.24,depthWrite:false}),20);
    grupo.scale.setScalar(1);
    return {
        grupo,
        personalizar(a={}){
            manto.color.set(tom(a.capa,"#a34e55"));pele.color.set(tom(a.pele,"#b78063"));
            capuz.visible=a.chapeu==="capuz";chapeu.visible=!capuz.visible&&a.chapeu!=="livre";
        },
        animar(fase=0,andando=false,salto=0){
            const passada=andando?Math.sin(fase):0;
            membros.forEach(({perna,braco},i)=>{
                const lado=i===0?1:-1;
                perna.rotation.x=lado*passada*.55-.27*salto;braco.rotation.x=-lado*passada*.33-.19*salto;
            });
            corpo.position.y=Math.abs(passada)*.047+.67*salto;
            capa.rotation.z=passada*.019;cabeca.rotation.z=passada*.012;
            sombra.scale.set(1-.29*salto,1,.76*(1-.29*salto));
        }
    };
}

export function liberarCena(cena) {
    const geometrias=new Set(), materiais=new Set(), texturas=new Set();
    cena.traverse(obj=>{
        if(obj.geometry)geometrias.add(obj.geometry);
        const lista=Array.isArray(obj.material)?obj.material:[obj.material];
        for(const mat of lista)if(mat){materiais.add(mat);if(mat.map)texturas.add(mat.map);}
    });
    for(const g of geometrias)g.dispose();
    for(const m of materiais)m.dispose();
    for(const t of texturas)t.dispose();
}
