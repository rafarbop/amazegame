# 📜 Spec & Dev Log — A-Maze Game

> Documento vivo de especificações, decisões de arquitetura e histórico de evolução do jogo seguindo o fluxo de **Spec-Driven Development**.
> **Guia Otimizado para Modelos Leves (ex: GPT-3.5 / Gemini Flash Lite):** Contém código pronto para copiar, regras sem ambiguidade e verificações anti-regressão.

---

## 🎯 1. Visão do Produto & Intenção ("The Vibe")

- **Conceito:** Jogo de labirinto via web, com paredes finas de alta densidade visual, focado em raciocínio de rotas, exploração progressiva e visual limpo/moderno.
- **Dois Modos de Jogo no Menu:**
  1. 🏰 **Modo Aventura (Campanha em Mundos):** 4 Mundos temáticos (30 fases cada, totalizando 120 fases), progressão salva no navegador e sistema dinâmico de 3 estrelas por fase.
  2. ♾️ **Modo Contínuo (Túnel Infinito):** Labirintos conectados lado a lado via rolagem suave de câmera, focado em tempo e maratona de labirintos.

---

## 🏗️ 2. Arquitetura Técnica & Decisões

| Componente | Escolha Técnica | Motivo / Racional |
| :--- | :--- | :--- |
| **Framework de Jogo** | [Phaser 3](https://phaser.io/) | Cenas para Menu/Fases/Vitória, câmeras contínuas para o modo túnel, efeitos visuais e tweening. |
| **Áudio** | Web Audio API sintetizada (sem assets externos de áudio) | Zero dependência de arquivos mp3/ogg externos; carrega instantaneamente em qualquer browser sem asset 404. |
| **Estrutura de Paredes** | Células com Arestas Finas (`top`, `right`, `bottom`, `left`) | Maximiza o espaço da tela, visual moderno e permite portas/paredes móveis ativadas dinamicamente. |
| **Algoritmo de Labirinto** | Randomized DFS / Kruskal com loops controlados | Geração procedural perfeita (sem ilhas inacessíveis e com becos estratégicos). |
| **Algoritmo de Solução / Rota** | BFS (Busca em Largura) com bitmask de chaves | Suporta chaves coletadas para garantir menor distância viável: `Start -> Chaves -> Portas -> Saída`. |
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

## 🎒 4. Mecânica de Inventário & Loadout (Mochila vs. Loja)

Para evitar poluição visual de telas de menu durante a corrida no labirinto, existem **dois subsistemas complementares de itens**:

### A. Mochila de Fase (Coletáveis Nativos do Labirinto - Mundo 2)
- Coletados passando por cima da célula no mapa:
  - **Chaves Coloridas (🔑 Vermelha, Azul, Amarela):** Ficam no slot de chaves do HUD. Abrem automaticamente a porta correspondente ao encostar nela.
  - **Asa de Pégaso (🪽):** Fica no slot de Asa do HUD. Ativada intencionalmente via **`SPACE`**, **`E`** ou clique no botão `[🪽 Usar Asa]`.
- Se terminar a fase sem gastar a Asa nativa: ganha **+200 Coins bônus**.

### B. Relíquia Pré-Equipada (Comprada na Loja Mística)
- **Seleção Prévia:** O jogador escolhe e equipa **1 única relíquia ativa** na Loja (`equippedRelic`: Bússola, Pena Extra ou Ampulheta).
- **Slot Único no HUD:** Dentro da fase, se houver relíquia equipada e saldo no inventário, ela aparece como um botão de atalho `[Tecla Q]`.
- **Anti-Exploit:** Apenas **1 ativação por fase**. Não existe menu de troca de itens durante a tentativa. Usar `extra_wing` comprada limita a fase a no máximo 2 estrelas (⭐️⭐️).

---

## 📋 5. Especificações Executáveis para Modelos Leves (Execution Blueprint)

---

### 🔹 ETAPA 5.1: Sistema de Áudio Sintetizado (Audio Engine Leve)
- **Arquivo a Criar:** `src/audio.ts`
- **Técnica:** Gerador procedural com `window.AudioContext` nativo (sem bibliotecas externas e sem arquivos de áudio pesados).
- **Tratamento de Autoplay do Navegador:** `init()` deve ser invocado em interações do usuário (clique/tecla) para destravar o contexto de áudio sem alertas no console.

```typescript
// src/audio.ts
export class SoundManager {
  private static ctx: AudioContext | null = null;
  private static enabled: boolean = true;

  public static init(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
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

  private static playTone(freq: number, type: OscillatorType, duration: number, gainVal: number = 0.15): void {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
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
    } catch {
      // Falha silenciosa em navegadores com restrição estrita
    }
  }

  public static playStep(): void {
    this.playTone(130, 'sine', 0.04, 0.06);
  }

  public static playWallHit(): void {
    this.playTone(85, 'triangle', 0.05, 0.10);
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
    try {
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
    } catch {}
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
  - `MenuScene.ts`, `LevelSelectScene.ts`, `ShopScene.ts`: Botões chamam `SoundManager.playButton()`.
  - `GameScene.ts`: Movimento válido chama `SoundManager.playStep()`; colisão de parede chama `SoundManager.playWallHit()`; vitória chama `SoundManager.playVictory()`.

---

### 🔹 ETAPA 5.2: Economia, Persistência Robusta & Loja Mística
- **Arquivo a Modificar:** `src/save.ts`
- **Arquivo a Criar:** `src/scenes/ShopScene.ts`
- **Registrar em `src/main.ts`:** Adicionar `ShopScene` na lista de cenas do Phaser.

#### 1. Tipos de Dados em `src/save.ts`:
```typescript
export interface SkinItem {
  id: string;
  name: string;
  price: number;
  color: number;
  auraColor: number;
  desc: string;
}

export const AVAILABLE_SKINS: SkinItem[] = [
  { id: 'cyan', name: 'Orbe Turquesa', price: 0, color: 0x38b2ac, auraColor: 0x2c7a7b, desc: 'A esfera inicial de pura energia vítrea.' },
  { id: 'ruby', name: 'Orbe Carmesim', price: 500, color: 0xf56565, auraColor: 0xc53030, desc: 'Moldada no fogo vulcânico dos labirintos.' },
  { id: 'gold', name: 'Sol Dourado', price: 1200, color: 0xf6e05e, auraColor: 0xd69e2e, desc: 'Brilha com o resplendor das lendas.' },
  { id: 'amethyst', name: 'Cristal Noturno', price: 2500, color: 0x9f7aea, auraColor: 0x6b46c1, desc: 'Forjada em sombras cósmicas ancestrais.' },
  { id: 'emerald', name: 'Esmeralda Arcana', price: 5000, color: 0x48bb78, auraColor: 0x276749, desc: 'O ápice da mestria nos labirintos.' },
];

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

export interface RelicItem {
  id: string;
  name: string;
  price: number;
  maxStock: number;
  desc: string;
  effect: 'compass' | 'extra_wing' | 'time_freeze';
}

export const AVAILABLE_RELICS: RelicItem[] = [
  { id: 'compass', name: 'Bússola de Dédalo', price: 250, maxStock: 3, desc: 'Mostra 6 passos da rota ideal.', effect: 'compass' },
  { id: 'extra_wing', name: 'Pena de Pégaso', price: 400, maxStock: 2, desc: 'Permite 1 salto sobre muro (trava fase em 2 estrelas).', effect: 'extra_wing' },
  { id: 'hourglass', name: 'Ampulheta Arcana', price: 300, maxStock: 3, desc: 'No Modo Contínuo, congela o tempo por 10 segundos.', effect: 'time_freeze' },
];

export interface LevelScore {
  stars: number;
  completed: boolean;
}

export interface PlayerSaveData {
  coins: number;
  levels: Record<string, LevelScore>;
  highestUnlockedLevel: number;
  equippedSkin: string;
  unlockedSkins: string[];
  equippedTheme: string;
  unlockedThemes: string[];
  inventory: Record<string, number>;
  equippedRelic: string | null;
  continuousBestScore: number;
}
```

#### 2. Implementação Segura de `SaveManager.load()`:
```typescript
const DEFAULT_SAVE: PlayerSaveData = {
  coins: 0,
  levels: { 'w1_l1': { stars: 0, completed: false } },
  highestUnlockedLevel: 1,
  equippedSkin: 'cyan',
  unlockedSkins: ['cyan'],
  equippedTheme: 'classic',
  unlockedThemes: ['classic'],
  inventory: { 'compass': 0, 'extra_wing': 0, 'hourglass': 0 },
  equippedRelic: null,
  continuousBestScore: 0,
};

public static load(): PlayerSaveData {
  if (this.cachedData) return this.cachedData;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      this.cachedData = {
        ...DEFAULT_SAVE,
        ...parsed,
        inventory: { ...DEFAULT_SAVE.inventory, ...(parsed.inventory || {}) },
        unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : DEFAULT_SAVE.unlockedSkins,
        unlockedThemes: Array.isArray(parsed.unlockedThemes) ? parsed.unlockedThemes : DEFAULT_SAVE.unlockedThemes,
        levels: parsed.levels || DEFAULT_SAVE.levels,
      };
      return this.cachedData!;
    }
  } catch {}
  this.cachedData = { ...DEFAULT_SAVE };
  return this.cachedData!;
}
```

---

### 🔹 ETAPA 5.3: Mundo 2 — As Chaves Perdidas & Atalhos Celestiais
- **Arquivos a Modificar/Criar:** `src/maze.ts`, `src/scenes/GameScene.ts`, `src/scenes/LevelSelectScene.ts`.

#### 1. Tipos de Dados em `src/maze.ts`:
```typescript
export type KeyColor = 'red' | 'blue' | 'yellow';

