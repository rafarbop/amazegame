import Phaser from 'phaser';

interface WorldPreview {
  id: number;
  title: string;
  subtitle: string;
  svgKey: string;
  mechanics: string[];
  items: { icon: string; name: string; desc: string }[];
  starRule: string;
  status: string;
}

export class WorldGuideScene extends Phaser.Scene {
  private currentWorldIndex: number = 0;
  private cardContainer?: Phaser.GameObjects.Container;

  private worlds: WorldPreview[] = [
    {
      id: 1,
      title: 'Mundo 1: O Raciocínio Puro',
      subtitle: '30 Fases • Visão Clara & Paredes Finas',
      svgKey: 'world1_art',
      mechanics: [
        'Labirinto com paredes finas de alta precisão.',
        'Rotas com bifurcações enganosas e becos estratégicos.',
        'Foco 100% em planejar o menor caminho mentalmente.',
      ],
      items: [
        { icon: '⭐️', name: '3 Estrelas', desc: 'Conclua a fase até a margem ótima de passos' },
        { icon: '🌀', name: 'Portal Esmeralda', desc: 'Saída mística que conclui o labirinto' },
      ],
      starRule: 'Conquistadas pela eficiência de passos em relação à rota ótima do BFS.',
      status: '🟢 DISPONÍVEL AGORA',
    },
    {
      id: 2,
      title: 'Mundo 2: As Chaves Perdidas',
      subtitle: '6 Fases Iniciais • Chaves Consumíveis & Portões',
      svgKey: 'world2_art',
      mechanics: [
        'Colete uma chave para abrir automaticamente a porta da mesma cor.',
        'A chave é consumida; a porta aberta permanece assim durante a tentativa.',
        'Planeje os desvios para buscar chaves antes de alcançar os gargalos.',
      ],
      items: [
        { icon: '🔑', name: 'Chaves Místicas', desc: 'Vermelha, azul e amarela; uso único por tentativa' },
        { icon: '🚪', name: 'Portas Trancadas', desc: 'Uma chave correspondente abre cada porta' },
      ],
      starRule: '3 estrelas até 1,10×D e 2 até 1,40×D; D inclui a coleta das chaves.',
      status: '🟢 FATIA INICIAL DISPONÍVEL',
    },
    {
      id: 3,
      title: 'Mundo 3: As Catacumbas Escuras',
      subtitle: '30 Fases • Névoa de Guerra & Tocha Viva',
      svgKey: 'world3_art',
      mechanics: [
        'O labirinto fica no breu total, visível apenas ao redor da tocha.',
        'A tocha queima em tempo real: não pare para não adormecer!',
        'Uso tático da mochila para acionar relíquias na hora certa.',
      ],
      items: [
        { icon: '🔥', name: 'Brasa Primordial', desc: 'Restaura combustível e estende o tempo da tocha' },
        { icon: '👁️', name: 'Olho de Hórus', desc: 'Dobra o raio de visão na escuridão por 8s' },
        { icon: '⚡', name: 'Orbe do Trovão', desc: 'Clarão relâmpago que revela o mapa todo por 2s' },
      ],
      starRule: 'Chegar à saída com mais de 50% de tocha restante.',
      status: '🟡 EM DESENVOLVIMENTO',
    },
    {
      id: 4,
      title: 'Mundo 4: O Labirinto Vivo',
      subtitle: '30 Fases • Placas Ponderadas & Paredes Móveis',
      svgKey: 'world4_art',
      mechanics: [
        'Paredes que se movem abrindo novos caminhos e fechando outros.',
        'Placas de pressão que exigem peso contínuo para manter portas abertas.',
        'Coleta e reposicionamento de pedras mágicas pelo cenário.',
      ],
      items: [
        { icon: '🪨', name: 'Pedra Rúnica', desc: 'Peso pesado transportável para colocar sobre placas' },
        { icon: '⛅', name: 'Nuvem Sagrada', desc: 'Flutue livremente sobre os muros por 3 segundos' },
        { icon: '🪙', name: 'Maze Coins', desc: 'Moedas de ouro para desbloquear skins na loja' },
      ],
      starRule: 'Resolução lógica sem erros nos mecanismos de pedra.',
      status: '🟡 EM DESENVOLVIMENTO',
    },
  ];

  constructor() {
    super('WorldGuideScene');
  }

  preload() {
    this.load.svg('world1_art', 'assets/worlds/world1.svg', { width: 340, height: 195 });
    this.load.svg('world2_art', 'assets/worlds/world2.svg', { width: 340, height: 195 });
    this.load.svg('world3_art', 'assets/worlds/world3.svg', { width: 340, height: 195 });
    this.load.svg('world4_art', 'assets/worlds/world4.svg', { width: 340, height: 195 });
  }

  create() {
    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    // Fundo
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0f172a, 0x0f172a, 0x1e293b, 0x1e293b, 1);
    bg.fillRect(0, 0, screenWidth, screenHeight);

    // Botão Voltar
    const backBtn = this.add
      .rectangle(70, 35, 100, 36, 0x334155, 1)
      .setInteractive({ useHandCursor: true });
    backBtn.setStrokeStyle(1, 0x475569);

    this.add
      .text(70, 35, '⬅ Voltar', {
        fontSize: '14px',
        color: '#e2e8f0',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    backBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });

