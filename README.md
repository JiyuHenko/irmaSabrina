# Expedição Compostela: o Mundo Secreto da Catedral

Jogo educativo baseado no curso de **Gabriela Araújo de Ávila** sobre a Catedral de Santiago de Compostela e a sociedade medieval. O menu oferece a campanha, a personalização do viajante, o prólogo e o [curso original](classico/index.html). A edição clássica recupera as páginas e a navegação da primeira publicação do repositório, `bbec0b2`.

A campanha começa com um prólogo ilustrado. Em cada fase, salte entre as plataformas, passe pela bandeira e pegue o objeto do relicário. Ele abre a atividade da fase ou indica o caminho até a galeria da catedral. Cada selo abre a fase seguinte. Reúna os seis para ver o epílogo. O navegador guarda as bandeiras alcançadas, a aparência, a posição no mapa, as visitas e as conquistas. Os selos obtidos nas versões anteriores continuam válidos.

No computador, **WASD** e as **setas** movem o personagem. Segure **Shift** para correr e solte para voltar a andar. **Espaço** pula, **E** interage e **P** abre a pausa. No celular, arraste um dedo sobre a área do jogo para mover o analógico flutuante e use o outro para pular ou interagir. Há setas alternativas e assistência de salto nas bordas. Na pausa, você também pode ajustar o volume ou salvar e voltar ao menu.

A jornada usa um cenário da Galícia modelado no Blender e explorado em terceira pessoa com Three.js. Mova o polegar do lado esquerdo para caminhar e arraste do lado direito para olhar. No computador, arraste a vista ou use Q e R. Aproxime-se dos moradores para conversar. O diário reúne as paradas, as missões e as leituras.

Na porta da catedral, escolha **Entrar na catedral** e percorra as naves, o cruzeiro, o transepto, a girola e a ábside. Seis atris expõem fotografias do próprio curso. Examine cada espaço para ampliar a foto e ler sua explicação e crédito. A visita livre em **Extras e opções → Visitar a galeria da catedral** permite percorrer a exposição mantendo a campanha na fase em que estava. A porta oeste leva de volta.

**Continuar jogo** recupera a partida deste navegador. **Novo jogo** pede confirmação e abre a criação de um viajante com os selos, as visitas e os marcos zerados. As preferências de áudio, resolução e assistência de salto acompanham o dispositivo. **Atualizar interface**, no menu ou na pausa, consulta a versão publicada e recarrega o motor preservando a partida. No menu **Extras e opções** também é possível adicionar o jogo à tela inicial em navegadores compatíveis.

A Peregrina, o Mestre canteiro e a Guardiã do adro oferecem três pedidos opcionais na estrada. O diário orienta a caminhada até o morador ou o quadro que ele quer investigar. Examine a fotografia durante a campanha, volte para contar o que observou e receba uma página ilustrada no álbum do passaporte. Os três fólios e as anotações são salvos com a partida.

O som dos passos acompanha a distância percorrida e muda entre a terra, a madeira e a pedra. O rio se ouve junto à margem, e os passos reverberam na catedral. Em **Pausa → Resolução do cenário 3D**, escolha Automática, Alta ou Econômica. A escolha também vale para as travessias e a galeria.

Cada missão libera a pergunta do selo correspondente. Descubra três pontos nos mapas do Caminho, acerte as cinco afirmações de verdadeiro ou falso, visite os seis espaços da catedral, monte o quebra-cabeça de 16 peças, acerte pelo menos quatro das seis rodadas do quiz do Pórtico e complete a cruzadinha sem revelar a solução. A resposta certa à pergunta final de cada etapa carimba o passaporte.

