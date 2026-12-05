/* Baldaquino, camarim de Santiago e frontal de prata da Capela Maior.
   As peças pequenas usam os mesmos lotes instanciados da cantaria. */
export function capelaMaior({z,bloco,quad,arco,superficie,caixa,cil,
    esfera,folha,barra,ouro,ouroClaro,ouroVelho,entalhe,repuxado,vela}) {
    const madeira=superficie("#4b322a"),negro=superficie("#443c39"),marfim=superficie("#e2d8bf");
    const prata=superficie("#c3b9a0",{metalness:.36,roughness:.38});
    const sombra=superficie("#4b3324"),pele=superficie("#bc8964"),manto=superficie("#9c7340"),olhos=superficie("#554336");
    prata.userData.drapeado=true;
    const tau=Math.PI*2;
    const ovo=(m,x,y,d,w,h,f)=>bloco(esfera,m,x,y,z+d,w,h,f);
    const hasteZ=(m,x,y,d,r,h)=>bloco(cil,m,x,y,z+d,r,h,r);
    const tira=(m,a,b,r)=>barra(m,a[0],a[1],z+a[2],b[0],b[1],z+b[2],r);
    function flor(x,y,d,r){
        ovo(ouroClaro,x,y,d,r*.37,r*.37,.043);
        for(let j=0;j<6;j++){
            const a=tau*j/6;
            ovo(ouro,x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,d-.015,r*.40,r*.40,.04);
        }
    }
    function enrole(x,y,d,raio,espelho=1,mat=ouroClaro){
        let anterior;
        for(let i=0;i<=26;i++){
            const t=i/26,a=4.8*t-1.50,r=raio*(1-.87*t);
            const p=[x+Math.cos(a)*r*espelho,y+Math.sin(a)*r,d+.025*Math.sin(a)];
            if(anterior)tira(mat,anterior,p,raio*.084);
            anterior=p;
        }
    }
    function fiada(d,y,meiaLargura){
        for(let i=-4;i<=4;i++){
            const x=meiaLargura*i/4;
            flor(x,y,d,.087);
            if(i<4)enrole(x+meiaLargura/8,y+.025,d,.12,i%2?1:-1,ouro);
        }
    }
    // Soalho de mármore escuro e degraus que sustentam um tabernáculo prateado.
    for(const [i,w,l] of [[0,4.74,4.95],[1,4.51,4.7],[2,4.30,4.41]]){
        bloco(caixa,i%2?marfim:negro,0,.06+i*.11,z,w,.125,l);
    }
    const mesa=1.45;
    bloco(caixa,madeira,0,.74,z+mesa,2.9,.77,.83);
    bloco(caixa,repuxado,0,.77,z+mesa+.43,2.81,.70,.065);
    for(const y of [.47,1.07])bloco(caixa,ouro,0,y,z+mesa+.48,2.87,.047,.062);
    for(let k=-2;k<=2;k++){
        const x=k*.54;
        bloco(caixa,ouroVelho,x,.765,z+mesa+.47,.026,.56,.043);
        ovo(prata,x,.764,mesa+.49,.133,.164,.04);
        if(k===0){
            tira(ouroClaro,[x,.66,mesa+.534],[x,.873,mesa+.534],.012);
            tira(ouroClaro,[x-.066,.795,mesa+.534],[x+.066,.795,mesa+.534],.012);
        }else{
            for(let j=-3;j<=3;j++){
                const a=j*.23;
                tira(ouro,[x,.712,mesa+.535],[x+Math.sin(a)*.106,.729+Math.cos(a)*.099,mesa+.535],.009);
            }
        }
    }
    bloco(caixa,marfim,0,1.16,z+mesa,3.12,.14,.99);
    const dz=.13;
    bloco(caixa,negro,0,.91,z+dz,2.12,1.1,1.0);
    for(const [y,w,h] of [[1.44,2.32,.13],[1.57,2.15,.1],[1.69,1.90,.13]]){
        bloco(caixa,prata,0,y,z+dz,w,h,.93);
    }
    // O nicho é recuado em relação ao altar, entre as quatro colunas do dossel.
    bloco(caixa,entalhe,0,2.7,z-.89,2.96,3.94,.22);
    ovo(sombra,0,3.05,-.70,1.02,1.53,.16);
    for(const s of [-1,1]){
        hasteZ(ouro,s*1.02,2.46,-.61,.093,1.95);
        hasteZ(ouroClaro,s*1.14,2.45,-.64,.052,2.11);
    }
    arco(-1.035,z-.61,1.035,z-.61,3.39,1.16,.15,ouro);
    arco(-1.155,z-.64,1.155,z-.64,3.42,1.28,.06,ouroClaro);
    for(let j=0;j<=22;j++){
        const a=j*Math.PI/22;
        tira(ouroClaro,[.62*Math.cos(a),3.50+.66*Math.sin(a),-.48],
            [1.01*Math.cos(a),3.56+.98*Math.sin(a),-.51],.023);
    }
    function imagem(x,y,d,t,mat,apostolo=false){
        const parte=(m,px,py,pd,w,h,f)=>ovo(m,x+px*t,y+py*t,d+pd*t,w*t,h*t,f*t);
        const membro=(m,a,b,r)=>tira(m,[x+a[0]*t,y+a[1]*t,d+a[2]*t],[x+b[0]*t,y+b[1]*t,d+b[2]*t],r*t);
        const pano=(mat,perfil,voltas)=>{
            const vert=(i,k)=>{
                const [altura,rx,rz,desvio,frente]=perfil[k],ang=i*tau/48,onda=Math.cos(ang*voltas+.11*k)*.025;
                return [x+(desvio+(rx+onda)*Math.cos(ang))*t,y+altura*t,z+d+(frente+(rz+onda*.7)*Math.sin(ang))*t];
            };
            for(let k=0;k<perfil.length-1;k++)for(let i=0;i<48;i++){
                quad(mat,vert(i,k),vert(i+1,k),vert(i+1,k+1),vert(i,k+1),
                    [i/48,k/6,(i+1)/48,k/6,(i+1)/48,(k+1)/6,i/48,(k+1)/6]);
            }
        };
        pano(mat,[[.10,.30,.21,0,.03],[.18,.293,.214,-.01,.03],[.39,.26,.19,.015,.045],
            [.55,.23,.17,.01,.05],[.68,.212,.16,0,.02],[.84,.20,.15,.012,0],
            [1.03,.28,.16,-.012,-.006],[1.11,.19,.13,0,0],[1.16,.10,.09,0,0]],9);
        parte(manto,-.169,.91,-.026,.16,.245,.17);
        const fio=apostolo?ouroClaro:ouro;
        for(let i=0;i<6;i++){
            const p=i/5;
            membro(fio,[-.27+p*.05,1.028-p*.05,.085],[-.19+.40*p,.64+.13*p,.203],.015);
        }
        parte(pele,0,1.23,.006,.075,.105,.068);
        parte(pele,0,1.365,.012,.132,.172,.125);
        parte(madeira,0,1.425,-.046,.138,.148,.112);
        for(const e of [-1,1]){
            parte(pele,e*.118,1.35,.025,.029,.052,.026);
            parte(madeira,e*.103,1.384,.073,.029,.118,.027);
            parte(olhos,e*.051,1.397,.118,.026,.006,.008);
            parte(olhos,e*.051,1.383,.124,.012,.007,.009);
            parte(pele,e*.062,1.363,.108,.042,.027,.025);
            for(let i=0;i<3;i++)parte(madeira,e*(.086-.020*i),1.297-.011*i,.096+i*.008,.024,.047+.005*i,.021);
        }
        parte(pele,0,1.358,.137,.023,.047,.023);
        parte(madeira,0,1.278,.101,.064,.048,.031);
        parte(pele,0,1.305,.139,.029,.009,.008);
        parte(ouro,0,1.39,-.145,.217,.217,.022);
        membro(mat,[-.20,1.01,0],[-.31,.80,.13],.079);membro(mat,[-.31,.80,.13],[-.12,.91,.22],.069);
        membro(mat,[.20,1.02,0],[.32,.86,.08],.081);membro(mat,[.32,.86,.08],[.39,1.01,.19],.065);
        parte(pele,.39,1.03,.19,.045,.062,.038);parte(pele,-.11,.91,.23,.056,.047,.035);
        for(const e of [-1,1])parte(madeira,e*.13,.096,.137,.074,.043,.13);
        if(apostolo){
            membro(ouroVelho,[.405,.07,.19],[.405,1.57,.19],.022);
            parte(ouroClaro,.405,1.59,.19,.048,.063,.048);
            parte(ouroClaro,-.095,1.02,.184,.064,.06,.018);
            // A concha prende a capa, com os raios da vieira abertos sobre o ombro.
            for(let i=-2;i<=2;i++)membro(marfim,[-.095,.989,.208],[-.095+i*.019,1.065-Math.abs(i)*.006,.210],.006);
        }
    }
    imagem(0,1.71,-.32,1.4,prata,true);
    for(const s of [-1,1])for(let i=0;i<3;i++){
        const d=-.49,x=s*(1.18+.045*i);
        enrole(x,2.25+i*.55,d,.23,s);
    }
    for(const s of [-1,1]){
        imagem(s*1.23,2.0,-.37,.58,ouro);
        for(const d of [-1.52,1.20]){
            const x=s*1.69;
            bloco(caixa,negro,x,.79,z+d,.76,.90,.77);
            for(const [y,w,h,m] of [[.42,.85,.12,marfim],[.56,.79,.11,ouro],[1.20,.79,.16,ouroVelho],[1.34,.86,.095,ouroClaro]]){
                bloco(caixa,m,x,y,z+d,w,h,w);
            }
            // O perfil lobulado gira no eixo para deixar a luz percorrer
            // a hélice dourada sem costuras entre secções de cilindro.
            const vertice=(j,k)=>{
                const u=j/60,ang=k*tau/32,fase=ang-u*tau*2.18;
                const r=(.218+.047*Math.cos(4*fase))*(1+.13*Math.sin(u*Math.PI));
                return [x+r*Math.cos(ang),1.44+3.40*u,z+d+r*Math.sin(ang)];
            };
            for(let j=0;j<60;j++)for(let k=0;k<32;k++){
                quad(ouro,vertice(j,k),vertice(j,k+1),vertice(j+1,k+1),vertice(j+1,k),
                    [k/32,j/22,(k+1)/32,j/22,(k+1)/32,(j+1)/22,k/32,(j+1)/22]);
            }
            for(const [y,r,h] of [[1.42,.33,.12],[1.54,.28,.10],[4.78,.26,.09],[4.88,.32,.12],[5.07,.37,.11]]){
                hasteZ(ouro,x,y,d,r,h);
            }
            for(let j=0;j<8;j++){
                const a=tau*j/8;
                bloco(folha,ouroClaro,x+.19*Math.sin(a),4.79,z+d+.19*Math.cos(a),.17,.34,.15,a);
            }
        }
    }
    for(const d of [-1.52,1.2]){
        bloco(caixa,madeira,0,5.20,z+d,3.95,.27,.58);
        bloco(caixa,entalhe,0,5.24,z+d+.12,3.97,.24,.51);
        for(const [y,w,h] of [[5.09,3.96,.07],[5.38,4.09,.11],[5.46,3.95,.06]]){
            bloco(caixa,ouroClaro,0,y,z+d,w,h,.66);
        }
        fiada(d+.39,5.23,1.78);
        for(const s of [-1,1]){
            enrole(s*1.17,5.83,d,.39,s);
            enrole(s*.62,5.67,d+.02,.21,-s);
            imagem(s*1.67,5.47,d,.63,ouro);
        }
    }
    for(const s of [-1,1]){
        for(const [y,w,h,m] of [[5.2,.52,.26,entalhe],[5.39,.69,.11,ouroClaro],[5.09,.60,.07,ouro]]){
            bloco(caixa,m,s*1.69,y,z-.16,w,h,3.28);
        }
    }
    // Forro entalhado do baldaquino: cinco caixotões em cada fiada e
    // florões suspensos. É a face visível quando se olha de baixo junto ao altar.
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
        const x=-1.34+.67*i,d=-1.12+.64*j;
        bloco(caixa,entalhe,x,5.57,z+d,.65,.09,.62);
        bloco(caixa,madeira,x,5.50,z+d,.47,.055,.44);
        bloco(caixa,ouroVelho,x,5.47,z+d,.42,.047,.39);
        ovo(ouroClaro,x,5.43,d,.092,.05,.092);
    }
    for(let i=-6;i<=6;i++){
        const x=i*.255,h=.09+.15*(1+Math.cos(i*Math.PI/3))/2;
        const d=1.46;
        quad(entalhe,[x-.14,5.10,z+d],[x+.14,5.10,z+d],[x+.095,5.04-h*.54,z+d+.02],
            [x,5.04-h,z+d+.03]);
        quad(ouro,[x-.14,5.10,z+d],[x,5.04-h,z+d+.03],[x-.09,5.04-h*.78,z+d+.02],[x-.135,5.05-h*.35,z+d]);
        ovo(ouroClaro,x,5.01-h,d+.03,.031,.049,.032);
    }
    const apex=6.81;
    for(let i=0;i<32;i++){
        const a=tau*i/32,b=tau*(i+1)/32;
        const vert=(t,u)=>[1.76*(1-u)*Math.cos(t),5.47+1.31*Math.sin(u*Math.PI/2),z-.14+1.37*(1-u)*Math.sin(t)];
        for(let k=0;k<7;k++){
            const lo=k/7,hi=(k+1)/7;
            quad(i%4===0?ouroClaro:entalhe,vert(a,lo),vert(b,lo),vert(b,hi),vert(a,hi),
                [i/8,lo,(i+1)/8,lo,(i+1)/8,hi,i/8,hi]);
        }
    }
    for(let i=0;i<8;i++){
        const a=tau*i/8;
        let ant;
        for(let j=0;j<=12;j++){
            const u=j/12,p=[1.95*(1-u)*Math.cos(a),5.49+1.33*Math.sin(u*Math.PI/2),-.14+1.48*(1-u)*Math.sin(a)];
            if(ant)tira(ouroClaro,ant,p,.040);
            ant=p;
        }
    }
    hasteZ(ouro,0,apex,-.14,.19,.18);
    ovo(ouroClaro,0,6.97,-.14,.17,.17,.17);
    tira(ouroClaro,[0,7.06,-.14],[0,7.52,-.14],.036);
    tira(ouroClaro,[-.13,7.36,-.14],[.13,7.36,-.14],.032);
    for(const s of [-1,1]) for(let j=0;j<3;j++){
        const x=s*(.86+j*.23),d=mesa-.17+j*.14,y=1.32+j*.055;
        hasteZ(ouro,x,y,d,.079,.20);
        hasteZ(marfim,x,y+.205,d,.036,.30);
        ovo(vela,x,y+.405,d,.026,.063,.025);
    }
}
