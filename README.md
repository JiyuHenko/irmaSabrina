# Expedição Compostela: o Mundo Secreto da Catedral

Jogo educativo baseado no curso de **Gabriela Araújo de Ávila** sobre a Catedral de Santiago de Compostela e a sociedade medieval. Escolha seu viajante, explore a Galícia e reúna os seis selos do passaporte. O navegador guarda sua posição, aparência, visitas à catedral e conquistas. Os selos obtidos em versões anteriores continuam válidos.

A jornada tem um diorama modelado no Blender e exibido com Three.js, além de uma carta vetorial com as mesmas paradas. Use **WASD**, as setas do teclado ou o direcional na tela para andar livremente. Também é possível selecionar uma parada para caminhar até ela. Ao chegar, pressione **E** ou use o botão de interação para abrir o caderno e alternar entre as leituras, fotografias e jogos.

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

O [script de modelagem](jogo/modelos/fontes/modelar.py) produz o [modelo GLB](jogo/modelos/compostela.glb) e as coordenadas da trilha no Blender. As licenças do Three.js e das fontes acompanham os arquivos em `jogo/vendor` e `jogo/fontes`. A jornada, a galeria e as capas dos capítulos respeitam a preferência por movimento reduzido.