    // Título Superior
    this.add
      .text(screenWidth / 2, 35, '📖 Guia dos Mundos & Relíquias', {
        fontSize: '22px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Controles de Navegação de Mundos (< e >)
    this.createNavButtons(screenWidth);

    // Renderiza o cartão do mundo atual
    this.renderWorldCard(screenWidth);
  }

  private createNavButtons(screenWidth: number) {
    const prevBtn = this.add
      .rectangle(35, 330, 44, 44, 0x1e293b, 1)
      .setInteractive({ useHandCursor: true });
    prevBtn.setStrokeStyle(1, 0x475569);
    this.add.text(35, 330, '◀', { fontSize: '20px', color: '#38b2ac' }).setOrigin(0.5);

    prevBtn.on('pointerdown', () => {
      this.currentWorldIndex = (this.currentWorldIndex - 1 + this.worlds.length) % this.worlds.length;
      this.renderWorldCard(screenWidth);
    });

    const nextBtn = this.add
      .rectangle(screenWidth - 35, 330, 44, 44, 0x1e293b, 1)
      .setInteractive({ useHandCursor: true });
    nextBtn.setStrokeStyle(1, 0x475569);
    this.add.text(screenWidth - 35, 330, '▶', { fontSize: '20px', color: '#38b2ac' }).setOrigin(0.5);

    nextBtn.on('pointerdown', () => {
      this.currentWorldIndex = (this.currentWorldIndex + 1) % this.worlds.length;
      this.renderWorldCard(screenWidth);
    });
  }

  private renderWorldCard(screenWidth: number) {
    if (this.cardContainer) {
      this.cardContainer.destroy();
    }

    const w = this.worlds[this.currentWorldIndex];
    const elements: Phaser.GameObjects.GameObject[] = [];

    // Indicador de Abas / Bolinhas
    const dotsY = 70;
    this.worlds.forEach((_, idx) => {
      const dotX = screenWidth / 2 - 45 + idx * 30;
      const dot = this.add.circle(
        dotX,
        dotsY,
        idx === this.currentWorldIndex ? 6 : 4,
        idx === this.currentWorldIndex ? 0x38b2ac : 0x475569
      );
      elements.push(dot);
    });

    // Caixa Principal
    const boxWidth = 690;
    const boxHeight = 520;
    const boxX = screenWidth / 2;
    const boxY = 345;

    const box = this.add.rectangle(boxX, boxY, boxWidth, boxHeight, 0x1e293b, 0.95);
    box.setStrokeStyle(2, 0x38b2ac);
    elements.push(box);

    // Imagem Conceitual do Mundo (lado esquerdo)
    const artImg = this.add.image(boxX - 165, boxY - 120, w.svgKey).setOrigin(0.5);
    elements.push(artImg);

    // Status Badge
    const statusText = this.add
      .text(boxX + 165, boxY - 225, w.status, {
        fontSize: '12px',
        color: w.id === 1 ? '#4ade80' : '#fbbf24',
        backgroundColor: '#0f172a',
        padding: { x: 10, y: 5 },
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    elements.push(statusText);

    // Título do Mundo
    const titleText = this.add
      .text(boxX + 165, boxY - 185, w.title, {
        fontSize: '19px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 320 },
      })
      .setOrigin(0.5);
    elements.push(titleText);

    const subText = this.add
      .text(boxX + 165, boxY - 150, w.subtitle, {
        fontSize: '13px',
        color: '#94a3b8',
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0.5);
    elements.push(subText);

    // Divisor
    const divider = this.add.graphics();
    divider.lineStyle(1, 0x334155, 1);
    divider.strokeLineShape(new Phaser.Geom.Line(boxX - 320, boxY + 5, boxX + 320, boxY + 5));
    elements.push(divider);

    // Seção Mecânicas Principais (lado esquerdo inferior)
    const mechHeader = this.add
      .text(boxX - 165, boxY + 25, '⚙️ Mecânicas & Regras', {
        fontSize: '15px',
        color: '#38b2ac',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    elements.push(mechHeader);

    w.mechanics.forEach((m, idx) => {
      const line = this.add
        .text(boxX - 315, boxY + 52 + idx * 28, `• ${m}`, {
          fontSize: '13px',
          color: '#cbd5e1',
          fontFamily: 'Segoe UI, sans-serif',
          wordWrap: { width: 300 },
          lineSpacing: 3,
        });
      elements.push(line);
    });

    // Seção Itens & Relíquias (lado direito inferior)
    const itemHeader = this.add
      .text(boxX + 165, boxY + 25, '🎒 Relíquias & Itens do Mundo', {
        fontSize: '15px',
        color: '#fbbf24',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    elements.push(itemHeader);

    w.items.forEach((item, idx) => {
      const itemRow = this.add
        .text(boxX + 15, boxY + 50 + idx * 36, `${item.icon} ${item.name}: `, {
          fontSize: '13px',
          color: '#f8fafc',
          fontFamily: 'Segoe UI, sans-serif',
          fontStyle: 'bold',
        });
      const itemDesc = this.add
        .text(boxX + 15, boxY + 68 + idx * 36, `${item.desc}`, {
          fontSize: '12px',
          color: '#94a3b8',
          fontFamily: 'Segoe UI, sans-serif',
        });
      elements.push(itemRow, itemDesc);
    });

    // Rodapé do Card: Regra das Estrelas
    const starCard = this.add
      .rectangle(boxX, boxY + 215, boxWidth - 30, 36, 0x0f172a, 1)
      .setStrokeStyle(1, 0x475569);
    const starText = this.add
      .text(boxX, boxY + 215, `⭐️ Regra das 3 Estrelas: ${w.starRule}`, {
        fontSize: '13px',
        color: '#fde047',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    elements.push(starCard, starText);

    this.cardContainer = this.add.container(0, 0, elements);
  }
}
