# 📜 Spec & Dev Log — A-Maze Game

> Documento vivo de especificações, decisões de arquitetura e histórico de evolução do jogo seguindo o fluxo de **Spec-Driven Development**.

---

## 🎯 1. Visão do Produto & Intenção ("The Vibe")

- **Conceito:** Jogo de labirinto via web, com paredes finas de alta densidade visual, focado em raciocínio de rotas e exploração progressiva.
- **Dois Modos de Jogo no Menu:**
  1. 🏰 **Modo Aventura (Campanha em Mundos):** 4 Mundos temáticos (30 fases cada, totalizando 120 fases), progressão salva no navegador e sistema dinâmico de 3 estrelas por mundo.
  2. ♾️ **Modo Contínuo (Túnel Infinito):** Labirintos conectados lado a lado via rolagem suave de câmera, focado em tempo e maratona de labirintos.

---

## 🏗️ 2. Arquitetura Técnica & Decisões

| Componente | Escolha Técnica | Motivo / Racional |
| :--- | :--- | :--- |
| **Framework de Jogo** | [Phaser 3](https://phaser.io/) | Cenas para Menu/Fases/Vitória, câmeras contínuas para o modo túnel, efeitos visuais e tweening. |
| **Áudio** | Web Audio API sintetizada (sem assets externos de áudio) | Zero dependência de arquivos mp3/ogg externos; carrega instantaneamente em qualquer browser sem asset 404. |
| **Estrutura de Paredes** | Células com Arestas Finas (`top`, `right`, `bottom`, `left`) | Maximiza o espaço da tela, visual moderno e permite portas/paredes móveis ativadas dinamicamente. |
| **Algoritmo de Labirinto** | Randomized DFS / Kruskal / Prim | Geração procedural perfeita (sem ilhas inacessíveis e com becos estratégicos). |
| **Algoritmo de Solução / Rota** | BFS (Busca em Largura) com bitmask de chaves | Suporta chaves coletadas para garantir menor distância viável: `Start -> Chaves -> Porta -> Saída`. |
| **Persistência & Migração** | `localStorage` (`SaveManager`) com merge seguro | Garante retrocompatibilidade: saves antigos ganham automaticamente campos novos sem quebrar. |

---

## 🗺️ 3. Design dos Mundos do Modo Aventura (120 Fases)

### 🌍 Mundo 1: O Raciocínio Puro (Fases 1 a 30) - [CONCLUÍDO]
- **Mecânica:** Labirinto 100% visível, paredes finas, bifurcações enganosas e rotas alternativas.
- **Estrutura dos 4 Níveis de Desafio:**
  - *Fases 1 a 6 (Aquecimento):* Grades de `10x14` a `14x19`, ~25 a 55 passos mínimos.
  - *Fases 7 a 14 (Intermediário):* Grades de `15x20` a `20x27`, ~60 a 110 passos mínimos.
  - *Fases 15 a 22 (Avançado):* Grades de `21x28` a `27x35`, ~115 a 170 passos mínimos.
  - *Fases 23 a 30 (Mestre):* Grades de `28x36` a `33x43`, até 175 a 225 passos mínimos.
- **Critério de Estrelas (Passos):**
  - ⭐️⭐️⭐️: $\le 1.10 \times D$
  - ⭐️⭐️: $\le 1.40 \times D$
  - ⭐️: Completar a fase

---

## 📋 4. Especificações Executáveis para Modelos Leves (Execution Blueprint)

> **Instrução para modelos de execução (ex: Gemini Flash Lite):**
> Siga rigorosamente cada bloco abaixo. Cada etapa possui interfaces de tipos exatas, receitas de código e critérios de teste.

---

### 🔹 ETAPA 4.1: Sistema de Áudio Sintetizado (Audio Engine Leve)
- **Arquivo a Criar:** `src/audio.ts`
- **Técnica:** Gerador procedural com `window.AudioContext` nativo (sem bibliotecas externas e sem arquivos de áudio pesados).
- **Receita de Implementação:**
  ```typescript
  export class SoundManager {
    private static ctx: AudioContext | null = null;
    private static enabled: boolean = true;

    public static init(): void {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    public static toggleMute(): boolean {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    public static isMuted(): boolean {
      return !this.enabled;
    }

    private static playTone(freq: number, type: OscillatorType, duration: number, gainVal: number = 0.15) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    }

    public static playStep(): void {
      this.playTone(130, 'sine', 0.05, 0.08);
    }

    public static playWallHit(): void {
      this.playTone(90, 'triangle', 0.06, 0.12);
    }

    public static playKeyPickup(): void {
      this.playTone(523.25, 'triangle', 0.08, 0.15); // C5
      setTimeout(() => this.playTone(659.25, 'sine', 0.12, 0.15), 70); // E5
    }

    public static playDoorOpen(): void {
      this.playTone(330, 'triangle', 0.15, 0.18);
      setTimeout(() => this.playTone(493.88, 'sine', 0.20, 0.15), 100);
    }

    public static playWingReady(): void {
      this.playTone(880, 'sine', 0.15, 0.18);
      setTimeout(() => this.playTone(1046.5, 'sine', 0.25, 0.18), 120);
    }

    public static playWingJump(): void {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(350, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1100, this.ctx.currentTime + 0.22);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.22);
    }

    public static playVictory(): void {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        setTimeout(() => this.playTone(freq, 'triangle', 0.2, 0.18), idx * 110);
      });
    }

    public static playButton(): void {
      this.playTone(440, 'sine', 0.04, 0.08);
    }
  }
  ```
- **Pontos de Ligação Obrigatórios:**
  - `MenuScene.ts`: Botões chamam `SoundManager.playButton()`.
  - `GameScene.ts`: Movimento válido chama `SoundManager.playStep()`; colisão de parede chama `SoundManager.playWallHit()`; vitória chama `SoundManager.playVictory()`.

---

### 🔹 ETAPA 4.2: Economia & Loja Mística (Shop, Cosméticos & Relíquias Balanceadas)
- **Arquivo a Criar:** `src/scenes/ShopScene.ts`
- **Adicionar em `src/main.ts`:** Importar `ShopScene` e registrar no array de scenes: `[MenuScene, WorldGuideScene, LevelSelectScene, ShopScene, GameScene]`.

#### 1. Sistema Anti-Exploit / Balanceamento Rigoroso de Itens:
Para preservar o desafio dos labirintos sem permitir que jogadores comprem dezenas de itens para vencer fases facilmente:
1. **Loadout Máximo de 1 Relíquia por Fase:**
   - O jogador só pode equipar **1 único item consumível ativo** por tentativa (ex: ou leva 1 Bússola, ou leva 1 Carga de Asa).
2. **Limite de 1 Uso por Partida:**
   - Mesmo que o jogador tenha comprado 10 Bússolas no estoque da loja, o jogo permite no máximo **1 ativação da relíquia por fase**.
3. **Regra de Ouro das 3 Estrelas (Star Integrity):**
   - Usar relíquia que quebra muros comprada na loja limita a pontuação máxima daquela partida a **2 estrelas** (⭐️⭐️). O selo de **3 estrelas (⭐️⭐️⭐️)** continua exigindo vitória limpa de puro raciocínio.
   - Itens nativos achados no chão do labirinto (coletados durante a fase) mantêm a regra original: não bloqueiam estrelas e, se poupados, rendem **+200 Coins bônus** ao final.

#### 2. Categorias de Itens na Loja:

##### A. Esferas & Auras Visuais (Cosméticos - Sem impacto no gameplay)
```typescript
export interface SkinItem {
  id: string;
  name: string;
  price: number;
  color: number;       // Hex da esfera do jogador (ex: 0x38b2ac)
  auraColor: number;   // Hex da borda/brilho
  desc: string;
}

export const AVAILABLE_SKINS: SkinItem[] = [
  { id: 'cyan', name: 'Orbe Turquesa', price: 0, color: 0x38b2ac, auraColor: 0x2c7a7b, desc: 'A esfera inicial de pura energia vítrea.' },
  { id: 'ruby', name: 'Orbe Carmesim', price: 500, color: 0xf56565, auraColor: 0xc53030, desc: 'Moldada no fogo vulcânico dos labirintos.' },
  { id: 'gold', name: 'Sol Dourado', price: 1200, color: 0xf6e05e, auraColor: 0xd69e2e, desc: 'Brilha com o resplendor das lendas.' },
  { id: 'amethyst', name: 'Cristal Noturno', price: 2500, color: 0x9f7aea, auraColor: 0x6b46c1, desc: 'Forjada em sombras cósmicas ancestrais.' },
  { id: 'emerald', name: 'Esmeralda Arcana', price: 5000, color: 0x48bb78, auraColor: 0x276749, desc: 'O ápice da mestria nos labirintos.' },
];
```

##### B. Temas Visuais do Labirinto (Paletas de Paredes)
```typescript
export interface MazeThemeItem {
  id: string;
  name: string;
  price: number;
  floorColor: number;
  wallColor: number;
  exitColor: number;
  desc: string;
}

export const AVAILABLE_THEMES: MazeThemeItem[] = [
  { id: 'classic', name: 'Ardósia Noturna', price: 0, floorColor: 0x13171f, wallColor: 0x4a5568, exitColor: 0x48bb78, desc: 'O tema escuro padrão do jogo.' },
  { id: 'matrix', name: 'Cyber Neon', price: 800, floorColor: 0x051408, wallColor: 0x10b981, exitColor: 0x34d399, desc: 'Paredes neon vibrantes no abismo.' },
  { id: 'blueprint', name: 'Planta Real', price: 1500, floorColor: 0x0f2744, wallColor: 0x93c5fd, exitColor: 0x60a5fa, desc: 'Estilo clássico de mapa arquitetônico.' },
];
```

##### C. Relíquias Consumíveis Estratégicas (Uso Único Controlado)
```typescript
export interface RelicItem {
  id: string;
  name: string;
  price: number;
  maxStock: number;   // Limite máximo no inventário (ex: 3)
  desc: string;
  effect: 'compass' | 'extra_wing' | 'time_freeze';
}

export const AVAILABLE_RELICS: RelicItem[] = [
  { id: 'compass', name: 'Bússola de Dédalo', price: 250, maxStock: 3, desc: 'Revela momentaneamente os próximos 6 passos da rota ideal.', effect: 'compass' },
  { id: 'extra_wing', name: 'Pena de Pégaso', price: 400, maxStock: 2, desc: 'Concede 1 salto de muro. Trava a fase em 2 estrelas.', effect: 'extra_wing' },
  { id: 'hourglass', name: 'Ampulheta Arcana', price: 300, maxStock: 3, desc: 'No Modo Contínuo, congela o cronômetro por 10 segundos.', effect: 'time_freeze' },
];
```

#### 3. Estrutura de Save Segura em `src/save.ts`:
```typescript
export interface PlayerSaveData {
  coins: number;
  levels: Record<string, LevelScore>;
  highestUnlockedLevel: number;
  equippedSkin: string;             // default: 'cyan'
  unlockedSkins: string[];          // default: ['cyan']
  equippedTheme: string;            // default: 'classic'
  unlockedThemes: string[];         // default: ['classic']
  inventory: Record<string, number>;// default: { 'compass': 0, 'extra_wing': 0, 'hourglass': 0 }
  equippedRelic: string | null;     // default: null (apenas 1 item ativo)
  continuousBestScore?: number;     // default: 0
}

// Em SaveManager.load(): fazer merge com DEFAULT_SAVE para garantir que novos campos existam
```

---

### 🔹 ETAPA 4.3: Mundo 2 — As Chaves Perdidas & Atalhos Celestiais
- **Arquivos a Modificar/Criar:** `src/maze.ts`, `src/scenes/GameScene.ts`, `src/save.ts`, `src/scenes/LevelSelectScene.ts`.
- **Estrutura de Tipos em `src/maze.ts`:**
  ```typescript
  export type KeyColor = 'red' | 'blue' | 'yellow';

  export interface DoorWall {
    id: number;          // 0 para vermelha, 1 para azul, 2 para amarela
    x: number;           // Coordenada da célula que possui a porta trancada
    y: number;
    direction: 'top' | 'right' | 'bottom' | 'left';
    color: KeyColor;
    isOpen: boolean;
  }

  export interface KeyItem {
    id: number;          // 0 para vermelha, 1 para azul, 2 para amarela
    x: number;
    y: number;
    color: KeyColor;
    collected: boolean;
  }

  export interface PegasusWingItem {
    x: number;
    y: number;
    collected: boolean;
  }

  export interface FineMazeData {
    rows: number;
    cols: number;
    cells: Cell[][];
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    optimalSteps: number;
    // Opcionais do Mundo 2
    keys?: KeyItem[];
    doors?: DoorWall[];
    pegasusWings?: PegasusWingItem;
  }
  ```
- **Regra de Ouro da Geração do Mundo 2 (Prevenção de Softlocks):**
  - O gerador gera primeiro a árvore perfeita de corredores.
  - Para cada par (Chave $K$, Porta $P$):
    - A porta $P$ é colocada em uma aresta do caminho principal entre a entrada e a saída.
    - A chave $K$ é colocada obrigatoriamente no lado da subárvore acessível **antes** da porta $P$.
    - O validador BFS com bitmask confirma que `optimalSteps > 0`. Se o resultado for inalcançável (`dist === -1`), regenera o labirinto em loop seguro até aprovar.
- **Algoritmo BFS com Chaves (Bitmask):**
  - Estado da fila: `[x, y, keysMask, dist]` onde `keysMask` é um inteiro de bits.
  - Ao passar por `(x, y)` onde há chave não coletada, atualiza `newMask = keysMask | (1 << key.id)`.
  - Ao tentar atravessar uma porta trancada `door`: só é permitido se `(keysMask & (1 << door.id)) !== 0`.
  - Tabela de visitados: `visited[y][x][keysMask]`.
- **Mecânica das Asas de Pégaso 🪽 (Ativação Explícita e Segura):**
  - **Coleta:** O jogador passa por cima da célula do item. Ele é guardado no inventário da fase (`phaseWings = 1`).
  - **Zero ativação passiva:** Tocar ou trombar em paredes continua com comportamento normal (bloqueio).
  - **Entrando em Modo Salto (Stance):**
    - Pressionar tecla **`SPACE`**, **`E`** ou clicar no botão **`[🪽 Usar Asa]`** no HUD.
    - O jogador entra no estado `isLeapModeActive = true`.
    - Feedback visual: a esfera do jogador ganha um anel/brilho dourado pulsante e aparece na tela um aviso: *"Escolha uma direção para saltar a parede (ou ESC / Espaço para cancelar)"*.
    - Sons: Toca `SoundManager.playWingReady()`.
  - **Confirmação do Salto:**
    - Ao apertar a tecla de direção (Setas ou WASD) enquanto em `isLeapModeActive`:
      - Se a direção aponta para fora do labirinto (borda externa), o salto é cancelado com som de aviso (`playWallHit()`).
      - Se a direção aponta para uma célula válida adjacente através de uma parede:
        - O jogador salta através da parede diretamente para a célula vizinha.
        - A Asa é consumida (`isLeapModeActive = false`).
        - Toca som `SoundManager.playWingJump()` e cria rastro de partículas.
  - **Cancelamento:** Pressionar `ESC`, `SPACE` novamente ou clicar em Cancelar desativa o modo salto sem gastar o item.
  - **Recompensa por Preservação:** Se terminar a fase com a Asa no inventário (sem usar), concede **+200 Coins bônus** no modal de vitória.
- **LevelSelectScene:**
  - Desbloquear a aba do Mundo 2 se o jogador concluiu ao menos 15 fases do Mundo 1 (`SaveManager.getLevelScore(1, 15).completed === true`).

---

### 🔹 ETAPA 4.4: Modo Contínuo (Túnel Infinito de Labirintos)
- **Arquivo a Criar:** `src/scenes/ContinuousScene.ts`
- **Adicionar em `src/main.ts`:** Importar `ContinuousScene` e registrar no array de scenes.
- **Mecânica & Arquitetura:**
  - O mapa mantém 2 seções (*chunks*) de labirinto ativas em memória: o chunk atual e o próximo chunk adjacente à direita.
  - Cada chunk tem dimensões fixas de `12x12` células.
  - A saída na borda direita do Chunk $N$ conecta diretamente com a entrada na borda esquerda do Chunk $N+1$.
  - Câmera suave: `this.cameras.main.startFollow(this.playerGraphics, true, 0.08, 0.08)`.
  - **Tempo:** Começa com `30.0 segundos`. Cada transição para uma nova sala adiciona `+15.0 segundos` (teto máximo de 45 segundos).
  - Quando a esfera cruza a saída de uma sala:
    - O contador `roomsCleared++` é incrementado.
    - O chunk antigo à esquerda é descartado.
    - Um novo chunk é gerado à direita proceduralmente.
    - Som de porta/avanço é disparado.
  - **Game Over:** Ocorre se o cronômetro zerar antes de alcançar a próxima sala.
    - Abre modal: *"Fim da Maratona!"*, exibindo salas concluídas e moedas obtidas (`roomsCleared * 50 Coins`).
    - Salva recorde em `SaveManager.saveContinuousBest(score)`.

---

## 🛣️ 5. Ordem Recomendada de Implementação (Micropassos)

1. **Passo 1 (Áudio Engine):** Criar `src/audio.ts` e ligar os sons de passos, cliques e vitória no jogo.
2. **Passo 2 (Loja & Cores):** Atualizar `src/save.ts` com skins, temas e relíquias, criar `src/scenes/ShopScene.ts` e renderizar tema/cor no `GameScene.ts`.
3. **Passo 3 (Mundo 2 - Engine de Chaves & BFS):** Adicionar geração de chaves/portas em `src/maze.ts`, testar com Vitest em `src/maze.test.ts`.
4. **Passo 4 (Mundo 2 - Gameplay & Inventário):** Renderizar chaves, portas e bolsa no HUD de `GameScene.ts`, habilitar aba do Mundo 2 em `LevelSelectScene.ts`.
5. **Passo 5 (Asas de Pégaso - Modo Salto Manual):** Implementar ativação manual com Espaço/E, anel de mira e cancelamento com ESC.
6. **Passo 6 (Modo Contínuo):** Implementar `ContinuousScene.ts` e liberar botão no `MenuScene.ts`.

---

## 📝 6. Log de Sessões & Decisões (Changelog)

### [2026-10-17] - Sessão 01: Fundação & Campanha Mundo 1
- Paredes finas universais, BFS ótimo dinâmico, HUD calibrado e 30 fases no Mundo 1 com 4 faixas de dificuldade progressiva.
- Criada a cena de Guia Ilustrado dos Mundos (`WorldGuideScene.ts`).
- Estruturado roadmap para execução simplificada via modelos de raciocínio ágil (Gemini Flash Lite).
- **Refinamento de Design (Asas de Pégaso):** Substituída a ativação passiva automática por ativação intencional/manual (Modo Salto com Space/E/HUD e cancelamento via ESC) prevenindo gasto acidental e valorizando o bônus de preservação (+200 Coins).
- **Refinamento de Design da Loja (Anti-Exploit & Variedade):** Adicionados temas de parede e relíquias consumíveis (bússola, asa extra, ampulheta) com regra de loadout rígido (máx 1 relíquia por fase, 1 uso por partida) e bloqueio de 3 estrelas ao usar bypass comprado.
- **Verificação Global de Consistência:** Adicionadas regras de prevenção de softlock para chaves/portas no Mundo 2 e migração segura em `SaveManager.load()`.
