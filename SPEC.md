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
| **Algoritmo de Solução / Rota** | BFS (Busca em Largura) com estado | Suporta chaves coletadas (bitmask de chaves) para garantir menor distância viável: `Start -> Chaves -> Porta -> Saída`. |
| **Persistência** | `localStorage` (`SaveManager`) | Salva desbloqueio de fases, estrelas, moedas acumuladas e cosméticos adquiridos/equipados. |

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
> Siga rigorosamente cada bloco abaixo. Cada etapa possui interfaces de tipos exatas, algoritmos e arquivos a serem criados/alterados.

---

### 🔹 ETAPA 4.1: Sistema de Áudio Sintetizado (Audio Engine Leve)
- **Arquivo a Criar:** `src/audio.ts`
- **Técnica:** Gerador procedural com `window.AudioContext` nativo (sem bibliotecas externas e sem arquivos de áudio pesados).
- **Interface & Métodos Obrigatórios:**
  ```typescript
  export class SoundManager {
    private static ctx: AudioContext | null = null;
    private static enabled: boolean = true;

    private static init(): void;
    public static toggleMute(): boolean;
    public static isMuted(): boolean;
    public static playStep(): void;         // Ruído curtinho 60ms (tom baixo 120Hz descendo)
    public static playWallHit(): void;      // Clique seco 40ms (onda triangular 90Hz)
    public static playKeyPickup(): void;    // Dois tons arpejados rápidos (523Hz -> 659Hz)
    public static playDoorOpen(): void;     // Swoosh harmônico (300Hz subindo para 700Hz)
    public static playWingReady(): void;    // Toque etéreo brilhante (880Hz -> 1046Hz)
    public static playWingJump(): void;     // Swoosh celestial de salto (400Hz -> 1200Hz)
    public static playVictory(): void;      // Fanfarra curta de 3 notas (523Hz, 659Hz, 784Hz)
    public static playButton(): void;       // Pop agudo suave (440Hz, 50ms)
  }
  ```
- **Critério de Aceite:**
  - Chamar `SoundManager.init()` no primeiro clique do usuário para destravar a política de autoplay do browser.
  - Integrar os sons em `GameScene.ts` (passos ao andar, colisão em parede, vitória ao atingir saída) e botões do menu.

---

### 🔹 ETAPA 4.2: Economia & Loja de Cosméticos (Shop & Skins)
- **Arquivo a Criar:** `src/scenes/ShopScene.ts`
- **Modificações em `src/save.ts`:**
  - Adicionar campo `equippedSkin: string` (padrão `'cyan'`).
  - Adicionar campo `unlockedSkins: string[]` (padrão `['cyan']`).
  - Métodos em `SaveManager`:
    - `buySkin(skinId: string, price: number): boolean`
    - `equipSkin(skinId: string): void`
    - `getEquippedSkin(): SkinData`
- **Tabela de Skins Disponíveis:**
  1. `cyan` (Esfera Turquesa): Preço 0 (Grátis / Inicial), cor hex `0x38b2ac`, rastro suave.
  2. `ruby` (Orbe Carmesim): Preço 500 Coins, cor hex `0xf56565`, rastro avermelhado.
  3. `gold` (Sol Dourado): Preço 1200 Coins, cor hex `0xf6e05e`, partículas amarelas.
  4. `amethyst` (Cristal Noturno): Preço 2500 Coins, cor hex `0x9f7aea`, rastro violeta.
  5. `emerald` (Esmeralda Arcana): Preço 5000 Coins, cor hex `0x48bb78`, rastro esmeralda.
- **Tela `ShopScene`:**
  - Botão Voltar para `MenuScene`.
  - Exibição de moedas no topo direito.
  - Grid de cards com prévia da esfera colorida, nome, custo ou botão "Equipado" / "Equipar" / "Comprar (X Coins)".

---

### 🔹 ETAPA 4.3: Mundo 2 — As Chaves Perdidas & Atalhos Celestiais
- **Arquivos a Modificar/Criar:** `src/maze.ts`, `src/scenes/GameScene.ts`, `src/save.ts`, `src/scenes/LevelSelectScene.ts`.
- **Estrutura de Dados das Chaves e Portas no Labirinto:**
  ```typescript
  export type KeyColor = 'red' | 'blue' | 'yellow';

  export interface DoorWall {
    x: number;
    y: number;
    direction: 'top' | 'right' | 'bottom' | 'left';
    color: KeyColor;
    isOpen: boolean;
  }

  export interface KeyItem {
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

  // Estende FineMazeData para incluir os elementos do Mundo 2
  export interface World2MazeData extends FineMazeData {
    keys: KeyItem[];
    doors: DoorWall[];
    pegasusWings?: PegasusWingItem;
  }
  ```
