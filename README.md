# Expedição Compostela: o Mundo Secreto da Catedral

Jogo educativo baseado no curso de **Gabriela Araújo de Ávila** sobre a Catedral de Santiago de Compostela e a sociedade medieval. O menu oferece a campanha, a personalização do viajante, o prólogo e o [curso original](classico/index.html). A edição clássica recupera as páginas e a navegação da primeira publicação do repositório, `bbec0b2`.

A campanha começa com um prólogo ilustrado. Em cada fase, salte entre as plataformas, passe pela bandeira e pegue o objeto do relicário. Depois, use as pistas do caderno ou visite a catedral para cumprir a missão. Cada selo abre a fase seguinte. Reúna os seis para ver o epílogo. O navegador guarda as bandeiras alcançadas, a aparência, a posição no mapa, as visitas e as conquistas. Os selos obtidos nas versões anteriores continuam válidos.

No computador, **WASD** e as **setas** movem o personagem, **Espaço** pula, **E** interage e **P** abre a pausa. No celular, arraste um dedo sobre a área do jogo para mover o analógico flutuante e use o outro para pular ou interagir. Há setas alternativas e assistência de salto nas bordas. Na pausa, você também pode ajustar o volume ou salvar e voltar ao menu.

A jornada tem um diorama modelado no Blender e exibido com Three.js, além de uma carta vetorial com as mesmas paradas. Também é possível selecionar uma parada para caminhar até ela. O caderno reúne as leituras, fotografias e jogos do curso.

Na porta da catedral, escolha **Entrar na catedral** e percorra as naves, o cruzeiro, o transepto, a girola e a ábside. Examine cada espaço para ver a fotografia do acervo. Para voltar ao exterior, procure a porta oeste.

Cada missão libera a pergunta do selo correspondente. Descubra três pontos nos mapas do Caminho, acerte as cinco afirmações de verdadeiro ou falso, visite os seis espaços da catedral, monte o quebra-cabeça de 16 peças, acerte pelo menos quatro das seis rodadas do quiz do Pórtico e complete a cruzadinha sem revelar a solução. A resposta certa à pergunta final de cada etapa carimba o passaporte.

O [acervo](atlas.html) também dá acesso direto às 15 páginas do curso e às atividades, incluindo a [planta comentada](html/planta.html#planta-interativa).

## GitHub Pages

Em **Settings → Pages → Build and deployment**, selecione **Deploy from a branch**, a branch `main` e a pasta `/(root)`. Clique em **Save**. O endereço do curso após a publicação será [jiyuhenko.github.io/irmaSabrina](https://jiyuhenko.github.io/irmaSabrina/).

## Abrir no computador

Na pasta do repositório, execute `python -m http.server 8000 --bind 127.0.0.1` e abra [o curso no navegador](http://127.0.0.1:8000/). O servidor entrega diretamente o `index.html`, as imagens e os arquivos das atividades.

## Autoria e créditos

O projeto criado no eXeLearning 4.0.6 declara a licença [Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br). Os créditos das imagens e as referências constam nas páginas do curso. Algumas imagens trazem apenas a fonte, sem indicação de licença individual. O tema, as fontes e as bibliotecas trazem seus próprios avisos de licença.

A versão web preserva o conteúdo didático e os arquivos de origem do eXeLearning. O jogo abre em `index.html`. A primeira lição está em `html/conhecendo-a-catedral.html`. O site serve suas próprias fontes, imagens, modelos e biblioteca gráfica. A carta 2D acompanha o mesmo progresso do diorama e funciona em navegadores sem WebGL 2.

A pintura da tela de início foi criada com ImageGen para esta edição. A direção de arte pediu uma paisagem galega noturna, com peregrino de manto vinho, névoa índigo e as duas torres da catedral à luz da lua. O diorama e a carta são interpretações lúdicas do percurso. A planta vetorial segue o desenho do acervo e identifica a fonte na própria atividade. Veja os [créditos das imagens históricas](theme/atlas/creditos.md).

A imagem da concha sobre o caderno no prólogo foi criada com ImageGen. As seis travessias são cenários de fantasia inspirados nos temas do curso. A trilha instrumental original [Vigília das Estrelas](jogo/audio/vigilia-das-estrelas.mp3) foi composta com ElevenLabs Music para o jogo. Ela começa após o primeiro comando, baixa de volume durante a leitura e acompanha a pausa e a retomada da partida.

O [script de modelagem](jogo/modelos/fontes/modelar.py) produz o [modelo GLB](jogo/modelos/compostela.glb) e as coordenadas da trilha no Blender. As licenças do Three.js e das fontes acompanham os arquivos em `jogo/vendor` e `jogo/fontes`. A jornada, a galeria e as capas dos capítulos respeitam a preferência por movimento reduzido.
