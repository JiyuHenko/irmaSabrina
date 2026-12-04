export function ligarInterface({antesDeAtualizar,mostrarInstalacao}){
    const versao=document.querySelector('meta[name="versao-interface"]').content;
    const botoes=[...document.querySelectorAll("[data-atualizar]")];
    const rotulos=[...document.querySelectorAll(".estado-interface")];
    const informar=texto=>rotulos.forEach(no=>{no.textContent=texto;});
    const assinatura="Motor 3D · "+versao.slice(0,7);
    informar(assinatura);

    async function atualizar(){
        if(botoes[0].disabled)return;
        botoes.forEach(b=>b.disabled=true);informar("Verificando a versão publicada…");
        const controle=new AbortController();
        const tempo=setTimeout(()=>controle.abort(),14000);
        try {
            const raiz=new URL("./",document.baseURI);
            const manifesto=new URL("interface.json",raiz);
            manifesto.searchParams.set("verificar",Date.now());
            const opcoes={cache:"no-store",signal:controle.signal};
            const resposta=await fetch(manifesto,opcoes);
            if(!resposta.ok)throw Error();
            const {versao:publicada}=await resposta.json();
            if(!/^[a-f0-9]{12}$/.test(publicada))throw Error();
            raiz.searchParams.set("interface",publicada);
            raiz.searchParams.set("recarga",Date.now());
            const pagina=await fetch(raiz,opcoes);
            if(!pagina.ok)throw Error();
            const html=new DOMParser().parseFromString(await pagina.text(),"text/html");
            if(html.querySelector('meta[name="versao-interface"]')?.content!==publicada)throw Error();
            antesDeAtualizar();raiz.hash=location.hash;
            informar("Abrindo a interface atualizada…");location.replace(raiz.href);
        } catch {
            informar("Não foi possível atualizar agora. Sua partida está disponível. Tente novamente com conexão.");
            botoes.forEach(b=>b.disabled=false);
        } finally {clearTimeout(tempo);}
    }
    botoes.forEach(b=>b.addEventListener("click",atualizar));
    let convite;
    window.addEventListener("beforeinstallprompt",evento=>{evento.preventDefault();convite=evento;});
    window.addEventListener("appinstalled",()=>{convite=null;});
    document.querySelector("[data-instalar]").addEventListener("click",async()=>{
        if(matchMedia("(display-mode: standalone)").matches||navigator.standalone){
            mostrarInstalacao("Você já está jogando pelo ícone da tela inicial.");return;
        }
        if(convite){
            const evento=convite;convite=null;
            try{await evento.prompt();await evento.userChoice;return;}catch{/* O menu do navegador também permite criar o atalho. */}
        }
        const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
        mostrarInstalacao(apple?"No Safari, abra Compartilhar e escolha Adicionar à Tela de Início. O ícone da concha abre o jogo em tela própria.":
            "Abra o menu do navegador e procure Instalar aplicativo ou Adicionar à tela inicial. A opção disponível depende do navegador.");
    });
}
