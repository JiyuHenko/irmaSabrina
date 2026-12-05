// Coordenadas do desenho de 384 × 600 do acervo; a entrada oeste está embaixo.
export const porta = { x: 181, y: 517 };
export const locais = [
    { id: "nave", nome: "Nave central", x: 191, y: 375 },
    { id: "lateral", nome: "Naves laterais", x: 151, y: 318 },
    { id: "cruzeiro", nome: "Cruzeiro", x: 191, y: 194 },
    { id: "transepto", nome: "Transepto", x: 303, y: 193 },
    { id: "girola", nome: "Girola", x: 228, y: 66 },
    { id: "abside", nome: "Ábside", x: 191, y: 137, olhar: {x:192,y:101} }
];
// Cada atril volta a face inclinada ao ponto de visita. O da capela-mor
// fica fora do recinto do altar e do eixo de visão entre a nave e o baldaquino.
export const expositores = [[204,364],[145,307],[205,183],[317,202],[220,55],[210,139]]
    .map(([x,y],i) => ({x,y,angulo:Math.atan2(locais[i].x-x,locais[i].y-y)}));

export const pilares = [];
for (const x of [166, 217]) {
    for (const y of [101, 124, 147, 171, 222, 247, 272, 297, 323, 348, 373, 399, 424, 449, 475, 500, 526]) {
        pilares.push([x, y]);
    }
}
for (const x of [40, 65, 90, 115, 140, 243, 268, 293, 318, 343]) {
    pilares.push([x, 171], [x, 222]);
}
pilares.push([191, 500]);
for (let i=1; i<=5; i++) {
    const angulo=i*Math.PI/6;
    pilares.push([191.5+25.5*Math.cos(angulo),101-34*Math.sin(angulo)]);
}

function dentroDaPlanta(x,y) {
    const nave = x >= 145 && x <= 239 && y >= 145 && y <= 521;
    const transepto = x >= 19 && x <= 366 && y >= 151 && y <= 242;
    const cabeceira = x >= 145 && x <= 239 && y >= 100 && y <= 151;
    const arco = y <= 101 && ((x - 192) / 49) ** 2 + ((y - 101) / 61) ** 2 < 1;
    return nave || transepto || cabeceira || arco;
}

const moveis = [
    {x:191.5,y:109.5,largura:20.5,profundidade:22.5,cos:1,sen:0},
    ...expositores.map(e=>({...e,largura:8.1,profundidade:4.5,cos:Math.cos(e.angulo),sen:Math.sin(e.angulo)}))
];
export function transitavel(x, y) {
    if(!dentroDaPlanta(x,y))return false;
    for(const m of moveis){
        const dx=x-m.x,dy=y-m.y;
        if(Math.abs(dx*m.cos-dy*m.sen)<m.largura && Math.abs(dx*m.sen+dy*m.cos)<m.profundidade)return false;
    }
    return !pilares.some(([px, py]) => (x - px) ** 2 + (y - py) ** 2 < 45);
}

export function vizinhanca(p) {
    if (Math.hypot(p.x - porta.x, p.y - porta.y) <= 13) return { tipo: "saida" };
    const indice = locais.findIndex((l,i) => Math.hypot(l.x-p.x,l.y-p.y)<=17 ||
        Math.hypot(expositores[i].x-p.x,expositores[i].y-p.y)<=13);
    return indice < 0 ? null : { tipo: "zona", indice };
}

