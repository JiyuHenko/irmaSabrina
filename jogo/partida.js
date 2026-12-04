// Cada campanha tem um espaço próprio. Uma aba antiga só consegue gravar a sua partida.
const familia = "expedicao-compostela:";
const ativa = familia+"partida-ativa";
const legado = familia+"jornada:v1";
const chave = id => familia+"jornada:v2:"+id;
const colecoes=["selos","missoes","visitas","travessias","marcos","pedidos","anotacoes","folios"];
const local = nome => { try { return localStorage.getItem(nome); } catch { return null; } };
export function abrirPartida(normalizar, inicial) {
    let id = local(ativa) || "original";
    function ler() {
        try { return normalizar(JSON.parse(local(chave(id)) || (id==="original" ? local(legado) : null))); }
        catch { return normalizar(inicial); }
    }
    let estado = ler();
    function escrever(dados) {
        estado = normalizar(dados);
        try {localStorage.setItem(chave(id),JSON.stringify(estado));} catch { /* Sessão em memória. */ }
        return estado;
    }
    function gravar(mudanca) {
        if ((local(ativa) || "original")!==id && local(ativa)!==null) return estado;
        const antes=ler(), proximo={...estado,...mudanca};
        for (const campo of colecoes)
            proximo[campo]=[...antes[campo],...estado[campo],...(mudanca[campo]||[])];
        return escrever(proximo);
    }
    function nova(preferencias) {
        const anterior=id; id=crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,"0")).join("");
        escrever({...inicial,...preferencias,modo:"3D"});
        try {
            localStorage.setItem(ativa,id);
            localStorage.removeItem(chave(anterior));
            if(anterior==="original")localStorage.removeItem(legado);
        } catch { /* A partida permanece disponível nesta janela. */ }
        return estado;
    }
    function sincronizar(){
        const nova=ler();
        for(const campo of [...colecoes,"aparencia","som","volume","saltoAssistido","resolucao"])estado[campo]=nova[campo];
        return estado;
    }
    // A versão anterior também guardava a escolha do mapa 2D. Na estreia do novo
    // motor, o progresso é importado e o cenário abre pela primeira vez em 3D.
    if(!local(chave(id)) && id==="original" && local(legado))escrever({...estado,modo:"3D"});
    return {get estado(){return estado;},get id(){return id;},gravar,nova,sincronizar,
        mudouPartida:()=>local(ativa)!==null && local(ativa)!==id,
        registroAtual:evento=>evento.key===chave(id)};
}
