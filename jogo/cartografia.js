// O percurso usa as mesmas coordenadas da ilustração em arte/trilha.svg.
const ns = "http://www.w3.org/2000/svg";
const paradas = [[92,331],[204,251],[329,279],[428,179],[558,197],[691,100]];
const rota = "M92 331 C130 328 140 258 204 251 S278 305 329 279 S372 176 428 179 S502 224 558 197 S631 124 691 100";

function elemento(nome, atributos) {
    const el = document.createElementNS(ns, nome);
    for (const [key, value] of Object.entries(atributos)) el.setAttribute(key, value);
    return el;
}

export function criarCarta(container, {etapa, aparencia, onSelecionar, onChegar, criarAvatar, etapas}) {
    const mapa = elemento("svg", {viewBox:"0 0 800 430", class:"mapa-papel", role:"group", "aria-label":"Mapa ilustrado da jornada"});
    const fundo = elemento("image", {href:"jogo/arte/trilha.svg", width:800, height:430});
    const caminho = elemento("path", {d:rota, fill:"none", stroke:"none"});
    mapa.append(fundo, caminho);
    const marcos = paradas.map(([x, y], index) => {
        const grupo = elemento("a", {href:"#jogar/"+(index+1), transform:`translate(${x} ${y})`, class:"parada", "aria-label":`Etapa ${index+1}, ${etapas[index].nome}`});
        const disco = elemento("circle", {r:16});
        const numero = elemento("text", {y:5, "text-anchor":"middle", "aria-hidden":"true"});
        numero.textContent = index + 1;
        grupo.append(disco, numero);
        grupo.addEventListener("click", event => { event.preventDefault(); onSelecionar(index); });
        mapa.append(grupo);
        return grupo;
    });
    const viajante = elemento("g", {"aria-hidden":"true", class:"viajante-no-mapa"});
    mapa.append(viajante);
    container.replaceChildren(mapa);
    const total = caminho.getTotalLength();
    const distancias = paradas.map(([x]) => {
        let menor = 0, maior = total;
        for (let i = 0; i < 18; i++) {
            const metade = (menor + maior) / 2;
            if (caminho.getPointAtLength(metade).x < x) menor = metade;
            else maior = metade;
        }
        return (menor + maior) / 2;
    });
    const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");
    let posicao = distancias[etapa], frame = 0;

    function posicionar(valor, salto = 0) {
        posicao = valor;
        const p = caminho.getPointAtLength(valor);
        viajante.setAttribute("transform", `translate(${p.x+3} ${p.y-13+salto})`);
    }
    function selecionar(index) {
        marcos.forEach((el, i) => el.classList.toggle("atual", i === index));
    }
    function personalizar(config) {
        const figura = criarAvatar(config);
        Object.entries({x:-21, y:-58, width:42, height:60}).forEach(([k,v]) => figura.setAttribute(k,v));
        viajante.replaceChildren(figura);
    }
    function irPara(index) {
        cancelAnimationFrame(frame);
        const origem = posicao, destino = distancias[index], t0 = performance.now();
        const duracao = movimentoReduzido.matches ? 0 : Math.min(2200, Math.abs(destino - origem) * 4.3);
        selecionar(index);
        function andar(agora) {
            const t = duracao ? Math.min(1, (agora - t0) / duracao) : 1;
            const suave = t*t*(3 - 2*t);
            posicionar(origem + (destino - origem) * suave, t === 1 ? 0 : -Math.abs(Math.sin(t * duracao / 85))*2.8);
            if (t < 1) frame = requestAnimationFrame(andar);
            else onChegar(index);
        }
        frame = requestAnimationFrame(andar);
    }
    personalizar(aparencia);
    posicionar(posicao);
    selecionar(etapa);
    return {irPara, personalizar, destruir() { cancelAnimationFrame(frame); mapa.remove(); }};
}