export interface DoorWall {
  id: number;           // 0 = vermelha, 1 = azul, 2 = amarela
  x: number;
  y: number;
  direction: 'top' | 'right' | 'bottom' | 'left';
  color: KeyColor;
  isOpen: boolean;
}

export interface KeyItem {
  id: number;           // 0 = vermelha, 1 = azul, 2 = amarela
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
```

#### 2. Regra Crítica de Abertura Bidirecional de Portas:
```typescript
public openDoor(door: DoorWall): void {
  door.isOpen = true;
  const c1 = this.mazeData.cells[door.y][door.x];
  c1[door.direction] = false;

  let nx = door.x;
  let ny = door.y;
  let oppositeDir: 'top' | 'right' | 'bottom' | 'left' = 'left';

  if (door.direction === 'top') { ny--; oppositeDir = 'bottom'; }
  else if (door.direction === 'bottom') { ny++; oppositeDir = 'top'; }
  else if (door.direction === 'left') { nx--; oppositeDir = 'right'; }
  else if (door.direction === 'right') { nx++; oppositeDir = 'left'; }

  if (ny >= 0 && ny < this.mazeData.rows && nx >= 0 && nx < this.mazeData.cols) {
    this.mazeData.cells[ny][nx][oppositeDir] = false;
  }
}
```

#### 3. Algoritmo Anti-Softlock & BFS com Chaves (Bitmask):
- Bitmask: `keysMask` (1 = vermelha, 2 = azul, 4 = amarela).
- Fila BFS: `[x, y, keysMask, dist]`. Tabela: `visited[y][x][keysMask]`.
- Se `calculateKeyMazeRoute()` retornar `-1`, a fase é regenerada proceduralmente.

#### 4. Modo Salto da Asa de Pégaso (Ativação Intencional):
- Ativação via `SPACE`, `E` ou botão `[🪽 Usar Asa]`.
- Direcional realiza salto através da parede interna (`steps++`, remove 1 asa).
- Tentativas de salto para fora dos limites do labirinto são rejeitadas sem gastar o item.
- Pressionar `ESC` cancela o salto sem consumir a asa.

---

### 🔹 ETAPA 5.4: Modo Contínuo (Túnel Infinito de Labirintos)
- **Arquivo a Criar:** `src/scenes/ContinuousScene.ts`
- Transição sem interrupção de câmera entre Chunk $N$ e Chunk $N+1$.
- 30 segundos iniciais + 15 segundos por sala concluída.
- Ao perder, registra recorde em `continuousBestScore` e concede moedas.

---

## 🛣️ 6. Ordem de Implementação Recomendada (Micropassos)

1. **Passo 1 (Áudio Engine):** Criar `src/audio.ts` e ligar os sons de passos, cliques e vitória no jogo.
2. **Passo 2 (Loja & Cores):** Atualizar `src/save.ts` com skins, temas e relíquias, criar `src/scenes/ShopScene.ts` e renderizar tema/cor no `GameScene.ts`.
3. **Passo 3 (Mundo 2 - Engine de Chaves & BFS):** Adicionar geração de chaves/portas em `src/maze.ts`, testar com Vitest em `src/maze.test.ts`.
4. **Passo 4 (Mundo 2 - Gameplay & Inventário):** Renderizar chaves, portas e bolsa no HUD de `GameScene.ts`, habilitar aba do Mundo 2 em `LevelSelectScene.ts`.
5. **Passo 5 (Asas de Pégaso - Modo Salto Manual):** Implementar ativação manual com Espaço/E, anel de mira e cancelamento com ESC.
6. **Passo 6 (Modo Contínuo):** Implementar `ContinuousScene.ts` e liberar botão no `MenuScene.ts`.

---

## 📚 7. Especificações Complementares (consolidado de `docs/SPECS.md`)

### 7.1 Gerador Core (`src/maze.ts`)
- **Representação de Paredes Finas:** Grade construída por arestas de célula (`top`, `right`, `bottom`, `left`).
- **Recursive Backtracker com Stack:** Geração de árvore geradora garantindo conectividade completa a partir de `(0, rows - 1)`.
- **Curva de Braiding Inverso (densidade de loops):**
  - Fases 1–6: Alta (8% até 6%), reduzindo penalidade de becos sem saída no início.
  - Fases 7–14: Moderada (5,5% até 3,75%).
  - Fases 15–22: Baixa (3,2% até 1,5%), introduzindo becos reais.
  - Fases 23+: Estrutura de árvore rígida (0,5%–1,5%), maximizando dificuldade topológica.
- **Seleção de Saída Espacial vs. Topológica:**
  - BFS calcula passos topológicos exigindo distância de Manhattan $\ge 0.55 \times (\text{rows} + \text{cols})$.
  - Evita que o portal de saída nasça separado por apenas 1 parede do início.
- **Viewport Clamp & Progressão Pós-Clamp:**
  - Tamanho físico limitado a `MAX_GRID_ROWS = 33` e `MAX_GRID_COLS = 43` para preservar visibilidade.
  - A partir da fase 23, a dificuldade escala via metas mais rígidas de `minOptimalSteps` (até 320 passos) e taxas de loop próximas de zero.

### 7.2 Cobertura de Testes (`src/maze.test.ts`)
1. Alocação válida da grade e integridade de limites.
2. Vedação do perímetro externo.
3. Consistência de arestas compartilhadas entre células adjacentes.
4. Solubilidade 100% verificada via BFS.
5. Separação espacial de Manhattan entre entrada e saída.
6. Monotonicidade da curva de braiding inverso entre faixas de fases.
7. Limites de viewport clamp e progressão de passos pós-clamp.

### 7.3 Roadmap Adicional (Fases 2 a 5)
- **Fase 2 (Mundo 2 — Chaves, Portas e Asas):** Inserir porta trancada em ponto de gargalo entre 40% e 70% do caminho mínimo BFS e posicionar a chave em um beco acessível antes do gargalo.
- **Fase 3 (Mundo 3 — Catacumbas & Fog of War):** Raio de visão dinâmico via blend modes ou máscara no Phaser; tochas/luzes que expandem temporariamente a visão; pulso direcional da bússola quando parado por > 1,5 s.
- **Fase 4 (Mundo 4 — Labirinto Vivo & Perigos):** Paredes móveis e perigos patrulhando (A* ou rotas fixas); integração da Ampulheta para congelar elementos dinâmicos por 5 s.
- **Fase 5 (Polimento & Performance):** Em grades $33 \times 43$, agrupar renderização das paredes em um único `RenderTexture` para evitar quedas de FPS no WebGL mobile; feedback háptico com `navigator.vibrate`.
