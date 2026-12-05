const atlas = new URL("./arte/cenarios.svg?v=ea98ae4d44f2", import.meta.url).href;
const interiores = new Set([2,3,4]);

// As ilustrações ficam atrás do piso e deslocam-se mais devagar que o viajante.
export function ilustrarCenario(svg, fase, indice, forma) {
    const defs = forma(svg,"defs",{});
    const gradiente = (id, pares, radial = false) => {
        const atributos = radial ? {id} : {id,x1:"0%",x2:"0%",y1:"0%",y2:"100%"};
        const g = forma(defs,radial ? "radialGradient" : "linearGradient",atributos);
        for (const [offset,cor,opacidade = 1] of pares) forma(g,"stop",{offset,"stop-color":cor,"stop-opacity":opacidade});
    };
    gradiente("tr-ceu",[[0, interiores.has(indice) ? "#222334" : "#19283e"],[.55,fase.ceu],[.84,["#a39484","#b98b75","#889889","#8b829f","#75768b","#b09c97"][indice]],[1,"#444453"]]);
    gradiente("tr-halo",[[0,fase.luz,.46],[.45,fase.luz,.11],[1,fase.luz,0]],true);
    gradiente("tr-agua",[[0,"#7a9390"],[.25,"#526f70"],[1,"#283947"]]);
    gradiente("tr-luz-vidro",[[0,"#c2a3c0",.21],[.88,"#9c889b",0]]);
    const piso = forma(defs,"pattern",{id:"tr-pedra",width:44,height:21,patternUnits:"userSpaceOnUse"});
    forma(piso,"rect",{width:44,height:21,fill:"#443e4d"});
    forma(piso,"path",{d:"M0 1h44M0 11h44M14 1v10m22 0v10",fill:"none",stroke:"#252738","stroke-width":1.2});
    forma(piso,"path",{d:"M1 2h9m8 0h9m3 11h7",stroke:"#817077",opacity:".52"});
    forma(svg,"rect",{width:2000,height:320,fill:"url(#tr-ceu)"});
    const longe = forma(svg,"g",{"aria-hidden":"true"});
    const perto = forma(svg,"g",{"aria-hidden":"true"});
    const p = (g,d,fill,attrs={}) => forma(g,"path",{d,fill,...attrs});
    const motivo = (g,id,x,y,width,height) => forma(g,"use",{href:atlas+"#"+id,x,y,width,height});

    const exterior = !interiores.has(indice);
    const iluminacao = indice === 1 ? [220,75,21] : indice === 5 ? [260,53,27] : [159,66,19];
    if (exterior || indice === 2) {
        for(let i=0;i<52;i++) {
            const x=(i*97+23)%1295, y=9+(i*43)%101;
            forma(longe,"circle",{cx:x,cy:y,r:i%7 ? .6 : 1.15,fill:"#f3dfbb",opacity:.28+(i%4)*.13});
        }
        const [cx,cy,r] = iluminacao;
        forma(longe,"circle",{cx,cy,r:r*2.8,fill:"url(#tr-halo)"});
        forma(longe,"circle",{cx,cy,r,fill:fase.luz,opacity:.82});
        if (indice !== 1) {
            for (const [x,y,size] of [[-.29,-.43,.16],[.3,-.12,.23],[0,.42,.12]]) {
                forma(longe,"circle",{cx:cx+x*r,cy:cy+y*r,r:size*r,fill:"#776c82",opacity:.18});
            }
        }
    }
    if (exterior || indice === 2) {
        for (const [x,y,escala] of [[-45,46,.64],[82,78,.4],[318,30,.79],[610,54,.59],[832,30,.7]]) {
            p(longe,"M0 7q22-2 30-5 11-5 24-1 13 0 15-2 8-3 20 2 12 4 43 4-33 3-69 1-18 4-63 1z",
                "#bbb0ae",{transform:`translate(${x} ${y}) scale(${escala})`,opacity:.18});
        }
        p(longe,"M-60 136l57-19 32 8 68-37 54 24 52-18 58 25 89-36 49 24 73-12 58 22 128-35 60 13 44-7 55 19 91-29 47 17 70-25 97 32 60-23 81 19v180H-60z","#68727b",{opacity:.72});
        p(longe,"M-60 163l57-21 38 5 79-30 48 19 70-10 66 22 91-26 48 22 99-25 67 21 98-27 85 15 86-20 86 24 96-27 69 16 104-32 69 25v175H-60z","#495865");
        p(longe,"M-60 173q72-31 141-14t144-3 164-2 153-10 132 4 161-9 182 1 212-9v190H-60z","#46555e");
    }

    if (indice === 0) {
        // O reflexo da ponte e os arcos aparecem atrás do piso jogável.
        for (let x=-78;x<1300;x+=182) motivo(longe,"bosque",x,104,202,85);
        p(perto,"M0 186q126-12 266-1t278-3 277 2 272-4 207 1v139H0z","url(#tr-agua)");
        for (let i=0;i<54;i++) {
            const x=(i*73+6)%1305,y=188+(i*19)%68;
            p(perto,"M"+x+" "+y+"q8-1 17 0t16 0","none",{stroke:"#bdc4b2","stroke-width":i%4 ? .8 : 1.5,opacity:.24});
        }
        for(let x=-12;x<1290;x+=494) {
            motivo(perto,"ponte",x,113,348,92);
            motivo(perto,"bosque",x+309,131,185,83);
        }
    } else if (indice === 1) {
        for(let x=-80;x<1330;x+=275) motivo(longe,"telhados",x,93,295,94);
        p(perto,"M-20 198q97-16 200-10t204-3 200-4 200 6 220-8 280 1v155H-20z","#48404b");
        for (let x=-86;x<1330;x+=443) {
            motivo(perto,"obra",x,73,251,140);
            motivo(perto,"grua",x+166,32,193,180);
        }
    } else if (indice === 2) {
        for(let x=-70;x<1280;x+=182) motivo(longe,"bosque",x,96,182,88);
        p(perto,"M-50 197Q51 180 140 190t170 1 161-1 140 2 205-4 244 0 276-5v180H-50z","#3e4a46");
        // O claustro enquadra o jardim e alterna lanternas com vãos abertos.
        for(let x=-29;x<1290;x+=143) motivo(perto,"arcada",x,39,144,171);
    } else if (indice === 3) {
        forma(longe,"rect",{width:1300,height:320,fill:"#494456"});
        for(let x=-14;x<1320;x+=180) {
            motivo(longe,"vitrais",x,16,162,184);
            p(perto,`M${x+27} 104l47-25 88 180h-40z`,"url(#tr-luz-vidro)");
            p(perto,`M${x+62} 97l12-11 98 168h-17z`,"url(#tr-luz-vidro)");
        }
        p(perto,"M0 214h1300v106H0z","#353645");
    } else if (indice === 4) {
        forma(longe,"rect",{width:1350,height:320,fill:"#474656"});
        for(let x=-85;x<1310;x+=347) {
            motivo(perto,"portico",x,15,331,226);
            p(perto,`M${x+318} 22h27v179h-27z`,"#52505e");
            p(perto,`M${x+323} 26v166m15 0V26`,"none",{stroke:"#7d7484","stroke-width":2});
        }
    } else {
        for(let x=-105;x<1300;x+=294) motivo(longe,"telhados",x,78,300,86);
        for(let x=-98;x<1320;x+=378) {
            motivo(perto,"telhados",x+9,110,292,89);
            p(perto,`M${x+144} 141h91v61h-91z`,"#494452");
            motivo(perto,"torre",x+97,34,65,169);
            motivo(perto,"torre",x+222,12,69,197);
            p(perto,`M${x+144} 136q35-14 53-46 17 31 39 46v9h-92z`,"#4c4859",{stroke:"#968089","stroke-width":2});
            forma(perto,"circle",{cx:x+192,cy:129,r:6,fill:"#b79c8a",stroke:"#5a5266","stroke-width":2});
            for (const dx of [162,187,213]) p(perto,`M${x+dx} 190v-25q0-6 5-10 5 4 5 10v25z`,"#353548",{stroke:"#806e74"});
        }
        p(perto,"M0 200q138-19 274-5t272-4 286 2 269-6 205 1v132H0z","#383846");
    }
    return {longe,perto};
}
