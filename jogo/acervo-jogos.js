// Conteúdo das atividades de Gabriela Araújo de Ávila, no acervo que acompanha o jogo.
export const mapas = [
    {
        "figura": "content/resources/3.jfif",
        "credito": "Mapa francês do Caminho de Santiago. Fonte: UNESCO",
        "pontos": [
            {
                "nome": "Catedral de Santiago de Compostela",
                "foto": "content/resources/(20+) Facebook.jfif",
                "credito": "Desconhecido",
                "x": 6.51,
                "y": 47.25
            }
        ]
    },
    {
        "figura": "content/resources/5_1.jpg",
        "credito": "Mapa atual com todos os Caminhos de Santiago. Fonte: Buen Camino",
        "pontos": [
            {
                "nome": "Catedral de Santiago de Compostela",
                "foto": "content/resources/(20+) Facebook.jfif",
                "credito": "Fonte: Buen Camino",
                "x": 12.39,
                "y": 15.0
            },
            {
                "nome": "Torre Eiffel, França",
                "foto": "content/resources/10.jfif",
                "credito": "Desconhecido",
                "x": 50.14,
                "y": 24.89
            },
            {
                "nome": "Lisboa, Portugal",
                "foto": "content/resources/11.jpg",
                "credito": "Fonte: Travel republic",
                "x": 9.26,
                "y": 70.29
            },
            {
                "nome": "Sevilha, capital da Andaluzia",
                "foto": "content/resources/12.webp",
                "credito": "Fonte: Nomad Blog, guia de viagens",
                "x": 29.76,
                "y": 95.14
            }
        ]
    }
];

export const afirmacoes = [
    {
        "texto": "A Catedral foi construída apenas para receber orações.",
        "certa": 0
    },
    {
        "texto": "Sua grandiosidade demonstrava o poder da Igreja.",
        "certa": 1
    },
    {
        "texto": "A construção exigia muitos trabalhadores e materiais.",
        "certa": 1
    },
    {
        "texto": "Todos os grupos sociais tinham a mesma influência na sociedade medieval.",
        "certa": 0
    },
    {
        "texto": "As doações dos fiéis também ajudavam na construção.",
        "certa": 1
    }
];

export const perguntas = [
    {
        "texto": "Você encontra uma escultura que representa pessoas sendo castigadas por demônios. Qual mensagem ela transmite?",
        "opcoes": [
            "Que os demônios protegem os seres humanos.",
            "Que o inferno era um lugar de descanso.",
            "Que as pessoas deveriam evitar o pecado e temer a punição divina."
        ],
        "certa": 2,
        "foto": "content/resources/36.jfif"
    },
    {
        "texto": "Ao observar uma representação de Cristo cercado por anjos, você percebe que ele ocupa uma posição central e de destaque. O que isso significa?",
        "opcoes": [
            "Que Cristo representa a autoridade divina e ocupa o lugar mais importante na cena",
            "Que a imagem representa apenas uma festa religiosa.",
            "Que os anjos possuem mais poder que Cristo"
        ],
        "certa": 0,
        "foto": ""
    },
    {
        "texto": "Você observa imagens de santos representados com gestos de oração e expressões de tranquilidade. O que essas imagens poderiam ensinar?",
        "opcoes": [
            "Que as pessoas deveriam abandonar completamente a religião.",
            "Que os santos eram exemplos de fé e virtude a serem seguidos.",
            "Que somente os reis poderiam rezar."
        ],
        "certa": 1,
        "foto": ""
    },
    {
        "texto": "Ao entrar na Catedral, você percebe que o teto é muito alto, os espaços são enormes e o altar ocupa uma posição de destaque. Que sensação essa arquitetura poderia provocar?",
        "opcoes": [
            "A sensação de que a religião não tinha importância para as pessoas daquela região.",
            "A sensação de estar em um espaço comum, sem importância.",
            "A sensação de que aquele lugar era importante, admiração e respeito diante da grandiosidade da Igreja."
        ],
        "certa": 2,
        "foto": ""
    },
    {
        "texto": "Você encontra uma imagem de pessoas sendo conduzidas para o céu por anjos. Qual ensinamento ela poderia transmitir?",
        "opcoes": [
            "que a salvação era uma recompensa associada à fé e às boas ações",
            "Que os anjos eram responsáveis por punir os pecadores.",
            "Que todas as pessoas seriam condenadas ao inferno."
        ],
        "certa": 0,
        "foto": ""
    },
    {
        "texto": "Durante uma celebração, você percebe que o sacerdote realiza o ritual próximo ao altar, enquanto os fiéis permanecem em outro espaço. O que essa organização demonstra?",
        "opcoes": [
            "Que a organização do espaço também expressava diferenças de funções e posições dentro da Igreja.",
            "Que todos são iguais perante Deus, portanto todos ocupavam exatamente a mesma posição nas celebrações.",
            "Que os fiéis não podiam participar das celebrações."
        ],
        "certa": 0,
        "foto": "content/resources/36.jfif"
    }
];

export const cruzadas = [
    {
        "palavra": "SECULOS",
        "pista": "Períodos de cem anos. a catedral levou muito tempo para ser construída e transformada ao longo deles.",
        "x": 6,
        "y": 0,
        "dx": 0,
        "dy": 1
    },
    {
        "palavra": "SANTIAGO",
        "pista": "Nome do apóstolo cujos restos mortais teriam sido encontrados na região.",
        "x": 6,
        "y": 0,
        "dx": 1,
        "dy": 0
    },
    {
        "palavra": "NOBRE",
        "pista": "Pessoa que pertencia a um grupo social privilegiado na idade média.",
        "x": 3,
        "y": 2,
        "dx": 0,
        "dy": 1
    },
    {
        "palavra": "CODEX",
        "pista": "Palavra que aparece no nome do manuscrito medieval que contém o guia do peregrino.",
        "x": 6,
        "y": 2,
        "dx": 1,
        "dy": 0
    },
    {
        "palavra": "COMPOSTELA",
        "pista": "Cidade espanhola onde fica a famosa catedral.",
        "x": 9,
        "y": 4,
        "dx": 0,
        "dy": 1
    },
    {
        "palavra": "PATRIMONIO",
        "pista": "Aquilo que merece ser preservado por sua importância histórica.",
        "x": 0,
        "y": 5,
        "dx": 1,
        "dy": 0
    },
    {
        "palavra": "PANTEAO",
        "pista": "Espaço onde foram sepultados reis.",
        "x": 0,
        "y": 5,
        "dx": 0,
        "dy": 1
    },
    {
        "palavra": "PEREGRINO",
        "pista": "Pessoa que viaja até um lugar sagrado por motivos de fé.",
        "x": 12,
        "y": 6,
        "dx": 0,
        "dy": 1
    },
    {
        "palavra": "ARQUITETURA",
        "pista": "Edificação de espaços.",
        "x": 3,
        "y": 11,
        "dx": 1,
        "dy": 0
    },
    {
        "palavra": "CAMINHO",
        "pista": "Conjunto de rotas percorridas pelos viajantes até santiago.",
        "x": 8,
        "y": 13,
        "dx": 1,
        "dy": 0
    }
];

export const vitral = {
    "foto": "content/resources/Vidriera catedral de Santiago_.jfif",
    "pista": "Os vitrais eram muito mais do que meros elementos decorativos. Note que nesse caso, a imagem de Jesus está posicionada em um local de cores nítidas e alta iluminação, o que transmite a ideia de salvação e vivacidade."
};
