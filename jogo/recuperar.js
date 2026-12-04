// Entrada independente para aparelhos que ainda têm o menu de uma edição anterior.
(async () => {
    const raiz=new URL("./",location.href), manifesto=new URL("interface.json",raiz);
    manifesto.searchParams.set("verificar",Date.now());
    try{
        const resposta=await fetch(manifesto,{cache:"no-store"});
        if(!resposta.ok)throw Error();
        const {versao}=await resposta.json();
        if(!/^[a-f0-9]{12}$/.test(versao))throw Error();
        raiz.searchParams.set("interface",versao);raiz.searchParams.set("recarga",Date.now());
        location.replace(raiz.href);
    }catch{
        document.querySelector("[role=status]").textContent="Não foi possível consultar a versão. Abra o menu ou tente novamente com conexão.";
    }
})();