- **Regras de Geração do Mundo 2:**
  - *Fases 1 a 10 do Mundo 2:* 1 Chave Vermelha 🔴 e 1 Porta Vermelha trancando o acesso à saída ou a um ponto obrigatório.
  - *Fases 11 a 20 do Mundo 2:* 2 Chaves (Vermelha 🔴 + Azul 🔵) e 2 Portas trancadas.
  - *Fases 21 a 30 do Mundo 2:* 3 Chaves (Vermelha 🔴 + Azul 🔵 + Amarela 🟡) e 1 Asas de Pégaso 🪽 em beco estratégico.

- **Mecânica das Asas de Pégaso 🪽 (Ativação Explícita e Segura):**
  - **Coleta:** O jogador passa por cima da célula do item. Ele é guardado no inventário (`inventory.wings = 1`).
  - **Zero ativação passiva:** Tocar ou trombar em paredes continua com comportamento normal (bloqueio).
  - **Entrando em Modo Salto (Stance):**
    - Pressionar tecla **`SPACE`**, **`E`** ou clicar no botão **`[🪽 Usar Asa]`** no HUD.
    - O jogador entra no estado `isLeapModeActive = true`.
    - Feedback visual: a esfera do jogador ganha um anel/brilho dourado pulsante e aparece na tela um aviso: *"Escolha uma direção para saltar a parede (ou ESC / Espaço para cancelar)"*.
    - Sons: Toca `SoundManager.playWingReady()`.
  - **Confirmação do Salto:**
    - Ao apertar a tecla de direção (Setas ou WASD) enquanto em `isLeapModeActive`:
      - Se a direção aponta para fora do labirinto (borda externa), o salto é cancelado com aviso sonoro de bloqueio.
      - Se a direção aponta para uma célula válida adjacente através de uma parede:
        - O jogador salta através da parede diretamente para a célula vizinha.
        - As Asas são consumidas (`inventory.wings = 0`, `isLeapModeActive = false`).
        - Toca efeito sonoro `SoundManager.playWingJump()` e cria partículas celestiais na trajetória.
  - **Cancelamento:**
    - Pressionar `ESC`, `SPACE` novamente ou clicar em Cancelar desativa o modo salto sem gastar o item.
  - **Recompensa por Preservação:**
    - Se o jogador terminar a fase mantendo a Asa no inventário (sem usar), ganha **+200 Coins bônus** no modal de vitória (*"Bônus Asa Poupada: +200 Coins!"*).

- **Solucionador BFS com Chaves:**
  - O BFS de rota ótima deve explorar o estado: `(x, y, bitmask_keys)`.
  - Apenas transiciona por portas se a chave correspondente já foi obtida no bitmask.
- **LevelSelectScene:**
  - Habilitar a aba do Mundo 2 se o jogador tiver completado ao menos a fase 15 do Mundo 1 ou se o Mundo 2 estiver liberado no save.

---

### 🔹 ETAPA 4.4: Modo Contínuo (Túnel Infinito de Labirintos)
- **Arquivo a Criar:** `src/scenes/ContinuousScene.ts`
- **Mecânica:**
  - O jogador controla a esfera enquanto o mapa gera "chunks" de labirintos de `15x15` conectados sequencialmente para a direita ou para cima.
  - A saída de cada sala é a entrada da sala seguinte.
  - A rolagem de câmera segue a esfera horizontalmente com `this.cameras.main.startFollow(player, true, 0.08, 0.08)`.
  - Um cronômetro decrescente dá 25 segundos iniciais; cruzar cada portal adiciona `+15s`.
  - **Score:** Quantidade de salas concluídas antes do tempo esgotar.
  - **Recompensa:** Concede 50 Coins por sala concluída ao fim da tentativa.

---

## 🛣️ 5. Ordem Recomendada de Implementação (Micropassos)

1. **Passo 1 (Áudio):** Criar `src/audio.ts` e ligar os sons de passos, cliques e vitória no jogo.
2. **Passo 2 (Loja & Cores):** Atualizar `src/save.ts` com as skins, criar `src/scenes/ShopScene.ts` e renderizar a cor do jogador escolhida no `GameScene.ts`.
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
