import {afirmacoes, cruzadas, mapas, perguntas, vitral} from "./acervo-jogos.js?v=20925268a5a4";

// Todos os quadros usam controles do DOM; as mesmas ações atendem teclado, toque e mouse.
export function no(tag, classe, texto) {
    const elemento=document.createElement(tag);
    if(classe)elemento.className=classe;
    if(texto!==undefined)elemento.textContent=texto;
    return elemento;
}
export function botao(texto, acao, classe="mesa-botao") {
    const b=no("button",classe,texto);b.type="button";b.addEventListener("click",acao);return b;
}
function foto(src,alt,classe=""){
    const img=no("img",classe);img.src=src;img.alt=alt;return img;
}
const normal=valor=>valor.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function misturar(lista){
    for(let i=lista.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [lista[i],lista[j]]=[lista[j],lista[i]];
    }
    return lista;
}
function ordemSalva(lista,n){
    return Array.isArray(lista)&&lista.length===n&&new Set(lista).size===n&&lista.every(i=>Number.isInteger(i)&&i>=0&&i<n);
}
function indicesSalvos(lista,n){
    return new Set(Array.isArray(lista)?lista.filter(i=>Number.isInteger(i)&&i>=0&&i<n):[]);
}
function percorrerGrade(grade,cols,celulas){
    grade.addEventListener("keydown",e=>{
        const deslocamento={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}[e.key];
        if(deslocamento===undefined)return;
        const i=celulas.indexOf(e.target);if(i<0)return;
        e.preventDefault();
        const destino=celulas[Math.min(celulas.length-1,Math.max(0,i+deslocamento))];
        destino.focus();
    });
    grade.addEventListener("focusin",e=>{for(const b of celulas)b.tabIndex=b===e.target?0:-1;});
    for(const [i,b] of celulas.entries())b.tabIndex=i===0?0:-1;
}
export function cartografia({area,estado,salvar,concluir,progresso}){
    const descobertos=indicesSalvos(estado.vistos,5);
    let mapa=estado.mapa===0?0:1;
    const abas=no("div","mesa-abas"),palco=no("div","mesa-atlas"),legenda=no("p","mesa-credito"),ficha=no("div","mesa-descoberta");
    area.append(abas,palco,legenda,ficha);
    function desenhar(){
        const m=mapas[mapa];abas.replaceChildren();palco.replaceChildren();ficha.replaceChildren();
        ["Caminho francês","Rotas da Europa"].forEach((nome,i)=>{
            const aba=botao(nome,()=>{mapa=i;salvar({mapa});desenhar();});
            aba.setAttribute("aria-pressed",String(i===mapa));abas.append(aba);
        });
        palco.append(foto(m.figura,m.credito));legenda.textContent=m.credito;
        m.pontos.forEach((p,i)=>{
            const id=mapa===0?0:i+1;
            const marco=botao(String(i+1),()=>{
                ficha.replaceChildren(foto(p.foto,p.nome),no("div","mesa-local"));
                ficha.lastChild.append(no("strong","",p.nome),no("p","mesa-credito",p.credito));
                descobertos.add(id);marco.classList.add("encontrado");salvar({vistos:[...descobertos]});
                progresso(descobertos.size,3,"marcos visitados");
                if(descobertos.size>=3) {
                    const seguir=botao("Registrar os marcos",()=>concluir(),"botao ouro");
                    ficha.lastChild.append(seguir);
                }
            },"mesa-marco");
            marco.dataset.marco=id;marco.style.left=p.x+"%";marco.style.top=p.y+"%";
            marco.title=p.nome;marco.setAttribute("aria-label",p.nome);
            if(descobertos.has(id))marco.classList.add("encontrado");
            palco.append(marco);
        });
        progresso(descobertos.size,3,"marcos visitados");
    }
    desenhar();
}
export function perguntasDoCurso({area,estado,salvar,concluir,progresso,aviso},binario){
    const banco=binario?afirmacoes:perguntas;
    let ordem=ordemSalva(estado.ordem,banco.length)?estado.ordem:misturar(banco.map((_,i)=>i));
    let respostas=Array.isArray(estado.respostas)?estado.respostas.filter(v=>typeof v==="boolean").slice(0,banco.length):[];
    salvar({ordem,respostas});
    function rodada(){
        area.replaceChildren();aviso("");
        const acertos=respostas.filter(Boolean).length;
        progresso(respostas.length,banco.length,"respondidas");
        if(respostas.length===banco.length){
            if(acertos>=(binario?banco.length:4)){concluir(acertos+" de "+banco.length+" respostas certas.");return;}
            area.append(no("h3","mesa-pergunta","Você acertou "+acertos+" de "+banco.length+"."),
                no("p","",binario?"Acerte as cinco afirmações para registrar a descoberta.":"Acerte pelo menos quatro das seis rodadas para registrar a descoberta."),
                botao("Tentar outra rodada",()=>{respostas=[];ordem=misturar([...ordem]);salvar({respostas,ordem});rodada();},"botao ouro"));
            return;
        }
        const q=banco[ordem[respostas.length]];
        if(q.foto)area.append(foto(q.foto,"Escultura do acervo do curso","mesa-escultura"));
        area.append(no("h3","mesa-pergunta",q.texto));
        const opcoes=no("div","mesa-opcoes");area.append(opcoes);
        (binario?["Falso","Verdadeiro"]:q.opcoes).forEach((op,i)=>{
            const b=botao(op,()=>{
                const certo=i===q.certa;
                for(const btn of opcoes.children)btn.disabled=true;
                b.classList.add(certo?"mesa-certa":"mesa-erro");
                respostas.push(certo);salvar({respostas});progresso(respostas.length,banco.length,"respondidas");
                aviso(certo?"Resposta certa.":"Resposta incorreta. A opção correta é “"+(binario?["Falso","Verdadeiro"][q.certa]:q.opcoes[q.certa])+"”.");
                const seguir=botao(respostas.length===banco.length?"Ver resultado":"Próxima pergunta",rodada,"botao ouro mesa-seguir");
                area.append(seguir);seguir.focus({preventScroll:true});
            },"mesa-opcao");
            b.dataset.opcao=i;opcoes.append(b);
        });
    }
    rodada();
}
export function quebraCabeca({area,estado,salvar,concluir,progresso,aviso}){
    let pecas=estado.pecas;
    if(!ordemSalva(pecas,16)){
        do {pecas=misturar(Array.from({length:16},(_,i)=>i));}while(pecas.every((p,i)=>p===i));
        salvar({pecas});
    }
    const grade=no("div","mesa-mosaico"),celulas=[];let primeira=null;
    const guia=no("details","mesa-referencia");guia.append(no("summary","","Consultar a imagem do vitral"),foto(vitral.foto,"Vitral do quebra-cabeça do acervo"));
    area.append(grade,guia);
    function escolher(i){
        if(primeira===null){primeira=i;mostrar();aviso("Escolha a posição para onde esta peça deve ir.");return;}
        [pecas[primeira],pecas[i]]=[pecas[i],pecas[primeira]];primeira=null;salvar({pecas});aviso("");mostrar();
        if(pecas.every((p,k)=>k===p))concluir(vitral.pista);
    }
    for(let i=0;i<16;i++){
        const b=botao("",()=>escolher(i),"mesa-peca");b.style.backgroundImage='url("'+vitral.foto+'")';
        b.append(no("small","mesa-numero"));grade.append(b);celulas.push(b);
    }
    function mostrar(){
        pecas.forEach((p,i)=>{
            const b=celulas[i];b.style.backgroundPosition=((p%4)*100/3)+"% "+(Math.floor(p/4)*100/3)+"%";
            b.setAttribute("aria-pressed",String(i===primeira));b.setAttribute("aria-label","Posição "+(i+1)+", peça "+(p+1));
            b.firstChild.textContent=p+1;
        });
        progresso(pecas.filter((p,i)=>p===i).length,16,"peças no lugar");
    }
    percorrerGrade(grade,4,celulas);mostrar();
    if(pecas.every((p,i)=>p===i))concluir(vitral.pista);
}
const linhasCaca=[
    "PEREGRINOA","LECRUZSBCT","COISTUVRAO","AUSMVRNTRL","MSARTOAACT",
    "IDRETOGTCA","NARCOINTLL","HORAPETLLA","OLSTARUOSC","SCONCHAOTP"
];
const palavrasCaca=["PEREGRINO","CAMINHO","CONCHA","ARCO","CRUZ","ALTAR"];
export function cacaPalavras({area,estado,salvar,concluir,progresso,aviso}){
    const lado=linhasCaca.length,letras=linhasCaca.join(""),grade=no("div","mesa-caca"),lista=no("ul","mesa-palavras");
    const achados=new Map();const celulas=[];let inicio=null,arraste=null,ponta=null;
    function linha(a,b){
        const dx=(b%lado)-(a%lado),dy=Math.floor(b/lado)-Math.floor(a/lado);
        if(dx && dy && Math.abs(dx)!==Math.abs(dy))return [];
        return Array.from({length:Math.max(Math.abs(dx),Math.abs(dy))+1},(_,j)=>a+j*(Math.sign(dx)+lado*Math.sign(dy)));
    }
    function palavraEm(indices){
        const s=indices.map(i=>letras[i]).join("");return palavrasCaca.find(w=>w===s||w===[...s].reverse().join(""));
    }
    for(const par of Array.isArray(estado.pares)?estado.pares:[]){
        if(!Array.isArray(par)||par.length!==2||!par.every(i=>Number.isInteger(i)&&i>=0&&i<letras.length))continue;
        const alvo=palavraEm(linha(...par));if(alvo)achados.set(alvo,par);
    }
    function mostrar(){
        const resolvidas=new Set([...achados.values()].flatMap(par=>linha(...par)));
        const selecionadas=new Set(inicio===null?[]:linha(inicio,ponta??inicio));
        for(const [i,b] of celulas.entries()){
            b.classList.toggle("encontrada",resolvidas.has(i));b.classList.toggle("selecionada",selecionadas.has(i));
        }
        for(const li of lista.children){const ok=achados.has(li.dataset.palavra);li.classList.toggle("encontrada",ok);li.textContent=(ok?"✓ ":"")+li.dataset.palavra;}
        progresso(achados.size,palavrasCaca.length,"palavras encontradas");
    }
    function marcar(a,b){
        const alvo=palavraEm(linha(a,b));
        if(alvo){achados.set(alvo,[a,b]);salvar({pares:[...achados.values()]});aviso(alvo+" encontrada.");}
        else aviso("Esse trecho não forma uma palavra da lista.");
        inicio=ponta=null;mostrar();
        if(achados.size===palavrasCaca.length)concluir("Você encontrou as seis palavras do caminho.");
    }
    function tocar(i){
        if(inicio!==null&&inicio!==i){marcar(inicio,i);return;}
        inicio=inicio===i?null:i;ponta=null;mostrar();aviso(inicio===null?"":"Escolha a última letra.");
    }
    for(const [i,l] of [...letras].entries()){
        const b=botao(l,e=>{if(e.detail===0)tocar(i);},"mesa-letra");b.dataset.indice=i;
        b.setAttribute("aria-label",l+", linha "+(Math.floor(i/lado)+1)+", coluna "+(i%lado+1));grade.append(b);celulas.push(b);
    }
    grade.addEventListener("pointerdown",e=>{
        const at=e.target.closest("[data-indice]");if(!at||e.button!==0||arraste)return;
        const i=Number(at.dataset.indice);arraste={id:e.pointerId,i,antes:inicio};inicio??=i;ponta=i;
        grade.setPointerCapture(e.pointerId);mostrar();
    });
    function indiceEm(e){const b=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-indice]");return b&&grade.contains(b)?Number(b.dataset.indice):null;}
    grade.addEventListener("pointermove",e=>{if(arraste?.id===e.pointerId){ponta=indiceEm(e);mostrar();}});
    grade.addEventListener("pointerup",e=>{
        if(arraste?.id!==e.pointerId)return;
        const atual=arraste,ultimo=indiceEm(e);arraste=null;
        if(ultimo===null){inicio=atual.antes;ponta=null;mostrar();return;}
        if(ultimo!==atual.i||atual.antes!==null&&ultimo!==atual.antes){marcar(inicio,ultimo);return;}
        inicio=atual.antes;tocar(ultimo);
    });
    grade.addEventListener("pointercancel",()=>{if(arraste)inicio=arraste.antes;arraste=ponta=null;mostrar();});
    for(const w of palavrasCaca){const li=no("li","",w);li.dataset.palavra=w;lista.append(li);}
    percorrerGrade(grade,lado,celulas);area.append(grade,lista);mostrar();
    if(achados.size===palavrasCaca.length)concluir();
}
export function palavrasCruzadas({area,estado,salvar,concluir,progresso,aviso}){
    const resolvidas=indicesSalvos(estado.resolvidas,cruzadas.length);
    const posicoes=new Map(),inicioNumero=new Map();
    let selecionada=0;const matriz=no("div","mesa-cruzadas"),painel=no("div","mesa-pistas");
    const nCol=Math.max(...cruzadas.map(p=>p.x+1+(p.palavra.length-1)*p.dx));
    matriz.style.setProperty("--colunas",nCol);
    cruzadas.forEach((p,i)=>{
        const inicio=p.y*nCol+p.x;
        if(!inicioNumero.has(inicio))inicioNumero.set(inicio,inicioNumero.size+1);
        [...p.palavra].forEach((letra,k)=>{
            const x=p.x+p.dx*k,y=p.y+p.dy*k,id=y*nCol+x;
            if(!posicoes.has(id))posicoes.set(id,{letra,x,y,entradas:[]});
            posicoes.get(id).entradas.push(i);
        });
    });
    for(const [id,pos] of posicoes){
        const b=no("button","mesa-casa");b.type="button";b.tabIndex=-1;
        b.style.gridColumn=pos.x+1;b.style.gridRow=pos.y+1;b.setAttribute("aria-label","Selecionar palavra nessa casa");
        b.addEventListener("click",()=>{
            const proxima=pos.entradas.find(i=>i!==selecionada&&!resolvidas.has(i))??pos.entradas[0];
            seletor.value=String(proxima);escolher(proxima);
        });
        b.append(no("small","",inicioNumero.get(id)??""),no("span","",""));matriz.append(b);pos.casa=b;
    }
    const seletor=no("select","mesa-select");seletor.setAttribute("aria-label","Escolher pista");
    cruzadas.forEach((p,i)=>seletor.add(new Option(inicioNumero.get(p.y*nCol+p.x)+" · "+(p.dx?"Horizontal":"Vertical")+" · "+p.palavra.length+" letras",String(i))));
    const pista=no("p","mesa-pergunta"),form=no("form","mesa-responder"),campo=no("input","mesa-input");
    campo.placeholder="Escreva a palavra";campo.setAttribute("aria-label","Sua resposta");campo.autocomplete="off";campo.spellcheck=false;
    const conferir=no("button","botao ouro","Conferir");conferir.type="submit";form.append(campo,conferir);painel.append(seletor,pista,form);
    area.append(matriz,painel);seletor.addEventListener("change",()=>escolher(Number(seletor.value)));
    function escolher(i){
        selecionada=i;seletor.value=String(i);pista.textContent=cruzadas[i].pista;
        campo.maxLength=cruzadas[i].palavra.length+2;campo.value=resolvidas.has(i)?cruzadas[i].palavra:"";campo.disabled=conferir.disabled=resolvidas.has(i);
        for(const pos of posicoes.values()){
            const ok=pos.entradas.some(n=>resolvidas.has(n));pos.casa.classList.toggle("preenchida",ok);
            pos.casa.classList.toggle("selecionada",pos.entradas.includes(i));pos.casa.lastChild.textContent=ok?pos.letra:"";
        }
        progresso(resolvidas.size,cruzadas.length,"pistas resolvidas");
    }
    form.addEventListener("submit",e=>{
        e.preventDefault();const q=cruzadas[selecionada];
        if(normal(campo.value.trim())!==q.palavra){aviso("Confira a pista e as letras que já se cruzam.");campo.select();return;}
        resolvidas.add(selecionada);salvar({resolvidas:[...resolvidas]});aviso(q.palavra+" encaixou.");
        if(resolvidas.size===cruzadas.length){concluir();return;}
        escolher(cruzadas.findIndex((_,i)=>!resolvidas.has(i)));campo.focus({preventScroll:true});
    });
    if(resolvidas.size===cruzadas.length)concluir();else escolher(cruzadas.findIndex((_,i)=>!resolvidas.has(i)));
}
