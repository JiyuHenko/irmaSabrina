// Coordenadas do desenho de 384 × 600 do acervo; a entrada oeste está embaixo.
export const porta = { x: 181, y: 517 };
export const locais = [
    { id: "nave", nome: "Nave central", x: 191, y: 375 },
    { id: "lateral", nome: "Naves laterais", x: 151, y: 318 },
    { id: "cruzeiro", nome: "Cruzeiro", x: 191, y: 194 },
    { id: "transepto", nome: "Transepto", x: 303, y: 193 },
    { id: "girola", nome: "Girola", x: 228, y: 66 },
    { id: "abside", nome: "Ábside", x: 191, y: 137 }
];
// O ponto de visita fica em frente da moldura, deixando o corredor livre.
export const expositores = [
    {x:204,y:364,angulo:-.52}, {x:145,y:307,angulo:.86},
    {x:205,y:183,angulo:-.55}, {x:317,y:202,angulo:-1.82},
    {x:222,y:55,angulo:.4}, {x:202,y:127,angulo:-.48}
];

export const pilares = [];
for (const x of [166, 217]) {
    for (const y of [147, 171, 222, 247, 272, 297, 323, 348, 373, 399, 424, 449, 475, 500]) {
        pilares.push([x, y]);
    }
}
for (const x of [40, 65, 90, 115, 140, 243, 268, 293, 318, 343]) {
    pilares.push([x, 171], [x, 222]);
}
pilares.push([191, 500]);

export function transitavel(x, y) {
    const nave = x >= 145 && x <= 239 && y >= 145 && y <= 521;
    const transepto = x >= 19 && x <= 366 && y >= 151 && y <= 242;
    const cabeceira = x >= 145 && x <= 239 && y >= 100 && y <= 151;
    const arco = y <= 101 && ((x - 192) / 49) ** 2 + ((y - 101) / 61) ** 2 < 1;
    if (!(nave || transepto || cabeceira || arco)) return false;
    if (x > 171 && x < 212 && y > 87 && y < 132) return false; // Recinto do altar.
    for(const e of expositores){
        const dx=x-e.x, dy=y-e.y, c=Math.cos(e.angulo),s=Math.sin(e.angulo);
        if(Math.abs(dx*c-dy*s)<10 && Math.abs(dx*s+dy*c)<2.7)return false;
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
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
    for (let i = 1; i <= n; i++) {
        if (!transitavel(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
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