O [acervo](atlas.html) também dá acesso direto às 15 páginas do curso e às atividades, incluindo a [planta comentada](html/planta.html#planta-interativa).

Na feira, aproxime-se do tabuleiro de madeira e pressione **E** ou toque em **Jogar**. A **Mesa de jogos** reúne as atividades adaptadas do curso e um caça-palavras novo com vocabulário da expedição. Você também pode abrir a mesa pelo diário ou pelo passaporte. Em jogo livre, cada tabuleiro guarda seu próprio andamento. Os selos são conquistados nas missões da campanha.

No passaporte, selecione um dos seis carimbos para consultar sua etapa e a pista correspondente. **Voltar ao jogo** retoma a exploração. O mesmo atalho aparece no epílogo e nas páginas do acervo.

## GitHub Pages

Em **Settings → Pages → Build and deployment**, selecione **Deploy from a branch**, a branch `main` e a pasta `/(root)`. Clique em **Save**. O endereço do curso após a publicação será [jiyuhenko.github.io/irmaSabrina](https://jiyuhenko.github.io/irmaSabrina/).

Após editar o motor ou os recursos gráficos, execute `python tools/preparar_interface.py` na raiz do repositório e inclua as alterações no commit. A opção `--check` verifica a assinatura e as URLs de versão usadas pelo celular para atualizar os módulos.

## Abrir no computador

Na pasta do repositório, execute `python -m http.server 8000 --bind 127.0.0.1` e abra [o curso no navegador](http://127.0.0.1:8000/). O servidor entrega diretamente o `index.html`, as imagens e os arquivos das atividades.

## Autoria e créditos

O projeto criado no eXeLearning 4.0.6 declara a licença [Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br). Os créditos das imagens e as referências constam nas páginas do curso. Algumas imagens trazem apenas a fonte, sem indicação de licença individual. O tema, as fontes e as bibliotecas trazem seus próprios avisos de licença.

A versão web preserva o conteúdo didático e os arquivos de origem do eXeLearning. O jogo abre em `index.html`. A primeira lição está em `html/conhecendo-a-catedral.html`. O site serve suas próprias fontes, imagens, modelos e biblioteca gráfica. A carta 2D acompanha o mesmo progresso do diorama e funciona em navegadores sem WebGL 2.

A pintura da encosta que abre o prólogo foi criada com ImageGen para o jogo. A direção de arte pediu uma paisagem galega noturna, com peregrino de manto vinho, névoa índigo e as duas torres da catedral à luz da lua. O diorama e a carta são interpretações lúdicas do percurso. A planta vetorial segue o desenho do acervo e identifica a fonte na própria atividade. Veja os [créditos das imagens históricas](theme/atlas/creditos.md).

A fachada jogável toma a praça e a escadaria do Obradoiro como referência. No interior, a nave de abóbada de berço, o transepto e a passagem que contorna a capela-mor seguem a planta em cruz latina. A talha dourada interpreta o baldaquino barroco. As proporções e o percurso foram adaptados para o personagem. [Guia arquitetônico da catedral](https://catedraldesantiago.es/visitas/) · [Planta oficial de acessos](https://catedraldesantiago.es/plano-de-accesos-en-la-catedral-de-santiago/).

A imagem da concha sobre o caderno e as texturas de cantaria, granito do Obradoiro, lajes da nave e talha dourada foram criadas com ImageGen. As seis travessias e o interior tridimensional são interpretações artísticas inspiradas nos temas e na planta do curso. A trilha instrumental original [Vigília das Estrelas](jogo/audio/vigilia-das-estrelas.mp3) foi composta com ElevenLabs Music para o jogo. Ela começa após o primeiro comando, baixa de volume durante a leitura e acompanha a pausa e a retomada da partida.

A arte do adro ao anoitecer no menu, o panorama que circunda o povoado, as texturas do calçamento e dos ramos de carvalho e o tríptico de vitrais foram criados com ImageGen. Os vitrais, a rosácea e as projeções coloridas compõem a interpretação gótica do jogo. As fotografias do acervo e do álbum trazem a atribuição indicada no curso.

O arco de pedra sobre o rio Iso e o pequeno núcleo de Ribadiso, onde funcionava um hospital de peregrinos, inspiraram a ponte e sua relação com a estrada. As coberturas de lousa remetem às aldeias da serra de O Courel. O povoado combina essas referências em um percurso fictício. As texturas de alvenaria, castanheiro, telha, lousa, casca de carvalho, relva, ervas e margem fluvial foram criadas com ImageGen. [Ribadiso no Turismo de Galicia](https://blog.turismo.gal/ribadiso-e-o-camino-de-santiago/) · [Ponte de Ribadiso no Google Maps](https://www.google.com/maps/search/?api=1&query=Ponte+medieval+de+Ribadiso+Arz%C3%BAa) · [Aldeias de lousa de O Courel](https://blog.turismo.gal/las-aldeas-de-pizarra-de-o-courel-una-galicia-que-parece-de-otro-tiempo/).

O [script de modelagem](jogo/modelos/fontes/modelar.py) produz o [modelo GLB](jogo/modelos/compostela.glb) e as coordenadas da trilha no Blender. As licenças do Three.js e das fontes acompanham os arquivos em `jogo/vendor` e `jogo/fontes`. A jornada, a galeria e as capas dos capítulos respeitam a preferência por movimento reduzido.
