import { CanvasTexture, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from "./vendor/three-0.187.0.js?v=20925268a5a4";
import { talhar, texturaTraje } from "./talhe.js?v=20925268a5a4";

const la="#686859",linho="#bcb08e",couro="#684532",cera="#b4865c",sola="#352d29",castanho="#45352e",bronze="#b29a60",marfim="#e2d4ad";
const iniciais={capa:"#a34e55",pele:"#b78063",prega:"#713f46",sombraPele:"#95664f",boca:"#985f54"};
const tonalidade=(cor,padrao)=>/^#[0-9a-f]{6}$/i.test(cor)?cor:padrao;
const lado=[-1,1];
const pi=Math.PI;
function grupo(pai,x=0,y=0,z=0){
    const no=new Group();no.position.set(x,y,z);pai.add(no);return no;
}
function concha(p,x,y,z,tamanho,face){
    // Os sulcos nascem juntos junto à dobradiça e abrem em leque.
    const base=[x,y-.43*tamanho,z];
    p.ovo([x,y,z],[.47*tamanho,.49*tamanho,.13*tamanho],marfim,"liso",14,8);
    for(let k=-3;k<=3;k++){
        const a=k*.34,px=x+Math.sin(a)*.47*tamanho,py=y+Math.cos(a)*.48*tamanho;
        p.cordao([base,[x+(px-x)*.53,y+.01*tamanho,z+face*.145*tamanho],[px,py,z+face*.043*tamanho]],.022*tamanho,"#b7a589","liso",4);
    }
}

function vestirTronco(t){
    t.superficie([[.563,.151,.103],[.570,.158,.106],[.63,.154,.102],[.74,.129,.098],[.83,.129,.092],[.96,.152,.104],[1.021,.151,.091],[1.058,.106,.075],[1.075,.062,.052]],la,"la",{n:24,ajustar:(p,a,v)=>{p[2]+=.004*Math.cos(a*9)*Math.sin(pi*v);}});
    t.superficie([[.577,.158,.106],[.589,.157,.107]],"#969076","la",{n:24});
    t.superficie([[.765,.135,.103],[.771,.139,.107],[.805,.140,.106],[.812,.135,.104]],couro,"couro",{n:20});
    t.ovo([-.027,.79,.104],[.028,.022,.009],bronze);
    t.ovo([-.027,.79,.112],[.015,.012,.003],sola);
    t.superficie([[1.015,.051,.046],[1.082,.052,.047],[1.135,.047,.047]],"pele","pele");
    t.faixa([[.133,1.016,.065],[.105,.965,.130],[.021,.865,.121],[-.076,.767,.109],[-.132,.726,.087]],.032,couro);
    t.faixa([[.135,1.014,.071],[.109,.964,.134],[.025,.866,.125],[-.072,.770,.113],[-.128,.729,.091]],.004,cera);
    // Bolsa oval de couro, com aba e botão.
    t.superficie([[.608,.026,.018,-.135,.075],[.623,.057,.029,-.136,.080],[.666,.066,.037,-.141,.087],[.705,.055,.031,-.140,.079],[.725,.029,.020,-.134,.075]],couro,"couro");
    t.ovo([-.141,.684,.111],[.052,.028,.010],"#826046","couro");
    t.ovo([-.141,.674,.120],[.007,.007,.004],bronze);
}

function vestirCapa(t){
    const inicio=.49,arco=2*pi-2*inicio;
    function pregas(p,a,v){
        const dobra=(Math.cos(12*a+.8*v)+.42*Math.cos(7*a-1.4*v))*(.006+.006*(1-v));
        p[0]+=Math.sin(a)*dobra;p[2]+=Math.cos(a)*dobra-.022*(1-v);
        p[1]+=(1-v)**3*(.052*Math.cos(a)+.01*Math.sin(5*a));
    }
    const perfil=[[.482,.204,.147],[.503,.207,.151],[.60,.198,.14],[.74,.185,.131],[.88,.200,.139],[.978,.224,.145],[1.023,.213,.132],[1.055,.155,.103],[1.075,.080,.066]];
    const molde={inicio,arco,n:54,ajustar:pregas,sombra:(a,v)=>.90+.10*Math.cos(12*a+.8*v)+.04*v};
    t.superficie(perfil,"capa","la",molde);
    // Dupla linha tecida acompanha as pregas da bainha.
    for(const [y,cor,larg] of [[.496,"prega",.014],[.510,"#b49a74",.003]]){
        const p=[[y,.209,.151],[y+larg,.209,.151]];
        t.superficie(p,cor,"la",{inicio,arco,n:54,ajustar:(p,a)=>pregas(p,a,0)});
    }
    for(const a of [inicio,2*pi-inicio]){
        const rota=perfil.map(([y,rx,rz],i)=>{
            const p=[Math.sin(a)*rx,y,Math.cos(a)*rz];pregas(p,a,i/(perfil.length-1));return p;
        });
        t.cordao(rota,.004,"prega","la");
    }
    t.superficie([[.950,.225,.152],[.983,.234,.149],[1.016,.227,.144],[1.050,.179,.119],[1.078,.100,.079],[1.092,.069,.063]],"capa","la",{
        inicio:.25,arco:2*pi-.5,n:36,ajustar:(p,a,v)=>{p[1]-=.026*Math.abs(Math.cos(a))*(1-v);p[2]+=.003*Math.sin(14*a);}
    });
    t.cordao([[-.050,1.020,.144],[-.018,1.007,.150],[.014,1.011,.150],[.057,1.035,.133]],.0028,bronze,"liso");
    t.ovo([.055,1.035,.133],[.012,.012,.005],bronze);
    t.superficie([[1.058,.073,.067],[1.073,.077,.071],[1.085,.070,.067],[1.096,.060,.059]],"prega","la",{n:26,ajustar:(p,a,v)=>{p[1]+=.008*Math.sin(a+.6)*(1-v);}});
}

function fazerBornal(t){
    // Saco amarrado, lona enrolada e a vieira presa à aba, visíveis na câmera traseira.
    t.superficie([[.665,.049,.034,0,-.122],[.686,.100,.057,0,-.14],[.727,.120,.065,0,-.146],[.823,.114,.063,0,-.151],[.900,.102,.047,0,-.135],[.920,.061,.026,0,-.119]],"#806146","couro",{n:22});
    t.superficie([[.746,.090,.052,0,-.157],[.777,.119,.056,0,-.157],[.846,.117,.055,0,-.157],[.870,.105,.051,0,-.152]],"#936e4b","couro",{n:22});
    t.ovo([0,.787,-.207],[.075,.047,.013],"#906744","couro",18);
    for(const s of lado){
        const x=s*.084;
        t.faixa([[s*.120,1.055,-.073],[s*.119,.984,-.127],[x,.872,-.193],[x,.785,-.217],[x,.699,-.183]],.018,couro);
        t.ovo([x,.791,-.219],[.011,.016,.004],bronze);
        t.faixa([[x,.797,-.224],[x,.715,-.194]],.008,cera);
    }
    const rolo=[[-.14,.917,-.139],[-.126,.922,-.140],[-.066,.923,-.141],[.062,.923,-.141],[.125,.921,-.140],[.141,.918,-.139]];
    t.cordao(rolo,[.033,.047,.048,.048,.046,.031],"#9b8870","la",16);
    for(const s of lado){
        const x=s*.082;t.cordao([[x-.008,.923,-.141],[x+.008,.923,-.141]],.05,couro,"couro",14);
        t.ovo([s*.136,.919,-.140],[.006,.032,.032],"#83725b","la");
    }
    t.cordao([[-.021,.842,-.203],[.002,.820,-.218],[.030,.843,-.206]],.004,linho,"la");
    concha(t,.003,.799,-.218,.057,-1);
}

function modelarRosto(t){
    // Queixo, maxilar, maçãs, têmporas e calota em secções distintas.
    const secoes=[[-.105,.028,.034,.015],[-.096,.049,.059,.011],[-.069,.068,.076,0],[-.039,.079,.078,0],[.005,.086,.082,0],[.048,.086,.083,0],[.087,.081,.077,0],[.111,.063,.059,0],[.124,.031,.030,0],[.128,.001,.001,0]];
    function raio(y){
        const j=secoes.findIndex(e=>e[0]>=y);
        if(j<=0)return j===0?secoes[0].slice(1):secoes.at(-1).slice(1);
        const a=secoes[j-1],b=secoes[j],f=(y-a[0])/(b[0]-a[0]);return a.slice(1).map((n,i)=>n+(b[i+1]-n)*f);
    }
    const g=(p,a,r)=>Math.exp(-(((p-a)/r)**2));
    function anatomia(x,y){
        const lado=Math.abs(x);
        return -.008*g(lado,.036,.020)*g(y,.010,.012)
            +.004*g(lado,.038,.027)*g(y,.029,.012)
            +.009*g(lado,.048,.023)*g(y,-.022,.022)
            +.005*g(lado,0,.032)*g(y,-.052,.019)
            +.004*g(lado,0,.030)*g(y,-.085,.014)
            +.016*g(lado,0,.012)*g(y,.003,.030)
            +.024*g(lado,0,.013)*g(y,-.018,.014)
            +.011*g(lado,.012,.008)*g(y,-.024,.008);
    }
    function frente(x,y){
        const [rx,rz,cz]=raio(y),c=Math.sqrt(Math.max(0,1-(x/rx)**2));
        return cz+rz*c+anatomia(x,y)*c*c;
    }
    const perfil=[];
    for(let i=0;i<secoes.length-1;i++){
        const [a]=secoes[i],[b]=secoes[i+1],n=Math.ceil((b-a)/.0055);
        for(let j=0;j<n;j++){const y=a+(b-a)*j/n,[rx,rz,cz]=raio(y);perfil.push([y,rx,rz,0,cz]);}
    }
    perfil.push([.128,.001,.001,0,0]);
    t.superficie(perfil,"pele","pele",{n:68,ajustar:(p,a)=>{const c=Math.max(0,Math.cos(a));p[2]+=anatomia(p[0],p[1])*c*c;},
        sombra:(a,v)=>.95+.055*v+.015*Math.cos(a)});
    for(const s of lado){
        const x=s*.0095,y=-.028;
        t.ovo([x,y,frente(x,y)-.0003],[.0032,.0014,.0014],"sombraPele","pele",8,4);
    }
    t.painel(14,4,(u,v)=>{
        const k=2*u-1,x=.022*k,f=1-k*k,linha=-.056+.0018*k*k;
        const y=linha+f*(v<.5 ? -.0048*(1-2*v):.0038*(2*v-1));
        return [x,y,frente(x,y)+.001+.0043*f*Math.sin(pi*v)];
    },"boca");
    const boca=[-.021,-.013,-.006,0,.006,.013,.021].map(x=>{
        const f=1-(x/.022)**2,y=-.056+.0018*(1-f);return [x,y,frente(x,y)+.0016+.0043*f];});
    t.cordao(boca,[.0003,.0006,.0007,.0007,.0007,.0006,.0003],"#855c4d","pele",5);
    for(const s of lado){
        t.ovo([s*.081,-.005,.001],[.013,.024,.014],"pele","pele",10);
        t.ovo([s*.089,-.004,.008],[.005,.014,.005],"sombraPele","pele",8);
        function palpebra(u,v){
            const k=2*u-1,x=s*.034+k*.017,f=.08+.92*(1-k*k),y=.008+.0017*k*s+(v-.5)*(v<.5 ? .010 : .0136)*f;
            return [x,y,frente(x,y)+.002+.006*f*(1-.45*(2*v-1)**2)];
        }
        t.painel(14,6,palpebra,"#ffffff","olho");
        for(const v of [0,1]){
            const borda=Array.from({length:13},(_,k)=>palpebra(k/12,v));
            t.cordao(borda,borda.map((_,k)=>(.3+.7*Math.sin(k*pi/12))*(v ? .0015 : .001)),v?"sombraPele":"pele","pele",5);
        }
        const arco=[.013,.022,.034,.044,.053].map((abs,i)=>{
            const x=s*abs,y=[.027,.030,.032,.031,.026][i];return [x,y,frente(x,y)+.001];});
        t.cordao(arco,[.0014,.0026,.003,.0023,.0006],castanho,"la",6);
    }
    const raizCab=[[-.070,.082,.080],[.030,.089,.087],[.087,.085,.078],[.119,.061,.054],[.132,.004,.004]];
    t.superficie(raizCab,castanho,"couro",{n:32,ajustar:(p,a,v)=>{p[1]+=.125*Math.max(0,Math.cos(a))**2*(1-v)**2;},sombra:a=>.94+.1*Math.sin(14*a)});
    // Ondas da nuca e mechas laterais.
    for(let i=0;i<12;i++){
        const a=.94+(2*pi-1.88)*i/11,s=Math.sin(a),c=Math.cos(a);
        t.cordao([[s*.077,.058,c*.077],[s*.086,.020,c*.082],[s*.088,-.034,c*.075],[s*.073,-.074-.014*Math.cos(i),c*.065]],[.009,.011,.010,.002],i%3===1?"#594133":castanho,"couro",6);
    }
}

function fazerChapeu(t){
    const feltro="#826746";
    function aba(p,a){p[1]+=.02*Math.abs(Math.sin(a))**3+.008*Math.sin(2*a)-.008*Math.cos(a);p[2]-=.007;}
    t.superficie([[.074,.105,.091],[.073,.148,.126],[.068,.178,.142],[.072,.182,.145],[.078,.178,.141],[.082,.107,.094]],feltro,"la",{n:40,ajustar:aba});
    t.superficie([[.077,.105,.097],[.088,.106,.098],[.127,.090,.085],[.158,.068,.064,-.006,-.007],[.162,.043,.039,-.012,-.008],[.158,.015,.013,-.014,-.008]],feltro,"la",{n:28,
        ajustar:(p,a,v)=>{p[1]-=.009*Math.max(0,Math.cos(2*a))*v*v;p[2]+=.003*Math.cos(7*a);}});
    t.superficie([[.086,.110,.104],[.102,.107,.101]],couro,"couro",{n:28});
    concha(t,-.041,.107,.103,.045,1);
}
function fazerCapuz(t){
    t.superficie([[-.180,.143,.111,0,-.008],[-.160,.132,.114,0,-.010],[-.102,.095,.100,0,-.010],[-.039,.096,.102,0,-.011],[.031,.102,.107,0,-.012],[.086,.093,.102,0,-.015],[.123,.078,.088,0,-.024],[.146,.051,.069,0,-.041],[.152,.020,.041,0,-.066],[.144,.002,.002,0,-.093]],
        "capa","la",{n:34,inicio:.0,arco:2*pi,ajustar:(p,a,v,j)=>{
            const abertura=[.36,.45,.74,.98,1.01,.84,.40,.15,0,0][j];
            const raioX=[.143,.132,.095,.096,.102,.093,.078,.051,.020,.002][j];
            const raioZ=[.111,.114,.100,.102,.107,.102,.088,.069,.041,.002][j];
            const ang=abertura+a*(1-abertura/pi);
            p[0]+=raioX*(Math.sin(ang)-Math.sin(a));p[2]+=raioZ*(Math.cos(ang)-Math.cos(a));
            p[1]+=.006*Math.cos(10*ang)*(1-v);
        }});
    for(const s of lado)t.cordao([[s*.050,-.177,.096],[s*.064,-.119,.075],[s*.079,-.040,.051],[s*.086,.032,.047],[s*.068,.088,.054],[s*.031,.124,.056],[0,.143,.033]],[.004,.006,.005,.005,.005,.004,.003],"prega","la");
}

function fazerPerna(t,s){
    t.superficie([[-.280,.043,.047,0,.008],[-.242,.049,.052,0,.006],[-.175,.054,.061],[-.084,.065,.073],[-.018,.070,.078],[.023,.049,.057]],"#565752","la",{n:14});
    t.ovo([s*.004,-.250,.025],[.043,.057,.035],"#5e5b53","la");
}
function fazerBota(t){
    t.superficie([[-.248,.040,.045,0,-.007],[-.20,.043,.045],[-.128,.053,.052],[-.082,.050,.050],[-.041,.044,.045],[.021,.043,.048]],"#625f53","la",{n:14});
    t.superficie([[-.282,.048,.058,0,.004],[-.230,.044,.051],[-.181,.048,.052],[-.119,.054,.054],[-.108,.056,.057]],couro,"couro",{n:14});
    t.superficie([[-.145,.055,.055],[-.116,.060,.060],[-.109,.056,.058]],"#805e46","couro");
}
function fazerPe(t){
    t.superficie([[-.313,.051,.089,0,.036],[-.303,.054,.094,0,.039],[-.292,.052,.091,0,.037]],sola,"couro",{n:18});
    t.superficie([[-.298,.053,.092,0,.039],[-.283,.052,.093,0,.038],[-.261,.050,.077,0,.024],[-.241,.045,.061,0,-.001],[-.231,.040,.046]],couro,"couro",{n:18});
    t.cordao([[-.035,-.276,.086],[0,-.269,.096],[.035,-.276,.086]],.0025,cera);
}

function fazerManga(t,s){
    t.superficie([[-.205,.037,.042,s*.009,.001],[-.178,.041,.044,s*.008,0],[-.126,.044,.050,s*.008,0],[-.073,.054,.055],[0,.058,.058],[.026,.036,.039]],la,"la",{n:14});
    t.superficie([[-.118,.048,.052,s*.007,0],[-.110,.048,.052,s*.007,0]],"#7a7867","la");
}
function fazerMao(t,s){
    t.superficie([[-.180,.027,.032],[-.146,.031,.033],[-.069,.041,.042],[-.029,.043,.044],[.014,.035,.039]],la,"la",{n:14});
    t.superficie([[-.173,.032,.037],[-.148,.034,.038]],linho,"la",{n:14});
    t.ovo([0,-.199,.007],[.029,.047,.024],"pele","pele");
    t.ovo([-s*.021,-.195,.020],[.015,.027,.012],"pele","pele",10);
    for(let j=0;j<3;j++)t.cordao([[-.014+j*.012,-.219,.026],[-.013+j*.012,-.230,.020]],.0015,"sombraPele","pele",4);
}
function fazerBordao(t){
    t.cordao([[0,-.697,0],[-.003,-.669,0],[-.009,-.34,.005],[.004,-.09,-.004],[0,.105,0],[.025,.372,-.012],[.017,.478,-.018],[.032,.529,-.014]],
       [.009,.010,.011,.012,.013,.013,.014,.015],"#77543a","couro",9);
    t.ovo([.032,.53,-.014],[.017,.020,.016],"#93704c","couro");
    t.cordao([[-.002,-.697,0],[-.002,-.669,0]],.012,"#5d5651","liso",9);
    t.cordao([[.010,.068,.002],[.034,.041,.006],[.039,-.014,.019],[.012,-.036,.009]],.003,cera);
}

function sombraDeContato(){
    const tela=document.createElement("canvas");tela.width=tela.height=64;
    const ctx=tela.getContext("2d"),grad=ctx.createRadialGradient(32,32,0,32,32,31);
    grad.addColorStop(0,"rgba(31,22,23,.58)");grad.addColorStop(.46,"rgba(37,27,29,.36)");grad.addColorStop(1,"rgba(44,34,37,0)");
    ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
    const mapa=new CanvasTexture(tela),mat=new MeshBasicMaterial({map:mapa,transparent:true,depthWrite:false});
    const sombra=new Mesh(new PlaneGeometry(.62,.42),mat);sombra.rotation.x=-pi/2;sombra.position.y=.007;return sombra;
}

export function peregrino(){
    const raiz=new Group(),corpo=grupo(raiz),peito=grupo(corpo),dobras=grupo(peito,0,1.015,0),pescoco=grupo(peito,0,1.206,0);
    const mat=new MeshStandardMaterial({map:texturaTraje(),vertexColors:true,side:DoubleSide,roughness:.89});
    const tinturas=[];
    function montar(pai,nome,autor){
        const corte=talhar(pai,mat,iniciais,nome);autor(corte);
        const tingir=corte.montar();if(tingir)tinturas.push(tingir);
    }
    montar(peito,"Gibão, cinto e bolsa",vestirTronco);
    const molde=grupo(dobras,0,-1.015,0);montar(molde,"Capa de lã com pregas",vestirCapa);
    const bornal=grupo(peito,0,.91,-.12),carga=grupo(bornal,0,-.91,.12);
    montar(carga,"Bornal e manta de viagem",fazerBornal);
    montar(pescoco,"Rosto e cabelo",modelarRosto);
    const chapeu=grupo(pescoco),capuz=grupo(pescoco);
    montar(chapeu,"Chapéu de feltro com vieira",fazerChapeu);montar(capuz,"Capuz forrado",fazerCapuz);
    const membros=lado.map(s=>{
        const coxa=grupo(corpo,s*.077,.585,0),joelho=grupo(coxa,0,-.267,0);
        const tornozelo=grupo(joelho,0,-.254,0),pe=grupo(tornozelo,0,.254,0);
        montar(coxa,"Calças de lã",t=>fazerPerna(t,s));montar(joelho,"Cano da bota",fazerBota);montar(pe,"Sapato e sola",fazerPe);
        const ombro=grupo(peito,s*.158,1.011,0),cotovelo=grupo(ombro,s*.010,-.182,0);
        montar(ombro,"Manga",t=>fazerManga(t,s));montar(cotovelo,"Punho e mão",t=>fazerMao(t,s));
        return {coxa,joelho,tornozelo,ombro,cotovelo};
    });
    const maoBordao=membros[0].cotovelo,bordao=grupo(maoBordao,-.006,-.202,.014);
    montar(bordao,"Bordão de madeira",fazerBordao);
    const sombra=sombraDeContato();raiz.add(sombra);
    let coresAtuais="";
    function personalizar(a={}){
        const manto=tonalidade(a.capa,iniciais.capa),pele=tonalidade(a.pele,iniciais.pele);
        if(coresAtuais!==manto+pele){
            const corPele=new Color(pele),corCapa=new Color(manto);
            const paleta={capa:corCapa,pele:corPele,prega:corCapa.clone().multiplyScalar(.58),
                sombraPele:corPele.clone().multiplyScalar(.70),boca:corPele.clone().lerp(new Color("#8e5051"),.47)};
            for(const tingir of tinturas)tingir(paleta);coresAtuais=manto+pele;
        }
        capuz.visible=a.chapeu==="capuz";chapeu.visible=!capuz.visible&&a.chapeu!=="livre";
    }
    function repousar(t=0) {
        const f=Math.sin(t*1.7),peso=Math.sin(t*.57);
        corpo.position.set(.004*peso,0,0);peito.position.y=.002*f;
        peito.rotation.set(-.018+.004*f,.012*peso,.001*f);dobras.rotation.set(.013*f,-.007*peso,0);
        pescoco.rotation.set(.007*f,.032*Math.sin(.48*t),-.011*peso);
        bornal.rotation.set(.007*f,0,0);
        membros.forEach(({coxa,joelho,tornozelo,ombro,cotovelo},i)=>{
            const s=lado[i];coxa.rotation.set(i ? .012 : -.028,0,s*.008);joelho.rotation.x=.025;
            tornozelo.rotation.x=-coxa.rotation.x-joelho.rotation.x;
            ombro.rotation.set(i?-.03:-.08,0,s*(.18+.005*f));cotovelo.rotation.x=i?-.13:-.61;
        });
        bordao.rotation.set(.62,-.13,.23);sombra.scale.setScalar(1);
    }
    function animar(fase=0,andando=false,salto=0,noAr=false){
        const altura=Math.min(1,Math.max(0,salto)),p=noAr ? .65 : altura;
        if(!andando&&p===0){repousar(0);return;}
        fase*=.85;
        const passo=andando?Math.sin(fase):0,troca=Math.cos(fase);
        corpo.position.set(.010*passo,(andando ? .014*(1-Math.cos(2*fase)) : 0)+.67*altura,0);
        peito.position.y=0;peito.rotation.set(.036+.045*p,.050*passo,.016*passo);
        pescoco.rotation.set(-.027,-.042*passo,-.012*passo);
        dobras.rotation.set(.026+.033*Math.sin(fase-.6)+.085*p,.035*passo,.014*troca);
        bornal.rotation.set(.030*Math.sin(2*fase-.5),-.027*passo,.012*passo);
        membros.forEach(({coxa,joelho,tornozelo,ombro,cotovelo},i)=>{
            const s=lado[i],onda=s*passo,balanco=andando?Math.max(0,s*troca):0;
            coxa.rotation.set(onda*.43-(i ? .46 : .22)*p,0,s*.016);
            joelho.rotation.x=.035+.58*balanco*balanco+(i ? .61 : .43)*p;
            tornozelo.rotation.x=-.77*coxa.rotation.x-.68*joelho.rotation.x+.17*balanco+.16*p;
            ombro.rotation.set(-onda*(i ? .29 : .20)-.08*p,0,s*.17);
            cotovelo.rotation.x=(i?-.15:-.59)-.07*Math.max(0,onda)-.13*p;
        });
        bordao.rotation.set(-membros[0].ombro.rotation.x-maoBordao.rotation.x+.065+.10*passo,-.13,.23);
        sombra.scale.set(1-.26*p,1-.26*p,1);
    }
    personalizar();repousar();
    return {grupo:raiz,personalizar,animar,repousar};
}

export function liberarCena(cena){
    const geometrias=new Set(),materiais=new Set(),texturas=new Set();
    cena.traverse(obj=>{
        if(obj.isInstancedMesh)obj.dispose();
        if(obj.geometry)geometrias.add(obj.geometry);
        for(const mat of Array.isArray(obj.material)?obj.material:[obj.material])if(mat){
            materiais.add(mat);if(mat.map)texturas.add(mat.map);
            for(const t of mat.userData.mapasDoTerreno??[])texturas.add(t);
        }
    });
    for(const g of geometrias)g.dispose();for(const m of materiais)m.dispose();for(const t of texturas)t.dispose();
}