function passagem(a, b) {
    if (!dentroDaPlanta(a.x,a.y) || !dentroDaPlanta(b.x,b.y)) return false;
    const dx=b.x-a.x,dy=b.y-a.y,quadrado=dx*dx+dy*dy;
    if (!quadrado) return transitavel(a.x,a.y);
    // Entre níveis sucessivos da planta, o contorno é convexo. Conferir ambos
    // os lados das junções impede atalhos em diagonal nos cantos do transepto.
    if (dy) for (const nivel of [100,101,145,151,242]) {
        const t=(nivel-a.y)/dy;
        if(t<=0 || t>=1)continue;
        for(const v of [Math.max(0,t-1e-7),Math.min(1,t+1e-7)])
            if(!dentroDaPlanta(a.x+v*dx,a.y+v*dy))return false;
    }
    for(const [x,y] of pilares){
        const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/quadrado));
        if((a.x+t*dx-x)**2+(a.y+t*dy-y)**2<45)return false;
    }
    // No referencial de cada móvel, intersectamos o segmento com as duas
    // faixas do retângulo. Assim uma quina fina não some entre duas amostras.
    for(const m of moveis){
        const x=a.x-m.x,y=a.y-m.y;
        const eixos=[[x*m.cos-y*m.sen,dx*m.cos-dy*m.sen,m.largura],
            [x*m.sen+y*m.cos,dx*m.sen+dy*m.cos,m.profundidade]];
        let inicio=0,fim=1;
        for(const [v,delta,limite] of eixos){
            if(Math.abs(delta)<1e-10){if(Math.abs(v)>=limite){fim=-1;break;}continue;}
            const t1=(-limite-v)/delta,t2=(limite-v)/delta;
            inicio=Math.max(inicio,Math.min(t1,t2));fim=Math.min(fim,Math.max(t1,t2));
        }
        if(inicio<fim)return false;
    }
    return true;
}

// A caminhada assistida usa o mesmo piso e os mesmos pilares da manual.
// A malha fica em cache; a fila de busca só é criada ao escolher um destino.
const passo = 7, colunas = 56, linhas = 77;
const grade = Array.from({length: colunas * linhas}, (_, i) => {
    const ponto = {x: i % colunas * passo, y: Math.floor(i / colunas) * passo};
    return transitavel(ponto.x, ponto.y) ? ponto : null;
});
const vizinhos = grade.map((p, i) => {
    if (!p) return [];
    const candidatos = [i - 1, i + 1, i - colunas, i + colunas,
        i - colunas - 1, i - colunas + 1, i + colunas - 1, i + colunas + 1];
    return candidatos.filter(j => grade[j] && passagem(p, grade[j]));
});
function noProximo(p) {
    let escolhido = -1, menor = Infinity;
    for (let i = 0; i < grade.length; i++) {
        const q = grade[i];
        if (!q) continue;
        const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
        if (d < menor && passagem(p, q)) { escolhido = i; menor = d; }
    }
    return escolhido;
}
// Uma partida antiga pode ter sido salva onde hoje há um atril.
export function retomarNaPlanta(p) {
    if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return {...porta};
    if (transitavel(p.x,p.y)) return {x:p.x,y:p.y};
    let proximo = porta, distancia = 20;
    for (const q of grade) {
        if (!q) continue;
        const d = Math.hypot(q.x-p.x,q.y-p.y);
        if (d < distancia) { distancia = d; proximo = q; }
    }
    return {...proximo};
}
export function rotaEntre(origem, destino) {
    if (passagem(origem, destino)) return [destino];
    const inicio = noProximo(origem), fim = noProximo(destino);
    if (inicio < 0 || fim < 0) return [];
    const anterior = new Int16Array(grade.length).fill(-1);
    const fila = [inicio];
    anterior[inicio] = inicio;
    for (let frente = 0; frente < fila.length && anterior[fim] === -1; frente++) {
        const i = fila[frente];
        for (const j of vizinhos[i]) {
            if (anterior[j] !== -1) continue;
            anterior[j] = i; fila.push(j);
        }
    }
    if (anterior[fim] < 0) return [];
    const pontos = [destino];
    for (let i = fim; i !== inicio; i = anterior[i]) pontos.push(grade[i]);
    pontos.push(grade[inicio], origem);
    pontos.reverse();
    const rota = [];
    for (let i = 0; i < pontos.length - 1;) {
        let j = i + 1;
        while (j + 1 < pontos.length && passagem(pontos[i], pontos[j + 1])) j++;
        rota.push(pontos[j]); i = j;
    }
    return rota;
}
