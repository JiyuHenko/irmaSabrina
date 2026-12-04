# Expedição Compostela: o Mundo Secreto da Catedral

Jogo educativo baseado no curso de **Gabriela Araújo de Ávila** sobre a Catedral de Santiago de Compostela e a sociedade medieval. Escolha um viajante e percorra seis etapas. Cada desafio resolvido rende um selo para o passaporte. O navegador salva o progresso e a aparência do personagem neste dispositivo.

A jornada tem um diorama modelado no Blender e exibido com Three.js, além de uma carta vetorial com as mesmas paradas. A [planta navegável da Catedral](html/planta.html#planta-interativa) permite identificar seis espaços, ampliar os detalhes e consultar as fotografias do curso. O [acervo](atlas.html) reúne as 15 páginas do material didático e as atividades originais.

## GitHub Pages

Em **Settings → Pages → Build and deployment**, selecione **Deploy from a branch**, a branch `main` e a pasta `/(root)`. Clique em **Save**. O endereço do curso após a publicação será [jiyuhenko.github.io/irmaSabrina](https://jiyuhenko.github.io/irmaSabrina/).

## Abrir no computador

Na pasta do repositório, execute `python -m http.server 8000 --bind 127.0.0.1` e abra [o curso no navegador](http://127.0.0.1:8000/). O servidor entrega diretamente o `index.html`, as imagens e os arquivos das atividades.

## Autoria e créditos

O projeto criado no eXeLearning 4.0.6 declara a licença [Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br). Os créditos das imagens e as referências constam nas páginas do curso. Algumas imagens trazem apenas a fonte, sem indicação de licença individual. O tema, as fontes e as bibliotecas trazem seus próprios avisos de licença.

A versão web preserva o conteúdo didático e os arquivos de origem do eXeLearning. O jogo abre em `index.html`. A primeira lição está em `html/conhecendo-a-catedral.html`. O site serve suas próprias fontes, imagens, modelos e biblioteca gráfica. A carta 2D acompanha o mesmo progresso do diorama e funciona em navegadores sem WebGL 2.

A pintura da tela de início foi criada com ImageGen para esta edição. A direção de arte pediu uma paisagem galega noturna, com peregrino de manto vinho, névoa índigo e as duas torres da catedral à luz da lua. O diorama e a carta são interpretações lúdicas do percurso. A planta vetorial segue o desenho do acervo e identifica a fonte na própria atividade. Veja os [créditos das imagens históricas](theme/atlas/creditos.md).

O [script de modelagem](jogo/modelos/fontes/modelar.py) produz o [modelo GLB](jogo/modelos/compostela.glb) e as coordenadas da trilha no Blender. As licenças do Three.js e das fontes acompanham os arquivos em `jogo/vendor` e `jogo/fontes`. A jornada, a galeria e as capas dos capítulos respeitam a preferência por movimento reduzido.
